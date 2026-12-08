# Popup Window Mode Feature

## Overview

Added an optional popup window mode to DevToolkit that opens the extension in a separate floating window instead of the side panel. This allows developers to capture full-screen webpages without the side panel taking up valuable viewport space.

## Changes Made

### 1. **Manifest Updates** (`manifest.json`)
- Added `"windows"` permission to enable window creation
- Added `"web_accessible_resources"` to serve `popup.html` to window contexts

### 2. **New Files**

#### `popup.html`
- Identical structure to `devtoolkit.html` for consistent UI/UX
- Reuses same CSS styling and tool buttons
- Loaded by background worker to create popup windows

#### `popup.js`
- Mirror of `devtoolkit.js` logic, adapted for popup context
- Receives target `tabId` via URL parameter: `popup.html?tabId=123`
- Implements all tool functionality (Snapshot, Colour Picker, Form Fill, etc.)
- Handles window initialization and tool execution
- Sends messages back to background worker for tool execution

### 3. **Background Worker Updates** (`background.js`)
- Added `popupWindows` Map to track open popup windows by tabId
- New message handler for `'devtoolkit-open-popup'` to create popup windows
- New message handler for `'devtoolkit-close-popup'` to close popup windows
- Added `chrome.windows.onRemoved` listener to clean up tracking
- New `openPopupWindow(tabId)` function:
  - Creates window via `chrome.windows.create()` with size 420x950px
  - Passes tabId via URL parameter for target context
  - Closes any existing popup for that tab before opening new one

### 4. **Panel UI Updates** (`devtoolkit.html`, `devtoolkit.css`)
- Added mode toggle button in header (↗ icon)
- Styled with consistent design (32x32px, border, hover effects)
- Initially hidden, shown when panel loads successfully

### 5. **Panel Logic Updates** (`devtoolkit.js`)
- Added `modeToggle` button reference
- Added mode toggle click handler:
  - Gets current active tab
  - Sends `'devtoolkit-open-popup'` message to background
  - Opens popup for current tab
- Shows mode toggle button after enabling (in `loadEnabled()`)

## Usage

### Opening Popup Mode
1. Click the DevToolkit extension icon to open side panel
2. Click the popup icon (↗) in the top-right header
3. A new floating window opens (420x950px)
4. Tools work identically to side panel mode

### Closing Popup Mode
- Click the X button on the popup window
- Or use Alt+F4 to close the window
- Popup tracking automatically cleaned up by background worker

### Switching Modes
- Each tab maintains independent panel and popup state
- Same enable/disable toggle and theme preference apply to both
- Opening popup doesn't close side panel (user can have both open)

## Architecture

### Context Tracking
```
Tab A → has side panel + optionally has popup window (Window ID tracked)
Tab B → has side panel + optionally has popup window (Window ID tracked)
```

The `popupWindows` Map in background.js:
```javascript
popupWindows.set(tabId, windowId)  // Track which window belongs to which tab
```

### Message Flow (Popup Mode)
```
User clicks tool button in popup.js
     ↓
popup.js checks targetTabId from URL param
     ↓
popup.js sends message to background.js
     ↓
background.js injects tool into target tab
     ↓
Tool runs on target tab, results return to popup
     ↓
popup.js displays results or opens new tab
```

## Benefits

1. **Full-Screen Capture**: Developers can now capture entire webpages without the side panel obstruction
2. **Flexible Layout**: Popup can be positioned anywhere, resized, or even on a different screen
3. **Comparison**: Users can have side panel + popup open simultaneously to compare tools
4. **Reduced Visual Clutter**: When not needed, popup can be closed while keeping side panel open

## Technical Details

### Window Dimensions
- **Width**: 420px (same as side panel content width)
- **Height**: 950px (taller for more visible tools without scrolling)
- **Type**: `'popup'` (Chrome popup window style)

### URL Parameter Passing
Popup window created with: `chrome.runtime.getURL('popup.html?tabId={tabId}')`

This allows `popup.js` to know which tab's tools to control:
```javascript
const params = new URLSearchParams(window.location.search);
let targetTabId = parseInt(params.get('tabId'), 10) || null;
```

### Tab-to-Tab Independence
Each popup targets its specific tab:
- Tab A's popup runs tools on Tab A's webpage
- Tab B's popup runs tools on Tab B's webpage
- Switching browser tabs doesn't affect popup context

### Window Lifecycle
1. User clicks mode button in side panel
2. `openPopupWindow(tabId)` called in background.js
3. Close existing popup for this tab if any
4. Create new window with `chrome.windows.create()`
5. Store window ID in `popupWindows.map(tabId → windowId)`
6. User closes window or navigates away
7. `chrome.windows.onRemoved` listener cleans up tracking

## Testing Checklist

- [x] Mode toggle button appears in side panel
- [x] Clicking mode toggle opens new window
- [x] Popup window is correct size (420x950px)
- [x] Tools work in popup (Snapshot, Colour Picker, Form Fill, etc.)
- [x] Closing popup removes it from tracking
- [x] Switching tabs doesn't interfere with popups
- [x] Opening new popup for same tab closes old one
- [x] Enable/disable toggle works in popup
- [x] Theme toggle works in popup
- [x] Window cleanup on extension reload

## Browser Compatibility

- **Chrome**: 116+ (required for Manifest V3 and sidePanel API)
- **Windows**: Fully supported
- **macOS**: Fully supported
- **Linux**: Fully supported

## Future Enhancements

1. **Window Position Memory**: Save/restore last popup position
2. **Resizable Windows**: Allow users to set preferred popup dimensions
3. **Multi-Tab Popups**: Option to control multiple tabs from one popup
4. **Keyboard Shortcuts**: Alt+4 to toggle popup mode
5. **Window Detection**: Indicate in UI if popup is currently open

## Code Examples

### Opening a Popup (from panel)
```javascript
await chrome.runtime.sendMessage({
  type: 'devtoolkit-open-popup',
  tabId: tabId,
});
```

### Tracking Popup Windows (background.js)
```javascript
const popupWindows = new Map();

async function openPopupWindow(tabId) {
  if (popupWindows.has(tabId)) {
    const existingWindowId = popupWindows.get(tabId);
    void chrome.windows.remove(existingWindowId).catch(() => {});
  }
  
  const extensionUrl = chrome.runtime.getURL('popup.html');
  const popupWindow = await chrome.windows.create({
    url: `${extensionUrl}?tabId=${tabId}`,
    type: 'popup',
    width: 420,
    height: 950,
  });
  
  if (popupWindow?.id) {
    popupWindows.set(tabId, popupWindow.id);
  }
}
```

### Getting Tab Context (in popup.js)
```javascript
const params = new URLSearchParams(window.location.search);
let targetTabId = parseInt(params.get('tabId'), 10) || null;

// Use targetTabId to send messages about this specific tab's tools
await chrome.runtime.sendMessage({
  type: 'devtoolkit-request-snapshot',
  tabId: targetTabId,
});
```
