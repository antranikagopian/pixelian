/**
 * Deployment version checks and cancellable update refreshes.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* IMPORTS */

import { EVENTS } from './events.js';
import { waitForLoaderHidden } from './loader.js';
import { Panel } from './panel.js';
import { scheduleRedirect } from './redirection.js';

/* CONSTANTS */

const CHECK_INTERVAL_MS = 60000;
const CHECK_TIMEOUT_MS = 10000;
const REFRESH_DELAY_MS = 10000;
const UPDATE_WINDOW_ID = 'core-update';

/* STATE */

let _started = false;
let _suspended = false;
let _fingerprint = null;
let _timer = null;
let _request = null;
let _dialog = null;
const _dismissed = new Set();
let _ready = false;

/* DIALOG */

/**
 * Remove the update window and cancel its pending navigation.
 *
 * @param {boolean} [dismiss=false] - Suppress the dismissed update.
 */
function closeDialog(dismiss = false)
{
    const dialog = _dialog;
    if (!dialog) return;

    _dialog = null;
    if (dismiss) _dismissed.add(dialog.fingerprint);

    dialog.handle?.cancel();
    dialog.unsubscribe();
    dialog.panel.destroy();
}

/**
 * Display a transient update window.
 *
 * @param {string} fingerprint - Available deployment identity.
 * @param {boolean} autoRefresh - Enable the refresh countdown.
 */
function showDialog(fingerprint, autoRefresh)
{
    if (_dialog?.fingerprint === fingerprint && _dialog.autoRefresh === autoRefresh) return;

    closeDialog();
    if (_dismissed.has(fingerprint)) return;

    const mount = document.querySelector('#module');
    if (!mount || document.hidden || _suspended) return;

    const options =
    {
        id: UPDATE_WINDOW_ID,
        title: 'Update available',
        icon: 'refresh',
        className: 'core-update',
        draggable: true,
        showMinimize: false,
        showMaximize: false,
        showInTaskbar: false,
        zIndexBase: 4000,
        minWidth: 320,
        minHeight: 160
    };
    const panel = new Panel(options);

    panel.element.setAttribute('data-transient', '');
    panel.element.setAttribute('role', 'dialog');
    panel.element.setAttribute('aria-labelledby', 'coreUpdateHeading');
    panel.element.setAttribute('aria-describedby', 'coreUpdateMessage');

    const heading = document.createElement('h2');
    heading.id = 'coreUpdateHeading';
    heading.className = 'core-update-heading';
    heading.tabIndex = -1;

    const accent = document.createElement('span');
    accent.className = 'core-update-accent';
    accent.textContent = 'available.';
    heading.append('New version ', accent);

    const message = document.createElement('p');
    message.id = 'coreUpdateMessage';
    message.className = 'core-update-message';
    message.textContent = 'Refresh the page to apply the update.';

    const countdown = document.createElement('p');
    countdown.id = 'coreUpdateCountdown';
    countdown.className = 'core-update-countdown';
    countdown.hidden = !autoRefresh;

    const seconds = document.createElement('span');
    seconds.className = 'core-update-seconds';
    seconds.textContent = `${Math.ceil(REFRESH_DELAY_MS / 1000)}s`;
    countdown.append('Refreshing in ', seconds, '.');

    const actions = document.createElement('div');
    actions.className = 'core-update-actions';

    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'core-button';
    cancel.textContent = 'Cancel';

    const refresh = document.createElement('button');
    refresh.type = 'button';
    refresh.className = 'core-button';
    refresh.textContent = 'Refresh now';

    actions.append(cancel, refresh);
    panel.appendContent(heading, message, countdown, actions);
    panel.mount(mount, 'last');

    try
    {
        panel.mountWindow();
    }
    catch (err)
    {
        panel.destroy();
        throw err;
    }

    const unsubscribe = EVENTS.on('window:closed', info =>
    {
        if (info.id === UPDATE_WINDOW_ID) closeDialog(true);
    });

    const dialog =
    {
        fingerprint,
        autoRefresh,
        panel,
        unsubscribe,
        handle: null
    };

    _dialog = dialog;

    cancel.addEventListener('click', () => panel.window.close());
    refresh.addEventListener('click', () =>
    {
        dialog.handle?.cancel();
        countdown.hidden = true;
        window.location.reload();
    });

    panel.element.addEventListener('keydown', event =>
    {
        if (event.key !== 'Escape' || event.defaultPrevented) return;

        event.preventDefault();
        event.stopPropagation();
        panel.window.close();
    });

    if (autoRefresh)
    {
        const options =
        {
            delayMs: REFRESH_DELAY_MS,
            refreshKey: JSON.stringify(['update', fingerprint]),
            onTick: remaining =>
            {
                seconds.textContent = `${remaining}s`;
            },
            beforeNavigate: () => _dialog === dialog && !document.hidden,
            onBlocked: () =>
            {
                countdown.hidden = true;
                panel.element.setAttribute('aria-describedby', 'coreUpdateMessage');
            }
        };

        dialog.handle = scheduleRedirect(window.location.href, options);

        if (dialog.handle && !dialog.handle.refresh)
        {
            dialog.handle.cancel();
            dialog.handle = null;
        }

        countdown.hidden = !dialog.handle;

        if (dialog.handle)
        {
            panel.element.setAttribute('aria-describedby', 'coreUpdateMessage coreUpdateCountdown');
        }
    }

    panel.window.centerInMain();
    panel.window.focus();
    heading.focus({ preventScroll: true });
}

/* STATUS */

/**
 * Accept only complete deployment fingerprints.
 *
 * @param {*} value - Fingerprint supplied by the server.
 * @returns {boolean}
 */
function isFingerprint(value)
{
    return typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
}

/**
 * Compare the current page with the uncached server deployment.
 * Failed requests do not trigger refreshes. An unavailable
 * deployment cancels pending automatic navigation.
 *
 * @returns {Promise<void>}
 */
async function checkStatus()
{
    if (!_ready || _request || _suspended || document.hidden) return;

    const controller = new AbortController();
    _request = controller;
    const timeout = setTimeout(() => controller.abort(), CHECK_TIMEOUT_MS);

    try
    {
        const url = new URL(window.location.href);
        url.searchParams.delete('maintenanceStatus');
        url.searchParams.set('versionStatus', '1');

        const options =
        {
            cache: 'no-store',
            redirect: 'error',
            headers:
            {
                Accept: 'application/json'
            },
            signal: controller.signal
        };
        const response = await fetch(url, options);
        if (controller.signal.aborted || _suspended || document.hidden) return;

        if (!response.ok)
        {
            if (response.status === 503) closeDialog();
            return;
        }

        const status = await response.json();
        if (controller.signal.aborted || _suspended || document.hidden) return;
        if (typeof status?.enabled !== 'boolean' || typeof status.autoRefresh !== 'boolean' || !isFingerprint(status.fingerprint)) return;

        if (!status.enabled || status.fingerprint === _fingerprint)
        {
            closeDialog();
            return;
        }

        showDialog(status.fingerprint, status.autoRefresh);
    }
    catch {}
    finally
    {
        clearTimeout(timeout);
        if (_request === controller) _request = null;
    }
}

/* LIFECYCLE */

/**
 * Cancel pending work without dismissing the detected update.
 */
function suspendChecks()
{
    clearInterval(_timer);
    _timer = null;
    _request?.abort();
    _request = null;
    closeDialog();
}

/**
 * Start visible-page polling and check immediately.
 */
function startChecks()
{
    if (!_ready || _suspended || document.hidden) return;

    if (_timer === null)
    {
        _timer = setInterval(checkStatus, CHECK_INTERVAL_MS);
    }

    void checkStatus();
}

/**
 * Initialize update detection after successful application startup.
 * Repeated calls reuse the active service.
 *
 * @param {Object} [options] - Site update settings.
 * @returns {Promise<void>}
 */
export async function initUpdates(options = {})
{
    if (_started || options?.enabled === false) return;

    const fingerprint = document.documentElement.dataset.deploymentFingerprint;
    if (!isFingerprint(fingerprint)) return;

    _started = true;
    _fingerprint = fingerprint;

    document.addEventListener('visibilitychange', () =>
    {
        if (document.hidden)
        {
            suspendChecks();
        }
        else
        {
            startChecks();
        }
    });

    window.addEventListener('pagehide', () =>
    {
        _suspended = true;
        suspendChecks();
    });

    window.addEventListener('pageshow', () =>
    {
        _suspended = false;
        startChecks();
    });

    window.addEventListener('focus', startChecks);
    window.addEventListener('online', startChecks);

    await waitForLoaderHidden();

    _ready = true;
    startChecks();
}