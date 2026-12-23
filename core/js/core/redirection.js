/**
 * Scheduled navigation and refresh with cancellation,
 * destination validation, and reload-loop prevention.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* IMPORTS */

import { isSafeUrl } from './security.js';

/* CONSTANTS */

const DEFAULT_DELAY_MS = 10000;
const MIN_DELAY_MS = 1000;
const MAX_DELAY_MS = 86400000;

/* PUBLIC API */

/**
 * Delayed HTTP or HTTPS navigation.
 *
 * Relative URLs resolve against the document base URL. Matching
 * document URLs trigger a refresh, ignoring fragments.
 *
 * A non-empty refreshKey limits automatic refresh to once per
 * document and key within the current browser tab. Guarded
 * refresh is skipped when session storage is unavailable.
 *
 * @param {string} url - Destination URL.
 * @param {Object} [options]
 * @param {number} [options.delayMs=10000] - Delay in milliseconds.
 *   Invalid values outside 1000 to 86400000 use the default.
 * @param {boolean} [options.replace=true] - Replace history entry.
 * @param {string|null} [options.refreshKey=null] - Refresh identity.
 * @param {(seconds: number) => void} [options.onTick] - Receives
 *   remaining seconds immediately and whenever the value changes.
 * @param {() => boolean} [options.beforeNavigate] - Final check.
 *   Returning false prevents navigation.
 * @param {(reason: string) => void} [options.onBlocked] - Receives
 *   the reason when scheduled navigation cannot proceed.
 * @returns {{url: string, refresh: boolean, cancel: Function}|null}
 *   Navigation handle, or null if scheduling is not possible.
 * @throws {Error} If the initial countdown callback throws.
 */
export function scheduleRedirect(url, { delayMs = DEFAULT_DELAY_MS, replace = true, refreshKey = null, onTick, beforeNavigate, onBlocked } = {})
{
    if (typeof url !== 'string' || !url.trim()) return null;

    let destination;

    try
    {
        destination = new URL(url, document.baseURI);
    }
    catch
    {
        return null;
    }

    if (!isSafeUrl(destination.href)) return null;

    // Document identity without the fragment.
    const current = new URL(window.location.href);
    const target = new URL(destination.href);

    current.hash = '';
    target.hash = '';

    const refresh = target.href === current.href;

    const delay = Number.isSafeInteger(delayMs)
        && delayMs >= MIN_DELAY_MS
        && delayMs <= MAX_DELAY_MS
        ? delayMs
        : DEFAULT_DELAY_MS;

    // Guard automatic refreshes by document URL and refresh key.
    const storageKey = refresh
        && typeof refreshKey === 'string'
        && refreshKey.trim()
        ? `redirection:refresh:${JSON.stringify([
            current.href,
            refreshKey
        ])}`
        : null;

    if (storageKey)
    {
        try
        {
            if (sessionStorage.getItem(storageKey) !== null)
            {
                return null;
            }
        }
        catch
        {
            return null;
        }
    }

    const deadline = performance.now() + delay;

    let active = true;
    let timer = null;
    let previousSeconds = null;

    const cancel = () =>
    {
        if (!active) return;

        active = false;

        if (timer !== null)
        {
            clearTimeout(timer);
            timer = null;
        }

        window.removeEventListener('pagehide', cancel);
    };

    const navigate = () =>
    {
        if (!active) return;

        cancel();

        if (beforeNavigate?.() === false) return;

        const location = new URL(window.location.href);
        location.hash = '';

        if (location.href !== current.href)
        {
            onBlocked?.('location-changed');
            return;
        }

        if (storageKey)
        {
            let blocked;

            try
            {
                if (sessionStorage.getItem(storageKey) !== null)
                {
                    blocked = 'already-refreshed';
                }
                else
                {
                    sessionStorage.setItem(storageKey, '1');
                }
            }
            catch
            {
                blocked = 'storage';
            }

            if (blocked)
            {
                onBlocked?.(blocked);
                return;
            }
        }

        try
        {
            if (refresh)
            {
                window.location.reload();
            }
            else if (replace)
            {
                window.location.replace(destination.href);
            }
            else
            {
                window.location.assign(destination.href);
            }
        }
        catch
        {
            onBlocked?.('navigation');
        }
    };

    const tick = () =>
    {
        if (!active) return;

        const remaining = deadline - performance.now();

        if (remaining <= 0)
        {
            navigate();
            return;
        }

        const seconds = Math.ceil(remaining / 1000);

        if (seconds !== previousSeconds)
        {
            previousSeconds = seconds;

            try
            {
                onTick?.(seconds);
            }
            catch (err)
            {
                cancel();
                throw err;
            }
        }

        if (!active) return;

        /* Countdown second boundary */
        const nextTick = remaining - (seconds - 1) * 1000;

        timer = setTimeout(tick, Math.max(1, nextTick));
    };

    // Navigation after page cache restoration.
    window.addEventListener('pagehide', cancel);

    tick();

    return {
        url: destination.href,
        refresh,
        cancel
    };
}