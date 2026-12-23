# Modules

[Back to GUIDE](../GUIDE.md)

Pixelian loads the modules listed in `data/modules.json`. The loader imports each manifest, reads its declared data files, checks compatibility, and calls its initializer. Each module manages its configuration, optional interface, and resource lifecycle.

## Documentation

| Topic                                                   | Covers                                                                   |
| ------------------------------------------------------- | ------------------------------------------------------------------------ |
| [Registration](#registration)                           | Module names, mount targets, placement, and fallback behavior.           |
| [File structure](#file-structure)                       | Module code, stylesheets, and data files.                                |
| [Manifest and requirements](#manifest-and-requirements) | Entry points, version requirements, core capabilities, and peer modules. |
| [Lifecycle](#lifecycle)                                 | Loading data, initializing modules, and cleaning up.                     |

Other references: [Configuration](configuration.md) - [Core API](core-api.md)

## Registration

Add a module to the `modules` array in `data/modules.json`. This example places the included Card module first inside `#module`:

```json
{
    "modules":
    [
        {
            "name": "card",
            "target": "#module",
            "position": "first"
        }
    ]
}
```

A string entry such as `"card"` uses the module's own mount defaults. An object entry accepts these properties:

| Property       | Type   | Behavior                                                                                                             |
| -------------- | ------ | -------------------------------------------------------------------------------------------------------------------- |
| `name`         | String | Required. Identifies the directory `js/modules/{name}/`.                                                             |
| `target`       | String | Optional CSS selector for the mount container. Card defaults to `"#module"`.                                         |
| `position`     | String | Optional placement within the container. Accepts `"first"` or `"last"`. Card defaults to `"first"`.                  |
| `placeholders` | Object | Optional substitutions for this module's embedded JSON. See [JSON placeholders](configuration.md#json-placeholders). |

Use unique module names containing lowercase letters, digits, underscores, or hyphens. The names `site`, `modules`, and `placeholders` are reserved for core configuration. The loader ignores reserved names and duplicate registrations after the first valid entry.

If registration data is unavailable or `modules` is missing, `null`, or not an array, the loader falls back to Card. To disable all optional modules, use `{ "modules": [] }`.

## File structure

| Path                            | Responsibility                                               |
| ------------------------------- | ------------------------------------------------------------ |
| `js/modules/{name}/config.js`   | Declares the module version, requirements, and dependencies. |
| `js/modules/{name}/manifest.js` | Exports the descriptor consumed by the loader.               |
| `js/modules/{name}/main.js`     | Provides the public initializer and module behavior.         |
| `css/{name}.css`                | Contains optional module styles.                             |
| `data/{name}.json`              | Contains optional module configuration.                      |
| `data/{name}/`                  | Holds additional module data files.                          |

Keep reusable, module-independent helpers in `js/core/`. Keep module-specific helpers in their owning `js/modules/{name}/` directory, including helpers consumed by dependent modules.

Card is the only module included in Pixelian itself.

Prefix module CSS classes with `module-{name}-`, as in `.module-card-example`, and use the same prefix for animation names.

Use relative JavaScript imports to preserve the active release asset prefix. Load additional stylesheets through `loadCSS()` from `js/core/loader.js`.

## Manifest and requirements

The default export from `manifest.js` provides `name`, `config`, and `init`. The loader calls `init(moduleData, mount)` with parsed data keyed by its declared URL and the registration's `target` and `position`. Name the module's public initializer `init` followed by the module name in PascalCase, for example `initCard()`.

| Export from `config.js` | Purpose                                                               |
| ----------------------- | --------------------------------------------------------------------- |
| `VERSION`               | Module version used for compatibility checks.                         |
| `REQUIRES_CORE`         | Minimum supported Pixelian core version.                              |
| `REQUIRES_PRIMITIVES`   | Case-sensitive identifiers for required core capabilities.            |
| `REQUIRES_DATA`         | JSON URLs to load before calling the initializer.                     |
| `DEPENDENCIES`          | Object mapping peer module names to their minimum supported versions. |

Use the registered capability name in `REQUIRES_PRIMITIVES`. For example, `Events` identifies the capability that exports the `EVENTS` event bus. `Sanitize` identifies the capability provided by `sanitizer.js`.

Register required peer modules in `data/modules.json`. A successful dependency check confirms that a compatible version is registered, not that its interface is mounted or its initialization has completed.

Initializers run concurrently. A module that requires another module's initialized interface must use that module's documented lifecycle to determine when it is ready.

A required module can remain registered without mounting an interface when its configuration supports that behavior.

## Lifecycle

1. `index.php` prepares available assets, embedded JSON, and placeholder maps for enabled modules.
2. `js/modules/index.js` reads the registration list and imports each module's `manifest.js`. If an import fails, the loader logs a warning and skips that module.
3. For each imported module, `js/app.js` reads the URLs in `REQUIRES_DATA`. It checks embedded JSON first and falls back to an HTTP request. If a file is unavailable, the loader logs a warning and omits that URL from `moduleData`.
4. The loader checks the module's core, primitive, and peer requirements before calling `init(moduleData, mount)`. The initializer validates its data, applies defaults, and mounts an interface when required by the module configuration.

When destroying a module instance, release its listeners, timers, connections, child windows, and DOM elements. To disable a module on the next page load, remove its registration from `data/modules.json`. Check other modules' `DEPENDENCIES` before removing its files.