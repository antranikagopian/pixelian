# Security and accessibility

[Back to GUIDE](../GUIDE.md)

Pixelian provides shared helpers for rendering content, validating URLs, and managing keyboard focus. Applications control access to their endpoints and define how their modules handle content and interactions.

## Documentation

| Topic                                                 | Covers                                                                    |
| ----------------------------------------------------- | ------------------------------------------------------------------------- |
| [Content and URLs](#content-and-urls)                 | Plain text, formatted HTML, placeholders, and link destinations.          |
| [Requests and public data](#requests-and-public-data) | CSRF tokens, event streams, browser storage, and maintenance responses.   |
| [Keyboard and focus](#keyboard-and-focus)             | Native controls, window activation, and focus restoration.                |
| [Status and motion](#status-and-motion)               | Status announcements, countdowns, decorative artwork, and reduced motion. |

Other references: [Core API](core-api.md) - [Security policy](../SECURITY.md)

## Content and URLs

Choose the rendering method according to where the value will appear.

| Input                           | Handling                                                                                                                                                                                    |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Plain text                      | Assign the value through `textContent`.                                                                                                                                                     |
| Formatted HTML                  | Apply `sanitizeHTML()` with the appropriate rules before inserting the result as HTML.                                                                                                      |
| Text in constructed HTML        | Use `escapeHTML()` for text content and `escapeAttr()` for a value inside a quoted attribute. Validate the destination separately for URL attributes.                                       |
| Links, resources, and redirects | Use `isSafeUrl()` to check the protocol. Its defaults allow HTTP and HTTPS, including URLs on other origins. Check the resolved origin separately when a destination must stay on the site. |
| Footer HTML                     | Supply trusted content for `copyright` and `attribution` in `data/site.json`. Both fields accept HTML.                                                                                      |
| JSON placeholders               | Validate the resolved value for its intended use. For example, check a resolved link with `isSafeUrl()` before assigning it to `href`.                                                      |
| Navigation links                | Apply the shared `setLinkTarget()` helper to dynamically created anchors and links in rendered HTML.                                                                                        |

## Requests and public data

The same-origin API client reads `meta[name="csrf-token"]` and sends a nonempty value in the `X-CSRF-TOKEN` header. The supplied `index.php` leaves the token empty. Applications that use this mechanism must supply the token and validate it on the server. The backend also authenticates the caller and checks permission for the requested operation.

`fetchExternalJSON()` sends neither the CSRF header nor `X-Requested-With` automatically. `SSEClient` defaults to `withCredentials: true`. Configure each stream endpoint for its intended origins and callers, and disconnect the client when its owning component is destroyed.

Validate data read from browser storage. A cached payload can be edited or out of date. When freshness affects an action, compare its numeric `cachedAt` timestamp with the permitted age before proceeding.

Anything delivered to the browser is visible to the visitor, including embedded JSON, placeholder maps, and maintenance messages. Keep credentials and private configuration on the server. During maintenance, inspect both public responses:

| Response                                | Visible data                                                                                                                              |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Status JSON from `?maintenanceStatus=1` | With valid site configuration, returns `enabled`, `setAt`, `modifiedAt`, `message`, and `refresh`.                                        |
| Maintenance HTML                        | Includes rendered page content and the module registration list in `data-modules`. PHP skips individual module assets during maintenance. |

## Keyboard and focus

Use native buttons for actions and links for navigation. Give each icon-only control an accessible name that describes its action. Preserve a visible focus indicator when customizing controls.

Keyboard focus activates the corresponding window. When the foreground window closes or is minimized, focus moves to another visible window when one is available.

Opening **Privacy** moves focus to `#privacyHelp`. Activating the footer button again focuses the message in the existing dialog. Pressing `Tab` from the message moves to the first action button. Closing the dialog returns focus to **Privacy**.

Keep taskbar activation and close controls independently focusable and operable so visitors can choose either action from the keyboard.

## Status and motion

Describe each state in visible text so its meaning remains clear without color or animation. Mark decorative pixel canvases and icons with `aria-hidden="true"` when nearby text already conveys their meaning. Use `.sr-only` for labels that should remain available to screen readers.

Announce meaningful state changes separately from ticking counters. On the maintenance page, `#maintenanceStatus` uses `role="status"`. The countdown uses `role="timer"` with `aria-live="off"` so each second can update visually without triggering a live announcement.

Respect `prefers-reduced-motion` in styles and use `prefersReducedMotion()` for timed JavaScript effects. When skipping an animation, apply its final state so the artwork, status text, and controls remain usable.

When reduced motion is enabled, `.core-highlight` displays a steady pixel. The Privacy footer button retains its keyboard focus outline and label underline.