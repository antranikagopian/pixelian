# Pixelian

Pixelian is a source-available, modular foundation for PHP projects, created by Antranik Agopian. It provides a configurable site shell, reusable interface components, shared services, and an extensible module system.

The name combines *pixel* with the Armenian surname suffix *-ian*, representing a family of pixels.

## Features

- Draggable, resizable windows with keyboard focus management and taskbar controls.
- Independent site and panel themes, with opt-in storage for theme preferences and window layouts.
- Named pixel patterns for branding, error screens, and the maintenance page.
- Maintenance mode with UTC completion estimates, revised estimates, custom messages, and refresh controls.
- Configurable module placement, dependency checks, and scoped JSON placeholders.
- Shared services for HTTP requests, browser storage, status polling, and Server-Sent Events (SSE).
- Shared timers, item rotation, and pixel rendering utilities.
- Reusable action buttons, clipboard feedback, and theme-aware tag presentation.
- Deployment update detection with visitor-controlled refresh behavior.
- Optional standalone domain forwarding and HTTP error pages.

## Requirements

- PHP `8.4.27` or newer.
- A modern browser with JavaScript enabled.
- nginx `1.26.3` or newer for the documented production setup. Local development can use PHP's built-in server.

## Quick start

From the repository root, run the setup script and start the local development server:

```bash
./setup.sh
php -S localhost:8000
```

Open [localhost:8000](http://localhost:8000) to view the site. Use the setup script's optional cleanup only in a separate deployment copy.

| File                     | What to configure                                                  |
| ------------------------ | ------------------------------------------------------------------ |
| `data/site.json`         | Branding, footer, pixel artwork, and maintenance settings.         |
| `data/modules.json`      | Active modules, mount positions, and module-specific placeholders. |
| `data/card.json`         | Content displayed by the included Card module.                     |
| `data/placeholders.json` | Optional project-wide placeholders.                                |
| `index.php`              | Page metadata, loader settings, and navigation error messages.     |

The `schemaVersion` in `data/site.json` must match `CORE_SITE_DATA_SCHEMA` in `js/core/config.js`. When upgrading an existing site, follow the [schema migration instructions](docs/configuration.md#schema-migration).

## Scope

Pixelian currently focuses on the frontend, providing a configurable site shell, reusable interface components, shared services, a module system, and maintenance functionality. Applications are responsible for their own content, backend logic, authentication, and authorization.

## License

See [LICENSE](LICENSE) for usage, distribution, and attribution requirements.

## Documentation

| Document                  | Covers                                                        |
| ------------------------- | ------------------------------------------------------------- |
| [GUIDE](GUIDE.md)         | Architecture, startup, and the technical documentation index. |
| [CHANGELOG](CHANGELOG.md) | Release history, compatibility changes, and migrations.       |
| [SECURITY](SECURITY.md)   | Supported releases and private vulnerability reporting.       |