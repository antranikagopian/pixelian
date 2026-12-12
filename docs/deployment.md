# Deployment

[Back to GUIDE](../GUIDE.md)

The production reference uses nginx with PHP-FPM and `index.php` as the application entry point. For local development with PHP's built-in server, see the [quick start](../README.md#quick-start).

## Documentation

| Topic                                       | Covers                                                               |
| ------------------------------------------- | -------------------------------------------------------------------- |
| [Prepare](#prepare)                         | Site configuration, the deployment copy, and nginx setup.            |
| [Optional cleanup](#optional-cleanup)       | Removing development files from the deployment copy.                 |
| [Routing and caching](#routing-and-caching) | Application paths, assets, maintenance responses, and event streams. |
| [Before launch](#before-launch)             | Startup, maintenance, accessibility, and public access checks.       |

Other references: [Configuration](configuration.md) - [Security and accessibility](security-accessibility.md)

## Prepare

1. Run `./setup.sh` from the repository root. Review the branding and site settings in `data/site.json` and the page metadata in `index.php`.
2. Create a separate deployment copy. Use that copy for any production cleanup.
3. Adapt `nginx.example.conf` for the site's hostname, HTTPS settings, document root, PHP-FPM connection, and application routes.
4. Install the adapted nginx configuration outside the public document root.
5. Run `nginx -t`. Reload nginx after the configuration passes validation.

## Optional cleanup

Run `./setup.sh` in the deployment copy to review the optional cleanup choices. The script asks you to type `DEPLOY` before the review and prompts for confirmation before removing selected files or groups of files.

Install the adapted nginx configuration before removing `nginx.example.conf` from the deployment copy. Preserve runtime files, application data, and required license notices.

## Routing and caching

| Request                              | Expected response                                                                                                                                                                                      |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Normal application path              | Route the request to `index.php` so Pixelian can render the page, including on direct visits to supported application paths.                                                                           |
| CSS, JavaScript, icons, or media     | Serve the requested file with its correct content type. A missing asset should produce a missing-file response.                                                                                        |
| Application path during maintenance  | Preserve the PHP-generated maintenance HTML, HTTP `503`, and `Cache-Control: no-store`.                                                                                                                |
| Same path with `maintenanceStatus=1` | Return uncached JSON. With a readable schema `3` configuration, the response is HTTP `200` both during maintenance and after reopening. A missing or incompatible schema returns HTTP `503` with `{}`. |
| Independent API or event stream      | Route the request to its backend and apply that endpoint's access controls. For Server-Sent Events (SSE), deliver events as they arrive and use a read timeout longer than the heartbeat interval.     |

Check responses through the public hostname so the test includes nginx and any CDN. A cached normal page can hide the start of maintenance. A cached `503` can keep showing the maintenance page after the site reopens. If visitors see a generic error page during maintenance, check whether nginx or the CDN is replacing the PHP response body.

## Before launch

- Confirm that `schemaVersion` in `data/site.json` matches the deployed core. The supplied core expects the integer `3`.
- Test a normal page load, a direct visit to an application path, a missing asset, and a visit with JavaScript disabled.
- Enable maintenance and check both responses through the public hostname. The page request should return the maintenance HTML with HTTP `503`. The same path with `maintenanceStatus=1` should return the status JSON with HTTP `200`.
- Extend the estimate, let the countdown expire, and test manual refresh, automatic refresh, and cancellation. Set `maintenance.enabled` to `false` and confirm that an open maintenance page detects reopening.
- Inspect the maintenance HTML and status JSON to verify which configuration values visitors can read.
- Select a visible background window from the taskbar. Verify that it receives focus within its stacking tier, then select it again when it is in the foreground to minimize it. Select it once more to restore it. Test the close control separately.
- Open multiple windows with the same `taskbarGroup.id`. Verify grouping, activation, restoration, individual closure, keyboard dismissal, and vertical scrolling. Close all but one member and verify that the individual entry returns.
- Use the group close control to close visible and minimized members. Verify that other groups remain unaffected and closed persistent entries remain available.
- Test taskbar keyboard focus and horizontal scrolling on mobile.
- On a fresh visit, verify that the privacy dialog stays closed and the footer highlight is visible. Open Privacy, dismiss it without choosing, and verify that the highlight returns on reload.
- Choose Turn on saving and verify that the selected theme and eligible window layouts survive a reload. Choose Turn off and delete and verify that the saved appearance values are removed and the off choice persists.
- Enable reduced motion and verify that the footer pixel stays steady and the Privacy button remains keyboard-operable.
- Confirm that public routes cannot serve development metadata, credentials, or private server configuration.