// Popup window mode - shares the same HTML/CSS as panel
// but runs in a separate window context

const snapshotButton = document.getElementById("snapshot-dom");
const downloadButton = document.getElementById("download-page");
const colourButton = document.getElementById("colour-picker");
const urlParserButton = document.getElementById("url-parser");
const formFillButton = document.getElementById("form-fill");
const outlineButton = document.getElementById("layout-outline");
const crosshairButton = document.getElementById("crosshair");
const accessButton = document.getElementById("grant-access");
let pendingAccess = null;
let toolkitEnabled = false;
let toolBusy = false;
let activeUrlParser = null;
let activeColourPickerTabId = null;
const toolkitToggle = document.getElementById("toolkit-toggle");
const toolkitStatus = document.getElementById("toolkit-status");
const themeToggle = document.getElementById("theme-toggle");
const modeToggle = document.getElementById("mode-toggle");

// Get the target tabId from URL parameters
const params = new URLSearchParams(window.location.search);
let targetTabId = parseInt(params.get('tabId'), 10) || null;

modeToggle.addEventListener("click", async () => {
  modeToggle.disabled = true;
  try {
    if (typeof targetTabId !== "number") throw new Error("No target tab found.");
    // Open directly from the click to retain Chrome's required user gesture.
    await chrome.sidePanel.open({ tabId: targetTabId });
    const tab = await chrome.tabs.get(targetTabId);
    await chrome.tabs.update(targetTabId, { active: true });
    await chrome.windows.update(tab.windowId, { focused: true });
    const response = await chrome.runtime.sendMessage({ type: "devtoolkit-use-panel" });
    if (!response?.ok) throw new Error(response?.error || "No response from the extension.");
    window.close();
  } catch (error) {
    console.warn("Could not switch to side panel", error);
    toolkitStatus.textContent = `Could not switch to side panel: ${error.message || String(error)}`;
  } finally {
    modeToggle.disabled = false;
  }
});

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const next = theme === "dark" ? "light" : "dark";
  themeToggle.setAttribute("aria-label", `Switch to ${next} theme`);
  themeToggle.title = `Switch to ${next} theme`;
}

void chrome.storage.local.get({ theme: "light" }).then(({ theme }) => applyTheme(theme === "dark" ? "dark" : "light"));
themeToggle.addEventListener("click", async () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(next);
  try { await chrome.storage.local.set({ theme: next }); }
  catch (error) { console.warn("Could not save theme", error); }
});

chrome.runtime.onMessage.addListener(message => {
  if (message?.type === "devtoolkit-url-parser-closed" &&
      message.instanceToken === activeUrlParser?.instanceToken) {
    activeUrlParser = null;
  }
});

window.addEventListener("keydown", event => {
  if (event.key !== "Escape" || !activeUrlParser) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  const { tabId } = activeUrlParser;
  void chrome.scripting.executeScript({
    target: { tabId },
    func: () => window.dispatchEvent(new Event("devtoolkit-dismiss-url-parser")),
  }).catch(error => console.warn("Could not close URL Parser overlay", error));
}, true);

async function closeActiveUrlParser() {
  if (!activeUrlParser) return;
  const { tabId } = activeUrlParser;
  activeUrlParser = null;
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      func: () => window.dispatchEvent(new Event("devtoolkit-dismiss-url-parser")),
    });
  } catch (error) {
    console.warn("Could not close URL Parser before starting another tool", error);
  }
}

async function closeActiveColourPicker() {
  if (activeColourPickerTabId === null) return;
  const tabId = activeColourPickerTabId;
  activeColourPickerTabId = null;
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      func: () => window.dispatchEvent(new Event("devtoolkit-dismiss-picker")),
    });
  } catch (error) {
    console.warn("Could not close Colour Picker before starting another tool", error);
  }
}

function renderEnabled() {
  toolkitStatus.textContent = toolkitEnabled ? "ON" : "OFF";
  toolkitToggle.setAttribute("aria-checked", String(toolkitEnabled));
  toolkitToggle.title = toolkitEnabled ? "Disable DevToolkit" : "Enable DevToolkit";
  snapshotButton.disabled = !toolkitEnabled || toolBusy;
  accessButton.disabled = !toolkitEnabled || toolBusy;
  downloadButton.disabled = !toolkitEnabled || toolBusy;
  colourButton.disabled = !toolkitEnabled || toolBusy;
  urlParserButton.disabled = !toolkitEnabled || toolBusy;
  formFillButton.disabled = !toolkitEnabled || toolBusy;
  outlineButton.disabled = !toolkitEnabled || toolBusy;
  crosshairButton.disabled = !toolkitEnabled || toolBusy;
  if (!toolkitEnabled) {
    pendingAccess = null;
    accessButton.hidden = true;
    snapshotButton.title = "Tools and shortcuts are disabled.";
  } else if (snapshotButton.title === "Tools and shortcuts are disabled.") {
    snapshotButton.title = "Open a DOM snapshot in a new tab (Alt+1)";
  }
}

void (async () => {
  const { toolkitEnabled: stored } = await chrome.storage.local.get("toolkitEnabled");
  toolkitEnabled = stored !== false;
  renderEnabled();
  
  toolkitToggle.disabled = false;
  toolkitToggle.addEventListener("click", async () => {
    toolkitEnabled = !toolkitEnabled;
    renderEnabled();
    try { await chrome.storage.local.set({ toolkitEnabled }); }
    catch (error) { console.warn("Could not save enabled state", error); }
  });

  if (!targetTabId) {
    toolkitStatus.textContent = "No target tab";
    return;
  }

  snapshotButton.addEventListener("click", async () => {
    if (!toolkitEnabled || toolBusy || !targetTabId) return;
    toolBusy = true; renderEnabled();
    try {
      const { ok, error } = await chrome.runtime.sendMessage({
        type: "devtoolkit-request-snapshot",
        tabId: targetTabId,
      });
      if (!ok) throw new Error(error);
    } catch (error) {
      toolkitStatus.textContent = error?.message || "Snapshot failed";
      setTimeout(renderEnabled, 2000);
    } finally {
      toolBusy = false; renderEnabled();
    }
  });

  downloadButton.addEventListener("click", async () => {
    if (!toolkitEnabled || toolBusy || !targetTabId) return;
    toolBusy = true; renderEnabled();
    try {
      const { ok, error } = await chrome.runtime.sendMessage({
        type: "devtoolkit-request-download",
        tabId: targetTabId,
      });
      if (!ok) throw new Error(error);
    } catch (error) {
      toolkitStatus.textContent = error?.message || "Download failed";
      setTimeout(renderEnabled, 2000);
    } finally {
      toolBusy = false; renderEnabled();
    }
  });

  colourButton.addEventListener("click", async () => {
    if (!toolkitEnabled || toolBusy || !targetTabId) return;
    toolBusy = true; renderEnabled();
    try {
      await closeActiveColourPicker();
      await closeActiveUrlParser();
      activeColourPickerTabId = targetTabId;
      const { ok, error } = await chrome.runtime.sendMessage({
        type: "devtoolkit-request-colour-picker",
        tabId: targetTabId,
      });
      if (!ok) throw new Error(error);
    } catch (error) {
      toolkitStatus.textContent = error?.message || "Colour Picker failed";
      setTimeout(renderEnabled, 2000);
    } finally {
      toolBusy = false; renderEnabled();
    }
  });

  outlineButton.addEventListener("click", async () => {
    if (!toolkitEnabled || toolBusy || !targetTabId) return;
    toolBusy = true; renderEnabled();
    try {
      await closeActiveColourPicker();
      await closeActiveUrlParser();
      const { ok, error } = await chrome.runtime.sendMessage({
        type: "devtoolkit-request-outline",
        tabId: targetTabId,
      });
      if (!ok) throw new Error(error);
      outlineButton.setAttribute("aria-pressed", String(!outlineButton.getAttribute("aria-pressed")));
    } catch (error) {
      toolkitStatus.textContent = error?.message || "Layout Outline failed";
      setTimeout(renderEnabled, 2000);
    } finally {
      toolBusy = false; renderEnabled();
    }
  });

  crosshairButton.addEventListener("click", async () => {
    if (!toolkitEnabled || toolBusy || !targetTabId) return;
    toolBusy = true; renderEnabled();
    try {
      await closeActiveColourPicker();
      await closeActiveUrlParser();
      const { ok, error } = await chrome.runtime.sendMessage({
        type: "devtoolkit-request-crosshair",
        tabId: targetTabId,
      });
      if (!ok) throw new Error(error);
      crosshairButton.setAttribute("aria-pressed", String(!crosshairButton.getAttribute("aria-pressed")));
    } catch (error) {
      toolkitStatus.textContent = error?.message || "Crosshair failed";
      setTimeout(renderEnabled, 2000);
    } finally {
      toolBusy = false; renderEnabled();
    }
  });

  formFillButton.addEventListener("click", async () => {
    if (!toolkitEnabled || toolBusy || !targetTabId) return;
    toolBusy = true; renderEnabled();
    try {
      await closeActiveColourPicker();
      await closeActiveUrlParser();
      const { ok, error } = await chrome.runtime.sendMessage({
        type: "devtoolkit-request-form-fill",
        tabId: targetTabId,
      });
      if (!ok) throw new Error(error);
    } catch (error) {
      toolkitStatus.textContent = error?.message || "Form Fill failed";
      setTimeout(renderEnabled, 2000);
    } finally {
      toolBusy = false; renderEnabled();
    }
  });

  urlParserButton.addEventListener("click", async () => {
    if (!toolkitEnabled || toolBusy || !targetTabId) return;
    toolBusy = true; renderEnabled();
    try {
      await closeActiveColourPicker();
      await closeActiveUrlParser();
      const tab = await chrome.tabs.get(targetTabId);
      activeUrlParser = { tabId: targetTabId, instanceToken: Symbol() };
      const { ok, error } = await chrome.runtime.sendMessage({
        type: "devtoolkit-request-url-parser",
        tabId: targetTabId,
        url: tab.url,
      });
      if (!ok) throw new Error(error);
    } catch (error) {
      toolkitStatus.textContent = error?.message || "URL Parser failed";
      setTimeout(renderEnabled, 2000);
    } finally {
      toolBusy = false; renderEnabled();
    }
  });

  accessButton.addEventListener("click", async () => {
    if (!targetTabId) return;
    try {
      const tab = await chrome.tabs.get(targetTabId);
      const { hostname } = new URL(tab.url);
      accessButton.disabled = true;
      await chrome.permissions.request({
        origins: [`https://${hostname}/*`, `http://${hostname}/*`],
      });
    } catch (error) {
      console.warn("Permission request failed", error);
    } finally {
      accessButton.disabled = false;
    }
  });

  // Check if we have access to the target tab's URL
  void (async () => {
    try {
      const tab = await chrome.tabs.get(targetTabId);
      if (!tab) return;
      
      pendingAccess = null;
      const { canAccess, error } = await chrome.runtime.sendMessage({
        type: "devtoolkit-check-access",
        tabId: targetTabId,
        url: tab.url,
      });
      
      if (!canAccess) {
        pendingAccess = { tabId: targetTabId };
        accessButton.hidden = false;
      }
    } catch (error) {
      console.warn("Could not check access", error);
    }
  })();
})();
