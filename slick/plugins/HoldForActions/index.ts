// Only shows the message hover action toolbar while a configured key is held,
// keeping it visible while its overflow menu is open.

import { SlickPlugin } from '$slick';
import * as meta from './meta.ts';

type HoldKey = 'shift' | 'alt' | 'control' | 'meta';

const HELD_CLASS = 'slick-hold-for-actions-held';

const KEY_NAMES: Record<HoldKey, string> = {
  shift: 'Shift',
  alt: 'Alt',
  control: 'Control',
  meta: 'Meta',
};

const THREAD_SCOPE =
  ':is(.p-threads_flexpane, .p-threads_view, [data-qa="threads_flexpane"], [data-qa="threads_view"])';

const TOOLBAR =
  ':is(.c-message_actions__container, .c-message_actions__group[data-qa="message-actions"]):not(:has([aria-expanded="true"]))';

function buildCss(threadsOnly: boolean): string {
  const scope = threadsOnly ? `${THREAD_SCOPE} ` : '';
  const target = `html:not(.${HELD_CLASS}):not(:has(.p-message_actions_menu)) ${scope}${TOOLBAR}`;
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
`;
}

function isKeyHeld(event: KeyboardEvent | PointerEvent, key: HoldKey): boolean {
  switch (key) {
    case 'alt':
      return event.altKey;
    case 'control':
      return event.ctrlKey;
    case 'meta':
      return event.metaKey;
    default:
      return event.shiftKey;
  }
}

export default class HoldForActions extends SlickPlugin<typeof meta.settings> {
  static readonly requiredAPIs = [] as const;
  static readonly id = meta.id;
  static readonly pluginName = meta.pluginName;
  static readonly description = meta.description;
  static readonly category = meta.category;
  static readonly defaultEnabled = meta.defaultEnabled;
  static readonly settings = meta.settings;
  static readonly liveSettings = ['key', 'threadsOnly'];

  private resets = new Set<() => void>();

  start(): void {
    this.api.setStyle(buildCss(this.config.threadsOnly === true), 'toolbar');
    this.watchDocument(document);
    this.api.onDocument((doc) => this.watchDocument(doc));
  }

  onSettingsChange(): void {
    this.api.setStyle(buildCss(this.config.threadsOnly === true), 'toolbar');
    for (const reset of this.resets) reset();
  }

  private holdKey(): HoldKey {
    const key = this.config.key;
    return key === 'alt' || key === 'control' || key === 'meta' ? key : 'shift';
  }

  private watchDocument(doc: Document): void {
    const win = doc.defaultView;
    if (!win) return;

    let held = false;
    const setHeld = (next: boolean) => {
      if (next === held) return;
      held = next;
      doc.documentElement?.classList.toggle(HELD_CLASS, held);
    };
    const reset = () => setHeld(false);
    this.resets.add(reset);

    const onKeyDown = (event: KeyboardEvent) => {
      const key = this.holdKey();
      setHeld(event.key === KEY_NAMES[key] || isKeyHeld(event, key));
    };
    const onKeyUp = (event: KeyboardEvent) => {
      setHeld(isKeyHeld(event, this.holdKey()));
    };
    const onPointer = (event: PointerEvent) => {
      setHeld(isKeyHeld(event, this.holdKey()));
    };
    const onVisibilityChange = () => {
      if (doc.hidden) reset();
    };

    const ac = new AbortController();
    const cleanup = () => {
      ac.abort();
      this.api.signal.removeEventListener('abort', cleanup);
      this.resets.delete(reset);
      reset();
    };
    this.api.signal.addEventListener('abort', cleanup, { once: true });

    const { signal } = ac;
    win.addEventListener('keydown', onKeyDown, { capture: true, signal });
    win.addEventListener('keyup', onKeyUp, { capture: true, signal });
    win.addEventListener('pointermove', onPointer, { capture: true, passive: true, signal });
    win.addEventListener('pointerdown', onPointer, { capture: true, passive: true, signal });
    win.addEventListener('blur', reset, { signal });
    doc.addEventListener('visibilitychange', onVisibilityChange, { signal });
    win.addEventListener('pagehide', cleanup, { once: true, signal });
  }
}
