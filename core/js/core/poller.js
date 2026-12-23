/**
 * Status polling with rate limiting, validation, and caching.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* IMPORTS */

import { fetchExternalJSON } from './api.js';
import { readJSON, writeJSON, readNumber, writeNumber } from './storage.js';

/* PUBLIC API */

/**
 * @param {Object} config
 * @param {string|null} config.url
 * @param {number} [config.intervalMs=300000]
 * @param {number} [config.timeoutMs=15000]
 * @param {number} [config.retryOnFailureMs=30000]
 * @param {string} config.cacheKey
 * @param {string} config.limiterKey
 * @param {(data: *) => *} config.validate
 * @param {(url: string, opts: Object) => Promise<*>} [config.fetcher]
 * @returns {{fetch: (force?: boolean) => Promise<{data: *, source: 'live'|'cache', cachedAt: number}|null>}}
 */
export function createStatusPoller({ url, intervalMs = 300000, timeoutMs = 15000, retryOnFailureMs = 30000, cacheKey, limiterKey, validate, fetcher = fetchExternalJSON })
{
    let nextRequestId = 0;
    let latestSuccessId = 0;
    let latestSuccess = null;
    /**
     * Read the validated cached status.
     *
     * @returns {Object|null} Cached status or null.
     */
    function readCache()
    {
        const envelope = readJSON(cacheKey, {
            validate: (v) => v && v.data != null && typeof v.cachedAt === 'number' && validate(v.data)
        });
        if (!envelope) return null;
        return { data: envelope.data, source: 'cache', cachedAt: envelope.cachedAt };
    }

    return {
        /**
         * Fetch validated status or return the cached fallback.
         *
         * @param {boolean} [force=false] - Bypass the interval.
         * @returns {Promise<Object|null>} Status result or null.
         */
        async fetch(force = false)
        {
            if (!url) return null;

            const now = Date.now();
            const lastFetch = readNumber(limiterKey) || 0;
            if (!force && now - lastFetch < intervalMs) return readCache();

            const requestId = ++nextRequestId;
            writeNumber(limiterKey, now);

            let raw;
            try
            {
                raw = await fetcher(url, { timeout: timeoutMs });
            }
            catch (err)
            {
                const reason = err?.status === 408 ? 'request timed out' : 'request failed';
                const message = typeof err === 'string'
                    ? err
                    : err?.message ?? 'No error message';
                console.warn(`[poller] fetch failed for ${url} (${reason}): ${message}`);
                try
                {
                    const urlObj = new URL(url);
                    if (urlObj.origin !== window.location.origin)
                    {
                        console.warn(
                            `[poller] ${urlObj.origin} is a different origin. ` +
                            `The server must send Access-Control-Allow-Origin ` +
                            `in its response. If the endpoint returns valid ` +
                            `JSON when opened directly, CORS is the likely cause.`
                        );
                    }
                }
                catch {}
                if (requestId === nextRequestId)
                {
                    writeNumber(limiterKey, now - intervalMs + retryOnFailureMs);
                }

                return readCache();
            }

            const validated = validate(raw);
            if (!validated)
            {
                console.warn(`[poller] invalid payload from ${url}`);
                return readCache();
            }
            if (requestId < latestSuccessId)
            {
                return { ...latestSuccess };
            }
            const envelope =
            {
                data: validated,
                cachedAt: Date.now()
            };
            writeJSON(cacheKey, envelope);

            latestSuccessId = requestId;
            latestSuccess = {
                data: envelope.data,
                source: 'live',
                cachedAt: envelope.cachedAt
            };

            return { ...latestSuccess };
        }
    };
}