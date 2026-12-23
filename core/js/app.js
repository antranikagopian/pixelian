/**
 * Application startup, configuration validation, and module
 * initialization coordinated with the site loader.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* IMPORTS */

import { CORE_VERSION, CORE_CODE_NAME, CORE_SITE_DATA_SCHEMA } from './core/config.js';
import { registerCore, registerModule, assertRequirements, getLoadedModules } from './core/registry.js';

import { readInlineData, fetchSiteData, loadJSON, urlToInlineId } from './core/data.js';
import { ThemeSelector } from './core/theme.js';
import { TaskbarManager } from './core/taskbar.js';
import { WINDOW_REGISTRY } from './core/window.js';
import { ErrorDialog, showUrlErrorDialog } from './core/error.js';
import { initUpdates } from './core/updates.js';
import { setLinkTarget } from './core/security.js';

import { MODULE_LIST } from './modules/index.js';

/* REGISTRATION */

// Core version registration.
registerCore(CORE_VERSION, CORE_CODE_NAME);

// Module registration before compatibility checks.
for (const mod of MODULE_LIST)
{
    const version = mod.config.VERSION;
    const requires = mod.config.REQUIRES_CORE || undefined;
    registerModule(mod.name, version, requires);
}

// Console version inspector.
window.getLoadedModules = getLoadedModules;

/* STATE */

// Application readiness used by siteInit.
let _appReady = false;

/* HELPERS */

/**
 * Site schema compatibility.
 *
 * Reject missing, invalid, older, and newer schema versions
 * before binding site content or initializing modules.
 *
 * Uses the bootstrap error handler so configuration errors
 * remain visible before module initialization.
 *
 * @param {Object} siteData - Parsed site configuration.
 * @returns {void}
 * @throws {Error} When the schema is incompatible.
 */
function assertSiteDataSchema(siteData)
{
    const hasSchema = Number.isInteger(siteData?.schemaVersion);
    const schema = hasSchema ? siteData.schemaVersion : 0;

    if (hasSchema && schema === CORE_SITE_DATA_SCHEMA) return;

    const container = document.querySelector('#module');

    const message = hasSchema
        ? `data/site.json uses schema ${schema}, but Pixelian `
            + `v${CORE_VERSION} expects ${CORE_SITE_DATA_SCHEMA}. `
            + 'See CHANGELOG.md for migration steps.'
        : 'data/site.json is missing a valid "schemaVersion". '
            + `Expected schema ${CORE_SITE_DATA_SCHEMA}. `
            + 'See CHANGELOG.md for migration steps.';

    if (typeof window.siteShowErrorRaw === 'function')
    {
        window.siteShowErrorRaw(container, 'Config', message);
    }

    throw new Error(
        `Incompatible site data schema ${schema}. `
        + `Expected ${CORE_SITE_DATA_SCHEMA}.`
    );
}

/**
 * Boot version summary.
 *
 * Called once after every module init has settled.
 *
 * Two outputs:
 *   1. console.log with the core name and version, styled with the
 *      Pixelian accent color. Matches the brand color used in the
 *      loader and panel accents.
 *   2. console.table with one row per module. Columns: module name,
 *      module version, required core version, init status (OK / FAIL),
 *      error message (empty on success).
 *
 * Bails before the table when MODULE_LIST is empty (data/modules.json
 * with {"modules": []}). The core line still prints, so the console
 * shows at least one line even on a module-less deployment.
 *
 * @param {PromiseSettledResult[]} results - Aligned with MODULE_LIST.
 */
function printBootSummary(results)
{
    console.log(
        `%c${CORE_CODE_NAME}%c v${CORE_VERSION}`,
        'color:#4cffb0;font-weight:700;',
        'color:inherit;'
    );

    if (MODULE_LIST.length === 0) return;

    console.table(
        MODULE_LIST.map((mod, i) => ({
            module: mod.name,
            version: mod.config.VERSION,
            requires: mod.config.REQUIRES_CORE || '-',
            status: results[i].status === 'fulfilled' ? 'OK' : 'FAIL',
            error: results[i].status === 'rejected'
                ? (results[i].reason?.message || String(results[i].reason))
                : ''
        }))
    );
}

/* INIT */

/**
 * Application startup.
 *
 * Steps in order:
 *   1. Load data/site.json (inline first, then fetch, then hard-coded
 *      fallback so the page always renders).
 *   2. Validate the schema. Outdated files abort boot with a dialog
 *      that names the migration steps.
 *   3. Apply DOM bindings for header, footer, and attribution. Each
 *      binding hides its element when the value is missing or the
 *      toggle key is false.
 *   4. Collapse header .brand and footer .legal wrappers when both
 *      children are hidden (no dangling gap).
 *   5. Initialize all modules in parallel. Missing data files warn;
 *      missing code imports still abort the whole graph.
 *   6. Wait for all inits to settle (never reject).
 *   7. Print the boot summary.
 *   8. If any module failed, show an ErrorDialog. Skipped when the
 *      boot was triggered by ?error=NNN, since the URL error takes
 *      priority.
 *   9. Fire loaderFinished so the site loader can hide.
 *
 * @returns {Promise<PromiseSettledResult[]>} Module init results.
 */
async function initApp()
{
    const siteData = await fetchSiteData();
    window.__SITE_DATA__ = siteData;

    assertSiteDataSchema(siteData);

    // Site data bindings.
    // Elements hide when the corresponding flag is false or the value is empty.
    const siteBindings =
    [
        { selector: 'header h1',          key: 'title',       type: 'text', toggleKey: 'showBrand' },
        { selector: 'header p',           key: 'tagline',     type: 'text', toggleKey: 'showTagline' },
        { selector: '.copyright',         key: 'copyright',   type: 'html' },
        { selector: '.legal-attribution', key: 'attribution', type: 'html', toggleKey: 'showAttribution' }
    ];

    for (const { selector, key, type, toggleKey } of siteBindings)
    {
        const element = document.querySelector(selector);
        if (!element) continue;

        const value = siteData[key];
        const explicitlyHidden = toggleKey ? siteData[toggleKey] === false : false;
        const hasValue = typeof value === 'string'
            ? value.trim() !== ''
            : value !== undefined && value !== null;
        const shouldShow = !explicitlyHidden && hasValue;

        if (!shouldShow)
        {
            element.style.display = 'none';
            continue;
        }

        element.style.display = '';

        if (type === 'html')
        {
            element.innerHTML = value;

            for (const link of element.querySelectorAll('a[href]'))
            {
                setLinkTarget(link);
            }
        }
        else
        {
            element.textContent = value;
        }
    }

    // Brand wrapper visibility.
    const brand = document.querySelector('header .brand');
    if (brand)
    {
        const titleEl = brand.querySelector('h1');
        const taglineEl = brand.querySelector('p');
        const bothHidden =
            titleEl?.style.display === 'none' && taglineEl?.style.display === 'none';
        brand.style.display = bothHidden ? 'none' : '';
    }

    // Legal wrapper visibility.
    const legal = document.querySelector('footer .legal');
    if (legal)
    {
        const copyrightEl = legal.querySelector('.copyright');
        const attributionEl = legal.querySelector('.legal-attribution');
        const bothHidden =
            copyrightEl?.style.display === 'none' && attributionEl?.style.display === 'none';
        const hasPrivacyControl = legal.querySelector('#privacySettings') !== null;
        legal.style.display = bothHidden && !hasPrivacyControl ? 'none' : '';
    }

    /**
     * Module initialization promises. Each entry:
     *   1. Reads required JSON data (inline first, fetch fallback).
     *      Missing files log a warning; they do not throw.
     *   2. Asserts core / module / primitive requirements (these DO throw).
     *   3. Initialises the module.
     *
     * Inline IDs are derived via urlToInlineId():
     *   /data/site.json    -> 'site'
     *   /data/card.json    -> 'card'
     */
    const MODULES = MODULE_LIST.map(mod =>
    {
        const version = mod.config.VERSION;
        const requiresCore = mod.config.REQUIRES_CORE || undefined;
        const requiresPrimitives = mod.config.REQUIRES_PRIMITIVES || [];
        const deps = mod.config.DEPENDENCIES || {};
        const requiredData = mod.config.REQUIRES_DATA || [];

        return (async () =>
        {
            // Missing data does not prevent module initialization.
            const moduleData =
            {
            };
            for (const url of requiredData)
            {
                const inline = readInlineData(urlToInlineId(url));
                if (inline)
                {
                    moduleData[url] = inline;
                    continue;
                }
                const data = await loadJSON(url);
                if (data === null)
                {
                    console.warn(`[module:${mod.name}] missing data file: ${url}`);
                    continue;
                }
                moduleData[url] = data;
            }

            assertRequirements(mod.name, version, requiresCore, deps, requiresPrimitives);
            await mod.init(moduleData, mod.mount);
            return mod.name;
        })();
    });

    const results = await Promise.allSettled(MODULES);

    printBootSummary(results);

    // Preserve the URL-triggered error instead of replacing it.
    const failedResults = results.filter(r => r.status === 'rejected');
    if (failedResults.length > 0 && !window._hasUrlError)
    {
        const failedNames = results
            .map((r, i) =>
                r.status === 'rejected' ? (MODULE_LIST[i]?.name || `module ${i}`) : null)
            .filter(Boolean);
        const errorMessages = failedResults
            .map(r => r.reason?.message || 'Unknown error')
            .join('; ');

        const dialog = new ErrorDialog({
            target: '#module',
            panelId: 'error-dialog-module'
        });
        dialog.show(
            'Error',
            `Failed to load: ${failedNames.join(', ')}. ${errorMessages}`
        );
    }

    if (!failedResults.length && !window._hasUrlError && !window._urlErrorCode && window.location.pathname === '/' && typeof siteData.startupWindow === 'string')
    {
        const startupWindow = WINDOW_REGISTRY.get(siteData.startupWindow);

        if (startupWindow?.isVisible)
        {
            startupWindow.focus();
        }
    }

    _appReady = true;
    window.dispatchEvent(new CustomEvent('loaderFinished'));
    return results;
}

// Taskbar and theme widgets.
const TASKBAR = new TaskbarManager({ target: '.taskbar' });
new ThemeSelector({ target: TASKBAR.widgetSlot, position: 'first' });

/* BOOT */

const INIT_PROMISE = initApp();

/**
 * Privacy settings and update detection after successful startup.
 */
INIT_PROMISE.then(results =>
{
    if (window._hasUrlError || results.some(result => result.status === 'rejected'))
    {
        return;
    }

    document.documentElement.dataset.privacyReady = 'true';
    window.dispatchEvent(new Event('privacyReady'));
    void initUpdates(window.__SITE_DATA__?.updates);
}, () => {});

if (window._urlErrorCode) {}
else if (window._siteLoaderEnabled === false)
{
    document.getElementById('siteLoader')?.classList.add('is-hidden');
}
else
{
    const animPromise = new Promise(resolve =>
        window.addEventListener('loaderAnimationDone', resolve, { once: true })
    );
    Promise.allSettled([INIT_PROMISE, animPromise]).then(() =>
    {
        document.getElementById('siteLoader')?.classList.add('is-hidden');
    });
}

/* URL ERRORS */

/**
 * URL-triggered error dialog. The dialog + URL strip live in
 * core/error.js (showUrlErrorDialog + stripUrlErrorParam). This file
 * only passes the boot-time code and the messages map.
 */
INIT_PROMISE
    .finally(() =>
    {
        if (window._urlErrorCode)
        {
            showUrlErrorDialog(window._urlErrorCode, window._siteErrorMessages);
        }
    })
    .catch((err) =>
    {
        console.error('[app] init failed:', err);
        document.getElementById('siteLoader')?.classList.add('is-hidden');
    });

/* SITE HOOKS */

/**
 * Notify loader completion when application startup has finished.
 */
window.siteInit = function ()
{
    if (_appReady)
    {
        window.dispatchEvent(new CustomEvent('loaderFinished'));
    }
};