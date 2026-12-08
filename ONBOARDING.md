# DevToolkit Onboarding Guide

## 🎯 Project Overview

**DevToolkit** is a Manifest V3 Chrome extension (Chrome 116+) that provides a collection of developer tools in a native side panel. It's dependency-free, requires no build step, and works directly by loading the unpacked extension into Chrome.

The extension adds a toolbar icon that toggles a side panel with various developer utilities. Each browser tab has its own independent panel instance.

## 📁 Project Structure

### Core Files

| File | Purpose |
|------|---------|
| **manifest.json** | Extension metadata, permissions (sidePanel, activeTab, scripting, tabs, storage, downloads), and command definitions |
| **background.js** | Service worker handling per-tab panel management, toolbar toggle, and keyboard shortcuts |
| **devtoolkit.html** | Panel UI structure with buttons for all tools |
| **devtoolkit.js** | Main panel script that initializes tools and handles panel state |
| **devtoolkit.css** | Panel styling and theme support (light/dark) |

### Tool Modules

Each tool is a self-contained JavaScript module that runs in the panel context:

| File | Tool | Description |
|------|------|-------------|
| **snapshot.js** | Snapshot DOM | Copies the rendered DOM to a new tab, removing scripts and event handlers |
| **download-page** | Download Page | Saves the DOM snapshot as an HTML file with sanitized content |
| **colour-picker.js** | Colour Picker | Captures visible viewport and allows clicking to sample hex colors |
| **url-parser.js** | URL Parser | Parses and displays current page URL components and query parameters |
| **form-fill.js** | Form Fill | Auto-fills form fields with sample values for testing |
| **layout-outline.js** | Layout Outline | Outlines all page elements with dashed borders for layout visualization |
| **crosshair.js** | Crosshair | Drops horizontal/vertical guide lines on the page for alignment |
| **tools.js** | Shared utilities | Common functions used by multiple tools |

### Assets

| Folder | Purpose |
|--------|---------|
| **icons/** | Toolbar icons (16px, 32px, 48px, 128px PNG formats) and SVG source |

## 🔑 Key Concepts

### 1. **Manifest V3 (MV3)**
- Modern Chrome extension standard
- Uses service workers instead of background pages
- Requires explicit permissions for all capabilities
- No remote code execution allowed

### 2. **Side Panel API**
- Chrome's native side panel alongside the webpage
- Independent instance per tab
- Controlled by user via toolbar icon
- Chrome manages panel visibility and positioning

### 3. **Permissions Model**
- **sidePanel**: Creates the side panel
- **activeTab**: Temporary access to current tab (expires when user navigates)
- **scripting**: Injects scripts into webpages to run tools
- **tabs**: Reads tab URLs and metadata
- **storage**: Persists settings (theme, enabled state)
- **downloads**: For Download Page feature
- **optional_host_permissions** (`<all_urls>`): Used by tools that need site-specific access (Colour Picker, Snapshot)

### 4. **Keyboard Shortcuts**
Defined in manifest.json and handled by background.js:
- **Alt+1**: Snapshot DOM
- **Alt+2**: Layout Outline
- **Alt+3**: Colour Picker

### 5. **Service Worker Communication**
The panel (devtoolkit.js) and background worker (background.js) communicate via:
- `chrome.runtime.onMessage` - Two-way messaging
- `chrome.storage.local` - Persistent state (enabled toggle, theme)
- `chrome.scripting.executeScript` - Inject code into webpages

## 🛠️ How Tools Work

### Panel vs Popup Mode

**Side Panel Mode** (default):
- Uses Chrome's native side panel alongside the webpage
- Saves screen space when fixed width is acceptable
- Takes up ~400px on the right side

**Popup Window Mode**:
- Opens DevToolkit in a separate floating window (420x950px)
- Ideal for capturing full-screen webpages without obstruction
- Independent window that can be positioned freely
- Click the popup icon (↗) in the side panel header to switch

### Panel-to-Page Communication Flow

```
User clicks button in panel (devtoolkit.js or popup.js)
         ↓
Panel/popup sends message to background.js
         ↓
background.js injects tool script into webpage
         ↓
Tool script (e.g., snapshot.js) runs on the page
         ↓
Tool may send results back to panel/popup via chrome.runtime.sendMessage
         ↓
Results displayed in panel/popup or new tab
```

### Example: Snapshot DOM Tool

1. User clicks "Snapshot DOM" button in panel
2. `devtoolkit.js` checks permissions via background worker
3. If access granted, `snapshot.js` function is injected into the page
4. `snapshotDOM()` captures the DOM, strips scripts/handlers, preserves form state
5. Result opens in a new tab with sanitized HTML

### Example: Colour Picker Tool

1. User clicks "Colour Picker" or presses Alt+3
2. `colour-picker.js` captures the visible viewport as PNG
3. Creates a transparent overlay on the page
4. User clicks to sample pixel color
5. Hex value copied to clipboard and displayed in hint

## 📋 Important Implementation Details

### Storage & Settings

- **toolkitEnabled**: Boolean toggle (persists across restarts)
- **theme**: 'light' or 'dark' (applied to panel via dataset)

Located in `chrome.storage.local`, accessed via:
```javascript
await chrome.storage.local.get({ toolkitEnabled: true })
await chrome.storage.local.set({ theme: 'dark' })
```

### Error Handling

- Tools check if DevToolkit is enabled before running
- Access errors show badges on the extension icon
- Failed shortcuts show "!" badge with hover explanation
- Permission prompts handled gracefully with retry logic

### Restricted Pages

- Chrome internal pages (chrome://, chrome-extension://) cannot be modified
- File URLs require explicit permission: "Allow access to file URLs"
- Chrome Web Store pages are protected

## 🚀 Getting Started

### Load in Chrome

1. Chrome 116 or later
2. Open `chrome://extensions`
3. Enable **Developer mode** (top right)
4. Click **Load unpacked**
5. Select the `D:\kk808\devtoolkit` folder
6. Pin the extension to your toolbar
7. Visit any webpage and click the icon to open the panel

### Development Workflow

1. Make changes to any .js, .css, or .html file
2. Go to `chrome://extensions`
3. Click **Reload** on the DevToolkit card
4. Close and reopen the panel to see changes

### Testing

- **Panel toggle**: Click icon twice (should open/close)
- **Keyboard shortcuts**: Press Alt+1, Alt+2, Alt+3
- **Permission prompts**: Click "Allow access to this site" when needed
- **Tab independence**: Open panel in Tab A, switch to Tab B, verify B has separate state
- **Theme toggle**: Footer button switches light/dark mode
- **Enable toggle**: Top toggle disables all tools

## 📝 Code Patterns

### Reading Current Tab Info

```javascript
const tab = await chrome.tabs.query({ active: true, currentWindow: true });
const url = tab[0].url;
```

### Injecting Code into Page

```javascript
await chrome.scripting.executeScript({
  target: { tabId: tab.id },
  func: myFunction,
  args: [arg1, arg2]
});
```

### Two-Way Messaging

**From panel to background:**
```javascript
const response = await chrome.runtime.sendMessage({
  type: 'my-command',
  data: { ... }
});
```

**From background listener:**
```javascript
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'my-command') {
    sendResponse({ result: 'success' });
  }
});
```

### Storing Settings

```javascript
// Save
await chrome.storage.local.set({ myKey: myValue });

// Load
const { myKey = 'default' } = await chrome.storage.local.get('myKey');
```

## 🔗 Resources

- **Chrome Extensions Docs**: https://developer.chrome.com/docs/extensions/
- **Side Panel API**: https://developer.chrome.com/docs/extensions/reference/api/sidePanel
- **MV3 Migration Guide**: https://developer.chrome.com/docs/extensions/mv3/
- **Chrome DevTools**: Press F12 or right-click → Inspect

## 💡 Tips

- **Debugging panel**: Right-click panel → Inspect to see console
- **Debugging background**: Go to `chrome://extensions`, click "Inspect views" → "service worker"
- **Reload often**: Always reload extension after changes
- **Check permissions**: Some features require site access; look for permission prompts
- **Test locally**: Open `file://` URLs to test with local HTML files
- **Monitor storage**: `chrome.storage.local` persists across reloads but clears with extension uninstall

## 📚 Next Steps

1. **Explore the code**: Start with `devtoolkit.html` to see the UI structure
2. **Understand a tool**: Pick one (e.g., `colour-picker.js`) and read through it
3. **Make a small change**: Update a button label or icon and reload to verify
4. **Add a feature**: Create a new tool following the existing patterns
5. **Test thoroughly**: Use the manual verification checklist from README.md
