/**
 * Shared pixel patterns, layouts, canvases, and raster animations.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* IMPORTS */

import { wait, prefersReducedMotion } from './utils.js';

/* CONSTANTS */

const DEFAULT_RASTER =
{
    placeholder: '#',
    showPlaceholder: true,
    delay: 100
};

/* PATTERNS */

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

/* RASTER API */

/**
 * Build a raster grid and identify target cells.
 *
 * Truthy pattern entries identify cells that can be filled.
 * Placeholders appear only in target cells when enabled.
 *
 * @param {HTMLElement} container - Grid container.
 * @param {Object} [opts]
 * @param {number[]} [opts.pattern] - Flat pixel pattern.
 * @param {number} [opts.cols] - Explicit column count.
 * @param {string} [opts.placeholder='#'] - Placeholder text.
 * @param {boolean} [opts.showPlaceholder=true] - Show placeholders.
 * @param {string} [opts.cellClassName] - Additional cell classes.
 * @returns {{cells: HTMLElement[], filled: HTMLElement[]}}
 */
export function buildGrid(container, opts = {})
{
    const cfg =
    {
        ...DEFAULT_RASTER,
        ...opts
    };

    const pattern = Array.isArray(cfg.pattern) ? cfg.pattern : [];
    const layout = pattern.length === 0 && Number.isInteger(cfg.cols) && cfg.cols > 0
        ? { cols: cfg.cols, rows: 1 }
        : computePixelLayout(pattern, cfg.cols);

    container.innerHTML = '';
    container.style.gridTemplateColumns = `repeat(${layout.cols}, 1em)`;
    container.style.gridTemplateRows = `repeat(${layout.rows}, 1em)`;

    const cells = [];
    const filled = [];
    const frag = document.createDocumentFragment();

    for (let i = 0; i < pattern.length; i++)
    {
        const cell = document.createElement('div');
        cell.className = 'core-pixel-cell';

        if (cfg.cellClassName)
        {
            cell.className += ` ${cfg.cellClassName}`;
        }

        if (pattern[i])
        {
            if (cfg.showPlaceholder !== false)
            {
                cell.textContent = cfg.placeholder;
            }

            filled.push(cell);
        }

        frag.appendChild(cell);
        cells.push(cell);
    }

    container.appendChild(frag);

    return { cells, filled };
}

/**
 * Fill pixels sequentially with progress and skip support.
 *
 * Disabled animation and reduced motion fill all cells immediately.
 *
 * @param {HTMLElement[]} pixels - Target cells.
 * @param {Object} [opts]
 * @param {boolean} [opts.animate=true] - Enable animation.
 * @param {number} [opts.delay=100] - Delay in milliseconds.
 * @param {Function} [opts.onProgress] - Progress callback.
 * @param {Function} [opts.shouldSkip] - Skip callback.
 * @returns {Promise<{elapsed: number, skipped?: boolean}>}
 */
export function rasterizePixels(pixels, opts = {})
{
    const delay = opts.delay ?? DEFAULT_RASTER.delay;
    const onProgress = opts.onProgress;
    const shouldSkip = opts.shouldSkip;

    if (opts.animate === false || prefersReducedMotion())
    {
        for (const pixel of pixels) pixel.classList.add('is-filled');
        if (onProgress) onProgress(1);
        return Promise.resolve({ elapsed: 0, skipped: true });
    }

    return new Promise(resolve =>
    {
        let i = 0;

        (function step()
        {
            if (shouldSkip && shouldSkip())
            {
                while (i < pixels.length)
                {
                    pixels[i].classList.add('is-filled');
                    i++;
                }

                if (onProgress) onProgress(1);
                return resolve({ elapsed: 0, skipped: true });
            }

            if (i >= pixels.length)
            {
                return resolve({ elapsed: (pixels.length * delay) / 1000 });
            }

            pixels[i].classList.add('is-filled');
            i++;

            if (onProgress) onProgress(i / pixels.length);
            setTimeout(step, delay);
        })();
    });
}

/**
 * Clear pixels in reverse order with progress and skip support.
 *
 * Disabled animation and reduced motion clear all cells immediately.
 *
 * @param {HTMLElement[]} pixels - Target cells.
 * @param {Object} [opts]
 * @param {boolean} [opts.animate=true] - Enable animation.
 * @param {number} [opts.delay=100] - Delay in milliseconds.
 * @param {Function} [opts.onProgress] - Progress callback.
 * @param {Function} [opts.shouldSkip] - Skip callback.
 * @returns {Promise<{elapsed: number, skipped?: boolean}>}
 */
export async function derasterizePixels(pixels, opts = {})
{
    const delay = opts.delay ?? DEFAULT_RASTER.delay;
    const onProgress = opts.onProgress;
    const shouldSkip = opts.shouldSkip;

    if (opts.animate === false || prefersReducedMotion())
    {
        for (const pixel of pixels) pixel.classList.remove('is-filled');
        if (onProgress) onProgress(1);
        return { elapsed: 0, skipped: true };
    }

    const total = pixels.length;

    for (let i = total - 1; i >= 0; i--)
    {
        if (shouldSkip && shouldSkip())
        {
            for (; i >= 0; i--) pixels[i].classList.remove('is-filled');

            if (onProgress) onProgress(1);
            return { elapsed: 0, skipped: true };
        }

        pixels[i].classList.remove('is-filled');

        if (onProgress) onProgress((total - i) / total);
        await wait(delay);
    }

    return { elapsed: (total * delay) / 1000 };
}

/**
 * Clear the grid and fill the target cells in order.
 *
 * @param {HTMLElement[]} cells - All cells to clear.
 * @param {HTMLElement[]} pixels - Cells in reveal order.
 * @param {Object} [opts] - Raster animation options.
 * @returns {Promise<{elapsed: number, skipped?: boolean}>}
 */
export async function playRasterize(cells, pixels, opts = {})
{
    for (const cell of cells) cell.classList.remove('is-filled');

    return rasterizePixels(pixels, opts);
}

/**
 * Clear the target cells in reverse order.
 *
 * @param {HTMLElement[]} pixels - Cells in pattern order.
 * @param {Object} [opts] - Raster animation options.
 * @returns {Promise<{elapsed: number, skipped?: boolean}>}
 */
export async function playDerasterize(pixels, opts = {})
{
    return derasterizePixels(pixels, opts);
}