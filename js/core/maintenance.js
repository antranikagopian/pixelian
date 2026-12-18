/**
 * Maintenance status checks, estimates, and same-page refresh.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* IMPORTS */

import { formatDateTime, formatRemaining, isValidCompactDateTime, parseDate } from './dates.js';
import { createPixelCanvas } from './pixels.js';
import { scheduleRedirect } from './redirection.js';

/* CONSTANTS */

const STATUS_INTERVAL_MS = 60000;
const STATUS_TIMEOUT_MS = 10000;
const DEFAULT_REFRESH_MS = 10000;

/* CONFIGURATION */

/**
 * Normalized settings for the current maintenance period.
 *
 * @typedef {Object} MaintenanceSettings
 * @property {string|null} setAt - Original UTC completion estimate.
 * @property {string|null} modifiedAt - Later UTC estimate, if valid.
 * @property {string|null} target - Active UTC completion estimate.
 * @property {number|null} targetMs - Active target in Unix ms.
 * @property {string} message - Optional plain-text message.
 * @property {boolean} autoRefresh - Enable automatic refresh.
 * @property {number} delayMs - Delay before automatic refresh.
 */

/**
 * Maintenance settings normalization.
 * A revised estimate applies only when it follows a valid original.
 *
 * @param {Object} raw - Maintenance configuration.
 * @returns {MaintenanceSettings} Validated display settings.
 */
function readSettings(raw)
{
    const setAt = isValidCompactDateTime(raw.setAt) ? raw.setAt : null;

    let modifiedAt = null;
    if (setAt && isValidCompactDateTime(raw.modifiedAt) && raw.modifiedAt > setAt)
    {
        modifiedAt = raw.modifiedAt;
    }

    const target = modifiedAt ?? setAt;
    const delay = raw.refresh?.delayMs;
    const validDelay = Number.isSafeInteger(delay)
        && delay >= 1000
        && delay <= 86400000;

    return {
        setAt,
        modifiedAt,
        target,
        targetMs: target ? parseDate(target).getTime() : null,
        message: typeof raw.message === 'string' ? raw.message.trim() : '',
        autoRefresh: raw.refresh?.enabled !== false,
        delayMs: validDelay ? delay : DEFAULT_REFRESH_MS
    };
}

/* DISPLAY */

const status = document.getElementById('maintenanceStatus');
const message = document.getElementById('maintenanceMessage');
const estimate = document.getElementById('maintenanceEstimate');
const original = document.getElementById('maintenanceOriginal');
const countdown = document.getElementById('maintenanceCountdown');
const deadlineLabel = document.createTextNode('');
const deadlineValue = document.createElement('span');
deadlineValue.className = 'core-maintenance-seconds';
const actions = document.getElementById('maintenanceActions');
const refreshButton = document.getElementById('maintenanceRefresh');
const cancelButton = document.getElementById('maintenanceCancel');

const canvas = createPixelCanvas('maintenance');
if (canvas)
{
    document.getElementById('maintenanceArtwork').appendChild(canvas);
}

/* STATE */

const seed = document.getElementById('data-maintenance');
let _settings = readSettings(JSON.parse(seed.textContent));

let _refreshTask = null;
let _attemptedKey = null;
let _dismissedKey = null;
let _activeRequest = null;
let _clockTimer = null;
let _pollTimer = null;

/* RENDERING */

/**
 * Accented status and live region updates.
 * Update the live region only when the sentence changes.
 *
 * @param {string} prefix - Text before the accented phrase.
 * @param {string} accent - Status phrase to highlight.
 * @returns {void}
 */
function showStatus(prefix, accent)
{
    const text = `${prefix}${accent}.`;
    if (status.textContent === text) return;

    const highlight = document.createElement('span');
    highlight.className = 'core-maintenance-highlight';
    highlight.textContent = accent;

    status.replaceChildren(prefix, highlight, '.');
}

/**
 * UTC estimate in full date format.
 *
 * @param {string} value - UTC datetime in YYYYMMDDHHmmss format.
 * @returns {string} Local deadline with the visitor's UTC offset.
 */
function formatDeadline(value)
{
    return formatDateTime(value, { showTimeZone: true });
}

/**
 * Maintenance message and completion estimate.
 * An extension shows both the revised and original estimates.
 *
 * @returns {void}
 */
function showDetails()
{
    message.textContent = _settings.message;
    message.hidden = !_settings.message;

    if (_settings.modifiedAt)
    {
        estimate.textContent =
            `Revised estimate\n${formatDeadline(_settings.modifiedAt)}`;
        original.textContent =
            `Original estimate\n${formatDeadline(_settings.setAt)}`;
    }
    else
    {
        estimate.textContent = _settings.target
            ? ''
            : 'Completion time has not been announced.';
        original.textContent = '';
    }
}

/**
 * Display the active estimate and its expiry state.
 *
 * @param {boolean} expired - Whether the estimate has passed.
 */
function showEstimate(expired)
{
    let text = 'Completion time has not been announced.';

    if (_settings.target)
    {
        let label = _settings.modifiedAt
            ? 'Revised completion'
            : 'Estimated completion';

        if (expired)
        {
            label = _settings.modifiedAt
                ? 'Revised estimate passed'
                : 'Estimate passed';
        }

        text = `${label}\n${formatDeadline(_settings.target)}`;
    }

    if (estimate.textContent !== text)
    {
        estimate.textContent = text;
    }
}

/* REFRESH */

/**
 * Refresh identity.
 * An extension receives its own automatic refresh attempt.
 *
 * @returns {string} Refresh identity for the current deadline.
 */
function refreshKey()
{
    return `maintenance:${_settings.setAt}:${_settings.target}`;
}

/**
 * Pending refresh cancellation.
 * Safe to call when no refresh is scheduled.
 *
 * @returns {void}
 */
function stopRefresh()
{
    _refreshTask?.cancel();
    _refreshTask = null;
    cancelButton.hidden = true;
}

/**
 * Maintenance after the estimate expires.
 * The refresh button lets visitors check availability again.
 *
 * @returns {void}
 */
function showExpired()
{
    showStatus('Maintenance ', 'continues');
    countdown.textContent = '';
    countdown.hidden = true;
}

/**
 * Deadline countdown and expiry. At expiry, offer manual refresh
 * and schedule an automatic refresh when enabled and eligible for
 * the current deadline.
 *
 * @returns {void}
 */
function updateClock()
{
    const remaining = _settings.targetMs === null ? null : _settings.targetMs - Date.now();

    const expired = remaining !== null && remaining <= 0;
    const extended = !expired && _settings.modifiedAt !== null;

    // Absolute dates during an extension.
    estimate.hidden = remaining !== null && !extended;
    original.hidden = !extended;

    if (!expired)
    {
        stopRefresh();
        actions.hidden = true;
        countdown.hidden = remaining === null;

        if (_settings.modifiedAt)
        {
            showStatus('Maintenance ', 'extended');
        }
        else
        {
            showStatus('Currently ', 'in progress');
        }

        if (remaining === null) return;

        // Deadline text after cancellation.
        if (deadlineValue.parentNode !== countdown)
        {
            countdown.classList.remove('core-maintenance-refresh-message');
            countdown.replaceChildren(deadlineLabel, deadlineValue, '.');
        }

        const label = _settings.modifiedAt
            ? 'Revised completion in '
            : 'Estimated completion in ';

        if (deadlineLabel.data !== label)
        {
            deadlineLabel.data = label;
        }

        deadlineValue.textContent = formatRemaining(
            Math.ceil(remaining / 1000) * 1000,
            { style: 'prose' }
        );
        return;
    }

    actions.hidden = false;
    if (_refreshTask) return;

    const key = refreshKey();
    if (!_settings.autoRefresh || _attemptedKey === key || _dismissedKey === key)
    {
        showExpired();
        return;
    }

    _attemptedKey = key;

    const secondsLabel = document.createElement('span');
    secondsLabel.className = 'core-maintenance-seconds';

    countdown.className = 'core-maintenance-refresh-message';
    countdown.replaceChildren('Refreshing in ', secondsLabel, '.');
    countdown.hidden = false;

    _refreshTask = scheduleRedirect(window.location.href, {
        delayMs: _settings.delayMs,
        refreshKey: key,

        /**
         * Display the remaining refresh delay.
         *
         * @param {number} seconds - Remaining seconds.
         */
        onTick(seconds)
        {
            secondsLabel.textContent = `${seconds}s`;
        },

        /**
         * Recheck refresh eligibility against the active estimate.
         *
         * @returns {boolean} Whether refresh remains eligible.
         */
        beforeNavigate()
        {
            return _settings.autoRefresh
                && refreshKey() === key
                && Date.now() >= _settings.targetMs;
        },

        /**
         * Restore the expired estimate when refresh is blocked.
         */
        onBlocked()
        {
            stopRefresh();
            showExpired();
        }
    });

    if (!_refreshTask)
    {
        cancelButton.hidden = true;
        showExpired();
        return;
    }

    showStatus('Checking ', 'availability');
    cancelButton.hidden = false;
}

refreshButton.addEventListener('click', () =>
{
    stopRefresh();
    window.location.reload();
});

cancelButton.addEventListener('click', () =>
{
    _dismissedKey = refreshKey();
    stopRefresh();
    updateClock();
});

/* STATUS */

/**
 * Settings from a successful status check. A changed deadline
 * clears a previous cancellation. A message update alone preserves
 * the active refresh countdown.
 *
 * @param {Object} raw - Current maintenance configuration.
 * @returns {void}
 */
function applySettings(raw)
{
    const next = readSettings(raw);
    const targetChanged = next.setAt !== _settings.setAt
        || next.target !== _settings.target;
    const refreshChanged = next.autoRefresh !== _settings.autoRefresh
        || next.delayMs !== _settings.delayMs;

    if (targetChanged || refreshChanged)
    {
        stopRefresh();
        _attemptedKey = null;
    }

    if (targetChanged) _dismissedKey = null;

    _settings = next;
    showDetails();
    updateClock();
}

/**
 * Maintenance status checks while the page is visible.
 * Allow one request at a time and retain settings on failure.
 * Reload when maintenance ends.
 *
 * @returns {Promise<void>}
 */
async function checkStatus()
{
    if (_activeRequest || document.hidden) return;

    const controller = new AbortController();
    _activeRequest = controller;
    const timeout = setTimeout(() => controller.abort(), STATUS_TIMEOUT_MS);

    try
    {
        const url = new URL(window.location.href);
        url.searchParams.set('maintenanceStatus', '1');

        const response = await fetch(url, {
            cache: 'no-store',
            headers:
            {
                Accept: 'application/json'
            },
            signal: controller.signal
        });

        if (!response.ok) return;

        const raw = await response.json();
        if (controller.signal.aborted || typeof raw?.enabled !== 'boolean')
        {
            return;
        }

        if (!raw.enabled)
        {
            stopRefresh();
            window.location.reload();
            return;
        }

        applySettings(raw);
    }
    catch {}
    finally
    {
        clearTimeout(timeout);
        if (_activeRequest === controller) _activeRequest = null;
    }
}

/* LIFECYCLE */

/**
 * Start maintenance timing and polling without duplicating timers.
 */
function start()
{
    if (_clockTimer !== null) return;

    showDetails();
    updateClock();
    _clockTimer = setInterval(updateClock, 1000);
    _pollTimer = setInterval(checkStatus, STATUS_INTERVAL_MS);
}

/**
 * Cleanup on page suspension. Page departure or caching ends timers,
 * pending navigation, and the status request.
 *
 * @returns {void}
 */
function stop()
{
    stopRefresh();
    _activeRequest?.abort();
    _activeRequest = null;

    clearInterval(_clockTimer);
    clearInterval(_pollTimer);
    _clockTimer = null;
    _pollTimer = null;
}

document.addEventListener('visibilitychange', () =>
{
    if (!document.hidden)
    {
        updateClock();
        void checkStatus();
    }
});

window.addEventListener('pagehide', stop);

window.addEventListener('pageshow', event =>
{
    // Timers after back-forward cache restoration.
    if (event.persisted)
    {
        _attemptedKey = null;
        start();
        void checkStatus();
    }
});

start();