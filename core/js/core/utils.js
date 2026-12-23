/**
 * General-purpose helpers for randomization, timing, math,
 * DOM interaction, and clipboard access.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* SEEDED RANDOM */

// Internal LCG state, updated by seededRandom().
let _seed = 42;

/**
 * Advance a linear congruential random seed.
 *
 * @param {number} seed - Current seed.
 * @returns {number} Next seed.
 */
function _nextSeed(seed)
{
    return (seed * 9301 + 49297) % 233280;
}

/**
 * Seeded pseudo-random value.
 *
 * @returns {number} Value in the range [0, 1).
 */
export function seededRandom()
{
    _seed = _nextSeed(_seed);

    return _seed / 233280;
}

/**
 * Internal random seed reset.
 *
 * @param {number} [newSeed=42] - New seed value.
 */
export function resetSeed(newSeed = 42)
{
    _seed = newSeed;
}

/**
 * Independent seeded pseudo-random generator.
 * Does not read or modify the shared random seed.
 *
 * @param {number} [seed=42] - Initial integer seed.
 * @returns {Function} Generator returning values in [0, 1).
 */
export function createSeededRandom(seed = 42)
{
    let state = Number.isSafeInteger(seed)
        ? ((seed % 233280) + 233280) % 233280
        : 42;

    return () =>
    {
        state = _nextSeed(state);

        return state / 233280;
    };
}

/* ASYNC */

/**
 * Timed delay.
 *
 * @param {number} ms - Delay in milliseconds.
 * @returns {Promise<void>}
 */
export function wait(ms)
{
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Debounced invocation. The timeout starts again on each invocation.
 *
 * @param {Function} fn - Function to debounce.
 * @param {number} ms - Delay in milliseconds.
 * @returns {Function} Debounced wrapper with a cancel() method.
 */
export function debounce(fn, ms)
{
    let timer = null;

    const wrapped = (...args) =>
    {
        if (timer) clearTimeout(timer);

        timer = setTimeout(() =>
        {
            timer = null;
            fn(...args);
        }, ms);
    };

    wrapped.cancel = () =>
    {
        if (timer)
        {
            clearTimeout(timer);
            timer = null;
        }
    };

    return wrapped;
}

/**
 * Invocation rate limit.
 * Calls within the interval may schedule a deferred invocation.
 *
 * @param {Function} fn - Function to throttle.
 * @param {number} ms - Interval in milliseconds.
 * @returns {Function} Throttled wrapper.
 */
export function throttle(fn, ms)
{
    let last = 0;
    let timer = null;

    return (...args) =>
    {
        const now = Date.now();
        const remaining = ms - (now - last);

        if (remaining <= 0)
        {
            last = now;
            fn(...args);
        }
        else if (!timer)
        {
            timer = setTimeout(() =>
            {
                timer = null;
                last = Date.now();

                fn(...args);
            }, remaining);
        }
    };
}

/* MATH */

/**
 * Inclusive numeric bounds.
 *
 * @param {number} value - Value to restrict.
 * @param {number} min - Minimum value.
 * @param {number} max - Maximum value.
 * @returns {number} Restricted value.
 */
export function clamp(value, min, max)
{
    return Math.max(min, Math.min(value, max));
}

/**
 * Fisher-Yates shuffle.
 * The original array remains unchanged.
 *
 * @template T
 * @param {T[]} arr - Source array.
 * @returns {T[]} Shuffled array.
 */
export function shuffle(arr)
{
    const copy =
    [
        ...arr
    ];

    for (let i = copy.length - 1; i > 0; i--)
    {
        const j = Math.floor(Math.random() * (i + 1));

        [copy[i], copy[j]] = [copy[j], copy[i]];
    }

    return copy;
}

/* DOM */

/**
 * Reduced-motion preference.
 *
 * @returns {boolean} True when reduced motion is preferred.
 */
export function prefersReducedMotion()
{
    return Boolean(
        window.matchMedia
        && window.matchMedia('(prefers-reduced-motion: reduce)')
            .matches
    );
}

/**
 * Bottom-edge proximity.
 *
 * @param {HTMLElement} el - Scrollable element.
 * @param {number} [threshold=20] - Distance in pixels.
 * @returns {boolean} True when within the specified threshold.
 */
export function isAtBottom(el, threshold = 20)
{
    if (!el) return false;

    return (el.scrollHeight - el.scrollTop - el.clientHeight)
        < threshold;
}

/**
 * Resolve a vertical scroll destination for a descendant.
 * A fully visible target needs no movement. For a target taller
 * than the viewport, its leading edge determines visibility.
 *
 * @param {HTMLElement} container - Vertical scroll container.
 * @param {HTMLElement|null} target - Target in its scroll flow.
 * @returns {number|null} Scroll position or null if unavailable.
 */
export function getScrollTargetPosition(container, target)
{
    if (!container?.isConnected || !container.clientHeight) return null;
    if (!target?.isConnected || !container.contains(target)) return null;
    if (!target.getClientRects().length) return null;

    const maximum = Math.max(0, container.scrollHeight - container.clientHeight);
    const current = clamp(container.scrollTop, 0, maximum);
    const viewportTop = container.getBoundingClientRect().top + container.clientTop;
    const viewportBottom = viewportTop + container.clientHeight;
    const rect = target.getBoundingClientRect();

    if (rect.height <= 0) return null;

    const leadingVisible = rect.top >= viewportTop - 1 && rect.top < viewportBottom;
    const trailingVisible = rect.bottom <= viewportBottom + 1;

    if (leadingVisible && (trailingVisible || rect.height > container.clientHeight))
    {
        return current;
    }

    return clamp(current + rect.top - viewportTop, 0, maximum);
}

/* CLIPBOARD */

/**
 * Clipboard copy and legacy fallback.
 *
 * @param {string} text - Text to copy.
 * @returns {Promise<boolean>} True when copying succeeds.
 */
export async function copyToClipboard(text)
{
    if (navigator.clipboard && window.isSecureContext)
    {
        try
        {
            await navigator.clipboard.writeText(text);

            return true;
        }
        catch {}
    }

    try
    {
        const ta = document.createElement('textarea');

        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        ta.style.top = '0';

        document.body.appendChild(ta);
        ta.select();

        const ok = document.execCommand('copy');

        document.body.removeChild(ta);

        return ok;
    }
    catch
    {
        return false;
    }
}