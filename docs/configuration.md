# Configuration

[Back to GUIDE](../GUIDE.md)

Pixelian reads site settings from `data/site.json`, module registration from `data/modules.json`, and optional shared placeholders from `data/placeholders.json`. Page metadata and early startup settings belong in `index.php`.

## Documentation

| Topic                                               | Covers                                                         |
| --------------------------------------------------- | -------------------------------------------------------------- |
| [Site configuration](#site-configuration)           | Branding, footer, schema validation, and fallback.             |
| [Schema migration](#schema-migration)               | Upgrading existing configuration to schema `3`.                |
| [Dates and timezones](#dates-and-timezones)         | Calendar dates, UTC instants, and local display.               |
| [Maintenance mode](#maintenance-mode)               | Activation, estimates, extensions, status checks, and refresh. |
| [Updates](#updates)                                 | Deployment detection and automatic refresh.                    |
| [Pixel patterns](#pixel-patterns)                   | Named artwork, automatic layout, and column overrides.         |
| [JSON placeholders](#json-placeholders)             | Tokens, precedence, supported values, and replacement.         |
| [Bootstrap configuration](#bootstrap-configuration) | Metadata, loader settings, and navigation errors.              |
| [Module configuration](#module-configuration)       | Registration, placement, and fallback behavior.                |
| [Applying changes](#applying-changes)               | Reload behavior and live maintenance updates.                  |
| [Privacy settings](#privacy-settings)               | Appearance saving, withdrawal, and browser storage.            |

Other references: [Modules](modules.md) - [Core API](core-api.md) - [Deployment](deployment.md)

## Site configuration

The following `data/site.json` example enables branding and leaves maintenance disabled. Preserve the attribution required by your [LICENSE](../LICENSE).

```json
{
    "schemaVersion": 3,
    "title": "YourProject",
    "tagline": "YourTagline",
    "showBrand": true,
    "showTagline": true,
    "startupWindow": null,
    "panelDefaults":
    {
        "enabled": true,
        "showFrame": true,
        "showHeader": true,
        "draggable": true,
        "showMinimize": true,
        "showMaximize": true,
        "showInTaskbar": true,
        "persistInTaskbar": false,
        "startClosed": false,
        "autoExpand": true,
        "autoMaximizeMobile": true,
        "zIndexBase": 3000,
        "minWidth": 260,
        "minHeight": 80
    },
    "pixelPatterns":
    {
        "default": [1,1,1,1,1,1,1],
        "error": [1,0,1,0,1,0,1,0,1],
        "maintenance":
        [
            1,0,0,0,0,0,1,
            1,1,0,0,0,1,1,
            1,0,1,0,1,0,1,
            1,0,0,1,0,0,1,
            1,0,1,0,1,0,1,
            1,1,0,0,0,1,1,
            1,0,0,0,0,0,1
        ]
    },
    "maintenance":
    {
        "enabled": false,
        "setAt": null,
        "modifiedAt": null,
        "message": "",
        "refresh":
        {
            "enabled": true,
            "delayMs": 10000
        }
    },
    "updates":
    {
        "enabled": true,
        "autoRefresh": true
    },
    "privacy":
    {
        "savingOff": "You can change your theme and window layout for this visit. Turn on saving if you'd like this browser to remember them next time.\n\nYou can turn saving off and delete these preferences at any time.",
        "savingOn": "This browser remembers your theme and window layout for future visits.\n\nTurn off saving to delete these preferences. Your browser will remember that saving is off."
    },
    "copyright": "&copy; {year} YourCopyright",
    "attribution": "Powered by <a href=\"https://pixelian.dev\" target=\"_blank\" rel=\"noopener noreferrer\">Pixelian.dev</a>",
    "showAttribution": true
}
```

| Property                   | Type             | Behavior                                                                                                                                                 |
| -------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `schemaVersion`            | Integer          | Required. Must match `CORE_SITE_DATA_SCHEMA` in `js/core/config.js`.                                                                                     |
| `title`, `tagline`         | String           | Header branding rendered as plain text.                                                                                                                  |
| `showBrand`, `showTagline` | Boolean          | Control title and tagline visibility independently.                                                                                                      |
| `startupWindow`            | String or `null` | Optional window identifier to focus after successful module initialization on the root homepage. Closed, minimized, and unavailable windows are ignored. |
| `copyright`, `attribution` | String           | Footer content. Both fields accept trusted HTML.                                                                                                         |
| `showAttribution`          | Boolean          | Controls attribution visibility, subject to the license.                                                                                                 |
| `pixelPatterns`            | Object           | Named site artwork and optional layout overrides.                                                                                                        |
| `maintenance`              | Object           | Maintenance state, estimates, message, and refresh settings.                                                                                             |
| `updates`                  | Object           | Optional deployment detection and automatic refresh settings.                                                                                            |
| `storageId`                | String           | Optional stable installation ID generated by `setup.sh` from the project name and a random suffix. Used to scope appearance preferences.                 |
| `panelDefaults`            | Object           | Optional shared behavior defaults for components that consume the panel configuration resolver.                                                          |

Module initialization runs concurrently. Registration order and mount position do not determine window stacking order.

Use `startupWindow` to select the initial foreground window independently of module initialization order.

Normal startup prefers embedded site JSON, then requests `/data/site.json`. If neither source is available, Pixelian uses built-in branding and a seven-pixel pattern. A loaded configuration with an incompatible schema produces a configuration error.

### Panel defaults

The optional `panelDefaults` object establishes shared application panel behavior.

Components explicitly consume these defaults through `resolvePanelOptions()`. Core does not automatically apply site defaults to every panel or internal dialog.

Configuration resolution follows this order:

1. Component fallback defaults.
2. Site panel defaults.
3. Component-specific overrides.
4. Optional additional override layers.

The last valid value takes precedence. Explicit boolean `false` values are preserved. Invalid values retain the inherited configuration.

Window identity properties, including `id`, `title`, `label`, and `icon`, are not inherited from site defaults.

| Property             | Type    | Behavior                                                |
| -------------------- | ------- | ------------------------------------------------------- |
| `enabled`            | Boolean | Enable the component's configurable panel presentation. |
| `showFrame`          | Boolean | Display the panel frame where supported.                |
| `showHeader`         | Boolean | Display the panel titlebar where supported.             |
| `draggable`          | Boolean | Enable movable window behavior.                         |
| `showMinimize`       | Boolean | Display the minimize control.                           |
| `showMaximize`       | Boolean | Display the maximize control.                           |
| `showInTaskbar`      | Boolean | Display the window in the taskbar.                      |
| `persistInTaskbar`   | Boolean | Retain the taskbar entry after closing.                 |
| `startClosed`        | Boolean | Initially close the window where supported.             |
| `autoExpand`         | Boolean | Enable adaptive window height.                          |
| `autoMaximizeMobile` | Boolean | Automatically maximize on compact viewports.            |
| `zIndexBase`         | Integer | Window stacking tier.                                   |
| `minWidth`           | Integer | Minimum window width in pixels.                         |
| `minHeight`          | Integer | Minimum window height in pixels.                        |

Components retain ownership of window identities, lifecycle constraints, and supported presentation modes.

Omitting `panelDefaults` preserves component fallback behavior. Consult the component documentation for supported overrides.

### Privacy settings

Appearance saving starts off. Visitors can use themes and move windows during the current visit. To remember their settings across visits, they can open **Privacy** in the footer and choose **Turn on saving**.

Appearance saving controls theme and window layout persistence only. Functional browser storage, such as automatic refresh protection, operates independently of this preference.

Configure the dialog messages in the `privacy` object in `data/site.json`.

| Property            | Type   | Behavior                                         |
| ------------------- | ------ | ------------------------------------------------ |
| `privacy.savingOff` | String | Message displayed when appearance saving is off. |
| `privacy.savingOn`  | String | Message displayed when appearance saving is on.  |

Both properties are optional. Each missing, blank, or non-string value uses its own JavaScript fallback. Messages render as plain text. Use `\n\n` for a paragraph break.

Example:

```json
{
    "privacy":
    {
        "savingOff": "You can change your theme and window layout for this visit. Turn on saving if you'd like this browser to remember them next time.\n\nYou can turn saving off and delete these preferences at any time.",
        "savingOn": "This browser remembers your theme and window layout for future visits.\n\nTurn off saving to delete these preferences. Your browser will remember that saving is off."
    }
}
```

| Action                                       | Result                                                                                     |
| -------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Open **Privacy**                             | Show the current saving state and clear the footer highlight for this page.                |
| Choose **Turn on saving**                    | Remember the on choice and save the current themes and eligible window layouts.            |
| Choose **Keep saving off**                   | Remember the off choice and remove any saved appearance preferences for this installation. |
| Choose **Keep saving**                       | Keep saving enabled and save the current themes and eligible window layouts.               |
| Choose **Turn off and delete**               | Turn saving off and delete this installation's saved themes and window layouts.            |
| Close the dialog or press `Escape` inside it | Preserve the current choice and return focus to the footer button.                         |

Appearance keys use `pixelian:<storageId>:<key>`. Keep `storageId` when upgrading or renaming a site. For a separate installation made from a configured copy, remove the copied ID and run `setup.sh` to generate a new one.

## Schema migration

1. Review existing `YYYYMMDDHHmmss` values. Convert any authored as local times to UTC using the timezone and offset on each event date.
2. Preserve date-only values and Unix millisecond timestamps in their existing representations.
3. Change `schemaVersion` in `data/site.json` from `2` to the integer `3`. The string `"3"` is invalid.
4. Deploy matching PHP, JavaScript, and site data together. Review custom imports and selectors against the [CHANGELOG](../CHANGELOG.md).

The site schema and Pixelian release version are independent. Increment the schema when incompatible configuration requires migration.

## Dates and timezones

| Format            | Meaning                                                 | Example          |
| ----------------- | ------------------------------------------------------- | ---------------- |
| `YYYYMMDD`        | Calendar date                                           | `20261210`       |
| `YYYY-MM-DD`      | Calendar date                                           | `2026-12-10`     |
| `YYYYMMDDHHmmss`  | UTC instant                                             | `20261210143000` |
| Unix milliseconds | Numeric timestamp used by APIs such as the status cache | `cachedAt`       |

`20261210143000` means December 10, 2026 at 14:30 UTC. Its full display in Athens is `December 10, 2026 at 16:30:00 (UTC+02:00)`. The offset is calculated for the displayed instant. Visitors in different timezones count down to the same deadline.

## Maintenance mode

Set `maintenance.enabled` to `true` to serve the maintenance page. Set it to `false` when the site is ready to reopen. Reaching a deadline makes refresh available while the flag continues to control site availability.

| Property under `maintenance` | Type             | Default | Behavior                                                                                                           |
| ---------------------------- | ---------------- | ------- | ------------------------------------------------------------------------------------------------------------------ |
| `enabled`                    | Boolean          | `false` | Only boolean `true` activates maintenance.                                                                         |
| `setAt`                      | String or `null` | `null`  | Original completion estimate in UTC `YYYYMMDDHHmmss` format.                                                       |
| `modifiedAt`                 | String or `null` | `null`  | Revised estimate. Requires a valid `setAt` and a strictly later valid datetime.                                    |
| `message`                    | String           | `""`    | Optional public plain text. Blank messages are hidden.                                                             |
| `refresh.enabled`            | Boolean          | `true`  | Set to `false` for manual refresh only.                                                                            |
| `refresh.delayMs`            | Integer          | `10000` | Automatic refresh delay in milliseconds. Accepts `1000` through `86400000`, inclusive. Invalid values use `10000`. |

### Extending maintenance

Keep `setAt` when extending maintenance. Set `modifiedAt` to the new deadline. For another extension, replace `modifiedAt` again. This preserves the original estimate and the current revision.

```json
{
    "maintenance":
    {
        "enabled": true,
        "setAt": "20261218231100",
        "modifiedAt": "20261218231200",
        "message": "We need more time to finish the update.",
        "refresh":
        {
            "enabled": true,
            "delayMs": 10000
        }
    }
}
```

Use literal maintenance values. PHP reads them before replacing placeholders in embedded JSON.

### Countdown and refresh

| Condition                       | Behavior                                                                   |
| ------------------------------- | -------------------------------------------------------------------------- |
| Valid future `setAt`            | Count down to the original estimate.                                       |
| Valid later `modifiedAt`        | Count down to the revised estimate and retain the original for comparison. |
| Missing or invalid `setAt`      | Keep maintenance active without a timed estimate.                          |
| Invalid or earlier `modifiedAt` | Continue using the valid original estimate.                                |
| Effective deadline reached      | Offer manual refresh. Start an automatic refresh countdown when eligible.  |
| Automatic refresh cancelled     | Keep the current page open with manual refresh available.                  |
| Maintenance disabled            | Reload the normal site after a successful status check.                    |

With the default delay, the automatic countdown starts at `Refreshing in 10s`. The refresh guard uses session storage to limit repeated automatic reloads for the same page and deadline.

### Status checks

The open page checks for updates every `60000` milliseconds while visible and checks again when the visitor returns to the tab. A failed check preserves the current settings.

| Request                                                                      | Response                                                                    |
| ---------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Page request during maintenance                                              | Maintenance HTML with HTTP `503` and `Cache-Control: no-store`.             |
| Same path with `maintenanceStatus=1` and a readable schema-`3` configuration | HTTP `200` with `enabled`, `setAt`, `modifiedAt`, `message`, and `refresh`. |
| Status check with missing or incompatible schema                             | HTTP `503` with an empty JSON object.                                       |

The status JSON and the page HTML are separate responses. The supplied PHP skips individual module assets in maintenance but still embeds the registration list as `data-modules` in the HTML.

## Updates

Configure update detection in `data/site.json`.

| Property              | Type    | Default | Behavior                                                                          |
| --------------------- | ------- | ------- | --------------------------------------------------------------------------------- |
| `updates.enabled`     | Boolean | `true`  | Enable deployment detection.                                                      |
| `updates.autoRefresh` | Boolean | `true`  | Refresh after a 10-second countdown. Set to `false` to offer manual refresh only. |

Checks run after successful startup, every 60 seconds while visible, and when the visitor returns to the tab.

Managed releases use the active release directory as their deployment identity when release-specific asset serving is enabled. Other installations use `CORE_VERSION`.

A changed deployment fingerprint opens a transient update dialog. Choose **Refresh now** to reload the page. Choose **Cancel**, close the dialog, or press `Escape` to dismiss that fingerprint for the current page lifetime.

Hiding the page suspends polling and cancels pending refreshes. Returning to the page checks again.

Automatic refresh uses the shared session storage guard. Manual refresh remains available when the guard is unavailable or blocks a repeat. Appearance preferences are not modified.

See [Deployment](deployment.md#routing-and-caching) for release-specific assets and caching requirements.

## Pixel patterns

A named pattern accepts a flat array or an object containing `pattern` and optional `cols`. Use numeric `1` for a filled cell and `0` for an empty cell.

| Pattern                     | Use                                                     |
| --------------------------- | ------------------------------------------------------- |
| `pixelPatterns.default`     | Main site artwork, loader sizing, and fallback.         |
| `pixelPatterns.error`       | Error artwork where supported. Falls back to `default`. |
| `pixelPatterns.maintenance` | Maintenance artwork. Falls back to `default`.           |

The top-level `maintenance` object controls site availability. `pixelPatterns.maintenance` controls the artwork.

### Seven-column artwork

A 49-cell hourglass automatically forms a seven-column square:

```json
{
    "pixelPatterns":
    {
        "default": [1,1,1,1,1,1,1],
        "error": [1,0,1,0,1,0,1,0,1],
        "maintenance":
        [
            1,0,0,0,0,0,1,
            1,1,0,0,0,1,1,
            1,0,1,0,1,0,1,
            1,0,0,1,0,0,1,
            1,0,1,0,1,0,1,
            1,1,0,0,0,1,1,
            1,0,0,0,0,0,1
        ]
    }
}
```

### Layout and fallback

| Condition, in priority order                   | Layout                                              |
| ---------------------------------------------- | --------------------------------------------------- |
| Positive `cols` override                       | Use the specified width and round the row count up. |
| Perfect square with a side of up to `16` cells | Use a square grid.                                  |
| Other pattern of up to seven cells             | Use one row.                                        |
| Remaining patterns                             | Use seven columns. The final row can be incomplete. |

For example, eight cells normally use seven columns. To display two equal rows, use `{ "pattern": [1, 0, 0, 1, 0, 1, 1, 0], "cols": 4 }`.

Pattern names can contain letters, digits, underscores, and hyphens. PHP skips malformed or empty patterns, normalizes accepted cells to `0` or `1`, and supplies seven filled cells when no valid `default` exists. A custom name takes effect when a component requests it. The shared decorative container is `.core-pixels-canvas`.

## JSON placeholders

| Scope           | Source                                | Applies to                           | Accepted values                                                      |
| --------------- | ------------------------------------- | ------------------------------------ | -------------------------------------------------------------------- |
| Built-in        | `index.php`                           | Embedded core and active module JSON | Generated strings.                                                   |
| Project-wide    | `data/placeholders.json`              | Embedded core and active module JSON | Strings.                                                             |
| Module-specific | `placeholders` in `data/modules.json` | The declaring module's embedded JSON | Strings and numbers. Numbers are converted to text for substitution. |

Built-in values take precedence over project-wide values, followed by module-specific values.

| Built-in token        | Value                                                                                                                                                      |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `{pixelianName}`      | `Pixelian`                                                                                                                                                 |
| `{pixelianNameLower}` | `pixelian`                                                                                                                                                 |
| `{pixelianVersion}`   | Current core version.                                                                                                                                      |
| `{pixelianBuildDate}` | Core build date in `YYYYMMDD` format, extracted from `CORE_BUILD_DATE` in `js/core/config.js`. An invalid or unavailable date resolves to an empty string. |
| `{year}`              | Current UTC year in `YYYY` format.                                                                                                                         |
| `{nextYearDate}`      | Current UTC date plus one year in `YYYYMMDD` format.                                                                                                       |
| `{nextYearDateTime}`  | Current UTC date and time plus one year in `YYYYMMDDHHmmss` format.                                                                                        |

Example `data/placeholders.json`:

```json
{
    "{pixelianDomain}": "pixelian.dev",
    "{pixelianAuthor}": "Antranik Agopian"
}
```

Replacement runs once on raw JSON before parsing. Unknown tokens remain unchanged. A replacement must be valid in its surrounding JSON context. Invalid resulting JSON is logged and skipped.

Use literal module names, schema versions, pixel layouts, and maintenance settings because PHP reads these before substitution. Direct JSON requests return the source file. For dynamic data, call `resolveDataPlaceholders()` with the appropriate embedded map. The JavaScript helper replaces tokens in string values and preserves object keys.

## Bootstrap configuration

`index.php` defines page metadata and the inline `SITE_CONFIG` used before application initialization.

| Property                            | Behavior                                                                                                            |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `brandLogo`, `brandName`, `tagline` | Branding values retained in the bootstrap configuration.                                                            |
| `enableSiteLoader`                  | Enables the animated loader. The supplied value is `true`.                                                          |
| `loaderTimeout`                     | Delay in milliseconds before displaying a startup recovery message and retry action. The supplied value is `15000`. |
| `pixelPatterns`                     | Normalized artwork generated from site data.                                                                        |
| `loaderPixelCount`                  | Default pattern column count, with a minimum of `3`.                                                                |
| `errorMessages`                     | Messages for supported navigation error codes.                                                                      |
| `errorContainer`                    | Bootstrap error overlay selector. The supplied value is `main`.                                                     |

Supported navigation error codes are `400`, `401`, `403`, `404`, `405`, `408`, `413`, `414`, `429`, and `500`. A recognized query such as `?error=404` selects its interface message. Authentication challenges, rate-limit responses, and maintenance HTTP `503` are handled separately.

Update document metadata in `index.php` when changing the page title, description, or social preview. Header branding in `data/site.json` controls the visible interface.

## Module configuration

Register modules under `modules` in `data/modules.json`. Card is the included module and the fallback when registration data is unavailable or invalid.

```json
{
    "modules":
    [
        {
            "name": "card",
            "target": "#module",
            "position": "first",
            "placeholders":
            {
                "{cardLabel}": "Featured content"
            }
        }
    ]
}
```

| Property       | Type   | Behavior                                               |
| -------------- | ------ | ------------------------------------------------------ |
| `name`         | String | Required. Identifies `js/modules/{name}/`.             |
| `target`       | String | Optional mount selector.                               |
| `position`     | String | Optional `first` or `last` placement.                  |
| `placeholders` | Object | Optional substitutions for the module's embedded JSON. |

A string entry such as `"card"` uses the module's own placement defaults. Card uses `#module` and `first`. Names must be unique. Use lowercase letters, digits, underscores, or hyphens. `site`, `modules`, and `placeholders` are reserved.

Unavailable registration data or a missing, `null`, or non-array `modules` value selects the Card fallback. An explicit empty array, `{ "modules": [] }`, enables no optional modules.

## Applying changes

Reload the page to pick up site settings, module registrations, placeholder maps, and bootstrap changes. Saved themes and window geometry can persist across reloads.

Open application pages can detect deployment changes when update detection is enabled. See [Updates](#updates).

An open maintenance page can pick up a revised estimate, message, refresh setting, or disabled maintenance flag through its status checks. A visitor already viewing the normal site enters maintenance on a subsequent page request.
