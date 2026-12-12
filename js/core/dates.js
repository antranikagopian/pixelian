/**
 * Date parsing, validation, formatting, and countdown helpers.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* CONSTANTS */

export const MONTHS =
[
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December'
];

/* HELPERS */

/** 
 * Four-digit local years below 0100.
 */
function createLocalDate(year, monthIndex, day, hours = 0, minutes = 0, seconds = 0)
{
    const date = new Date(0);
    date.setHours(hours, minutes, seconds, 0);
    date.setFullYear(year, monthIndex, day);
    return date;
}

/** 
 * UTC offset at the displayed instant. 
 */
function formatLocalOffset(date)
{
    const offset = -date.getTimezoneOffset();
    const sign = offset < 0 ? '-' : '+';
    const minutes = Math.abs(offset);
    const hoursPart = pad2(Math.floor(minutes / 60));
    const minutesPart = pad2(minutes % 60);

    return `UTC${sign}${hoursPart}:${minutesPart}`;
}

/* PUBLIC API */

/**
 * Two-digit minimum width.
 * 
 * @param {number} n - Number to format.
 * @returns {string} Padded number.
 */
export function pad2(n)
{
    return n < 10 ? '0' + n : '' + n;
}

/**
 * Supported date inputs.
 *
 * Compact and dashed dates represent local calendar dates.
 * Compact datetimes (YYYYMMDDHHmmss) represent UTC instants.
 * Calendar and time rollovers are rejected.
 *
 * Explicit date-only parsing avoids inconsistent compact date
 * parsing and UTC-midnight timezone shifts.
 *
 * Other date strings are delegated to the native Date parser.
 *
 * @param {Date|string|number} value - Date, date string, or
 *   epoch milliseconds.
 * @returns {Date|null} Parsed date, or null if invalid.
 */
export function parseDate(value)
{
    if (value instanceof Date)
    {
        return Number.isNaN(value.getTime()) ? null : value;
    }

    if (typeof value === 'number')
    {
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? null : date;
    }

    if (typeof value !== 'string') return null;

    const s = value.trim();

    if (!s) return null;

    // Local midnight for compact dates.
    if (/^\d{8}$/.test(s))
    {
        const y = +s.slice(0, 4);
        const m = +s.slice(4, 6);
        const d = +s.slice(6, 8);
        const date = createLocalDate(y, m - 1, d);

        /* Invalid calendar dates */
        if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d)
        {
            return null;
        }

        return date;
    }

    // Local interpretation of dashed dates.
    if (/^\d{4}-\d{2}-\d{2}$/.test(s))
    {
        const [y, m, d] = s.split('-').map(Number);
        const date = createLocalDate(y, m - 1, d);

        if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d)
        {
            return null;
        }

        return date;
    }

    // Compact datetimes represent UTC instants.
    if (/^\d{14}$/.test(s))
    {
        const y = +s.slice(0, 4);
        const mo = +s.slice(4, 6);
        const d = +s.slice(6, 8);
        const h = +s.slice(8, 10);
        const mi = +s.slice(10, 12);
        const se = +s.slice(12, 14);

        const date = new Date(0);
        date.setUTCFullYear(y, mo - 1, d);
        date.setUTCHours(h, mi, se, 0);

        if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d || date.getUTCHours() !== h || date.getUTCMinutes() !== mi || date.getUTCSeconds() !== se)
        {
            return null;
        }

        return date;
    }

    // Native date parser fallback.
    const date = new Date(s);

    return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Compact datetime validation.
 *
 * @param {*} value - Value to validate.
 * @returns {boolean} True when the datetime is valid.
 */
export function isValidCompactDateTime(value)
{
    if (typeof value !== 'string') return false;
    if (!/^\d{14}$/.test(value)) return false;

    return parseDate(value) !== null;
}

/**
 * Date with optional local time.
 *
 * Accepts H:MM, HH:MM, H:MM:SS, or HH:MM:SS.
 * Omitting the time, or passing an empty or null value,
 * preserves the parsed date and time.
 *
 * @param {Date|string|number} date - Value accepted by parseDate().
 * @param {string|null} [time] - Local time of day.
 * @returns {Date|null} Combined date, or null if invalid.
 */
export function parseDateTime(date, time)
{
    const base = parseDate(date);

    if (!base) return null;

    // Original date when time is absent.
    if (time === undefined || time === null || time === '')
    {
        return base;
    }

    if (typeof time !== 'string') return null;

    const m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(time.trim());

    if (!m) return null;

    const h = +m[1];
    const min = +m[2];
    const sec = m[3] ? +m[3] : 0;

    if (h > 23 || min > 59 || sec > 59) return null;

    const result = new Date(base.getTime());
    result.setHours(h, min, sec, 0);

    if (result.getFullYear() !== base.getFullYear() || result.getMonth() !== base.getMonth() || result.getDate() !== base.getDate() || result.getHours() !== h || result.getMinutes() !== min || result.getSeconds() !== sec)
    {
        return null;
    }

    return result;
}

/**
 * Local date formatting.
 *
 * Full style displays the month name, day, and year.
 * Compact style displays YYYY-MM-DD.
 *
 * @param {Date|string|number} d - Date value.
 * @param {Object} [options]
 * @param {'full'|'compact'} [options.style='full'] - Date style.
 * @returns {string} Formatted date, or empty string if invalid.
 */
export function formatDate(d, { style = 'full' } = {})
{
    const date = parseDate(d);

    if (!date) return '';

    if (style === 'compact')
    {
        const year = String(date.getFullYear()).padStart(4, '0');
        const month = pad2(date.getMonth() + 1);
        const day = pad2(date.getDate());

        return `${year}-${month}-${day}`;
    }

    return `${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

/**
 * Local time in 24-hour format.
 * Date-only inputs resolve to local midnight.
 *
 * @param {Date|string|number} d - Date value.
 * @returns {string} Formatted time, or empty string if invalid.
 */
export function formatTime(d)
{
    const date = parseDate(d);

    if (!date) return '';

    return `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
}

/**
 * Local datetime formatting.
 *
 * Full style displays the full date and HH:mm:ss.
 * Compact style displays YYYY-MM-DD HH:mm.
 * Date-only strings omit the time and offset in both styles.
 *
 * @param {Date|string|number} d - Date value.
 * @param {Object} [options]
 * @param {'full'|'compact'} [options.style='full'] - Date style.
 * @param {boolean} [options.showTimeZone=false] - Include the
 *   visitor's UTC offset when the output displays a time.
 * @returns {string} Formatted datetime, or empty string if invalid.
 */
export function formatDateTime(d, { style = 'full', showTimeZone = false } = {})
{
    const date = parseDate(d);

    if (!date) return '';

    if (typeof d === 'string' && /^(?:\d{8}|\d{4}-\d{2}-\d{2})$/.test(d.trim()))
    {
        return formatDate(date, { style });
    }

    const suffix = showTimeZone ? ` (${formatLocalOffset(date)})` : '';

    if (style === 'compact')
    {
        const label = formatDate(date, { style: 'compact' });
        const hours = pad2(date.getHours());
        const minutes = pad2(date.getMinutes());

        return `${label} ${hours}:${minutes}${suffix}`;
    }

    return `${formatDate(date)} at ${formatTime(date)}${suffix}`;
}

/**
 * Countdown format.
 *
 * Clock style displays "0d 00:00:00".
 * Prose style displays "0d 0h 0m 0s".
 * Non-positive durations display "Live now".
 *
 * @param {number} ms - Remaining milliseconds.
 * @param {Object} [options]
 * @param {'clock'|'prose'} [options.style='clock'] - Timer style.
 * @returns {string} Formatted countdown.
 */
export function formatRemaining(ms, { style = 'clock' } = {})
{
    if (ms <= 0) return 'Live now';

    const totalSec = Math.floor(ms / 1000);
    const days = Math.floor(totalSec / 86400);
    const hours = Math.floor((totalSec % 86400) / 3600);
    const minutes = Math.floor((totalSec % 3600) / 60);
    const seconds = totalSec % 60;

    if (style === 'prose')
    {
        return `${days}d ${hours}h ${minutes}m ${seconds}s`;
    }

    return `${days}d ${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
}

/**
 * Relative date formatting.
 *
 * Uses Intl.RelativeTimeFormat for English pluralization and
 * relative wording, with a plain-text fallback.
 *
 * @param {Date|string|number} d - Date value.
 * @returns {string} Relative time, or empty string if invalid.
 */
export function relativeTime(d)
{
    const date = parseDate(d);

    if (!date) return '';

    const diffSec = Math.round((date.getTime() - Date.now()) / 1000);
    const abs = Math.abs(diffSec);

    const units =
    [
        { limit: 60, unit: 'second', secs: 1 },
        { limit: 3600, unit: 'minute', secs: 60 },
        { limit: 86400, unit: 'hour', secs: 3600 },
        { limit: 604800, unit: 'day', secs: 86400 },
        { limit: 2592000, unit: 'week', secs: 604800 },
        { limit: 31536000, unit: 'month', secs: 2592000 },
        { limit: Infinity, unit: 'year', secs: 31536000 }
    ];

    for (const u of units)
    {
        if (abs < u.limit)
        {
            const value = Math.round(diffSec / u.secs);

            if (typeof Intl !== 'undefined' && Intl.RelativeTimeFormat)
            {
                return new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
                    .format(value, u.unit);
            }

            const suffix = value < 0 ? 'ago' : 'from now';

            return `${Math.abs(value)} ${u.unit}${Math.abs(value) === 1 ? '' : 's'} ${suffix}`;
        }
    }

    return '';
}