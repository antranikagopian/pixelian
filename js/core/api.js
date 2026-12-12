/**
 * API requests with CSRF protection, configurable timeouts,
 * JSON handling, and structured errors.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* CONSTANTS */

const BASE_URL = '/api';
const TIMEOUT_MS = 15000;

/* ERROR CLASS */

/**
 * Structured error containing the HTTP status, message,
 * and response body when available.
 */
export class ApiError extends Error
{
    /**
     * @param {number} status - HTTP or synthetic error status.
     * @param {string} message - Human-readable message.
     * @param {*} [body=null] - Parsed response body.
     */
    constructor(status, message, body = null)
    {
        super(message);

        this.name = 'ApiError';
        this.status = status;
        this.body = body;
    }
}

/* HELPERS */

/** 
 * HTML error response detection. Raw HTML error pages are unsuitable 
 * for display as messages. 
 */
function isHTMLContent(text)
{
    return typeof text === 'string' && /^\s*</.test(text);
}

/** 
 * Missing response message. 
 */
function statusMessage(status)
{
    const messages =
    {
        400: 'Bad request.',
        401: 'Unauthorized.',
        403: 'Forbidden.',
        404: 'Not found.',
        408: 'Request timed out.',
        429: 'Too many requests.',
        500: 'Server error.',
        502: 'Backend unavailable.',
        503: 'Backend unavailable.',
        504: 'Backend timeout.'
    };

    return messages[status] || `HTTP ${status}`;
}

/* REQUEST */

/** 
 * Shared response handling.
 */
async function doFetch(url, { method = 'GET', headers = {}, body, timeout } = {})
{
    const controller = new AbortController();

    const timeoutId = setTimeout(
        () => controller.abort(),
        timeout || TIMEOUT_MS
    );

    let res;

    try
    {
        res = await fetch(url, {
            method,
            headers,
            body,
            credentials: 'same-origin',
            signal: controller.signal
        });
    }
    catch (err)
    {
        clearTimeout(timeoutId);

        if (err.name === 'AbortError')
        {
            throw new ApiError(408, 'Request timed out.', null);
        }

        throw new ApiError(
            0,
            'Network error. Backend may be unavailable.',
            null
        );
    }

    let data = null;

    try
    {
        const ct = res.headers.get('content-type') || '';

        if (ct.includes('application/json'))
        {
            data = await res.json();
        }
        else
        {
            const text = await res.text();

            try
            {
                data = JSON.parse(text);
            }
            catch
            {
                data = text;
            }
        }
    }
    catch
    {
        if (controller.signal.aborted)
        {
            throw new ApiError(408, 'Request timed out.', null);
        }
    }
    finally
    {
        clearTimeout(timeoutId);
    }

    if (!res.ok)
    {
        let msg = statusMessage(res.status);

        if (data && typeof data === 'object' && (data.message || data.error))
        {
            msg = data.message || data.error;
        }
        else if (typeof data === 'string' && data.trim() && !isHTMLContent(data))
        {
            msg = data.trim().slice(0, 200);
        }

        throw new ApiError(res.status, msg, data);
    }

    return data;
}

/** 
 * Same-origin request headers.
 */
async function request(method, path, body, options = {})
{
    const headers =
    {
        'Accept': 'application/json',
        'X-Requested-With': 'XMLHttpRequest'
    };

    const csrf = getCsrfToken();

    if (csrf)
    {
        headers['X-CSRF-TOKEN'] = csrf;
    }

    let payload;

    if (body !== undefined)
    {
        headers['Content-Type'] = 'application/json';
        payload = JSON.stringify(body);
    }

    return doFetch(`${BASE_URL}${path}`, {
        method,
        headers,
        body: payload,
        timeout: options.timeout
    });
}

/* CSRF */

/**
 * CSRF token source.
 *
 * Same-origin API requests use this value in the X-CSRF-TOKEN
 * header when a token is available.
 *
 * @returns {string} Token, or empty string if unavailable.
 */
export function getCsrfToken()
{
    const meta = document.querySelector('meta[name="csrf-token"]');

    if (!meta) return '';

    return meta.getAttribute('content') || '';
}

/* PUBLIC API */

/**
 * Absolute-URL JSON requests.
 *
 * Does not prepend the API base path or automatically send
 * CSRF and X-Requested-With headers. Credentials are limited
 * to same-origin requests.
 *
 * @param {string} url - Absolute resource URL.
 * @param {Object} [options]
 * @param {number} [options.timeout] - Timeout in milliseconds.
 * @param {Object} [options.headers] - Additional headers.
 * @returns {Promise<*>} Parsed response.
 * @throws {ApiError} On HTTP, network, or timeout errors.
 */
export function fetchExternalJSON(url, { timeout, headers = {} } = {})
{
    return doFetch(url, {
        method: 'GET',
        headers:
        {
            'Accept': 'application/json',
            ...headers
        },
        timeout
    });
}

/**
 * Same-origin GET.
 * 
 * @param {string} path - Path relative to /api.
 * @param {Object} [options]
 * @param {number} [options.timeout] - Timeout in milliseconds.
 * @returns {Promise<*>} Parsed response.
 * @throws {ApiError} On HTTP, network, or timeout errors.
 */
export const apiGet = (path, options) =>
    request('GET', path, undefined, options);

/**
 * POST with a JSON body.
 * 
 * @param {string} path - Path relative to /api.
 * @param {*} body - JSON-serializable request body.
 * @param {Object} [options]
 * @param {number} [options.timeout] - Timeout in milliseconds.
 * @returns {Promise<*>} Parsed response.
 * @throws {ApiError} On HTTP, network, or timeout errors.
 */
export const apiPost = (path, body, options) =>
    request('POST', path, body, options);

/**
 * PUT for complete resource replacement.
 * 
 * @param {string} path - Path relative to /api.
 * @param {*} body - JSON-serializable request body.
 * @param {Object} [options]
 * @param {number} [options.timeout] - Timeout in milliseconds.
 * @returns {Promise<*>} Parsed response.
 * @throws {ApiError} On HTTP, network, or timeout errors.
 */
export const apiPut = (path, body, options) =>
    request('PUT', path, body, options);

/**
 * PATCH for partial resource updates.
 * 
 * @param {string} path - Path relative to /api.
 * @param {*} body - JSON-serializable request body.
 * @param {Object} [options]
 * @param {number} [options.timeout] - Timeout in milliseconds.
 * @returns {Promise<*>} Parsed response.
 * @throws {ApiError} On HTTP, network, or timeout errors.
 */
export const apiPatch = (path, body, options) =>
    request('PATCH', path, body, options);

/**
 * DELETE without a request body.
 * 
 * @param {string} path - Path relative to /api.
 * @param {Object} [options]
 * @param {number} [options.timeout] - Timeout in milliseconds.
 * @returns {Promise<*>} Parsed response.
 * @throws {ApiError} On HTTP, network, or timeout errors.
 */
export const apiDelete = (path, options) =>
    request('DELETE', path, undefined, options);

/* ERROR MESSAGES */

/**
 * Contextual API errors.
 *
 * For a missing resource, the message can identify an item
 * or its collection. Other errors use status-based messages
 * rather than raw response content.
 *
 * @param {Error} err - API or other error.
 * @param {Object} [options]
 * @param {string} [options.prefix] - Command or context name.
 * @param {string} [options.resource] - Singular resource name.
 * @param {string} [options.id] - Specific resource identifier.
 * @returns {string} Human-readable error message.
 */
export function describeApiError(err, { prefix, resource, id } = {})
{
    const status = err?.status;
    const p = prefix ? `${prefix}: ` : '';

    if (status === 404)
    {
        if (resource && id)
        {
            return `${p}${resource} "${id}" not found.`;
        }

        if (resource)
        {
            return `${p}${resource} list not available.`;
        }

        return `${p}${statusMessage(404).toLowerCase()}`;
    }

    if (status === 0 || status === 502 || status === 503 || status === 504)
    {
        return `${p}backend unavailable. Try again later.`;
    }

    if (status === 408)
    {
        return `${p}request timed out. Try again.`;
    }

    if (status === 429)
    {
        return `${p}too many requests. Wait a moment.`;
    }

    if (status === 500)
    {
        return `${p}server error. Try again later.`;
    }

    if (status)
    {
        return `${p}request failed (HTTP ${status}).`;
    }

    return `${p}request failed. Try again later.`;
}