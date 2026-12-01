// ==UserScript==
// @name Slick: Australian
// @namespace slick-plugin/Australian
// @description Adds an Australia button to the message box that sends your messages upside down, with Australian versions of emoji.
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

// emoji.ts
var WORDS = ["australian", "aussie", "australia"];
var SEPARATORS = ["_", "-"];
var AUSSIE = /aussie|australia/i;
function aussieName(name, exists) {
  if (AUSSIE.test(name)) return name;
  for (const word of WORDS) {
    for (const separator of SEPARATORS) {
      for (const candidate of [`${name}${separator}${word}`, `${word}${separator}${name}`]) {
        if (exists(candidate)) return candidate;
      }
    }
  }
  return name;
}
function mapNode(node, exists) {
  if (node?.type === "emoji" && typeof node.name === "string") {
    const name = aussieName(node.name, exists);
    if (name === node.name) return node;
    return node.style ? { type: "emoji", name, style: node.style } : { type: "emoji", name };
  }
  if (!Array.isArray(node?.elements)) return node;
  let changed = false;
  const elements = node.elements.map((child) => {
    const next = mapNode(child, exists);
    if (next !== child) changed = true;
    return next;
  });
  return changed ? { ...node, elements } : node;
}
function aussieBlocks(blocks, exists) {
  let changed = false;
  const out = blocks.map((block) => {
    const next = block?.type === "rich_text" ? mapNode(block, exists) : block;
    if (next !== block) changed = true;
    return next;
  });
  return changed ? out : blocks;
}

// flip.ts
var PAIRS = [
  "a\u0250 bq c\u0254 dp e\u01DD f\u025F g\u0183 h\u0265 i\u1D09 j\u027E k\u029E l\uA781 m\u026F nu r\u0279 t\u0287 v\u028C w\u028D y\u028E \xE6\u1D02 \u0153\u1D14",
  "A\u2200 B\uA4ED C\u0186 D\u15E1 E\u018E F\u2132 G\u2141 J\u017F K\uA4D8 L\u02E5 MW P\u0500 Q\u038C R\uA4E4 T\uA4D5 U\u2229 V\u039B Y\u2144",
  "1\u0196 2\u1105 3\u0190 4\u3123 5\u03DB 69 7\u3125",
  `.\u02D9 ,' "\u201E \u2018\u201A \u201C\u201E \u2019, \u201D\u201E \xB4, ?\xBF !\xA1 \u203D\u2E18 () [] {} <> \xAB\xBB \u2039\u203A \u2045\u2046 _\u203E &\u214B ;\u061B \u203F\u2040 \u2234\u2235 \u2026\u22EF ^\u02C5 \`\u02CE \xB1\u2213`,
  "\u2190\u2192 \u2191\u2193 \u2196\u2198 \u2197\u2199 \u21D0\u21D2 \u21D1\u21D3 \u27F5\u27F6 \u2208\u220B \u2282\u2283 \u2286\u2287 \u2264\u2265 \u227A\u227B \u2227\u2228 \u2229\u222A \u22A4\u22A5 \u0394\u2207 \u2308\u230B \u230A\u2309 \u03A9\u2127 \u220F\u2210",
  "\u261D\u261F \u{1F44D}\u{1F44E} \u{1F446}\u{1F447} \u{1F448}\u{1F449} \u{1F642}\u{1F643}",
  // accents above turn into the same accent below
  "\u0300\u0316 \u0301\u0317 \u0302\u032C \u030C\u032D \u0303\u0330 \u0304\u0331 \u0306\u032F \u0311\u032E \u0307\u0323 \u0308\u0324 \u030A\u0325 \u0327\u0312"
].join(" ").split(" ");
var MAP = /* @__PURE__ */ new Map();
for (const token of PAIRS) {
  const [up, down] = Array.from(token);
  if (!MAP.has(up)) MAP.set(up, down);
  if (!MAP.has(down)) MAP.set(down, up);
}
var segmenter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(void 0, { granularity: "grapheme" }) : null;
function graphemes(text) {
  if (segmenter) return Array.from(segmenter.segment(text), (it) => it.segment);
  return Array.from(text);
}
function flipChar(char) {
  const whole = MAP.get(char);
  if (whole) return whole;
  return Array.from(char.normalize("NFD"), (part) => MAP.get(part) ?? part).join("").normalize("NFC");
}
function flipText(text) {
  return graphemes(text).reverse().map(flipChar).join("");
}
var isCode = (attributes) => !!attributes && ("code" in attributes || "code-block" in attributes);
var FLIPPABLE = /* @__PURE__ */ new Set(["bold", "italic", "strike", "link"]);
var canFlip = (attributes) => !attributes || Object.keys(attributes).every((key) => FLIPPABLE.has(key));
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
      if (typeof part.insert === "string" && !codeLine && canFlip(part.attributes)) {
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
var description = "Adds an Australia button to the message box that sends your messages upside down, with Australian versions of emoji.";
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
var EMOJI_REFRESH = 30 * 6e4;
var AUSTRALIA = "M1.3 11.2L1.8 8.8L4.2 8L6.1 6.8L6.8 6L8.6 4.5L9.7 5.2L10.6 3.9L11.6 3.4L13.8 3.6L13.4 5.2L15.5 6.6L16.4 4L16.9 3L17.4 4.8L18.6 6.2L20.4 8.5L22.5 10.5L22.7 12.4L21.5 15.3L20.8 17.2L18.9 18L17.9 17.6L16.4 17.6L15.4 17L14.7 15.8L14.4 14.6L13.3 15.7L12.2 14.3L10.8 14L8.1 14.4L5.9 15.3L3.8 15.8L2.3 15.5L2.6 14.3L2.1 12.6ZM18 18.9L19.9 19L19.8 20.2L18.7 20.4L18 19.3Z";
var Australian = class extends import_slick.SlickPlugin {
  static requiredAPIs = ["elements", "onMessageSendDelta", "onMessageSendBlocks"];
  static id = id;
  static pluginName = pluginName;
  static description = description;
  static category = category;
  static defaultEnabled = defaultEnabled;
  static settings = settings;
  static liveSettings = ["active"];
  listeners = /* @__PURE__ */ new Set();
  /** names of the workspace's custom emoji */
  emoji = /* @__PURE__ */ new Set();
  emojiTimer;
  start() {
    this.api.onMessageSendDelta((delta) => {
      if (!this.config.active) return delta;
      const ops = flipOps(delta.ops);
      if (!ops) return delta;
      const DeltaClass = delta.constructor;
      return new DeltaClass(ops);
    });
    this.api.onMessageSendBlocks(
      (blocks) => this.config.active && this.emoji.size ? aussieBlocks(blocks, (name) => this.emoji.has(name)) : blocks
    );
    this.installButton();
    void this.loadEmoji();
    this.emojiTimer = setInterval(() => void this.loadEmoji(), EMOJI_REFRESH);
  }
  stop() {
    clearInterval(this.emojiTimer);
    this.emojiTimer = void 0;
  }
  async loadEmoji() {
    try {
      const res = await this.api.userAPI("emoji.list", {}, { signal: this.api.signal });
      if (this.api.signal.aborted) return;
      this.emoji = new Set(Object.keys(res.emoji ?? {}));
      this.log(`${this.emoji.size} custom emoji loaded`);
    } catch (error) {
      if (!this.api.signal.aborted) this.log("could not load custom emoji", error);
    }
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
