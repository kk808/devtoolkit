# Popup Window Mode - Quick Start Guide

## ⚡ 30 Second Setup

1. Load extension in Chrome (if not already loaded)
2. Click DevToolkit icon → the last selected mode opens (side panel by default)
3. Click the popup button (↗) in the top-right header
4. ✅ Side panel closes and popup window opens!

## 🎯 When to Use Each Mode

| Task | Mode | Why |
|------|------|-----|
| Screenshot entire page | **Popup** | Full viewport, no obstruction, panel auto-closes |
| Test responsive design | **Popup** | Exact breakpoint widths, clean workspace |
| Sample UI colors | **Popup** | Prevents media query re-triggering |
| Quick color check | **Panel** | Always visible, quick access |
| Fill test forms | **Popup** | Cleaner layout, no space taken by panel |
| Browse & check URLs | **Panel** | Minimal setup, one click |

## 🖱️ Mouse Controls

- **Mode toggle button**: Click ↗ in panel header to open popup (panel auto-closes)
- **Close popup**: Click X on the popup window; the toolbar icon reopens popup mode
- **Switch back to panel**: Click the side-panel button in the popup header

## ⌨️ Keyboard Shortcuts

Same in both panel and popup:

```
Alt+1 → Snapshot DOM (capture page)
Alt+2 → Layout Outline (show element outlines)
Alt+3 → Colour Picker (sample colors)
Esc   → Close URL parser overlay (from popup)
```

## 📸 Use Case: Capturing a Full-Page Screenshot

**Problem**: Side panel takes up 400px, reduces webpage width

**Solution**:
1. Click DevToolkit icon → open panel
2. Click mode toggle (↗) → popup opens
3. Click **Snapshot DOM** button
4. New tab opens with clean page capture
5. ✅ Full-width screenshot captured!

## 🎨 Use Case: Sampling UI Colors

**Problem**: Clicking elements changes responsive layout due to viewport width change

**Solution**:
1. Open popup mode
2. Click **Colour Picker**
3. Click pixels on webpage
4. Colors accurately sampled without layout shifts
5. ✅ Accurate hex codes captured!

## ⚙️ Settings in Popup

Both panel and popup share the same settings:

- **Enable/Disable** toggle: Pause all tools
- **Theme** toggle: Switch light/dark mode
- **Allow Access** button: Grant site permissions

Changes in one mode instantly reflect in the other.

## 🔄 Having Both Open

Previously you could have panel AND popup open at the same time. Now when you open popup, the panel automatically closes to give you full screen space. This is better UX for the main use case.

**New workflow**: 
1. Open popup → panel closes
2. Click the side-panel button in the popup → popup closes and panel opens
3. Click the extension icon after closing either mode → the last selected mode opens

**Benefits**:
- Full screen for webpage when using popup
- Cleaner, less cluttered interface
- More intuitive mode switching

## ❌ Closing/Clearing

- **Close popup**: Click X on window
- **Close panel**: Click extension icon (or press Esc in some contexts)
- **Disable tools**: Toggle the Enable switch
- **Close everything**: Disable + close panel/popup

## 🐛 If Something Doesn't Work

### Popup won't open
- Reload extension: `chrome://extensions` → DevToolkit → Reload
- Try opening panel first, then clicking mode toggle

### Tools don't work in popup
- Check if DevToolkit is Enabled (toggle should show "ON")
- Verify you're on a webpage (not Chrome internal page)
- Check browser console (F12) for error messages

### Settings not syncing
- Both should auto-sync via browser storage
- Try reloading extension if out of sync

## 📱 Pro Tips

1. **Responsive Testing**: Use popup for exact viewport dimensions
2. **Dual Monitors**: Panel on one screen, popup content on another
3. **Full-Page Work**: Maximize browser → open popup → position tools separately
4. **Quick Workflow**: Keep panel open, use popup for heavy lifting
5. **Testing Mobile**: Use popup to avoid viewport width interference

## 🎓 More Info

- **User Guide**: See MODES_COMPARISON.md
- **Technical Details**: See POPUP_MODE_FEATURE.md
- **Troubleshooting**: See FEATURE_SUMMARY.md

## ✨ One More Thing

The popup inherits all the same:
- Styling and appearance
- Tool functionality
- Keyboard shortcuts
- Settings and preferences

It's literally the same extension, just in a different window!

---

**Happy tooling! 🚀**
