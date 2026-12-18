# Deployment

[Back to GUIDE](../GUIDE.md)

The production reference uses nginx with PHP-FPM and `index.php` as the application entry point. For local development with PHP's built-in server, see the [quick start](../README.md#quick-start).

## Documentation

| Topic                                       | Covers                                                         |
| ------------------------------------------- | -------------------------------------------------------------- |
| [Prepare](#prepare)                         | Site configuration, the deployment copy, and nginx setup.      |
| [Optional cleanup](#optional-cleanup)       | Removing development files from the deployment copy.           |
| [Routing and caching](#routing-and-caching) | Application paths, assets, maintenance, and deployment status. |
| [Standalone pages](#standalone-pages)       | Optional domain forwarding and server-managed error pages.     |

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

| Request                              | Expected response                                                                                                                                                                                                 |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Normal application path              | Route the request to `index.php` so Pixelian can render the page, including on direct visits to supported application paths. Serve the HTML without caching.                                                      |
| CSS, JavaScript, icons, or media     | Serve the requested file with its correct content type. A missing asset should produce a missing-file response.                                                                                                   |
| Application path during maintenance  | Preserve the PHP-generated maintenance HTML, HTTP `503`, and `Cache-Control: no-store`.                                                                                                                           |
| Same path with `maintenanceStatus=1` | Return uncached JSON. With a readable configuration and compatible schema, the response is HTTP `200` both during maintenance and after reopening. A missing or incompatible schema returns HTTP `503` with `{}`. |
| Same path with `versionStatus=1`     | Return uncached JSON containing the deployment fingerprint and update settings. Return HTTP `503` with `{}` during maintenance or when the deployment fingerprint is unavailable.                                 |
| Release-specific JavaScript and CSS  | When enabled, serve assets from the identified active release using the configured asset cache policy. Reject inactive release paths at the origin.                                                               |

Check responses through the public hostname so the test includes nginx and any CDN. A cached normal page can hide the start of maintenance. A cached `503` can keep showing the maintenance page after the site reopens. If visitors see a generic error page during maintenance, check whether nginx or the CDN is replacing the PHP response body.

### Release-specific assets

Managed deployments can preserve static asset caching by using release-specific JavaScript and CSS URLs.

Enable release-specific assets only when:

- The deployment uses uniquely named release directories containing `.build.json`.
- The front controller receives the FastCGI parameter `PIXELIAN_RELEASE_ASSETS` with the value `1`.
- Nginx resolves `/_release/{release}/js/` and `/_release/{release}/css/` to the corresponding active release.
- The release routes preserve existing access restrictions, file protections, security headers, and cache policies.

Relative JavaScript and CSS imports retain the release prefix. Stylesheets loaded through `loadCSS()` use the same prefix.

Activate completed releases atomically. Each new release or rollback changes the deployment fingerprint. Direct modifications to an existing release do not change its identity or invalidate previously cached assets.

Without release-specific assets, update detection uses `CORE_VERSION`. Configure asset revalidation or an equivalent versioning mechanism to ensure refreshed pages load the current files.

See [Updates](configuration.md#updates) for update detection settings and behavior.

## Standalone pages

Pixelian includes optional standalone HTML pages that operate independently of the normal module initialization process.

| File            | Purpose                                                                      |
| --------------- | ---------------------------------------------------------------------------- |
| `redirect.html` | Domain forwarding with manual navigation and optional automatic redirection. |
| `error.html`    | Template for server-managed HTTP error responses.                            |

### Domain forwarding

Configure `redirect.html` with the intended destination and site branding. Automatic navigation can be disabled to retain manual forwarding.

The page provides a manual navigation link when JavaScript is unavailable.

Manual navigation follows Pixelian's shared link-target policy. Automatic forwarding replaces the current document.

When deploying standalone pages or configuring server-rendered fallback attribution, omit `target="_blank"` from known same-origin destinations and include `target="_blank"` with `rel="noopener noreferrer"` for external HTTP and HTTPS destinations. This preserves the intended navigation behavior when JavaScript is unavailable.

Serve the configured forwarding page through the intended hostname or forwarding route.

### HTTP error pages

Use `error.html` as a template for server-managed error responses. Replace its error-specific placeholders with the appropriate HTTP error information before deployment.

Configure the web server to serve the prepared page while preserving the intended HTTP response status. The HTML template does not set the HTTP status itself.

Keep standalone error handling separate from the normal Pixelian application routes and module initialization process.

Preserve PHP-generated maintenance responses when configuring server-managed HTTP error pages.