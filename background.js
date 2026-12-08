importScripts("tools.js", "snapshot.js", "colour-picker.js", "form-fill.js", "layout-outline.js", "crosshair.js");

const snapshotsInProgress = new Set();
const colourPickersInProgress = new Set();
const popupsInProgress = new Map();

async function setDisplayMode(mode) {
  const { displayMode = "panel" } = await chrome.storage.local.get("displayMode");
  await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: mode === "panel" });
  try {
    await chrome.storage.local.set({ displayMode: mode });
  } catch (error) {
    try {
      await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: displayMode !== "popup" });
    } catch (restoreError) {
      console.error("Could not restore toolbar behavior", restoreError);
    }
    throw error;
  }
}

async function openPopupWindow(tabId, rememberMode = false) {
  if (typeof tabId !== "number") throw new Error("Invalid target tab.");
  if (popupsInProgress.has(tabId)) return popupsInProgress.get(tabId);
  const transition = createOrFocusPopup(tabId, rememberMode);
  popupsInProgress.set(tabId, transition);
  try {
    await transition;
  } finally {
    popupsInProgress.delete(tabId);
  }
}

async function createOrFocusPopup(tabId, rememberMode) {
  await chrome.tabs.get(tabId);
  const url = `${chrome.runtime.getURL("popup.html")}?tabId=${tabId}`;
  const windows = await chrome.windows.getAll({ populate: true, windowTypes: ["popup"] });
  let popupWindow = windows.find(window => window.tabs?.some(tab => tab.url === url));
  const created = !popupWindow;
  if (created) {
    const { popupBounds } = await chrome.storage.local.get("popupBounds");
    const bounds = { width: 420, height: 950 };
    if (popupBounds) Object.assign(bounds, popupBounds);
    popupWindow = await chrome.windows.create({ url, type: "popup", ...bounds });
  }
  if (typeof popupWindow?.id !== "number") throw new Error("Popup window was not created.");

  if (rememberMode) {
    try {
      await setDisplayMode("popup");
    } catch (error) {
      if (created) {
        await chrome.windows.remove(popupWindow.id).catch(closeError =>
          console.warn("Could not close popup after saving mode failed", closeError));
      }
      throw error;
    }
  }

  // Closing the panel destroys its document, so finish the transition here.
  await chrome.sidePanel.setOptions({ tabId, enabled: false });
  await chrome.sidePanel.setOptions({ tabId, enabled: true });
  await chrome.windows.update(popupWindow.id, { focused: true });
}

let boundsSaveTimer;
chrome.windows.onBoundsChanged.addListener(changed => {
  if (changed.type !== "popup" || changed.state !== "normal") return;
  clearTimeout(boundsSaveTimer);
  boundsSaveTimer = setTimeout(async () => {
    try {
      const current = await chrome.windows.get(changed.id, { populate: true });
      const popupUrl = chrome.runtime.getURL("popup.html");
      if (current.state !== "normal" || !current.tabs?.some(tab => tab.url?.startsWith(popupUrl))) return;
      const { left, top, width, height } = current;
      await chrome.storage.local.set({ popupBounds: { left, top, width, height } });
    } catch (error) {
      console.warn("Could not save popup position", error);
    }
  }, 300);
});

async function reportPopupError(tabId, error) {
  console.warn("Could not open popup", error);
  const detail = error.message || String(error);
  await Promise.allSettled([
    chrome.action.setBadgeText({ tabId, text: "!" }),
    chrome.action.setBadgeBackgroundColor({ tabId, color: "#742F14" }),
    chrome.action.setTitle({ tabId, title: `Popup failed: ${detail}` }),
  ]);
}

// Captures requested by the injected picker after scrolling or resizing.
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'devtoolkit-capture-colour') {
    async function capture() {
      const tab = sender.tab;
      if (!tab?.id || sender.frameId !== 0) throw new Error('Invalid picker tab');
      const { toolkitEnabled = true } = await chrome.storage.local.get('toolkitEnabled');
      if (!toolkitEnabled) throw new Error('DevToolkit is disabled');
      const [active] = await chrome.tabs.query({ active: true, windowId: tab.windowId });
      if (active?.id !== tab.id) throw new Error('Picker tab is not active');
      const screenshot = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
      const [current] = await chrome.tabs.query({ active: true, windowId: tab.windowId });
      if (current?.id !== tab.id || current.url !== active.url) throw new Error('Page changed during capture');
      return { ok: true, screenshot };
    }
    void capture().then(sendResponse, error => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message?.type === "devtoolkit-open-popup") {
    void initialized.then(() => openPopupWindow(message.tabId, true)).then(
      () => sendResponse({ ok: true }),
      async error => {
        await reportPopupError(message.tabId, error);
        sendResponse({ ok: false, error: error.message || String(error) });
      }
    );
    return true;
  }

  if (message?.type === "devtoolkit-use-panel") {
    void initialized.then(() => setDisplayMode("panel")).then(
      () => sendResponse({ ok: true }),
      error => {
        console.warn("Could not save side panel mode", error);
        sendResponse({ ok: false, error: error.message || String(error) });
      }
    );
    return true;
  }
});

chrome.action.onClicked.addListener(tab => {
  void initialized.then(async () => {
    const { displayMode = "panel" } = await chrome.storage.local.get("displayMode");
    if (displayMode !== "popup") throw new Error("Side panel mode is not ready. Try again.");
    await openPopupWindow(tab.id);
  }).catch(error => reportPopupError(tab.id, error));
});

// The worker receives commands even when no sidebar document exists.
chrome.commands.onCommand.addListener((command, tab) => {
  if (!["snapshot-dom", "colour-picker", "layout-outline"].includes(command)) return;
  const mode = "preview";
  const run = tabId => command === "colour-picker"
    ? runColourPickerShortcut(tabId)
    : command === "layout-outline" ? runLayoutOutlineShortcut(tabId)
    : runSnapshotShortcut(tabId, mode);
  if (typeof tab?.id === "number") {
    void run(tab.id);
  } else {
    void chrome.tabs.query({ active: true, lastFocusedWindow: true })
      .then(([activeTab]) => {
        if (typeof activeTab?.id === "number") return run(activeTab.id);
      }).catch((error) => console.warn("Could not find shortcut target", error));
  }
});

async function dismissOtherTools(tabId, keep = "") {
  try {
    await chrome.scripting.executeScript({ target: { tabId }, func: dismissPageTools, args: [keep] });
  } catch (error) {
    console.warn("Could not close the previous tool", error);
  }
}

async function runLayoutOutlineShortcut(tabId) {
  try {
    const { toolkitEnabled = true } = await chrome.storage.local.get("toolkitEnabled");
    if (!toolkitEnabled) return;
    await dismissOtherTools(tabId, "outline");
    const [result] = await chrome.scripting.executeScript({ target: { tabId }, func: toggleLayoutOutline });
    if (!result?.result?.ok) throw new Error("The page could not toggle outlines.");
    await chrome.action.setBadgeText({ tabId, text: "" });
    await chrome.action.setTitle({ tabId, title: "DevToolkit" });
  } catch (error) {
    console.warn("Could not run Layout Outline shortcut", error);
    await Promise.allSettled([
      chrome.action.setBadgeText({ tabId, text: "!" }),
      chrome.action.setBadgeBackgroundColor({ tabId, color: "#742F14" }),
      chrome.action.setTitle({ tabId, title: `Layout Outline failed: ${error.message || String(error)}` }),
    ]);
  }
}

async function runColourPickerShortcut(tabId) {
  if (colourPickersInProgress.has(tabId)) return;
  colourPickersInProgress.add(tabId);
  try {
    const { toolkitEnabled = true } = await chrome.storage.local.get("toolkitEnabled");
    if (!toolkitEnabled) return;
    const tab = await chrome.tabs.get(tabId);
    const [activeTab] = await chrome.tabs.query({ active: true, windowId: tab.windowId });
    if (activeTab?.id !== tabId) return;
    await dismissOtherTools(tabId);
    // Do not replace a picker already opened from the panel or another worker.
    const [existing] = await chrome.scripting.executeScript({
      target: { tabId },
      func: () => !!document.querySelector('[data-devtoolkit-picker]'),
    });
    if (existing?.result) return;
    const screenshot = await chrome.tabs.captureVisibleTab(tab.windowId, { format: "png" });
    const [currentTab] = await chrome.tabs.query({ active: true, windowId: tab.windowId });
    if (currentTab?.id !== tabId || currentTab.url !== tab.url) return;
    const state = await chrome.storage.local.get({ toolkitEnabled: true });
    if (!state.toolkitEnabled) return;
    const [result] = await chrome.scripting.executeScript({
      target: { tabId }, func: pickPageColour, args: [screenshot],
    });
    if (!result?.result?.ok) throw new Error(result?.result?.error || "Colour picker could not start.");
    await chrome.action.setBadgeText({ tabId, text: "" });
    await chrome.action.setTitle({ tabId, title: "DevToolkit" });
  } catch (error) {
    console.warn("Could not run colour picker shortcut", error);
    await Promise.allSettled([
      chrome.action.setBadgeText({ tabId, text: "!" }),
      chrome.action.setBadgeBackgroundColor({ tabId, color: "#742F14" }),
      chrome.action.setTitle({ tabId, title: `Colour picker failed: ${error.message || String(error)}` }),
    ]);
  } finally {
    colourPickersInProgress.delete(tabId);
  }
}

async function runSnapshotShortcut(tabId, mode = "preview") {
  if (snapshotsInProgress.has(tabId)) return;
  snapshotsInProgress.add(tabId);
  try {
    const { toolkitEnabled = true } = await chrome.storage.local.get("toolkitEnabled");
    if (!toolkitEnabled) return;
    await dismissOtherTools(tabId);
    // The keyboard command grants activeTab access.
    const results = await chrome.scripting.executeScript({
      target: { tabId },
      func: snapshotDOM,
      args: [mode],
    });
    const result = results?.[0]?.result;
    if (!result?.ok) throw new Error(result?.error || "The page did not return a snapshot result.");
    if (mode === "download") {
      if (typeof result.html !== "string") throw new Error("Snapshot HTML is missing.");
      const { toolkitEnabled = true } = await chrome.storage.local.get("toolkitEnabled");
      if (!toolkitEnabled) return;
      await chrome.downloads.download({
        url: `data:text/html;charset=utf-8,${encodeURIComponent(result.html)}`,
        filename: result.filename,
        conflictAction: "uniquify",
      });
    }
    await chrome.action.setBadgeText({ tabId, text: "" });
    await chrome.action.setTitle({ tabId, title: "DevToolkit" });
  } catch (error) {
    console.warn("Could not run snapshot shortcut", error);
    // Surface errors without forcing the panel open.
    await Promise.allSettled([
      chrome.action.setBadgeText({ tabId, text: "!" }),
      chrome.action.setBadgeBackgroundColor({ tabId, color: "#742F14" }),
      chrome.action.setTitle({ tabId, title: `Snapshot failed: ${error.message || String(error)}` }),
    ]);
  } finally {
    snapshotsInProgress.delete(tabId);
  }
}

// Give every tab its own panel instance. Chrome manages the actual toggle,
// including closing through its built-in X, without a stale open/closed flag.
async function configureTab(tabId) {
  try {
    await chrome.sidePanel.setOptions({
      tabId,
      path: "devtoolkit.html",
      enabled: true,
    });
  } catch (error) {
    // A tab can disappear while its panel is being configured.
    console.warn("Could not configure side panel for tab", tabId, error);
  }
}

chrome.tabs.onCreated.addListener((tab) => {
  if (typeof tab.id === "number") void configureTab(tab.id);
});

chrome.tabs.onReplaced.addListener((addedTabId) => {
  void configureTab(addedTabId);
});

async function initialize() {
  const { displayMode = "panel" } = await chrome.storage.local.get("displayMode");
  await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: displayMode !== "popup" });
  const tabs = await chrome.tabs.query({});
  await Promise.all(tabs.map((tab) => configureTab(tab.id)));
}

// Runs on installation and whenever Chrome starts the service worker.
const initialized = initialize();
void initialized.catch((error) => console.error("Side panel setup failed", error));
