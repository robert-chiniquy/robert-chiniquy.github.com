const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const test = require("node:test");

test("Space scrolls and motion changes stop and restore rays", () => {
  const attributes = new Set();
  const listeners = {};
  const media = {};
  function query(name) {
    return media[name] ||= {
      matches: false,
      addEventListener(type, callback) { this[type] = callback; }
    };
  }
  const root = {
    setAttribute(name) { attributes.add(name); },
    removeAttribute(name) { attributes.delete(name); },
    hasAttribute(name) { return attributes.has(name); },
    getAttribute() { return null; }
  };
  const document = {
    documentElement: root,
    addEventListener(type, callback) { listeners[type] = callback; }
  };
  const localStorage = { getItem() { return null; }, setItem() {} };
  vm.runInNewContext(fs.readFileSync("js/keys.js", "utf8"), {
    document, localStorage, window: { matchMedia: query }
  });
  let prevented = false;
  listeners.keydown({ key: " ", target: { tagName: "BODY" }, preventDefault() { prevented = true; } });
  assert.equal(prevented, false);
  assert.equal(attributes.has("data-rays"), true);
  const motion = query("(prefers-reduced-motion: reduce), (pointer: coarse)");
  motion.change({ matches: true });
  assert.equal(attributes.has("data-rays"), false);
  motion.change({ matches: false });
  assert.equal(attributes.has("data-rays"), true);
  listeners.keydown({ key: "r", target: { tagName: "BODY" } });
  motion.change({ matches: true });
  motion.change({ matches: false });
  assert.equal(attributes.has("data-rays"), false);
});
