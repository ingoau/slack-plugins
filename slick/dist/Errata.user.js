// ==UserScript==
// @name Slick: Errata
// @namespace slick-plugin/Errata
// @description Press Alt+Shift+F (Option+Shift+F on Mac) to write a bug or idea about Slack or your plugins and send it to your Errata server.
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
var __esm = (fn2, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn2 && (res = (0, fn2[__getOwnPropNames(fn2)[0]])(fn2 = 0)), res;
  } catch (e5) {
    throw err = [e5], e5;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to2, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to2, key) && key !== except)
        __defProp(to2, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to2;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// <define:__SLICK_CHANGELOG__>
var init_define_SLICK_CHANGELOG = __esm({
  "<define:__SLICK_CHANGELOG__>"() {
  }
});

// ../../../node_modules/errata-sdk/dist/send.js
function e(e5) {
  try {
    return localStorage.getItem(e5);
  } catch {
    return null;
  }
}
function t(e5, t3) {
  try {
    t3 === null ? localStorage.removeItem(e5) : localStorage.setItem(e5, t3);
  } catch {
  }
}
function o(e5) {
  try {
    let t3 = new URL(e5.trim()), n4 = t3.hash.slice(1);
    return /^https?:$/.test(t3.protocol) && n4.startsWith("ed_") ? {
      server: t3.origin,
      token: n4
    } : null;
  } catch {
    return null;
  }
}
function s() {
  try {
    let t3 = JSON.parse(e("errata.connection") ?? "null");
    return !t3?.target?.userId || !t3.target.projectId || t3.target.server !== t3.connection.server || !t3.connection.token ? null : t3;
  } catch {
    return null;
  }
}
function u(e5, n4) {
  t("errata.connection", e5 && n4 && JSON.stringify({
    connection: e5,
    target: n4
  }));
}
async function f(e5, t3) {
  let n4 = (await (d ??= new Promise((e6, t4) => {
    let n5 = indexedDB.open("errata", 2);
    n5.onupgradeneeded = () => {
      let e7 = n5.result;
      e7.objectStoreNames.contains("notes") && e7.deleteObjectStore("notes"), e7.createObjectStore("notes", { keyPath: "id" });
    }, n5.onsuccess = () => e6(n5.result), n5.onerror = () => t4(n5.error);
  }).catch((e6) => {
    throw d = void 0, e6;
  }))).transaction("notes", e5), r4 = t3(n4.objectStore("notes"));
  return new Promise((e6, t4) => {
    n4.oncomplete = () => e6(r4.result), n4.onerror = n4.onabort = () => t4(n4.error ?? r4.error);
  });
}
async function y({ server: e5, token: t3 }, n4, r4, i2, a2) {
  let o3 = await fetch(`${e5}/api/v1/${r4}`, {
    method: n4,
    body: a2,
    credentials: "omit",
    redirect: "error",
    headers: {
      accept: "application/json",
      authorization: `Bearer ${t3}`,
      ...i2 && { "content-type": i2 }
    }
  }).catch(() => {
    throw new v(`Could not reach ${new URL(e5).host}`, 0);
  });
  if (!o3.ok) throw new v((await o3.json().catch(() => null))?.message ?? `Server returned ${o3.status}`, o3.status);
  return o3;
}
async function b(e5) {
  let t3 = await (await y(e5, "GET", "me")).json();
  if (!t3.projectId || !t3.userId) throw new v("Expected an Errata device connection", 400);
  return {
    server: e5.server,
    projectId: t3.projectId,
    userId: t3.userId,
    project: t3.project,
    device: t3.device,
    maxAttachmentBytes: t3.maxAttachmentBytes
  };
}
async function x(e5, t3) {
  if (!t3.progress) {
    t3.progress = {
      noteId: S(),
      created: false
    };
    for (let e6 of t3.files) Object.assign(e6, {
      id: S(),
      sent: false
    });
    await p(t3);
  }
  let { progress: n4 } = t3;
  if (!n4.created) {
    let r4 = {
      ...t3.note,
      id: n4.noteId,
      attachments: t3.files.map(({ id: e6, shared: t4, name: n5, blob: r5 }) => ({
        id: e6,
        shared: t4,
        name: n5,
        type: r5.type || "application/octet-stream",
        size: r5.size
      }))
    };
    await y(e5, "POST", "notes", "application/json", JSON.stringify(r4)), n4.created = true, await p(t3);
  }
  for (let n5 of t3.files) if (!n5.sent) {
    try {
      await y(e5, "PUT", `attachments/${n5.id}`, "application/octet-stream", n5.blob);
    } catch (e6) {
      if (!(e6 instanceof v) || e6.status !== 404) throw e6;
    }
    n5.sent = true, await p(t3);
  }
  await m(t3.id);
}
function S() {
  let e5 = crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(16));
  return e5[6] = e5[6] & 15 | 64, e5[8] = e5[8] & 63 | 128, Array.from(e5, (e6) => e6.toString(16).padStart(2, "0")).join("").replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}
function C(e5, t3) {
  return e5.server === t3.server && e5.projectId === t3.projectId && e5.userId === t3.userId;
}
async function O() {
  let e5 = c();
  if (!e5) throw new v("This browser is not connected to Errata", 401);
  let t3;
  if (await E(async () => {
    let n4 = await g(), r4;
    if (n4.length) {
      try {
        r4 = await b(e5);
      } catch (e6) {
        t3 = e6;
        return;
      }
      for (let i2 of n4) if (C(i2.target, r4)) try {
        await x(e5, i2);
      } catch (e6) {
        if (t3 ??= e6, !(e6 instanceof v) || e6.status === 0 || e6.disconnected) break;
      }
    }
  }), t3) throw T = Math.min(T ? T * 2 : 15e3, 3e5), clearTimeout(w), w = setTimeout(() => void O().catch(() => {
  }), T), t3;
  T = 0;
}
async function k() {
  addEventListener("online", () => void O().catch(() => {
  }));
  try {
    await _() && await O();
  } catch {
  }
}
var n, r, i, a, c, l, d, p, m, h, g, _, v, w, T, E, D;
var init_send = __esm({
  "../../../node_modules/errata-sdk/dist/send.js"() {
    init_define_SLICK_CHANGELOG();
    n = () => e("errata.enabled") === "1";
    r = (e5) => t("errata.enabled", e5 ? "1" : null);
    i = () => e("errata.draft") ?? "";
    a = (e5) => t("errata.draft", e5 || null);
    c = () => s()?.connection ?? null;
    l = () => s()?.target ?? null;
    p = (e5) => f("readwrite", (t3) => t3.put(e5));
    m = (e5) => f("readwrite", (t3) => t3.delete(e5));
    h = async (e5) => await f("readonly", (t3) => t3.count(e5)) > 0;
    g = () => f("readonly", (e5) => e5.getAll());
    _ = () => f("readonly", (e5) => e5.count());
    v = class extends Error {
      status;
      constructor(e5, t3) {
        super(e5), this.status = t3;
      }
      get disconnected() {
        return this.status === 401 || this.status === 403;
      }
    };
    T = 0;
    E = async (e5) => navigator.locks ? navigator.locks.request("errata-send", e5) : e5();
    D = (e5) => E(() => m(e5));
  }
});

// ../../../node_modules/errata-sdk/dist/dialog.js
var dialog_exports = {};
__export(dialog_exports, {
  deviceInfo: () => sg,
  showDialog: () => r2
});
function ue(e5) {
  console.warn("https://svelte.dev/e/hydration_mismatch");
}
function de(e5) {
  A = e5;
}
function pe(e5) {
  fe = e5;
}
function M(e5) {
  if (e5 === null) throw ue(), O2;
  return j = e5;
}
function me() {
  return M(/* @__PURE__ */ fu(j));
}
function N(e5) {
  if (A) {
    if (/* @__PURE__ */ fu(j) !== null) throw ue(), O2;
    j = e5;
  }
}
function he(e5 = 1) {
  if (A) {
    for (var t3 = e5, n4 = j; t3--; ) n4 = /* @__PURE__ */ fu(n4);
    j = n4;
  }
}
function ge(e5 = true) {
  for (var t3 = 0, n4 = j; ; ) {
    if (nd(n4) === 8) {
      var r4 = ld(n4) ?? "";
      if (r4 === "]") {
        if (t3 === 0) return n4;
        --t3;
      } else (r4 === "[" || r4 === "[!" || r4.startsWith("[?") || r4[0] === "[" && !isNaN(Number(r4.slice(1)))) && (t3 += 1);
    }
    var i2 = /* @__PURE__ */ fu(n4);
    e5 && cd(n4), n4 = i2;
  }
}
function P(e5) {
  if (!e5 || nd(e5) !== 8) throw ue(), O2;
  return ld(e5) ?? "";
}
function pt(e5) {
  var t3 = G;
  if (t3 === null) return e5;
  if (!(t3.f & 32768) && !(t3.f & 4)) throw e5;
  mt(e5, t3);
}
function mt(e5, t3) {
  if (e5 === O2) throw e5;
  if (!(t3 !== null && t3.f & 16384)) {
    for (; t3 !== null; ) {
      if (t3.f & 128 && !(t3.f & 33570816)) {
        if (!(t3.f & 32768)) throw e5;
        try {
          t3.b.error(e5);
          return;
        } catch (t4) {
          e5 = t4;
        }
      }
      t3 = t3.parent;
    }
    throw e5;
  }
}
function ht(e5) {
  throw Error("https://svelte.dev/e/effect_update_depth_exceeded");
}
function gt(e5) {
  throw Error("https://svelte.dev/e/hydration_failed");
}
function t2(e5) {
  throw Error("https://svelte.dev/e/invalid_bundler_config");
}
function en(e5) {
  F = e5;
}
function tn(e5, t3 = false, n4) {
  F = {
    p: F,
    i: false,
    c: null,
    e: null,
    s: e5,
    x: null,
    r: G,
    l: null
  };
}
function nn(e5) {
  var t3 = F, n4 = t3.e;
  if (n4 !== null) {
    t3.e = null;
    for (var r4 of n4) ga(r4);
  }
  return e5 !== void 0 && (t3.x = e5), t3.i = true, F = t3.p, rn(e5);
}
function rn(e5 = {}) {
  return it(e5, ne, { value: true }), e5;
}
function an() {
  return true;
}
function sn() {
  var e5 = on;
  on = [], (function(e6) {
    for (var t3 = 0; t3 < e6.length; t3++) e6[t3]();
  })(e5);
}
function cn(e5) {
  if (on.length === 0 && !oi) {
    var t3 = on;
    queueMicrotask(() => {
      t3 === on && sn();
    });
  }
  on.push(e5);
}
function ln() {
  for (; on.length > 0; ) sn();
}
function un(e5) {
  return e5 === this.v;
}
function dn(e5) {
  return !(function(e6, t3) {
    return e6 == e6 ? e6 !== t3 || typeof e6 == "object" && !!e6 || typeof e6 == "function" : t3 == t3;
  })(e5, this.v);
}
function pn(e5, t3 = false, n4 = false) {
  return mn(e5, /* @__PURE__ */ new Map(), "", fn, null, n4);
}
function mn(e5, t3, n4, r4, i2 = null, a2 = false) {
  if (typeof e5 == "object" && e5) {
    var o3 = t3.get(e5);
    if (o3 !== void 0) return o3;
    if (e5 instanceof Map) return new Map(e5);
    if (e5 instanceof Set) return new Set(e5);
    if (_e(e5)) {
      var s3 = Array(e5.length);
      t3.set(e5, s3), i2 !== null && t3.set(i2, s3);
      for (var c3 = 0; c3 < e5.length; c3 += 1) {
        var l2 = e5[c3];
        c3 in e5 && (s3[c3] = mn(l2, t3, n4, r4, null, a2));
      }
      return s3;
    }
    if (lt(e5) === st) {
      s3 = {}, t3.set(e5, s3), i2 !== null && t3.set(i2, s3);
      for (var u3 of Object.keys(e5)) it(s3, u3, {
        value: mn(e5[u3], t3, n4, r4, null, a2),
        writable: true,
        enumerable: true,
        configurable: true
      });
      return s3;
    }
    if (e5 instanceof Date) return e5.getTime(), structuredClone(e5);
    if (typeof e5.toJSON == "function" && !a2) return mn(e5.toJSON(), t3, n4, r4, e5);
  }
  if (e5 instanceof EventTarget) return e5;
  try {
    return structuredClone(e5);
  } catch {
    return e5;
  }
}
function gn(e5) {
  for (; e5.merged !== null; ) e5 = e5.merged;
  return e5;
}
function I(e5, t3) {
  e5.f = e5.f & _n | t3;
}
function er(e5) {
  e5.f & 512 || e5.edges === null ? I(e5, 0) : I(e5, g2);
}
// @__NO_SIDE_EFFECTS__
function tr(e5) {
  var t3 = 2 | h2;
  return G !== null && (G.f |= C2), {
    ctx: F,
    deps: null,
    dv: null,
    edges: null,
    effects: null,
    equals: un,
    f: t3,
    fn: e5,
    reactions: null,
    mv: 0,
    rv: 0,
    v: k2,
    wv: 0,
    parent: G,
    ac: null
  };
}
// @__NO_SIDE_EFFECTS__
function nr(e5) {
  let t3 = /* @__PURE__ */ tr(e5);
  return t3.equals = dn, t3;
}
function rr(e5) {
  var t3 = e5.effects;
  if (t3 !== null) {
    e5.effects = null;
    for (var n4 = 0; n4 < t3.length; n4 += 1) co(t3[n4]);
  }
}
function ir(e5) {
  var t3 = G, n4 = e5.parent;
  if (!is && n4 !== null && e5.v !== k2 && n4.f & 24576) return console.warn("https://svelte.dev/e/derived_inert"), er(e5), e5.v;
  ds(n4);
  try {
    return rr(e5), il(e5);
  } finally {
    ds(t3);
  }
}
function ar(e5) {
  if (tl(e5)) {
    var t3 = H?.records, n4 = t3?.get(e5), r4 = n4 === void 0 ? null : _c(e5);
    if (n4 !== void 0 && mc(n4.deps, n4.dv, r4)) {
      if (el(r4)) return;
      t3.delete(e5), ll(e5, n4);
    } else ir(e5);
  }
}
function or(e5) {
  return e5;
}
function sr(e5) {
  if (e5.effects !== null) for (let t3 of e5.effects) t3.teardown && t3.fn !== null && hl(t3);
}
function cr(e5, t3) {
  return {
    f: 0,
    v: e5,
    reactions: null,
    equals: un,
    rv: 0,
    wv: 0
  };
}
// @__NO_SIDE_EFFECTS__
function L(e5, t3) {
  let n4 = cr(e5, t3);
  return ps(n4), n4;
}
// @__NO_SIDE_EFFECTS__
function lr(e5, t3 = false, n4 = true) {
  let r4 = cr(e5);
  return t3 || (r4.equals = dn), r4;
}
function ur(e5) {
  if (W !== null) {
    var t3 = ua && W === ua ? S2 : W.f;
    (t3 & 131072 || !ls && t3 & 4194322) && an() && (fs === null || !fs.has(e5)) && (function(e6) {
      throw Error("https://svelte.dev/e/state_unsafe_mutation");
    })();
  }
}
function R(e5, t3, n4 = false) {
  return ur(e5), dr(e5, t3, n4);
}
function dr(e5, t3, n4 = false) {
  return fr(e5, n4 ? iu(t3) : t3, ci);
}
function fr(e5, t3, n4 = null) {
  var r4 = e5.equals(t3) && !(e5.f & 8388608), i2 = V?.get(e5);
  if (!r4 || i2 !== void 0 && (i2.e || !e5.equals.call(i2, t3))) {
    var a2 = _i.ensure();
    (e5.f & 67110914) == 2050 && ir(e5), a2.capture(e5, t3, r4, false, n4), an() && G !== null && !(G.f & 6240) && (function(e6) {
      cs !== null && (hs ??= []).push(e6);
    })(e5);
  } else is && ni(e5);
  return t3;
}
function pr(e5) {
  {
    let t3 = e5.v + 1;
    ur(e5), fr(e5, t3, ci);
  }
}
function mr(e5) {
  dr(e5, e5.v + 1);
}
function ei(e5) {
  B = e5;
}
function ti(e5) {
  var t3 = B = {
    reverted_values: new Map(B?.reverted_values),
    derived_cache: null,
    parent: B
  };
  for (let [n4, r4] of e5 ?? []) t3.reverted_values.set(n4, r4);
  return t3;
}
function ni(e5, t3) {
  for (var n4 = B; n4 !== null; n4 = n4.parent) {
    var r4 = n4.reverted_values;
    if (t3 !== void 0) {
      var i2 = r4.get(e5);
      if (i2 === void 0 || i2.v === ri(e5)) continue;
      r4.set(t3, {
        v: t3.v,
        wv: fc(),
        e: false,
        assigned: false
      });
    }
    r4.delete(e5), n4.derived_cache?.clear();
  }
}
function ri(e5) {
  return (V?.get(e5) ?? e5).v;
}
function di() {
  return ++ui;
}
function ea(e5) {
  return ta(e5);
}
function ta(e5) {
  var t3 = oi, n4 = H === z ? null : H;
  oi = true;
  try {
    var r4;
    for (e5 && (ta(), r4 = e5()); ; ) {
      if (ln(), z === null) return r4;
      z.flush();
    }
  } finally {
    oi = t3, H = n4;
  }
}
function na() {
  try {
    ht();
  } catch (e5) {
    mt(e5, ai);
  }
}
function sa(e5) {
  if ((e5.f & 32772) != 4) return false;
  for (var t3 = e5.b; t3 !== null; t3 = t3.parent) if (t3.is_pending) return t3.defer_effect(e5), true;
  return false;
}
function ca(e5, t3 = null) {
  var n4 = e5.length;
  if (n4 === 0) return t3;
  for (var r4 = 0; r4 < n4; ) {
    var i2 = e5[r4++];
    if (!(i2.f & 24576) && !z?.is_skipped(i2) && !sa(i2) && tl(i2)) {
      aa = /* @__PURE__ */ new Set();
      var a2 = gs;
      if (hl(i2), i2.edges === null && i2.first === null && i2.nodes === null && i2.teardown === null && i2.ac === null && lo(i2), aa?.size > 0) {
        var o3 = B;
        t3 !== null && ti(t3);
        var s3 = oa;
        oa = new Map(t3);
        try {
          for (let e6 of aa) {
            if (e6.f & 24576 || z?.is_skipped(e6)) continue;
            let t4 = [e6], n5 = e6.parent;
            for (; n5 !== null; ) aa.has(n5) && (aa.delete(n5), t4.push(n5)), n5 = n5.parent;
            for (let e7 = t4.length - 1; e7 >= 0; e7--) {
              let n6 = t4[e7];
              n6.f & 24576 || z?.is_skipped(n6) || hl(n6);
            }
          }
        } finally {
          oa = s3, aa?.clear(), B = o3;
        }
      }
      if (gs !== a2 && z !== null && ia !== null) for (let e6 of ia) {
        var c3 = z.current.get(e6);
        c3 !== void 0 && c3.wv > a2 && (t3 ??= /* @__PURE__ */ new Map()).set(e6, c3);
      }
    }
    ia?.clear();
  }
  return aa = null, t3;
}
function da() {
  ea(() => {
    let e5 = la;
    la = /* @__PURE__ */ new Map();
    for (let [t3, n4] of e5) {
      let e6 = fa.get(t3);
      t3.f & 16384 || !(t3.f & 10240) && (t3.f & 4096 || I(t3, g2), tl(t3) === false) || pr(e6);
    }
  });
}
function pa(e5, t3) {
  if (!(t3 !== 0 && e5.f & 32 && e5.wv < t3)) {
    I(e5, 0);
    for (var n4 = e5.first; n4 !== null; ) pa(n4, t3), n4 = n4.next;
  }
}
function ma(e5, t3) {
  var n4 = G;
  n4 !== null && n4.f & 8192 && (e5 |= _2);
  var r4 = {
    ctx: F,
    deps: null,
    dv: null,
    edges: null,
    nodes: null,
    f: e5 | h2 | 512,
    first: null,
    fn: t3,
    last: null,
    next: null,
    parent: n4,
    b: n4 && n4.b,
    prev: null,
    teardown: null,
    wv: 0,
    ac: null,
    r: hn
  }, i2 = r4;
  if (e5 & 4) si === null ? _i.ensure().schedule(r4, h2) : si.push(r4);
  else if (t3 !== null) {
    try {
      hl(r4);
    } catch (e6) {
      throw co(r4), e6;
    }
    i2.edges === null && i2.teardown === null && i2.nodes === null && i2.first === i2.last && !(i2.f & 524288) && (i2 = i2.first, e5 & 16 && e5 & 65536 && i2 !== null && (i2.f |= x2));
  }
  if (i2 !== null && (i2.parent = n4, n4 !== null && (function(e6, t4) {
    var n5 = t4.last;
    n5 === null ? t4.last = t4.first = e6 : (n5.next = e6, e6.prev = n5, t4.last = e6);
  })(i2, n4), W !== null && W.f & 2 && !(e5 & 64))) {
    var a2 = W;
    (a2.effects ??= []).push(i2);
  }
  return r4;
}
function ha(e5) {
  let t3 = ma(0, null);
  return I(t3, 0), t3.teardown = e5, t3;
}
function ga(e5) {
  return ma(4, e5);
}
function eo(e5) {
  return ma(4, e5);
}
function to(e5, t3 = 0) {
  return ma(t3, e5);
}
function U(e5, t3 = [], n4 = [], r4 = []) {
  // node_modules/svelte/src/internal/client/reactivity/async.js
  (function(e6, t4, n5, r5) {
    r5(t4.map(an() ? tr : nr));
  })(r4, t3, n4, (t4) => {
    ma(0, () => {
      e5(...t4.map(q));
    });
  });
}
function no(e5, t3 = 0) {
  return ma(16 | t3, e5);
}
function ro(e5) {
  return ma(32 | C2, e5);
}
function io(e5) {
  var t3 = e5.teardown;
  if (t3 !== null) {
    e5.teardown = null;
    let n4 = is, r4 = as, i2 = B, a2 = W;
    os(true), us(null);
    try {
      t3.call(null);
    } catch (t4) {
      mt(t4, e5.parent);
    } finally {
      os(n4, r4), ei(i2), us(a2);
    }
  }
}
function ao(e5, t3 = false, n4 = null) {
  var r4 = n4 === null ? e5.first : n4.next;
  for (n4 === null && (e5.first = e5.last = null); r4 !== null; ) {
    var i2 = r4.next;
    r4.f & 64 ? (n4 !== null && lo(r4), so(r4)) : co(r4, t3), r4 = i2;
  }
}
function oo(e5) {
  for (var t3 = e5.first; t3 !== null; ) {
    var n4 = t3.next;
    t3.f & 64 ? (lo(t3), so(t3)) : t3.f & 32 || co(t3), t3 = n4;
  }
}
function so(e5) {
  e5.parent = e5.prev = e5.next = null, (function(e6) {
    for (let t3 = gi.length - 1; t3 >= 0; t3--) e6.wv >= gi[t3] && hi[t3].push(e6);
  })(e5);
}
function co(e5, t3 = true) {
  var n4 = false;
  t3 && e5.nodes !== null && e5.nodes.end !== null && ((function(e6, t4) {
    for (; e6 !== null; ) {
      var n5 = e6 === t4 ? null : /* @__PURE__ */ fu(e6);
      cd(e6), e6 = n5;
    }
  })(e5.nodes.start, e5.nodes.end), n4 = true), e5.f |= b2, ao(e5, t3 && !n4), ml(e5);
  var r4 = e5.nodes && e5.nodes.t;
  if (r4 !== null) for (let e6 of r4) e6.stop();
  io(e5), e5.f ^= b2, e5.f |= v2;
  var i2 = e5.parent;
  i2 !== null && i2.first !== null && lo(e5), e5.next = e5.prev = e5.teardown = e5.ctx = e5.deps = e5.dv = e5.edges = e5.fn = e5.nodes = e5.ac = e5.b = e5.r = null;
}
function lo(e5) {
  var t3 = e5.parent, n4 = e5.prev, r4 = e5.next;
  n4 !== null && (n4.next = r4), r4 !== null && (r4.prev = n4), t3 !== null && (t3.first === e5 && (t3.first = r4), t3.last === e5 && (t3.last = n4));
}
function uo(e5, t3, n4 = true) {
  var r4 = [];
  e5.f |= 256, fo(e5, r4, true);
  var i2 = () => {
    n4 && co(e5), t3 && t3();
  }, a2 = r4.length;
  if (a2 > 0) {
    var o3 = B, s3 = () => {
      if (!--a2) {
        var e6 = B;
        try {
          o3 && (o3.derived_cache?.clear(), ei(o3)), i2();
        } finally {
          o3 && ei(e6);
        }
      }
    };
    for (var c3 of r4) c3.out(s3);
  } else i2();
}
function fo(e5, t3, n4) {
  if (!(e5.f & 8192)) {
    e5.f ^= _2;
    var r4 = e5.nodes && e5.nodes.t;
    if (r4 !== null) for (let e6 of r4) (e6.is_global || n4) && t3.push(e6);
    for (var i2 = e5.first; i2 !== null; ) {
      var a2 = i2.next;
      if (!(i2.f & 268435520)) {
        var o3 = !!(i2.f & 65536) || !!(i2.f & 32) && !!(e5.f & 16);
        fo(i2, t3, o3 ? n4 : false);
      }
      i2 = a2;
    }
  }
}
function po(e5) {
  if (e5.f & 8448) {
    var t3 = (e5.f & w2) === 0;
    t3 && (e5.f &= -257), mo(e5, true, t3);
  }
}
function mo(e5, t3, n4) {
  e5.f &= ~_2, e5.f & 6144 && _i.ensure().schedule(e5, g2);
  for (var r4 = e5.first; r4 !== null; ) {
    var i2 = r4.next, a2 = !!(r4.f & 65536) || !!(r4.f & 32);
    r4.f & 268435776 || mo(r4, a2 ? t3 : false, n4), r4 = i2;
  }
  var o3 = e5.nodes && e5.nodes.t;
  if (n4 && o3 !== null) for (let e6 of o3) (e6.is_global || t3) && e6.in();
}
function ho(e5, t3) {
  if (e5.nodes) for (var n4 = e5.nodes.start, r4 = e5.nodes.end; n4 !== null; ) {
    var i2 = n4 === r4 ? null : /* @__PURE__ */ fu(n4);
    od(t3, n4), n4 = i2;
  }
}
function _o(e5, t3) {
  if (t3) {
    let t4 = document.body;
    e5.autofocus = true, cn(() => {
      document.activeElement === t4 && e5.focus();
    });
  }
}
function ts() {
  es || (es = true, pd(document, "reset", (e5) => {
    if (!(e5.target instanceof HTMLFormElement)) return;
    let t3 = e5.target;
    Promise.resolve().then(function n4() {
      if (e5.eventPhase !== Event.NONE) setTimeout(n4);
      else if (!e5.defaultPrevented) {
        var r4 = Reflect.get(HTMLFormElement.prototype, "elements", t3);
        for (let e6 of r4) e6[ce]?.();
      }
    });
  }, { capture: true }));
}
function ns(e5) {
  var t3 = W, n4 = G;
  us(null), ds(null);
  try {
    return e5();
  } finally {
    us(t3), ds(n4);
  }
}
function rs(e5, t3, n4, r4 = n4) {
  e5.addEventListener(t3, () => ns(n4));
  let i2 = e5[ce];
  e5[ce] = i2 ? () => {
    i2(), r4(true);
  } : () => r4(true), ts();
}
function os(e5, t3 = gs) {
  is = e5, as = t3;
}
function us(e5) {
  W = e5;
}
function ds(e5) {
  G = e5;
}
function ps(e5) {
  W !== null && (W.f & 2097152 || W.f & 2) && (fs ??= /* @__PURE__ */ new Set()).add(e5);
}
function nc() {
  return tc - ec - (K === null ? 0 : K.length);
}
function ac(e5) {
  ic = e5;
}
function uc() {
  (oc !== 0 || V !== null) && (sc?.clear(), lc++, cc = di());
}
function dc() {
  oc = 0, sc = null;
}
function fc(e5 = false) {
  return e5 || uc(), ++gs;
}
function pc(e5) {
  return V === null ? (ar(e5), e5.wv) : e5.f & 2 ? or(e5).wv : (V.get(e5) ?? e5).wv;
}
function mc(e5, t3, n4 = null) {
  if (e5 !== null) {
    oc !== 0 && V !== null && (oc += t3.length) > 1e5 && (sc ??= /* @__PURE__ */ new Map());
    for (var r4 = 0; r4 < t3.length; r4++) {
      var i2 = pc(e5[r4]);
      if (el(n4)) return true;
      if (i2 !== t3[r4]) return false;
    }
  }
  return true;
}
function hc(e5, t3, n4 = null, r4 = null) {
  if (e5 !== null) for (var i2 = 0; i2 < e5.length; i2++) {
    if (el(n4)) return false;
    var a2 = e5[i2];
    if (a2.f & 2) {
      var o3 = a2;
      if (V === null ? ar(a2) : o3 = or(a2), el(n4)) return false;
      if (o3.wv > t3) {
        if (o3 === a2 ? a2.f & 67108864 : !("dv" in o3)) return true;
        if (r4 === null) r4 = /* @__PURE__ */ new Set();
        else if (r4.has(o3)) continue;
        if (hc(o3.deps, t3, n4, r4)) return true;
        r4.add(o3);
      }
    } else if (pc(a2) > t3) return true;
  }
  return false;
}
function gc(e5) {
  return !!(e5.f & 4194320) && H?.get_record(e5) || e5;
}
function _c(e5) {
  var t3 = e5.f & 2 ? e5.parent : e5;
  return el(t3) ? null : t3;
}
function el(e5) {
  return e5 !== null && !!(e5.f & 16384);
}
function tl(e5) {
  var t3 = e5.f;
  if (!(t3 & 6144)) return false;
  if ((t3 & 67110912) == 2048) return true;
  var n4 = _c(e5);
  if (t3 & 67108864) {
    if (hc(e5.deps, e5.wv, n4)) return true;
  } else {
    var r4 = gc(e5), i2 = r4.deps, a2 = r4.dv;
    if (a2 === null) return true;
    if (oc !== 0 && (t3 & 514) == 2 && V === null) {
      var o3 = e5, s3 = cc;
      if (o3.mv === s3) return false;
      if (!mc(i2, a2, n4)) return true;
      s3 === cc && !el(n4) && (o3.mv = s3);
    } else if (!mc(i2, a2, n4)) return true;
  }
  return el(n4) || t3 & 512 && I(e5, 0), false;
}
function nl(e5, t3, n4, r4 = h2) {
  var i2 = e5.reactions;
  if (i2 !== null && !(fs !== null && fs.has(e5))) for (var a2 = 0; a2 < i2.length; a2++) {
    var o3 = i2[a2];
    if (o3.f & 2) {
      var s3 = o3;
      if (s3.mv === n4) continue;
      s3.mv = n4, nl(s3, t3, n4, g2);
    } else t3 === o3 && _i.ensure().schedule(t3, r4);
  }
}
function il(e5) {
  var t3 = K, n4 = ec, r4 = ms, i2 = hs, a2 = W, o3 = cs, s3 = fs, c3 = F, l2 = ls, u3 = ic, d3 = e5.f, f3 = e5.deps;
  ec = tc, hs = ms = K = null, W = d3 & 96 ? null : e5, fs = null, cs = e5, en(e5.ctx), ls = false, ic = ++rc;
  var p2 = rl;
  rl = null;
  try {
    e5.f |= T2;
    var m3 = (0, e5.fn)();
    if (e5.f |= y2, ol(e5, d3, m3, false), hs !== null && an() && !ls && tc > ec && !(e5.f & 6146)) for (var h3 = di(), g3 = 0; g3 < hs.length; g3++) nl(hs[g3], e5, h3);
    return hs !== null && a2 !== null && a2 === o3 && a2 !== e5 && (i2 === null ? i2 = hs : i2.push(...hs)), m3;
  } catch (t4) {
    var _3 = t4;
    try {
      _3 = pt(t4);
    } finally {
      ol(e5, d3, _3, _3 === t4);
    }
    return _3;
  } finally {
    rl?.signal, K !== null && al(K, K.length), f3 !== null && al(f3, nc()), e5.f ^= T2, tc = ec, ec = n4, K = t3, ms = r4, hs = i2, W = a2, cs = o3, fs = s3, en(c3), ls = l2, ic = u3, rl = p2;
  }
}
function al(e5, t3) {
  if (ec === 1) for (let n4 = 0; n4 < t3; n4++) e5[n4].rv = 0;
  else for (let n4 = t3 - 1; n4 >= 0; n4--) e5[n4].rv = _s.pop();
}
function ol(e5, t3, n4, r4) {
  var i2 = e5.deps, a2 = tc - ec, o3 = e5.dv;
  if (!(e5.f & 16384)) {
    if (t3 & 2 && is) (function(e6, t4, n5, r5, i3) {
      for (var a3 = 0, o4 = nc(), s4 = 0; s4 < t4; s4++) {
        var c3 = s4 < o4 ? e6[s4] : K[s4 - o4];
        a3 = Math.max(a3, tu(c3));
      }
      ss = {
        v: r5,
        wv: a3,
        e: i3,
        assigned: (n5 & ee) !== 0
      };
    })(i2, a2, t3, n4, r4);
    else if (t3 & 2 && V === null && hr !== null && hr.next !== null && cl(e5, t3), K === null && V === null && o3 !== null && a2 === i2?.length && e5.edges === i2 && !(t3 & 4194320)) {
      for (var s3 = 0; s3 < a2; s3++) o3[s3] = i2[s3].wv;
      o3.length !== a2 && (o3.length = a2), t3 & 2 && sl(e5, n4, r4);
    } else (function(e6, t4, n5, r5, i3) {
      var a3 = !(t4 & 4194304) && (t4 & 32784) != 32784 ? false : H !== null && H === z, o4 = e6.deps, s4 = o4, c3 = nc();
      (K !== null || c3 !== o4?.length) && (s4 = c3 === 0 ? K : o4.slice(0, c3).concat(K ?? []));
      var l2 = (!a3 && V === null ? e6.dv : ms) ?? [];
      if (V === null) for (var u3 = 0; u3 < n5; u3++) l2[u3] = s4[u3].wv;
      else for (u3 = 0; u3 < n5; u3++) {
        var d3 = s4[u3];
        d3.f & 2 ? l2[u3] ??= -1 : l2[u3] = (V.get(d3) ?? d3).wv;
      }
      if (V !== null && t4 & 2) {
        var f3 = e6, p2 = V.get(f3);
        for (a3 = p2 !== void 0 && p2.wv !== f3.wv, u3 = 0; !a3 && u3 < n5; u3++) d3 = s4[u3], a3 = l2[u3] !== d3.wv || !!(d3.f & 6144);
        a3 || cl(f3, t4);
      }
      l2.length !== n5 && (l2.length = n5);
      var m3 = a3 || ul(e6), h3 = W !== null && !ls && !!(e6.f & 512), g3 = e6.edges;
      if (a3 && g3 !== null) {
        if (K !== null) {
          e6.edges = g3 = g3.slice();
          for (d3 of K) tt.call(g3, d3) || (g3.push(d3), h3 && (d3.reactions ??= []).push(e6));
        }
      } else if (!m3 && g3 === o4) {
        if (g3 !== null) for (u3 = c3; u3 < g3.length; u3++) pl(e6, g3[u3]);
        if (h3 && K !== null) for (d3 of K) (d3.reactions ??= []).push(e6);
        e6.edges = s4;
      } else {
        var _3 = new Set(s4);
        if (m3) for (var v3 = hr; v3 !== null; v3 = v3.next) for (d3 of v3.records?.get(e6)?.deps ?? []) _3.add(d3);
        var y3 = m3 ? Array.from(_3) : s4;
        for (d3 of g3 ?? []) _3.delete(d3) || pl(e6, d3);
        if (h3) for (d3 of _3) (d3.reactions ??= []).push(e6);
        e6.edges = y3;
      }
      if (a3) {
        var b3 = H;
        (b3.records ??= /* @__PURE__ */ new Map()).set(e6, t4 & 2 ? {
          deps: s4,
          dv: l2,
          v: r5,
          e: i3,
          wv: (function(e7, t5, n6, r6) {
            return e7.wv;
          })(e6, b3, r5, i3),
          ac: rl
        } : {
          deps: s4,
          dv: l2,
          ac: rl
        });
      } else e6.deps = s4, e6.dv = l2, t4 & 2 && (sl(e6, r5, i3), H?.records?.delete(e6));
    })(e5, t3, a2, n4, r4);
  }
}
function sl(e5, t3, n4) {
  var r4 = e5.f & ~ee;
  (n4 || r4 & 8388608 || !e5.equals(t3)) && (e5.v = t3, e5.wv = fc(true), r4 = n4 ? r4 | D2 : r4 & ~D2), e5.f = r4, er(e5);
}
function cl(e5, t3) {
  var n4 = e5.dv;
  if (!(n4 === null || n4.length === 0 || t3 & 67108864)) for (var r4, i2 = hr; i2 !== null; i2 = i2.next) i2 !== H && !i2.records?.has(e5) && (r4 ??= {
    deps: e5.deps,
    dv: n4.slice(),
    v: e5.v,
    wv: e5.wv,
    e: (t3 & D2) !== 0
  }, (i2.records ??= /* @__PURE__ */ new Map()).set(e5, r4));
}
function ll(e5, t3) {
  if (e5.deps = t3.deps, e5.dv = e5.f & 2 ? t3.dv.slice() : t3.dv, e5.f & 2) {
    var n4 = e5;
    n4.v = t3.v, n4.wv = t3.wv, n4.f = (t3.e ? n4.f | D2 : n4.f & ~D2) & ~ee, er(n4);
  }
  e5.ac = t3.ac ?? null, t3.ac = null;
}
function ul(e5) {
  for (var t3 = hr; t3 !== null; t3 = t3.next) if (t3.records?.has(e5)) return true;
  return false;
}
function dl(e5) {
  var t3 = e5.edges, n4 = e5.deps;
  if (!(t3 === n4 || ul(e5))) {
    for (var r4 of t3) n4 !== null && tt.call(n4, r4) || pl(e5, r4);
    e5.edges = n4;
  }
}
function fl(e5, t3) {
  var n4 = e5.reactions ??= [];
  tt.call(n4, t3) || n4.push(t3);
}
function pl(e5, t3) {
  let n4 = t3.reactions;
  if (n4 !== null) {
    var r4 = et.call(n4, e5);
    if (r4 !== -1) {
      var i2 = n4.length - 1;
      i2 === 0 ? n4 = t3.reactions = null : (n4[r4] = n4[i2], n4.pop());
    }
  }
  if (n4 === null && t3.f & 2 && (K === null || !tt.call(K, t3))) {
    var a2 = t3;
    a2.f & 512 && (a2.f ^= 512, ii?.delete(a2)), a2.v !== k2 && er(a2), (function(e6) {
      if (e6.effects !== null) for (let t4 of e6.effects) (t4.teardown || t4.f & 134217728) && (t4.teardown?.(), t4.fn !== null && (t4.teardown = ft), ml(t4), ao(t4));
    })(a2), ml(a2);
  }
}
function ml(e5) {
  var t3 = e5.edges;
  if (t3 !== null) for (var n4 = 0; n4 < t3.length; n4++) pl(e5, t3[n4]);
}
function hl(e5) {
  var t3 = e5.f;
  if (!(t3 & 16384)) {
    I(e5, 0);
    var n4 = G;
    G = e5;
    try {
      if (t3 & 16777232 ? oo(e5) : ao(e5), io(e5), e5.f & 16384) return;
      var r4 = il(e5);
      e5.teardown = typeof r4 == "function" ? r4 : null, t3 & 96 || (e5.wv = gs);
    } finally {
      G = n4;
    }
  }
}
async function gl() {
  await Promise.resolve(), ea();
}
function q(e5) {
  var t3 = e5.f, n4 = !!(t3 & 2), r4 = false;
  go?.add(e5);
  var i2 = null, a2 = false;
  if (W !== null && !ls && !(G !== null && G.f & 16384) && (fs === null || !fs.has(e5))) {
    r4 = n4 && !(e5.f & 512) && !!(W.f & 512);
    var o3 = W.deps;
    if (W.f & 2097152) e5.rv < ec && (ec !== 1 && _s.push(e5.rv), e5.rv = tc++, K === null ? (o3 === null || o3[e5.rv - ec] !== e5) && (K = [e5]) : K.push(e5)), a2 = true;
    else {
      i2 = W;
      var s3 = W.edges;
      s3 !== null && tt.call(s3, e5) || (W.edges = s3 === null ? [e5] : [...s3, e5]), fl(e5, W);
    }
  }
  if (is) {
    var c3 = eu(e5);
    if (c3 !== void 0) {
      if (c3.e) throw c3.v;
      return c3.v;
    }
  }
  var l2;
  if (n4) {
    var u3 = e5, d3 = !(t3 & 32768) && u3.edges === null;
    if (r4 && (u3.f |= 512), !(t3 & 512) && !d3) {
      var f3 = oc === 0;
      f3 && (oc = 1, cc = di());
      try {
        V === null ? ar(u3) : l2 = or(u3);
      } finally {
        f3 && dc(), r4 && (sr(u3), _l(u3));
      }
    } else V === null ? ar(u3) : l2 = or(u3);
    if (l2 !== void 0 && a2) {
      var p2 = e5.rv - ec, m3 = ms ??= Array(p2 + 1), h3 = m3[p2];
      h3 === void 0 ? m3[p2] = l2.wv : h3 !== l2.wv && (m3[p2] = -1);
    }
  } else V !== null && (l2 = V.get(e5));
  if (i2 !== null && (function(e6, t4, n5) {
    var r5 = gc(e6), i3 = r5.deps;
    r5.dv === null || i3 !== null && tt.call(i3, t4) || (r5.deps = i3 === null ? [t4] : [...i3, t4], r5.dv.push(n5));
  })(i2, e5, l2 === void 0 ? e5.wv : l2.wv), l2 !== void 0 && l2 !== e5) {
    if (l2.e) throw l2.v;
    return l2.v;
  }
  if (e5.f & 8388608) throw e5.v;
  return e5.v;
}
function _l(e5) {
  if (e5.f |= 512, e5.edges !== null) for (let t3 of e5.edges) fl(t3, e5), t3.f & 2 && !(t3.f & 512) && (sr(t3), _l(t3));
}
function eu(e5) {
  var t3 = e5.wv > as ? void 0 : B?.reverted_values.get(e5);
  if (!(e5.f & 2)) return t3;
  var n4 = (B ?? ti()).derived_cache ??= /* @__PURE__ */ new Map(), r4 = n4.get(e5);
  if (r4 !== void 0) return r4;
  var i2 = t3 ?? V?.get(e5), a2 = i2 === void 0 ? (e5.f & ee) !== 0 : i2.assigned, o3 = i2 === void 0 && !a2 ? e5.dv : null, s3 = e5.deps ?? [], c3 = a2 || o3 !== null, l2 = o3?.length ?? s3.length;
  i2 ??= {
    v: e5.v,
    wv: e5.wv,
    e: (e5.f & D2) !== 0,
    assigned: (e5.f & ee) !== 0
  };
  for (var u3 = 0; c3 && u3 < l2; u3++) {
    var d3 = tu(s3[u3]);
    c3 = o3 === null ? d3 <= i2.wv : d3 === o3[u3];
  }
  return c3 ? r4 = i2 : (ir(e5), r4 = ss, i2.wv < r4.wv && !i2.e && !r4.e && e5.equals.call(i2, r4.v) && (r4.wv = i2.wv)), n4.set(e5, r4), r4;
}
function tu(e5) {
  return (eu(e5) ?? V?.get(e5) ?? e5).wv;
}
function nu(e5) {
  var t3 = ls;
  try {
    return ls = true, e5();
  } finally {
    ls = t3;
  }
}
function ru(e5) {
  return ((is && e5.wv <= as ? B?.reverted_values.get(e5) : void 0) ?? V?.get(e5) ?? e5).v;
}
function iu(e5) {
  if (typeof e5 != "object" || !e5 || te in e5 || ne in e5) return e5;
  let t3 = lt(e5);
  if (t3 !== st && t3 !== ct) return e5;
  var n4 = /* @__PURE__ */ new Map(), r4 = _e(e5), i2 = /* @__PURE__ */ L(0), a2 = null, o3 = ic, s3 = (e6) => {
    if (ic === o3) return e6();
    var t4 = W, n5 = ic;
    us(null), ac(o3);
    var r5 = e6();
    return us(t4), ac(n5), r5;
  };
  r4 && n4.set("length", /* @__PURE__ */ L(e5.length, a2));
  var c3 = (e6, t4) => s3(() => {
    var e7 = t4?.writable ? t4.value : k2, n5 = /* @__PURE__ */ L(e7, a2);
    try {
      n5.v = iu(e7);
    } catch {
    }
    return n5;
  });
  return new Proxy(e5, {
    defineProperty(e6, t4, r5) {
      "value" in r5 && r5.configurable !== false && r5.enumerable !== false && r5.writable !== false || (function(e7) {
        throw Error("https://svelte.dev/e/state_descriptors_fixed");
      })(), ur(i2);
      var o4 = n4.get(t4);
      return o4 === void 0 ? s3(() => {
        var e7 = /* @__PURE__ */ L(r5.value, a2);
        return n4.set(t4, e7), e7;
      }) : dr(o4, r5.value, true), true;
    },
    deleteProperty(e6, t4) {
      ur(i2);
      var r5 = n4.get(t4);
      if (r5 === void 0) {
        var a3 = at(e6, t4);
        if (a3 === void 0) return true;
        r5 = c3(t4, a3), n4.set(t4, r5);
      } else if (ri(r5) === k2) return is && ni(r5, i2), true;
      return dr(r5, k2), mr(i2), true;
    },
    get(r5, i3, o4) {
      if (i3 === te) return e5;
      var c4 = n4.get(i3);
      if (c4 === void 0) {
        var l2 = i3 in r5, u3 = l2 ? at(r5, i3) : void 0;
        (!l2 || u3?.writable || !u3 && W !== null) && (c4 = s3(() => /* @__PURE__ */ L(u3 ? iu(r5[i3]) : k2, a2)), n4.set(i3, c4));
      }
      if (c4 !== void 0) {
        var d3 = q(c4);
        return d3 === k2 ? Reflect.get(t3, i3, o4) : d3;
      }
      return Reflect.get(r5, i3, o4);
    },
    getOwnPropertyDescriptor(e6, t4) {
      this.has?.(e6, t4);
      var r5 = Reflect.getOwnPropertyDescriptor(e6, t4), i3 = n4.get(t4);
      if (i3 === void 0 && r5 === void 0 && W !== null && (i3 = c3(t4, r5), n4.set(t4, i3)), i3 !== void 0) {
        var a3 = q(i3);
        if (a3 === k2) return;
        if (r5 && "value" in r5) r5.value = a3;
        else return {
          enumerable: true,
          configurable: true,
          value: a3,
          writable: true
        };
      }
      return r5;
    },
    has(e6, r5) {
      if (r5 === te) return true;
      var i3 = n4.get(r5), o4 = i3 === void 0 && Reflect.has(e6, r5);
      return i3 !== void 0 || (G !== null || W !== null) && (!o4 || at(e6, r5)?.writable) ? (i3 === void 0 && (i3 = s3(() => /* @__PURE__ */ L(o4 ? iu(e6[r5]) : k2, a2)), n4.set(r5, i3)), q(i3) !== k2 || r5 in t3) : o4;
    },
    set(e6, a3, o4, l2) {
      ur(i2);
      var u3 = n4.get(a3), d3 = at(e6, a3), f3 = u3 === void 0 ? d3 !== void 0 : ri(u3) !== k2;
      if (!f3 && d3 === void 0 && a3 in e6 && (!(at(t3, a3) ?? at(st, a3))?.writable || !ut(e6))) return true;
      if (r4 && a3 === "length") for (var p2 = o4; p2 < ri(u3); p2 += 1) {
        var m3 = n4.get(p2 + "");
        m3 === void 0 && p2 in e6 && (m3 = c3(p2 + "", at(e6, p2)), n4.set(p2 + "", m3)), m3 !== void 0 && dr(m3, k2);
      }
      if (u3 === void 0) (!f3 || d3?.writable) && (u3 = c3(a3, d3), dr(u3, iu(o4)), n4.set(a3, u3));
      else {
        var h3 = s3(() => iu(o4));
        dr(u3, h3);
      }
      if (d3?.set && d3.set.call(l2, o4), !f3) {
        if (r4 && typeof a3 == "string") {
          var g3 = n4.get("length"), _3 = Number(a3);
          Number.isInteger(_3) && _3 >= ri(g3) && dr(g3, _3 + 1);
        }
        mr(i2);
      }
      return true;
    },
    ownKeys(e6) {
      q(i2);
      var t4 = Reflect.ownKeys(e6).filter((e7) => {
        var t5 = n4.get(e7);
        return t5 === void 0 || ru(t5) !== k2;
      });
      for (var [r5, a3] of n4) ru(a3) !== k2 && !dt.call(e6, r5) && t4.push(r5);
      return t4;
    },
    setPrototypeOf() {
      (function(e6) {
        throw Error("https://svelte.dev/e/state_prototype_fixed");
      })();
    }
  });
}
function au(e5) {
  try {
    if (typeof e5 == "object" && e5 && te in e5) return e5[te];
  } catch {
  }
  return e5;
}
function lu() {
  return document.createTextNode("");
}
function uu() {
  return document.createTextNode("");
}
// @__NO_SIDE_EFFECTS__
function du(e5) {
  return su.call(e5);
}
// @__NO_SIDE_EFFECTS__
function fu(e5) {
  return cu.call(e5);
}
function J(e5, t3) {
  if (!A) return /* @__PURE__ */ du(e5);
  var n4 = /* @__PURE__ */ du(j);
  if (n4 === null) n4 = od(j, lu());
  else if (t3 && nd(n4) !== 3) {
    var r4 = lu();
    return sd(n4, r4), M(r4), r4;
  }
  return t3 && td(n4), M(n4), n4;
}
function pu(e5, t3 = false) {
  if (!A) {
    var n4 = /* @__PURE__ */ du(e5);
    return n4 instanceof Comment && ld(n4) === "" ? /* @__PURE__ */ fu(n4) : n4;
  }
  if (t3) {
    if (nd(j) !== 3) {
      var r4 = lu();
      return j && sd(j, r4), M(r4), r4;
    }
    td(j);
  }
  return j;
}
function Y(e5, t3 = false) {
  if (!A) return /* @__PURE__ */ du(e5);
  var n4 = J(e5, t3);
  return N(e5), n4;
}
function X(e5, t3 = 1, n4 = false) {
  let r4 = A ? j : e5;
  for (var i2; t3--; ) i2 = r4, r4 = /* @__PURE__ */ fu(r4);
  if (!A) return r4;
  if (n4) {
    if (nd(r4) !== 3) {
      var a2 = lu();
      return r4 === null ? i2 && (function(e6, t4) {
        e6.after(t4);
      })(i2, a2) : sd(r4, a2), M(a2), a2;
    }
    td(r4);
  }
  return M(r4), r4;
}
function mu(e5) {
  e5.textContent = "";
}
function hu() {
  return oa !== null && (G.f & y2) !== 0;
}
function gu(e5, t3, n4) {
  return t3 == null || t3 === "http://www.w3.org/1999/xhtml" ? n4 ? document.createElement(e5, { is: n4 }) : document.createElement(e5) : n4 ? document.createElementNS(t3, e5, { is: n4 }) : document.createElementNS(t3, e5);
}
function _u() {
  return document.createDocumentFragment();
}
function ed(e5, t3, n4 = "") {
  if (t3.startsWith("xlink:")) e5.setAttributeNS("http://www.w3.org/1999/xlink", t3, n4);
  else return e5.setAttribute(t3, n4);
}
function td(e5) {
  if (e5.nodeValue.length < 65536) return;
  let t3 = e5.nextSibling;
  for (; t3 !== null && nd(t3) === 3; ) t3.remove(), e5.nodeValue += t3.nodeValue, t3 = e5.nextSibling;
}
function nd(e5) {
  if (e5 != null) return e5.nodeType;
}
function rd(e5) {
  return e5.nodeName;
}
function id2(e5) {
  return e5.lastChild;
}
function ad(e5) {
  return e5.parentNode;
}
function od(e5, t3) {
  return e5.appendChild(t3);
}
function sd(e5, t3) {
  e5.before(t3);
}
function cd(e5) {
  e5.remove();
}
function ld(e5) {
  return e5.nodeValue;
}
function ud(e5, t3) {
  return e5.getAttribute(t3);
}
function dd(e5, t3) {
  e5.removeAttribute(t3);
}
function fd(e5, t3) {
  return e5.hasAttribute(t3);
}
function pd(e5, t3, n4, r4) {
  e5.addEventListener(t3, n4, r4);
}
function md(e5, t3, n4) {
  e5.classList.toggle(t3, n4);
}
function gd(e5) {
  return hd.includes(e5);
}
function rf(e5, t3, n4, r4 = {}) {
  var i2 = hn != null;
  function a2(...e6) {
    if (i2) return ns(() => n4?.apply(this, e6));
    var a3 = e6[0];
    if (r4.capture || lf.call(t3, a3), r4.capture || a3[ef] !== t3) return ns(() => n4?.call(this, a3));
  }
  return pd(t3, e5, a2, r4), a2;
}
function af(e5, t3, n4, r4, i2) {
  var a2 = {
    capture: r4,
    passive: i2
  }, o3 = rf(e5, t3, n4, a2);
  hn == null && (t3 === document.body || t3 === window || t3 === document || t3 instanceof HTMLMediaElement) && ha(() => {
    {
      let n5 = t3, r5 = e5, i3 = o3, s3 = a2;
      n5.removeEventListener(r5, i3, s3);
    }
  });
}
function Z(e5, t3, n4) {
  (t3[_d] ??= {})[e5] = n4;
}
function lf(e5) {
  var t3 = this, n4 = e5.cancelBubble;
  if (!(n4 && e5[ef] === t3)) {
    n4 || delete e5[ef];
    var r4 = t3.ownerDocument, i2 = e5.type, a2 = e5.composedPath?.() || [], o3 = a2[0] || e5.target;
    sf = e5, cf || (cf = true, setTimeout(() => {
      cf = false, sf = null;
    }));
    var s3 = 0, c3 = sf === e5 && e5[_d];
    if (c3) {
      var l2 = a2.indexOf(c3);
      if (l2 !== -1 && (t3 === document || t3 === window)) {
        e5[_d] = t3;
        return;
      }
      var u3 = a2.indexOf(t3);
      if (u3 === -1) return;
      l2 <= u3 && (s3 = l2);
    }
    if ((o3 = a2[s3] || e5.target) !== t3) {
      it(e5, "currentTarget", {
        configurable: true,
        get() {
          return o3 || r4;
        }
      });
      var d3 = W, f3 = G;
      us(null), ds(null);
      try {
        for (var p2, m3 = []; o3 !== null && o3 !== t3; ) {
          try {
            var h3 = o3[_d]?.[i2];
            h3 == null || o3.disabled && e5.target !== o3 || h3.call(o3, e5);
          } catch (e6) {
            p2 ? m3.push(e6) : p2 = e6;
          }
          if (e5.cancelBubble) {
            n4 || (e5[ef] = t3);
            break;
          }
          s3++, o3 = s3 < a2.length ? a2[s3] : null;
        }
        if (p2) {
          for (let e6 of m3) queueMicrotask(() => {
            throw e6;
          });
          throw p2;
        }
      } finally {
        o3 = null, e5[_d] = t3, delete e5.currentTarget, us(d3), ds(f3);
      }
    }
  }
}
function df(e5, t3) {
  var n4 = G;
  n4.nodes === null && (n4.nodes = {
    start: e5,
    end: t3,
    a: null,
    t: null
  });
}
// @__NO_SIDE_EFFECTS__
function n2(e5, t3) {
  var n4 = !!(t3 & 1), r4, i2 = !e5.startsWith("<!>");
  return () => {
    if (A) return df(j, null), j;
    r4 === void 0 && (r4 = (function(e6) {
      var t5, n5 = gu("template");
      return n5.innerHTML = (t5 = e6.replaceAll("<!>", "<!---->"), uf?.createHTML(t5) ?? t5), n5.content;
    })(i2 ? e5 : "<!>" + e5), n4 || (r4 = /* @__PURE__ */ du(r4)));
    var t4 = (function(e6, t5) {
      return document.importNode(e6, t5);
    })(r4, true);
    return n4 ? df(/* @__PURE__ */ du(t4), id2(t4)) : df(t4, t4), t4;
  };
}
function pf(e5 = "") {
  if (!A) {
    var t3 = (function(e6) {
      return document.createTextNode(e6);
    })(e5 + "");
    return df(t3, t3), t3;
  }
  var n4 = j;
  return nd(n4) === 3 ? td(n4) : (sd(n4, n4 = lu()), M(n4)), df(n4, n4), n4;
}
function Q(e5, t3) {
  if (A) {
    var n4 = G;
    n4.f & 32768 && n4.nodes.end !== null || (n4.nodes.end = j), me();
  } else e5 !== null && sd(e5, t3);
}
function $(e5, t3) {
  var n4 = t3 == null ? "" : typeof t3 == "object" ? `${t3}` : t3;
  n4 !== (e5[se] ??= ld(e5)) && (e5[se] = n4, e5.nodeValue = `${n4}`);
}
function gf(e5, t3) {
  return _f(e5, t3);
}
function _f(e5, t3) {
  var n4 = fe;
  pe(false);
  try {
    return ep(e5, t3);
  } finally {
    pe(n4);
  }
}
function ep(e5, { target: t3, anchor: n4, props: r4 = {}, events: i2, context: a2, intro: o3 = true, transformError: s3, renderer: c3 }) {
  var l2 = void 0, u3 = (function(e6) {
    _i.ensure();
    let t4 = ma(64 | C2, e6);
    return (e7 = {}) => new Promise((n5) => {
      e7.outro ? uo(t4, () => {
        co(t4), n5(void 0);
      }) : (co(t4), n5(void 0));
    });
  })(() => {
    var o4 = n4 ?? od(t3, uu());
    new hf(o4, { pending: () => {
    } }, (t4) => {
      tn({});
      var n5 = F;
      if (a2 && (n5.c = a2), i2 && (r4.$$events = i2), A && df(t4, null), l2 = e5(t4, r4) || rn(), A && (G.nodes.end = j, j === null || nd(j) !== 8 || ld(j) !== "]")) throw ue(), O2;
      nn();
    }, s3);
    var u4 = c3 ? null : (function(e6) {
      var t4 = /* @__PURE__ */ new Set(), n5 = (n6) => {
        for (var r5 = 0; r5 < n6.length; r5++) {
          var i3 = n6[r5];
          if (!t4.has(i3)) {
            t4.add(i3);
            var a3 = gd(i3);
            for (let t5 of [e6, document]) {
              var o5 = of.get(t5);
              o5 === void 0 && (o5 = /* @__PURE__ */ new Map(), of.set(t5, o5));
              var s4 = o5.get(i3);
              s4 === void 0 ? (t5.addEventListener(i3, lf, { passive: a3 }), o5.set(i3, 1)) : o5.set(i3, s4 + 1);
            }
          }
        }
      };
      return n5(nt(tf)), nf.add(n5), () => {
        for (var r5 of t4) for (let t5 of [e6, document]) {
          var i3 = of.get(t5), a3 = i3.get(r5);
          --a3 == 0 ? (t5.removeEventListener(r5, lf), i3.delete(r5), i3.size === 0 && of.delete(t5)) : i3.set(r5, a3);
        }
        nf.delete(n5);
      };
    })(t3);
    return () => {
      if (u4?.(), o4 !== n4) {
        var e6 = ad(o4);
        e6 && (function(e7, t4) {
          return e7.removeChild(t4);
        })(e6, o4);
      }
    };
  });
  return tp.set(l2, u3), l2;
}
function rp(e5, t3, n4 = false) {
  var r4;
  A && (r4 = j, me());
  var i2 = new np(e5);
  function a2(e6, t4) {
    if (A) {
      var n5 = P(r4);
      if (e6 !== parseInt(n5.substring(1))) {
        var a3 = ge();
        M(a3), i2.anchor = a3, de(false), i2.ensure(e6, t4), de(true);
        return;
      }
    }
    i2.ensure(e6, t4);
  }
  no(() => {
    var e6 = false;
    t3((t4, n5 = 0) => {
      e6 = true, a2(n5, t4);
    }), e6 || a2(-1, null);
  }, n4 ? x2 : 0);
}
function ip(e5) {
  return typeof e5 == "object" ? (function(e6) {
    var t3 = [], n4 = /* @__PURE__ */ new Map();
    function r4(e7) {
      var r5 = t3.length;
      if (t3.push(e7), !ap.test(e7)) {
        var i3 = n4.get(e7);
        i3 ? i3.push(r5) : n4.set(e7, [r5]);
      }
    }
    function i2() {
      for (t3.pop(); t3[t3.length - 1] === ""; ) t3.pop();
    }
    function a2(e7) {
      if (e7) {
        if (typeof e7 == "string" || typeof e7 == "number") {
          t3.length && r4(" ");
          for (var o3 of ("" + e7).match(/[^ \t\n\r\f\v\u00a0\ufeff]+|[ \t\n\r\f\v\u00a0\ufeff]/g) || []) r4(o3);
        } else if (_e(e7)) for (var s3 = 0; s3 < e7.length; s3++) a2(e7[s3]);
        else if (typeof e7 == "object") for (var c3 in e7) {
          var l2 = e7[c3];
          if (l2 && c3) a2(c3);
          else if (l2 === false) for (var u3 of c3.split(ap)) {
            var d3 = n4.get(u3);
            if (d3) {
              n4.delete(u3);
              for (var f3 of d3) f3 < t3.length - 2 ? t3[f3] = t3[f3 + 1] = "" : (i2(), i2());
            }
          }
        }
      }
    }
    return a2(e6), t3.join("");
  })(e5) : e5 ?? "";
}
function op(e5, t3) {
  for (var n4 = 0; (n4 = e5.indexOf(t3, n4)) >= 0; ) {
    var r4 = n4 + t3.length;
    if ((n4 === 0 || ap.test(e5[n4 - 1])) && (r4 === e5.length || ap.test(e5[r4]))) {
      if (r4 === e5.length) return e5.substring(0, n4 - 1);
      e5 = e5.substring(0, n4) + e5.substring(r4 + 1);
    } else n4 = r4;
  }
  return e5;
}
function sp(e5) {
  var t3 = /* @__PURE__ */ new Set();
  for (let n4 of e5.pending.values()) for (let r4 of n4) t3.add(e5.items.get(r4).e);
  return t3;
}
function cp(e5, t3, n4 = true) {
  for (var r4 = e5.pending.size > 0 ? sp(e5) : void 0, i2 = 0; i2 < t3.length; i2++) {
    var a2 = t3[i2];
    r4?.has(a2) ? (a2.f |= w2, ho(a2, _u()), po(a2), a2 !== e5.effect.last && (_p(e5, a2.prev, a2.next), _p(e5, e5.effect.last, a2), _p(e5, a2, null))) : co(t3[i2], n4);
  }
}
function lp(e5, t3) {
  if (e5.outrogroups !== null) {
    for (let n4 of e5.outrogroups) if (n4.pending.has(t3) || n4.done.has(t3)) return true;
  }
  return false;
}
function fp() {
  var e5 = up.get(hn ?? dp);
  if (e5) return e5;
  var t3 = uu();
  return up.set(hn ?? dp, t3), t3;
}
function pp(e5, t3, n4, r4, i2, a2 = null) {
  var o3 = e5, s3 = /* @__PURE__ */ new Map();
  if (t3 & 4) {
    var c3 = e5;
    o3 = A ? M(/* @__PURE__ */ du(c3)) : od(c3, uu());
  }
  A && me();
  var l2 = null, u3 = /* @__PURE__ */ nr(() => {
    var e6 = n4();
    return _e(e6) ? e6 : e6 == null ? [] : nt(e6);
  }), d3 = /* @__PURE__ */ new Map(), f3 = 0;
  function p2(e6) {
    if (!(g3.effect.f & 16384)) {
      if (g3.pending.delete(e6), f3 === 1) return;
      var n5 = q(u3);
      g3.fallback = l2, (function(e7, t4, n6, r5, i3) {
        var a3 = !!(r5 & 8), o4 = t4.length, s4 = e7.items, c4 = mp(e7.effect.first), l3, u4 = null, d4, f4 = [], p3 = [], m4, h4, g4, _3;
        if (a3) for (_3 = 0; _3 < o4; _3 += 1) m4 = t4[_3], h4 = i3(m4, _3), (g4 = s4.get(h4).e).f & 268435456 || (g4.nodes?.a?.measure(), (d4 ??= /* @__PURE__ */ new Set()).add(g4));
        for (_3 = 0; _3 < o4; _3 += 1) {
          if (m4 = t4[_3], h4 = i3(m4, _3), g4 = s4.get(h4).e, e7.outrogroups !== null) for (let t5 of e7.outrogroups) t5.pending.delete(g4), t5.done.delete(g4);
          if (g4.f & 8192 && (po(g4), a3 && (g4.nodes?.a?.unfix(), (d4 ??= /* @__PURE__ */ new Set()).delete(g4))), g4.f & 268435456) {
            if (g4.f ^= w2, a3 && g4.nodes?.a?.unfix(), g4 === c4) gp(g4, null, n6), po(g4);
            else {
              var v3 = u4 ? u4.next : c4;
              g4 === e7.effect.last && (e7.effect.last = g4.prev), g4.prev && (g4.prev.next = g4.next), g4.next && (g4.next.prev = g4.prev), _p(e7, u4, g4), _p(e7, g4, v3), gp(g4, v3, n6), po(g4), u4 = g4, f4 = [], p3 = [], c4 = mp(u4.next);
              continue;
            }
          }
          if (g4 !== c4) {
            if (l3 !== void 0 && l3.has(g4)) {
              if (f4.length < p3.length) {
                var y3 = p3[0], b3;
                u4 = y3.prev;
                var x3 = f4[0], S3 = f4[f4.length - 1];
                for (b3 = 0; b3 < f4.length; b3 += 1) gp(f4[b3], y3, n6);
                for (b3 = 0; b3 < p3.length; b3 += 1) l3.delete(p3[b3]);
                _p(e7, x3.prev, S3.next), _p(e7, u4, x3), _p(e7, S3, y3), c4 = y3, u4 = S3, --_3, f4 = [], p3 = [];
              } else l3.delete(g4), gp(g4, c4, n6), _p(e7, g4.prev, g4.next), _p(e7, g4, u4 === null ? e7.effect.first : u4.next), _p(e7, u4, g4), u4 = g4;
              continue;
            }
            for (f4 = [], p3 = []; c4 !== null && c4 !== g4; ) (l3 ??= /* @__PURE__ */ new Set()).add(c4), p3.push(c4), c4 = mp(c4.next);
            if (c4 === null) continue;
          }
          g4.f & 268435456 || f4.push(g4), u4 = g4, c4 = mp(g4.next);
        }
        if (e7.outrogroups !== null) {
          for (let t5 of e7.outrogroups) t5.pending.size === 0 && (cp(e7, nt(t5.done)), e7.outrogroups?.delete(t5));
          e7.outrogroups.size === 0 && (e7.outrogroups = null);
        }
        if (c4 !== null || l3 !== void 0) {
          var C3 = [];
          if (l3 !== void 0) for (g4 of l3) g4.f & 8192 || C3.push(g4);
          for (; c4 !== null; ) !(c4.f & 268443648) && c4 !== e7.fallback && C3.push(c4), c4 = mp(c4.next);
          var T3 = C3.length;
          if (T3 > 0) {
            var E3 = r5 & 4 && o4 === 0 ? n6 : null;
            if (a3) {
              for (_3 = 0; _3 < T3; _3 += 1) {
                var D3 = C3[_3].nodes?.a;
                D3?.measure(), D3?.capture_size();
              }
              for (_3 = 0; _3 < T3; _3 += 1) C3[_3].nodes?.a?.set_position();
              for (_3 = 0; _3 < T3; _3 += 1) C3[_3].nodes?.a?.set_transform();
            }
            // node_modules/svelte/src/internal/client/dom/blocks/each.js
            (function(e8, t5, n7) {
              for (var r6 = [], i4 = t5.length, a4, o5 = 0; o5 < i4; o5++) {
                let n8 = t5[o5];
                uo(n8, () => {
                  if (a4) {
                    if (a4.pending.delete(n8), a4.done.add(n8), a4.pending.size === 0) {
                      var t6 = e8.outrogroups;
                      cp(e8, nt(a4.done)), t6.delete(a4), t6.size === 0 && (e8.outrogroups = null);
                    }
                  } else r6.push(n8);
                }, false);
              }
              if (r6.length === i4) {
                var s5 = n7 !== null && e8.pending.size === 0;
                if (s5) {
                  var c5 = n7, l4 = ad(c5);
                  mu(l4), od(l4, c5), e8.items.clear();
                }
                cp(e8, t5, !s5);
              } else {
                a4 = {
                  pending: new Set(t5),
                  done: new Set(r6)
                };
                for (let e9 of r6) a4.pending.delete(e9);
                (e8.outrogroups ??= /* @__PURE__ */ new Set()).add(a4);
              }
            })(e7, C3, E3);
          }
        }
        a3 && cn(() => {
          if (d4 !== void 0) for (g4 of d4) g4.nodes?.a?.apply();
        });
      })(g3, n5, o3, t3, r4), l2 !== null && (n5.length === 0 ? l2.f & 268435456 ? (l2.f ^= w2, gp(l2, null, o3)) : po(l2) : uo(l2, () => {
        l2 = null;
      })), h3();
    }
  }
  function m3(e6) {
    g3.pending.delete(e6), g3.effect.f & 16384 || h3();
  }
  function h3() {
    for (var e6, t4 = g3.effect.last; t4 !== null; ) {
      var n5 = t4.prev;
      if (t4.f & 32 && t4 !== l2) {
        if (!(t4.f & 268435456)) break;
        !(e6 ??= sp(g3)).has(t4) && !lp(g3, t4) && co(t4);
      }
      t4 = n5;
    }
  }
  var g3 = {
    effect: no(() => {
      var e6 = ++f3 === 1, c4 = q(u3), h4 = c4.length;
      let g4 = false;
      A && P(o3) === "[!" != (h4 === 0) && (o3 = ge(), M(o3), de(false), g4 = true);
      for (var _3 = /* @__PURE__ */ new Set(), v3 = z, y3 = hu() || false, b3 = 0; b3 < h4; b3 += 1) {
        A && nd(j) === 8 && ld(j) === "]" && (o3 = j, g4 = true, de(false));
        var x3 = c4[b3], S3 = r4(x3, b3), C3 = e6 ? null : s3.get(S3);
        C3 ? (C3.v && fr(C3.v, x3), C3.i && fr(C3.i, b3), y3 && v3.unskip_effect(C3.e)) : (C3 = hp(s3, e6 ? o3 : fp(), x3, S3, b3, i2, t3, n4), e6 || (C3.e.f |= w2), y3 && v3.unskip_new_effect(C3.e), s3.set(S3, C3)), _3.add(S3);
      }
      if (h4 === 0 && a2 && !l2 && (e6 ? l2 = ro(() => a2(o3)) : (l2 = ro(() => a2(fp())), l2.f |= w2, y3 && v3.unskip_new_effect(l2))), y3 && l2 !== null && (h4 === 0 ? v3.unskip_effect(l2) : v3.skip_effect(l2)), h4 > _3.size && (function(e7) {
        throw Error("https://svelte.dev/e/each_key_duplicate");
      })({
        a: "",
        b: "",
        value: ""
      }), A && h4 > 0 && M(ge()), !e6 || y3) {
        if (d3.set(v3, _3), y3) {
          if (s3.size !== _3.size) for (let [e7, t4] of s3) _3.has(e7) || v3.skip_effect(t4.e);
          v3.oncommit(p2), v3.ondiscard(m3);
        } else if (p2(v3), v3 !== null && v3.has_skipped_branches) {
          for (let e7 of _3) {
            var T3 = s3.get(e7);
            T3 !== void 0 && v3.unskip_effect(T3.e);
          }
          h4 === 0 && l2 !== null && v3.unskip_effect(l2);
        }
      }
      g4 && de(true), q(u3);
    }),
    flags: t3,
    items: s3,
    pending: d3,
    outrogroups: null,
    fallback: l2
  };
  A && (o3 = j);
}
function mp(e5) {
  for (; e5 !== null && !(e5.f & 32); ) e5 = e5.next;
  return e5;
}
function hp(e5, t3, n4, r4, i2, a2, o3, s3) {
  var c3 = o3 & 1 ? o3 & 16 ? cr(n4) : /* @__PURE__ */ lr(n4, false, false) : null, l2 = o3 & 2 ? cr(i2) : null;
  return {
    v: c3,
    i: l2,
    e: ro(() => (a2(t3, c3 ?? n4, l2 ?? i2, s3), () => {
      e5.delete(r4);
    }))
  };
}
function gp(e5, t3, n4) {
  if (e5.nodes) for (var r4 = e5.nodes.start, i2 = e5.nodes.end, a2 = t3 && !(t3.f & 268435456) ? t3.nodes.start : n4; r4 !== null; ) {
    var o3 = /* @__PURE__ */ fu(r4);
    if (sd(a2, r4), r4 === i2) return;
    r4 = o3;
  }
}
function _p(e5, t3, n4) {
  t3 === null ? e5.effect.first = n4 : t3.next = n4, n4 === null ? e5.effect.last = t3 : n4.prev = t3;
}
function em(e5, t3, n4, r4, i2, a2) {
  var o3 = e5[ae];
  if (A || o3 !== n4 || o3 === void 0) {
    var s3 = (function(e6, t4, n5) {
      var r5 = e6 == null ? "" : "" + e6;
      if (t4 && (r5 = r5 ? r5 + " " + t4 : t4), n5) for (var i3 of Object.keys(n5)) n5[i3] ? r5 = r5 ? r5 + " " + i3 : i3 : r5.length && (r5 = op(r5, i3));
      return r5 === "" ? null : r5;
    })(n4, r4, a2);
    A && s3 === ud(e5, "class") || (s3 == null ? dd(e5, "class") : t3 ? e5.className = s3 : ed(e5, "class", s3)), e5[ae] = n4;
  } else if (a2 && i2 !== a2) for (var c3 in a2) {
    var l2 = !!a2[c3];
    (i2 == null || l2 !== !!i2[c3]) && md(e5, c3, l2);
  }
  return a2;
}
function im(e5) {
  if (A) {
    var t3 = false, n4 = () => {
      if (!t3) {
        if (t3 = true, fd(e5, "value")) {
          var n5 = e5.value;
          am(e5, "value", null), e5.value = n5;
        }
        if (fd(e5, "checked")) {
          var r4 = e5.checked;
          am(e5, "checked", null), e5.checked = r4;
        }
      }
    };
    e5[ce] = n4, cn(n4), ts();
  }
}
function am(e5, t3, n4, r4) {
  var i2 = e5[ie] ??= {
    [tm]: rd(e5).includes("-"),
    [nm]: hn == null && e5.namespaceURI === "http://www.w3.org/1999/xhtml"
  };
  if (!(A && (i2[t3] = ud(e5, t3), t3 === "src" || t3 === "srcset" || t3 === "href" && rd(e5) === rm))) {
    var a2 = i2[t3];
    a2 !== (i2[t3] = n4) && (n4 == null ? dd(e5, t3) : typeof n4 != "string" && (function(e6) {
      var t4 = ud(e6, "is"), n5 = t4 || rd(e6), r5 = om.get(n5);
      if (r5) return r5;
      r5 = /* @__PURE__ */ new Set(), customElements && (t4 || n5.includes("-")) && !customElements.get(t4 || n5.toLowerCase()) || om.set(n5, r5);
      for (var i3, a3 = e6, o3 = Element.prototype; o3 !== a3; ) {
        for (var s3 in i3 = ot(a3)) i3[s3].set && s3 !== "innerHTML" && s3 !== "textContent" && s3 !== "innerText" && r5.add(s3);
        a3 = lt(a3);
      }
      return r5;
    })(e5).has(t3) ? e5[t3] = n4 : (!A || typeof n4 != "number" && typeof n4 != "boolean" || a2 !== String(n4)) && ed(e5, t3, n4));
  }
}
function sm(e5, t3, n4 = t3) {
  var r4 = /* @__PURE__ */ new WeakSet();
  rs(e5, "input", async (i2) => {
    var a2 = i2 ? e5.defaultValue : e5.value;
    if (a2 = fm(e5) ? pm(a2) : a2, n4(a2), z !== null && r4.add(z), await gl(), a2 !== (a2 = t3())) {
      var o3 = e5.selectionStart, s3 = e5.selectionEnd, c3 = e5.value.length;
      if (e5.value = a2 ?? "", s3 !== null) {
        var l2 = e5.value.length;
        o3 === s3 && s3 === c3 && l2 > c3 ? (e5.selectionStart = l2, e5.selectionEnd = l2) : (e5.selectionStart = o3, e5.selectionEnd = Math.min(s3, l2));
      }
    }
  }), (A && e5.defaultValue !== e5.value || nu(t3) == null && e5.value) && (n4(fm(e5) ? pm(e5.value) : e5.value), z !== null && r4.add(z)), to(() => {
    var n5 = t3();
    e5 === document.activeElement && r4.has(H) || fm(e5) && n5 === pm(e5.value) || (e5.type !== "date" || n5 || e5.value) && n5 !== e5.value && (e5.value = n5 ?? "");
  });
}
function lm(e5, t3, n4, r4, i2 = r4) {
  var a2 = n4.type === "checkbox", o3 = e5;
  let s3 = false;
  if (t3 !== null) for (var c3 of t3) o3 = o3[c3] ??= [];
  o3.push(n4), rs(n4, "change", () => {
    var e6 = n4.__value;
    a2 && (e6 = dm(o3, e6, n4.checked)), i2(e6);
  }, () => i2(a2 ? [] : null)), to(() => {
    var e6 = r4();
    A && n4.defaultChecked !== n4.checked ? s3 = true : a2 ? (e6 ||= [], n4.checked = (function(e7, t4) {
      return typeof t4 == "object" && t4 ? e7.some((e8) => e8 === t4 || au(e8) === t4) : e7.includes(t4);
    })(e6, n4.__value)) : n4.checked = (function(e7, t4) {
      return Object.is(au(e7), au(t4));
    })(n4.__value, e6);
  }), ha(() => {
    var e6 = o3.indexOf(n4);
    e6 !== -1 && o3.splice(e6, 1);
  }), cm.has(o3) || (cm.add(o3), cn(() => {
    o3.sort((e6, t4) => e6.compareDocumentPosition(t4) === 4 ? -1 : 1), cm.delete(o3);
  })), cn(() => {
    if (s3) {
      var e6 = a2 ? dm(o3, e6, n4.checked) : o3.find((e7) => e7.checked)?.__value;
      i2(e6);
    }
  });
}
function um(e5, t3, n4 = t3) {
  rs(e5, "change", (t4) => {
    n4(t4 ? e5.defaultChecked : e5.checked);
  }), (A && e5.defaultChecked !== e5.checked || nu(t3) == null) && n4(e5.checked), to(() => {
    e5.checked = !!t3();
  });
}
function dm(e5, t3, n4) {
  for (var r4 = /* @__PURE__ */ new Set(), i2 = 0; i2 < e5.length; i2 += 1) e5[i2].checked && r4.add(e5[i2].__value);
  return n4 || r4.delete(t3), Array.from(r4);
}
function fm(e5) {
  var t3 = e5.type;
  return t3 === "number" || t3 === "range";
}
function pm(e5) {
  return e5 === "" ? null : +e5;
}
function mm(e5, t3) {
  return e5 === t3 || e5?.[te] === t3;
}
function hm(e5 = rn(), t3, n4, r4) {
  var i2 = F.r, a2 = G;
  return eo(() => {
    var o3, s3;
    return to(() => {
      o3 = s3, s3 = r4?.() || [], nu(() => {
        mm(n4(...s3), e5) || (t3(e5, ...s3), o3 && mm(n4(...o3), e5) && t3(null, ...o3));
      });
    }), () => {
      let r5 = a2;
      for (; r5 !== i2 && r5.parent !== null && r5.parent.f & 33554432; ) r5 = r5.parent;
      let o4 = () => {
        s3 && mm(n4(...s3), e5) && t3(null, ...s3);
      }, c3 = r5.teardown;
      r5.teardown = () => {
        o4(), c3?.();
      };
    };
  }), e5;
}
function _m(e5, t3, n4, r4) {
  var i2 = !!(n4 & 8), a2 = !!(n4 & 16), o3 = r4, s3 = true, c3 = void 0, l2 = () => a2 ? (c3 ??= /* @__PURE__ */ tr(r4), q(c3)) : (s3 && (s3 = false, o3 = a2 ? nu(r4) : r4), o3);
  let u3;
  if (i2) {
    var d3 = te in e5 || re in e5;
    u3 = at(e5, t3)?.set ?? (d3 && t3 in e5 ? (n5) => e5[t3] = n5 : void 0);
  }
  var f3, p2 = false;
  i2 ? [f3, p2] = (function(e6) {
    var t4 = gm;
    try {
      return gm = false, [e6(), gm];
    } finally {
      gm = t4;
    }
  })(() => e5[t3]) : f3 = e5[t3], f3 === void 0 && r4 !== void 0 && (f3 = l2(), u3 && ((function(e6) {
    throw Error("https://svelte.dev/e/props_invalid_value");
  })({ key: t3 }), u3(f3)));
  var m3 = () => {
    var n5 = e5[t3];
    return n5 === void 0 ? l2() : (s3 = true, n5);
  };
  if (!(n4 & 4)) return m3;
  if (u3) {
    var h3 = e5.$$legacy;
    return (function(e6, t4) {
      return arguments.length > 0 ? ((!t4 || h3 || p2) && u3(t4 ? m3() : e6), e6) : m3();
    });
  }
  var g3 = (n4 & 1 ? tr : nr)(m3);
  i2 && q(g3);
  var _3 = G;
  return (function(e6, t4) {
    if (arguments.length > 0) {
      let n5 = t4 ? q(g3) : i2 ? iu(e6) : e6;
      return R(g3, n5), o3 !== void 0 && (o3 = n5), e6;
    }
    return _3.f & 16384 ? g3.v : q(g3);
  });
}
function nh(e5, t3, n4, r4) {
  let i2 = n4[e5]?.type;
  if (t3 = i2 === "Boolean" && typeof t3 != "boolean" ? t3 != null : t3, !r4 || !n4[e5]) return t3;
  if (r4 === "toAttribute") switch (i2) {
    case "Object":
    case "Array":
      return t3 == null ? null : JSON.stringify(t3);
    case "Boolean":
      return t3 ? "" : null;
    case "Number":
      return t3 ?? null;
    default:
      return t3;
  }
  else switch (i2) {
    case "Object":
    case "Array":
      return t3 && JSON.parse(t3);
    case "Boolean":
      return t3;
    case "Number":
      return t3 == null ? t3 : +t3;
    default:
      return t3;
  }
}
function ig(e5, t3) {
  tn(t3, true), // node_modules/svelte/src/internal/client/dom/css.js
  (function(e6, t4) {
    eo(() => {
      e6 = G?.parent?.nodes?.start ?? e6;
      var n5 = e6.getRootNode(), r5 = n5.host ? n5 : n5.head ?? n5.ownerDocument.head;
      if (!r5.querySelector("#" + t4.hash)) {
        let e7 = gu("style");
        e7.id = t4.hash, e7.textContent = t4.code, od(r5, e7);
      }
    });
  })(e5, rg);
  let n4 = [], r4 = _m(t3, "capture", 7), h3 = _m(t3, "onclosed", 7), g3 = [
    ["bug", "Bug"],
    ["idea", "Idea"],
    ["other", "Other"]
  ], _3 = {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit"
  }, v3, y3 = /* @__PURE__ */ L(iu(c() ? "write" : "connect")), b3 = {
    connect: "Connect to Errata",
    write: "New note",
    pending: "Pending notes"
  }, x3 = /* @__PURE__ */ L(l()), S3 = /* @__PURE__ */ L([]), C3 = /* @__PURE__ */ L(""), w3 = /* @__PURE__ */ L(""), T3 = /* @__PURE__ */ L(false), E3 = /* @__PURE__ */ L(false), D3 = /* @__PURE__ */ L(""), ee2 = /* @__PURE__ */ L(""), te2 = /* @__PURE__ */ L("bug"), ne2 = /* @__PURE__ */ L(iu(i())), re2 = /* @__PURE__ */ L(iu([])), ie2 = /* @__PURE__ */ L(false), ae2 = /* @__PURE__ */ L(false);
  // node_modules/svelte/src/index-client.js
  (function(e6) {
    F === null && // node_modules/svelte/src/internal/shared/errors.js
    (function(e7) {
      throw Error("https://svelte.dev/e/lifecycle_outside_component");
    })({ name: "onMount" }), (function(e7) {
      {
        let e8 = "$effect";
        G === null && (W === null && (function(e9) {
          throw Error("https://svelte.dev/e/effect_orphan");
        })({ rune: e8 }), (function(e9) {
          throw Error("https://svelte.dev/e/effect_in_unowned_derived");
        })()), is && (function(e9) {
          throw Error("https://svelte.dev/e/effect_in_teardown");
        })({ rune: e8 });
      }
      var t4 = G.f;
      if (!W && t4 & 32 && F !== null && !F.i) {
        var n5 = F;
        (n5.e ??= []).push(e7);
      } else return ga(e7);
    })(() => {
      let t4 = nu(e6);
      if (typeof t4 == "function") return t4;
    });
  })(() => {
    v3.showModal(), j2(r4().attachments), ce2(), q(y3) === "write" && se2();
  });
  async function oe2() {
    if (q(ae2)) return;
    R(ae2, true), await gl();
    let e6 = v3?.getAnimations() ?? [];
    await Promise.race([Promise.allSettled(e6.map(({ finished: e7 }) => e7)), new Promise((e7) => setTimeout(e7, 300))]), v3?.close();
  }
  async function se2() {
    let e6 = c();
    if (e6) try {
      let t4 = await b(e6);
      q(x3) && C(q(x3), t4) && c()?.token === e6.token && (R(x3, t4), u(e6, t4));
    } catch (e7) {
      e7 instanceof v && e7.disconnected && R(w3, "This browser was disconnected from Errata. You can still write your note, then connect again.");
    }
  }
  async function ce2() {
    let e6 = await g().catch(() => []);
    R(S3, e6.sort((e7, t4) => e7.note.createdAt - t4.note.createdAt));
  }
  function O3(e6) {
    R(y3, e6, true), R(w3, ""), R(T3, false), R(C3, ""), ce2();
  }
  let k3 = (e6) => `Saved in this browser. ${q(T3) ? `Connect again to send ${e6 === 1 ? "it" : "them"}.` : "Errata retries when connected to the original server, project and account."}`;
  function ue2(e6) {
    R(w3, e6 instanceof Error ? e6.message : String(e6), true), R(T3, e6 instanceof v && e6.disconnected, true);
  }
  async function de2() {
    R(w3, ""), R(E3, true);
    try {
      await O();
    } catch (e6) {
      ue2(e6);
    }
    await ce2(), R(E3, false);
  }
  async function fe2(e6) {
    q(C3) === e6 ? (await D(e6), await ce2()) : R(C3, e6, true);
  }
  async function pe2(e6) {
    e6.preventDefault(), R(w3, "");
    let t4 = o(q(ee2));
    if (!t4) R(w3, "Invalid connection code. It should look like https://\u2026/connect#ed_\u2026");
    else {
      R(E3, true);
      try {
        R(x3, await b(t4)), u(t4, q(x3)), R(ee2, ""), q(D3) ? await me2() : (R(y3, "write"), q(S3).length && O().catch(() => {
        }).then(ce2));
      } catch (e7) {
        R(w3, e7 instanceof Error ? e7.message : String(e7), true);
      } finally {
        R(E3, false);
      }
    }
  }
  function j2(e6) {
    let t4 = q(x3)?.maxAttachmentBytes ?? Infinity, n5 = [...e6], r5 = n5.filter((e7) => e7.size > t4);
    R(w3, r5.length ? `${r5.map((e7) => e7.name).join(", ")} ${r5.length === 1 ? "exceeds" : "exceed"} the ${Math.round(t4 / 1048576)} MB limit.` : "", true);
    for (let e7 of n5) e7.size <= t4 && q(re2).push({
      blob: e7,
      name: e7.name,
      shared: false
    });
  }
  async function M2(e6) {
    if (e6.preventDefault(), R(w3, ""), !q(x3)) return;
    if (q(re2).some((e7) => e7.blob.size > q(x3).maxAttachmentBytes)) {
      R(w3, "Remove files over the project size limit before sending.");
      return;
    }
    let { app: t4, createdAt: n5, screen: i2 } = r4(), a2 = S();
    R(E3, true);
    try {
      await p({
        id: a2,
        target: {
          server: q(x3).server,
          projectId: q(x3).projectId,
          project: q(x3).project,
          userId: q(x3).userId
        },
        files: pn(q(re2)),
        note: {
          kind: q(te2),
          body: q(ne2),
          createdAt: n5,
          context: {
            appVersion: t4.version,
            commit: t4.commit,
            screen: i2,
            device: sg()
          }
        }
      });
    } catch (e7) {
      R(w3, `Could not save the note in this browser. Keep this open and try again. (${e7})`);
      return;
    } finally {
      R(E3, false);
    }
    R(D3, a2, true), a(""), await me2();
  }
  async function me2() {
    R(y3, "sending"), R(w3, "");
    try {
      await O();
    } catch (e6) {
      if (await h(q(D3))) {
        ue2(e6), R(y3, "saved");
        return;
      }
    }
    await h(q(D3)) ? (R(w3, "Connect to the original server, project and account to send this note."), R(T3, true), R(y3, "saved")) : (R(y3, "sent"), setTimeout(oe2, 1200));
  }
  var ge2 = {
    get capture() {
      return r4();
    },
    set capture(e6) {
      r4(e6), ea();
    },
    get onclosed() {
      return h3();
    },
    set onclosed(e6) {
      h3(e6), ea();
    }
  }, P2 = ng(), et2 = J(P2), tt2 = J(et2), nt2 = Y(tt2, true), rt2 = X(tt2, 2), it2 = (e6) => {
    var t4 = rh(), n5 = J(t4), r5 = Y(X(n5), true);
    N(t4), U(() => {
      $(n5, `${q(S3).length ?? ""} pending`), $(r5, q(S3).length === 1 ? "note" : "notes");
    }), Z("click", t4, () => O3("pending")), Q(e6, t4);
  };
  rp(rt2, (e6) => {
    q(y3) === "write" && q(S3).length && e6(it2);
  });
  var at2 = X(rt2, 2);
  N(et2);
  var ot2 = X(et2, 2), st2 = (e6) => {
    var t4 = sh(), n5 = X(J(t4), 2), r5 = X(J(n5), 2);
    im(r5), _o(r5, true), N(n5);
    var i2 = X(n5, 2), a2 = (e7) => {
      var t5 = ih(), n6 = Y(t5);
      U(() => $(n6, `${q(S3).length === 1 ? "1 pending note" : `${q(S3).length} pending notes`} can only be sent to the original server, project and account.`)), Q(e7, t5);
    };
    rp(i2, (e7) => {
      q(S3).length && e7(a2);
    });
    var o3 = X(i2, 2), s3 = (e7) => {
      var t5 = ah(), n6 = Y(t5, true);
      U(() => $(n6, q(w3))), Q(e7, t5);
    };
    rp(o3, (e7) => {
      q(w3) && e7(s3);
    });
    var c3 = X(o3, 2), l2 = J(c3), u3 = (e7) => {
      var t5 = oh();
      Z("click", t5, () => O3("write")), Q(e7, t5);
    };
    rp(l2, (e7) => {
      q(x3) && !q(D3) && e7(u3);
    });
    var d3 = X(l2, 2), f3 = Y(d3, true);
    N(c3), N(t4), U(() => {
      d3.disabled = q(E3), $(f3, q(E3) ? "Connecting\u2026" : "Connect");
    }), af("submit", t4, pe2), sm(r5, () => q(ee2), (e7) => R(ee2, e7)), Q(e6, t4);
  }, ct2 = (e6) => {
    var t4 = dh(), r5 = J(t4);
    pp(r5, 21, () => g3, ([e7, t5]) => e7, (e7, t5) => {
      let r6 = /* @__PURE__ */ nr(() => (function(e8, t6) {
        if (Array.isArray(e8)) return e8;
        if (!(Symbol.iterator in Object(e8))) {
          let n6 = Math.min(t6, e8.length);
          return Array.from({ length: n6 }, (t7, n7) => e8[n7]);
        }
        let n5 = [];
        for (let r7 of e8) if (n5.push(r7), n5.length === t6) break;
        return n5;
      })(q(t5), 2)), i3 = () => q(r6)[0];
      var a3 = ch(), o4 = J(a3);
      im(o4);
      var s4, c4 = Y(X(o4), true);
      N(a3), U(() => {
        s4 !== (s4 = i3()) && (o4.value = (o4.__value = s4) ?? ""), $(c4, q(r6)[1]);
      }), lm(n4, [], o4, () => (i3(), q(te2)), (e8) => R(te2, o4.type === "checkbox" ? (function(e9, t6) {
        if (_e(e9) && t6.some((e10) => typeof e10 == "object" && !!e10)) {
          var n5 = /* @__PURE__ */ new Map();
          for (var r7 of e9) {
            var i4 = au(r7);
            i4 !== r7 && n5.set(i4, r7);
          }
          for (var a4 = 0; a4 < t6.length; a4++) t6[a4] = n5.get(t6[a4]) ?? t6[a4];
        }
        return iu(t6);
      })(q(te2), e8) : e8)), Q(e7, a3);
    }), N(r5);
    var i2 = X(r5, 2);
    (function(e7) {
      A && /* @__PURE__ */ du(e7) !== null && mu(e7);
    })(i2), _o(i2, true);
    var a2 = X(i2, 2), o3 = (e7) => {
      var t5 = uh();
      pp(t5, 20, () => q(re2), (e8) => e8, (e8, t6, n5) => {
        var r6 = lh(), i3 = J(r6), a3 = Y(i3, true), o4 = X(i3, 2), s4 = J(o4);
        im(s4), he(), N(o4);
        var c4 = X(o4, 2), l3 = Y(X(J(c4)), true);
        N(c4), N(r6), U(() => {
          $(a3, t6.name), am(s4, "aria-label", `Share ${t6.name ?? ""} with project`), $(l3, t6.name);
        }), um(s4, () => t6.shared, (e9) => t6.shared = e9), Z("click", c4, () => R(re2, q(re2).filter((e9) => e9 !== t6), true)), Q(e8, r6);
      }), N(t5), Q(e7, t5);
    };
    rp(a2, (e7) => {
      q(re2).length && e7(o3);
    });
    var s3 = X(a2, 2), c3 = (e7) => {
      var t5 = ah(), n5 = Y(t5, true);
      U(() => $(n5, q(w3))), Q(e7, t5);
    };
    rp(s3, (e7) => {
      q(w3) && e7(c3);
    });
    var l2 = X(s3, 2), u3 = J(l2), d3 = X(J(u3));
    N(u3);
    var f3 = X(u3, 2);
    N(l2);
    var p2 = X(l2, 2), m3 = J(p2), h4 = X(m3);
    N(p2), N(t4), U(() => {
      f3.disabled = q(E3), $(m3, `${q(x3) ? `Goes to ${q(x3).project} as ${q(x3).device}.` : "Connected to Errata."} `);
    }), af("submit", t4, M2), af("paste", t4, (e7) => e7.clipboardData?.files.length && j2(e7.clipboardData.files)), Z("input", i2, () => a(q(ne2))), Z("keydown", i2, (e7) => {
      e7.key === "Enter" && (e7.metaKey || e7.ctrlKey) && e7.currentTarget.form?.requestSubmit();
    }), sm(i2, () => q(ne2), (e7) => R(ne2, e7)), Z("change", d3, ({ currentTarget: e7 }) => {
      j2(e7.files ?? []), e7.value = "";
    }), Z("click", h4, () => O3("connect")), Q(e6, t4);
  }, lt2 = (e6) => {
    var t4 = hh(), n5 = J(t4), r5 = Y(n5, true), i2 = X(n5, 2);
    pp(i2, 21, () => q(S3), ({ id: e7, note: t5, files: n6, target: r6 }) => e7, (e7, t5, n6, r6) => {
      let i3 = () => q(t5).id, a3 = () => q(t5).note, o4 = () => q(t5).files, s4 = () => q(t5).target;
      var c4 = fh(), l2 = J(c4), u4 = J(l2), d4 = Y(u4, true), f4 = X(u4, 2), p3 = J(f4, true), m3 = X(p3), h4 = (e8) => {
        var t6 = pf();
        U(() => $(t6, `,
									${o4().length ?? ""} ${o4().length === 1 ? "attachment" : "attachments"}`)), Q(e8, t6);
      };
      rp(m3, (e8) => {
        o4().length && e8(h4);
      }), N(f4);
      var g4 = Y(X(f4, 2));
      N(l2);
      var v4 = X(l2, 2), y4 = Y(v4, true);
      N(c4), U((e8, t6, n7) => {
        $(d4, e8), $(p3, t6), $(g4, `${s4().project ?? ""} \xB7 ${s4().server ?? ""}`), em(v4, 1, ip(["link", { danger: q(C3) === i3() }]), "svelte-18p3b7d"), am(v4, "aria-label", `${q(C3) === i3() ? "Confirm delete" : "Delete"} ${n7 ?? ""}`), $(y4, q(C3) === i3() ? "Confirm delete" : "Delete");
      }, [
        () => a3().body.trim().split("\n")[0],
        () => new Date(a3().createdAt).toLocaleString([], _3),
        () => a3().body.trim().split("\n")[0]
      ]), Z("click", v4, () => fe2(i3())), Q(e7, c4);
    }), N(i2);
    var a2 = X(i2, 2), o3 = (e7) => {
      var t5 = ah(), n6 = Y(t5, true);
      U(() => $(n6, q(w3))), Q(e7, t5);
    };
    rp(a2, (e7) => {
      q(w3) && e7(o3);
    });
    var s3 = X(a2, 2), c3 = J(s3), u3 = X(c3, 2), d3 = (e7) => {
      var t5 = ph();
      Z("click", t5, () => O3("connect")), Q(e7, t5);
    }, f3 = /* @__PURE__ */ (function(e7) {
      let t5 = /* @__PURE__ */ tr(e7);
      return ps(t5), t5;
    })(() => q(S3).length && (q(T3) || !q(S3).some((e7) => q(x3) && C(e7.target, q(x3))))), p2 = (e7) => {
      var t5 = mh(), n6 = Y(t5, true);
      U(() => {
        t5.disabled = q(E3), $(n6, q(E3) ? "Sending\u2026" : "Send now");
      }), Z("click", t5, de2), Q(e7, t5);
    };
    rp(u3, (e7) => {
      q(f3) ? e7(d3) : q(S3).length && e7(p2, 1);
    }), N(s3), N(t4), U((e7) => $(r5, e7), [() => q(S3).length ? k3(q(S3).length) : "No pending notes."]), Z("click", c3, () => O3("write")), Q(e6, t4);
  }, ut2 = (e6) => {
    var t4 = tg(), n5 = J(t4), r5 = (e7) => {
      Q(e7, gh());
    }, i2 = (e7) => {
      Q(e7, _h());
    }, a2 = (e7) => {
      var t5 = eg(), n6 = pu(t5), r6 = Y(n6, true), i3 = X(n6, 2), a3 = Y(i3, true), o3 = X(i3, 2), s3 = J(o3), c3 = X(s3, 2);
      N(o3), U((e8) => {
        $(r6, e8), $(a3, q(w3)), em(s3, 1, ip({ primary: q(T3) }), "svelte-18p3b7d"), em(c3, 1, ip({ primary: !q(T3) }), "svelte-18p3b7d");
      }, [() => k3(1)]), Z("click", s3, () => O3("connect")), Z("click", c3, oe2), Q(e7, t5);
    };
    rp(n5, (e7) => {
      q(y3) === "sending" ? e7(r5) : q(y3) === "sent" ? e7(i2, 1) : e7(a2, -1);
    }), N(t4), Q(e6, t4);
  };
  return rp(ot2, (e6) => {
    q(y3) === "connect" ? e6(st2) : q(y3) === "write" ? e6(ct2, 1) : q(y3) === "pending" ? e6(lt2, 2) : e6(ut2, -1);
  }), N(P2), hm(P2, (e6) => v3 = e6, () => v3), U(() => {
    em(P2, 1, ip({
      dragging: q(ie2),
      closing: q(ae2)
    }), "svelte-18p3b7d"), $(nt2, q(y3) in b3 ? b3[q(y3)] : "Your note");
  }), af("close", P2, function(...e6) {
    h3()?.apply(this, e6);
  }), af("cancel", P2, (e6) => {
    e6.target === e6.currentTarget && (e6.preventDefault(), oe2());
  }), af("dragover", P2, (e6) => {
    e6.preventDefault(), R(ie2, q(y3) === "write");
  }), af("dragleave", P2, () => R(ie2, false)), af("drop", P2, (e6) => {
    e6.preventDefault(), R(ie2, false), q(y3) === "write" && j2(e6.dataTransfer?.files ?? []);
  }), Z("click", at2, oe2), Q(e5, P2), nn(ge2);
}
function r2(e5) {
  return customElements.get(ag) || customElements.define(ag, ig.element), new Promise((t3) => {
    let n4 = document.createElement(ag);
    Object.assign(n4, {
      capture: e5,
      onclosed: () => {
        n4.remove(), t3();
      }
    });
    for (let e6 of [
      "keydown",
      "keyup",
      "keypress",
      "paste",
      "copy",
      "cut"
    ]) n4.addEventListener(e6, (e7) => e7.stopPropagation());
    document.body.append(n4);
  });
}
function sg() {
  return {
    Browser: navigator.userAgent,
    Viewport: `${innerWidth} \xD7 ${innerHeight} at ${+devicePixelRatio.toFixed(2)}x`,
    Language: navigator.language,
    "Time zone": Intl.DateTimeFormat().resolvedOptions().timeZone
  };
}
var h2, g2, _2, v2, y2, b2, x2, S2, C2, w2, T2, E2, D2, ee, te, ne, re, ie, ae, oe, se, ce, e2, O2, k2, A, fe, j, _e, et, tt, nt, rt, it, at, ot, st, ct, lt, ut, dt, ft, F, on, fn, hn, _n, hr, gr, z, _r, B, V, ii, H, ai, oi, si, ci, li, ui, fi, pi, mi, hi, gi, _i, ra, ia, aa, oa, la, ua, fa, _a, go, es, is, as, ss, W, cs, ls, G, fs, K, ms, hs, gs, _s, ec, tc, rc, ic, oc, sc, cc, lc, rl, ou, su, cu, hd, _d, ef, tf, nf, of, sf, cf, uf, mf, hf, tp, np, ap, up, dp, tm, nm, rm, om, cm, gm, eh, th, rh, ih, ah, oh, sh, ch, lh, uh, dh, fh, ph, mh, hh, gh, _h, eg, tg, ng, rg, ag;
var init_dialog = __esm({
  "../../../node_modules/errata-sdk/dist/dialog.js"() {
    init_define_SLICK_CHANGELOG();
    init_send();
    h2 = 2048;
    g2 = 4096;
    _2 = 8192;
    v2 = 16384;
    y2 = 32768;
    b2 = 1 << 25;
    x2 = 65536;
    S2 = 1 << 17;
    C2 = 1 << 19;
    w2 = 1 << 28;
    T2 = 1 << 21;
    E2 = 1 << 22;
    D2 = 1 << 23;
    ee = 1 << 26;
    te = /* @__PURE__ */ Symbol("$state");
    ne = /* @__PURE__ */ Symbol("component");
    re = /* @__PURE__ */ Symbol("legacy props");
    ie = /* @__PURE__ */ Symbol("attributes");
    ae = /* @__PURE__ */ Symbol("class");
    oe = /* @__PURE__ */ Symbol("style");
    se = /* @__PURE__ */ Symbol("text");
    ce = /* @__PURE__ */ Symbol("form reset");
    e2 = !!globalThis.document?.contentType && /* @__PURE__ */ globalThis.document.contentType.includes("xml");
    O2 = {};
    k2 = /* @__PURE__ */ Symbol("uninitialized");
    A = false;
    fe = false;
    _e = Array.isArray;
    et = Array.prototype.indexOf;
    tt = Array.prototype.includes;
    nt = Array.from;
    rt = Object.keys;
    it = Object.defineProperty;
    at = Object.getOwnPropertyDescriptor;
    ot = Object.getOwnPropertyDescriptors;
    st = Object.prototype;
    ct = Array.prototype;
    lt = Object.getPrototypeOf;
    ut = Object.isExtensible;
    dt = Object.prototype.hasOwnProperty;
    ft = () => {
    };
    F = null;
    on = [];
    fn = [];
    hn = null;
    _n = ~(h2 | g2);
    hr = null;
    gr = null;
    z = null;
    _r = null;
    B = null;
    V = null;
    ii = null;
    H = null;
    ai = null;
    oi = false;
    si = null;
    ci = null;
    li = 0;
    ui = 0;
    fi = 1;
    pi = null;
    mi = 0;
    hi = [];
    gi = [];
    _i = class e3 {
      id = fi++;
      started = false;
      linked = true;
      prev = null;
      next = null;
      async_deriveds = null;
      current = /* @__PURE__ */ new Map();
      previous = /* @__PURE__ */ new Map();
      records = null;
      folded = [];
      #e = null;
      #t = null;
      #n = null;
      #r = [];
      #i = null;
      #a = null;
      #o = [];
      #s = null;
      #c = null;
      is_fork = false;
      merged = null;
      merge_requests = null;
      constructor() {
        gr === null ? hr = gr = this : (gr.next = this, this.prev = gr), gr = this;
      }
      #l() {
        return false;
      }
      #u(e5) {
        if (this.#s?.has(e5)) return true;
        if (this.#c?.has(e5)) return false;
        if (e5.f & 268435456) return true;
        for (var t3 = this.folded.length - 1; t3 >= 0; t3--) {
          var n4 = this.folded[t3];
          if (n4.#s?.has(e5)) return true;
          if (n4.#c?.has(e5)) return false;
        }
        return false;
      }
      is_skipped(e5) {
        for (var t3 = e5; t3 !== null; t3 = t3.parent) if (this.#u(t3)) return true;
        return false;
      }
      is_blocked_by(e5, t3 = null) {
        return false;
      }
      is_boundary_ready(e5) {
        return true;
      }
      skip_effect(e5) {
        (this.#s ??= /* @__PURE__ */ new Set()).add(e5), this.#c?.delete(e5);
      }
      unskip_effect(e5) {
        (this.#s?.delete(e5) || !this.#c?.has(e5) && e5.f & 268435456) && this.revalidate_branch(e5), (this.#c ??= /* @__PURE__ */ new Set()).add(e5);
      }
      get has_skipped_branches() {
        return this.#s !== null && this.#s.size > 0;
      }
      unskip_new_effect(e5) {
        (this.#c ??= /* @__PURE__ */ new Set()).add(e5);
      }
      revalidate_branch(e5) {
        for (var t3 = e5.first; t3 !== null; t3 = t3.next) {
          var n4 = t3.f;
          !(n4 & 24576) && !this.#u(t3) && (!(n4 & 131168) && t3.fn !== null && this.schedule(t3, g2), this.revalidate_branch(t3));
        }
      }
      #d(e5) {
        var t3 = [];
        for (let i2 of this.#o) if (!(i2.f & 24576 || !(i2.f & 6144))) {
          for (var n4 = i2, r4 = false; n4.parent !== null; ) if ((n4 = n4.parent).f & 96) {
            if (n4.wv === e5) {
              r4 = true;
              break;
            }
            n4.wv = e5;
          }
          r4 || t3.push(n4);
        }
        return this.#o = [], t3;
      }
      #f() {
        for (var e5 = this; e5 !== null; ) e5 = e5.#p();
      }
      #p() {
        if (z = _r = this, this.#n !== null && this.#r.length > 0) {
          for (let e5 of this.#r) {
            var t3 = this.#n.get(e5) ?? 0;
            t3 <= 1 ? this.#n.delete(e5) : this.#n.set(e5, t3 - 1);
          }
          this.#r.length = 0;
        }
        if (B?.derived_cache?.clear(), this.started = true, pi = this.id, this.#a !== null) {
          for (let [e5, t4] of this.#a) this.#x(e5, t4);
          this.#a.clear();
        }
        this.activate();
        var n4 = si = [], r4 = [], i2 = ci = [];
        for (mi + 1; this.#o.length > 0; ) {
          li++ > 1e3 && (this.#C(), na());
          var a2 = ++mi, o3 = this.#d(a2);
          hi.push(o3), gi.push(a2);
          try {
            for (let e5 = 0; e5 < o3.length; e5++) {
              var s3 = o3[e5];
              s3.f & 16384 || this.#m(s3, n4, r4, a2);
            }
          } catch (e5) {
            let t4 = this.#l();
            if (t4) this.#y(r4), this.#y(n4), this.#y(this.#o), this.#y(i2);
            else {
              for (let e6 of this.#o) I(e6, 0);
              for (let e6 of i2) I(e6, 0);
            }
            this.#o = [];
            for (let e6 of o3) pa(e6, 0);
            throw t4 || this.discard(), e5;
          } finally {
            hi.pop(), gi.pop();
          }
          if (this.#o.length > 0) {
            for (let e5 of r4) this.#o.push(e5);
            for (let e5 of n4) this.#o.push(e5);
            r4.length = 0, n4.length = 0;
          }
        }
        if (z = null, i2.length > 0) {
          var c3 = e3.ensure();
          for (let e5 of i2) e5.f & 6144 && c3.schedule(e5, g2);
        }
        if (ci = si = null, this.merge_requests !== null && this.merge_requests.size > 0) {
          let e5 = Array.from(this.merge_requests, gn).filter((e6) => e6 !== this && e6.linked && !e6.is_fork).sort((e6, t4) => e6.id - t4.id);
          if (this.merge_requests.clear(), e5.length > 0) {
            this.#y(r4), this.#y(n4);
            for (var l2 = this, u3 = e5.length; u3--; ) {
              var d3 = e5[u3];
              d3 !== l2 && (d3.#_(l2), l2 = d3);
            }
            return l2;
          }
        }
        let f3 = this.#h();
        if (f3) return this.#y(r4), this.#y(n4), f3.#_(this), f3;
        this.#S(true), this.#b(this.#e);
        var p2 = ra, m3 = ia;
        try {
          ra = true, ca(n4, ca(r4));
        } finally {
          ra = p2, ia = m3;
        }
        this.#i?.resolve();
        var h3 = z;
        if (this.#n?.size || this.#o.length !== 0 && h3 === null || this.#C(), h3 !== null && B !== null) for (let [e5, t4] of B.reverted_values) h3.previous.get(e5)?.wv !== t4.wv && B.reverted_values.delete(e5);
        return h3;
      }
      #m(e5, t3, n4, r4) {
        e5.wv = r4 - 1;
        for (var i2 = e5.first; i2 !== null; ) {
          var a2 = i2.f, o3 = !!(a2 & 96);
          if (!(o3 && i2.wv < r4 || a2 & 139264 || this.#u(i2)) && i2.fn !== null) {
            o3 ? a2 & 64 && (i2.wv = r4 - 1) : a2 & 4 ? t3.push(i2) : a2 & 1048576 ? n4.push(i2) : tl(i2) && hl(i2);
            var s3 = i2.first;
            if (s3 !== null) {
              i2 = s3;
              continue;
            }
          }
          for (; i2 !== null; ) {
            var c3 = i2.next;
            if (c3 !== null) {
              i2 = c3;
              break;
            }
            i2 = i2.parent;
          }
        }
      }
      #h() {
        for (var e5 = this.prev; e5 !== null; e5 = e5.prev) if (!e5.is_fork && this.#g(e5)) return e5;
        return null;
      }
      #g(e5) {
        for (let t3 of this.current.keys()) if (e5.current.has(t3)) return true;
        return false;
      }
      #_(e5) {
        if (e5.merge_requests !== null) {
          for (let t4 of e5.merge_requests) (this.merge_requests ??= /* @__PURE__ */ new Set()).add(t4);
          e5.merge_requests.clear();
        }
        for (let [t4, n4] of e5.current) {
          if (!this.previous.has(t4)) {
            let n5 = e5.previous.get(t4);
            n5 && this.previous.set(t4, n5);
          }
          this.current.set(t4, n4);
        }
        for (let [t4, n4] of e5.records ?? []) t4.f & 16 || (this.records?.get(t4), (this.records ??= /* @__PURE__ */ new Map()).set(t4, n4), e5.records?.delete(t4));
        if (e5.#r.length > 0) {
          for (let t4 of e5.#r) this.#r.push(t4);
          e5.#r.length = 0;
        }
        if (e5.#a !== null) {
          for (let [t4, n4] of e5.#a) this.#v(t4, n4);
          e5.#a.clear();
        }
        let t3 = () => e5.discard();
        this.oncommit(t3), this.ondiscard(t3), e5.merged = this, e5.#C();
      }
      #v(e5, t3) {
        (t3 === 2048 || this.#a?.get(e5) !== 2048) && (this.#a ??= /* @__PURE__ */ new Map()).set(e5, t3);
      }
      #y(e5) {
        for (var t3 = 0; t3 < e5.length; t3 += 1) {
          var n4 = e5[t3], r4 = n4.f & (h2 | g2);
          r4 !== 0 && (this.#v(n4, n4.dv === null ? g2 : r4), I(n4, 0));
        }
      }
      capture(e5, t3, n4, r4 = false, i2 = null) {
        var a2 = this.previous.get(e5), o3 = (function(e6, t4) {
          for (var n5 = e6.next; n5 !== null && (n5.is_fork || !n5.current.has(t4)); ) n5 = n5.next;
          return n5;
        })(this, e5);
        a2 === void 0 && ((a2 = o3?.previous.get(e5)) !== void 0 || e5.v === k2 && e5.f & 4194306 || (a2 = {
          v: e5.v,
          wv: e5.wv,
          e: (e5.f & D2) !== 0,
          assigned: (e5.f & ee) !== 0
        }), a2 !== void 0 && this.previous.set(e5, a2)), is ? ni(e5) : a2 !== void 0 && (B?.reverted_values.set(e5, a2), B?.derived_cache?.clear());
        var s3 = {
          v: t3,
          wv: n4 ? e5.wv : fc(),
          e: r4,
          assigned: !!(e5.f & 2),
          async: (e5.f & E2) !== 0
        };
        this.current.set(e5, s3), ra && (ia ??= /* @__PURE__ */ new Set()).add(e5), V?.set(e5, s3), n4 && uc(), ii?.delete(e5), !this.is_fork && o3 !== null && o3.previous.set(e5, s3), !this.is_fork && !n4 && o3 === null && (function(e6, t4) {
          uc(), e6.v = t4.v, e6.wv = t4.wv, e6.f = t4.e ? e6.f | D2 : e6.f & ~D2, e6.f & 2 && (e6.f |= ee, er(e6));
        })(e5, s3), n4 || (ui++, this.mark(e5, h2, i2));
      }
      deactivate() {
        z = _r = H = null;
      }
      flush() {
        var e5 = ti(this.previous);
        try {
          this.#f();
        } finally {
          li = 0, ci = si = ai = null, B = e5.parent, this.deactivate();
        }
      }
      discard() {
        this.#b(this.#t), this.#C(), this.#i?.resolve();
      }
      commit_writes() {
      }
      increment(e5) {
      }
      decrement(e5) {
      }
      oncommit(e5) {
        (this.#e ??= /* @__PURE__ */ new Map()).set(e5, oa?.size ? oa : null);
      }
      ondiscard(e5) {
        (this.#t ??= /* @__PURE__ */ new Map()).set(e5, oa?.size ? oa : null);
      }
      #b(e5) {
        e5 !== null && e5.size !== 0 && (nu(() => {
          for (let [n4, r4] of e5) if (r4 === null) n4(this);
          else {
            var t3 = ti();
            for (let [e6, n5] of r4) t3.reverted_values.has(e6) && t3.reverted_values.set(e6, n5);
            try {
              n4(this);
            } finally {
              B = t3.parent;
            }
          }
        }), e5.clear());
      }
      settled() {
        return (this.#i ??= (function() {
          var e5, t3;
          return {
            promise: new Promise((n4, r4) => {
              e5 = n4, t3 = r4;
            }),
            resolve: e5,
            reject: t3
          };
        })()).promise;
      }
      static ensure() {
        if (z === null) {
          let t3 = z = new e3();
          _r === null && !oi && cn(() => {
            t3.started || t3.flush();
          });
        }
        return z;
      }
      activate() {
        z = this, H = this, pi !== this.id && (pi = null);
      }
      with_view(e5) {
        return H === this ? e5() : (function(e6) {
          var t3 = H;
          H = null;
          try {
            return e6();
          } finally {
            H = t3;
          }
        })(() => (this.activate(), e5()));
      }
      get_record(e5) {
        return this.records?.get(e5);
      }
      mark(e5, t3, n4 = null) {
        var r4 = e5.reactions;
        if (r4 !== null) for (var i2 = an(), a2 = r4.length, o3 = 0; o3 < a2; o3++) {
          var s3 = r4[o3], c3 = s3.f;
          if (i2 || s3 !== G) {
            var l2 = (c3 & h2) === 0;
            if (_a && c3 & 131072) {
              if (!this.is_fork) {
                l2 && I(s3, t3);
                var u3 = s3;
                la.size === 0 && cn(da), la.set(u3, this);
              }
            } else if (c3 & 2) {
              l2 && I(s3, t3);
              var d3 = s3;
              ii?.delete(d3), d3.mv !== ui && (d3.mv = ui, this.mark(d3, g2, n4));
            } else if (l2) {
              var f3 = s3;
              c3 & 16 && aa !== null && (I(f3, t3), aa.add(f3)), n4 === null ? this.schedule(f3, t3) : (I(f3, t3), n4.push(f3));
            }
          }
        }
      }
      schedule(e5, t3) {
        ai = e5, _r === this || !this.started && !this.is_fork && e5 === W || !this.started && !this.is_fork && this.prev === null && this.next === null && H === null ? this.#x(e5, t3) : (e5.f & 2097152 || (t3 = g2), this.#v(e5, t3));
      }
      #x(e5, t3) {
        e5.f & 2048 || I(e5, t3), this.#o.push(e5);
      }
      #S(e5 = false) {
        var t3 = this.records;
        if (t3 !== null) {
          this.records = null;
          for (let [n4, r4] of t3) n4.f & 16386 || (e5 && ll(n4, r4), dl(n4));
        }
      }
      #C() {
        if (this.linked) {
          var e5 = this.prev, t3 = this.next;
          e5 === null ? hr = t3 : e5.next = t3, t3 === null ? gr = e5 : t3.prev = e5, this.linked = false, this.#S();
        }
      }
    };
    ra = false;
    ia = null;
    aa = null;
    oa = null;
    la = /* @__PURE__ */ new Map();
    ua = null;
    fa = /* @__PURE__ */ new WeakMap();
    _a = false;
    go = null;
    es = false;
    is = false;
    as = 0;
    ss = {
      v: void 0,
      wv: 0,
      e: false,
      assigned: false
    };
    W = null;
    cs = null;
    ls = false;
    G = null;
    fs = null;
    K = null;
    ms = null;
    hs = null;
    gs = 1;
    _s = [];
    ec = 1;
    tc = 1;
    rc = 0;
    ic = 0;
    oc = 0;
    sc = null;
    cc = 0;
    lc = 0;
    rl = null;
    su = t2;
    cu = t2;
    (function() {
      if (ou === void 0) {
        ou = window;
        var e5 = Element.prototype, t3 = Node.prototype, n4 = Text.prototype;
        su = at(t3, "firstChild").get, cu = at(t3, "nextSibling").get, ut(e5) && (e5[ae] = void 0, e5[ie] = null, e5[oe] = void 0, e5.__e = void 0), ut(n4) && (n4[se] = void 0);
      }
    })(), typeof window < "u" && ((globalThis.__svelte ??= {}).v ??= /* @__PURE__ */ new Set()).add("5"), [.../* @__PURE__ */ "allowfullscreen.async.autofocus.autoplay.checked.controls.default.disabled.formnovalidate.indeterminate.inert.ismap.loop.multiple.muted.nomodule.novalidate.open.playsinline.readonly.required.reversed.seamless.selected.webkitdirectory.defer.disablepictureinpicture.disableremoteplayback".split(".")];
    hd = ["touchstart", "touchmove"];
    _d = /* @__PURE__ */ Symbol("events");
    ef = /* @__PURE__ */ Symbol("propagation stopped at");
    tf = /* @__PURE__ */ new Set();
    nf = /* @__PURE__ */ new Set();
    of = /* @__PURE__ */ new Map();
    sf = null;
    cf = false;
    uf = globalThis?.window?.trustedTypes && /* @__PURE__ */ globalThis.window.trustedTypes.createPolicy("svelte-trusted-html", { createHTML: (e5) => e5 });
    mf = x2 | C2;
    hf = class {
      parent;
      is_pending = false;
      transform_error;
      #e;
      #t = A ? j : null;
      #n;
      #r;
      #i;
      #a = null;
      #o = null;
      #s = null;
      #c = null;
      local_pending_count = 0;
      #l = [];
      effect_pending = null;
      effect_pending_subscriber = null;
      constructor(e5, t3, n4, r4) {
        this.#e = e5, this.#n = t3, this.#r = (e6) => {
          var t4 = G;
          t4.b = this, t4.f |= 128, n4(e6);
        }, this.parent = G.b, this.transform_error = r4 ?? this.parent?.transform_error ?? ((e6) => e6), this.#i = no(() => {
          if (A) {
            let e6 = P(this.#t);
            if (me(), e6.startsWith("[?")) {
              let t4 = JSON.parse(e6.slice(2));
              this.#d(t4);
            } else this.#u();
          } else this.#m();
        }, mf), A && (this.#e = j);
      }
      #u() {
        var e5 = A;
        try {
          this.#a = ro(() => this.#r(this.#e));
        } catch (t3) {
          e5 && de(true), this.error(t3);
        }
      }
      #d(e5) {
        let t3 = this.#n.failed, { reset: n4, invoke_onerror: r4 } = this.#f(e5);
        cn(r4), t3 && (this.#s = ro(() => {
          t3(this.#e, () => e5, () => n4);
        }));
      }
      #f(e5) {
        var t3 = false, n4 = false;
        let r4 = () => {
          this.#p() || (t3 ? console.warn("https://svelte.dev/e/svelte_boundary_reset_noop") : (t3 = true, n4 && (function(e6) {
            throw Error("https://svelte.dev/e/svelte_boundary_reset_onerror");
          })(), this.#s !== null && uo(this.#s, () => {
            this.#s = null;
          }), this.#h(() => {
            this.#m();
          })));
        };
        return {
          reset: r4,
          invoke_onerror: () => {
            if (!this.#p()) try {
              n4 = true, this.#n.onerror?.(e5, r4), n4 = false;
            } catch (e6) {
              mt(e6, this.#i && this.#i.parent);
            }
          }
        };
      }
      #p() {
        return (this.#i.f & (v2 | b2)) !== 0;
      }
      #m() {
        try {
          this.local_pending_count = 0, this.#a = ro(() => {
            this.#r(this.#e);
          }), _i.ensure();
        } catch (e5) {
          this.error(e5);
        }
      }
      defer_effect(e5) {
        this.#l.push(e5);
      }
      #h(e5) {
        var t3 = G, n4 = W, r4 = F;
        ds(this.#i), us(this.#i), en(this.#i.ctx);
        try {
          return _i.ensure().with_view(e5);
        } finally {
          ds(t3), us(n4), en(r4);
        }
      }
      is_ready(e5) {
        return e5.is_boundary_ready(this.#a);
      }
      reveal() {
        this.is_pending = false, this.#o && uo(this.#o, () => {
          this.#o = null;
        }), this.#c &&= (sd(this.#e, this.#c), null);
      }
      queue_effects(e5) {
        for (let t3 of this.#l) I(t3, h2), e5.push(t3);
        this.#l.length = 0;
      }
      update_effect_pending(e5) {
      }
      error(e5) {
        throw e5;
      }
    };
    tp = /* @__PURE__ */ new WeakMap();
    np = class {
      anchor;
      #e = /* @__PURE__ */ new Map();
      #t = /* @__PURE__ */ new Map();
      #n = /* @__PURE__ */ new Map();
      #r = /* @__PURE__ */ new Set();
      #i = true;
      #a = null;
      #o = null;
      constructor(e5, t3 = true) {
        this.anchor = e5, this.#i = t3, this.#a = hn;
      }
      #s(e5, t3) {
        if (this.#e.has(t3)) {
          if (e5 && t3.is_skipped(e5)) I(e5, h2), this.#c(t3);
          else {
            var n4 = this.#e.get(t3), r4 = this.#t.get(n4);
            if (r4) po(r4), this.#r.delete(n4);
            else {
              var i2 = this.#n.get(n4);
              i2 && (this.#t.set(n4, i2.effect), this.#n.delete(n4), cd(id2(i2.fragment)), sd(this.anchor, i2.fragment), r4 = i2.effect, r4.f &= ~w2, po(r4));
            }
            this.#c(t3);
            for (let [e6, t4] of this.#t) {
              if (e6 === n4 || this.#r.has(e6)) continue;
              let i3 = () => {
                if (Array.from(this.#e.values()).includes(e6)) {
                  var n5 = _u();
                  ho(t4, n5), t4.f |= w2, po(t4), od(n5, uu()), this.#n.set(e6, {
                    effect: t4,
                    fragment: n5
                  });
                } else co(t4);
                this.#r.delete(e6), this.#t.delete(e6);
              };
              this.#i || !r4 ? (this.#r.add(e6), uo(t4, i3, false)) : i3();
            }
          }
        }
      }
      #c = (e5) => {
        for (let t4 of this.#e.keys()) t4 !== e5 && t4.linked || this.#e.delete(t4);
        let t3 = Array.from(this.#e.values());
        for (let [e6, n4] of this.#n) t3.includes(e6) || (co(n4.effect), this.#n.delete(e6));
      };
      ensure(e5, t3) {
        var n4 = z, r4 = hu();
        if (t3 && !this.#t.has(e5) && !this.#n.has(e5)) {
          if (r4) {
            var i2 = _u(), a2 = uu();
            od(i2, a2);
            var o3 = ro(() => t3(a2));
            o3.f |= w2, n4.unskip_new_effect(o3), this.#n.set(e5, {
              effect: o3,
              fragment: i2
            });
          } else this.#t.set(e5, ro(() => t3(this.anchor)));
        }
        if (this.#e.set(n4, e5), A && (this.anchor = j), r4) {
          for (let [t4, r5] of this.#t) t4 === e5 ? n4.unskip_effect(r5) : n4.skip_effect(r5);
          for (let [t4, r5] of this.#n) t4 === e5 ? n4.unskip_effect(r5.effect) : n4.skip_effect(r5.effect);
          this.#o ??= this.#s.bind(this, G), n4.oncommit(this.#o), n4.ondiscard(this.#c);
        } else if (this.#s(null, n4), n4 !== null && n4.has_skipped_branches) {
          var s3 = this.#t.get(e5);
          s3 !== void 0 && n4.unskip_effect(s3);
        }
      }
    };
    ap = /[ \t\n\r\f\v\u00a0\ufeff]+/;
    up = /* @__PURE__ */ new WeakMap();
    dp = {};
    tm = /* @__PURE__ */ Symbol("is custom element");
    nm = /* @__PURE__ */ Symbol("is html");
    rm = e2 ? "link" : "LINK";
    om = /* @__PURE__ */ new Map();
    cm = /* @__PURE__ */ new Set();
    gm = false;
    eh = class {
      #e;
      #t;
      constructor(e5) {
        var t3 = /* @__PURE__ */ new Map(), n4 = (e6, n5) => {
          var r5 = /* @__PURE__ */ lr(n5, false, false);
          return t3.set(e6, r5), r5;
        };
        let r4 = new Proxy({
          ...e5.props || {},
          $$events: {}
        }, {
          get(e6, r5) {
            return q(t3.get(r5) ?? n4(r5, Reflect.get(e6, r5)));
          },
          has(e6, r5) {
            return r5 === re || (q(t3.get(r5) ?? n4(r5, Reflect.get(e6, r5))), Reflect.has(e6, r5));
          },
          set(e6, r5, i3) {
            return R(t3.get(r5) ?? n4(r5, i3), i3), Reflect.set(e6, r5, i3);
          }
        }), i2 = {
          target: e5.target,
          anchor: e5.anchor,
          props: r4,
          context: e5.context,
          intro: e5.intro ?? false,
          recover: e5.recover,
          transformError: e5.transformError
        };
        this.#t = e5.hydrate ? (function(e6, t4) {
          t4.intro = t4.intro ?? false;
          let n5 = t4.target, r5 = A, i3 = j;
          try {
            for (var a2 = /* @__PURE__ */ du(n5); a2 && (nd(a2) !== 8 || ld(a2) !== "["); ) a2 = /* @__PURE__ */ fu(a2);
            if (!a2) throw O2;
            de(true), M(a2);
            let r6 = _f(e6, {
              ...t4,
              anchor: a2
            });
            return de(false), r6;
          } catch (r6) {
            if (r6 instanceof Error && r6.message.split("\n").some((e7) => e7.startsWith("https://svelte.dev/e/"))) throw r6;
            return r6 !== O2 && console.warn("Failed to hydrate: ", r6), t4.recover === false && gt(), mu(n5), de(false), gf(e6, t4);
          } finally {
            de(r5), M(i3);
          }
        })(e5.component, i2) : gf(e5.component, i2), e5?.props?.$$host && e5.sync !== false || ea(), this.#e = r4.$$events;
        for (let e6 of Object.keys(this.#t)) e6 !== "$set" && e6 !== "$destroy" && e6 !== "$on" && it(this, e6, {
          get() {
            return this.#t[e6];
          },
          set(t4) {
            this.#t[e6] = t4;
          },
          enumerable: true
        });
        this.#t.$set = (e6) => {
          Object.assign(r4, e6);
        }, this.#t.$destroy = () => {
          (function(e6, t4) {
            let n5 = tp.get(e6);
            return n5 ? (tp.delete(e6), n5(t4)) : Promise.resolve();
          })(this.#t);
        };
      }
      $set(e5) {
        this.#t.$set(e5);
      }
      $on(e5, t3) {
        this.#e[e5] = this.#e[e5] || [];
        let n4 = (...e6) => t3.call(this, ...e6);
        return this.#e[e5].push(n4), () => {
          this.#e[e5] = this.#e[e5].filter((e6) => e6 !== n4);
        };
      }
      $destroy() {
        this.#t.$destroy();
      }
    };
    typeof HTMLElement == "function" && (th = class extends HTMLElement {
      $$ctor;
      $$s;
      $$c;
      $$cn = false;
      $$d = {};
      $$r = false;
      $$p_d = {};
      $$l = {};
      $$l_u = /* @__PURE__ */ new Map();
      $$me;
      $$shadowRoot = null;
      constructor(e5, t3, n4) {
        super(), this.$$ctor = e5, this.$$s = t3, n4 && (this.$$shadowRoot = this.attachShadow(n4));
      }
      addEventListener(e5, t3, n4) {
        if (this.$$l[e5] = this.$$l[e5] || [], this.$$l[e5].push(t3), this.$$c) {
          let n5 = this.$$c.$on(e5, t3);
          this.$$l_u.set(t3, n5);
        }
        super.addEventListener(e5, t3, n4);
      }
      removeEventListener(e5, t3, n4) {
        if (super.removeEventListener(e5, t3, n4), this.$$c) {
          let e6 = this.$$l_u.get(t3);
          e6 && (e6(), this.$$l_u.delete(t3));
        }
      }
      async connectedCallback() {
        if (this.$$cn = true, !this.$$c) {
          let e5 = function(e6) {
            return (t4) => {
              let n5 = gu("slot");
              e6 !== "default" && (n5.name = e6), Q(t4, n5);
            };
          };
          if (await Promise.resolve(), !this.$$cn || this.$$c) return;
          let t3 = {}, n4 = (function(e6) {
            let t4 = {};
            return e6.childNodes.forEach((e7) => {
              t4[e7.slot || "default"] = true;
            }), t4;
          })(this);
          for (let r4 of this.$$s) r4 in n4 && (r4 === "default" && !this.$$d.children ? (this.$$d.children = e5(r4), t3.default = true) : t3[r4] = e5(r4));
          for (let e6 of this.attributes) {
            let t4 = this.$$g_p(e6.name);
            t4 in this.$$d || (this.$$d[t4] = nh(t4, e6.value, this.$$p_d, "toProp"));
          }
          for (let e6 in this.$$p_d) !(e6 in this.$$d) && this[e6] !== void 0 && (this.$$d[e6] = this[e6], delete this[e6]);
          this.$$c = // node_modules/svelte/src/legacy/legacy-client.js
          (function(e6) {
            return new eh(e6);
          })({
            component: this.$$ctor,
            target: this.$$shadowRoot || this,
            props: {
              ...this.$$d,
              $$slots: t3,
              $$host: this
            }
          }), this.$$me = (function(e6) {
            _i.ensure();
            let t4 = ma(64 | C2, e6);
            return () => {
              co(t4);
            };
          })(() => {
            to(() => {
              this.$$r = true;
              for (let e6 of rt(this.$$c)) {
                if (!this.$$p_d[e6]?.reflect) continue;
                this.$$d[e6] = this.$$c[e6];
                let t4 = nh(e6, this.$$d[e6], this.$$p_d, "toAttribute");
                t4 == null ? this.removeAttribute(this.$$p_d[e6].attribute || e6) : this.setAttribute(this.$$p_d[e6].attribute || e6, t4);
              }
              this.$$r = false;
            });
          });
          for (let e6 in this.$$l) for (let t4 of this.$$l[e6]) {
            let n5 = this.$$c.$on(e6, t4);
            this.$$l_u.set(t4, n5);
          }
          this.$$l = {};
        }
      }
      attributeChangedCallback(e5, t3, n4) {
        this.$$r || (e5 = this.$$g_p(e5), this.$$d[e5] = nh(e5, n4, this.$$p_d, "toProp"), this.$$c?.$set({ [e5]: this.$$d[e5] }));
      }
      disconnectedCallback() {
        this.$$cn = false, Promise.resolve().then(() => {
          !this.$$cn && this.$$c && (this.$$c.$destroy(), this.$$me(), this.$$c = void 0);
        });
      }
      $$g_p(e5) {
        return rt(this.$$p_d).find((t3) => this.$$p_d[t3].attribute === e5 || !this.$$p_d[t3].attribute && t3.toLowerCase() === e5) || e5;
      }
    });
    rh = /* @__PURE__ */ n2('<button type="button" class="link svelte-18p3b7d"> <i class="svelte-18p3b7d"> </i></button>');
    ih = /* @__PURE__ */ n2('<p class="quiet svelte-18p3b7d"> </p>');
    ah = /* @__PURE__ */ n2('<p class="problem svelte-18p3b7d" role="alert"> </p>');
    oh = /* @__PURE__ */ n2('<button type="button" class="svelte-18p3b7d">Cancel</button>');
    sh = /* @__PURE__ */ n2('<form class="svelte-18p3b7d"><p class="svelte-18p3b7d">Open this app\u2019s project in Errata, add a device, and paste the connection code.</p> <label class="svelte-18p3b7d"><span class="svelte-18p3b7d">Connection code</span> <input required="" autocomplete="off" spellcheck="false" placeholder="https://\u2026/connect#ed_\u2026" class="svelte-18p3b7d"/></label> <!> <!> <footer class="svelte-18p3b7d"><!> <button class="primary svelte-18p3b7d"> </button></footer></form>');
    ch = /* @__PURE__ */ n2('<label class="svelte-18p3b7d"><input type="radio" name="kind" class="svelte-18p3b7d"/><span class="svelte-18p3b7d"> </span></label>');
    lh = /* @__PURE__ */ n2('<li class="svelte-18p3b7d"><span class="svelte-18p3b7d"> </span> <label class="check svelte-18p3b7d"><input type="checkbox" class="svelte-18p3b7d"/> Share with project</label> <button type="button" class="link svelte-18p3b7d">Remove<i class="svelte-18p3b7d"> </i></button></li>');
    uh = /* @__PURE__ */ n2('<ul class="svelte-18p3b7d"></ul>');
    dh = /* @__PURE__ */ n2('<form class="svelte-18p3b7d"><div class="kinds svelte-18p3b7d" role="radiogroup" aria-label="Kind"></div> <textarea required="" rows="4" maxlength="100000" aria-label="Note" placeholder="Describe the bug or idea" class="svelte-18p3b7d"></textarea> <!> <!> <footer class="svelte-18p3b7d"><label class="button svelte-18p3b7d">Attach files <input type="file" multiple="" class="svelte-18p3b7d"/></label> <button class="primary svelte-18p3b7d">Send note</button></footer> <p class="quiet svelte-18p3b7d"> <button type="button" class="link svelte-18p3b7d" aria-label="Change connection">Change</button></p></form>');
    fh = /* @__PURE__ */ n2('<li class="svelte-18p3b7d"><div class="svelte-18p3b7d"><span class="svelte-18p3b7d"> </span> <span class="quiet svelte-18p3b7d"> <!></span> <span class="quiet svelte-18p3b7d"> </span></div> <button type="button"> </button></li>');
    ph = /* @__PURE__ */ n2('<button type="button" class="primary svelte-18p3b7d">Connect again</button>');
    mh = /* @__PURE__ */ n2('<button type="button" class="primary svelte-18p3b7d"> </button>');
    hh = /* @__PURE__ */ n2('<div class="result svelte-18p3b7d"><p class="svelte-18p3b7d"> </p> <ul class="pending svelte-18p3b7d"></ul> <!> <footer class="svelte-18p3b7d"><button type="button" class="svelte-18p3b7d">Back</button> <!></footer></div>');
    gh = /* @__PURE__ */ n2('<p class="svelte-18p3b7d">Sending\u2026 You can close this. It will finish in the background.</p>');
    _h = /* @__PURE__ */ n2('<p class="sent svelte-18p3b7d"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" class="svelte-18p3b7d"><path pathLength="1" d="M5 13l4.500 4.500L19 7.500" class="svelte-18p3b7d"></path></svg> Sent</p>');
    eg = /* @__PURE__ */ n2('<p class="svelte-18p3b7d"> </p> <p class="problem svelte-18p3b7d"> </p> <footer class="svelte-18p3b7d"><button type="button">Connect again</button> <button type="button">Close</button></footer>', 1);
    tg = /* @__PURE__ */ n2('<div class="result svelte-18p3b7d" role="status"><!></div>');
    ng = /* @__PURE__ */ n2('<dialog aria-labelledby="title"><header class="svelte-18p3b7d"><h1 id="title" class="svelte-18p3b7d"> </h1> <!> <button type="button" class="close svelte-18p3b7d" aria-label="Close"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" class="svelte-18p3b7d"><path d="M6 6l12 12M18 6L6 18" class="svelte-18p3b7d"></path></svg></button></header> <!></dialog>');
    rg = {
      hash: "svelte-18p3b7d",
      code: ":host {all:initial;}dialog.svelte-18p3b7d {--paper: light-dark(#ffffff, #1a1a1c);--raised: light-dark(#e9e9e6, #38383d);--line: light-dark(#d8d8d4, #36363b);--ink: light-dark(#1c1c1e, #fafaf8);--graphite: light-dark(#65656b, #a9a9af);--accent: #e0322a;--on-accent: #ffffff;--red: light-dark(#c4261d, #ff8078);--rim: light-dark(transparent, #36363b); /* The shadow is lost on dark pages. */--shift: 0 0.5rem;box-sizing:border-box;width:100%;max-width:28rem;max-height:calc(100dvh - 1.5rem);padding:1rem 1.25rem 1.25rem;overflow-y:auto;border:1px solid var(--rim);border-radius:14px;background:var(--paper);box-shadow:0 12px 48px rgb(0 0 0 / 0.3);color:var(--ink);color-scheme:light dark;font:400 16px/1.45 system-ui, sans-serif;}dialog.svelte-18p3b7d::backdrop {background:rgb(0 0 0 / 0.5);}\n\n	@media (prefers-reduced-motion: no-preference) {dialog.svelte-18p3b7d {\n			animation: svelte-18p3b7d-grow 0.24s cubic-bezier(0.25, 0.8, 0.3, 1);}dialog.svelte-18p3b7d::backdrop {\n			animation: svelte-18p3b7d-appear 0.24s ease-out;}dialog.closing.svelte-18p3b7d {\n			animation: svelte-18p3b7d-shrink 0.13s ease-in forwards;}dialog.closing.svelte-18p3b7d::backdrop {\n			animation: svelte-18p3b7d-vanish 0.13s ease-in forwards;}button.svelte-18p3b7d,\n		.button.svelte-18p3b7d,\n		.kinds.svelte-18p3b7d span:where(.svelte-18p3b7d) {transition:background-color 0.12s,\n				color 0.12s,\n				opacity 0.12s,\n				scale 0.12s;}button.svelte-18p3b7d:active:not(:disabled, .link),\n		.button.svelte-18p3b7d:active,\n		.kinds.svelte-18p3b7d label:where(.svelte-18p3b7d):active span:where(.svelte-18p3b7d) {scale:0.96;}\n\n		/* Still counts as pressed at the very edge, which has just moved inwards. */button.svelte-18p3b7d:active::after,\n		.button.svelte-18p3b7d:active::after {position:absolute;inset:calc(-3% - 1px);content:'';}\n\n		/* The tick is written, rather than just being there. */.sent.svelte-18p3b7d path:where(.svelte-18p3b7d) {stroke-dasharray:1;\n			animation: svelte-18p3b7d-write 0.3s 0.05s ease-out backwards;}\n	}\n\n	@keyframes svelte-18p3b7d-grow {\n		from {\n			opacity: 0;\n			scale: 0.92;\n			translate: var(--shift);\n		}\n	}\n\n	@keyframes svelte-18p3b7d-shrink {\n		to {\n			opacity: 0;\n			scale: 0.92;\n			translate: var(--shift);\n		}\n	}\n\n	@keyframes svelte-18p3b7d-appear {\n		from {\n			opacity: 0;\n		}\n	}\n\n	@keyframes svelte-18p3b7d-vanish {\n		to {\n			opacity: 0;\n		}\n	}\n\n	@keyframes svelte-18p3b7d-write {\n		from {\n			stroke-dashoffset: 1;\n		}\n	}dialog.dragging.svelte-18p3b7d {outline:3px dashed var(--ink);outline-offset:-8px;}header.svelte-18p3b7d,\n	footer.svelte-18p3b7d {display:flex;align-items:center;justify-content:space-between;gap:0.6rem;}header.svelte-18p3b7d {margin-bottom:0.6rem;}h1.svelte-18p3b7d,\n	p.svelte-18p3b7d,\n	ul.svelte-18p3b7d {padding:0;margin:0;}h1.svelte-18p3b7d {margin-right:auto;font-size:1.125rem;font-weight:600;}form.svelte-18p3b7d,\n	.result.svelte-18p3b7d {display:grid;gap:0.85rem;}footer.svelte-18p3b7d {flex-wrap:wrap;}footer.svelte-18p3b7d > .primary:where(.svelte-18p3b7d) {margin-left:auto;}button.svelte-18p3b7d,\n	input.svelte-18p3b7d,\n	textarea.svelte-18p3b7d {box-sizing:border-box;color:inherit;font:inherit;}button.svelte-18p3b7d,\n	.button.svelte-18p3b7d {position:relative;display:inline-flex;align-items:center;justify-content:center;min-height:2.75rem;padding:0 1rem;border:1px solid var(--line);border-radius:8px;background:none;font-weight:500;cursor:pointer;}button.svelte-18p3b7d:hover,\n	.button.svelte-18p3b7d:hover {background:color-mix(in oklab, transparent, var(--ink) 7%);}.primary.svelte-18p3b7d {border-color:transparent;background:var(--accent);color:var(--on-accent);}.primary.svelte-18p3b7d:hover {background:color-mix(in oklab, var(--accent), black 12%);}button.svelte-18p3b7d:disabled {opacity:0.55;cursor:default;}.close.svelte-18p3b7d {width:2.75rem;padding:0;margin:-0.35rem -0.75rem -0.35rem 0;border-color:transparent;}svg.svelte-18p3b7d {fill:none;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round;stroke-width:2.25;}.svelte-18p3b7d:focus-visible,\n	.button.svelte-18p3b7d:focus-within,\n	.kinds.svelte-18p3b7d label:where(.svelte-18p3b7d):focus-within {outline:2px solid var(--ink);outline-offset:2px;}input.svelte-18p3b7d:not([type]):focus-visible,\n	textarea.svelte-18p3b7d:focus-visible {outline-offset:-1px;}form.svelte-18p3b7d > label:where(.svelte-18p3b7d):not(.check) {display:grid;gap:0.3rem;font-weight:600;}input.svelte-18p3b7d:not([type]),\n	textarea.svelte-18p3b7d {width:100%;min-height:2.75rem;padding:0.55rem 0.75rem;border:1px solid var(--line);border-radius:8px;background:none;font-weight:400;resize:vertical;}textarea.svelte-18p3b7d {display:block;max-height:40dvh;field-sizing:content;min-height:6.5rem;}.svelte-18p3b7d::placeholder {color:var(--graphite);opacity:1;}input[type='file'].svelte-18p3b7d,\n	.kinds.svelte-18p3b7d input:where(.svelte-18p3b7d),\n	i.svelte-18p3b7d {position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);}.kinds.svelte-18p3b7d {display:grid;grid-template-columns:repeat(3, 1fr);padding:3px;border:1px solid var(--line);border-radius:10px;}.kinds.svelte-18p3b7d label:where(.svelte-18p3b7d) {position:relative;border-radius:7px;cursor:pointer;}.kinds.svelte-18p3b7d span:where(.svelte-18p3b7d) {display:grid;place-items:center;min-height:2.375rem;border-radius:7px;color:var(--graphite);}.kinds.svelte-18p3b7d input:where(.svelte-18p3b7d):checked + span:where(.svelte-18p3b7d) {background:var(--raised);color:var(--ink);font-weight:600;}\n\n	/* High contrast modes take the shade away. */\n	@media (forced-colors: active) {.kinds.svelte-18p3b7d input:where(.svelte-18p3b7d):checked + span:where(.svelte-18p3b7d) {border:2px solid Highlight;}\n	}.check.svelte-18p3b7d {display:grid;grid-template-columns:auto 1fr;align-items:center;gap:0.5rem 0.6rem;min-height:1.75rem;cursor:pointer;}.check.svelte-18p3b7d input:where(.svelte-18p3b7d) {width:1.125rem;height:1.125rem;margin:0;accent-color:var(--accent);}ul.svelte-18p3b7d {list-style:none;}li.svelte-18p3b7d {display:flex;align-items:center;justify-content:space-between;gap:0.75rem;}.pending.svelte-18p3b7d {display:grid;gap:0.6rem;}li.svelte-18p3b7d div:where(.svelte-18p3b7d) {display:grid;min-width:0;}li.svelte-18p3b7d span:where(.svelte-18p3b7d) {overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}.pending.svelte-18p3b7d span:where(.svelte-18p3b7d) {display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow-wrap:anywhere;white-space:normal;}.link.svelte-18p3b7d {flex:none;min-height:2rem;padding:0;border:0;font-weight:400;text-decoration:underline;text-underline-offset:0.25em;}button.link.svelte-18p3b7d:hover {background:none;}.quiet.svelte-18p3b7d {color:var(--graphite);font-size:0.875rem;}.problem.svelte-18p3b7d,\n	.danger.svelte-18p3b7d {color:var(--red);}.sent.svelte-18p3b7d {display:flex;align-items:center;gap:0.5rem;font-weight:600;}\n\n	@media (max-width: 30rem) {dialog.svelte-18p3b7d {--shift: 0 2.5rem;max-width:100%;padding-bottom:calc(1.25rem + env(safe-area-inset-bottom));margin:auto 0 0;border-width:1px 0 0;border-radius:14px 14px 0 0;transform-origin:bottom;}\n	}"
    };
    (function(e5) {
      for (var t3 = 0; t3 < e5.length; t3++) tf.add(e5[t3]);
      for (var n4 of nf) n4(e5);
    })([
      "click",
      "input",
      "keydown",
      "change"
    ]), (function(e5, t3, n4, r4, i2, a2) {
      let o3 = class extends th {
        constructor() {
          super(e5, n4, i2), this.$$p_d = t3;
        }
        static get observedAttributes() {
          return rt(t3).map((e6) => (t3[e6].attribute || e6).toLowerCase());
        }
      };
      return rt(t3).forEach((e6) => {
        it(o3.prototype, e6, {
          get() {
            return this.$$c && e6 in this.$$c ? this.$$c[e6] : this.$$d[e6];
          },
          set(n5) {
            n5 = nh(e6, n5, t3), this.$$d[e6] = n5;
            var r5 = this.$$c;
            r5 && (at(r5, e6)?.get ? r5[e6] = n5 : r5.$set({ [e6]: n5 }));
          }
        });
      }), r4.forEach((e6) => {
        it(o3.prototype, e6, { get() {
          return this.$$c?.[e6];
        } });
      }), e5.element = o3, o3;
    })(ig, {
      capture: {},
      onclosed: {}
    }, [], [], { mode: "open" });
    ag = "errata-dialog";
  }
});

// ../../../node_modules/errata-sdk/dist/index.js
var dist_exports = {};
__export(dist_exports, {
  configure: () => s2,
  disconnect: () => d2,
  isConnected: () => u2,
  isEnabled: () => c2,
  open: () => f2,
  setEnabled: () => n3
});
function s2(a2) {
  e4 = a2;
}
function n3(a2) {
  r(a2), a2 && m2();
}
async function f2(a2 = {}) {
  if (n() && !o2) {
    o2 = true;
    try {
      m2();
      let t3 = {
        app: e4,
        createdAt: Date.now(),
        screen: a2.screen ?? location.href,
        attachments: [...a2.attachments ?? []]
      }, { showDialog: l2 } = await Promise.resolve().then(() => (init_dialog(), dialog_exports));
      await l2(t3);
    } finally {
      o2 = false;
    }
  }
}
function m2() {
  r3 || (r3 = true, k(), setTimeout(() => void Promise.resolve().then(() => (init_dialog(), dialog_exports)).catch(() => {
  }), 1e3));
}
var e4, o2, c2, u2, d2, r3;
var init_dist = __esm({
  "../../../node_modules/errata-sdk/dist/index.js"() {
    init_define_SLICK_CHANGELOG();
    init_send();
    e4 = {};
    o2 = false;
    c2 = () => n();
    u2 = () => c() !== null;
    d2 = () => u(null, null);
    r3 = false;
    n() && m2();
  }
});

// index.tsx
var index_exports = {};
__export(index_exports, {
  default: () => Errata
});
module.exports = __toCommonJS(index_exports);
init_define_SLICK_CHANGELOG();
var import_slick = require("$slick");

// client.ts
init_define_SLICK_CHANGELOG();
function clientInfo(loader, manager = globalThis.__slickPluginManager, page = document.documentElement.dataset) {
  const plugins = manager?.info?.() ?? [];
  const errors = plugins.flatMap(({ id: id3, startError, runtimeError }) => {
    const error = startError || runtimeError;
    return error ? [[id3, error]] : [];
  });
  return {
    client: `Slick ${manager?.bridge?.loaderVersion ?? ""}`.trim(),
    loader,
    slackBuild: page.buildNumber,
    slackCommit: page.versionHash,
    plugins: plugins.filter(({ running }) => running).map(({ id: id3 }) => id3),
    pluginErrors: Object.fromEntries(errors)
  };
}

// meta.ts
init_define_SLICK_CHANGELOG();
var id = "Errata";
var pluginName = "Errata";
var description = "Press Alt+Shift+F (Option+Shift+F on Mac) to write a bug or idea about Slack or your plugins and send it to your Errata server.";
var category = "app";
var defaultEnabled = false;
var settings = {};

// index.tsx
var PANEL_CSS = `
.slick-errata-panel { display: flex; flex-direction: column; gap: 12px; padding: 14px 16px; }
.slick-errata-panel p { margin: 0; color: var(--dt_color-content-sec, #9a9a9a); font-size: 13px; }
.slick-errata-buttons { display: flex; gap: 8px; }
`;
var Errata = class extends import_slick.SlickPlugin {
  static requiredAPIs = ["elements"];
  static id = id;
  static pluginName = pluginName;
  static description = description;
  static category = category;
  static defaultEnabled = defaultEnabled;
  static settings = settings;
  async start() {
    const sdk = await Promise.resolve().then(() => (init_dist(), dist_exports));
    sdk.configure({ version: clientInfo(this.api.loader).client });
    sdk.setEnabled(true);
    this.api.setStyle(PANEL_CSS, "panel");
    this.api.settings.panel(() => /* @__PURE__ */ React.createElement(this.Panel, { sdk }));
    const onKeyDown = (event) => {
      if (event.code !== "KeyF" || !event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) void this.writeNote(sdk);
    };
    window.addEventListener("keydown", onKeyDown, { capture: true, signal: this.api.signal });
  }
  stop() {
    document.querySelector("errata-dialog")?.shadowRoot?.querySelector("dialog")?.close();
  }
  /** Asks for a connection code first if there's none yet. Resolves once the form is closed. */
  writeNote(sdk) {
    const info = JSON.stringify(clientInfo(this.api.loader), null, 2);
    return sdk.open({ attachments: [new File([info], "slack-client.json", { type: "application/json" })] });
  }
  Panel = ({ sdk }) => {
    const { Button } = this.api.elements;
    const [connected, setConnected] = React.useState(sdk.isConnected);
    const refresh = () => setConnected(sdk.isConnected());
    return /* @__PURE__ */ React.createElement("div", { className: "slick-errata-panel" }, /* @__PURE__ */ React.createElement("p", null, connected ? "Press Alt+Shift+F (Option+Shift+F on Mac) anywhere in Slack to write a note." : "Create a project for Slack in your Errata dashboard, click Add device, then paste the connection code here."), /* @__PURE__ */ React.createElement("div", { className: "slick-errata-buttons" }, /* @__PURE__ */ React.createElement(
      Button,
      {
        type: connected ? "outline" : "primary",
        size: "small",
        onClick: () => void this.writeNote(sdk).then(refresh)
      },
      connected ? "Write a note" : "Connect"
    ), connected && /* @__PURE__ */ React.createElement(
      Button,
      {
        type: "outline",
        size: "small",
        onClick: () => {
          sdk.disconnect();
          refresh();
        }
      },
      "Disconnect"
    )));
  };
};
return module.exports.default;
});

//# sourceURL=slick:///plugins/Errata.user.js
