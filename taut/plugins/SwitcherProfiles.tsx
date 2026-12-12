// Picking a person in the Cmd+K switcher opens their profile; Alt opens the DM instead

import { TautPlugin } from '$taut'

type Suggestion = Record<string, any>

type Person = { memberId: string; isProfileRow: boolean }

type InputBoxProps = {
  inputId?: string
  suggestions?: Suggestion[]
  autocompleteSelectedIndex?: number | null
  onEnter?: (inNewWindow?: boolean) => void
  windowRef?: { deref?: () => Window | undefined }
  ref?: React.Ref<unknown>
}

type AcceptArgs = {
  inputId?: string
  selectedIndex?: number | null
  suggestions?: Suggestion[]
  userQuery?: string
  shouldOpenInTile?: boolean
  shouldOpenInSplitView?: boolean
}

type Thunk = (...args: unknown[]) => unknown

const SWITCHER = 'omniswitcher'
const SWITCHER_INPUT =
  '[data-qa="floating_omniswitcher_input"], [data-qa="static_omniswitcher_input"]'
/** Slack gives up on an Enter or click that hasn't been accepted after 3 s */
const GESTURE_MS = 3000
const IS_MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
const MEMBER_ID = /^[UW][A-Z0-9]+$/

/** The member a switcher result stands for: a person, their "View profile" row, or a DM with them. */
function personOf(suggestion: Suggestion | null | undefined): Person | null {
  if (
    !suggestion ||
    typeof suggestion !== 'object' ||
    suggestion.is_type_slackbot
  )
    return null
  let memberId: unknown
  let isProfileRow = false
  if (suggestion.is_type_user_profile) {
    memberId =
      suggestion.member?.id ??
      String(suggestion.id ?? '').replace(/-profile$/, '')
    isProfileRow = true
  } else if (suggestion.is_type_user) {
    memberId = suggestion.member?.id ?? suggestion.id
  } else if (suggestion.is_type_channel && suggestion.channel?.is_im) {
    memberId = suggestion.channel.user
  }
  if (
    typeof memberId !== 'string' ||
    !MEMBER_ID.test(memberId) ||
    memberId === 'USLACKBOT'
  )
    return null
  return { memberId, isProfileRow }
}

/** Slack's own "View profile" result, which opens the profile in the sidebar. */
function asProfileRow(suggestion: Suggestion, memberId: string): Suggestion {
  return {
    ...suggestion,
    id: `${memberId}-profile`,
    is_type_user_profile: true,
    is_type_user: false,
    is_type_channel: false,
    isNavigational: false,
    is_type_navigational: false,
  }
}

/** A plain person result, which opens the DM. */
function asPersonRow(suggestion: Suggestion, memberId: string): Suggestion {
  return {
    ...suggestion,
    id: memberId,
    key: memberId,
    is_type_user: true,
    is_type_user_profile: false,
    isNavigational: true,
    is_type_navigational: true,
  }
}

function withSuggestion(
  suggestions: Suggestion[],
  index: number,
  suggestion: Suggestion
): Suggestion[] {
  const next = suggestions.slice()
  next[index] = suggestion
  return next
}

function setRef(ref: React.Ref<unknown> | undefined, value: unknown) {
  if (typeof ref === 'function') ref(value)
  else if (ref && typeof ref === 'object')
    (ref as { current: unknown }).current = value
}

export default class SwitcherProfiles extends TautPlugin<
  typeof SwitcherProfiles
> {
  static readonly id = 'SwitcherProfiles'
  static readonly pluginName = 'Switcher Profiles'
  static readonly description =
    'Picking a person in the Cmd+K switcher opens their profile instead of your DM with them. Alt+Enter opens the DM'
  static readonly authors = [
    { name: 'Ingo Wolf', url: 'https://github.com/ingoau' },
  ]
  static readonly category = 'people'
  static readonly defaultConfig = {
    enabled: false,
  }

  /** the last Enter or click that picked a switcher result, and whether Alt was held */
  private gesture: { alt: boolean; at: number } | null = null
  /** set while Slack opens a profile that Cmd+Enter asked for in a new window */
  private windowFor: string | null = null

  start(): void {
    this.api.patchComponent<InputBoxProps>(
      'SearchInputBox',
      (Original) => (props) => {
        const latest = React.useRef(props)
        latest.current = props
        const box = React.useRef<unknown>(null)
        const outerRef = props.ref
        const ref = React.useCallback(
          (value: unknown) => {
            box.current = value
            setRef(outerRef, value)
          },
          [outerRef]
        )
        const isSwitcher = props.inputId === SWITCHER
        const win = props.windowRef?.deref?.()

        React.useEffect(() => {
          if (!isSwitcher) return
          const doc = win?.document ?? document
          const local = new AbortController()
          const opts = {
            capture: true,
            signal: AbortSignal.any([this.api.signal, local.signal]),
          }
          doc.addEventListener(
            'keydown',
            (e) => this.onKeydown(e, latest.current, box.current),
            opts
          )
          doc.addEventListener('click', (e) => this.onClick(e), opts)
          return () => local.abort()
        }, [isSwitcher, win])

        return isSwitcher ? (
          <Original {...props} ref={ref} />
        ) : (
          <Original {...props} />
        )
      }
    )

    this.api.redux.patchThunk(
      'searchAutocompleteSuggestionAccept',
      (original) =>
        (args: AcceptArgs, ...rest: unknown[]) => {
          const alt = this.takeAlt()
          if ((args?.inputId ?? SWITCHER) !== SWITCHER)
            return original(args, ...rest)
          const index = args.selectedIndex
          const suggestions = args.suggestions
          if (
            args.shouldOpenInSplitView ||
            typeof index !== 'number' ||
            !Array.isArray(suggestions)
          )
            return original(args, ...rest)
          const suggestion = suggestions[index]
          const person = personOf(suggestion)
          if (!person || !this.isHuman(person.memberId))
            return original(args, ...rest)

          if (alt) {
            if (!person.isProfileRow) return original(args, ...rest)
            const asPerson = asPersonRow(suggestion, person.memberId)
            return original(
              {
                ...args,
                suggestions: withSuggestion(suggestions, index, asPerson),
              },
              ...rest
            )
          }

          const asProfile = asProfileRow(suggestion, person.memberId)
          const thunk: Thunk = original(
            {
              ...args,
              suggestions: withSuggestion(suggestions, index, asProfile),
            },
            ...rest
          )
          if (typeof thunk !== 'function') return thunk
          const tile = !!args.shouldOpenInTile
          // what Slack would have ranked higher in the switcher for opening the DM
          const visited = person.isProfileRow
            ? null
            : (suggestion.channel ?? suggestion.member ?? suggestion)?.id
          return Object.assign((...inner: unknown[]) => {
            // Slack's profile result ignores Cmd, so send the profile it opens to a new window instead
            this.windowFor = tile ? person.memberId : null
            let result: unknown
            try {
              result = thunk(...inner)
            } finally {
              this.windowFor = null
            }
            if (visited)
              this.api.redux
                .dispatchThunk('recordFrecencyEvent', {
                  id: visited,
                  text: args.userQuery,
                })
                .catch((err) => this.log('Could not record the visit', err))
            return result
          }, thunk)
        }
    )

    this.api.redux.patchThunk(
      'showMemberProfile',
      (original) =>
        (args: { memberId?: string }, ...rest: unknown[]) => {
          const thunk: Thunk = original(args, ...rest)
          const memberId = this.windowFor
          if (
            !memberId ||
            args?.memberId !== memberId ||
            typeof thunk !== 'function'
          )
            return thunk
          this.windowFor = null
          return Object.assign(() => {
            this.api.redux
              .dispatchThunk('openProfileInWindow', memberId)
              .catch((err) =>
                this.log('Could not open profile in a new window', err)
              )
          }, thunk)
        }
    )

    this.log('Started')
  }

  stop(): void {
    this.gesture = null
    this.windowFor = null
  }

  private onKeydown(e: KeyboardEvent, props: InputBoxProps, box: unknown) {
    if (e.key !== 'Enter' || e.isComposing || e.shiftKey) return
    if (!(e.target as Element | null)?.closest?.(SWITCHER_INPUT)) return
    this.gesture = { alt: e.altKey, at: Date.now() }
    // Slack's input has no binding for Cmd+Alt+Enter, so submit that one ourselves
    if (!e.altKey || !(IS_MAC ? e.metaKey : e.ctrlKey)) return
    const selected = props.suggestions?.[props.autocompleteSelectedIndex ?? 0]
    if (!personOf(selected)) return
    e.preventDefault()
    e.stopImmediatePropagation()
    const onEnter = (box as { onEnter?: (e: KeyboardEvent) => void } | null)
      ?.onEnter
    if (typeof onEnter === 'function') onEnter.call(box, e)
    else props.onEnter?.()
  }

  private onClick(e: MouseEvent) {
    if (e.button !== 0) return
    if (
      !(e.target as Element | null)?.closest?.(
        '.c-search_autocomplete__suggestion_item'
      )
    )
      return
    this.gesture = { alt: e.altKey, at: Date.now() }
  }

  private takeAlt(): boolean {
    const gesture = this.gesture
    this.gesture = null
    return !!gesture && gesture.alt && Date.now() - gesture.at < GESTURE_MS
  }

  private isHuman(memberId: string): boolean {
    const member = this.api.redux.getRawState()?.members?.[memberId]
    return !!member && !member.is_bot && !member.is_app_user
  }
}
