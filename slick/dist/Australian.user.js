// ==UserScript==
// @name Slick: Australian
// @namespace slick-plugin/Australian
// @description Adds an Australia button to the message box that sends your messages upside down.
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
  default: () => Australian
});
module.exports = __toCommonJS(index_exports);
var import_slick = require("$slick");

// flip.ts
var PAIRS = [
  ["a", "\u0250"],
  ["b", "q"],
  ["c", "\u0254"],
  ["d", "p"],
  ["e", "\u01DD"],
  ["f", "\u025F"],
  ["g", "\u0183"],
  ["h", "\u0265"],
  ["i", "\u1D09"],
  ["j", "\u027E"],
  ["k", "\u029E"],
  ["m", "\u026F"],
  ["n", "u"],
  ["r", "\u0279"],
  ["t", "\u0287"],
  ["v", "\u028C"],
  ["w", "\u028D"],
  ["y", "\u028E"],
  ["A", "\u2200"],
  ["B", "\uA4ED"],
  ["C", "\u0186"],
  ["D", "\u15E1"],
  ["E", "\u018E"],
  ["F", "\u2132"],
  ["G", "\u2141"],
  ["J", "\u017F"],
  ["K", "\uA4D8"],
  ["L", "\u02E5"],
  ["M", "W"],
  ["P", "\u0500"],
  ["Q", "\u038C"],
  ["R", "\uA4E4"],
  ["T", "\uA4D5"],
  ["U", "\u2229"],
  ["V", "\u039B"],
  ["Y", "\u2144"],
  ["1", "\u0196"],
  ["2", "\u1105"],
  ["3", "\u0190"],
  ["4", "\u3123"],
  ["5", "\u03DB"],
  ["6", "9"],
  ["7", "\u3125"],
  [".", "\u02D9"],
  [",", "'"],
  ['"', "\u201E"],
  ["?", "\xBF"],
  ["!", "\xA1"],
  ["(", ")"],
  ["[", "]"],
  ["{", "}"],
  ["<", ">"],
  ["_", "\u203E"],
  ["&", "\u214B"],
  [";", "\u061B"],
  ["\u203F", "\u2040"],
  ["\u2234", "\u2235"]
];
var MAP = /* @__PURE__ */ new Map();
for (const [up, down] of PAIRS) {
  if (!MAP.has(up)) MAP.set(up, down);
  if (!MAP.has(down)) MAP.set(down, up);
}
var segmenter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(void 0, { granularity: "grapheme" }) : null;
function graphemes(text) {
  if (segmenter) return Array.from(segmenter.segment(text), (it) => it.segment);
  return Array.from(text);
}
function flipText(text) {
  return graphemes(text).reverse().map((char) => MAP.get(char) ?? char).join("");
}
var isCode = (attributes) => !!attributes && ("code" in attributes || "code-block" in attributes);
function flipOps(ops) {
  const lines = [];
  let parts = [];
  for (const op of ops) {
    if (!("insert" in op)) return null;
    if (typeof op.insert !== "string") {
      parts.push(op);
      continue;
    }
    const pieces = op.insert.split("\n");
    pieces.forEach((piece, index) => {
      if (index > 0) {
        lines.push({ parts, end: op.attributes ? { insert: "\n", attributes: op.attributes } : { insert: "\n" } });
        parts = [];
      }
      if (piece) parts.push(op.attributes ? { insert: piece, attributes: op.attributes } : { insert: piece });
    });
  }
  if (parts.length) lines.push({ parts, end: null });
  const isBlank = (line) => !line.parts.length && !line.end?.attributes;
  while (lines.length && isBlank(lines[lines.length - 1])) lines.pop();
  if (!lines.length) return null;
  const out = [];
  for (const line of lines.reverse()) {
    const codeLine = isCode(line.end?.attributes);
    const lineParts = codeLine ? line.parts : [...line.parts].reverse();
    for (const part of lineParts) {
      if (typeof part.insert === "string" && !codeLine && !isCode(part.attributes)) {
        out.push({ ...part, insert: flipText(part.insert) });
      } else {
        out.push(part);
      }
    }
    out.push(line.end ?? { insert: "\n" });
  }
  return out;
}

// meta.ts
var id = "Australian";
var pluginName = "Australian";
var description = "Adds an Australia button to the message box that sends your messages upside down.";
var category = "composer";
var defaultEnabled = false;
var settings = {
  active: {
    type: "boolean",
    label: "Send messages upside down",
    description: "Also toggled by the Australia button in the message box",
    default: false
  }
};

// index.tsx
var AUSTRALIA = "M1.3 11.2L1.8 8.8L4.2 8L6.1 6.8L6.8 6L8.6 4.5L9.7 5.2L10.6 3.9L11.6 3.4L13.8 3.6L13.4 5.2L15.5 6.6L16.4 4L16.9 3L17.4 4.8L18.6 6.2L20.4 8.5L22.5 10.5L22.7 12.4L21.5 15.3L20.8 17.2L18.9 18L17.9 17.6L16.4 17.6L15.4 17L14.7 15.8L14.4 14.6L13.3 15.7L12.2 14.3L10.8 14L8.1 14.4L5.9 15.3L3.8 15.8L2.3 15.5L2.6 14.3L2.1 12.6ZM18 18.9L19.9 19L19.8 20.2L18.7 20.4L18 19.3Z";
var Australian = class extends import_slick.SlickPlugin {
  static requiredAPIs = ["elements", "onMessageSendDelta"];
  static id = id;
  static pluginName = pluginName;
  static description = description;
  static category = category;
  static defaultEnabled = defaultEnabled;
  static settings = settings;
  static liveSettings = ["active"];
  listeners = /* @__PURE__ */ new Set();
  start() {
    this.api.onMessageSendDelta((delta) => {
      if (!this.config.active) return delta;
      const ops = flipOps(delta.ops);
      if (!ops) return delta;
      const DeltaClass = delta.constructor;
      return new DeltaClass(ops);
    });
    this.installButton();
  }
  onSettingsChange() {
    for (const listener of this.listeners) listener();
  }
  installButton() {
    const { Tooltip } = this.api.elements;
    const subscribe = (listener) => {
      this.listeners.add(listener);
      return () => this.listeners.delete(listener);
    };
    const Toggle = () => {
      const active = React.useSyncExternalStore(subscribe, () => this.config.active === true);
      const label = active ? "Stop sending upside down" : "Send upside down";
      return /* @__PURE__ */ React.createElement(Tooltip, { tip: label, position: "top" }, /* @__PURE__ */ React.createElement(
        "button",
        {
          type: "button",
          className: "c-button-unstyled c-icon_button c-icon_button--size_smedium c-wysiwyg_container__button c-icon_button--default slick-australian-button",
          "aria-label": label,
          "aria-pressed": active,
          onMouseDown: (event) => event.preventDefault(),
          onClick: () => void this.api.settings.set("active", !active)
        },
        /* @__PURE__ */ React.createElement("svg", { width: "18", height: "18", viewBox: "0 0 24 24", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement(
          "path",
          {
            d: AUSTRALIA,
            fill: active ? "currentColor" : "none",
            stroke: "currentColor",
            strokeWidth: "1.5",
            strokeLinejoin: "round"
          }
        ))
      ));
    };
    this.api.patchComponent("TextyButtonOverflow", (Original) => (props) => /* @__PURE__ */ React.createElement(Original, { ...props }, props.children, /* @__PURE__ */ React.createElement(Toggle, null)));
    this.api.setStyle(
      `.slick-australian-button[aria-pressed="true"] { color: var(--dt_color-content-hgl-1, #1d9bd1); }
.slick-australian-button[aria-pressed="true"] svg { transform: rotate(180deg); }`,
      "button"
    );
  }
};
return module.exports.default;
});

//# sourceURL=slick:///plugins/Australian.user.js
