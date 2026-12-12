// ==UserScript==
// @name Slick: Switcher Profiles
// @namespace slick-plugin/SwitcherProfiles
// @description Picking a person in the Cmd+K switcher opens their profile instead of your DM with them. Alt+Enter opens the DM.
// @match https://app.slack.com/client
// @match https://app.slack.com/client/*
// @run-at document-start
// @inject-into page
// @grant none
// @noframes
// ==/UserScript==
(globalThis.__slickPlugins ??= []).push((require) => {
var module = { exports: {} }, exports = module.exports;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// index.tsx
var index_exports = {};
__export(index_exports, {
  default: () => SwitcherProfiles
});
module.exports = __toCommonJS(index_exports);
var import_slick = require("$slick");

// meta.ts
var id = "SwitcherProfiles";
var pluginName = "Switcher Profiles";
var description = "Picking a person in the Cmd+K switcher opens their profile instead of your DM with them. Alt+Enter opens the DM.";
var category = "people";
var defaultEnabled = false;
var settings = {};

// person.ts
var MEMBER_ID = /^[UW][A-Z0-9]+$/;
function personOf(suggestion) {
  if (!suggestion || typeof suggestion !== "object" || suggestion.is_type_slackbot) return null;
  let memberId;
  let isProfileRow = false;
  if (suggestion.is_type_user_profile) {
    memberId = suggestion.member?.id ?? String(suggestion.id ?? "").replace(/-profile$/, "");
    isProfileRow = true;
  } else if (suggestion.is_type_user) {
    memberId = suggestion.member?.id ?? suggestion.id;
  } else if (suggestion.is_type_channel && suggestion.channel?.is_im) {
    memberId = suggestion.channel.user;
  }
  if (typeof memberId !== "string" || !MEMBER_ID.test(memberId) || memberId === "USLACKBOT") return null;
  return { memberId, isProfileRow };
}
function asProfileRow(suggestion, memberId) {
  return {
    ...suggestion,
    id: `${memberId}-profile`,
    is_type_user_profile: true,
    is_type_user: false,
    is_type_channel: false,
    isNavigational: false,
    is_type_navigational: false
  };
}
function asPersonRow(suggestion, memberId) {
  return {
    ...suggestion,
    id: memberId,
    key: memberId,
    is_type_user: true,
    is_type_user_profile: false,
    isNavigational: true,
    is_type_navigational: true
  };
}
function withSuggestion(suggestions, index, suggestion) {
  const next = suggestions.slice();
  next[index] = suggestion;
  return next;
}

// index.tsx
var SWITCHER = "omniswitcher";
var SWITCHER_INPUT = '[data-qa="floating_omniswitcher_input"], [data-qa="static_omniswitcher_input"]';
var GESTURE_MS = 3e3;
var IS_MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
function setRef(ref, value) {
  if (typeof ref === "function") ref(value);
  else if (ref && typeof ref === "object") ref.current = value;
}
var SwitcherProfiles = class extends import_slick.SlickPlugin {
  static requiredAPIs = ["redux"];
  static id = id;
  static pluginName = pluginName;
  static description = description;
  static category = category;
  static defaultEnabled = defaultEnabled;
  static settings = settings;
  /** the last Enter or click that picked a switcher result, and whether Alt was held */
  gesture = null;
  /** set while Slack opens a profile that Cmd+Enter asked for in a new window */
  windowFor = null;
  start() {
    this.api.patchComponent("SearchInputBox", (Original) => (props) => {
      const latest = React.useRef(props);
      latest.current = props;
      const box = React.useRef(null);
      const outerRef = props.ref;
      const ref = React.useCallback(
        (value) => {
          box.current = value;
          setRef(outerRef, value);
        },
        [outerRef]
      );
      const isSwitcher = props.inputId === SWITCHER;
      const win = props.windowRef?.deref?.();
      React.useEffect(() => {
        if (!isSwitcher) return;
        const doc = win?.document ?? document;
        const local = new AbortController();
        const opts = { capture: true, signal: AbortSignal.any([this.api.signal, local.signal]) };
        doc.addEventListener("keydown", (e) => this.onKeydown(e, latest.current, box.current), opts);
        doc.addEventListener("click", (e) => this.onClick(e), opts);
        return () => local.abort();
      }, [isSwitcher, win]);
      return isSwitcher ? /* @__PURE__ */ React.createElement(Original, { ...props, ref }) : /* @__PURE__ */ React.createElement(Original, { ...props });
    });
    this.api.redux.patchThunk(
      "searchAutocompleteSuggestionAccept",
      (original) => (args, ...rest) => {
        const alt = this.takeAlt();
        if ((args?.inputId ?? SWITCHER) !== SWITCHER) return original(args, ...rest);
        const index = args.selectedIndex;
        const suggestions = args.suggestions;
        if (args.shouldOpenInSplitView || typeof index !== "number" || !Array.isArray(suggestions))
          return original(args, ...rest);
        const suggestion = suggestions[index];
        const person = personOf(suggestion);
        if (!person || !this.isHuman(person.memberId)) return original(args, ...rest);
        if (alt) {
          if (!person.isProfileRow) return original(args, ...rest);
          const asPerson = asPersonRow(suggestion, person.memberId);
          return original({ ...args, suggestions: withSuggestion(suggestions, index, asPerson) }, ...rest);
        }
        const asProfile = asProfileRow(suggestion, person.memberId);
        const thunk = original(
          { ...args, suggestions: withSuggestion(suggestions, index, asProfile) },
          ...rest
        );
        if (typeof thunk !== "function") return thunk;
        const tile = !!args.shouldOpenInTile;
        const visited = person.isProfileRow ? null : (suggestion.channel ?? suggestion.member ?? suggestion)?.id;
        return Object.assign((...inner) => {
          this.windowFor = tile ? person.memberId : null;
          let result;
          try {
            result = thunk(...inner);
          } finally {
            this.windowFor = null;
          }
          if (visited)
            this.api.redux.dispatchThunk("recordFrecencyEvent", { id: visited, text: args.userQuery }).catch((err) => this.log("could not record the visit", err));
          return result;
        }, thunk);
      }
    );
    this.api.redux.patchThunk("showMemberProfile", (original) => (args, ...rest) => {
      const thunk = original(args, ...rest);
      const memberId = this.windowFor;
      if (!memberId || args?.memberId !== memberId || typeof thunk !== "function") return thunk;
      this.windowFor = null;
      return Object.assign(() => {
        this.api.redux.dispatchThunk("openProfileInWindow", memberId).catch((err) => this.log("could not open profile in a new window", err));
      }, thunk);
    });
  }
  stop() {
    this.gesture = null;
    this.windowFor = null;
  }
  onKeydown(e, props, box) {
    if (e.key !== "Enter" || e.isComposing || e.shiftKey) return;
    if (!e.target?.closest?.(SWITCHER_INPUT)) return;
    this.gesture = { alt: e.altKey, at: Date.now() };
    if (!e.altKey || !(IS_MAC ? e.metaKey : e.ctrlKey)) return;
    const selected = props.suggestions?.[props.autocompleteSelectedIndex ?? 0];
    if (!personOf(selected)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const onEnter = box?.onEnter;
    if (typeof onEnter === "function") onEnter.call(box, e);
    else props.onEnter?.();
  }
  onClick(e) {
    if (e.button !== 0) return;
    if (!e.target?.closest?.(".c-search_autocomplete__suggestion_item")) return;
    this.gesture = { alt: e.altKey, at: Date.now() };
  }
  takeAlt() {
    const gesture = this.gesture;
    this.gesture = null;
    return !!gesture && gesture.alt && Date.now() - gesture.at < GESTURE_MS;
  }
  isHuman(memberId) {
    const member = this.api.redux.getRawState()?.members?.[memberId];
    return !!member && !member.is_bot && !member.is_app_user;
  }
};
return module.exports.default;
});

//# sourceURL=slick:///plugins/SwitcherProfiles.user.js
