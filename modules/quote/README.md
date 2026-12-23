# Pixelian Quote

Quote displays rotating quotations, messages, facts, and short announcements in a theme-aware Pixelian panel. Its shared quotation collection can also be used without mounting the panel.

## Features

- Sequential or shuffled quotation rotation.
- Configurable rotation intervals and transitions.
- Previous, next, and playback controls.
- Configurable title and counter positions.
- Optional inline author and source attribution, publication dates, and tags.
- Quotation copying and permanent quotation links through shared Pixelian buttons.
- Collection browsing with temporary playback suspension.
- Standalone quotation deep links with singular and plural identifier paths and optional Terminal integration.
- Optional standalone panel with framed and unframed presentation, responsive dimensions, a configurable titlebar, and movable window behavior.
- On-demand quotation windows with individual selection, collection browsing, and optional taskbar restoration.
- Viewport-responsive framed panel dimensions and accessible navigation.
- Shared JSON quotation data with optional publication identifiers, dates, and tags.

## Requirements

- Pixelian `3.1.0` or newer.
- A browser with JavaScript enabled.

No additional modules or server-side services are required.

## Quick start

1. Copy the module files into your Pixelian installation, preserving their directory structure.

2. Add the following entry to the `modules` array in `data/modules.json`:
   
   ```json
   {
       "name": "quote",
       "target": "#module",
       "position": "last"
   }
   ```

3. Customize the quotation collection and display options in `data/quote.json`. Set `panel.enabled` to `false` when the standalone panel is not needed.

4. For permanent quotation links, assign unique identifiers to the quotations and route `/quotes`, `/quotes/<id>`, and `/quote/<id>` to Pixelian on the web server.

## Scope

Quote manages quotation normalization, attribution formatting, presentation, rotation, collection browsing, and standalone deep links. Pixelian provides shared clipboard actions, tag formatting and presentation, timers, panels, and theme styling. Quote does not retrieve quotations from external services or persist visitor preferences.

## License

See [LICENSE](LICENSE) for usage and attribution requirements.

## Documentation

| Document                  | Covers                                                                               |
| ------------------------- | ------------------------------------------------------------------------------------ |
| [GUIDE](GUIDE.md)         | Configuration, quotation data, presentation, rotation, accessibility, and lifecycle. |
| [CHANGELOG](CHANGELOG.md) | Release history and notable changes.                                                 |