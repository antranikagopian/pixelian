/**
 * Independent timed item rotation and navigation.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* IMPORTS */

import { TimerScope } from './timers.js';
import { shuffle } from './utils.js';

/* PUBLIC API */

export class TextRotator
{
    /**
     * Create a rotator without starting automatic playback.
     *
     * @param {Array} items - Items in display order.
     * @param {Object} [options] - Rotation options.
     * @param {number} [options.intervalMs=15000] - Item duration.
     * @param {boolean} [options.shuffle=false] - Shuffle once.
     * @param {Function} [options.onChange] - Item change callback.
     * @throws {RangeError} For an invalid interval.
     */
    constructor(items, { intervalMs = 15000, shuffle: shuffled = false, onChange = null } = {})
    {
        if (!Number.isInteger(intervalMs) || intervalMs < 1000 || intervalMs > 2147483647)
        {
            throw new RangeError('Invalid rotation interval.');
        }

        const values = Array.isArray(items) ? [...items] : [];

        this._items = shuffled ? shuffle(values) : values;
        this._intervalMs = intervalMs;
        this._onChange = typeof onChange === 'function' ? onChange : null;
        this._index = 0;
        this._playing = false;
        this._suspended = false;
        this._destroyed = false;
        this._timers = new TimerScope();
    }

    /**
     * Return the current item.
     *
     * @returns {*} Current item or null.
     */
    get current()
    {
        return this._items[this._index] ?? null;
    }

    /**
     * Return the current position.
     *
     * @returns {number} Zero-based index.
     */
    get index()
    {
        return this._index;
    }

    /**
     * Return the collection size.
     *
     * @returns {number} Number of items.
     */
    get length()
    {
        return this._items.length;
    }

    /**
     * Return the requested playback state.
     *
     * @returns {boolean} Whether playback is requested.
     */
    get playing()
    {
        return this._playing;
    }

    /**
     * Start or resume automatic rotation.
     */
    start()
    {
        if (this._destroyed || this.length < 2 || this._playing) return;

        this._playing = true;
        this._schedule();
    }

    /**
     * Pause automatic rotation without changing the item.
     */
    pause()
    {
        this._playing = false;
        this._timers.cancel('rotation');
    }

    /**
     * Suspend timers while preserving the requested playback state.
     *
     * @param {boolean} suspended - Temporary suspension state.
     */
    setSuspended(suspended)
    {
        if (this._destroyed || this._suspended === Boolean(suspended)) return;

        this._suspended = Boolean(suspended);
        this._schedule();
    }

    /**
     * Advance one item, wrapping at the end.
     */
    next()
    {
        this._move(1, 'manual');
    }

    /**
     * Return one item, wrapping at the beginning.
     */
    previous()
    {
        this._move(-1, 'manual');
    }

    /**
     * Select an existing item without changing playback state.
     *
     * @param {*} item - Item to select.
     * @returns {boolean} Whether the item is available.
     */
    select(item)
    {
        if (this._destroyed) return false;

        const index = this._items.indexOf(item);

        if (index === -1) return false;

        if (index !== this._index)
        {
            this._index = index;
            this._schedule();
            this._onChange?.(this.current, this.index, 'manual');
        }

        return true;
    }

    /**
     * Release timers and prevent subsequent navigation.
     */
    destroy()
    {
        this._destroyed = true;
        this._playing = false;
        this._onChange = null;
        this._timers.destroy();
    }

    /**
     * Schedule one complete interval when playback is possible.
     */
    _schedule()
    {
        this._timers.cancel('rotation');

        if (this._destroyed || !this._playing || this._suspended || this.length < 2) return;

        this._timers.timeout('rotation', () => this._move(1, 'automatic'), this._intervalMs);
    }

    /**
     * Move to an item and notify the consumer.
     *
     * @param {number} step - Relative position change.
     * @param {string} reason - Manual or automatic navigation.
     */
    _move(step, reason)
    {
        if (this._destroyed || this.length < 2) return;

        this._index = (this._index + step + this.length) % this.length;
        this._schedule();
        this._onChange?.(this.current, this.index, reason);
    }
}