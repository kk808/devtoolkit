const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const root = path.join(__dirname, "..");

function worker(createWindow, state = {}, existingWindows = []) {
  const calls = [];
  let onMessage;
  let onAction;
  const listener = () => ({ addListener() {} });
  const chrome = {
    runtime: {
      getURL: name => `chrome-extension://test/${name}`,
      onMessage: { addListener: fn => { onMessage = fn; } },
    },
    tabs: {
      get: async id => ({ id }),
      query: async () => [],
      onCreated: listener(),
      onReplaced: listener(),
    },
    windows: {
      getAll: async () => existingWindows,
      create: async options => {
        calls.push(["create", options]);
        return createWindow(options);
      },
      remove: async id => { calls.push(["remove", id]); },
      update: async (id, options) => { calls.push(["focus", id, options]); },
      onRemoved: listener(),
      onBoundsChanged: listener(),
    },
    sidePanel: {
      setOptions: async options => { calls.push(["panel", options]); },
      setPanelBehavior: async options => { calls.push(["behavior", options]); },
    },
    storage: { local: {
      get: async key => typeof key === "string" ? { [key]: state[key] } : { ...key, ...state },
      set: async values => { Object.assign(state, values); calls.push(["storage", values]); },
    } },
    commands: { onCommand: listener() },
    action: {
      onClicked: { addListener: fn => { onAction = fn; } },
      setBadgeText: async options => { calls.push(["badge", options]); },
      setBadgeBackgroundColor: async () => {},
      setTitle: async () => {},
    },
  };
  const context = vm.createContext({
    chrome, importScripts() {}, console, URL,
  });
  vm.runInContext(fs.readFileSync(path.join(root, "background.js"), "utf8"), context);
  return {
    calls,
    ready: vm.runInContext("initialized", context),
    click(tabId) { onAction({ id: tabId }); },
    send(message) {
      return new Promise(resolve => {
        assert.equal(onMessage(message, {}, resolve), true);
      });
    },
  };
}

test("creates the popup, closes the panel, and focuses the popup", async () => {
  const state = {};
  const background = worker(async () => ({ id: 8 }), state);
  await background.ready;
  background.calls.length = 0;
  const result = await background.send({ type: "devtoolkit-open-popup", tabId: 42 });
  assert.equal(result.ok, true);
  assert.deepEqual(background.calls.map(call => call[0]), ["create", "behavior", "storage", "panel", "panel", "focus"]);
  assert.equal(state.displayMode, "popup");
  assert.equal(background.calls[1][1].openPanelOnActionClick, false);
  assert.equal(background.calls[0][1].url, "chrome-extension://test/popup.html?tabId=42");
  assert.equal(background.calls[3][1].enabled, false);
  assert.equal(background.calls[4][1].enabled, true);
  assert.equal(background.calls[5][1], 8);
  assert.equal(background.calls[5][2].focused, true);
});

test("opens the popup at its last saved position", async () => {
  const state = { popupBounds: { left: 100, top: 50, width: 500, height: 900 } };
  const background = worker(async () => ({ id: 8 }), state);
  await background.ready;
  background.calls.length = 0;
  await background.send({ type: "devtoolkit-open-popup", tabId: 42 });
  const options = background.calls.find(call => call[0] === "create")[1];
  assert.deepEqual([options.left, options.top, options.width, options.height], [100, 50, 500, 900]);
});

test("reports a creation failure without closing the panel", async () => {
  const background = worker(async () => { throw new Error("Window creation failed"); });
  await background.ready;
  background.calls.length = 0;
  const result = await background.send({ type: "devtoolkit-open-popup", tabId: 42 });
  assert.equal(result.ok, false);
  assert.equal(result.error, "Window creation failed");
  assert.equal(background.calls.some(call => call[0] === "panel"), false);
  assert.equal(background.calls.some(call => call[0] === "badge"), true);
});

test("restores popup preference after worker restart and focuses an existing popup", async () => {
  const state = { displayMode: "popup" };
  const background = worker(async () => { throw new Error("Should reuse popup"); }, state, [
    { id: 8, tabs: [{ url: "chrome-extension://test/popup.html?tabId=42" }] },
  ]);
  await background.ready;
  assert.equal(background.calls[0][1].openPanelOnActionClick, false);
  background.calls.length = 0;
  background.click(42);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(background.calls.some(call => call[0] === "create"), false);
  assert.equal(background.calls.find(call => call[0] === "focus")[1], 8);
});

test("toolbar reopens a closed popup in the remembered mode", async () => {
  const state = { displayMode: "popup" };
  const background = worker(async () => ({ id: 9 }), state);
  await background.ready;
  background.calls.length = 0;
  background.click(42);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(background.calls.find(call => call[0] === "create")[1].url,
    "chrome-extension://test/popup.html?tabId=42");
  assert.equal(background.calls.find(call => call[0] === "focus")[1], 9);
  assert.equal(state.displayMode, "popup");
});

test("returning to the panel saves the preference for reopening", async () => {
  const state = { displayMode: "popup" };
  const background = worker(async () => ({ id: 8 }), state);
  await background.ready;
  background.calls.length = 0;
  assert.equal((await background.send({ type: "devtoolkit-use-panel" })).ok, true);
  assert.equal(state.displayMode, "panel");
  assert.equal(background.calls[0][1].openPanelOnActionClick, true);
  const restarted = worker(async () => ({ id: 8 }), state);
  await restarted.ready;
  assert.equal(restarted.calls[0][1].openPanelOnActionClick, true);
});

test("panel sends the request before it can be closed", async () => {
  const elements = new Map();
  const calls = [];
  const document = {
    documentElement: { dataset: {} },
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, {
        addEventListener(type, fn) { this[type] = fn; },
        setAttribute() {},
      });
      return elements.get(id);
    },
  };
  const chrome = {
    storage: { local: { get: async () => ({ theme: "light" }) } },
    tabs: { query: async () => [{ id: 42 }] },
    runtime: { sendMessage: async message => { calls.push(message); return { ok: true }; } },
    sidePanel: { setOptions: async () => { throw new Error("Panel must not close itself"); } },
  };
  const source = fs.readFileSync(path.join(root, "devtoolkit.js"), "utf8")
    .split("chrome.runtime.onMessage.addListener")[0];
  vm.runInNewContext(source, { chrome, document, console, URLSearchParams, location: { search: "" }, Number });
  await elements.get("mode-toggle").click();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].type, "devtoolkit-open-popup");
  assert.equal(calls[0].tabId, 42);
});

test("popup opens the panel with the click gesture and closes after saving the mode", async () => {
  const elements = new Map();
  const calls = [];
  const document = {
    documentElement: { dataset: {} },
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, {
        addEventListener(type, fn) { this[type] = fn; },
        setAttribute() {},
      });
      return elements.get(id);
    },
  };
  const chrome = {
    storage: { local: { get: async () => ({ theme: "light" }) } },
    sidePanel: { open: async options => { calls.push(["open", options.tabId]); } },
    tabs: {
      get: async id => ({ id, windowId: 7 }),
      update: async () => { calls.push(["activate"]); },
    },
    windows: { update: async () => { calls.push(["focus"]); } },
    runtime: { sendMessage: async () => { calls.push(["save"]); return { ok: true }; } },
  };
  const window = { location: { search: "?tabId=42" }, close: () => { calls.push(["close"]); } };
  const source = fs.readFileSync(path.join(root, "devtoolkit.js"), "utf8")
    .split("chrome.runtime.onMessage.addListener")[0];
  vm.runInNewContext(source, { chrome, document, window, location: window.location, console, URLSearchParams, Number });
  const click = elements.get("mode-toggle").click();
  assert.equal(calls[0][0], "open");
  await click;
  assert.deepEqual(calls.map(call => call[0]), ["open", "activate", "focus", "save", "close"]);
});
