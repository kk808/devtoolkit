# DevToolkit Display Modes Comparison

## Side Panel Mode vs Popup Window Mode

### Side Panel Mode (Default)

```
┌─────────────────────────────────────────────────────────┐
│ Chrome Browser Window                                   │
│ ┌───────────────────────────────────────┬───────────────┐
│ │                                       │ DevToolkit    │
│ │        Webpage Content                │ Panel (420px) │
│ │                                       │               │
│ │  Normal browser viewport is           │ • Snapshot    │
│ │  squeezed to accommodate the          │ • Outline     │
│ │  side panel (available width          │ • Colour      │
│ │  reduced ~400px)                      │ • Form Fill   │
│ │                                       │ • Crosshair   │
│ │                                       │ • URL Parser  │
│ │                                       │ • Download    │
│ │                                       └───────────────┘
│ └───────────────────────────────────────┘
└─────────────────────────────────────────────────────────┘

Pros:
✓ Always visible alongside webpage
✓ No extra window management
✓ Single click to toggle
✓ Chrome manages visibility

Cons:
✗ Reduces webpage viewport
✗ Not ideal for full-page captures
✗ Fixed position (Chrome determined)
✗ Takes up screen real estate
```

### Popup Window Mode

```
┌─────────────────────────────────────────────────────────┐
│ Chrome Browser Window                                   │
│ ┌───────────────────────────────────────────────────────┐
│ │                                                       │
│ │        Webpage Content (Full Width)                   │
│ │                                                       │
│ │  Complete viewport utilization                        │
│ │  Side panel automatically closed                      │
│ │  Perfect for responsive testing                       │ ┌──────────────┐
│ │  Ideal for full-page captures                         │ │DevToolkit    │
│ │                                                       │ │Popup (420x950)
│ │                                                       │ │              │
│ │                                                       │ │• Snapshot    │
│ │                                                       │ │• Outline     │
│ │                                                       │ │• Colour      │
│ │                                                       │ │• Form Fill   │
│ │                                                       │ │• Crosshair   │
│ │                                                       │ │• URL Parser  │
│ │                                                       │ │• Download    │
│ │                                                       │ │              │
│ │                                                       │ │  (Floating   │
│ │                                                       │ │   Window)    │
│ │                                                       │ └──────────────┘
│ │                                                       │
│ └───────────────────────────────────────────────────────┘
└─────────────────────────────────────────────────────────┘

Pros:
✓ No webpage obstruction
✓ Full viewport for webpage
✓ Floating, positionable window
✓ Perfect for full-screen captures
✓ Side panel auto-closes on open
✓ Flexible positioning

Cons:
✗ Extra window to manage
✗ Takes up separate screen space
✗ Need to open/close manually
✗ May obscure other windows
✗ Panel disabled while popup open
```

## Usage Decision Tree

```
                 Need DevToolkit?
                     /    \
                   Yes      No
                   /
        What's your use case?

        ├─ Quick tool access while reading?
        │  └→ Use SIDE PANEL ✓
        │     (Always there, quick toggle)
        │
        ├─ Capturing full-page screenshots?
        │  └→ Use POPUP WINDOW ✓
        │     (Auto-closes panel, full viewport)
        │
        ├─ Testing responsive breakpoints?
        │  └→ Use POPUP WINDOW ✓
        │     (Full viewport width, clean workspace)
        │
        ├─ Comparing multiple tools?
        │  └→ Use the popup header button to return to the panel
        │     (Use one tool at a time, full space for each)
        │
        ├─ Mobile/tablet viewport testing?
        │  └→ Use POPUP WINDOW ✓
        │     (Separate window won't interfere with breakpoints)
        │
        └─ Just browsing and need quick access?
           └→ Use SIDE PANEL ✓
              (Minimal setup, always ready, one click toggle)
```

## Workflow Examples

### Example 1: Capturing a Product Page

**Goal**: Get clean screenshot of full product page

**Side Panel Mode** (Not ideal):
1. Open side panel → takes up 400px of webpage width
2. Product layout squished/responsive breakpoint changes
3. Take Snapshot DOM → includes panel in viewport
4. Result: Page doesn't look as expected

**Popup Window Mode** (Better):
1. Click mode toggle → popup opens in separate window
2. Webpage displays at full width
3. Layout renders correctly
4. Take Snapshot DOM from popup → captures full original layout
5. Result: Clean screenshot matches what users see

### Example 2: Sampling Colors from Design

**Goal**: Pick accurate hex colors from various UI elements

**Side Panel Mode**:
1. Open side panel
2. Click Colour Picker
3. Clicking changes viewport width/responsive behavior
4. Colors may shift due to media query breakpoint changes

**Popup Window Mode**:
1. Click mode toggle → popup opens
2. Click Colour Picker in popup
3. Webpage stays at full width
4. Media queries don't re-trigger
5. Colors accurately sampled

### Example 3: Multi-Step Testing

**Goal**: Check URL parsing, fill forms, verify layout

**Side Panel Only** (Workflow):
1. Open side panel → URL Parser
2. Close → Layout Outline
3. Close → Form Fill
4. Constant toggling between tools

**Side Panel + Popup** (Better workflow):
1. Keep side panel open with URL Parser
2. Open popup with Form Fill
3. Can see both tool results simultaneously
4. No toggling needed
5. More efficient workflow

## Technical Comparison

| Aspect | Side Panel | Popup |
|--------|-----------|-------|
| **Window Type** | Native Chrome side panel | Floating popup window |
| **Position** | Right side (Chrome-managed) | Flexible (user-positioned) |
| **Size** | ~420px wide × 100vh tall | 420px × 950px, subject to screen size |
| **Resizable** | No | No (Chrome popup fixed) |
| **Multiple per tab** | 1 (auto-close on click) | 1 (auto-close on new open) |
| **Multiple per window** | Unlimited tabs | Unlimited tabs |
| **Keyboard shortcut** | None (panel mode) | None (opens from panel) |
| **API Used** | `chrome.sidePanel` | `chrome.windows` |
| **Affects viewport** | Yes (reduces width) | No (separate window) |
| **Remembers position** | Yes (Chrome) | No (Chrome default) |

## Keyboard Shortcuts

Both modes support the same keyboard shortcuts:

| Shortcut | Function |
|----------|----------|
| **Alt+1** | Snapshot DOM (works in panel, popup, or background) |
| **Alt+2** | Layout Outline (works in panel, popup, or background) |
| **Alt+3** | Colour Picker (works in panel, popup, or background) |
| **Esc** | Close URL Parser overlay (from panel/popup) |

## Tips & Tricks

### Pro Tips

1. **Dual Setup**: Keep side panel open with one tool, popup open with another
2. **Full-Screen**: Use popup on secondary monitor for unobstructed capture
3. **Responsive Testing**: Popup prevents viewport changes from side panel
4. **Quick Access**: Side panel is always one click away
5. **Comparison**: Compare URLs from popup with page in full viewport

### Common Workflows

**Daily Use (Side Panel)**:
- Quick colour checking
- Fast URL parsing
- Responsive testing (use popup for detailed capture)

**Deep Work (Popup)**:
- Full-page captures
- Detailed colour sampling
- Multiple sequential snapshots

**Complex Tasks (Both)**:
- Leave URL parser in panel
- Use popup for form filling
- Never need to close/reopen tools

## Performance Notes

- **Side Panel**: Minimal overhead, always loaded
- **Popup**: Creates new window context, negligible performance impact
- **Memory**: Both use ~2-3MB each
- **Tool Execution**: Identical across both modes
- **No lag**: Window creation is instant (<100ms)

## Accessibility Notes

- Mode toggle button is keyboard accessible
- Both modes support screen readers
- Theme toggle works in both modes
- Enable/disable toggle syncs across modes
- All keyboard shortcuts work in both modes

## Migration Guide

### From Only Side Panel to Popup Mode

1. **Learn**: Side panel is default, popup is optional
2. **Try**: Click mode toggle to explore popup
3. **Choose**: Use whichever fits your workflow
4. **Combine**: Try using both simultaneously
5. **Switch**: Easy to toggle back and forth

No data loss, no settings changes needed. Everything is fully reversible.

## Browser Compatibility

| Browser | Side Panel | Popup | Min Version |
|---------|-----------|-------|-------------|
| Chrome | ✓ | ✓ | 116+ |
| Chromium | ✓ | ✓ | 116+ |
| Edge | ✓ | ✓ | 116+ |
| Firefox | ✗ | ✓ | (MV3 pending) |
| Safari | ✗ | ✗ | (MV3 pending) |

Note: Popup mode is standard `chrome.windows.create()`, so works on any MV3-compatible browser.
