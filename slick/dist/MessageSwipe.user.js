// ==UserScript==
// @name Slick: Message Swipe
// @namespace slick-plugin/MessageSwipe
// @description Swipe messages and Activity items sideways with two fingers on a trackpad to run a menu or hover action.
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
  default: () => MessageSwipe
});
module.exports = __toCommonJS(index_exports);
var import_slick = require("$slick");

// actions.ts
var SURFACES = [
  { id: "channel", title: "Channels, DMs & Unreads" },
  { id: "thread", title: "Threads" },
  { id: "activity", title: "Activity" }
];
var MESSAGE_SEEDS = [
  { key: "msg:comment", name: "Reply in thread" },
  { key: "msg:add_reaction", name: "Add reaction\u2026" },
  { key: "msg:share_message", name: "Forward message\u2026" },
  { key: "msg:add_to_later_todos", name: "Add to-do" },
  { key: "msg:later", name: "Add to saved" },
  { key: "msg:mark_unread", name: "Mark unread" },
  { key: "msg:remind_later", name: "Add a reminder\u2026" },
  { key: "msg:subscribe", name: "Turn notifications for replies on/off" },
  { key: "msg:copy_link", name: "Copy link" },
  { key: "msg:copy_text", name: "Copy message" },
  { key: "msg:edit_message", name: "Edit message" },
  { key: "msg:pin", name: "Pin to channel" },
  { key: "msg:add_to_list", name: "Add to list\u2026" },
  { key: "msg:delete_message", name: "Delete message\u2026" }
];
var ACTIVITY_TOGGLES = {
  read: { name: "Mark as read / unread", elementNames: /^activity_mark_as_(un)?read$/ },
  follow: {
    name: "Turn notifications for replies on/off",
    elementNames: /^activity_(stop|start)_following_thread$/
  },
  todo: { name: "Add / remove to-do", labels: ["Add to-do", "Remove to-do"] },
  later: { name: "Save for later / remove from Later", labels: ["Save for later", "Remove from Later"] },
  mute: { name: "Mute / unmute channel", elementNames: /^activity_(un)?mute$/ },
  // Slack only names these on some item types.
  split: { name: "Open in split view", elementNames: /^activity_open_split_view$/, labels: ["Open in split view"] },
  window: { name: "Open in new window", elementNames: /^activity_open_new_window$/, labels: ["Open in new window"] }
};
var ACTIVITY_SEEDS = [
  { key: "act:read", name: ACTIVITY_TOGGLES.read.name },
  { key: "act:todo", name: ACTIVITY_TOGGLES.todo.name },
  { key: "act:later", name: ACTIVITY_TOGGLES.later.name },
  { key: "act:activity_remind_me_twenty_min", name: "Remind me in 20 minutes" },
  { key: "act:activity_remind_me_one_hour", name: "Remind me in 1 hour" },
  { key: "act:activity_remind_me_three_hours", name: "Remind me in 3 hours" },
  { key: "act:activity_remind_me_tomorrow", name: "Remind me tomorrow" },
  { key: "act:activity_remind_me_next_week", name: "Remind me next week" },
  { key: "act:activity_remind_me_custom", name: "Remind me\u2026 (custom)" },
  { key: "act:follow", name: ACTIVITY_TOGGLES.follow.name },
  { key: "act:activity_copy_link", name: "Copy link" },
  { key: "act:activity_clear_all_before", name: "Clear all before\u2026" },
  { key: "act:activity_open_in_home", name: "Open in home" },
  { key: "act:split", name: ACTIVITY_TOGGLES.split.name },
  { key: "act:window", name: ACTIVITY_TOGGLES.window.name },
  { key: "act:mute", name: ACTIVITY_TOGGLES.mute.name }
];
var HOVER_SEEDS = [
  { key: "hover:eraser", name: "Clear notification" },
  { key: "hover:check", name: "Mark complete" },
  { key: "hover:clock", name: "Reschedule\u2026" }
];
var HOVER_SKIP = /* @__PURE__ */ new Set(["mark-as-read", "mark-as-unread", "ellipsis-vertical-filled"]);
function hoverEntries(buttons) {
  return buttons.filter(({ icon, label }) => /^[\w-]{1,60}$/.test(icon) && label && !HOVER_SKIP.has(icon)).map(({ icon, label }) => ({ key: `hover:${icon}`, name: label }));
}
var emptyCatalog = () => ({ message: [], activity: [] });
var MAX_ENTRIES = 300;
var MAX_TEXT = 160;
function coerceCatalog(value) {
  const catalog = emptyCatalog();
  if (!value || typeof value !== "object") return catalog;
  for (const kind of ["message", "activity"]) {
    const list = value[kind];
    if (!Array.isArray(list)) continue;
    const seen = /* @__PURE__ */ new Set();
    for (const entry of list.slice(0, MAX_ENTRIES)) {
      if (!entry || typeof entry !== "object") continue;
      const { key, name } = entry;
      if (typeof key !== "string" || typeof name !== "string" || !key || key.length > MAX_TEXT || seen.has(key))
        continue;
      seen.add(key);
      catalog[kind].push({ key, name: name.slice(0, MAX_TEXT) });
    }
  }
  return catalog;
}
function mergeEntries(catalog, kind, found) {
  const known = new Set(catalog[kind].map((entry) => entry.key));
  const seeds = new Set(
    (kind === "message" ? MESSAGE_SEEDS : [...ACTIVITY_SEEDS, ...HOVER_SEEDS]).map((entry) => entry.key)
  );
  const added = found.filter((entry) => {
    if (!entry.key || known.has(entry.key) || seeds.has(entry.key)) return false;
    known.add(entry.key);
    return true;
  });
  if (!added.length) return catalog;
  return { ...catalog, [kind]: [...catalog[kind], ...added].slice(-MAX_ENTRIES) };
}
function messageMenuEntries(groups) {
  if (!Array.isArray(groups)) return [];
  const entries = [];
  const visit = (action2, parent) => {
    if (!action2 || typeof action2.id !== "string" || typeof action2.name !== "string") return;
    if (Array.isArray(action2.submenuActions) && action2.submenuActions.length) {
      for (const child of action2.submenuActions) visit(child, action2.name);
      return;
    }
    if (action2.id === "browse_apps") return;
    const app = typeof action2.appId === "string" ? action2.appId : "";
    const label = app && typeof action2.description === "string" ? `${action2.name} (${action2.description})` : action2.name;
    entries.push({
      key: app ? `app:${app}:${action2.id}` : `msg:${action2.id}`,
      name: parent && !app ? `${parent} \u203A ${label}` : label
    });
  };
  for (const group of groups) if (Array.isArray(group)) for (const action2 of group) visit(action2);
  return entries;
}
function* templateLeaves(template, parent) {
  if (!Array.isArray(template)) return;
  for (const item of template) {
    if (!item || item.type === "separator") continue;
    const label = typeof item.label === "string" ? item.label : void 0;
    if (Array.isArray(item.submenu)) yield* templateLeaves(item.submenu, label);
    else if (typeof item.click === "function") yield [item, parent];
  }
}
var isActivityTemplate = (template) => Array.isArray(template) && template.some((item) => {
  if (!item || typeof item !== "object") return false;
  const name = item.autoClogProps?.elementName;
  return typeof item.className === "string" && item.className.includes("p-activity_item_context_menu__item") || typeof name === "string" && name.startsWith("activity_");
});
function toggleFor(item) {
  const name = item.autoClogProps?.elementName;
  for (const [key, toggle] of Object.entries(ACTIVITY_TOGGLES)) {
    if (toggle.elementNames && typeof name === "string" && toggle.elementNames.test(name)) return key;
    if (toggle.labels && typeof item.label === "string" && toggle.labels.includes(item.label)) return key;
  }
  return void 0;
}
function activityKey(item) {
  const toggle = toggleFor(item);
  if (toggle) return `act:${toggle}`;
  const name = item.autoClogProps?.elementName;
  if (typeof name === "string" && name) return `act:${name}`;
  return typeof item.label === "string" && item.label ? `actlabel:${item.label}` : void 0;
}
function activityMenuEntries(template) {
  const entries = [];
  for (const [item, parent] of templateLeaves(template)) {
    const key = activityKey(item);
    if (!key || typeof item.label !== "string") continue;
    const toggle = key.startsWith("act:") ? ACTIVITY_TOGGLES[key.slice(4)] : void 0;
    entries.push({ key, name: toggle?.name ?? (parent ? `${parent} \u203A ${item.label}` : item.label) });
  }
  return entries;
}
function findTemplateItem(template, key) {
  for (const [item] of templateLeaves(template)) if (activityKey(item) === key) return item;
  return void 0;
}
function parseAction(value) {
  if (typeof value !== "string" || !value) return { kind: "none" };
  const colon = value.indexOf(":");
  const prefix = value.slice(0, colon);
  const rest = value.slice(colon + 1);
  if (colon < 1 || !rest) return { kind: "none" };
  switch (prefix) {
    case "msg":
      return { kind: "message", id: rest };
    case "app": {
      const split = rest.indexOf(":");
      return split > 0 && split < rest.length - 1 ? { kind: "app", appId: rest.slice(0, split), id: rest.slice(split + 1) } : { kind: "none" };
    }
    case "react": {
      const emoji = normalizeEmoji(rest);
      return emoji ? { kind: "react", emoji } : { kind: "none" };
    }
    case "act":
    case "actlabel":
      return { kind: "activity", key: value };
    case "hover":
      return /^[\w-]{1,60}$/.test(rest) ? { kind: "hover", icon: rest } : { kind: "none" };
    default:
      return { kind: "none" };
  }
}
function normalizeEmoji(text) {
  const name = text.trim().replace(/^:+|:+$/g, "");
  return /^[\w+\-']{1,100}(::skin-tone-[2-6])?$/.test(name) ? name : "";
}
function actionLabel(value, catalog) {
  const parsed = parseAction(value);
  if (parsed.kind === "none") return "";
  if (parsed.kind === "react") return `React :${parsed.emoji}:`;
  const entry = [...MESSAGE_SEEDS, ...ACTIVITY_SEEDS, ...HOVER_SEEDS, ...catalog.message, ...catalog.activity].find(
    (item) => item.key === value
  );
  if (entry) return entry.name.replace(/^.* › /, "").replace(/…$/, "");
  if (parsed.kind === "activity") return parsed.key.replace(/^act(label)?:/, "").replaceAll("_", " ");
  if (parsed.kind === "hover") return parsed.icon.replaceAll("-", " ");
  return parsed.id.replaceAll("_", " ");
}
var LOOKS = [
  [/^msg:(comment|quote_reply)$/, { icon: "reply", color: "#1d9bd1" }],
  [/^hover:eraser$/, { icon: "clear", color: "#e01e5a" }],
  [/^hover:check$/, { icon: "check", color: "#2bac76" }],
  [/^hover:clock$/, { icon: "clock", color: "#7c3085" }],
  [/^msg:(later|star|save)$|^act:later$/, { icon: "bookmark", color: "#e01e5a" }],
  [/^msg:add_to_later_todos$|^act:todo$/, { icon: "check", color: "#2bac76" }],
  [/^msg:mark_(thread_)?unread$|^act:read$/, { icon: "unread", color: "#e8912d" }],
  [/^msg:share_message$/, { icon: "forward", color: "#2bac76" }],
  [/^msg:copy_link$|_copy_link$/, { icon: "link", color: "#616061" }],
  [/^msg:copy_text$/, { icon: "copy", color: "#616061" }],
  [/^msg:remind|remind_me/, { icon: "clock", color: "#7c3085" }],
  [/^msg:(add_reaction)$|^react:/, { icon: "emoji", color: "#ecb22e" }],
  [/^msg:delete_message$/, { icon: "trash", color: "#e01e5a" }],
  [/^msg:edit_message$/, { icon: "edit", color: "#1264a3" }],
  [/^msg:pin$/, { icon: "pin", color: "#e8912d" }],
  [/^msg:subscribe$|^act:(follow|mute)$/, { icon: "bell", color: "#1264a3" }],
  [/open|^act:(split|window)$/, { icon: "open", color: "#1264a3" }]
];
function actionLook(value) {
  for (const [test, look] of LOOKS) if (test.test(value)) return look;
  return { icon: "bolt", color: "#616061" };
}

// editor.tsx
var EDITOR_CSS = `
.slick-swipe-editor { display: flex; flex-direction: column; gap: 14px; padding: 14px 16px; }
.slick-swipe-hint { margin: 0; color: var(--dt_color-content-sec, #9a9a9a); font-size: 13px; }
.slick-swipe-surface { display: flex; flex-direction: column; gap: 6px; }
.slick-swipe-surface-title { font-weight: 700; }
.slick-swipe-setting {
  display: grid; grid-template-columns: 110px minmax(0, 1fr); align-items: center; gap: 8px;
  padding: 6px 8px; border-radius: 8px;
  border: 1px solid var(--dt_color-otl-ter);
  background: var(--dt_color-base-sec, #f8f8f8);
}
.slick-swipe-direction { font-size: 13px; white-space: nowrap; }
.slick-swipe-fields { display: flex; gap: 6px; min-width: 0; }
.slick-swipe-select, .slick-swipe-emoji {
  min-width: 0; padding: 4px 8px; border-radius: 6px;
  border: 1px solid var(--dt_color-otl-ter);
  background: var(--dt_color-base-pry, #fff); color: inherit;
}
.slick-swipe-select { flex: 1; cursor: pointer; }
.slick-swipe-emoji { width: 150px; }
.slick-swipe-emoji[aria-invalid='true'] { border-color: var(--dt_color-content-imp, #e01e5a); }
`;
var DEFAULT_EMOJI = "white_check_mark";
function Options({ title, entries }) {
  if (!entries.length) return null;
  return /* @__PURE__ */ React.createElement("optgroup", { label: title }, entries.map((entry) => /* @__PURE__ */ React.createElement("option", { key: entry.key, value: entry.key }, entry.name)));
}
function EmojiField({ value, save, label }) {
  const [draft, setDraft] = React.useState(value);
  React.useEffect(() => setDraft(value), [value]);
  const valid = !!normalizeEmoji(draft);
  const commit = () => {
    const emoji = normalizeEmoji(draft);
    if (emoji && emoji !== value) save(emoji);
    else setDraft(value);
  };
  return /* @__PURE__ */ React.createElement(
    "input",
    {
      className: "slick-swipe-emoji",
      type: "text",
      "aria-label": label,
      "aria-invalid": !valid,
      spellCheck: false,
      value: draft,
      placeholder: DEFAULT_EMOJI,
      onChange: (event) => setDraft(event.currentTarget.value),
      onBlur: commit,
      onKeyDown: (event) => {
        if (event.key === "Enter") commit();
        if (event.key === "Escape") setDraft(value);
      }
    }
  );
}
function ActionRow({
  host,
  surface,
  side,
  catalog,
  value
}) {
  const key = `${surface.id}${side}`;
  const direction = side === "Right" ? "Swipe right \u2192" : "\u2190 Swipe left";
  const parsed = parseAction(value);
  const activity = surface.id === "activity";
  const seeds = activity ? ACTIVITY_SEEDS : MESSAGE_SEEDS;
  const found = activity ? catalog.activity : catalog.message;
  const actions = found.filter((entry) => !/^(app|hover):/.test(entry.key));
  const apps = found.filter((entry) => entry.key.startsWith("app:"));
  const hovers = [...HOVER_SEEDS, ...found.filter((entry) => entry.key.startsWith("hover:"))];
  const reactValue = parsed.kind === "react" ? value : `react:${DEFAULT_EMOJI}`;
  const known = [...seeds, ...activity ? HOVER_SEEDS : [], ...found].some((entry) => entry.key === value) || parsed.kind === "react" || !value;
  const label = `${surface.title}: ${direction}`;
  return /* @__PURE__ */ React.createElement("div", { className: "slick-swipe-setting" }, /* @__PURE__ */ React.createElement("span", { className: "slick-swipe-direction" }, direction), /* @__PURE__ */ React.createElement("span", { className: "slick-swipe-fields" }, /* @__PURE__ */ React.createElement(
    "select",
    {
      className: "slick-swipe-select",
      "aria-label": label,
      value: parsed.kind === "react" ? reactValue : value,
      onChange: (event) => host.setAction(key, event.currentTarget.value)
    },
    /* @__PURE__ */ React.createElement("option", { value: "" }, "Nothing"),
    !known && /* @__PURE__ */ React.createElement("option", { value }, value.replace(/^\w+:/, ""), " (not available here yet)"),
    activity && /* @__PURE__ */ React.createElement(Options, { title: "Hover buttons", entries: hovers }),
    /* @__PURE__ */ React.createElement(Options, { title: activity ? "Activity menu" : "Message actions", entries: seeds }),
    /* @__PURE__ */ React.createElement(Options, { title: "More from the menu", entries: actions }),
    /* @__PURE__ */ React.createElement(Options, { title: "App shortcuts", entries: apps }),
    !activity && /* @__PURE__ */ React.createElement("optgroup", { label: "Reactions" }, /* @__PURE__ */ React.createElement("option", { value: reactValue }, "React with an emoji\u2026"))
  ), parsed.kind === "react" && /* @__PURE__ */ React.createElement(
    EmojiField,
    {
      value: parsed.emoji,
      label: `${label}: emoji name`,
      save: (emoji) => host.setAction(key, `react:${emoji}`)
    }
  )));
}
function SwipeEditor({ host }) {
  const catalog = host.catalog.use();
  const values = host.values.use();
  return /* @__PURE__ */ React.createElement("div", { className: "slick-swipe-editor" }, /* @__PURE__ */ React.createElement("p", { className: "slick-swipe-hint" }, "Swipe a message or Activity item sideways with two fingers. Letting go past the line runs the action set for that direction. Right-click a message or an Activity item once to add the rest of its menu, like app shortcuts, to these lists."), SURFACES.map((surface) => /* @__PURE__ */ React.createElement("section", { key: surface.id, className: "slick-swipe-surface", "aria-label": surface.title }, /* @__PURE__ */ React.createElement("span", { className: "slick-swipe-surface-title" }, surface.title), ["Right", "Left"].map((side) => /* @__PURE__ */ React.createElement(
    ActionRow,
    {
      key: side,
      host,
      surface,
      side,
      catalog,
      value: values[`${surface.id}${side}`]
    }
  )))));
}

// engine.ts
var DEFAULT_TUNING = {
  thresholdPx: 90,
  hysteresisPx: 12,
  maxTravelPx: 200,
  resistance: 0.5,
  axisLockPx: 6,
  axisRatio: 1.5,
  direction: "natural",
  commit: "release",
  idleMs: 120,
  holdMs: 300,
  holdMinDelta: 3,
  decayEvents: 4,
  decayMinDelta: 12,
  decayRatio: 0.85,
  flingVelocity: 5,
  haptic: true,
  newTouchGapMs: 25,
  newTouchDrop: 0.6
};
var NOTCH_PX = 50;
var NO_SIDES = { 1: false, [-1]: false };
function isCoarseWheel(event) {
  if (event.deltaMode !== 0 || event.shiftKey) return true;
  return Math.max(Math.abs(event.deltaX), Math.abs(event.deltaY)) >= NOTCH_PX;
}
function shapeTravel(raw, tuning) {
  const thr = tuning.thresholdPx;
  const max = Math.max(tuning.maxTravelPx, thr + 1);
  const a = Math.abs(raw);
  let d = a <= thr ? a : thr + (a - thr) * (1 - tuning.resistance);
  if (d > max) {
    const over = d - max;
    d = max + 40 * over / (40 + over);
  }
  return Math.sign(raw) * d;
}
function isDecaying(hist, tuning) {
  const n = tuning.decayEvents;
  if (hist.length < n + 1) return false;
  const run = hist.slice(-(n + 1));
  if (run[0].abs < tuning.decayMinDelta) return false;
  for (let i = 1; i < run.length; i++) {
    if (run[i].abs > run[i - 1].abs || Math.sign(run[i].fx) !== Math.sign(run[0].fx)) return false;
  }
  return run[n].abs <= run[0].abs * tuning.decayRatio;
}
function createSwipeEngine(opts) {
  const now = opts.now ?? (() => performance.now());
  const setTimer = opts.setTimer ?? ((run, ms) => setTimeout(run, ms));
  const clearTimer = opts.clearTimer ?? ((id2) => clearTimeout(id2));
  let stage = "idle";
  let row = null;
  let sides = NO_SIDES;
  let raw = 0;
  let offset = 0;
  let armed = 0;
  let accX = 0;
  let accY = 0;
  let lastT = -Infinity;
  let lastMag = 0;
  let lastDx = 0;
  let hist = [];
  let samples = [];
  let timer;
  const allowed = (value) => value > 0 ? sides[1] : value < 0 ? sides[-1] : true;
  function onWheel(event) {
    const tuning = opts.tuning();
    const t = event.timeStamp > 0 ? event.timeStamp : now();
    const gap = t - lastT;
    const ax = Math.abs(event.deltaX);
    const ay = Math.abs(event.deltaY);
    const held = stage === "tracking" && lastMag >= tuning.holdMinDelta && gap <= tuning.holdMs && ax >= ay;
    const fresh = gap > tuning.idleMs && !held;
    const mag = Math.max(ax, ay);
    const newTouch = !fresh && ((stage === "coasting" || stage === "passthrough") && tuning.newTouchDrop > 0 && gap >= tuning.newTouchGapMs && lastMag >= 4 && mag <= lastMag * tuning.newTouchDrop || stage === "coasting" && (ay >= 4 && ay > 2 * ax || ax >= 2 && lastDx !== 0 && Math.sign(event.deltaX) !== Math.sign(lastDx)));
    const prevStage = stage;
    if (fresh) {
      if (stage === "tracking") release(t, tuning);
      if (stage !== "idle") stage = "idle";
    } else if (newTouch) {
      stage = "idle";
    }
    lastT = t;
    lastMag = mag;
    if (event.deltaX) lastDx = event.deltaX;
    schedule(tuning);
    let consumed = false;
    if (stage === "coasting") {
      consumed = true;
    } else if (stage === "idle") {
      const found = opts.findRow(event.target);
      if (!found || isCoarseWheel(event)) {
        stage = "passthrough";
      } else {
        sides = opts.sides(found);
        if (!sides[1] && !sides[-1]) stage = "passthrough";
        else {
          row = found;
          accX = 0;
          accY = 0;
          stage = "deciding";
        }
      }
    }
    const fx = tuning.direction === "reversed" ? event.deltaX : -event.deltaX;
    if (stage === "deciding" && row) {
      accX += fx;
      accY += event.deltaY;
      if (Math.hypot(accX, accY) < tuning.axisLockPx) {
        consumed = Math.abs(accX) >= Math.abs(accY);
      } else if (Math.abs(accX) > tuning.axisRatio * Math.abs(accY)) {
        stage = "tracking";
        raw = 0;
        offset = 0;
        armed = 0;
        samples = [];
        hist = [{ t, fx, abs: Math.abs(fx) }];
        opts.onStart(row);
        move(accX, t, tuning);
        consumed = true;
      } else {
        stage = "passthrough";
      }
    } else if (stage === "tracking" && prevStage === "tracking") {
      move(fx, t, tuning);
      consumed = true;
      hist.push({ t, fx, abs: Math.abs(fx) });
      if (hist.length > tuning.decayEvents + 2) hist.shift();
      if (stage === "tracking" && isDecaying(hist, tuning)) lift(t, tuning);
    } else if (stage === "tracking") {
      consumed = true;
    }
    if (consumed && event.cancelable) event.preventDefault();
  }
  function setArmed(next, tuning, quiet = false) {
    if (next === armed) return;
    armed = next;
    if (next !== 0 && !quiet && tuning.haptic) {
      try {
        opts.haptic();
      } catch {
      }
    }
  }
  function update(tuning) {
    if (!row) return;
    const a = Math.abs(offset);
    const side = offset >= 0 ? 1 : -1;
    opts.onMove(row, { offset, side, progress: a / tuning.thresholdPx, armed });
  }
  function move(delta, t, tuning) {
    raw += delta;
    if (!allowed(raw)) raw = 0;
    offset = shapeTravel(raw, tuning);
    samples.push({ t, raw });
    while (samples.length > 2 && t - samples[0].t > 80) samples.shift();
    const a = Math.abs(offset);
    const side = offset >= 0 ? 1 : -1;
    const thr = tuning.thresholdPx;
    if (armed === 0 && a >= thr && offset !== 0) setArmed(side, tuning);
    else if (armed !== 0 && (armed !== side || a < thr - tuning.hysteresisPx)) setArmed(0, tuning);
    update(tuning);
    if (armed !== 0 && tuning.commit === "threshold") commit(armed, "threshold");
  }
  function lift(t, tuning) {
    const n = tuning.decayEvents;
    const run = hist.slice(-(n + 1));
    const before = hist[hist.length - n - 2];
    const dt = Math.max(4, run[0].t - (before ? before.t : run[0].t - 8.3));
    const speed = run[0].fx / dt;
    let at = raw;
    for (let i = 1; i < run.length; i++) at -= run[i].fx;
    if (!allowed(at)) at = 0;
    raw = at;
    offset = shapeTravel(at, tuning);
    const a = Math.abs(offset);
    const side = offset >= 0 ? 1 : -1;
    const thr = tuning.thresholdPx;
    const keep = offset !== 0 && (a >= thr || armed === side && a >= thr - tuning.hysteresisPx);
    setArmed(keep ? side : 0, tuning, true);
    update(tuning);
    release(t, tuning, speed);
  }
  function velocity() {
    if (samples.length < 2) return 0;
    const first = samples[0];
    const last = samples[samples.length - 1];
    const dt = last.t - first.t;
    return dt > 0 ? (last.raw - first.raw) / dt : 0;
  }
  function commit(side, how = "release") {
    const committed = row;
    try {
      if (committed) opts.onCommit(committed, side, how);
    } finally {
      settle(true);
    }
  }
  function release(_t, tuning, liftVelocity, cancelled = false) {
    if (stage !== "tracking") return;
    if (!cancelled && armed !== 0) return commit(armed);
    const v = liftVelocity ?? velocity();
    const fling = tuning.flingVelocity;
    const side = v > 0 ? 1 : -1;
    if (!cancelled && fling > 0 && Math.abs(v) >= fling && sides[side] && Math.sign(v) === Math.sign(offset)) {
      return commit(side, "fling");
    }
    settle(false);
  }
  function settle(committed) {
    const ended = row;
    stage = "coasting";
    raw = 0;
    offset = 0;
    armed = 0;
    samples = [];
    hist = [];
    row = null;
    if (ended) opts.onEnd(ended, committed);
  }
  const waitLeft = (tuning) => (stage === "tracking" && lastMag >= tuning.holdMinDelta ? tuning.holdMs : tuning.idleMs) - (now() - lastT);
  function schedule(tuning) {
    clearTimer(timer);
    timer = setTimer(tick, Math.max(0, waitLeft(tuning)) + 10);
  }
  function tick() {
    const tuning = opts.tuning();
    if (waitLeft(tuning) >= 0) return schedule(tuning);
    if (stage === "tracking") release(now(), tuning);
    stage = "idle";
  }
  return {
    onWheel,
    cancel() {
      if (stage === "tracking") release(now(), opts.tuning(), void 0, true);
    },
    dispose() {
      this.cancel();
      clearTimer(timer);
    }
  };
}

// meta.ts
var id = "MessageSwipe";
var pluginName = "Message Swipe";
var description = "Swipe messages and Activity items sideways with two fingers on a trackpad to run a menu or hover action.";
var category = "messages";
var defaultEnabled = false;
var action = (label, value) => ({ type: "text", label, default: value, maxLength: 200, hidden: true });
var settings = {
  channelRight: action("Channels: swipe right", "msg:comment"),
  channelLeft: action("Channels: swipe left", "msg:share_message"),
  threadRight: action("Threads: swipe right", "msg:later"),
  threadLeft: action("Threads: swipe left", "msg:share_message"),
  activityRight: action("Activity: swipe right", "act:read"),
  activityLeft: action("Activity: swipe left", ""),
  threshold: {
    type: "number",
    label: "Swipe distance",
    description: "How far (px) a message has to move before letting go runs the action.",
    default: 90,
    min: 40,
    max: 200
  },
  runAt: {
    type: "select",
    label: "Run the action",
    default: "release",
    options: [
      { value: "release", label: "When you let go past the line" },
      { value: "threshold", label: "As soon as it crosses the line" }
    ]
  },
  flick: {
    type: "boolean",
    label: "Quick flicks",
    description: "A fast flick runs the action even when it ends short of the line.",
    default: true
  },
  haptics: {
    type: "boolean",
    label: "Haptic feedback",
    description: "Taps the trackpad once when the swipe crosses the line. Slack desktop on a Mac only.",
    default: true
  },
  direction: {
    type: "select",
    label: "Scroll direction",
    description: "Match the Natural scrolling setting in System Settings > Trackpad.",
    default: "natural",
    options: [
      { value: "natural", label: "Natural" },
      { value: "reversed", label: "Not natural" }
    ]
  }
};

// reveal.ts
var ROW_CLASS = "slick-swipe-active";
var BG_CLASS = "slick-swipe-bg";
var SETTLE_MS = 320;
var KIT = ".c-message_kit__background, .c-message_kit__hover";
function rowContent(row) {
  for (const child of Array.from(row.children)) {
    if (child.classList.contains(BG_CLASS)) continue;
    if (child.matches(KIT) || child.querySelector(KIT)) return child;
  }
  return null;
}
var svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
var ICONS = {
  reply: svg('<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>'),
  bookmark: svg('<path d="M6 3.5h12v17l-6-4.2-6 4.2z"/>'),
  check: svg('<circle cx="12" cy="12" r="8.5"/><path d="m8.5 12 2.5 2.5 4.5-5"/>'),
  unread: svg('<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/>'),
  forward: svg('<path d="M15 4l5 5-5 5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>'),
  link: svg(
    '<path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1"/><path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1"/>'
  ),
  copy: svg(
    '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>'
  ),
  clock: svg('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5M5 3 2 6M19 3l3 3"/>'),
  emoji: svg(
    '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0"/><path d="M9 9.5h.01M15 9.5h.01"/>'
  ),
  trash: svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
  edit: svg('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>'),
  pin: svg('<path d="M12 17v5M9 3h6l-1 6 4 4H6l4-4z"/>'),
  bell: svg('<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>'),
  open: svg('<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
  clear: svg(
    '<path d="M10 20h10"/><path d="m4.6 15.6 9-9a2 2 0 0 1 2.8 0l2 2a2 2 0 0 1 0 2.8L10 20H8.4z"/><path d="m9 11 4 4"/>'
  ),
  bolt: svg('<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>')
};
var REVEAL_CSS = `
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
  background: color-mix(in srgb, var(--c) calc(14% + var(--p) * 36%), var(--slick-swipe-base, transparent));
  transition: background-color 120ms linear;
}
.${BG_CLASS}.armed { background: var(--c); color: #fff; }
.${BG_CLASS}.leaving { opacity: 0; transition: opacity var(--settle, 260ms) ease-out; }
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
.${BG_CLASS}.armed > span { transform: translateY(-50%) scale(1.12); }
@media (prefers-reduced-motion: reduce) {
  .${BG_CLASS} > span, .${BG_CLASS}.leaving { transition: none; }
}
`;
var Reveal = class {
  constructor(reducedMotion) {
    this.reducedMotion = reducedMotion;
  }
  reducedMotion;
  parts = /* @__PURE__ */ new Map();
  timers = /* @__PURE__ */ new Map();
  start(row) {
    const content = rowContent(row);
    if (!content) return;
    this.finish(row);
    const doc = row.ownerDocument;
    const bg = doc.createElement("div");
    bg.className = BG_CLASS;
    bg.setAttribute("aria-hidden", "true");
    const label = doc.createElement("span");
    bg.append(label);
    bg.style.setProperty("--slick-swipe-base", opaqueBackground(row));
    content.style.setProperty("transition", "none");
    content.style.setProperty("background-color", opaqueBackground(row));
    row.prepend(bg);
    row.classList.add(ROW_CLASS);
    this.parts.set(row, { bg, label, content, key: "" });
  }
  move(row, offset, side, progress, armed, look, text) {
    const parts = this.parts.get(row);
    if (!parts) return;
    const { bg, label, content } = parts;
    const key = `${side}|${look.icon}|${text}`;
    if (parts.key !== key) {
      parts.key = key;
      const doc = row.ownerDocument;
      const icon = new DOMParser().parseFromString(ICONS[look.icon] ?? ICONS.bolt, "image/svg+xml");
      const name = doc.createElement("b");
      name.textContent = text;
      label.replaceChildren(doc.importNode(icon.documentElement, true), name);
      bg.dataset.side = String(side);
      bg.style.setProperty("--c", look.color);
    }
    bg.style.setProperty("--p", Math.min(1, progress).toFixed(3));
    bg.classList.toggle("armed", armed);
    content.style.setProperty("transform", `translateX(${offset.toFixed(2)}px)`);
  }
  end(row) {
    const parts = this.parts.get(row);
    if (!parts) return;
    const { bg, content } = parts;
    const ms = this.reducedMotion() ? 0 : SETTLE_MS;
    content.style.setProperty("transition", ms ? `transform ${ms}ms cubic-bezier(0.34, 1.32, 0.64, 1)` : "none");
    content.style.setProperty("transform", "translateX(0px)");
    bg.style.setProperty("--settle", `${Math.round(ms * 0.8)}ms`);
    bg.classList.add("leaving");
    const win = row.ownerDocument.defaultView ?? window;
    win.clearTimeout(this.timers.get(row));
    this.timers.set(
      row,
      win.setTimeout(() => this.finish(row), ms + 40)
    );
  }
  finish(row) {
    (row.ownerDocument.defaultView ?? window).clearTimeout(this.timers.get(row));
    this.timers.delete(row);
    const parts = this.parts.get(row);
    if (!parts) return;
    this.parts.delete(row);
    parts.bg.remove();
    const { style } = parts.content;
    for (const name of ["transition", "transform", "background-color"]) style.removeProperty(name);
    if (!style.length) parts.content.removeAttribute("style");
    row.classList.remove(ROW_CLASS);
  }
  dispose() {
    for (const row of this.parts.keys()) this.finish(row);
  }
};
function opaqueBackground(row) {
  const fallback = "var(--dt_color-base-pry, #fff)";
  const win = row.ownerDocument.defaultView;
  if (!win) return fallback;
  for (let el = row; el; el = el.parentElement) {
    const color = win.getComputedStyle(el).backgroundColor;
    if (color && color !== "transparent" && !/rgba\(.*,\s*0\)$/.test(color)) return color;
  }
  return fallback;
}

// index.tsx
var ACTION_KEYS = [
  "channelRight",
  "channelLeft",
  "threadRight",
  "threadLeft",
  "activityRight",
  "activityLeft"
];
var ROW = ".c-virtual_list__item";
var ACTIVITY_LIST = ".p-activity_ia4_list";
var HOVER_BUTTONS = '[class*="activity_row_content__actions__"] button';
var MESSAGE_VIEWS = ".p-message_pane, .p-unreads_view";
var KIT_BG = ".c-message_kit__background";
var THREAD_PANES = '[data-qa="threads_flexpane"], .p-threads_flexpane, .p-threads_view';
var CATALOG_KEY = "catalog";
var FIBER_HOPS = 80;
function inHorizontalScroller(from, stop) {
  const win = from.ownerDocument.defaultView;
  if (!win) return false;
  for (let el = from; el && el !== stop; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth + 1) {
      const overflow = win.getComputedStyle(el).overflowX;
      if (overflow === "auto" || overflow === "scroll") return true;
    }
  }
  return false;
}
var MessageSwipe = class extends import_slick.SlickPlugin {
  static requiredAPIs = ["redux", "menu"];
  static id = id;
  static pluginName = pluginName;
  static description = description;
  static category = category;
  static defaultEnabled = defaultEnabled;
  static settings = settings;
  static liveSettings = [...ACTION_KEYS, "threshold", "runAt", "flick", "haptics", "direction"];
  catalog;
  values;
  tuning = DEFAULT_TUNING;
  reveal = new Reveal(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  engines = /* @__PURE__ */ new Set();
  handler;
  writes = Promise.resolve();
  hoverScan = false;
  start() {
    this.catalog = new this.api.Store(coerceCatalog(void 0));
    this.values = new this.api.Store(this.readValues());
    this.tuning = this.readTuning();
    this.api.setStyle(REVEAL_CSS + EDITOR_CSS);
    this.api.settings.panel(() => /* @__PURE__ */ React.createElement(SwipeEditor, { host: this }));
    this.watchDocument(document);
    this.api.onDocument((doc) => this.watchDocument(doc));
    this.discoverMenus();
    this.writes = this.loadCatalog().catch((error) => this.log(`could not load actions: ${String(error)}`));
  }
  stop() {
    for (const engine of this.engines) engine.dispose();
    this.engines.clear();
    this.reveal.dispose();
  }
  onSettingsChange() {
    this.tuning = this.readTuning();
    this.values.set(this.readValues());
  }
  setAction(key, value) {
    const before = this.values.get()[key];
    this.values.set({ ...this.values.get(), [key]: value });
    const undo = () => {
      this.log(`could not save ${key}`);
      if (this.api.isActive() && this.values.get()[key] === value)
        this.values.set({ ...this.values.get(), [key]: before });
    };
    this.api.settings.set(key, value).then((saved) => saved || undo(), undo);
  }
  readValues() {
    const values = {};
    for (const key of ACTION_KEYS) values[key] = typeof this.config[key] === "string" ? this.config[key] : "";
    return values;
  }
  readTuning() {
    const threshold = Number(this.config.threshold) || DEFAULT_TUNING.thresholdPx;
    return {
      ...DEFAULT_TUNING,
      thresholdPx: threshold,
      maxTravelPx: Math.max(DEFAULT_TUNING.maxTravelPx, threshold + 60),
      commit: this.config.runAt === "threshold" ? "threshold" : "release",
      flingVelocity: this.config.flick === false ? 0 : DEFAULT_TUNING.flingVelocity,
      haptic: this.config.haptics !== false,
      direction: this.config.direction === "reversed" ? "reversed" : "natural"
    };
  }
  async loadCatalog() {
    const stored = await this.api.storage.get(CATALOG_KEY, void 0);
    if (!this.api.isActive()) return;
    const found = this.catalog.get();
    let merged = coerceCatalog(stored);
    for (const kind of ["message", "activity"]) merged = mergeEntries(merged, kind, found[kind]);
    this.catalog.set(merged);
  }
  discoverMenus() {
    this.api.patchComponent("MAMenu", (Original) => (props) => {
      if (props.autoClogProps?.uiComponentName === "message_actions_menu") {
        const custom = this.api.menu.getMessageActions(props).map((action2) => ({ key: `msg:${action2.id}`, name: action2.name }));
        this.remember("message", [...messageMenuEntries(props.actions), ...custom]);
      }
      return /* @__PURE__ */ React.createElement(Original, { ...props });
    });
    this.api.patchComponent("MenuFromTemplate", (Original) => (props) => {
      if (isActivityTemplate(props.template)) this.remember("activity", activityMenuEntries(props.template));
      return /* @__PURE__ */ React.createElement(Original, { ...props });
    });
    this.api.patchComponent("ActivityRowContentActions", (Original) => (props) => {
      this.scanHoverButtons();
      return /* @__PURE__ */ React.createElement(Original, { ...props });
    });
  }
  scanHoverButtons() {
    if (this.hoverScan) return;
    this.hoverScan = true;
    window.setTimeout(() => {
      this.hoverScan = false;
      if (!this.api.isActive()) return;
      const buttons = [...document.querySelectorAll(`${ACTIVITY_LIST} ${HOVER_BUTTONS}`)].map((button) => ({
        icon: button.querySelector("svg[data-qa]")?.getAttribute("data-qa") ?? "",
        label: button.getAttribute("aria-label") ?? ""
      }));
      this.remember("activity", hoverEntries(buttons));
    }, 500);
  }
  remember(kind, found) {
    const current = this.catalog.get();
    if (mergeEntries(current, kind, found) === current) return;
    queueMicrotask(() => {
      if (!this.api.isActive()) return;
      const before = this.catalog.get();
      const next = mergeEntries(before, kind, found);
      if (next === before) return;
      this.catalog.set(next);
      this.writes = this.writes.then(async () => {
        if (!await this.api.storage.set(CATALOG_KEY, this.catalog.get())) this.log("could not save actions");
      }).catch((error) => this.log(`could not save actions: ${String(error)}`));
    });
  }
  watchDocument(doc) {
    const win = doc.defaultView;
    if (!win) return;
    const engine = createSwipeEngine({
      tuning: () => this.tuning,
      findRow: (target) => this.findRow(target),
      sides: (row) => this.sides(row),
      haptic: () => win.navigator.vibrate?.(1),
      onStart: (row) => this.reveal.start(row),
      onMove: (row, state) => {
        const value = this.actionFor(row, state.side);
        this.reveal.move(
          row,
          state.offset,
          state.side,
          state.progress,
          state.armed !== 0,
          actionLook(value),
          actionLabel(value, this.catalog.get())
        );
      },
      onCommit: (row, side) => this.run(row, side),
      onEnd: (row) => this.reveal.end(row),
      now: () => win.performance.now(),
      setTimer: (run, ms) => win.setTimeout(run, ms),
      clearTimer: (id2) => win.clearTimeout(id2)
    });
    this.engines.add(engine);
    const ac = new AbortController();
    const cleanup = () => {
      ac.abort();
      engine.dispose();
      this.engines.delete(engine);
      this.api.signal.removeEventListener("abort", cleanup);
    };
    this.api.signal.addEventListener("abort", cleanup, { once: true });
    const { signal } = ac;
    doc.addEventListener("wheel", engine.onWheel, { capture: true, passive: false, signal });
    win.addEventListener("blur", () => engine.cancel(), { signal });
    win.addEventListener("pagehide", cleanup, { once: true, signal });
  }
  surfaceOf(row) {
    if (row.closest(ACTIVITY_LIST)) return row.querySelector(".c-message_kit__hover") ? "activity" : null;
    if (!row.querySelector(KIT_BG)) return null;
    if (row.closest(THREAD_PANES)) return "thread";
    return row.closest(MESSAGE_VIEWS) ? "channel" : null;
  }
  findRow(target) {
    const node = target;
    const row = node?.nodeType === 1 ? node.closest(ROW) : null;
    if (!row || !this.surfaceOf(row)) return null;
    return inHorizontalScroller(node, row) ? null : row;
  }
  actionFor(row, side) {
    const surface = this.surfaceOf(row);
    if (!surface) return "";
    return this.values.get()[`${surface}${side === 1 ? "Right" : "Left"}`] ?? "";
  }
  sides(row) {
    return {
      1: parseAction(this.actionFor(row, 1)).kind !== "none",
      [-1]: parseAction(this.actionFor(row, -1)).kind !== "none"
    };
  }
  run(row, side) {
    const action2 = parseAction(this.actionFor(row, side));
    if (action2.kind === "none") return;
    const win = row.ownerDocument.defaultView ?? window;
    const box = row.getBoundingClientRect();
    const bounds = {
      top: box.top,
      bottom: box.bottom,
      left: box.left,
      right: box.right,
      width: box.width,
      height: box.height,
      x: box.x,
      y: box.y
    };
    const event = new win.MouseEvent("click", {
      view: win,
      bubbles: true,
      cancelable: true,
      clientX: box.left + box.width / 2,
      clientY: box.top + box.height / 2
    });
    const fail = (error) => this.log(`swipe action failed: ${String(error)}`);
    if (action2.kind === "hover") {
      const button = [...row.querySelectorAll(HOVER_BUTTONS)].find(
        (el) => el.querySelector("svg[data-qa]")?.getAttribute("data-qa") === action2.icon
      );
      if (!button) return this.log(`no "${action2.icon}" button on this Activity item`);
      button.click();
      return;
    }
    if (action2.kind === "activity") {
      const item = this.findProps(row, (props) => props.activityItem && typeof props.activityItem === "object");
      if (!item) return this.log("no Activity item under the swipe");
      this.runActivity(item.activityItem, action2.key, event).catch(fail);
      return;
    }
    const context = this.messageContext(row);
    if (!context) return this.log("no message under the swipe");
    try {
      if (action2.kind === "react") {
        const key = `message-${context.ts}-${context.channelId}`;
        this.api.redux.dispatchThunk("changeReactionFromUserAction", { key, name: action2.emoji }).catch(fail);
        return;
      }
      if (action2.kind === "message") {
        const custom = this.api.menu.getMessageActions(context).find((item) => item.id === action2.id);
        if (custom) return custom.onSelect();
      }
      const handle = this.messageHandler();
      const store = this.api.redux.getStore();
      if (!handle || !store) return this.log("couldn't find Slack's message action handler");
      const descriptor = action2.kind === "app" ? { id: action2.id, appId: action2.appId } : { id: action2.id };
      const result = handle(
        event,
        descriptor,
        { ...context, targetBounds: bounds, focusMessageInput: true },
        store.dispatch
      );
      if (result instanceof Promise) result.catch(fail);
    } catch (error) {
      fail(error);
    }
  }
  async runActivity(item, key, event) {
    const redux = this.api.redux;
    const template = item.channelId ? await redux.dispatchThunk("getActivityItemMenuTemplate", {
      origin: "context_menu",
      channelId: item.channelId,
      ts: item.messageTs || item.ts,
      threadTs: item.threadTs,
      activityItem: item,
      isPeekMode: false,
      maybeClosePeek: () => {
      }
    }) : await redux.dispatchThunk("getNonChannelActivityItemMenuTemplate", {
      activityItem: item,
      isDmTab: false,
      isPeekMode: false
    });
    const entry = findTemplateItem(template, key);
    if (typeof entry?.click !== "function") return this.log(`"${key}" isn't in this Activity item's menu`);
    await entry.click(event);
  }
  messageHandler() {
    this.handler ??= this.api.getExport(
      (value) => typeof value === "function" && value.name === "handle_message_actions"
    );
    return this.handler;
  }
  findProps(row, test) {
    let start = rowContent(row);
    while (start?.firstElementChild) start = start.firstElementChild;
    let fiber = start ? this.api.getFiberFromNode(start) : null;
    for (let hops = 0; fiber && hops < FIBER_HOPS; hops++, fiber = fiber.return) {
      const props = fiber.memoizedProps;
      if (props && typeof props === "object" && test(props)) return props;
    }
    return null;
  }
  messageContext(row) {
    const start = row.querySelector(KIT_BG);
    let fiber = start ? this.api.getFiberFromNode(start) : null;
    let message;
    let containerType;
    for (let hops = 0; fiber && hops < FIBER_HOPS && !(message && containerType); hops++, fiber = fiber.return) {
      const props = fiber.memoizedProps;
      if (!props || typeof props !== "object") continue;
      if (!containerType && typeof props.messageContainerType === "string") containerType = props.messageContainerType;
      if (!message && typeof props.channelId === "string" && typeof props.ts === "string") message = props;
    }
    if (!message) return null;
    const { channelId, ts } = message;
    const stored = this.api.redux.getStore()?.getState()?.messages?.[channelId]?.[ts];
    const thread = this.surfaceOf(row) === "thread";
    const viewContext = typeof message.viewContext === "string" ? message.viewContext : containerType ?? (thread ? "Thread" : "Channel");
    return {
      channelId,
      ts,
      threadTs: message.threadTs ?? stored?.thread_ts,
      rollup: message.rollup,
      messageContainerType: containerType ?? viewContext,
      viewContext
    };
  }
};
return module.exports.default;
});

//# sourceURL=slick:///plugins/MessageSwipe.user.js
