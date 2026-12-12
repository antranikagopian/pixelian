/**
 * Shared pixel pattern resolution and layout calculations.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/**
 * Flat pixel pattern dimensions.
 *
 * A positive integer column override takes precedence.
 * Otherwise, follow the heuristic mirrored in index.php:
 *   1. Perfect square up to 16 columns: square layout.
 *   2. Multiples of seven above seven cells: seven columns.
 *   3. Up to seven cells: one row.
 *   4. Other patterns: seven columns with a partial final row.
 *
 * @param {number[]} pattern - Flat array of 0 and 1 values.
 * @param {number} [overrideCols] - Explicit column count.
 * @returns {{cols: number, rows: number}} Pattern dimensions.
 */
export function computePixelLayout(pattern, overrideCols)
{
    const len = Array.isArray(pattern) ? pattern.length : 0;

    if (len === 0) return { cols: 0, rows: 1 };

    if (Number.isInteger(overrideCols) && overrideCols > 0)
    {
        return {
            cols: overrideCols,
            rows: Math.max(1, Math.ceil(len / overrideCols))
        };
    }

    const sqrt = Math.round(Math.sqrt(len));

    if (sqrt * sqrt === len && sqrt <= 16)
    {
        return { cols: sqrt, rows: sqrt };
    }

    if (len > 7 && len % 7 === 0)
    {
        return { cols: 7, rows: len / 7 };
    }

    if (len <= 7) return { cols: len, rows: 1 };

    return { cols: 7, rows: Math.ceil(len / 7) };
}

/**
 * Default site pattern and column override.
 *
 * Reads pixelPatterns.default from window.__SITE_DATA__,
 * followed by the legacy pixelPattern fallback. Returns the
 * supplied fallback when no non-empty pattern is available.
 *
 * @param {number[]} [fallback=[1,1,1,1,1,1,1]] - Default pattern.
 * @returns {{pattern: number[], cols?: number}} Resolved pattern.
 */
export function resolveSitePixelPattern(fallback = [1,1,1,1,1,1,1])
{
    const siteData = window.__SITE_DATA__;
    const defaultEntry = siteData?.pixelPatterns?.default;

    if (defaultEntry)
    {
        const pattern = Array.isArray(defaultEntry)
            ? defaultEntry
            : defaultEntry.pattern;

        const cols = !Array.isArray(defaultEntry)
            && Number.isInteger(defaultEntry.cols)
            ? defaultEntry.cols
            : undefined;

        if (Array.isArray(pattern) && pattern.length > 0)
        {
            return { pattern, cols };
        }
    }

    const legacy = siteData?.pixelPattern;

    if (Array.isArray(legacy) && legacy.length > 0)
    {
        const cols = Number.isInteger(siteData?.pixelCols)
            ? siteData.pixelCols
            : undefined;

        return { pattern: legacy, cols };
    }

    return { pattern: fallback };
}

/**
 * Named decorative pixel canvas.
 * Use the default pattern when the name is unavailable.
 *
 * @param {string} [name='default'] - Site pixel pattern name.
 * @returns {HTMLElement|null} New canvas, or null if unavailable.
 */
export function createPixelCanvas(name = 'default')
{
    const template = document.getElementById(`core-pixels-template-${name}`)
        ?? document.getElementById('core-pixels-template-default');

    return template?.content?.firstElementChild?.cloneNode(true) ?? null;
}