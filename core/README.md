# Pixelian Core

Pixelian Core provides a configurable site shell, reusable interface components, shared services, and an extensible module system for PHP projects.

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

## Requirements

- PHP `8.4.27` or newer.
- A modern browser with JavaScript enabled.
- nginx `1.26.3` or newer for the documented production configuration.

Local development can use PHP's built-in server without nginx.

## Quick start

From the Pixelian repository root, set up Core:

```bash
./install.sh core --destination=../my-project

cd ../my-project
php -S localhost:8000
```

Open [localhost:8000](http://localhost:8000) to view the site.

Standalone forwarding and HTTP error pages are available separately through Pixelian Installer.

| File                     | What to configure                                                  |
| ------------------------ | ------------------------------------------------------------------ |
| `data/site.json`         | Branding, footer, pixel artwork, and maintenance settings.         |
| `data/modules.json`      | Active modules, mount positions, and module-specific placeholders. |
| `data/card.json`         | Content displayed by the included Card module.                     |
| `data/placeholders.json` | Optional project-wide placeholders.                                |
| `index.php`              | Page metadata, loader settings, and navigation error messages.     |

The `schemaVersion` in `data/site.json` must match `CORE_SITE_DATA_SCHEMA` in `js/core/config.js`. When upgrading an existing site, follow the [schema migration instructions](docs/configuration.md#schema-migration).

## Scope

Pixelian Core currently focuses on the frontend. Applications are responsible for their own content, backend logic, authentication, and authorization.

## License

See [LICENSE](LICENSE) for usage, distribution, and attribution requirements.

## Documentation

| Document                  | Covers                                                        |
| ------------------------- | ------------------------------------------------------------- |
| [GUIDE](GUIDE.md)         | Architecture, startup, and the technical documentation index. |
| [CHANGELOG](CHANGELOG.md) | Release history, compatibility changes, and migrations.       |
| [SECURITY](SECURITY.md)   | Supported releases and private vulnerability reporting.       |