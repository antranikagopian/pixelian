/**
 * Stylesheet loading and site loader synchronization helpers.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* SITE LOADER */

/**
 * Site loader fade and timeout.
 *
 * Resolves immediately when the loader is absent or already
 * hidden. The timeout prevents broken transitions from blocking
 * the caller indefinitely.
 *
 * @param {number} [safetyMs=3000] - Timeout in milliseconds.
 * @returns {Promise<void>}
 */
export function waitForLoaderHidden(safetyMs = 3000)
{
    return new Promise(resolve =>
    {
        const loader = document.getElementById('siteLoader');

        if (!loader) return resolve();

        if (loader.classList.contains('hidden') && getComputedStyle(loader).opacity === '0')
        {
            return resolve();
        }

        const onEnd = (e) =>
        {
            if (e.target !== loader || e.propertyName !== 'opacity') return;

            loader.removeEventListener('transitionend', onEnd);
            resolve();
        };

        loader.addEventListener('transitionend', onEnd);

        setTimeout(resolve, safetyMs);
    });
}

/**
 * Site loader fade completion.
 *
 * Resolves immediately when the loader is absent or transparent.
 * Unlike waitForLoaderHidden(), this has no safety timeout.
 *
 * Use when visible content or animations must not begin
 * behind the site loader.
 *
 * @returns {Promise<void>}
 */
export function waitForLoaderGone()
{
    return new Promise(resolve =>
    {
        const loader = document.getElementById('siteLoader');

        if (!loader) return resolve();
        if (getComputedStyle(loader).opacity === '0') return resolve();

        const onEnd = (e) =>
        {
            if (e.target !== loader || e.propertyName !== 'opacity') return;

            loader.removeEventListener('transitionend', onEnd);
            resolve();
        };

        loader.addEventListener('transitionend', onEnd);
    });
}

/* STYLESHEETS */

/**
 * Stylesheet loading and deduplication.
 *
 * Existing links resolve immediately without waiting for their
 * load state. Newly inserted links resolve on successful load.
 *
 * @param {string} href - Stylesheet URL.
 * @returns {Promise<void>}
 * @throws {Error} If the stylesheet fails to load.
 */
export function loadCSS(href)
{
    if (document.querySelector(`link[rel="stylesheet"][href="${href}"]`))
    {
        return Promise.resolve();
    }

    return new Promise((resolve, reject) =>
    {
        const link = document.createElement('link');

        link.rel = 'stylesheet';
        link.href = href;
        link.onload = () => resolve();
        link.onerror = () => reject(new Error(`Failed to load CSS: ${href}`));

        document.head.appendChild(link);
    });
}