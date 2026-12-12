/**
 * Shared event bus with synchronous listener notifications.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* EVENTS */

/**
 * Pub/sub bus. Instantiate one per application; the singleton at the
 * bottom of this file is the shared instance every consumer uses.
 */
class Events
{
    constructor()
    {
        this._listeners = new Map();
    }

    /* PUBLIC API */

    /**
     * Event subscription.
     * 
     * @param {string} event - Event name.
     * @param {Function} fn - Listener function called with the payload.
     * @returns {Function} Unsubscribe function. Call it to remove the listener.
     */
    on(event, fn)
    {
        if (!this._listeners.has(event))
        {
            this._listeners.set(event, new Set());
        }
        this._listeners.get(event).add(fn);
        return () => this.off(event, fn);
    }

    /**
     * Listener removal. Safe to call if the event name or function is 
     * not registered - it is a no-op.
     * 
     * @param {string} event - Event name.
     * @param {Function} fn - Listener function to remove.
     */
    off(event, fn)
    {
        const set = this._listeners.get(event);
        if (set) set.delete(fn);
    }

    /**
     * Synchronous event delivery. Listeners are invoked synchronously in 
     * registration order. A listener that throws does not block the rest - 
     * the error is logged and iteration continues.
     * 
     * @param {string} event - Event name.
     * @param {*} [payload] - Payload passed to each listener.
     */
    emit(event, payload)
    {
        const set = this._listeners.get(event);
        if (!set) return;
        for (const fn of set)
        {
            try
            {
                fn(payload);
            }
            catch (err)
            {
                console.error(`[events] listener for "${event}" failed:`, err);
            }
        }
    }
}

/**
 * Shared application event bus.
 *
 * @type {Events}
 */
export const EVENTS = new Events();