/**
 * Server-Sent Events client with named subscriptions,
 * payload parsing, and connection lifecycle management.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* CONSTANTS */

// EventSource readyState constants.
export const SSE_CONNECTING = 0;
export const SSE_OPEN = 1;
export const SSE_CLOSED = 2;

/* PUBLIC API */

export class SSEClient
{
    /**
     * Configure an SSE connection and its event callbacks.
     *
     * @param {Object} options
     * @param {string} options.url - SSE endpoint URL.
     * @param {string|string[]} [options.events=['message']]
     *   Subscribe once to each distinct event name.
     * @param {boolean} [options.withCredentials=true]
     *   Include credentials in cross-origin requests.
     * @param {Function} [options.onEvent]
     *   Callback receiving name, data, and rawEvent.
     * @param {Function} [options.onOpen] - Connection callback.
     * @param {Function} [options.onError]
     *   Callback receiving err and readyState.
     * @throws {Error} When the connection URL is missing.
     */
    constructor({ url, events = ['message'], withCredentials = true, onEvent, onOpen, onError } = {})
    {
        if (!url) throw new Error('SSEClient: url is required.');
        this._url = url;
        const names = (Array.isArray(events) ? events : [events])
            .filter(name => typeof name === 'string' && name.length > 0);

        this._events = [...new Set(names)];
        this._lastEventId = '';
        this._withCredentials = withCredentials;
        this._onEvent = onEvent;
        this._onOpen = onOpen;
        this._onError = onError;
        this._es = null;
        this._handlers = new Map();
    }

    /* PROPERTIES */

    /**
     * @returns {string} Connection URL.
     */
    get url()
    {
        return this._url;
    }

    /**
     * @returns {boolean} True when the connection is established and
     *   ready to receive events. False while connecting, after a fatal
     *   close, or when EventSource is unavailable in this environment.
     */
    get isConnected()
    {
        if (!this._es) return false;
        if (typeof EventSource === 'undefined') return false;
        return this._es.readyState === SSE_OPEN;
    }

    /**
     * @returns {number} Raw EventSource readyState (SSE_CONNECTING,
     *   SSE_OPEN, or SSE_CLOSED). Returns SSE_CLOSED when no connection
     *   exists or EventSource is unavailable.
     */
    get readyState()
    {
        if (!this._es || typeof EventSource === 'undefined') return SSE_CLOSED;
        return this._es.readyState;
    }

    /**
     * @returns {string} Last event ID from a subscribed event.
     */
    get lastEventId()
    {
        return this.readyState === SSE_CLOSED ? '' : this._lastEventId;
    }

    /* ACTIONS */

    /**
     * Connection startup. Idempotent: no-op if already open or
     * connecting. Reports an error via onError with readyState -1
     * when EventSource is unavailable in this environment.
     */
    connect()
    {
        if (this._es) return;

        if (typeof EventSource === 'undefined')
        {
            this._safeCall(this._onError, new Error('SSE not supported in this browser'), -1);
            return;
        }

        try
        {
            this._es = new EventSource(this._url, {
                withCredentials: this._withCredentials
            });
        }
        catch (err)
        {
            this._safeCall(this._onError, err, -1);
            return;
        }

        this._es.onopen = () => this._safeCall(this._onOpen);

        this._es.onerror = (err) =>
        {
            const state = this._es ? this._es.readyState : SSE_CLOSED;
            this._safeCall(this._onError, err, state);
        };

        for (const name of this._events)
        {
            const handler = (e) =>
            {
                if (typeof e.lastEventId === 'string')
                {
                    this._lastEventId = e.lastEventId;
                }

                let data = e.data;
                if (typeof data === 'string' && data.length > 0)
                {
                    try
                    {
                        data = JSON.parse(data);
                    }
                    catch {}
                }
                this._safeCall(this._onEvent, name, data, e);
            };
            this._handlers.set(name, handler);
            this._es.addEventListener(name, handler);
        }
    }

    /**
     * Connection and listener cleanup. Idempotent: safe to call twice
     * or when not connected.
     */
    disconnect()
    {
        if (!this._es) return;
        for (const [name, handler] of this._handlers)
        {
            this._es.removeEventListener(name, handler);
        }
        this._handlers.clear();
        this._es.onopen = null;
        this._es.onerror = null;
        this._lastEventId = '';
        this._es.close();
        this._es = null;
    }

    /**
     * Connection restart after fatal closure or configuration changes.
     */
    reconnect()
    {
        this.disconnect();
        this.connect();
    }

    /* INTERNAL */

    /**
     * Callback exception isolation.
     * A failing callback must leave the connection intact.
     *
     * @param {Function} fn - Callback.
     * @param {...*} args - Callback arguments.
     */
    _safeCall(fn, ...args)
    {
        if (typeof fn !== 'function') return;
        try
        {
            fn(...args);
        }
        catch (err)
        {
            console.warn('[SSEClient] callback failed:', err);
        }
    }
}