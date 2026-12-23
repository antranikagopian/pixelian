# Pixelian Core guide

Pixelian Core renders the initial page in `index.php` and starts the browser application through `js/app.js`. For installation and local development, see the [README](README.md).

## Documentation

| Topic                                                        | Covers                                                                            |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| [Startup](#startup)                                          | Page rendering, schema validation, and module initialization.                     |
| [Shared interface](#shared-interface)                        | Panels, windows, themes, and the taskbar.                                         |
| [Maintenance](#maintenance)                                  | Site availability, completion estimates, and refresh behavior.                    |
| [Configuration](docs/configuration.md)                       | Site data, dates, pixel artwork, placeholders, and startup settings.              |
| [Modules](docs/modules.md)                                   | Registration, placement, dependencies, and lifecycle.                             |
| [Core API](docs/core-api.md)                                 | Shared components, services, utilities, and visual states.                        |
| [Security and accessibility](docs/security-accessibility.md) | Content handling, public data, keyboard focus, announcements, and reduced motion. |
| [Deployment](docs/deployment.md)                             | PHP-FPM, nginx, routing, caching, and standalone pages.                           |
| [Troubleshooting](#troubleshooting)                          | Common startup, maintenance, and configuration problems.                          |

Other references: [LICENSE](LICENSE) - [CHANGELOG](CHANGELOG.md)

## Startup

1. `index.php` reads `data/site.json`, checks whether maintenance is enabled, and prepares the pixel artwork.
2. For normal startup, PHP reads the active module list from `data/modules.json` and prepares the module assets, embedded JSON, and placeholder maps.
3. In the browser, `js/app.js` checks `schemaVersion` against `CORE_SITE_DATA_SCHEMA`.
4. Pixelian initializes shared services and enabled modules, then clears the site loader.

Visitors with JavaScript disabled see the JavaScript-required screen. The error interface displays startup failures and supported navigation errors.

## Shared interface

| Component         | Type          | Responsibility                                                               |
| ----------------- | ------------- | ---------------------------------------------------------------------------- |
| `Panel`           | Class         | Builds the panel frame, header, icon, and content area.                      |
| `Window`          | Class         | Handles movement, resizing, saved geometry, and actions for one window.      |
| `WINDOW_REGISTRY` | Shared object | Tracks registered windows and identifies the frontmost visible window.       |
| `TaskbarManager`  | Class         | Manages taskbar entries, window actions, and horizontal scrolling.           |
| `ThemeManager`    | Class         | Applies built-in themes and saves built-in and registered theme preferences. |
| `ThemeSelector`   | Class         | Provides taskbar controls for built-in and registered themes.                |
| `ErrorDialog`     | Class         | Displays user-facing errors, including navigation errors.                    |

The site layout adapts to narrow and short viewports. Overflowing main content scrolls independently on compact viewports, while privacy, copyright, and attribution retain their vertical arrangement.

See [Taskbar](docs/core-api.md#taskbar) for window-button behavior and [Privacy settings](docs/configuration.md#privacy-settings) for appearance saving and dialog messages.

Use components from `js/core/` when implementing shared interface behavior. Keep behavior specific to a module in `js/modules/{name}/`.

## Maintenance

Set `maintenance.enabled` to `true` in `data/site.json` to serve the maintenance page. PHP returns HTTP `503` with `Cache-Control: no-store`. Set `maintenance.setAt` to the original UTC completion estimate. To extend it, keep `setAt` and supply a strictly later `maintenance.modifiedAt`.

Reaching the estimate makes manual refresh available and can start an automatic refresh countdown. **To reopen the site, set `maintenance.enabled` to `false`.** The open page checks for changes every 60 seconds while visible and again when the visitor returns to the tab. After a successful check detects that maintenance has ended, the page reloads.

For date formats, refresh settings, and status responses, see [Maintenance mode](docs/configuration.md#maintenance-mode).

## Troubleshooting

| Symptom                                            | What to check                                                                                                                                                                                                                                        |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A configuration error appears at startup           | Set `schemaVersion` in `data/site.json` to the integer defined by `CORE_SITE_DATA_SCHEMA` in `js/core/config.js`. String values fail validation. When upgrading, follow the [schema migration instructions](docs/configuration.md#schema-migration). |
| The JavaScript-required screen appears             | Enable JavaScript in the browser. If startup still fails, check that the browser can load `js/app.js` and its imports.                                                                                                                               |
| Maintenance continues after the countdown          | Set `maintenance.enabled` to `false` when the work is complete. The deadline controls refresh availability.                                                                                                                                          |
| A maintenance extension is ignored                 | Verify that `maintenance.setAt` is valid and `maintenance.modifiedAt` is a strictly later UTC value.                                                                                                                                                 |
| A generic error page replaces the maintenance page | Configure nginx and any upstream cache to preserve the PHP response body for HTTP `503`.                                                                                                                                                             |
| A module fails to initialize                       | Check its registration in `data/modules.json`, its manifest and dependencies, and whether its required data and mount target are available.                                                                                                          |
| Pixel artwork has the wrong shape                  | Check the pattern length and its optional `cols` override. See [Pixel patterns](docs/configuration.md#pixel-patterns).                                                                                                                               |