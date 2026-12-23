# Changelog

All notable changes to the Pixelian Quote module are documented in this file.

The format follows [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/).
Releases follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Historical entries are preserved. Release links are provided only for public releases.

## [Unreleased]

## [1.1.1] - 2026-12-23

### Changed

- Publish the module independently within the shared Pixelian repository.
- Update documentation references for the new repository structure.
- Update to Pixelian License 2.1, introduce prohibited-use restrictions, clarify licensee responsibility and attribution requirements, and remove dependencies on external documentation.

## 1.1.0 - 2026-12-19

### Added

- Original quotation tag labels through the `tagLabels` property returned by `normalizeQuotes()`.

### Changed

- Unify publication metadata and collection identifier labels, with muted square tag separators and original display labels.
- Align quotation metadata typography and action dimensions with shared interface styles.

### Fixed

- Improve panel padding and content spacing on narrow and short viewports.
- Normalize quotation action spacing across desktop and mobile layouts.

## 1.0.0 - 2026-12-18

### Added

- Optional theme-aware quotation panel with responsive dimensions, expanded collection browsing, framed and unframed presentation, and movable window behavior.
- Configurable titlebar with inline quotation position and collection count.
- Managed quotation window with inherited panel configuration, adaptive content height, automatic maximization on compact viewports, on-demand opening, individual selection, taskbar focus, closing, restoration, recreation after teardown, and visibility-aware playback.
- Sequential and shuffled quotation rotation with configurable intervals and transitions.
- Configurable title and counter positions.
- Previous, next, and playback controls with shared responsive button dimensions.
- Optional inline author and source attribution, publication dates, and theme-aware, lowercase, hyphen-separated hashtag labels.
- Quotation copying with accessible clipboard feedback and permanent quotation links.
- Responsive collection browsing with interactive identifiers, inline attribution, flexible quotation actions, return navigation, and temporary playback suspension.
- Standalone collection and individual quotation deep links, singular path normalization, and optional delegation to Terminal.
- Responsive layouts, keyboard-accessible controls, and manual navigation announcements.
- Reduced-motion support.
- Shared quotation data, normalization, attribution, clipboard formatting, permalinks, publication dates, tags, and quotation actions for use by other modules without mounting the standalone panel.
- Independent instance lifecycle management.

[Unreleased]: ../../../../compare/quote/v1.1.1...HEAD

[1.1.1]: ../../../../releases/tag/quote/v1.1.1