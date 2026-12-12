// Picking a person in the Cmd+K switcher opens their profile; Alt opens the DM instead

import { SlickPlugin } from '$slick';
import * as meta from './meta.ts';
import { asPersonRow, asProfileRow, personOf, type Suggestion, withSuggestion } from './person.ts';

type InputBoxProps = {
  inputId?: string;
  suggestions?: Suggestion[];
  autocompleteSelectedIndex?: number | null;
  onEnter?: (inNewWindow?: boolean) => void;
  windowRef?: { deref?: () => Window | undefined };
  ref?: React.Ref<unknown>;
};

type AcceptArgs = {
  inputId?: string;
  selectedIndex?: number | null;
  suggestions?: Suggestion[];
  shouldOpenInTile?: boolean;
  shouldOpenInSplitView?: boolean;
};

type Thunk = (...args: unknown[]) => unknown;

const SWITCHER = 'omniswitcher';
/** how long an Enter or click may take to reach Slack's accept thunk (Slack gives up after 3 s) */
const GESTURE_MS = 5000;
const IS_MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

function setRef(ref: React.Ref<unknown> | undefined, value: unknown) {
  if (typeof ref === 'function') ref(value);
  else if (ref && typeof ref === 'object') (ref as { current: unknown }).current = value;
}

export default class SwitcherProfiles extends SlickPlugin<typeof meta.settings> {
  static readonly requiredAPIs = ['redux'] as const;
  static readonly id = meta.id;
  static readonly pluginName = meta.pluginName;
  static readonly description = meta.description;
  static readonly category = meta.category;
  static readonly defaultEnabled = meta.defaultEnabled;
  static readonly settings = meta.settings;

  /** the last Enter or click that picked a switcher result, and whether Alt was held */
  private gesture: { alt: boolean; at: number } | null = null;
  /** set while Slack opens a profile that Cmd+Enter asked for in a new window */
  private windowFor: string | null = null;

  start() {
    this.api.patchComponent<InputBoxProps>('SearchInputBox', (Original) => (props) => {
      const latest = React.useRef(props);
      latest.current = props;
      const box = React.useRef<unknown>(null);
      const outerRef = props.ref;
      const ref = React.useCallback(
        (value: unknown) => {
          box.current = value;
          setRef(outerRef, value);
        },
        [outerRef],
      );
      const isSwitcher = props.inputId === SWITCHER;
      const win = props.windowRef?.deref?.();

      React.useEffect(() => {
        if (!isSwitcher) return;
        const doc = win?.document ?? document;
        const local = new AbortController();
        const opts = { capture: true, signal: AbortSignal.any([this.api.signal, local.signal]) };
        doc.addEventListener('keydown', (e) => this.onKeydown(e, latest.current, box.current), opts);
        doc.addEventListener('click', (e) => this.onClick(e), opts);
        return () => local.abort();
      }, [isSwitcher, win]);

      return isSwitcher ? <Original {...props} ref={ref} /> : <Original {...props} />;
    });

    this.api.redux.patchThunk(
      'searchAutocompleteSuggestionAccept',
      (original) =>
        (args: AcceptArgs, ...rest: unknown[]) => {
          if ((args?.inputId ?? SWITCHER) !== SWITCHER) return original(args, ...rest);
          const alt = this.takeAlt();
          const index = args.selectedIndex;
          const suggestions = args.suggestions;
          if (args.shouldOpenInSplitView || typeof index !== 'number' || !Array.isArray(suggestions))
            return original(args, ...rest);
          const suggestion = suggestions[index];
          const person = personOf(suggestion);
          if (!person) return original(args, ...rest);

          if (alt) {
            if (!person.isProfileRow) return original(args, ...rest);
            const asPerson = asPersonRow(suggestion, person.memberId);
            return original({ ...args, suggestions: withSuggestion(suggestions, index, asPerson) }, ...rest);
          }

          const asProfile = asProfileRow(suggestion, person.memberId);
          const thunk: Thunk = original(
            { ...args, suggestions: withSuggestion(suggestions, index, asProfile) },
            ...rest,
          );
          if (!args.shouldOpenInTile || typeof thunk !== 'function') return thunk;
          // Slack's profile result ignores Cmd, so send the profile it opens to a new window instead
          return Object.assign((...inner: unknown[]) => {
            this.windowFor = person.memberId;
            try {
              return thunk(...inner);
            } finally {
              this.windowFor = null;
            }
          }, thunk);
        },
    );

    this.api.redux.patchThunk('showMemberProfile', (original) => (args: { memberId?: string }, ...rest: unknown[]) => {
      const thunk: Thunk = original(args, ...rest);
      const memberId = this.windowFor;
      if (!memberId || args?.memberId !== memberId || !this.isHuman(memberId) || typeof thunk !== 'function')
        return thunk;
      this.windowFor = null;
      return Object.assign(() => {
        this.api.redux
          .dispatchThunk('openProfileInWindow', memberId)
          .catch((err) => this.log('could not open profile in a new window', err));
      }, thunk);
    });
  }

  stop() {
    this.gesture = null;
    this.windowFor = null;
  }

  private onKeydown(e: KeyboardEvent, props: InputBoxProps, box: unknown) {
    if (e.key !== 'Enter' || e.isComposing || e.shiftKey) return;
    if (!(e.target as Element | null)?.closest?.('[data-qa="search_input_box"]')) return;
    this.gesture = { alt: e.altKey, at: Date.now() };
    if (!e.altKey) return;
    const selected = props.suggestions?.[props.autocompleteSelectedIndex ?? 0];
    if (!personOf(selected)) return;
    // Slack's input only knows Alt+Enter and Cmd+Enter, not both, so submit it ourselves
    e.preventDefault();
    e.stopImmediatePropagation();
    const onEnter = (box as { onEnter?: (e: KeyboardEvent) => void } | null)?.onEnter;
    if (typeof onEnter === 'function') onEnter.call(box, e);
    else props.onEnter?.(IS_MAC ? e.metaKey : e.ctrlKey);
  }

  private onClick(e: MouseEvent) {
    if (e.button !== 0) return;
    if (!(e.target as Element | null)?.closest?.('.c-search_autocomplete__suggestion_item')) return;
    this.gesture = { alt: e.altKey, at: Date.now() };
  }

  private takeAlt(): boolean {
    const gesture = this.gesture;
    this.gesture = null;
    return !!gesture && gesture.alt && Date.now() - gesture.at < GESTURE_MS;
  }

  private isHuman(memberId: string): boolean {
    const member = this.api.redux.getRawState()?.members?.[memberId];
    return !!member && !member.is_bot && !member.is_app_user;
  }
}
