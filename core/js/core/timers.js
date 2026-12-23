/**
 * Named timers and animation frames with scoped lifecycle cleanup.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

const MAX_DELAY = 2147483647;

export class TimerScope
{
    /**
     * Create an independent timer scope.
     */
    constructor()
    {
        this._timers = new Map();
        this._destroyed = false;
    }

    /**
     * Schedule or replace a named timeout.
     *
     * @param {string} name - Timer name.
     * @param {Function} callback - Timeout callback.
     * @param {number} ms - Delay in milliseconds.
     * @returns {boolean} Whether the timer was scheduled.
     */
    timeout(name, callback, ms)
    {
        return this._schedule(name, callback, 'timeout', ms);
    }

    /**
     * Schedule or replace a named interval.
     *
     * @param {string} name - Timer name.
     * @param {Function} callback - Interval callback.
     * @param {number} ms - Interval in milliseconds.
     * @returns {boolean} Whether the timer was scheduled.
     */
    interval(name, callback, ms)
    {
        return this._schedule(name, callback, 'interval', ms);
    }

    /**
     * Schedule or replace a named animation frame.
     *
     * @param {string} name - Timer name.
     * @param {Function} callback - Frame callback with timestamp.
     * @returns {boolean} Whether the frame was scheduled.
     */
    frame(name, callback)
    {
        return this._schedule(name, callback, 'frame', null);
    }

    /**
     * Check whether a named timer is pending or active.
     *
     * @param {string} name - Timer name.
     * @returns {boolean}
     */
    has(name)
    {
        return this._timers.has(name);
    }

    /**
     * Cancel a named timer or frame.
     *
     * @param {string} name - Timer name.
     * @returns {boolean} Whether a timer was cancelled.
     */
    cancel(name)
    {
        const timer = this._timers.get(name);
        if (!timer) return false;

        this._timers.delete(name);

        if (timer.type === 'frame') cancelAnimationFrame(timer.id);
        else if (timer.type === 'interval') clearInterval(timer.id);
        else clearTimeout(timer.id);

        return true;
    }

    /**
     * Cancel all timers without destroying the scope.
     */
    clear()
    {
        for (const name of this._timers.keys())
        {
            this.cancel(name);
        }
    }

    /**
     * Cancel all timers and prevent further scheduling.
     */
    destroy()
    {
        this._destroyed = true;
        this.clear();
    }

    /**
     * Inspect active timers without exposing native handles.
     *
     * @returns {Object[]} Timer names, types, and delays.
     */
    inspect()
    {
        return Array.from(this._timers, ([name, timer]) =>
        {
            return { name, type: timer.type, delayMs: timer.delayMs };
        });
    }

    /**
     * Register a timer and guard against obsolete callbacks.
     *
     * @param {string} name - Timer name.
     * @param {Function} callback - Scheduled callback.
     * @param {string} type - Timer type.
     * @param {number|null} delayMs - Delay or null for a frame.
     * @returns {boolean} Whether the timer was scheduled.
     * @throws {TypeError} For an invalid name or callback.
     * @throws {RangeError} For an invalid delay.
     */
    _schedule(name, callback, type, delayMs)
    {
        if (this._destroyed) return false;

        if (typeof name !== 'string' || !name.trim() || typeof callback !== 'function')
        {
            throw new TypeError('Invalid timer name or callback.');
        }

        if (type !== 'frame' && (!Number.isFinite(delayMs) || delayMs < 0 || delayMs > MAX_DELAY))
        {
            throw new RangeError('Invalid timer delay.');
        }

        this.cancel(name);

        const timer = { type, delayMs, id: null };

        const run = (...args) =>
        {
            if (this._timers.get(name) !== timer) return;

            if (type !== 'interval') this._timers.delete(name);

            callback(...args);
        };

        if (type === 'frame') timer.id = requestAnimationFrame(run);
        else if (type === 'interval') timer.id = setInterval(run, delayMs);
        else timer.id = setTimeout(run, delayMs);

        this._timers.set(name, timer);

        return true;
    }
}