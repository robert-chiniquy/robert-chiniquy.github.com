const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const test = require("node:test");

test("rays stop scheduling in hidden tabs and refresh color after theme changes", () => {
  const observers = {};
  const listeners = {};
  const timers = new Map();
  let nextTimer = 0;
  let styleReads = 0;
  let draws = 0;
  const gl = new Proxy({}, {
    get(_, name) {
      if (name === "getShaderParameter" || name === "getProgramParameter") return () => true;
      if (name === "drawArrays") return () => { draws++; };
      return () => ({});
    }
  });
  const root = { hasAttribute() { return true; } };
  const canvas = { setAttribute() {}, getContext() { return gl; } };
  const document = {
    documentElement: root,
    hidden: false,
    body: { prepend() {} },
    createElement() { return canvas; },
    addEventListener(name, callback) { listeners[name] = callback; }
  };
  class MutationObserver {
    constructor(callback) { this.callback = callback; }
    observe(_, options) { observers[options.attributeFilter[0]] = this.callback; }
  }
  const context = {
    document, MutationObserver, Float32Array, Date, Math,
    window: { devicePixelRatio: 1, innerWidth: 800, innerHeight: 600 },
    getComputedStyle() { styleReads++; return { backgroundColor: "rgb(5, 5, 5)" }; },
    setTimeout(callback) { const id = ++nextTimer; timers.set(id, callback); return id; },
    clearTimeout(id) { timers.delete(id); }
  };
  vm.runInNewContext(fs.readFileSync("js/rays.js", "utf8"), context);
  assert.equal(draws, 1);
  assert.equal(styleReads, 1);
  function nextFrame() {
    const [id, callback] = timers.entries().next().value;
    timers.delete(id);
    callback();
  }
  nextFrame();
  assert.equal(styleReads, 1);
  observers["data-theme"]();
  nextFrame();
  assert.equal(styleReads, 2);
  document.hidden = true;
  listeners.visibilitychange();
  assert.equal(timers.size, 0);
  document.hidden = false;
  listeners.visibilitychange();
  assert.equal(draws, 4);
  assert.equal(timers.size, 1);
});
