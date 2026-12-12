/**
 * Browser storage helpers with validation and rate limiting.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* APPEARANCE */

/**
 * Installation-scoped storage key.
 * 
 * @param {string} name - Key within the installation.
 * @returns {string} Installation-specific storage key.
 * @throws {Error} If the page has no storage prefix.
 */
export function siteStorageKey(name)
{
    const prefix = document.documentElement.dataset.storagePrefix;

    if (!prefix)
    {
        throw new Error('Missing site storage prefix.');
    }

    return `${prefix}${name}`;
}

/**
 * Saved appearance choice.
 * 
 * @param {boolean|null} [defaultValue=null] - Missing-key default.
 * @returns {boolean|null} The choice, default, or null on failure.
 */
export function readAppearanceChoice(defaultValue = null)
{
    try
    {
        const value = localStorage.getItem(siteStorageKey('appearance'));

        if (value === null) return defaultValue;
        if (value === '1') return true;
        if (value === '0') return false;
    }
    catch {}

    return null;
}

/**
 * Appearance persistence eligibility.
 * 
 * @returns {boolean} Whether appearance saving is enabled.
 */
export function canSaveAppearance()
{
    return readAppearanceChoice() === true;
}

/**
 * Appearance choice and opt-out cleanup. Opting out clears saved appearance for this site.
 * 
 * @param {boolean} enabled - Whether to remember appearance.
 * @returns {boolean} Whether the update completed.
 */
export function setAppearanceSaving(enabled)
{
    try
    {
        const key = siteStorageKey('appearance');

        if (enabled)
        {
            localStorage.setItem(key, '1');
            return true;
        }

        // Opt-out persistence before cleanup.
        localStorage.setItem(key, '0');
        localStorage.removeItem(siteStorageKey('siteTheme'));
        localStorage.removeItem(siteStorageKey('panelTheme'));

        const panelPrefix = siteStorageKey('panel:');

        for (let i = localStorage.length - 1; i >= 0; i--)
        {
            const name = localStorage.key(i);

            if (name?.startsWith(panelPrefix) && name.endsWith(':state'))
            {
                localStorage.removeItem(name);
            }
        }

        return true;
    }
    catch
    {
        return false;
    }
}

/* JSON */

/**
 * Stored JSON value. Returns null when
 * the key is absent, storage is unavailable, the value is corrupt,
 * or the optional validator returns false.
 *
 * @param {string} key - Storage key.
 * @param {Object} [options]
 * @param {(value: *) => boolean} [options.validate] - Called with the
 *   parsed value. Falsy return treats the value as absent.
 * @returns {*} Parsed value, or null.
 */
export function readJSON(key, { validate } = {})
{
    let raw;
    try
    {
        raw = localStorage.getItem(key);
    }
    catch
    {
        return null;
    }
    if (!raw) return null;

    let value;
    try
    {
        value = JSON.parse(raw);
    }
    catch (err)
    {
        console.warn(`[storage] corrupt JSON at "${key}":`, err.message);
        return null;
    }
    if (validate && !validate(value)) return null;
    return value;
}

/**
 * JSON storage and failure behavior. Returns false on quota
 * exhaustion or when storage is unavailable.
 *
 * @param {string} key
 * @param {*} value
 * @returns {boolean} True when the value was stored.
 */
export function writeJSON(key, value)
{
    try
    {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    }
    catch
    {
        return false;
    }
}

/**
 * Storage key removal. No-op when storage is unavailable.
 * 
 * @param {string} key
 */
export function removeKey(key)
{
    try
    {
        localStorage.removeItem(key);
    }
    catch {}
}

/* NUMBERS */

/**
 * Stored numeric value. Returns null when the key is
 * absent, storage is unavailable, or the value does not parse.
 * 
 * @param {string} key
 * @returns {number|null}
 */
export function readNumber(key)
{
    try
    {
        const raw = localStorage.getItem(key);
        if (raw === null || raw.trim() === '') return null;

        const value = Number(raw);
        return Number.isFinite(value) ? value : null;
    }
    catch
    {
        return null;
    }
}

/**
 * Numeric storage. Returns false on failure.
 * 
 * @param {string} key
 * @param {number} value
 * @returns {boolean}
 */
export function writeNumber(key, value)
{
    try
    {
        localStorage.setItem(key, String(value));
        return true;
    }
    catch
    {
        return false;
    }
}

/* RATE LIMIT */

/**
 * Persistent rate limiter. The limiter tracks the timestamp of the 
 * last successful acquisition and rejects new acquisitions inside the window.
 *
 * Acquire is synchronous and writes the timestamp before returning,
 * so two tabs on the same tick cannot both pass. localStorage has no
 * cross-tab transaction, so there is still a sub-millisecond race
 * window; acceptable for API polling.
 *
 * @param {string} key - Storage key for the timestamp.
 * @param {number} intervalMs - Minimum ms between acquisitions.
 * @returns {{tryAcquire: (force?: boolean) => boolean, reset: () => void}}
 */
export function createRateLimiter(key, intervalMs)
{
    return {
        /**
         * @param {boolean} [force=false] - Bypass the interval.
         * @returns {boolean} True when the caller may proceed.
         */
        tryAcquire(force = false)
        {
            const now = Date.now();
            const last = readNumber(key) || 0;
            if (!force && now - last < intervalMs) return false;
            writeNumber(key, now);
            return true;
        },
        reset()
        {
            removeKey(key);
        }
    };
}