// Only shows the message hover action toolbar while a configured key is held,
// keeping it visible while its overflow menu is open

import { opt, TautPlugin } from '$taut'

type HoldKey = 'shift' | 'alt' | 'control' | 'meta'

const HELD_CLASS = 'taut-hold-for-actions-held'

const KEY_NAMES: Record<HoldKey, string> = {
  shift: 'Shift',
  alt: 'Alt',
  control: 'Control',
  meta: 'Meta',
}

const THREAD_SCOPE =
  ':is(.p-threads_flexpane, .p-threads_view, [data-qa="threads_flexpane"], [data-qa="threads_view"])'

const TOOLBAR =
  ':is(.c-message_actions__container, .c-message_actions__group[data-qa="message-actions"]):not(:has([aria-expanded="true"]))'

function buildCss(threadsOnly: boolean): string {
  const scope = threadsOnly ? `${THREAD_SCOPE} ` : ''
  const target = `html:not(.${HELD_CLASS}):not(:has(.p-message_actions_menu)) ${scope}${TOOLBAR}`
  return `
${target} {
  opacity: 0 !important;
  visibility: hidden !important;
  pointer-events: none !important;
}
${target} :is(.c-message_actions__group, .c-message_actions__overflow_item, .c-message_actions__button) {
  visibility: hidden !important;
  pointer-events: none !important;
}
`
}

function isKeyHeld(event: KeyboardEvent | PointerEvent, key: HoldKey): boolean {
  switch (key) {
    case 'alt':
      return event.altKey
    case 'control':
      return event.ctrlKey
    case 'meta':
      return event.metaKey
    default:
      return event.shiftKey
  }
}

export default class HoldForActions extends TautPlugin<typeof HoldForActions> {
  static readonly id = 'HoldForActions'
  static readonly pluginName = 'Hold For Actions'
  static readonly description =
    'Only shows the message hover action toolbar while a configured key is held, keeping it visible when the overflow menu is open'
  static readonly authors = [
    { name: 'Ingo Wolf', url: 'https://github.com/ingoau' },
  ]
  static readonly category = 'messages'
  static readonly defaultConfig = {
    enabled: false,
    key: opt.select(
      [
        { value: 'shift', label: 'Shift' },
        { value: 'alt', label: 'Alt / Option' },
        { value: 'control', label: 'Ctrl' },
        { value: 'meta', label: 'Cmd / Meta' },
      ],
      'shift',
      'Key to hold while hovering a message to reveal its action toolbar',
      { label: 'Hold key' }
    ),
    threadsOnly: opt(
      false,
      'Only hide the hover toolbar in threads, leaving channels and DMs unchanged',
      { label: 'Only in threads' }
    ),
  }

  start(): void {
    const key: HoldKey =
      this.config.key === 'alt' ||
      this.config.key === 'control' ||
      this.config.key === 'meta'
        ? this.config.key
        : 'shift'

    this.api.setStyle(buildCss(this.config.threadsOnly === true), 'toolbar')

    let held = false
    const setHeld = (next: boolean) => {
      if (next === held) return
      held = next
      document.documentElement?.classList.toggle(HELD_CLASS, held)
    }
    const reset = () => setHeld(false)

    const onKeyDown = (event: KeyboardEvent) => {
      setHeld(event.key === KEY_NAMES[key] || isKeyHeld(event, key))
    }
    const onKeyUp = (event: KeyboardEvent) => {
      setHeld(isKeyHeld(event, key))
    }
    const onPointer = (event: PointerEvent) => {
      setHeld(isKeyHeld(event, key))
    }
    const onVisibilityChange = () => {
      if (document.hidden) reset()
    }

    const { signal } = this.api
    window.addEventListener('keydown', onKeyDown, { capture: true, signal })
    window.addEventListener('keyup', onKeyUp, { capture: true, signal })
    window.addEventListener('pointermove', onPointer, {
      capture: true,
      passive: true,
      signal,
    })
    window.addEventListener('pointerdown', onPointer, {
      capture: true,
      passive: true,
      signal,
    })
    window.addEventListener('blur', reset, { signal })
    document.addEventListener('visibilitychange', onVisibilityChange, {
      signal,
    })
    signal.addEventListener('abort', reset, { once: true })

    this.log('Started')
  }
}
