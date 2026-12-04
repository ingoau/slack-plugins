// Swipe messages and Activity items sideways with two fingers on a trackpad to run an action

import { type OptEditorProps, opt, type SelectOption, TautPlugin } from '$taut'

type Surface = 'channel' | 'thread' | 'activity'
type Side = 1 | -1
type Sides = Record<Side, boolean>
type CatalogEntry = { key: string; name: string }
type Catalog = { message: CatalogEntry[]; activity: CatalogEntry[] }
type Fiber = {
  memoizedProps?: Record<string, any> | null
  return?: Fiber | null
}
type MessageHandler = (
  event: Event,
  action: Record<string, unknown>,
  context: Record<string, unknown>,
  dispatch: unknown
) => unknown
type MessageContext = {
  channelId: string
  ts: string
  threadTs?: string
  rollup?: unknown
  messageContainerType: string
  viewContext: string
}
type MenuProps = {
  actions?: unknown
  autoClogProps?: { uiComponentName?: string }
}
type TemplateProps = { template?: unknown }

const SURFACE_TITLES: Record<Surface, string> = {
  channel: 'Channels, DMs & Unreads',
  thread: 'Threads',
  activity: 'Activity',
}

const ROW = '.c-virtual_list__item'
const ACTIVITY_LIST = '.p-activity_ia4_list'
const HOVER_BUTTONS = '[class*="activity_row_content__actions__"] button'
const MESSAGE_VIEWS = '.p-message_pane, .p-unreads_view'
const KIT_BG = '.c-message_kit__background'
const THREAD_PANES =
  '[data-qa="threads_flexpane"], .p-threads_flexpane, .p-threads_view'
const CATALOG_KEY = 'catalog'
const FIBER_HOPS = 80
const DEFAULT_EMOJI = 'white_check_mark'
const NOTHING = ' none'

const EDITORS = {
  channelRight: makeActionEditor('channel', 'Right'),
  channelLeft: makeActionEditor('channel', 'Left'),
  threadRight: makeActionEditor('thread', 'Right'),
  threadLeft: makeActionEditor('thread', 'Left'),
  activityRight: makeActionEditor('activity', 'Right'),
  activityLeft: makeActionEditor('activity', 'Left'),
}

export default class MessageSwipe extends TautPlugin<typeof MessageSwipe> {
  static readonly id = 'MessageSwipe'
  static readonly pluginName = 'Message Swipe'
  static readonly description =
    'Swipe messages and Activity items sideways with two fingers on a trackpad to run an action'
  static readonly authors = [
    { name: 'Ingo Wolf', url: 'https://github.com/ingoau' },
  ]
  static readonly category = 'messages'
  static readonly defaultConfig = {
    enabled: false,
    channelRight: actionOpt('channelRight', 'msg:comment'),
    channelLeft: actionOpt('channelLeft', 'msg:share_message'),
    threadRight: actionOpt('threadRight', 'msg:later'),
    threadLeft: actionOpt('threadLeft', 'msg:share_message'),
    activityRight: actionOpt('activityRight', 'act:read'),
    activityLeft: actionOpt('activityLeft', ''),
    threshold: opt.number(
      90,
      'How far (px) a message has to move before letting go runs the action',
      { label: 'Swipe distance', min: 40, max: 200 }
    ),
    runAt: opt.select(
      [
        { value: 'release', label: 'When you let go past the line' },
        { value: 'threshold', label: 'As soon as it crosses the line' },
      ],
      'release',
      'When the action runs',
      { label: 'Run the action' }
    ),
    flick: opt(
      true,
      'A fast flick runs the action even when it ends short of the line',
      { label: 'Quick flicks' }
    ),
    haptics: opt(
      true,
      'Taps the trackpad once when the swipe crosses the line, in Slack desktop on a Mac',
      { label: 'Haptic feedback' }
    ),
    direction: opt.select(
      [
        { value: 'natural', label: 'Natural' },
        { value: 'reversed', label: 'Not natural' },
      ],
      'natural',
      'Match the Natural scrolling setting in System Settings > Trackpad',
      { label: 'Scroll direction' }
    ),
  }

  private tuning!: Tuning
  private reveal!: Reveal
  private handler: MessageHandler | null | undefined
  private saved!: {
    get(): Catalog
    update(change: (value: Catalog) => Catalog): Promise<Catalog>
  }
  private catalog!: { get(): Catalog; set(value: Catalog): void }
  private hoverScan = false

  start(): void {
    this.reveal = new Reveal(
      () => matchMedia('(prefers-reduced-motion: reduce)').matches
    )
    this.tuning = {
      ...DEFAULT_TUNING,
      thresholdPx: this.config.threshold,
      maxTravelPx: Math.max(
        DEFAULT_TUNING.maxTravelPx,
        this.config.threshold + 60
      ),
      commit: this.config.runAt === 'threshold' ? 'threshold' : 'release',
      flingVelocity: this.config.flick ? DEFAULT_TUNING.flingVelocity : 0,
      haptic: this.config.haptics,
      direction: this.config.direction === 'reversed' ? 'reversed' : 'natural',
    }

    const saved = this.api.storage.store<Catalog>(CATALOG_KEY, emptyCatalog())
    const shared = new this.api.SharedStore<Catalog>(
      CATALOG_KEY,
      coerceCatalog(saved.get())
    )
    this.saved = saved
    this.catalog = shared
    const sync = () => shared.set(coerceCatalog(saved.get()))
    this.api.signal.addEventListener('abort', saved.subscribe(sync), {
      once: true,
    })
    saved.ready.then(sync, () => {})

    this.api.setStyle(REVEAL_CSS, 'reveal')
    this.discoverMenus()
    this.watch()
  }

  stop(): void {
    this.reveal?.dispose()
  }

  private discoverMenus(): void {
    this.api.patchComponent<MenuProps>('MAMenu', (Original) => (props) => {
      if (props.autoClogProps?.uiComponentName === 'message_actions_menu')
        this.remember('message', messageMenuEntries(props.actions))
      return <Original {...props} />
    })
    this.api.patchComponent<TemplateProps>(
      'MenuFromTemplate',
      (Original) => (props) => {
        if (isActivityTemplate(props.template))
          this.remember('activity', activityMenuEntries(props.template))
        return <Original {...props} />
      }
    )
    // every Activity row renders its hover toolbar, hidden until hovered
    this.api.patchComponent(
      'ActivityRowContentActions',
      (Original) => (props) => {
        this.scanHoverButtons()
        return <Original {...props} />
      }
    )
  }

  private scanHoverButtons(): void {
    if (this.hoverScan) return
    this.hoverScan = true
    setTimeout(() => {
      this.hoverScan = false
      if (this.api.signal.aborted) return
      const buttons = Array.from(
        document.querySelectorAll(`${ACTIVITY_LIST} ${HOVER_BUTTONS}`)
      ).map((button) => ({
        icon:
          button.querySelector('svg[data-qa]')?.getAttribute('data-qa') ?? '',
        label: button.getAttribute('aria-label') ?? '',
      }))
      this.remember('activity', hoverEntries(buttons))
    }, 500)
  }

  private remember(kind: keyof Catalog, found: CatalogEntry[]): void {
    const current = this.catalog.get()
    if (mergeEntries(current, kind, found) === current) return
    // menus call this while rendering, so the save waits until after
    queueMicrotask(() => {
      if (this.api.signal.aborted) return
      this.saved
        .update((value) => mergeEntries(coerceCatalog(value), kind, found))
        .catch((error) => this.log('could not save actions', error))
    })
  }

  private watch(): void {
    const engine = createSwipeEngine({
      tuning: () => this.tuning,
      findRow: (target) => this.findRow(target),
      sides: (row) => this.sides(row),
      haptic: () => navigator.vibrate?.(1),
      onStart: (row) => this.reveal.start(row),
      onMove: (row, state) => {
        const value = this.actionFor(row, state.side)
        this.reveal.move(
          row,
          state.offset,
          state.side,
          state.progress,
          state.armed !== 0,
          actionLook(value),
          actionLabel(value, this.catalog.get())
        )
      },
      onCommit: (row, side) => this.run(row, side),
      onEnd: (row) => this.reveal.end(row),
    })
    const { signal } = this.api
    signal.addEventListener('abort', () => engine.dispose(), { once: true })
    document.addEventListener('wheel', engine.onWheel, {
      capture: true,
      passive: false,
      signal,
    })
    window.addEventListener('blur', () => engine.cancel(), { signal })
  }

  private surfaceOf(row: Element): Surface | null {
    if (row.closest(ACTIVITY_LIST))
      return row.querySelector('.c-message_kit__hover') ? 'activity' : null
    if (!row.querySelector(KIT_BG)) return null
    if (row.closest(THREAD_PANES)) return 'thread'
    return row.closest(MESSAGE_VIEWS) ? 'channel' : null
  }

  private findRow(target: EventTarget | null): HTMLElement | null {
    const node = target as Element | null
    const row = node?.nodeType === 1 ? node.closest<HTMLElement>(ROW) : null
    if (!row || !this.surfaceOf(row)) return null
    return inHorizontalScroller(node as Element, row) ? null : row
  }

  private actionFor(row: Element, side: Side): string {
    const surface = this.surfaceOf(row)
    if (!surface) return ''
    const value = this.config[`${surface}${side === 1 ? 'Right' : 'Left'}`]
    return typeof value === 'string' ? value : ''
  }

  private sides(row: Element): Sides {
    return {
      1: parseAction(this.actionFor(row, 1)).kind !== 'none',
      [-1]: parseAction(this.actionFor(row, -1)).kind !== 'none',
    }
  }

  private run(row: HTMLElement, side: Side): void {
    const action = parseAction(this.actionFor(row, side))
    if (action.kind === 'none') return
    const box = row.getBoundingClientRect()
    const event = new MouseEvent('click', {
      view: window,
      bubbles: true,
      cancelable: true,
      clientX: box.left + box.width / 2,
      clientY: box.top + box.height / 2,
    })
    const fail = (error: unknown) => this.log('swipe action failed', error)

    if (action.kind === 'hover') {
      const button = Array.from(
        row.querySelectorAll<HTMLElement>(HOVER_BUTTONS)
      ).find(
        (el) =>
          el.querySelector('svg[data-qa]')?.getAttribute('data-qa') ===
          action.icon
      )
      if (!button) {
        this.log(`no "${action.icon}" button on this Activity item`)
        return
      }
      button.click()
      return
    }

    if (action.kind === 'activity') {
      const item = findProps(
        row,
        (props) => props.activityItem && typeof props.activityItem === 'object'
      )
      if (!item) {
        this.log('no Activity item under the swipe')
        return
      }
      this.runActivity(item.activityItem, action.key, event).catch(fail)
      return
    }

    const context = this.messageContext(row)
    if (!context) {
      this.log('no message under the swipe')
      return
    }
    try {
      if (action.kind === 'react') {
        const key = `message-${context.ts}-${context.channelId}`
        this.api.redux
          .dispatchThunk('changeReactionFromUserAction', {
            key,
            name: action.emoji,
          })
          .catch(fail)
        return
      }
      const handle = this.messageHandler()
      const store = this.api.redux.getStore()
      if (!handle || !store) {
        this.log("couldn't find Slack's message action handler")
        return
      }
      const descriptor =
        action.kind === 'app'
          ? { id: action.id, appId: action.appId }
          : { id: action.id }
      const bounds = {
        top: box.top,
        bottom: box.bottom,
        left: box.left,
        right: box.right,
        width: box.width,
        height: box.height,
        x: box.x,
        y: box.y,
      }
      const result = handle(
        event,
        descriptor,
        { ...context, targetBounds: bounds, focusMessageInput: true },
        store.dispatch
      )
      if (result instanceof Promise) result.catch(fail)
    } catch (error) {
      fail(error)
    }
  }

  private async runActivity(
    item: Record<string, any>,
    key: string,
    event: Event
  ): Promise<void> {
    const { redux } = this.api
    const template = item.channelId
      ? await redux.dispatchThunk('getActivityItemMenuTemplate', {
          origin: 'context_menu',
          channelId: item.channelId,
          ts: item.messageTs || item.ts,
          threadTs: item.threadTs,
          activityItem: item,
          isPeekMode: false,
          maybeClosePeek: () => {},
        })
      : await redux.dispatchThunk('getNonChannelActivityItemMenuTemplate', {
          activityItem: item,
          isDmTab: false,
          isPeekMode: false,
        })
    const entry = findTemplateItem(template, key)
    if (typeof entry?.click !== 'function') {
      this.log(`"${key}" isn't in this Activity item's menu`)
      return
    }
    await entry.click(event)
  }

  private messageHandler(): MessageHandler | null {
    if (this.handler) return this.handler
    this.handler =
      this.api.getExport<MessageHandler>(
        this.api.byName('handle_message_actions')
      ) ?? null
    return this.handler
  }

  private messageContext(row: HTMLElement): MessageContext | null {
    const start = row.querySelector(KIT_BG)
    let fiber: Fiber | null | undefined = start ? fiberOf(start) : null
    let message: Record<string, any> | undefined
    let containerType: string | undefined
    for (
      let hops = 0;
      fiber && hops < FIBER_HOPS && !(message && containerType);
      hops++, fiber = fiber.return
    ) {
      const props = fiber.memoizedProps
      if (!props || typeof props !== 'object') continue
      if (!containerType && typeof props.messageContainerType === 'string')
        containerType = props.messageContainerType
      if (
        !message &&
        typeof props.channelId === 'string' &&
        typeof props.ts === 'string'
      )
        message = props
    }
    if (!message) return null
    const { channelId, ts } = message
    const stored = this.api.redux.getStore()?.getState()?.messages?.[
      channelId
    ]?.[ts]
    const thread = this.surfaceOf(row) === 'thread'
    const viewContext =
      typeof message.viewContext === 'string'
        ? message.viewContext
        : (containerType ?? (thread ? 'Thread' : 'Channel'))
    return {
      channelId,
      ts,
      threadTs: message.threadTs ?? stored?.thread_ts,
      rollup: message.rollup,
      messageContainerType: containerType ?? viewContext,
      viewContext,
    }
  }
}

function actionOpt(key: keyof typeof EDITORS, value: string) {
  const [, surface, side] = key.match(/^(\w+?)(Right|Left)$/) ?? []
  const direction = side === 'Right' ? 'right' : 'left'
  return opt(
    value,
    `What a swipe ${direction} runs in ${SURFACE_TITLES[surface as Surface]}`,
    {
      label: `${SURFACE_TITLES[surface as Surface]}: swipe ${direction}`,
      editor: EDITORS[key],
      check: (next) =>
        next === '' || parseAction(next).kind !== 'none'
          ? null
          : 'Not a swipe action',
    }
  )
}

function fiberOf(node: Element): Fiber | null {
  const key = Object.keys(node).find((name) => name.startsWith('__reactFiber$'))
  return key ? (node as any)[key] : null
}

function findProps(
  row: HTMLElement,
  test: (props: Record<string, any>) => unknown
): Record<string, any> | null {
  let start: Element | null = rowContent(row)
  while (start?.firstElementChild) start = start.firstElementChild
  let fiber = start ? fiberOf(start) : null
  for (
    let hops = 0;
    fiber && hops < FIBER_HOPS;
    hops++, fiber = fiber.return ?? null
  ) {
    const props = fiber.memoizedProps
    if (props && typeof props === 'object' && test(props)) return props
  }
  return null
}

function inHorizontalScroller(from: Element, stop: Element): boolean {
  for (
    let el: Element | null = from;
    el && el !== stop;
    el = el.parentElement
  ) {
    if (el.scrollWidth > el.clientWidth + 1) {
      const overflow = getComputedStyle(el).overflowX
      if (overflow === 'auto' || overflow === 'scroll') return true
    }
  }
  return false
}

// Settings

const EDITOR_CSS = `
.taut-message-swipe__editor { display: flex; gap: 6px; align-items: center; }
.taut-message-swipe__editor > :first-child { flex: 1; min-width: 0; }
.taut-message-swipe__emoji {
  width: 160px; height: 32px; padding: 0 8px; border-radius: 6px;
  border: 1px solid var(--dt_color-otl-pry); background: var(--dt_color-base-pry);
  color: inherit; font: inherit;
}
.taut-message-swipe__emoji[aria-invalid='true'] { border-color: var(--dt_color-otl-err, #e01e5a); }
`

function makeActionEditor(surface: Surface, side: 'Right' | 'Left') {
  return function ActionEditor({
    value,
    onChange,
    label,
    api,
  }: OptEditorProps<string>) {
    React.useEffect(
      () => api.setStyle(EDITOR_CSS, `editor-${surface}-${side}`),
      [api]
    )
    const stored = api.sharedFrom<Catalog>(MessageSwipe.id, CATALOG_KEY).use()
    const catalog = React.useMemo(() => coerceCatalog(stored), [stored])
    const parsed = parseAction(value)
    const reactValue =
      parsed.kind === 'react' ? value : `react:${DEFAULT_EMOJI}`
    const options = actionOptions(surface, catalog, value, reactValue)
    const selected = parsed.kind === 'react' ? reactValue : value || NOTHING
    return (
      <div className="taut-message-swipe__editor">
        <api.elements.BasicSelect
          selectId={`taut-message-swipe__${surface}-${side}`}
          ariaLabel={label}
          options={options}
          selectedOption={options.find((option) => option.value === selected)}
          width="100%"
          onSelectionChange={(option) =>
            onChange(option.value === NOTHING ? '' : option.value)
          }
        />
        {parsed.kind === 'react' && (
          <EmojiField
            value={parsed.emoji}
            label={`${label}: emoji name`}
            save={(emoji) => onChange(`react:${emoji}`)}
          />
        )}
      </div>
    )
  }
}

function actionOptions(
  surface: Surface,
  catalog: Catalog,
  value: string,
  reactValue: string
): SelectOption[] {
  const activity = surface === 'activity'
  const found = activity ? catalog.activity : catalog.message
  const entries = activity
    ? [
        ...HOVER_SEEDS,
        ...found.filter((entry) => entry.key.startsWith('hover:')),
        ...ACTIVITY_SEEDS,
        ...found.filter((entry) => !entry.key.startsWith('hover:')),
      ]
    : [
        ...MESSAGE_SEEDS,
        ...found.filter((entry) => !entry.key.startsWith('app:')),
        ...found.filter((entry) => entry.key.startsWith('app:')),
      ]
  const options: SelectOption[] = [{ value: NOTHING, label: 'Nothing' }]
  const seen = new Set<string>()
  for (const entry of entries) {
    if (seen.has(entry.key)) continue
    seen.add(entry.key)
    options.push({ value: entry.key, label: entry.name })
  }
  if (!activity)
    options.push({ value: reactValue, label: 'React with an emoji…' })
  const known = !value || parseAction(value).kind === 'react' || seen.has(value)
  if (!known)
    options.splice(1, 0, {
      value,
      label: `${value.replace(/^\w+:/, '')} (not available here yet)`,
    })
  return options
}

function EmojiField({
  value,
  save,
  label,
}: {
  value: string
  save: (emoji: string) => void
  label: string
}) {
  const [draft, setDraft] = React.useState(value)
  React.useEffect(() => setDraft(value), [value])
  const commit = () => {
    const emoji = normalizeEmoji(draft)
    if (emoji && emoji !== value) save(emoji)
    else setDraft(value)
  }
  return (
    <input
      className="taut-message-swipe__emoji"
      type="text"
      aria-label={label}
      aria-invalid={!normalizeEmoji(draft)}
      spellCheck={false}
      value={draft}
      placeholder={DEFAULT_EMOJI}
      onChange={(event) => setDraft(event.currentTarget.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === 'Enter') commit()
        if (event.key === 'Escape') setDraft(value)
      }}
    />
  )
}

// Actions
//   msg:<id>            a message menu or hover action
//   app:<appId>:<id>    an app's message shortcut
//   react:<emoji>       toggle a reaction
//   act:<key>           an Activity menu item (elementName, or a toggle group)
//   actlabel:<label>    an Activity menu item Slack gives no elementName
//   hover:<icon>        a button in an Activity item's hover toolbar, by icon

const MESSAGE_SEEDS: CatalogEntry[] = [
  { key: 'msg:comment', name: 'Reply in thread' },
  { key: 'msg:add_reaction', name: 'Add reaction…' },
  { key: 'msg:share_message', name: 'Forward message…' },
  { key: 'msg:add_to_later_todos', name: 'Add to-do' },
  { key: 'msg:later', name: 'Add to saved' },
  { key: 'msg:mark_unread', name: 'Mark unread' },
  { key: 'msg:remind_later', name: 'Add a reminder…' },
  { key: 'msg:subscribe', name: 'Turn notifications for replies on/off' },
  { key: 'msg:copy_link', name: 'Copy link' },
  { key: 'msg:copy_text', name: 'Copy message' },
  { key: 'msg:edit_message', name: 'Edit message' },
  { key: 'msg:pin', name: 'Pin to channel' },
  { key: 'msg:add_to_list', name: 'Add to list…' },
  { key: 'msg:delete_message', name: 'Delete message…' },
]

// Activity menu items that change name with state, each group matches either one
const ACTIVITY_TOGGLES: Record<
  string,
  { name: string; elementNames?: RegExp; labels?: string[] }
> = {
  read: {
    name: 'Mark as read / unread',
    elementNames: /^activity_mark_as_(un)?read$/,
  },
  follow: {
    name: 'Turn notifications for replies on/off',
    elementNames: /^activity_(stop|start)_following_thread$/,
  },
  todo: {
    name: 'Add / remove to-do',
    labels: ['Add to-do', 'Remove to-do'],
  },
  later: {
    name: 'Save for later / remove from Later',
    labels: ['Save for later', 'Remove from Later'],
  },
  mute: {
    name: 'Mute / unmute channel',
    elementNames: /^activity_(un)?mute$/,
  },
  // Slack only names these on some item types
  split: {
    name: 'Open in split view',
    elementNames: /^activity_open_split_view$/,
    labels: ['Open in split view'],
  },
  window: {
    name: 'Open in new window',
    elementNames: /^activity_open_new_window$/,
    labels: ['Open in new window'],
  },
}

const ACTIVITY_SEEDS: CatalogEntry[] = [
  { key: 'act:read', name: ACTIVITY_TOGGLES.read.name },
  { key: 'act:todo', name: ACTIVITY_TOGGLES.todo.name },
  { key: 'act:later', name: ACTIVITY_TOGGLES.later.name },
  { key: 'act:activity_remind_me_twenty_min', name: 'Remind me in 20 minutes' },
  { key: 'act:activity_remind_me_one_hour', name: 'Remind me in 1 hour' },
  { key: 'act:activity_remind_me_three_hours', name: 'Remind me in 3 hours' },
  { key: 'act:activity_remind_me_tomorrow', name: 'Remind me tomorrow' },
  { key: 'act:activity_remind_me_next_week', name: 'Remind me next week' },
  { key: 'act:activity_remind_me_custom', name: 'Remind me… (custom)' },
  { key: 'act:follow', name: ACTIVITY_TOGGLES.follow.name },
  { key: 'act:activity_copy_link', name: 'Copy link' },
  { key: 'act:activity_clear_all_before', name: 'Clear all before…' },
  { key: 'act:activity_open_in_home', name: 'Open in home' },
  { key: 'act:split', name: ACTIVITY_TOGGLES.split.name },
  { key: 'act:window', name: ACTIVITY_TOGGLES.window.name },
  { key: 'act:mute', name: ACTIVITY_TOGGLES.mute.name },
]

// read / unread is left to `act:read`
const HOVER_SEEDS: CatalogEntry[] = [
  { key: 'hover:eraser', name: 'Clear notification' },
  { key: 'hover:check', name: 'Mark complete' },
  { key: 'hover:clock', name: 'Reschedule…' },
]

const HOVER_SKIP = new Set([
  'mark-as-read',
  'mark-as-unread',
  'ellipsis-vertical-filled',
])

const MAX_ENTRIES = 300
const MAX_TEXT = 160

function hoverEntries(
  buttons: { icon: string; label: string }[]
): CatalogEntry[] {
  return buttons
    .filter(
      ({ icon, label }) =>
        /^[\w-]{1,60}$/.test(icon) && label && !HOVER_SKIP.has(icon)
    )
    .map(({ icon, label }) => ({ key: `hover:${icon}`, name: label }))
}

function emptyCatalog(): Catalog {
  return { message: [], activity: [] }
}

function coerceCatalog(value: unknown): Catalog {
  const catalog = emptyCatalog()
  if (!value || typeof value !== 'object') return catalog
  for (const kind of ['message', 'activity'] as const) {
    const list = (value as Record<string, unknown>)[kind]
    if (!Array.isArray(list)) continue
    const seen = new Set<string>()
    for (const entry of list.slice(0, MAX_ENTRIES)) {
      if (!entry || typeof entry !== 'object') continue
      const { key, name } = entry as Record<string, unknown>
      if (
        typeof key !== 'string' ||
        typeof name !== 'string' ||
        !key ||
        key.length > MAX_TEXT ||
        seen.has(key)
      )
        continue
      seen.add(key)
      catalog[kind].push({ key, name: name.slice(0, MAX_TEXT) })
    }
  }
  return catalog
}

// the same object back when nothing is new
function mergeEntries(
  catalog: Catalog,
  kind: keyof Catalog,
  found: CatalogEntry[]
): Catalog {
  const known = new Set(catalog[kind].map((entry) => entry.key))
  const seeds = new Set(
    (kind === 'message'
      ? MESSAGE_SEEDS
      : [...ACTIVITY_SEEDS, ...HOVER_SEEDS]
    ).map((entry) => entry.key)
  )
  const added = found.filter((entry) => {
    if (!entry.key || known.has(entry.key) || seeds.has(entry.key)) return false
    known.add(entry.key)
    return true
  })
  if (!added.length) return catalog
  return {
    ...catalog,
    [kind]: [...catalog[kind], ...added].slice(-MAX_ENTRIES),
  }
}

type MenuAction = {
  id?: unknown
  appId?: unknown
  name?: unknown
  description?: unknown
  submenuActions?: MenuAction[]
}

function messageMenuEntries(groups: unknown): CatalogEntry[] {
  if (!Array.isArray(groups)) return []
  const entries: CatalogEntry[] = []
  const visit = (action: MenuAction, parent?: string) => {
    if (
      !action ||
      typeof action.id !== 'string' ||
      typeof action.name !== 'string'
    )
      return
    if (Array.isArray(action.submenuActions) && action.submenuActions.length) {
      for (const child of action.submenuActions) visit(child, action.name)
      return
    }
    if (action.id === 'browse_apps') return
    const app = typeof action.appId === 'string' ? action.appId : ''
    const label =
      app && typeof action.description === 'string'
        ? `${action.name} (${action.description})`
        : action.name
    entries.push({
      key: app ? `app:${app}:${action.id}` : `msg:${action.id}`,
      name: parent && !app ? `${parent} › ${label}` : label,
    })
  }
  for (const group of groups)
    if (Array.isArray(group)) for (const action of group) visit(action)
  return entries
}

type TemplateItem = {
  type?: unknown
  label?: unknown
  className?: unknown
  click?: unknown
  submenu?: TemplateItem[]
  autoClogProps?: { elementName?: unknown }
}

function* templateLeaves(
  template: unknown,
  parent?: string
): Generator<[TemplateItem, string | undefined]> {
  if (!Array.isArray(template)) return
  for (const item of template as TemplateItem[]) {
    if (!item || item.type === 'separator') continue
    const label = typeof item.label === 'string' ? item.label : undefined
    if (Array.isArray(item.submenu)) yield* templateLeaves(item.submenu, label)
    else if (typeof item.click === 'function') yield [item, parent]
  }
}

function isActivityTemplate(template: unknown): boolean {
  return (
    Array.isArray(template) &&
    template.some((item: TemplateItem) => {
      if (!item || typeof item !== 'object') return false
      const name = item.autoClogProps?.elementName
      return (
        (typeof item.className === 'string' &&
          item.className.includes('p-activity_item_context_menu__item')) ||
        (typeof name === 'string' && name.startsWith('activity_'))
      )
    })
  )
}

function toggleFor(item: TemplateItem): string | undefined {
  const name = item.autoClogProps?.elementName
  for (const [key, toggle] of Object.entries(ACTIVITY_TOGGLES)) {
    if (
      toggle.elementNames &&
      typeof name === 'string' &&
      toggle.elementNames.test(name)
    )
      return key
    if (
      toggle.labels &&
      typeof item.label === 'string' &&
      toggle.labels.includes(item.label)
    )
      return key
  }
  return undefined
}

function activityKey(item: TemplateItem): string | undefined {
  const toggle = toggleFor(item)
  if (toggle) return `act:${toggle}`
  const name = item.autoClogProps?.elementName
  if (typeof name === 'string' && name) return `act:${name}`
  return typeof item.label === 'string' && item.label
    ? `actlabel:${item.label}`
    : undefined
}

function activityMenuEntries(template: unknown): CatalogEntry[] {
  const entries: CatalogEntry[] = []
  for (const [item, parent] of templateLeaves(template)) {
    const key = activityKey(item)
    if (!key || typeof item.label !== 'string') continue
    const toggle = key.startsWith('act:')
      ? ACTIVITY_TOGGLES[key.slice(4)]
      : undefined
    entries.push({
      key,
      name: toggle?.name ?? (parent ? `${parent} › ${item.label}` : item.label),
    })
  }
  return entries
}

function findTemplateItem(
  template: unknown,
  key: string
): TemplateItem | undefined {
  for (const [item] of templateLeaves(template))
    if (activityKey(item) === key) return item
  return undefined
}

type ParsedAction =
  | { kind: 'none' }
  | { kind: 'message'; id: string }
  | { kind: 'app'; appId: string; id: string }
  | { kind: 'react'; emoji: string }
  | { kind: 'activity'; key: string }
  | { kind: 'hover'; icon: string }

function parseAction(value: unknown): ParsedAction {
  if (typeof value !== 'string' || !value) return { kind: 'none' }
  const colon = value.indexOf(':')
  const prefix = value.slice(0, colon)
  const rest = value.slice(colon + 1)
  if (colon < 1 || !rest) return { kind: 'none' }
  switch (prefix) {
    case 'msg':
      return { kind: 'message', id: rest }
    case 'app': {
      const split = rest.indexOf(':')
      return split > 0 && split < rest.length - 1
        ? {
            kind: 'app',
            appId: rest.slice(0, split),
            id: rest.slice(split + 1),
          }
        : { kind: 'none' }
    }
    case 'react': {
      const emoji = normalizeEmoji(rest)
      return emoji ? { kind: 'react', emoji } : { kind: 'none' }
    }
    case 'act':
    case 'actlabel':
      return { kind: 'activity', key: value }
    case 'hover':
      return /^[\w-]{1,60}$/.test(rest)
        ? { kind: 'hover', icon: rest }
        : { kind: 'none' }
    default:
      return { kind: 'none' }
  }
}

// `:+1:` or `+1` to `+1`, empty when it can't be an emoji name
function normalizeEmoji(text: string): string {
  const name = text.trim().replace(/^:+|:+$/g, '')
  return /^[\w+\-']{1,100}(::skin-tone-[2-6])?$/.test(name) ? name : ''
}

function actionLabel(value: string, catalog: Catalog): string {
  const parsed = parseAction(value)
  if (parsed.kind === 'none') return ''
  if (parsed.kind === 'react') return `React :${parsed.emoji}:`
  const entry = [
    ...MESSAGE_SEEDS,
    ...ACTIVITY_SEEDS,
    ...HOVER_SEEDS,
    ...catalog.message,
    ...catalog.activity,
  ].find((item) => item.key === value)
  if (entry) return entry.name.replace(/^.* › /, '').replace(/…$/, '')
  if (parsed.kind === 'activity')
    return parsed.key.replace(/^act(label)?:/, '').replaceAll('_', ' ')
  if (parsed.kind === 'hover') return parsed.icon.replaceAll('-', ' ')
  return parsed.id.replaceAll('_', ' ')
}

type Look = { icon: string; color: string }

const LOOKS: [RegExp, Look][] = [
  [/^msg:(comment|quote_reply)$/, { icon: 'reply', color: '#1d9bd1' }],
  [/^hover:eraser$/, { icon: 'clear', color: '#e01e5a' }],
  [/^hover:check$/, { icon: 'check', color: '#2bac76' }],
  [/^hover:clock$/, { icon: 'clock', color: '#7c3085' }],
  [
    /^msg:(later|star|save)$|^act:later$/,
    { icon: 'bookmark', color: '#e01e5a' },
  ],
  [/^msg:add_to_later_todos$|^act:todo$/, { icon: 'check', color: '#2bac76' }],
  [
    /^msg:mark_(thread_)?unread$|^act:read$/,
    { icon: 'unread', color: '#e8912d' },
  ],
  [/^msg:share_message$/, { icon: 'forward', color: '#2bac76' }],
  [/^msg:copy_link$|_copy_link$/, { icon: 'link', color: '#616061' }],
  [/^msg:copy_text$/, { icon: 'copy', color: '#616061' }],
  [/^msg:remind|remind_me/, { icon: 'clock', color: '#7c3085' }],
  [/^msg:(add_reaction)$|^react:/, { icon: 'emoji', color: '#ecb22e' }],
  [/^msg:delete_message$/, { icon: 'trash', color: '#e01e5a' }],
  [/^msg:edit_message$/, { icon: 'edit', color: '#1264a3' }],
  [/^msg:pin$/, { icon: 'pin', color: '#e8912d' }],
  [/^msg:subscribe$|^act:(follow|mute)$/, { icon: 'bell', color: '#1264a3' }],
  [/open|^act:(split|window)$/, { icon: 'open', color: '#1264a3' }],
]

function actionLook(value: string): Look {
  for (const [test, look] of LOOKS) if (test.test(value)) return look
  return { icon: 'bolt', color: '#616061' }
}

// The row sliding sideways and the action revealed behind it

const ROW_CLASS = 'taut-message-swipe--active'
const BG_CLASS = 'taut-message-swipe__background'
const SETTLE_MS = 320
const KIT = '.c-message_kit__background, .c-message_kit__hover'

// some rows start with hidden aria-label spans, so slide the child holding the message
function rowContent(row: HTMLElement): HTMLElement | null {
  for (const child of Array.from(row.children)) {
    if (child.classList.contains(BG_CLASS)) continue
    if (child.matches(KIT) || child.querySelector(KIT))
      return child as HTMLElement
  }
  return null
}

const svg = (body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`

const ICONS: Record<string, string> = {
  reply: svg(
    '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>'
  ),
  bookmark: svg('<path d="M6 3.5h12v17l-6-4.2-6 4.2z"/>'),
  check: svg(
    '<circle cx="12" cy="12" r="8.5"/><path d="m8.5 12 2.5 2.5 4.5-5"/>'
  ),
  unread: svg(
    '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/>'
  ),
  forward: svg(
    '<path d="M15 4l5 5-5 5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>'
  ),
  link: svg(
    '<path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1"/><path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1"/>'
  ),
  copy: svg(
    '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>'
  ),
  clock: svg(
    '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5M5 3 2 6M19 3l3 3"/>'
  ),
  emoji: svg(
    '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0"/><path d="M9 9.5h.01M15 9.5h.01"/>'
  ),
  trash: svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
  edit: svg('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>'),
  pin: svg('<path d="M12 17v5M9 3h6l-1 6 4 4H6l4-4z"/>'),
  bell: svg(
    '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>'
  ),
  open: svg(
    '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'
  ),
  clear: svg(
    '<path d="M10 20h10"/><path d="m4.6 15.6 9-9a2 2 0 0 1 2.8 0l2 2a2 2 0 0 1 0 2.8L10 20H8.4z"/><path d="m9 11 4 4"/>'
  ),
  bolt: svg('<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>'),
}

const REVEAL_CSS = `
.${ROW_CLASS} { overflow: hidden !important; }
.${ROW_CLASS} .c-message_actions__container,
.${ROW_CLASS} [class*="activity_row_content__actions__"] { visibility: hidden !important; }
.${BG_CLASS} {
  position: absolute;
  inset: 0;
  pointer-events: none;
  --p: 0;
  --c: #616061;
  color: var(--c);
  background: color-mix(in srgb, var(--c) calc(14% + var(--p) * 36%), var(--taut-message-swipe-base, transparent));
  transition: background-color 120ms linear;
}
.${BG_CLASS}.${BG_CLASS}--armed { background: var(--c); color: #fff; }
.${BG_CLASS}.${BG_CLASS}--leaving { opacity: 0; transition: opacity var(--settle, 260ms) ease-out; }
.${BG_CLASS} > span {
  position: absolute;
  top: 50%;
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: calc(100% - 44px);
  font-size: 13px;
  font-weight: 700;
  white-space: nowrap;
  transform: translateY(-50%) scale(calc(0.75 + var(--p) * 0.25));
  opacity: calc(0.35 + var(--p) * 0.65);
  transition: transform 160ms cubic-bezier(0.34, 1.56, 0.64, 1);
}
.${BG_CLASS} > span > b { overflow: hidden; text-overflow: ellipsis; font-weight: inherit; }
.${BG_CLASS} svg { flex: none; }
.${BG_CLASS}[data-side='1'] > span { left: 22px; }
.${BG_CLASS}[data-side='-1'] > span { right: 22px; flex-direction: row-reverse; }
.${BG_CLASS}.${BG_CLASS}--armed > span { transform: translateY(-50%) scale(1.12); }
@media (prefers-reduced-motion: reduce) {
  .${BG_CLASS} > span, .${BG_CLASS}.${BG_CLASS}--leaving { transition: none; }
}
`

type Parts = {
  bg: HTMLElement
  label: HTMLElement
  content: HTMLElement
  key: string
}

class Reveal {
  private parts = new Map<HTMLElement, Parts>()
  private timers = new Map<HTMLElement, ReturnType<typeof setTimeout>>()

  constructor(private readonly reducedMotion: () => boolean) {}

  start(row: HTMLElement): void {
    const content = rowContent(row)
    if (!content) return
    this.finish(row)
    const doc = row.ownerDocument
    const bg = doc.createElement('div')
    bg.className = BG_CLASS
    bg.setAttribute('aria-hidden', 'true')
    const label = doc.createElement('span')
    bg.append(label)
    const base = opaqueBackground(row)
    bg.style.setProperty('--taut-message-swipe-base', base)
    content.style.setProperty('transition', 'none')
    content.style.setProperty('background-color', base)
    row.prepend(bg)
    row.classList.add(ROW_CLASS)
    this.parts.set(row, { bg, label, content, key: '' })
  }

  move(
    row: HTMLElement,
    offset: number,
    side: Side,
    progress: number,
    armed: boolean,
    look: Look,
    text: string
  ): void {
    const parts = this.parts.get(row)
    if (!parts) return
    const { bg, label, content } = parts
    const key = `${side}|${look.icon}|${text}`
    if (parts.key !== key) {
      parts.key = key
      const doc = row.ownerDocument
      const icon = new DOMParser().parseFromString(
        ICONS[look.icon] ?? ICONS.bolt,
        'image/svg+xml'
      )
      const name = doc.createElement('b')
      name.textContent = text
      label.replaceChildren(doc.importNode(icon.documentElement, true), name)
      bg.dataset.side = String(side)
      bg.style.setProperty('--c', look.color)
    }
    bg.style.setProperty('--p', Math.min(1, progress).toFixed(3))
    bg.classList.toggle(`${BG_CLASS}--armed`, armed)
    content.style.setProperty('transform', `translateX(${offset.toFixed(2)}px)`)
  }

  end(row: HTMLElement): void {
    const parts = this.parts.get(row)
    if (!parts) return
    const { bg, content } = parts
    const ms = this.reducedMotion() ? 0 : SETTLE_MS
    content.style.setProperty(
      'transition',
      ms ? `transform ${ms}ms cubic-bezier(0.34, 1.32, 0.64, 1)` : 'none'
    )
    content.style.setProperty('transform', 'translateX(0px)')
    bg.style.setProperty('--settle', `${Math.round(ms * 0.8)}ms`)
    bg.classList.add(`${BG_CLASS}--leaving`)
    clearTimeout(this.timers.get(row))
    this.timers.set(
      row,
      setTimeout(() => this.finish(row), ms + 40)
    )
  }

  finish(row: HTMLElement): void {
    clearTimeout(this.timers.get(row))
    this.timers.delete(row)
    const parts = this.parts.get(row)
    if (!parts) return
    this.parts.delete(row)
    parts.bg.remove()
    const { style } = parts.content
    for (const name of ['transition', 'transform', 'background-color'])
      style.removeProperty(name)
    if (!style.length) parts.content.removeAttribute('style')
    row.classList.remove(ROW_CLASS)
  }

  dispose(): void {
    for (const row of this.parts.keys()) this.finish(row)
  }
}

// the colour behind the row, so the sliding content covers the reveal
function opaqueBackground(row: HTMLElement): string {
  for (let el: Element | null = row; el; el = el.parentElement) {
    const color = getComputedStyle(el).backgroundColor
    if (color && color !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(color))
      return color
  }
  return 'var(--dt_color-base-pry, #fff)'
}

// Trackpad swipes from `wheel` events alone. Pages get no scroll phases, so the
// end of a swipe is guessed from the stream: a gap in the events, or a run of
// shrinking deltas (AppKit's momentum after the fingers lift).

type Tuning = {
  thresholdPx: number
  hysteresisPx: number
  maxTravelPx: number
  resistance: number
  axisLockPx: number
  axisRatio: number
  direction: 'natural' | 'reversed'
  commit: 'release' | 'threshold'
  idleMs: number
  holdMs: number
  holdMinDelta: number
  decayEvents: number
  decayMinDelta: number
  decayRatio: number
  flingVelocity: number
  haptic: boolean
  newTouchGapMs: number
  newTouchDrop: number
}

const DEFAULT_TUNING: Tuning = {
  thresholdPx: 90,
  hysteresisPx: 12,
  maxTravelPx: 200,
  resistance: 0.5,
  axisLockPx: 6,
  axisRatio: 1.5,
  direction: 'natural',
  commit: 'release',
  idleMs: 120,
  holdMs: 300,
  holdMinDelta: 3,
  decayEvents: 4,
  decayMinDelta: 12,
  decayRatio: 0.85,
  flingVelocity: 5,
  haptic: true,
  newTouchGapMs: 25,
  newTouchDrop: 0.6,
}

type MoveState = {
  offset: number
  side: Side
  progress: number
  armed: Side | 0
}
type CommitHow = 'threshold' | 'release' | 'fling'

type EngineOptions = {
  tuning: () => Tuning
  findRow(target: EventTarget | null): HTMLElement | null
  sides(row: HTMLElement): Sides
  haptic(): void
  onStart(row: HTMLElement): void
  onMove(row: HTMLElement, state: MoveState): void
  onCommit(row: HTMLElement, side: Side, how: CommitHow): void
  onEnd(row: HTMLElement, committed: boolean): void
}

type Stage = 'idle' | 'deciding' | 'tracking' | 'passthrough' | 'coasting'
type Sample = { t: number; fx: number; abs: number }

// above this in one event (px), the first event of a stream is a mouse wheel notch
const NOTCH_PX = 50
const NO_SIDES: Sides = { 1: false, [-1]: false }

function isCoarseWheel(event: WheelEvent): boolean {
  if (event.deltaMode !== 0 || event.shiftKey) return true
  return Math.max(Math.abs(event.deltaX), Math.abs(event.deltaY)) >= NOTCH_PX
}

function shapeTravel(raw: number, tuning: Tuning): number {
  const thr = tuning.thresholdPx
  const max = Math.max(tuning.maxTravelPx, thr + 1)
  const a = Math.abs(raw)
  let d = a <= thr ? a : thr + (a - thr) * (1 - tuning.resistance)
  if (d > max) {
    const over = d - max
    d = max + (40 * over) / (40 + over)
  }
  return Math.sign(raw) * d
}

// the last decayEvents+1 deltas look like momentum: one way, never growing, dropping off
function isDecaying(hist: Sample[], tuning: Tuning): boolean {
  const n = tuning.decayEvents
  if (hist.length < n + 1) return false
  const run = hist.slice(-(n + 1))
  if (run[0].abs < tuning.decayMinDelta) return false
  for (let i = 1; i < run.length; i++) {
    if (
      run[i].abs > run[i - 1].abs ||
      Math.sign(run[i].fx) !== Math.sign(run[0].fx)
    )
      return false
  }
  return run[n].abs <= run[0].abs * tuning.decayRatio
}

function createSwipeEngine(opts: EngineOptions) {
  const now = () => performance.now()
  let stage: Stage = 'idle'
  let row: HTMLElement | null = null
  let sides: Sides = NO_SIDES
  let raw = 0
  let offset = 0
  let armed: Side | 0 = 0
  let accX = 0
  let accY = 0
  let lastT = Number.NEGATIVE_INFINITY
  let lastMag = 0
  let lastDx = 0
  let hist: Sample[] = []
  let samples: { t: number; raw: number }[] = []
  let timer: ReturnType<typeof setTimeout> | undefined

  const allowed = (value: number) =>
    value > 0 ? sides[1] : value < 0 ? sides[-1] : true

  function onWheel(event: WheelEvent) {
    const tuning = opts.tuning()
    // the event's own time, so events queued behind a slow render keep their real spacing
    const t = event.timeStamp > 0 ? event.timeStamp : now()
    const gap = t - lastT
    const ax = Math.abs(event.deltaX)
    const ay = Math.abs(event.deltaY)
    // a finger resting mid-swipe sends nothing, so a pause there isn't a lift yet
    const held =
      stage === 'tracking' &&
      lastMag >= tuning.holdMinDelta &&
      gap <= tuning.holdMs &&
      ax >= ay
    const fresh = gap > tuning.idleMs && !held
    const mag = Math.max(ax, ay)
    // after a swipe, a new gesture shows as a sudden drop, a turn to vertical, or a reversal
    const dropped =
      (stage === 'coasting' || stage === 'passthrough') &&
      tuning.newTouchDrop > 0 &&
      gap >= tuning.newTouchGapMs &&
      lastMag >= 4 &&
      mag <= lastMag * tuning.newTouchDrop
    const turned =
      stage === 'coasting' &&
      ((ay >= 4 && ay > 2 * ax) ||
        (ax >= 2 &&
          lastDx !== 0 &&
          Math.sign(event.deltaX) !== Math.sign(lastDx)))
    const newTouch = !fresh && (dropped || turned)
    const prevStage = stage

    if (fresh) {
      if (stage === 'tracking') release(tuning)
      if (stage !== 'idle') stage = 'idle'
    } else if (newTouch) {
      stage = 'idle'
    }
    lastT = t
    lastMag = mag
    if (event.deltaX) lastDx = event.deltaX
    schedule(tuning)

    let consumed = false
    if (stage === 'coasting') {
      consumed = true
    } else if (stage === 'idle') {
      const found = opts.findRow(event.target)
      if (!found || isCoarseWheel(event)) {
        stage = 'passthrough'
      } else {
        sides = opts.sides(found)
        if (!sides[1] && !sides[-1]) stage = 'passthrough'
        else {
          row = found
          accX = 0
          accY = 0
          stage = 'deciding'
        }
      }
    }

    const fx = tuning.direction === 'reversed' ? event.deltaX : -event.deltaX
    if (stage === 'deciding' && row) {
      accX += fx
      accY += event.deltaY
      if (Math.hypot(accX, accY) < tuning.axisLockPx) {
        // Chromium only lets the rest of a stream be cancelled if its first event was
        consumed = Math.abs(accX) >= Math.abs(accY)
      } else if (Math.abs(accX) > tuning.axisRatio * Math.abs(accY)) {
        stage = 'tracking'
        raw = 0
        offset = 0
        armed = 0
        samples = []
        hist = [{ t, fx, abs: Math.abs(fx) }]
        opts.onStart(row)
        move(accX, t, tuning)
        consumed = true
      } else {
        stage = 'passthrough'
      }
    } else if (stage === 'tracking' && prevStage === 'tracking') {
      move(fx, t, tuning)
      consumed = true
      hist.push({ t, fx, abs: Math.abs(fx) })
      if (hist.length > tuning.decayEvents + 2) hist.shift()
      if (stage === 'tracking' && isDecaying(hist, tuning)) lift(tuning)
    } else if (stage === 'tracking') {
      consumed = true
    }

    if (consumed && event.cancelable) event.preventDefault()
  }

  function setArmed(next: Side | 0, tuning: Tuning, quiet = false) {
    if (next === armed) return
    armed = next
    if (next !== 0 && !quiet && tuning.haptic) {
      try {
        opts.haptic()
      } catch {}
    }
  }

  function update(tuning: Tuning) {
    if (!row) return
    const side: Side = offset >= 0 ? 1 : -1
    opts.onMove(row, {
      offset,
      side,
      progress: Math.abs(offset) / tuning.thresholdPx,
      armed,
    })
  }

  function move(delta: number, t: number, tuning: Tuning) {
    raw += delta
    if (!allowed(raw)) raw = 0
    offset = shapeTravel(raw, tuning)
    samples.push({ t, raw })
    while (samples.length > 2 && t - samples[0].t > 80) samples.shift()

    const a = Math.abs(offset)
    const side: Side = offset >= 0 ? 1 : -1
    const thr = tuning.thresholdPx
    if (armed === 0 && a >= thr && offset !== 0) setArmed(side, tuning)
    else if (armed !== 0 && (armed !== side || a < thr - tuning.hysteresisPx))
      setArmed(0, tuning)
    update(tuning)
    if (armed !== 0 && tuning.commit === 'threshold') commit(armed, 'threshold')
  }

  // momentum spotted: the fingers left at the start of the run, so take back what it added
  function lift(tuning: Tuning) {
    const n = tuning.decayEvents
    const run = hist.slice(-(n + 1))
    const before = hist[hist.length - n - 2]
    const dt = Math.max(4, run[0].t - (before ? before.t : run[0].t - 8.3))
    const speed = run[0].fx / dt
    let at = raw
    for (let i = 1; i < run.length; i++) at -= run[i].fx
    if (!allowed(at)) at = 0
    raw = at
    offset = shapeTravel(at, tuning)
    const a = Math.abs(offset)
    const side: Side = offset >= 0 ? 1 : -1
    const thr = tuning.thresholdPx
    const keep =
      offset !== 0 &&
      (a >= thr || (armed === side && a >= thr - tuning.hysteresisPx))
    setArmed(keep ? side : 0, tuning, true)
    update(tuning)
    release(tuning, speed)
  }

  function velocity(): number {
    if (samples.length < 2) return 0
    const first = samples[0]
    const last = samples[samples.length - 1]
    const dt = last.t - first.t
    return dt > 0 ? (last.raw - first.raw) / dt : 0
  }

  function commit(side: Side, how: CommitHow = 'release') {
    const committed = row
    try {
      if (committed) opts.onCommit(committed, side, how)
    } finally {
      settle(true)
    }
  }

  function release(tuning: Tuning, liftVelocity?: number, cancelled = false) {
    if (stage !== 'tracking') return
    if (!cancelled && armed !== 0) return commit(armed)
    const v = liftVelocity ?? velocity()
    const fling = tuning.flingVelocity
    const side: Side = v > 0 ? 1 : -1
    if (
      !cancelled &&
      fling > 0 &&
      Math.abs(v) >= fling &&
      sides[side] &&
      Math.sign(v) === Math.sign(offset)
    )
      return commit(side, 'fling')
    settle(false)
  }

  function settle(committed: boolean) {
    const ended = row
    stage = 'coasting'
    raw = 0
    offset = 0
    armed = 0
    samples = []
    hist = []
    row = null
    if (ended) opts.onEnd(ended, committed)
  }

  const waitLeft = (tuning: Tuning) =>
    (stage === 'tracking' && lastMag >= tuning.holdMinDelta
      ? tuning.holdMs
      : tuning.idleMs) -
    (now() - lastT)

  function schedule(tuning: Tuning) {
    clearTimeout(timer)
    timer = setTimeout(tick, Math.max(0, waitLeft(tuning)) + 10)
  }

  function tick() {
    const tuning = opts.tuning()
    if (waitLeft(tuning) >= 0) {
      schedule(tuning)
      return
    }
    if (stage === 'tracking') release(tuning)
    stage = 'idle'
  }

  return {
    onWheel,
    cancel() {
      if (stage === 'tracking') release(opts.tuning(), undefined, true)
    },
    dispose() {
      this.cancel()
      clearTimeout(timer)
    },
  }
}
