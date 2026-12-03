// ==UserScript==
// @name Slick: Hold For Actions
// @namespace slick-plugin/HoldForActions
// @description Only shows the message hover action toolbar while a configured key is held, keeping it visible when the overflow menu is open.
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

// index.ts
var index_exports = {};
__export(index_exports, {
  default: () => HoldForActions
});
module.exports = __toCommonJS(index_exports);
var import_slick = require("$slick");

// meta.ts
var id = "HoldForActions";
var pluginName = "Hold For Actions";
var description = "Only shows the message hover action toolbar while a configured key is held, keeping it visible when the overflow menu is open.";
var category = "messages";
var defaultEnabled = false;
var settings = {
  key: {
    type: "select",
    label: "Hold key",
    description: "Key to hold while hovering a message to reveal its action toolbar.",
    default: "shift",
    options: [
      { value: "shift", label: "Shift" },
      { value: "alt", label: "Alt / Option" },
      { value: "control", label: "Ctrl" },
      { value: "meta", label: "Cmd / Meta" }
    ]
  },
  threadsOnly: {
    type: "boolean",
    label: "Only in threads",
    description: "Only hide the hover toolbar in threads, leaving channels and DMs unchanged.",
    default: false
  }
};

// index.ts
var HELD_CLASS = "slick-hold-for-actions-held";
var KEY_NAMES = {
  shift: "Shift",
  alt: "Alt",
  control: "Control",
  meta: "Meta"
};
var THREAD_SCOPE = ':is(.p-threads_flexpane, .p-threads_view, [data-qa="threads_flexpane"], [data-qa="threads_view"])';
var TOOLBAR = ':is(.c-message_actions__container, .c-message_actions__group[data-qa="message-actions"]):not(:has([aria-expanded="true"]))';
function buildCss(threadsOnly) {
  const scope = threadsOnly ? `${THREAD_SCOPE} ` : "";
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
function isKeyHeld(event, key) {
  switch (key) {
    case "alt":
      return event.altKey;
    case "control":
      return event.ctrlKey;
    case "meta":
      return event.metaKey;
    default:
      return event.shiftKey;
  }
}
var HoldForActions = class extends import_slick.SlickPlugin {
  static requiredAPIs = [];
  static id = id;
  static pluginName = pluginName;
  static description = description;
  static category = category;
  static defaultEnabled = defaultEnabled;
  static settings = settings;
  static liveSettings = ["key", "threadsOnly"];
  resets = /* @__PURE__ */ new Set();
  start() {
    this.api.setStyle(buildCss(this.config.threadsOnly === true), "toolbar");
    this.watchDocument(document);
    this.api.onDocument((doc) => this.watchDocument(doc));
  }
  onSettingsChange() {
    this.api.setStyle(buildCss(this.config.threadsOnly === true), "toolbar");
    for (const reset of this.resets) reset();
  }
  holdKey() {
    const key = this.config.key;
    return key === "alt" || key === "control" || key === "meta" ? key : "shift";
  }
  watchDocument(doc) {
    const win = doc.defaultView;
    if (!win) return;
    let held = false;
    const setHeld = (next) => {
      if (next === held) return;
      held = next;
      doc.documentElement?.classList.toggle(HELD_CLASS, held);
    };
    const reset = () => setHeld(false);
    this.resets.add(reset);
    const onKeyDown = (event) => {
      const key = this.holdKey();
      setHeld(event.key === KEY_NAMES[key] || isKeyHeld(event, key));
    };
    const onKeyUp = (event) => {
      setHeld(isKeyHeld(event, this.holdKey()));
    };
    const onPointer = (event) => {
      setHeld(isKeyHeld(event, this.holdKey()));
    };
    const onVisibilityChange = () => {
      if (doc.hidden) reset();
    };
    const ac = new AbortController();
    const cleanup = () => {
      ac.abort();
      this.api.signal.removeEventListener("abort", cleanup);
      this.resets.delete(reset);
      reset();
    };
    this.api.signal.addEventListener("abort", cleanup, { once: true });
    const { signal } = ac;
    win.addEventListener("keydown", onKeyDown, { capture: true, signal });
    win.addEventListener("keyup", onKeyUp, { capture: true, signal });
    win.addEventListener("pointermove", onPointer, { capture: true, passive: true, signal });
    win.addEventListener("pointerdown", onPointer, { capture: true, passive: true, signal });
    win.addEventListener("blur", reset, { signal });
    doc.addEventListener("visibilitychange", onVisibilityChange, { signal });
    win.addEventListener("pagehide", cleanup, { once: true, signal });
  }
};
return module.exports.default;
});

//# sourceURL=slick:///plugins/HoldForActions.user.js
