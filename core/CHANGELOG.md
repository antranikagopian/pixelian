# Changelog

All notable changes to Pixelian Core and its associated installation tools are documented in this file.

The format follows [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/).
Releases follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [3.2.1] - 2026-12-23

### Added

- Unified project installation and configuration through `install.sh` using local component sources.
- Automatic module registration and minimum Core version validation.
- Format-aware substitution of project placeholders.
- Installation-scoped storage identifier generation.
- Independent installation of standalone domain forwarding and HTTP error pages.
- Runtime-only installation with shared license consolidation.
- Protection against overwriting existing destination directories.
- Installer command help and version information.

### Changed

- Organize the Core distribution under `core/` within the shared Pixelian repository.
- Centralize project installation and configuration through Pixelian Installer.
- Relocate standalone forwarding and HTTP error pages and the nginx configuration example to the repository-level `examples/` directory.
- Update to Pixelian License 2.1, introduce prohibited-use restrictions, clarify licensee responsibility and attribution requirements across software types, and remove dependencies on external documentation.

### Removed

- Remove the standalone `setup.sh` script from the Core distribution.

### Fixed

- Register only the bundled Card module in the default `data/modules.json` configuration.
- Use the copyright holder placeholder consistently in fallback copyright declarations.

## [3.2.0] - 2026-12-19

### Added

- Shared SVG icons for left, right, and downward directions.
- Optional display label preservation through `normalizeTags()` with normalized duplicate detection.

### Changed

- Centralize shared interface typography, control dimensions, icon sizing, and action spacing.
- Present shared tags with semibold labels, muted square separators, and original capitalization, spacing, and punctuation.

### Fixed

- Normalize button dimensions and spacing across desktop and mobile layouts.
- Align mobile taskbar icon dimensions and button spacing with shared action styles.
- Improve typography consistency across panels, controls, and dialogs.
- Normalize action spacing in privacy and update dialogs.
- Improve tag wrapping on narrow layouts and remove conflicting shared tag styles.

## [3.1.0] - 2026-12-18

### Added

- Shared panel configuration resolution through `resolvePanelOptions()`, with optional site-wide `panelDefaults` and successive component overrides.
- Configurable startup window focus through `startupWindow`, independent of module initialization order.
- Configurable adaptive window height through `Panel.fitContentHeight()` and `Window.fitContentHeight()`, with viewport constraints, optional shrinking, and automatic refitting after restoration and unmaximization.
- Panel insertion through `Panel.mount()` without attaching window behavior.
- Reusable window titlebar actions through `Window.addTitlebarAction()`.
- Secondary titlebar metadata through `Panel.setTitleMetadata()` and independent titlebar and taskbar label updates through `Panel.setTitle()`.
- Shared origin-aware link targeting through `setLinkTarget()`, with automatic tab selection and external link protection.
- Shared root-relative path construction through `buildPath()`.
- Shared raster grids, pixel animations, and styles.
- Shared project status definitions, date requirements, and link normalization.
- Reusable compact action buttons with shared icon spacing, responsive dimensions, and accessible clipboard feedback.
- Independent seeded random generators through `createSeededRandom()`.
- Scoped timer and animation frame management through `TimerScope`, including named scheduling, replacement, cancellation, inspection, and lifecycle cleanup.
- Independent item rotation through the registered `TextRotator` primitive, including sequential and shuffled ordering, manual navigation, direct item selection, playback control, temporary suspension, and lifecycle cleanup.
- Shared tag normalization, rendering, and styling with a single hashtag prefix, comma-separated values, duplicate removal, and responsive wrapping.
- Theme-aware `antranik`, `help`, `clock`, `crypto`, `solana`, `ethereum`, `play`, `pause`, `copy`, `check`, `list`, `server`, `monitor`, `gamepad`, `git-branch`, and `linux` icons in the shared icon library, including `sol` and `eth` aliases.
- Automatic deployment detection with a transient update dialog, cancellable refresh countdown, and support for release-specific asset URLs.
- Deployment status checks with mobile browser lifecycle handling, page restoration, visibility changes, focus recovery, and network reconnection.
- Extensible theme groups with appearance persistence and dynamic theme selector controls.
- Navigation error handling for HTTP `405`, `408`, and `414` responses.
- Standalone domain forwarding page (`redirect.html`) with theme-aware styling, manual navigation, configurable automatic redirection with a cancellable countdown, automatic copyright year, Pixelian attribution, and JavaScript-disabled fallback.
- Standalone HTTP error page template (`error.html`) for optional server-side deployment, with customizable error placeholders, theme-aware styling, homepage navigation, automatic copyright year, Pixelian attribution, and support for JavaScript-disabled browsers.
- Centralized core build date through `CORE_BUILD_DATE` and the built-in `{pixelianBuildDate}` placeholder.
- Shared scroll destination calculation for navigating within scrollable content without changing focus or scroll state.
- Optional profile fragment routing example in `index.php`.

### Changed

- Open same-origin links in the current tab and external HTTP and HTTPS links in new tabs across shared actions, formatted content, and standalone pages.
- Remove the taskbar container background and align scroll button dimensions and styling with existing taskbar controls.
- Maximize windows across the available viewport on compact devices and allow restored windows to move and resize across the same area while respecting body padding and device safe areas.
- Improve brand title and window titlebar readability across viewport sizes.
- Style disabled titlebar controls and suppress their hover states.
- Add homepage navigation, server-rendered copyright, and configurable attribution to the fallback error and JavaScript-disabled screens, with shared responsive layout and styling.
- Extend `setup.sh` placeholder detection and HTML-safe substitution to include the optional standalone pages (`redirect.html` and `error.html`), while preserving error-specific placeholders for subsequent customization.
- Update the guide and technical references to cover responsive layouts, panel configuration inheritance, window geometry, startup focus, shared APIs, deployment detection, registered theme groups, standalone pages, and available icons.
- Expand Open Graph and Twitter Card metadata with site identification, locale, image accessibility, and large-image previews.

### Fixed

- Prevent blank startup screens by synchronizing loader dismissal with application readiness and providing recovery feedback for delayed initialization.
- Display the fallback error interface when application initialization fails unexpectedly.
- Ignore duplicate and reserved module registrations consistently during server and browser startup.
- Prevent overlap between the header, main area, taskbar, and footer on compact viewports.
- Correct responsive layout calculations for dynamic viewport dimensions, device safe areas, and mobile text scaling.
- Correct window opening, centering, maximization, and restoration on compact viewports.
- Toggle window maximization reliably with titlebar double-taps in both restored and maximized states.
- Stabilize window geometry during viewport changes and browser zoom without overwriting saved layouts during automatic adjustments.
- Apply configured minimum window dimensions consistently to responsive presentation, manual resizing, and saved geometry restoration.
- Correct loader visibility detection and release synchronization listeners and safety timers after completion.
- Fix an invalid panel text color declaration in error and maintenance screens.
- Prevent keyboard and assistive technology interaction with content behind fallback error and JavaScript-disabled screens.

## [3.0.0] - 2026-12-12

### Added

- Maintenance mode with UTC completion estimates, extensions, an optional message, manual refresh, and a configurable automatic refresh countdown.
- Shared decorative pixel canvases with named artwork and default fallback.
- JSON and finite-number storage helpers, key removal, and persistent rate limiting.
- URL protocol validation, compact datetime validation, enum normalization, reduced-motion detection, keyed map conversion, and common string prefix detection.
- External JSON requests with configurable headers and timeouts.
- Remote status validation and polling with retry timing, validated cached fallback, and protection against older successful requests overwriting newer results.
- Server-Sent Events client with named subscriptions, JSON parsing, connection state, event ID inspection, and teardown.
- Delayed redirects and refreshes with countdowns, cancellation, destination validation, and optional repeated-refresh protection.
- CRT effects and the theme-aware `--panel-text-rgb` color variable.
- Built-in `{pixelianName}`, `{pixelianNameLower}`, `{pixelianVersion}`, `{nextYearDate}`, and `{nextYearDateTime}` placeholders.
- Project-wide placeholders in `data/placeholders.json` and module-specific placeholders in `data/modules.json`.
- Shared `.sr-only` utility for visually hidden content.
- Foreground window lookup, taskbar state indicators, and the `theme:panel` selection event.
- Named SVG icons for headers, taskbar entries, window controls, errors, and social links.
- Horizontal taskbar navigation, automatic scrolling to activated entries, touch support, and independent close controls.
- Automatic taskbar grouping for related windows, with window counts, scrollable selection lists, individual activation, and individual and group close controls.
- **Privacy** footer control on normal and maintenance pages. Opening the dialog focuses the current saving message and clears the highlight for that page. A saved on or off choice keeps the highlight dismissed on later visits.
- Configurable privacy messages in `data/site.json` through `privacy.savingOn` and `privacy.savingOff`.
- Shared `.core-highlight` utility for clickable text, with a pulsing pixel to the left of the label and a steady pixel when reduced motion is enabled.
- Maintenance status checks through `?maintenanceStatus=1`. Open maintenance pages pick up revised estimates and messages while visible and check again when the visitor returns to the tab.
- HTTP `503` maintenance pages with `Cache-Control: no-store`. With valid site data, the status request returns HTTP `200` with the maintenance settings, including after reopening.
- Placeholder resolution for fetched or streamed JSON through `resolveDataPlaceholders()`, preserving object keys and the original payload.
- Window centering through `centerInMain()`, explicit layout saving through `saveLayout()`, and transient windows that skip geometry saving and restoration when marked with `data-transient` before mounting.
- Shared `.core-button` styling for text actions, including keyboard focus and reduced-motion states.
- Native `privacyReady` event and `data-privacy-ready` flag after successful normal startup.
- Shared formatting conventions for single-line class and function declarations, block braces, shell control structures, CSS selectors, and JSON objects and arrays.
- Bundled image assets `media/images/pixelian.svg` and `media/images/og.png`.

### Changed

- **Breaking:** Require site data schema `3`. Migrate existing configuration and set `schemaVersion` to the integer `3`.
- **Breaking:** Interpret compact `YYYYMMDDHHmmss` datetimes as UTC. Convert existing local deadlines to UTC using the original time zone's offset on the deadline date.
- **Breaking:** Reorganize shared utility imports. Move imports from `js/core/sanitize.js` to `js/core/sanitizer.js` and from `js/core/version-registry.js` to `js/core/registry.js`. Update former `js/core/utils.js` imports to their owning modules, including `getCsrfToken()` in `js/core/api.js` and date helpers in `js/core/dates.js`. See [Core API](docs/core-api.md) for the remaining paths.
- **Breaking:** Rename the taskbar ID from `windowTaskbar` to `taskbar` and add `.taskbar-entry` wrappers. Update custom selectors.
- **Breaking:** Rename error component classes from `.module-error-*` to `.core-error-*` and standardize error animation names. Update custom styles and animation references.
- Update Pixelian License to `2.0` to remove frontend-specific terminology and generalize licensing provisions for future architectural expansion.
- Support compact date and datetime output, local UTC offsets, and prose countdowns.
- Apply shared URL checks in the HTML sanitizer and recognize `Storage` and `SSEClient` as core primitive identifiers.
- Escape HTML-sensitive characters in embedded JSON and enable strict typing in `index.php`.
- Present the taskbar as a floating dock with responsive entry widths, truncated labels, and full-title tooltips.
- Bring background windows to the foreground when their taskbar entries are selected. Minimize the foreground window when minimization is enabled, and restore minimized or closed persistent windows.
- Distinguish minimized taskbar entries visually.
- Keep the mobile taskbar and icon-only theme selector on one row.
- Use the shared warning icon in error panel headers.
- Expand the configuration and core API references to cover schema migration, maintenance settings, privacy controls, and shared services.
- Require opt-in to save themes and window layouts. Store the choice and preferences under the installation ID generated by `setup.sh`. When saving is turned off, remember the off choice and delete that installation's saved themes and window layouts.
- Skip `media` directory creation in `setup.sh` in favor of bundled image assets.

### Removed

- **Breaking:** Remove the cookie-based XSRF fallback and `getXsrfCookieToken()`. Supply a valid CSRF meta token or an application-specific fallback.

### Fixed

- Compare all three numeric version components in minimum dependency checks. Treat omitted minor and patch components as zero and reject malformed versions, prerelease suffixes, and build metadata.
- Parse JSON responses with missing or incorrect `Content-Type` headers.
- Keep request timeouts active during body reads and report a stalled download as `ApiError` status `408`.
- Preserve JSON objects, arrays, and literal placeholder names during setup.
- Accept years `0000` through `0099` in supported date formats and reject nonexistent local times supplied to `parseDateTime()`.
- Handle unreadable or invalid module configuration and select the Card fallback for non-array module lists.
- Preserve startup and theme switching when browser preferences cannot be read or saved.
- Split paragraphs consistently across LF, CRLF, and CR line endings.
- Ignore inherited properties when resolving message templates and substitution variables.
- Synchronize window activation with keyboard focus and restore focus after closing, minimizing, or destroying the foreground window.
- Preserve control focus indicators without drawing a full-window dashed outline.
- Preserve minimized non-persistent taskbar entries, synchronize icons after `Panel.setIcon()`, and prevent overflow beyond the viewport.
- Scope `Escape` handling to the active error panel so pressing it in another window leaves the panel open.

## [2.0.0] - 2026-11-18

### Added

- Support for named pixel patterns with configurable layouts and optional contexts.
- Server-side pixel pattern normalization, validation, and fallback handling.
- HTTP `413` and `429` error messages.
- Reusable dashed labels and `ThemeSelector.destroy()` for listener cleanup.
- Accessibility improvements for keyboard focus, screen readers, dialogs, and reduced motion.

### Changed

- **Breaking:** Upgrade site data schema to `2`, replacing `pixelPattern` and `pixelCols` with `pixelPatterns` in configuration and JavaScript APIs.
- Update pixel pattern fallbacks to support the new schema.
- Move error overlay and no-JavaScript labels between the canvas and message.
- Improve focus indicators with full-opacity theme accents and 3:1 contrast.
- Restructure documentation into a `GUIDE.md` index and focused `docs/` files.
- Simplify `README.md` and update supported versions in `SECURITY.md`.
- Update Pixelian License to `1.1` to reflect the removal of third-party dependencies and revised documentation references, without changing licensing terms.
- Clarify configuration and API error documentation.
- Replace the Font Awesome CDN dependency with locally defined icons in `js/core/icons.js` and module-specific `icons.js` files.

### Fixed

- Schema migration dialog displaying incorrect content.
- Error overlay failing to render when CSS loading fails.
- URL-triggered errors being masked by application initialization failures.
- Error dialog ID collisions affecting localStorage.
- Version detection failing with double-quoted values.
- Inline JSON escaping allowing premature script termination.
- Incorrect pixel pattern gating and inconsistent layout calculations between PHP and JavaScript.
- Unhandled PHP file reading failures.
- Duplicate module names and reserved name conflicts.
- Incorrect loader delay units.
- CSRF cookie truncation and incomplete CSRF request headers.
- HTML response detection missing proxy-generated fragments.
- HTML sanitization allowing unsafe image source protocols.
- Incorrect text truncation, message formatting, and URL normalization.
- Panel icon updates and window mounting issues.
- Window resize-handle cleanup and invalid saved state restoration.
- Minimized windows incorrectly reporting as visible.
- Hidden windows losing their positions during viewport resizing.
- Ineffective theme manager listeners and incomplete theme selector cleanup, including orphaned portals.
- Outdated license attribution in `css/card.css`.
- Missing event import causing window title updates to fail.

## [1.3.0] - 2026-11-16

### Added

- Site data schema validation with required `schemaVersion: 1`.
- Independent `CORE_SITE_DATA_SCHEMA` versioning for configuration changes.
- Automatic core version detection for generator metadata.
- `SECURITY.md` with vulnerability reporting and supported versions.
- Optional `pixelCols` override for custom pixel layouts.
- Configurable underline dash variables for responsive pixel patterns.

### Changed

- Rename Antranik License to Pixelian License `1.0`.
- Update attribution to `Powered by Pixelian.dev` or `Extends Pixelian.dev`, depending on modifications.
- **Breaking:** Rename `poweredBy` and `showPoweredBy` to `attribution` and `showAttribution`.
- Rename `.powered-by` to `.legal-attribution`.
- **Breaking:** Consolidate pixel configuration into `pixelPattern` and `pixelCols`, replacing `errorPixelPattern` and `errorPixelCols`.
- Derive error overlay, no-JavaScript fallback, underline, and loader patterns from site configuration.
- Add automatic pixel layout calculation with optional column overrides in PHP and JavaScript.
- Derive loader pixel count from the configured pattern, with a minimum of three.
- Consolidate core and module version logging into a single boot summary.
- Update fallback site data with Pixelian branding.
- Standardize file headers and rename `inline_json` to `inlineJson`.

## [1.2.2] - 2026-11-15

### Removed

- Obsolete `VERSION` export from `core/utils.js`, superseded by `CORE_VERSION`.

### Fixed

- Incorrect `CORE_VERSION` reporting `1.2.0` instead of `1.2.1`.

## [1.2.1] - 2026-11-15

### Added

- Core and module version logging during application startup.

## [1.2.0] - 2026-11-15

### Added

- `waitForLoaderGone()` utility to resolve after the loader fully fades, without a safety timeout.

## [1.1.0] - 2026-11-12

### Added

- Data-driven module placement with configurable `target` and `position`.
- Support for string and object entries in `data/modules.json`.
- Optional `mount` configuration passed to module initialization.

### Changed

- Update PHP module normalization and JavaScript loading to support placement options.
- Update Card module to support configurable mounting.
- Upgrade Card and core versions to `1.1.0`.
- Set Card's minimum required core version to `1.1.0`.
- Preserve compatibility with existing module configurations, defaulting to `#module` and `first`.

## [1.0.0] - 2026-11-11

### Added

- Initial public release of Pixelian.
- Reusable Panel and Window components with dragging, resizing, minimization, maximization, closing, and position persistence.
- Taskbar with event-driven window controls.
- Events bus with publish/subscribe support.
- Theme management and selector with persistent site and panel preferences.
- ErrorDialog with multiple renderers and URL-based error routing.
- API utility with CSRF headers, request timeouts, and structured errors.
- HTML sanitizer with allow-list and protocol filtering.
- Core utilities for dates, strings, DOM, loading, versioning, and seeded randomness.
- Core and module version registry with dependency validation.
- Dynamic module loading and configuration through `data/modules.json`.
- Automatic module CSS, preload, and data injection through PHP.
- Card module with configurable content from `data/card.json`.
- Animated pixel loader and theme initialization without flashing.
- No-JavaScript fallback card and JavaScript failure error overlay.
- `setup.sh` for initial configuration and server requirement checks.
- Example nginx configuration and customizable site data.
- Repository, editor, and search engine configuration files.
- `README.md`, `GUIDE.md`, and `CHANGELOG.md`.

### Changed

- Standardize source file headers with copyright, license, and author information.
- Establish `@modified-by` attribution for changes to shipped files.
- Define `Powered by Antranik.dev` and `Extends Antranik.dev` attribution rules.

[Unreleased]: ../../../compare/core/v3.2.1...HEAD

[3.2.1]: ../../../compare/v3.2.0...core/v3.2.1

[3.2.0]: ../../../compare/v3.1.0...v3.2.0

[3.1.0]: ../../../compare/v3.0.0...v3.1.0

[3.0.0]: ../../../compare/v2.0.0...v3.0.0

[2.0.0]: ../../../compare/v1.3.0...v2.0.0

[1.3.0]: ../../../compare/v1.2.2...v1.3.0

[1.2.2]: ../../../compare/v1.2.1...v1.2.2

[1.2.1]: ../../../compare/v1.2.0...v1.2.1

[1.2.0]: ../../../compare/v1.1.0...v1.2.0

[1.1.0]: ../../../compare/v1.0.0...v1.1.0

[1.0.0]: ../../../releases/tag/v1.0.0