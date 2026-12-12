# Core API

[Back to GUIDE](../GUIDE.md)

Pixelian's shared browser components and services are in `js/core/`. Import public APIs from their owning files. `index.php` loads page scripts such as `privacy.js` and `maintenance.js` directly. Source JSDoc provides complete signatures and options.

## Documentation

| Topic                                                               | Covers                                                                          |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| [Components and services](#components-and-services)                 | Core files and their responsibilities.                                          |
| [Core configuration](#core-configuration)                           | Core version, site schema, and installation identity.                           |
| [Panels, windows, and themes](#panels-windows-and-themes)           | Panel construction, icons, window lifecycle, geometry, and themes.              |
| [Privacy settings](#privacy-settings)                               | Footer indicator, dialog access, appearance saving, and cleanup.                |
| [Taskbar](#taskbar)                                                 | Entries, activation, scrolling, and widgets.                                    |
| [Error dialogs](#error-dialogs)                                     | Panel, overlay, and navigation errors.                                          |
| [Events](#events)                                                   | Subscriptions, window events, theme selections, and startup readiness.          |
| [Shared styles and visual states](#shared-styles-and-visual-states) | Shared controls, state classes, and theme variables.                            |
| [Loader and stylesheets](#loader-and-stylesheets)                   | Loader synchronization and CSS loading.                                         |
| [Site data and pixel patterns](#site-data-and-pixel-patterns)       | Embedded data, fallback behavior, layouts, and decorative canvases.             |
| [JSON placeholders](#json-placeholders)                             | Embedded token maps and dynamic replacement.                                    |
| [HTTP requests](#http-requests)                                     | Same-origin requests, external JSON, timeouts, and errors.                      |
| [HTML and URL safety](#html-and-url-safety)                         | HTML filtering, escaping, and protocol validation.                              |
| [Storage](#storage)                                                 | Installation-scoped keys, appearance choices, JSON, numbers, and rate limiting. |
| [Status polling](#status-polling)                                   | Request intervals, validation, concurrency, and cached fallback.                |
| [Server-Sent Events](#server-sent-events)                           | Subscriptions, event IDs, connection states, and teardown.                      |
| [Redirection](#redirection)                                         | Delayed navigation, cancellation, and refresh protection.                       |
| [Utilities](#utilities)                                             | Dates, countdowns, strings, validation, and general helpers.                    |
| [Version registry](#version-registry)                               | Registration, requirements, and version inspection.                             |

Other references: [Configuration](configuration.md) - [Modules](modules.md) - [Security and accessibility](security-accessibility.md) - [Deployment](deployment.md)

## Components and services

| File in `js/core/` | Responsibility                                                                                          |
| ------------------ | ------------------------------------------------------------------------------------------------------- |
| `api.js`           | Same-origin API requests, external JSON fetching, CSRF handling, and `ApiError`.                        |
| `config.js`        | Core version, name, and site data schema.                                                               |
| `data.js`          | Embedded JSON, cached loading, site data, module data, and placeholder replacement.                     |
| `dates.js`         | Date parsing, validation, formatting, countdowns, and relative time.                                    |
| `email.js`         | Email masking, encoding, and decoding.                                                                  |
| `error.js`         | `ErrorDialog` and navigation error handling.                                                            |
| `events.js`        | Shared `EVENTS` publish/subscribe bus.                                                                  |
| `icons.js`         | Named SVG icons and `renderIcon()`.                                                                     |
| `loader.js`        | Site loader synchronization and stylesheet loading.                                                     |
| `maintenance.js`   | Maintenance status, deadlines, availability checks, and refresh controls.                               |
| `panel.js`         | `Panel` construction, content, headers, icons, and window mounting.                                     |
| `pixels.js`        | Site pattern resolution, grid dimensions, and decorative canvases.                                      |
| `poller.js`        | Validated status polling through `createStatusPoller()`.                                                |
| `privacy.js`       | Footer indicator and privacy dialog, appearance choices, and dialog lifecycle.                          |
| `redirection.js`   | Delayed redirects and refreshes through `scheduleRedirect()`.                                           |
| `registry.js`      | Version registration, requirement checks, and module inspection.                                        |
| `sanitizer.js`     | HTML filtering and escaping for text and attributes.                                                    |
| `security.js`      | URL protocol validation.                                                                                |
| `sse.js`           | `SSEClient` and connection state constants.                                                             |
| `storage.js`       | Installation storage keys, appearance choices, JSON and number storage, key removal, and rate limiting. |
| `strings.js`       | Text formatting, truncation, paragraph splitting, and prefix detection.                                 |
| `taskbar.js`       | `TaskbarManager`, window actions, scrolling, and widget placement.                                      |
| `theme.js`         | `ThemeManager` and `ThemeSelector`.                                                                     |
| `utils.js`         | Timing, seeded randomness, math, DOM, motion, and clipboard helpers.                                    |
| `validation.js`    | Enum normalization and status payload validation.                                                       |
| `window.js`        | `Window`, geometry persistence, and `WINDOW_REGISTRY`.                                                  |

## Core configuration

| Identifier              | Value or source  | Purpose                                                  |
| ----------------------- | ---------------- | -------------------------------------------------------- |
| `CORE_VERSION`          | `3.0.0`          | Core version declared by this development version.       |
| `CORE_CODE_NAME`        | `Pixelian`       | Core name used by the registry.                          |
| `CORE_SITE_DATA_SCHEMA` | `3`              | Required integer `schemaVersion` in `data/site.json`.    |
| `storageId`             | `data/site.json` | Optional stable installation ID generated by `setup.sh`. |

`setup.sh` derives `storageId` from the project name and a random suffix. It preserves an existing valid ID when setup runs again. `index.php` exposes the resulting prefix through `data-storage-prefix` on `<html>`.

For example, an installation with the ID `my-portfolio-8fc41d735ab209e6` uses `pixelian:my-portfolio-8fc41d735ab209e6:`. When an ID is unavailable, PHP supplies a path-based prefix. Keep the generated ID when upgrading or renaming the same site. See [Configuration](configuration.md).

## Panels, windows, and themes

### Panel

Create a `Panel` for shared framed content. Append its root to a visible container before calling `mountWindow()`. The mounted window needs measurable dimensions to center or restore itself.

```js
import { Panel } from '/js/core/panel.js';

const panel = new Panel(
{
    id: 'settings',
    title: 'Settings',
    icon: 'cog',
    showInTaskbar: false
});

const description = document.createElement('p');
description.textContent = 'Settings for this page.';
panel.appendContent(description);

document.querySelector('#module').append(panel.element);
panel.mountWindow();
```

| Option                         | Default                 | Behavior                                                                                        |
| ------------------------------ | ----------------------- | ----------------------------------------------------------------------------------------------- |
| `title`, `icon`                | `""`                    | Header title and named icon or plain-text glyph.                                                |
| `showHeader`                   | `true`                  | Render the panel header.                                                                        |
| `id`                           | `null`                  | Unique window identifier used when storing geometry.                                            |
| `draggable`                    | Automatic               | Enabled by default when the panel has a header and an ID. Explicitly enabling it requires both. |
| `showMinimize`, `showMaximize` | `true`                  | Enable the corresponding controls.                                                              |
| `showInTaskbar`                | Value of `showMinimize` | Include the window in the taskbar.                                                              |
| `persistInTaskbar`             | `false`                 | Retain the taskbar entry after closing.                                                         |
| `taskbarGroup`                 | `null`                  | Optional group descriptor with `id`, `label`, and `icon`.                                       |
| `autoMaximizeMobile`           | `false`                 | Maximize automatically on a supported mobile viewport.                                          |
| `label`                        | Panel title             | Taskbar label.                                                                                  |
| `zIndexBase`                   | `2000`                  | Base stacking tier.                                                                             |
| `minWidth`, `minHeight`        | `260`, `80`             | Minimum resize dimensions in pixels.                                                            |
| `className`                    | `""`                    | Additional panel classes.                                                                       |

| Property or method                          | Behavior                                                                                         |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `element`, `content`                        | Return the panel root and content container.                                                     |
| `hasHeader`, `hasWindow`                    | Report whether the header exists and window behavior is mounted.                                 |
| `window`                                    | Associated `Window` instance or `null`.                                                          |
| `setTitle(text)`                            | Update the header title and mounted window label.                                                |
| `setIcon(icon)`                             | Update the header and pending or mounted window icon. The taskbar reflects mounted icon changes. |
| `appendContent(...nodes)`, `clearContent()` | Append DOM nodes or clear the content container.                                                 |
| `mountWindow()`                             | Attach pending window behavior. Repeated calls preserve the mounted instance.                    |
| `destroy()`                                 | Destroy the associated window and remove the panel.                                              |

### Panel icons

`renderIcon()` renders named core icons. Unknown names fall back to the `pixel` icon.

#### Available icons

`arrow-up`, `behance`, `bitbucket`, `bluesky`, `briefcase`, `calendar`, `chevron-left`, `chevron-right`, `close`, `codepen`, `cog`, `dev`, `discord`, `dribbble`, `envelope`, `facebook`, `github`, `gitlab`, `globe`, `instagram`, `link`, `linkedin`, `location`, `mastodon`, `maximize`, `medium`, `messenger`, `minimize`, `moon`, `newspaper`, `palette`, `phone`, `pinterest`, `pixel`, `reddit`, `restore`, `signal`, `snapchat`, `stackoverflow`, `steam`, `sun`, `system`, `telegram`, `terminal`, `threads`, `tiktok`, `twitch`, `kick`, `user`, `warning`, `whatsapp`, `x`, `youtube`

#### Aliases

| Alias            | Icon            |
| ---------------- | --------------- |
| `dev-to`         | `dev`           |
| `stack-overflow` | `stackoverflow` |
| `x-twitter`      | `x`             |
| `twitter`        | `x`             |
| `email`          | `envelope`      |
| `website`        | `globe`         |
| `map-pin`        | `location`      |

#### Usage

```js
import { renderIcon } from './icons.js';

const el = document.createElement('span');
el.setAttribute('aria-hidden', 'true');
renderIcon(el, 'github');
```

### Window

| Property or method                               | Behavior                                                                                        |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| `isVisible`, `isMinimized`, `isMaximized`        | Report the current presentation. A closed or minimized window is excluded from visible windows. |
| `canMinimize`, `canMaximize`                     | Report which actions are enabled.                                                               |
| `focus()`                                        | Activate a visible window within its stacking tier.                                             |
| `minimize()`, `restore()`, `toggleMinimize()`    | Minimize or restore the window. `restore()` can also reopen a closed window.                    |
| `maximize()`, `unmaximize()`, `toggleMaximize()` | Switch between available bounds and the previous geometry.                                      |
| `saveLayout()`                                   | Save the current geometry when the window is eligible.                                          |
| `close()`                                        | Hide the window, reset its state, and clear its eligible saved geometry.                        |
| `destroy()`                                      | Remove window listeners and unregister the instance.                                            |

#### Geometry persistence

Geometry uses `siteStorageKey('panel:<id>:state')`, with `<id>` replaced by the window ID. The window checks `canSaveAppearance()` before reading or writing saved geometry. Without permission or valid saved geometry, it opens centered.

`saveLayout()` skips transient, minimized, maximized, and closed windows. For a temporary window, set `data-transient` on the panel root before calling `mountWindow()`. This also skips geometry restoration during construction.

### Window registry

| Method on `WINDOW_REGISTRY`  | Behavior                                                                                     |
| ---------------------------- | -------------------------------------------------------------------------------------------- |
| `get(id)`, `has(id)`         | Look up a window or test whether it is registered. `get()` returns `null` for an unknown ID. |
| `getAll()`                   | Return registered window instances.                                                          |
| `getFrontmost()`             | Return the frontmost visible window or `null`.                                               |
| `set(id, win)`, `delete(id)` | Add or remove a registration. `Window` manages its own registration during its lifecycle.    |

Closing, minimizing, or destroying the foreground window restores focus to the next visible window when available. A component with its own return target, such as the privacy dialog, can then restore focus to its trigger.

### Themes

| API                              | Behavior                                                                                                                         |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `ThemeManager.getCurrentSite()`  | Return the active site theme from the document.                                                                                  |
| `ThemeManager.getCurrentPanel()` | Return the shared panel theme applied to `#module`.                                                                              |
| `ThemeManager.saveAppearance()`  | Save the current site theme and, when `#module` exists, the current panel theme. Writes require appearance saving to be enabled. |
| `handleSelection(datasetTheme)`  | Apply a site or panel theme through a `ThemeManager` instance.                                                                   |
| `ThemeSelector`                  | Mount the selector at its configured `target` and `position`. Defaults are `header` and `first`.                                 |
| `ThemeSelector.destroy()`        | Remove the widget and its listeners.                                                                                             |

Theme changes apply immediately. When saving is enabled, the logical keys `siteTheme` and `panelTheme` are stored under the installation prefix. The early script in `index.php` checks the same prefixed appearance choice before restoring `siteTheme`.

An explicit panel theme selection emits `theme:panel`, including when the selected theme is already active.

## Privacy settings

`index.php` loads `js/core/privacy.js` on normal and maintenance pages. The dialog opens when the visitor activates **Privacy** in the footer.

### Integration

| Element or identifier | Responsibility                                                                   |
| --------------------- | -------------------------------------------------------------------------------- |
| `#privacySettings`    | Footer button. The script reveals it after attaching its click handler.          |
| `#module`             | Preferred mount for the privacy dialog.                                          |
| `#maintenance`        | Dialog mount when `#module` is absent.                                           |
| `core-privacy`        | Window ID used to identify the dialog's close event.                             |
| `#privacyHelp`        | Displays the message for the current saving state and receives focus on opening. |
| `data-transient`      | Prevents the dialog from saving or restoring its window geometry.                |

`css/panel.css` provides the shared window frame and buttons. `css/privacy.css` styles the footer label and dialog content. See [Privacy settings](configuration.md#privacy-settings) for message configuration.

### Footer indicator

On page load, the footer button receives `.core-highlight` if the visitor has no saved appearance choice. Opening the dialog clears the highlight for the current page. If the visitor closes the dialog without choosing, the highlight can return on the next page load. An explicit on or off choice suppresses the highlight on later visits.

The script also updates the indicator when the dialog closes and on the browser's `storage` and `pageshow` events.

### Dialog lifecycle

The dialog uses a non-modal `Panel` with the `cog` icon. Other windows and page controls remain interactive.

| Action                                                | Behavior                                                                                                                  |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Open **Privacy**                                      | Show the current saving state, clear the footer highlight, and focus `#privacyHelp`.                                      |
| Activate **Privacy** while the dialog is open         | Focus the existing dialog and its message.                                                                                |
| Choose **Turn on saving** or **Keep saving**          | Call `setAppearanceSaving(true)`, save the current themes, and save eligible window layouts.                              |
| Choose **Keep saving off** or **Turn off and delete** | Call `setAppearanceSaving(false)` to remember the off choice and remove this installation's saved appearance preferences. |
| Close the dialog or press `Escape` inside it          | Preserve the current choice and return focus to the footer button.                                                        |

If the storage update fails, the dialog stays open and displays an error. Closing the dialog removes its window event subscription and destroys the panel.

## Taskbar

`TaskbarManager` mounts in `.taskbar` by default. Its default `slotOrder` is `['buttons', 'widgets']`.

| Property     | Purpose                                            |
| ------------ | -------------------------------------------------- |
| `container`  | Root taskbar element.                              |
| `buttonSlot` | Window entries and directional scrolling controls. |
| `widgetSlot` | Independent controls such as `ThemeSelector`.      |

### Window controls

| Taskbar action                                         | Result                                                     |
| ------------------------------------------------------ | ---------------------------------------------------------- |
| Select a visible background window                     | Focus the window within its stacking tier.                 |
| Select the foreground window with minimization enabled | Minimize the window.                                       |
| Select a minimized window                              | Restore and focus the window.                              |
| Select the retained entry of a closed window           | Reopen and focus the window.                               |
| Select a visible window with minimization disabled     | Focus the window.                                          |
| Select an entry's close control                        | Close the window independently of its main taskbar button. |

The taskbar tracks window events, updates labels and icons, and scrolls opened or restored entries into view. Long labels are truncated visually and retain their full title. Horizontal overflow stays inside the scroll area.

### Window groups

Pass the optional `taskbarGroup` property to a `Panel` or `Window` to group related taskbar entries. Windows sharing the same group ID combine into a single taskbar button when at least two eligible entries exist.

The default value is `null`, which disables grouping.

| Property | Type   | Default   | Behavior                                                            |
| -------- | ------ | --------- | ------------------------------------------------------------------- |
| `id`     | String | Required  | Nonempty group identifier. Missing or invalid IDs disable grouping. |
| `label`  | String | Group ID  | Display label for the group button and popup.                       |
| `icon`   | String | `"pixel"` | Named icon or text glyph for the group button.                      |

Example panel configuration:

```js
const panel = new Panel(
{
    id: 'document-1',
    title: 'Document 1',
    icon: 'briefcase',
    draggable: true,
    showInTaskbar: true,
    taskbarGroup:
    {
        id: 'documents',
        label: 'Documents',
        icon: 'briefcase'
    }
});
```

Use a unique window ID for each window and a shared group ID for related windows. Group descriptors are captured during window creation. The first registered member determines the group label and icon until all its entries have been removed.

Use consistent descriptors for windows sharing the same group ID.

### Group controls

| Taskbar action or condition          | Result                                                       |
| ------------------------------------ | ------------------------------------------------------------ |
| One entry belongs to a group         | Display the individual window entry.                         |
| Two or more entries share a group ID | Display a group button with the member count.                |
| Select a group button                | Open its window selection popup.                             |
| Select an expanded group button      | Dismiss the popup.                                           |
| Select a visible group member        | Focus the window without minimizing it.                      |
| Select a minimized group member      | Restore and focus the window.                                |
| Select a closed persistent member    | Reopen and focus the window.                                 |
| Select a member's close control      | Close only that window and update the group when applicable. |
| Select **Close all**                 | Close all visible and minimized members of the group.        |
| One member remains                   | Restore its individual taskbar entry.                        |
| No members remain                    | Remove the group.                                            |

Group members retain their individual labels, icons, states, and close controls. Minimized windows and closed persistent windows remain in their groups.

The **Close all** control closes visible and minimized members without affecting other groups. Closed persistent entries remain available for reopening. The control is hidden when all members are closed.

The popup preserves window registration order and scrolls vertically when its contents exceed the available height. Its position and dimensions adapt to the viewport and taskbar position.

Only one group popup can be open at a time. Selecting a window or another group, clicking outside, or moving keyboard focus outside dismisses the current popup.

### Group states

Group buttons reflect the combined state of their members without changing individual window states.

| State          | Condition                                           |
| -------------- | --------------------------------------------------- |
| `is-open`      | At least one member is visible.                     |
| `is-focused`   | A member is the frontmost visible window.           |
| `is-minimized` | No member is visible and at least one is minimized. |
| `is-closed`    | All remaining members are closed and persistent.    |
| `is-expanded`  | The group popup is open.                            |

The `is-focused` and `is-expanded` states can coexist with other applicable states.

### Keyboard and accessibility

Taskbar entries, group buttons, and individual and group close controls use native buttons. Group buttons expose their label, member count, and expanded state to assistive technology. The foreground window and its group use `aria-current` to indicate the active window.

Opening a group moves keyboard focus to its foreground member or the first registered member when none is in the foreground.

Press `Escape` to dismiss the popup and return focus to the group button. Use `Tab` and `Shift+Tab` to navigate member controls and the **Close all** button. Moving past either end of the popup returns focus to the group button.

When a group dissolves, keyboard focus transfers to the remaining entry if focus was within the group.

Destroying the taskbar removes group popups and releases their event listeners.

## Error dialogs

`ErrorDialog` supports `panel`, `overlay`, or a custom renderer. The default mode is `panel`, the default target is `#module`, and the default panel ID is `error-dialog`.

| API                           | Behavior                                                                              |
| ----------------------------- | ------------------------------------------------------------------------------------- |
| `dialog.show(title, message)` | Load required styles, dismiss the previous built-in presentation, and show the error. |
| `dialog.hide()`               | Dismiss the built-in presentation and remove its `Escape` listener.                   |
| `showUrlErrorDialog()`        | Display a recognized navigation error.                                                |
| `stripUrlErrorParam()`        | Remove the recognized error query parameter from the URL.                             |

The panel renderer uses a close-only shared window with a warning icon. The overlay renderer uses alert-dialog semantics. The privacy dialog reuses the shared panel frame and uses a settings icon.

## Events

Import `EVENTS` from `events.js`. Notifications are synchronous. A throwing listener is logged, and remaining listeners continue to run.

| API                           | Behavior                                                |
| ----------------------------- | ------------------------------------------------------- |
| `EVENTS.on(event, fn)`        | Register a listener and return an unsubscribe function. |
| `EVENTS.off(event, fn)`       | Remove a registered listener.                           |
| `EVENTS.emit(event, payload)` | Notify listeners in registration order.                 |

| Bus event                                | Meaning                                                                          |
| ---------------------------------------- | -------------------------------------------------------------------------------- |
| `window:opened`                          | A window mounted and registered.                                                 |
| `window:focused`                         | A visible window was activated within its stacking tier.                         |
| `window:minimized`, `window:restored`    | A window was minimized or restored.                                              |
| `window:maximized`, `window:unmaximized` | A window entered or left maximized geometry.                                     |
| `window:closed`                          | A window was closed.                                                             |
| `window:renamed`                         | A mounted window's label or icon changed.                                        |
| `window:destroyed`                       | A window was destroyed and unregistered.                                         |
| `theme:panel`                            | An explicit shared panel theme selection occurred. The payload contains `theme`. |

Window payloads include `id`, `label`, `icon`, `taskbarGroup`, `showInTaskbar`, and `persistInTaskbar`. Use `WINDOW_REGISTRY.getFrontmost()` when actual foreground position matters.

The privacy readiness signal is a native browser event on `window`. Listen with `window.addEventListener('privacyReady', handler)`. The persistent readiness flag is available through `document.documentElement.dataset.privacyReady`.

## Shared styles and visual states

### Components and controls

| Selector                                                        | Behavior                                                                                                                                                                                                              |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.sr-only`                                                      | Visually hidden text available to assistive technology.                                                                                                                                                               |
| `.site-dark`, `.site-light`                                     | Apply the site theme.                                                                                                                                                                                                 |
| `.site-dashed-label`, `.site-dashed-divider`                    | Shared dashed labels and dividers.                                                                                                                                                                                    |
| `.panel-dark`, `.panel-light`                                   | Supply panel surfaces, text, accents, and control colors.                                                                                                                                                             |
| `.core-panel`, `.core-panel-content`                            | Shared panel frame and content area.                                                                                                                                                                                  |
| `.core-panel-header`, `.core-panel-title`, `.core-panel-icon`   | Panel title bar, title, and decorative icon.                                                                                                                                                                          |
| `.core-panel-window`                                            | Panel with mounted window behavior.                                                                                                                                                                                   |
| `.core-panel-controls`, `.core-panel-btn`                       | Window title-bar controls.                                                                                                                                                                                            |
| `.core-button`                                                  | Shared text action for buttons and button-style links. Uses a tinted surface, accent hover state, and dashed keyboard focus indicator.                                                                                |
| `.core-highlight`                                               | Shared utility in `css/site.css`. Its `::before` pseudo-element places a pixel to the left of the label. The pixel pulses continuously on a `2.4s` cycle when motion is enabled and stays steady with reduced motion. |
| `.core-privacy-link`                                            | Footer button that opens the privacy dialog and shows a visible keyboard focus outline.                                                                                                                               |
| `.core-privacy-label`                                           | Footer label. Hover and keyboard focus apply an accent glow and a dashed underline beneath the text.                                                                                                                  |
| `.core-privacy`                                                 | Non-modal dialog that uses the shared panel frame and window controls.                                                                                                                                                |
| `.core-privacy-help`                                            | Focusable message for the current saving state. Preserves paragraph breaks in configured text.                                                                                                                        |
| `.core-privacy-error`, `.core-privacy-actions`                  | Storage error message and dialog action group.                                                                                                                                                                        |
| `.core-pixels-canvas`, `.core-pixels-grid`, `.core-pixels-cell` | Decorative canvas, grid, and individual cells. `.is-on` marks a filled cell.                                                                                                                                          |

Use `.core-button` for text actions such as **Decline**, **Allow**, and **Refresh now**. Use a native button for an action and an anchor for navigation. The shared style respects `[hidden]` and disables its transition under reduced motion.

### Window and taskbar states

| Selector                                                             | Meaning                                                                     |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `.core-panel-window.is-dragging`, `.core-panel-window.is-resizing`   | Active pointer operation.                                                   |
| `.core-panel-window.is-minimized`, `.core-panel-window.is-maximized` | Current window presentation.                                                |
| `.core-panel-resize`                                                 | Directional resize handle. Handles are hidden while minimized or maximized. |
| `.taskbar-entry`                                                     | Wrapper for a window entry and its close control.                           |
| `.taskbar-button.is-open`, `.taskbar-button.is-focused`              | Open and foreground window indicators.                                      |
| `.taskbar-button.is-minimized`, `.taskbar-button.is-closed`          | Minimized or closed persistent entry.                                       |
| `.taskbar-close`, `.taskbar-scroll-button`                           | Independent close action and directional scrolling.                         |
| `.core-taskbar-group`, `.core-taskbar-group-button`                  | Group entry and its trigger.                                                |
| `.core-taskbar-group-count`, `.core-taskbar-group-indicator`         | Member count and expansion indicator.                                       |
| `.core-taskbar-group-button.is-expanded`                             | Open group popup state.                                                     |
| `.core-taskbar-group-popup`, `.core-taskbar-group-list`              | Viewport-constrained popup and scrollable window list.                      |
| `.core-taskbar-group-header`, `.core-taskbar-group-heading`          | Popup header, group label, and member count.                                |
| `.core-taskbar-group-close`                                          | Close all visible and minimized group members.                              |

### Theme variables

| Variables                                                                | Purpose                                                           |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| `--fs-ui-lg`, `--fs-ui-md`, `--fs-ui-sm`, `--fs-ui-xs`                   | Shared interface font sizes. `.core-button` uses `--fs-ui-sm`.    |
| `--site-font-family`, `--site-font-size-base`                            | Site typography.                                                  |
| `--site-accent`, `--site-button-focus`                                   | Site accent and keyboard focus color.                             |
| `--site-gap`, `--site-radius-sm`, `--site-radius-md`, `--site-radius-lg` | Shared spacing and radii.                                         |
| `--site-taskbar-popup-bg`, `--site-taskbar-popup-shadow`                 | Shared appearance of taskbar group popups and the theme selector. |
| `--panel-bg`, `--panel-bg-rgb`, `--panel-header-bg`                      | Panel surfaces.                                                   |
| `--panel-text`, `--panel-text-rgb`, `--panel-accent`                     | Panel text, opacity-aware colors, and active accent.              |
| `--panel-btn-border`, `--panel-btn-hover-bg`, `--panel-btn-hover-border` | Panel control borders and hover styling.                          |
| `--panel-shadow`, `--panel-shadow-focus`                                 | Normal and focused window shadows.                                |

## Loader and stylesheets

| API in `loader.js`              | Behavior                                                                       |
| ------------------------------- | ------------------------------------------------------------------------------ |
| `loadCSS(href)`                 | Load a stylesheet for a component or feature.                                  |
| `waitForLoaderHidden(safetyMs)` | Wait for the loader with a safety timeout. The default is `3000` milliseconds. |
| `waitForLoaderGone()`           | Wait until the loader finishes disappearing without a safety timeout.          |

The `hidden` class starts the loader's dismissal. Effects that specifically require the completed fade can use `waitForLoaderGone()`.

## Site data and pixel patterns

| API                    | Behavior                                                                                                   |
| ---------------------- | ---------------------------------------------------------------------------------------------------------- |
| `readInlineData(name)` | Read JSON from `data-{name}`. Missing or malformed embedded JSON returns `null`.                           |
| `urlToInlineId(url)`   | Convert a data URL into an embedded identifier. `/data/example/about.json` maps to `example-about`.        |
| `loadJSON()`           | Load JSON and cache the result for the current page, including failed loads. A failed load returns `null`. |
| `fetchSiteData()`      | Prefer embedded site JSON, then `/data/site.json`, then the built-in fallback.                             |

The application checks schema compatibility after loading site data. A loaded configuration with an incompatible `schemaVersion` produces a configuration error.

### Pixel patterns

| API in `pixels.js`                          | Behavior                                                                                                                        |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `resolveSitePixelPattern(fallback)`         | Resolve site pattern data and its optional column override.                                                                     |
| `computePixelLayout(pattern, overrideCols)` | Calculate `cols` and `rows` for a flat pattern.                                                                                 |
| `createPixelCanvas(name)`                   | Clone a fresh decorative canvas from the named template. Fall back to the default template and return `null` if neither exists. |

`createPixelCanvas()` defaults to `default`. Its returned element uses `.core-pixels-canvas`. Maintenance calls `createPixelCanvas('maintenance')`. See [Pixel patterns](configuration.md#pixel-patterns) for supported formats and layout calculation.

## JSON placeholders

`index.php` resolves tokens before embedding JSON. Built-in tokens take precedence, followed by project-wide and module-specific values. Replacement runs once. Unknown tokens remain unchanged.

### Dynamic JSON replacement

For a fetched or streamed payload, read the applicable embedded map and apply it explicitly:

```js
import 
{
    readInlineData,
    resolveDataPlaceholders
} from '/js/core/data.js';

const placeholders = readInlineData('example-placeholders') || {};
const resolved = resolveDataPlaceholders(payload, placeholders);
```

`resolveDataPlaceholders()` processes string values in parsed data, preserves object keys, and leaves the original input unchanged. API requests, pollers, and SSE clients do not automatically apply placeholder maps.

See [JSON placeholders](configuration.md#json-placeholders) for definitions and scope.

## HTTP requests

### Same-origin requests

| API in `api.js`                 | Behavior                               |
| ------------------------------- | -------------------------------------- |
| `apiGet(path, options)`         | Send a GET request under `/api`.       |
| `apiPost(path, body, options)`  | Send a POST request with a JSON body.  |
| `apiPut(path, body, options)`   | Send a PUT request with a JSON body.   |
| `apiPatch(path, body, options)` | Send a PATCH request with a JSON body. |
| `apiDelete(path, options)`      | Send a DELETE request.                 |

Configure the CSRF meta token for requests that require it. The current core has no cookie-based XSRF fallback.

### External JSON requests

`fetchExternalJSON()` accepts an endpoint URL, headers, and timeout. It does not prepend `/api` or automatically send CSRF or `X-Requested-With` headers.

JSON responses can be parsed when a server omits or mislabels `Content-Type`. Request timeouts cover body reads. A timeout raises an `ApiError` with status `408`. Inspect `status`, `message`, and `body` when handling an API error.

## HTML and URL safety

| API                         | Behavior                                                                      |
| --------------------------- | ----------------------------------------------------------------------------- |
| `DEFAULT_RULES`             | Default HTML sanitizer rules.                                                 |
| `sanitizeHTML(html, rules)` | Filter formatted HTML using the selected rules.                               |
| `escapeHTML(text)`          | Escape text for an HTML text context.                                         |
| `escapeAttr(text)`          | Escape a value for a quoted HTML attribute.                                   |
| `isSafeUrl()`               | Validate URL protocols. The default allowed protocols include HTTP and HTTPS. |

Use `textContent` for plain text. Check URLs before assigning them to DOM properties. Apply separate origin or destination restrictions when the application requires them.

## Storage

`storage.js` provides installation-scoped appearance preferences, general persistence helpers, and timestamp-based rate limiting.

### Installation keys and appearance

| API                          | Behavior                                                                                                                                                |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `siteStorageKey(name)`       | Combine `name` with the installation prefix supplied by `index.php`. Throw an error if the page supplies no prefix.                                     |
| `readAppearanceChoice()`     | Return `true` for allowed, `false` for declined, or `null` for a missing, unrecognized, or inaccessible choice.                                         |
| `canSaveAppearance()`        | Return `true` only when an explicit saved choice enables persistence.                                                                                   |
| `setAppearanceSaving(false)` | Record the off choice, then remove this installation's saved themes and matching window layouts. Return whether the update completed.                   |
| `setAppearanceSaving(false)` | Revoke permission, remove this installation's saved themes and matching window layouts, then remember the refusal. Return whether the update completed. |

| Logical key        | Storage        | Purpose                                       |
| ------------------ | -------------- | --------------------------------------------- |
| `appearance`       | `localStorage` | `"1"` means allowed and `"0"` means declined. |
| `siteTheme`        | `localStorage` | Saved site theme.                             |
| `panelTheme`       | `localStorage` | Saved shared panel theme.                     |
| `panel:<id>:state` | `localStorage` | Saved geometry for the identified window.     |

These keys use the installation prefix. **Turn on saving** and **Keep saving** store `"1"` for `appearance`. **Keep saving off** and **Turn off and delete** store `"0"`. Opening or closing the dialog alone preserves the saved choice.

Withdrawal includes stored layouts for closed windows. Old unscoped keys are left untouched because multiple installations on the same origin may have used them. If cleanup fails partway through, `setAppearanceSaving(false)` returns `false`.

The general helpers below operate on the keys supplied by their callers. Pass `siteStorageKey(name)` when a caller requires installation scoping.

### Persistence helpers

| API                                  | Behavior                                                                                                |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| `readJSON(key, options)`             | Return accepted parsed data or `null` for missing, unreadable, malformed, or rejected data.             |
| `writeJSON(key, value)`              | Store JSON and return whether the write succeeded.                                                      |
| `readNumber(key)`                    | Return a finite number, including `0`. Missing, blank, unreadable, and non-finite values return `null`. |
| `writeNumber(key, value)`            | Store a finite number and report success.                                                               |
| `removeKey(key)`                     | Remove a key when storage is available.                                                                 |
| `createRateLimiter(key, intervalMs)` | Create a limiter backed by a persisted acquisition timestamp.                                           |

A `readJSON()` validator tests the parsed value. Return a falsy result to reject it. A thrown validator exception can propagate. The rate limiter exposes `tryAcquire(force)` and `reset()`.

## Status polling

`createStatusPoller()` combines JSON fetching, payload validation, persistent attempt timing, and cached fallback. The caller schedules `fetch()`.

### Configuration

| Option                   | Default or requirement | Behavior                                                                    |
| ------------------------ | ---------------------- | --------------------------------------------------------------------------- |
| `url`                    | Caller-supplied        | Endpoint. A missing URL makes `fetch()` return `null`.                      |
| `intervalMs`             | `300000`               | Normal minimum interval between attempts.                                   |
| `timeoutMs`              | `15000`                | Request timeout in milliseconds.                                            |
| `retryOnFailureMs`       | `30000`                | Retry interval after a fetch failure.                                       |
| `cacheKey`, `limiterKey` | Caller-supplied        | Separate keys for cached data and the most recent attempt.                  |
| `validate`               | Required               | Return the accepted or normalized payload, or a falsy value to reject it.   |
| `fetcher`                | `fetchExternalJSON`    | Optional fetch function receiving the URL and options containing `timeout`. |

The validator must also accept normalized data read back from the cache.

### Results and behavior

`fetch(force)` returns a promise resolving to `null` or an object with `data`, `source`, and `cachedAt`. `source` is `live` or `cache`. `cachedAt` is a Unix timestamp in milliseconds from the successful live fetch.

| Condition                                        | Result                                                                                                                            |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| Normal interval has not elapsed                  | Return validated cache if available.                                                                                              |
| Request is eligible                              | Record the attempt, fetch and validate JSON, and store accepted data with a new `cachedAt`.                                       |
| `fetch(true)`                                    | Bypass the interval check. Concurrent forced calls can overlap.                                                                   |
| A newer request succeeds before an older success | Return the newer successful result and preserve its `cachedAt`.                                                                   |
| A newer request fails                            | An older outstanding request can still supply valid data.                                                                         |
| Fetch fails                                      | Fall back to validated cache. Only the most recently started request can adjust retry timing, measured from its recorded attempt. |
| Validator rejects a payload                      | Fall back to validated cache and retain the normal interval.                                                                      |
| Validator throws                                 | The exception follows a separate path from an ordinary fetch failure.                                                             |

Failures produce console warnings and can include a cross-origin diagnostic when the origin can be determined. The poller applies no cache expiration. Callers evaluate `cachedAt` for their own freshness requirements.

## Server-Sent Events

`SSEClient` wraps `EventSource`. Create a client with a non-empty `url`, call `connect()` to start it, and call `disconnect()` during teardown.

### Configuration

| Option                       | Default       | Behavior                                                                                       |
| ---------------------------- | ------------- | ---------------------------------------------------------------------------------------------- |
| `url`                        | Required      | SSE endpoint URL.                                                                              |
| `events`                     | `['message']` | Single event name or array. Invalid and empty names are skipped. Valid names are deduplicated. |
| `withCredentials`            | `true`        | Enable credentialed EventSource requests.                                                      |
| `onEvent(name, data, event)` | Optional      | Receive parsed JSON or raw event data and the original event.                                  |
| `onOpen()`                   | Optional      | Called when the connection opens.                                                              |
| `onError(error, readyState)` | Optional      | Receive the error and connection state.                                                        |

Caller callback exceptions are logged without automatically disconnecting the client.

### Properties and methods

| API            | Behavior                                                 |
| -------------- | -------------------------------------------------------- |
| `url`          | Configured endpoint URL.                                 |
| `isConnected`  | Whether the native connection is open.                   |
| `readyState`   | Native state, or `SSE_CLOSED` when no connection exists. |
| `lastEventId`  | Last event ID observed on a subscribed event.            |
| `connect()`    | Create a connection if no `EventSource` instance exists. |
| `disconnect()` | Close the connection and remove its listeners.           |
| `reconnect()`  | Disconnect and create a new connection.                  |

`lastEventId` is available inside `onEvent()` and remains available during native reconnection. It is an empty string before the first ID, after an event resets the ID, or after the client closes the connection.

Native states are `SSE_CONNECTING` (`0`), `SSE_OPEN` (`1`), and `SSE_CLOSED` (`2`). If `EventSource` is unavailable or construction fails, `onError()` receives `-1`.

Transient failures use native reconnection behavior. Repeated `connect()` calls preserve an existing instance. Use `reconnect()` to explicitly restart it.

## Redirection

`scheduleRedirect()` schedules navigation to a validated HTTP or HTTPS destination. Relative URLs resolve against the document base. A destination matching the current document, ignoring its fragment, uses a refresh.

| Option              | Default  | Behavior                                                                                                  |
| ------------------- | -------- | --------------------------------------------------------------------------------------------------------- |
| `delayMs`           | `10000`  | Delay in milliseconds. Accepts integers from `1000` through `86400000`.                                   |
| `replace`           | `true`   | Replace the current history entry for a different destination. Set to `false` to use ordinary assignment. |
| `refreshKey`        | `null`   | Optional identity for repeated same-document refresh protection.                                          |
| `onTick(seconds)`   | Optional | Receive positive remaining seconds, rounded up.                                                           |
| `beforeNavigate()`  | Optional | Perform a final synchronous check. Returning `false` or throwing prevents navigation.                     |
| `onBlocked(reason)` | Optional | Receive the reason scheduled navigation was blocked.                                                      |

The function returns a handle with `url`, `refresh`, and `cancel()`, or `null` when navigation cannot be scheduled. Repeated `cancel()` calls are safe. Pending navigation is cancelled on `pagehide`.

The countdown uses an absolute deadline. Browser throttling can skip intermediate ticks. Navigation occurs at expiry without a separate zero-second callback. Refresh protection uses session storage. Block reasons include `location-changed`, `already-refreshed`, `storage`, and `navigation`.

## Utilities

### Dates and time

| API in `dates.js`          | Behavior                                                                                                    |
| -------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `parseDate()`              | Parse supported calendar dates and datetimes. Compact `YYYYMMDDHHmmss` represents UTC.                      |
| `isValidCompactDateTime()` | Validate a string containing exactly 14 digits and valid UTC calendar components.                           |
| `parseDateTime()`          | Combine a calendar date with local clock time. Reject invalid values and times skipped by a clock change.   |
| `formatDate()`             | Format a calendar date in full or compact style.                                                            |
| `formatTime()`             | Format local clock time.                                                                                    |
| `formatDateTime()`         | Format a local datetime. `showTimeZone: true` includes the offset when the selected output displays a time. |
| `formatRemaining()`        | Format a remaining duration using clock or prose output.                                                    |
| `relativeTime()`           | Format time relative to a reference instant.                                                                |
| `MONTHS`, `pad2()`         | Shared month names and two-digit padding.                                                                   |

Use `formatDate(value)` for a calendar-only label. Use `formatDateTime(value, { showTimeZone: true })` for a full local timestamp. Compact datetime output uses hours and minutes. Compact formatting preserves date-only string inputs as calendar dates.

For example, `20261210143000` means December 10, 2026 at 14:30 UTC. In Athens, full output with the offset is `December 10, 2026 at 16:30:00 (UTC+02:00)`. The offset is calculated for the displayed instant.

### Strings and email

| API                                             | Behavior                                              |
| ----------------------------------------------- | ----------------------------------------------------- |
| `formatMessage()`                               | Resolve message templates and substitution variables. |
| `truncate()`, `slugify()`                       | Shorten text or create a slug.                        |
| `splitParagraphs()`                             | Split paragraphs across supported line endings.       |
| `longestCommonPrefix()`                         | Find the prefix shared by a collection of strings.    |
| `maskEmail()`, `encodeEmail()`, `decodeEmail()` | Mask, encode, or decode an email representation.      |

### Validation

`normalizeEnum()` maps supported numeric codes, numeric strings, and names using the caller's `codeMap` and `validSet`.

`validateStatusPayload()` validates remote status data against caller-supplied status values, date rules, and URL requirements. Rejected payloads return `null`. Validate application-specific fields separately.

### General helpers

| Category             | APIs                                     |
| -------------------- | ---------------------------------------- |
| Seeded random values | `seededRandom()`, `resetSeed()`          |
| Timing               | `wait()`, `debounce()`, `throttle()`     |
| Math and arrays      | `clamp()`, `shuffle()`                   |
| DOM and motion       | `isAtBottom()`, `prefersReducedMotion()` |
| Clipboard            | `copyToClipboard()`                      |

`resetSeed()` defaults to `42`. `debounce()` returns a wrapper with `cancel()`. `copyToClipboard()` uses the Clipboard API in supported secure contexts and attempts a fallback when necessary.

## Version registry

| API in `registry.js`                          | Behavior                                                                                  |
| --------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `registerCore(version, codeName)`             | Register the core identity and version.                                                   |
| `registerModule(name, version, requiresCore)` | Register a module and its declared minimum core version.                                  |
| `assertRequirements()`                        | Check core, peer module, and primitive requirements.                                      |
| `versionSatisfies(actual, required)`          | Compare versions, including the patch component.                                          |
| `getLoadedModules(options)`                   | Inspect registered versions with optional formatting, core inclusion, and console output. |

Primitive identifiers are case-sensitive. `Events`, for example, identifies the registered capability and `EVENTS` is its exported singleton. Import the functions and classes your module uses from their owning files. See [Modules](modules.md) for manifest and requirement declarations.
