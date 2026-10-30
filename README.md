# DevToolkit

DevToolkit is a collection of coding and developer tools in a dependency-free Manifest V3 Chrome extension. Click its toolbar icon to toggle a native side panel alongside the current tab. Each tab gets its own panel instance; Chrome manages visibility and the built-in close button.

## Load in Chrome

1. Use Chrome 116 or later and open `chrome://extensions`.
2. Enable **Developer mode**.
3. Click **Load unpacked** and select `D:\webjet\devtool`.
4. Open Chrome's Extensions menu and pin **DevToolkit**.
5. Visit a webpage and click the extension icon to open the panel. Click again to close it.

Chrome controls the native panel's placement. If it appears on the left, open Chrome Settings > Appearance, find the side panel position setting, and choose the right side. Extensions cannot force this preference.

## Files

- `manifest.json`: extension metadata; `sidePanel`, `activeTab`, `scripting`, and `tabs` permissions; optional website access.
- `background.js`: configures per-tab panels, Chrome's built-in toolbar toggle, and the Snapshot DOM keyboard shortcut.
- `devtoolkit.html` / `devtoolkit.css`: starter panel content and appearance.
- `devtoolkit.js`: runs the panel tools, including the Page Override folder-copy workflow.
- `snapshot.js`: self-contained `snapshotDOM()` function injected into the webpage.
- `icons/`: toolbar and extension icons.

No build step, remote assets, or dependencies are needed. The `tabs` permission reads the current URL to identify restricted pages and request access to the correct site.

## DOM snapshot tool

After updating the extension, click Reload on its card at `chrome://extensions`, then open the panel using its toolbar icon on a webpage. Click **Snapshot DOM** to open a copy of the current rendered DOM in a new tab. It removes script elements, inline event handlers, and JavaScript hrefs; preserves input, textarea, and selection state; copies readable CSS; and preserves the original base URL. File input selections cannot be copied. This is a DOM copy, not a pixel-perfect screenshot: canvas, shadow DOM, and nested frame state are not captured. Linked assets still depend on the original site. The function is not a complete HTML sanitizer. If Chrome blocks the new tab, allow popups for the source website and retry.

The tool first tries temporary access from `activeTab`. If website access is missing, click **Allow access** and accept Chrome's permission prompt for that site. The tool then creates the snapshot if the same site and tab are still active. Chrome internal pages and the Chrome Web Store cannot be modified. For local files, enable **Allow access to file URLs** in the extension's details.

After this permission update, reload the extension at `chrome://extensions` and close and reopen the panel. Failures now show the underlying error instead of a generic message.

## Manual verification

- **Download Page** saves the same DOM snapshot as `page_title_YYYYMMDD_HHMMSS.html`, using the page title and your computer's current local date and time. Titles are lowercased, spaces and unsafe filename characters become underscores, and an empty title falls back to `page`. For example: `webjet_homepage_20260923_071423.html`. It does not open a preview tab. Both tools preserve form values and readable CSS, remove scripts, event handlers, JavaScript URLs, and embedded frames/objects, and add a policy blocking script execution. Images and linked stylesheets still reference the source site; this is not a fully offline archive. Download Page follows the enable toggle and site-access flow. Repeated filenames may receive a browser-added suffix.

- Use the enable switch at the top of the panel to pause DevToolkit. Snapshot DOM and Alt+1 do nothing while disabled, including when the panel is closed. The setting persists across browser restarts and is shared by all panels. Open the panel to re-enable it. This pauses the tools; it does not disable the installed extension in Chrome. Chrome still reserves its assigned keyboard shortcut.

- Press **Alt+1** with the panel open and again with it closed: each press should create one snapshot of the active tab. The shortcut runs in the background worker without opening the panel. Other tabs and windows should not create snapshots.
- If Chrome has not assigned the shortcut after reloading, open `chrome://extensions/shortcuts` and assign **Alt+1** to DevToolkit's snapshot command.
- If a shortcut fails (for example, on a protected Chrome page), the extension icon shows **!**. Hover over it for the error. A successful shortcut clears the error badge.

- Click the icon twice: the panel should open and close.
- Close using Chrome's X, then click the icon: it should reopen.
- Open the panel in tab A, switch to a new tab B: B should start with its own closed panel. Open B's panel and return to A to check independent behavior.
- Reload a webpage and restart Chrome, then check the icon toggle again.
- Set Chrome's side panel position to the right and confirm the webpage resizes beside the panel.

API reference: https://developer.chrome.com/docs/extensions/reference/api/sidePanel

### Download Page

Use the **Download Page** button in the panel to download the active page as `page_title_YYYYMMDD_HHMMSS.html`. It no longer has a keyboard shortcut, because Chrome allows at most four suggested shortcuts per extension.

### Page Override

Use **Page Override** to copy the most recently modified completed file from `longurls` into `Shopping`, then open `http://localhost:8080/<filename>` in the current tab. The first run asks you to choose the source folder (`longurls`), then, on the next click, the destination folder (`Shopping`); Chrome allows only one folder picker per click. Chrome remembers those folder handles for later runs. To choose different folders, Shift+click **Page Override** to clear them, then click again to re-pick. If access is revoked or the extension's stored folder access is unavailable, the button asks you to select the folders again. Chrome requires this explicit folder access; DevToolkit cannot silently access arbitrary paths on your computer.

### Colour Picker

The **Hover effects** switch in the on-page picker hint panel defaults to on. Turn it off to keep the pointer off page elements while sampling their non-hover colours. The preference is saved, applies to Alt+3, and can be changed while picking. A transparent picking layer suppresses page-element hover without rewriting stylesheets; mouse-wheel and trackpad scrolling remain available. Escape removes the layer and restores normal interaction.

Click **Colour Picker** or press **Alt+3**, then click a pixel on the captured page view. The shortcut works with the panel open or closed and respects the enable switch. Reload the extension after updating; if needed, assign Alt+3 at `chrome://extensions/shortcuts`.

A swatch and CSS hex value appear beside the selected point. Click either to copy the hex value, or click another pixel to pick again. Scroll to reach more colours: the picker stays active and refreshes the captured view after scrolling or resizing settles. The hint and colour tooltip stay visible while the page scrolls. Press Escape to close; disabling DevToolkit also cancels it. Capture stays local and only includes the visible viewport; the page stays live while screenshots are sampled in a hidden canvas. If access is missing, reopen the panel with the extension toolbar icon on the current site. Chrome internal pages cannot host the picker.

If Colour Picker reports an activeTab/all_urls permission error, click **Allow page capture** and approve Chrome?s optional all-sites access request. This permission is needed by captureVisibleTab when no temporary activeTab grant is available. The picker retries on the same page after approval; screenshots stay local. Reload the extension after updating its manifest.
