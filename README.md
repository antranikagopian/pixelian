# Pixelian

Pixelian is a source-available, modular foundation for PHP projects, created by Antranik Agopian.

The name combines **pixel** with the Armenian surname suffix **-ian**, representing a family of pixels.

## Components

| Component                     | Covers                                                           |
| ----------------------------- | ---------------------------------------------------------------- |
| [Core](core/README.md)        | Site shell, shared components, services, and module integration. |
| [Installer](#installation)    | Project installation and configuration.                          |
| [Modules](modules/README.md)  | Independent extensions for Pixelian Core.                        |
| [Examples](#standalone-pages) | Standalone pages and an nginx configuration reference.           |

## Installation

Use the Pixelian repository source or the Core release archive to install Core and any available additional modules.

The Installer requires Bash, PHP `8.4.27` or newer, and standard GNU utilities. Run as the project user, not root. Specify a new destination directory whose parent already exists, outside the source repository and any existing Git checkout.

From the source directory, run:

```bash
./install.sh --destination=../my-project

cd ../my-project
php -S localhost:8000
```

Open [localhost:8000](http://localhost:8000) to view the site.

The default installation includes Core and its bundled Card module. Additional modules may be selected by specifying their names when their sources are available.

The Installer requests the required project details, replaces supported placeholders, and registers the selected modules. Existing destination directories are not modified.

The Installer copies only runtime files and required legal notices. Identical component licenses share a single root `LICENSE`. Documentation and development files remain in the source distribution.

### Standalone pages

Set up standalone pages independently when Core is not required:

```bash
./install.sh redirect --destination=../forwarding
./install.sh error --destination=../error-pages
```

Include `redirect` or `error` alongside Core and module names when required. Review the error-specific placeholders before deploying the HTTP error page.

Adapt [nginx.example.conf](examples/nginx.example.conf) separately for production deployment. See [Deployment](core/docs/deployment.md) for server configuration and standalone page guidance.

### Options

| Option                 | Covers                                       |
| ---------------------- | -------------------------------------------- |
| `--destination=<path>` | New project directory.                       |
| `--version`            | Release version.                             |
| `-h`, `--help`         | Available components, options, and examples. |

## License

See [LICENSE](LICENSE) for usage, distribution, and attribution requirements. Each independently distributed component includes its applicable license.

## Documentation

| Document                            | Covers                                                        |
| ----------------------------------- | ------------------------------------------------------------- |
| [Core GUIDE](core/GUIDE.md)         | Architecture, startup, and the technical documentation index. |
| [Core CHANGELOG](core/CHANGELOG.md) | Release history, compatibility changes, and migrations.       |
| [Core SECURITY](core/SECURITY.md)   | Supported releases and private vulnerability reporting.       |