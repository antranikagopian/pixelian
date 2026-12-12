/**
 * Footer privacy settings and appearance-saving preferences.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* IMPORTS */

import { readInlineData } from './data.js';
import { EVENTS } from './events.js';
import { Panel } from './panel.js';
import { canSaveAppearance, readAppearanceChoice, setAppearanceSaving } from './storage.js';
import { ThemeManager } from './theme.js';
import { WINDOW_REGISTRY } from './window.js';

/* CONSTANTS */

const PRIVACY_WINDOW_ID = 'core-privacy';
const PRIVACY_TEXT = readInlineData('site')?.privacy;

/* STATE */

const trigger = document.getElementById('privacySettings');
const mount = document.getElementById('module') ?? document.getElementById('maintenance');

let _activePanel = null;
let _privacyViewed = false;

/* INITIALIZATION */

if (trigger && mount)
{
    trigger.addEventListener('click', event =>
    {
        if (event.isTrusted)
        {
            openPrivacy();
        }
    });

    window.addEventListener('storage', updatePrivacyIndicator);
    window.addEventListener('pageshow', updatePrivacyIndicator);

    updatePrivacyIndicator();
    trigger.hidden = false;
}

/* HELPER */

/** 
 * Configured label or fallback. 
 */
function getPrivacyText(key, fallback)
{
    const value = PRIVACY_TEXT?.[key];

    if (typeof value === 'string' && value.trim())
    {
        return value.trim();
    }

    return fallback;
}

/* FOOTER INDICATOR */

/** 
 * Privacy highlight before first use. 
 */
function updatePrivacyIndicator()
{
    const pending = !_privacyViewed && readAppearanceChoice() === null;

    trigger.classList.toggle('core-highlight', pending);
}

/* PRIVACY PANEL */

/**
 * Privacy panel focus. An open panel directs focus to its message.
 * 
 * @returns {void}
 */
function openPrivacy()
{
    if (_activePanel)
    {
        _activePanel.window.focus();
        _activePanel.content.querySelector('#privacyHelp')?.focus({
            preventScroll: true
        });
        return;
    }

    const panel = new Panel({
        id: PRIVACY_WINDOW_ID,
        title: 'Privacy settings',
        icon: 'cog',
        className: 'core-privacy',
        draggable: true,
        showMinimize: false,
        showMaximize: false,
        showInTaskbar: false,
        zIndexBase: 4000,
        minWidth: 320,
        minHeight: 160
    });

    panel.element.id = 'privacyDialog';
    panel.element.setAttribute('role', 'dialog');
    panel.element.setAttribute('aria-label', 'Privacy settings');

    // Geometry restoration during mount. 
    // The setting must precede mounting to suppress geometry restoration.
    panel.element.setAttribute('data-transient', '');

    const question = document.createElement('h2');
    question.id = 'privacyQuestion';
    question.className = 'core-privacy-question';
    question.tabIndex = -1;
    question.setAttribute('aria-describedby', 'privacyHelp');
    question.textContent = getPrivacyText('heading', 'Privacy and personalization');

    const help = document.createElement('p');
    help.id = 'privacyHelp';
    help.className = 'core-privacy-help';
    help.tabIndex = -1;

    const savingEnabled = canSaveAppearance();

    if (savingEnabled)
    {
        help.textContent = getPrivacyText(
            'savingOn',
            'Your browser remembers your theme and window layout. '
                + 'Turn saving off to delete these preferences.'
        );
    }
    else
    {
        help.textContent = getPrivacyText(
            'savingOff',
            'Saving is off. Turn it on to remember your theme and '
                + 'window layout in this browser.'
        );
    }

    const error = document.createElement('p');
    error.className = 'core-privacy-error';
    error.setAttribute('role', 'alert');
    error.hidden = true;

    const actions = document.createElement('div');
    actions.className = 'core-privacy-actions';

    const decline = document.createElement('button');
    decline.type = 'button';
    decline.className = 'core-button';
    decline.textContent = savingEnabled ? 'Turn off and delete' : 'Keep saving off';

    const allow = document.createElement('button');
    allow.type = 'button';
    allow.className = 'core-button';
    allow.textContent = savingEnabled ? 'Keep saving' : 'Turn on saving';

    actions.append(decline, allow);
    panel.appendContent(help, error, actions);
    mount.append(panel.element);
    panel.mountWindow();

    _activePanel = panel;
    trigger.setAttribute('aria-controls', panel.element.id);

    _privacyViewed = true;
    updatePrivacyIndicator();

    const unsubscribe = EVENTS.on('window:closed', info =>
    {
        if (info.id !== PRIVACY_WINDOW_ID) return;

        unsubscribe();

        updatePrivacyIndicator();

        panel.destroy();
        _activePanel = null;
        trigger.removeAttribute('aria-controls');

        // Footer focus after window closure.
        queueMicrotask(() =>
        {
            if (!_activePanel) trigger.focus({ preventScroll: true });
        });
    });

    panel.element.addEventListener('keydown', event =>
    {
        if (event.key !== 'Escape' || event.defaultPrevented) return;

        event.preventDefault();
        event.stopPropagation();
        panel.window.close();
    });

    /**
     * Preference application before closure.
     * 
     * @param {boolean} allowed - Whether to save appearance settings.
     * @returns {void}
     */
    function applyChoice(allowed)
    {
        if (!setAppearanceSaving(allowed))
        {
            error.textContent = 'Your browser could not save this choice.';
            error.hidden = false;
            return;
        }

        // Appearance and layout at opt-in.
        if (allowed)
        {
            ThemeManager.saveAppearance();

            for (const win of WINDOW_REGISTRY.getAll())
            {
                win.saveLayout();
            }
        }

        panel.window.close();
    }

    decline.addEventListener('click', () => applyChoice(false));
    allow.addEventListener('click', () => applyChoice(true));

    help.focus({ preventScroll: true });
}