# DevToolkit

DevToolkit is a collection of coding and developer tools in a dependency-free Manifest V3 Chrome extension. Click its toolbar icon to toggle a native side panel alongside the current tab, or switch to popup window mode for full-screen webpage capture. Each tab gets its own panel/popup instance; Chrome manages visibility and the built-in close button.

## Load in Chrome

1. Use Chrome 116 or later and open `chrome://extensions`.
2. Enable **Developer mode**.
3. Click **Load unpacked** and select `D:\kk808\devtoolkit`.
4. Open Chrome's Extensions menu and pin **DevToolkit**.
5. Visit a webpage and click the extension icon to open DevToolkit in its last selected mode.

Chrome controls the native panel's placement. If it appears on the left, open Chrome Settings > Appearance, find the side panel position setting, and choose the right side. Extensions cannot force this preference.

## Display Modes

- **Side Panel** (default): Native Chrome side panel alongside the webpage (~400px wide). Great for general tool access while keeping the webpage partially visible.
- **Popup Window**: Floating window (420x950px, subject to screen size) that opens separately. Perfect for capturing full-screen webpages without obstruction. Click the popup button in the panel header to switch modes; use the corresponding button in the popup to return to the side panel.

DevToolkit remembers the last selected mode across closing and reopening the extension and browser. Clicking the toolbar icon opens the selected mode for the current tab.

## Files

- `manifest.json`: extension metadata; `sidePanel`, `activeTab`, `scripting`, `tabs`, `windows`, and `downloads` permissions; optional website access.
- `background.js`: configures per-tab panels, popup windows, Chrome's built-in toolbar toggle, and keyboard shortcuts.
- `devtoolkit.html` / `devtoolkit.css`: side panel UI.
- `popup.html`: popup window page; it loads the same `devtoolkit.js` and targets the active tab of the window it was opened from (`?tabId=`).
- `devtoolkit.js`: side panel logic.
- `snapshot.js`: self-contained `snapshotDOM()` function injected into the webpage.
- `icons/`: toolbar and extension icons.

No build step, remote assets, or dependencies are needed. The `tabs` permission reads the current URL to identify restricted pages and request access to the correct site.

## DOM snapshot tool

After updating the extension, click Reload on its card at `chrome://extensions`, then open the panel using its toolbar icon on a webpage. Click **Snapshot DOM** to open a copy of the current rendered DOM in a new tab. It removes script elements, inline event handlers, and JavaScript hrefs; preserves input, textarea, and selection state; copies readable CSS; and preserves the original base URL. File input selections cannot be copied. This is a DOM copy, not a pixel-perfect screenshot: canvas, shadow DOM, and nested frame state are not captured. Linked assets still depend on the original site. The function is not a complete HTML sanitizer. If Chrome blocks the new tab, allow popups for the source website and retry.

The tool first tries temporary access from `activeTab`. If website access is missing, click **Allow access** and accept Chrome's permission prompt for that site. The tool then creates the snapshot if the same site and tab are still active. Chrome internal pages and the Chrome Web Store cannot be modified. For local files, enable **Allow access to file URLs** in the extension's details.

After this permission update, reload the extension at `chrome://extensions` and close and reopen the panel. Failures now show the underlying error instead of a generic message.

## Manual verification

### Side Panel Mode
- Click the icon: the panel should open on the right side.
- Click the icon again: the panel should close.
- Close using Chrome's X, then click the icon: it should reopen.
- Open the panel in tab A, switch to a new tab B: B should start with its own closed panel. Open B's panel and return to A to check independent behavior.
- Reload a webpage and restart Chrome, then check the icon toggle again.
- Set Chrome's side panel position to the right and confirm the webpage resizes beside the panel.

### Popup Window Mode
- With the side panel open, click the popup icon (↗) in the header: the side panel should automatically close and a separate window should open in front (420x950px, subject to screen size).
- Close the popup using the X button or Alt+F4, then click the extension icon: the popup should reopen for the current tab.
- Click the side-panel button in the popup header: the popup should close and the panel should open on its target tab.
- Close the panel, then click the extension icon: the panel should reopen. Restart the browser and verify the last selected mode is retained.
- Switch between multiple tabs, opening their popups: each tab should have its own popup window tracked and its own side panel state.
- Close all popups for a tab, then open a new one: it should work correctly.
- **Full-screen capture use case**: Open popup mode (panel closes automatically), maximize or position the webpage, then use Snapshot DOM to capture the full webpage without obstruction.

### Common Tests
- **Enable/Disable toggle**: The switch at the top pauses all tools and respects both side panel and popup modes. Tools remain disabled across mode switches.
- **Press **Alt+1** with the panel open and again with it closed: each press should create one snapshot of the active tab. The shortcut runs in the background worker without opening the panel. Other tabs and windows should not create snapshots.
- **Keyboard shortcuts**: Alt+1 (Snapshot), Alt+2 (Outline), Alt+3 (Colour Picker) work from panel, popup, or no visible UI.
- If Chrome has not assigned the shortcut after reloading, open `chrome://extensions/shortcuts` and assign Alt+1 to DevToolkit's snapshot command.
- If a shortcut fails (for example, on a protected Chrome page), the extension icon shows **!**. Hover over it for the error. A successful shortcut clears the error badge.

API reference: https://developer.chrome.com/docs/extensions/reference/api/sidePanel
API reference: https://developer.chrome.com/docs/extensions/reference/api/windows

### Download Page

Use the **Download Page** button in the panel to download the active page as `page_title_YYYYMMDD_HHMMSS.html`. It no longer has a keyboard shortcut, because Chrome allows at most four suggested shortcuts per extension.

### Colour Picker

The **Hover effects** switch in the on-page picker hint panel defaults to on. Turn it off to keep the pointer off page elements while sampling their non-hover colours. The preference is saved, applies to Alt+3, and can be changed while picking. A transparent picking layer suppresses page-element hover without rewriting stylesheets; mouse-wheel and trackpad scrolling remain available. Escape removes the layer and restores normal interaction.

Click **Colour Picker** or press **Alt+3**, then click a pixel on the captured page view. The shortcut works with the panel open or closed and respects the enable switch. Reload the extension after updating; if needed, assign Alt+3 at `chrome://extensions/shortcuts`.

A swatch and CSS hex value appear beside the selected point. Click either to copy the hex value, or click another pixel to pick again. Scroll to reach more colours: the picker stays active and refreshes the captured view after scrolling or resizing settles. The hint and colour tooltip stay visible while the page scrolls. Press Escape to close; disabling DevToolkit also cancels it. Capture stays local and only includes the visible viewport; the page stays live while screenshots are sampled in a hidden canvas. If access is missing, reopen the panel with the extension toolbar icon on the current site. Chrome internal pages cannot host the picker.

If Colour Picker reports an activeTab/all_urls permission error, click **Allow page capture** and approve Chrome?s optional all-sites access request. This permission is needed by captureVisibleTab when no temporary activeTab grant is available. The picker retries on the same page after approval; screenshots stay local. Reload the extension after updating its manifest.
