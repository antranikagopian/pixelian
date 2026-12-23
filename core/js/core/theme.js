/**
 * Theme management, registration, persistence, and selection.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* IMPORTS */

import { ICON_PALETTE, ICON_SUN, ICON_MOON, renderIcon } from './icons.js';
import { EVENTS } from './events.js';
import { canSaveAppearance, siteStorageKey } from './storage.js';
import { clamp } from './utils.js';
import { TimerScope } from './timers.js';

/* STATE */

const _themeGroups = new Map();

/* HELPERS */

/**
 * Saved theme when appearance saving is enabled.
 *
 * @param {string} key - Theme storage key.
 * @returns {string|null} Saved theme or null.
 */
function readTheme(key)
{
    if (!canSaveAppearance()) return null;

    try
    {
        return localStorage.getItem(siteStorageKey(key));
    }
    catch
    {
        return null;
    }
}

/**
 * Theme persistence when appearance saving is enabled.
 *
 * @param {string} key - Theme storage key.
 * @param {string} value - Theme value.
 */
function writeTheme(key, value)
{
    if (!canSaveAppearance()) return;

    try
    {
        localStorage.setItem(siteStorageKey(key), value);
    }
    catch {}
}

/* PUBLIC API */

/**
 * Register an independent theme group with appearance persistence.
 *
 * @param {Object} config - Theme group configuration.
 * @param {string} config.id - Unique lowercase identifier.
 * @param {string} config.label - Group label.
 * @param {Object[]} config.options - Values, labels, and icon names.
 * @param {string} config.defaultValue - Initial theme value.
 * @param {Function} config.onChange - Apply the selected value.
 * @returns {Object} Selection and removal methods.
 * @throws {Error} If the group configuration is invalid or in use.
 */
export function registerThemeGroup({ id, label, options, defaultValue, onChange })
{
    if (typeof id !== 'string' || !/^[a-z][a-z0-9-]*$/.test(id) || ['site', 'panel'].includes(id) || _themeGroups.has(id))
    {
        throw new Error('Invalid or duplicate theme group identifier.');
    }

    if (typeof label !== 'string' || !label.trim() || typeof onChange !== 'function' || !Array.isArray(options) || !options.length)
    {
        throw new Error(`Invalid theme group configuration: ${id}`);
    }

    const values = new Set();

    for (const option of options)
    {
        if (!option || typeof option.value !== 'string' || !option.value || typeof option.label !== 'string' || !option.label.trim() || values.has(option.value))
        {
            throw new Error(`Invalid theme option: ${id}`);
        }

        values.add(option.value);
    }

    if (!values.has(defaultValue))
    {
        throw new Error(`Invalid default theme: ${id}`);
    }

    const key = `theme:${id}`;
    const saved = readTheme(key);

    const group =
    {
        id,
        label,
        options: options.map(option => ({ ...option })),
        value: values.has(saved) ? saved : defaultValue,

        /**
         * Apply and persist a registered theme value.
         *
         * @param {string} value - Selected value.
         * @returns {boolean} Whether the selection was applied.
         */
        set(value)
        {
            if (_themeGroups.get(id) !== group || !values.has(value))
            {
                return false;
            }

            onChange(value);
            group.value = value;

            writeTheme(key, value);
            EVENTS.emit('theme:groups');

            return true;
        }
    };

    onChange(group.value);
    _themeGroups.set(id, group);
    EVENTS.emit('theme:groups');

    return {
        set: value => group.set(value),

        /**
         * Remove the group without deleting saved preferences.
         */
        destroy()
        {
            if (_themeGroups.get(id) !== group) return;

            _themeGroups.delete(id);
            EVENTS.emit('theme:groups');
        }
    };
}

export class ThemeManager
{
    /**
     * Resolve theme controls and initialize active themes.
     */
    constructor()
    {
        this.body = document.body;
        this.moduleContainer = document.getElementById('module');
        this.siteOptions = document.querySelectorAll('[data-theme^="site-"]');
        this.panelOptions = document.querySelectorAll('[data-theme^="panel-"]');
        this._init();
    }

    /**
     * Current site theme. No manager instance is required.
     *
     * @returns {'dark'|'light'}
     */
    static getCurrentSite()
    {
        return document.body.classList.contains('site-light') ? 'light' : 'dark';
    }

    /**
     * Current panel theme. No manager instance is required.
     *
     * @returns {'dark'|'light'}
     */
    static getCurrentPanel()
    {
        const mod = document.getElementById('module');
        return mod?.classList.contains('panel-light') ? 'light' : 'dark';
    }

    /**
     * Save the current built-in and registered themes.
     */
    static saveAppearance()
    {
        writeTheme('siteTheme', ThemeManager.getCurrentSite());

        if (document.getElementById('module'))
        {
            writeTheme('panelTheme', ThemeManager.getCurrentPanel());
        }

        for (const group of _themeGroups.values())
        {
            writeTheme(`theme:${group.id}`, group.value);
        }
    }

    /**
     * Synchronize the site theme with the selector and restore the
     * panel theme when appearance saving is enabled.
     */
    _init()
    {
        const currentSite = ThemeManager.getCurrentSite();
        writeTheme('siteTheme', currentSite);
        this._updateSiteUI(currentSite);

        const savedPanel = readTheme('panelTheme') || 'dark';
        this._applyPanelTheme(savedPanel);
    }

    /**
     * Active site theme buttons.
     */
    _updateSiteUI(theme)
    {
        this.siteOptions.forEach(btn =>
        {
            const isActive = btn.dataset.theme === `site-${theme}`;
            btn.setAttribute('aria-selected', isActive);
            btn.classList.toggle('selected', isActive);
        });
    }

    /**
     * Site theme selection.
     */
    _applySiteTheme(theme)
    {
        this.body.classList.remove('site-dark', 'site-light');
        this.body.classList.add(theme === 'light' ? 'site-light' : 'site-dark');
        writeTheme('siteTheme', theme);
        this._updateSiteUI(theme);
    }

    /**
     * Panel theme selection.
     */
    _applyPanelTheme(theme)
    {
        if (this.moduleContainer)
        {
            this.moduleContainer.classList.remove('panel-dark', 'panel-light');
            this.moduleContainer.classList.add(theme === 'light' ? 'panel-light' : 'panel-dark');
        }
        writeTheme('panelTheme', theme);
        this.panelOptions.forEach(btn =>
        {
            const isActive = btn.dataset.theme === `panel-${theme}`;
            btn.setAttribute('aria-selected', isActive);
            btn.classList.toggle('selected', isActive);
        });
    }

    /**
     * Theme selection and module notifications.
     * Notify modules after an explicit panel theme selection,
     * even when the selected theme is already active.
     *
     * @param {string} datasetTheme - Selected theme identifier.
     * @returns {void}
     */
    handleSelection(datasetTheme)
    {
        if (datasetTheme.startsWith('site-'))
        {
            this._applySiteTheme(datasetTheme.replace('site-', ''));
        }
        else if (datasetTheme.startsWith('panel-'))
        {
            const theme = datasetTheme.replace('panel-', '');

            this._applyPanelTheme(theme);
            EVENTS.emit('theme:panel', { theme });
        }
    }
}

/**
 * Theme selector with configurable mounting and viewport-aware
 * dropdown positioning.
 */
export class ThemeSelector
{
    /**
     * Configure and mount the theme selector.
     *
     * @param {Object} [options]
     * @param {string|HTMLElement} [options.target='header']
     *   Mount selector or element.
     * @param {'first'|'last'} [options.position='first']
     *   Mount position within the target.
     */
    constructor({ target = 'header', position = 'first' } = {})
    {
        this.container = null;
        this.trigger = null;
        this.optionsPanel = null;
        this.manager = null;
        this._isOpen = false;
        this._offThemeGroups = null;

        // Portal state. Populated while the dropdown is open.
        this._portalParent = null;
        this._portalNext = null;

        this._timers = new TimerScope();

        // Document-level listener references.
        this._onOutsideClick = null;
        this._onEsc = null;

        const targetElement = typeof target === 'string'
            ? document.querySelector(target)
            : target;
        if (!targetElement)
        {
            console.warn(`ThemeSelector: target "${target}" not found. Widget will not be created.`);
            return;
        }

        if (getComputedStyle(targetElement).position === 'static')
        {
            targetElement.style.position = 'relative';
        }

        let widgetClass = '';
        const isInsideFooter = targetElement.closest('footer') !== null;
        if (isInsideFooter)
        {
            widgetClass = 'theme-footer';
        }
        else if (targetElement.tagName !== 'HEADER')
        {
            widgetClass = 'theme-inline';
        }

        const insertPosition = position === 'last' ? 'beforeend' : 'afterbegin';
        targetElement.insertAdjacentHTML(insertPosition, this._buildHTML(widgetClass));

        this.container = document.getElementById('themeSelector');
        this.trigger = document.getElementById('themeTrigger');
        this.optionsPanel = document.getElementById('themeOptions');
        this.manager = new ThemeManager();
        this._init();
    }

    /**
     * @returns {HTMLElement} Root widget element (#themeSelector).
     */
    get element()
    {
        return this.container;
    }

    /**
     * Theme selector markup.
     */
    _buildHTML(extraClass = '')
    {
        return `
        <div id="themeSelector" class="${extraClass}">
            <button id="themeTrigger" class="theme-trigger-btn" aria-label="Theme" title="Theme" aria-haspopup="listbox" aria-expanded="false">
                <i aria-hidden="true">${ICON_PALETTE}</i>
                <span class="theme-trigger-label">Theme</span>
            </button>
            <div id="themeOptions" class="theme-options" role="listbox" aria-label="Theme options" aria-multiselectable="true">
                <div class="theme-group" role="group" aria-label="Site">
                    <span class="theme-group-title">Site</span>
                    <button class="theme-option" data-theme="site-dark" role="option" aria-selected="true">
                        <i aria-hidden="true">${ICON_MOON}</i> Dark
                    </button>
                    <button class="theme-option" data-theme="site-light" role="option" aria-selected="false">
                        <i aria-hidden="true">${ICON_SUN}</i> Light
                    </button>
                </div>
                <div class="theme-group" role="group" aria-label="Panel">
                    <span class="theme-group-title">Panel</span>
                    <button class="theme-option" data-theme="panel-dark" role="option" aria-selected="true">
                        <i aria-hidden="true">${ICON_MOON}</i> Dark
                    </button>
                    <button class="theme-option" data-theme="panel-light" role="option" aria-selected="false">
                        <i aria-hidden="true">${ICON_SUN}</i> Light
                    </button>
                </div>
            </div>
        </div>`;
    }

    /**
     * Render registered groups and preserve keyboard focus.
     */
    _renderGroups()
    {
        const panel = this.optionsPanel;

        if (!panel) return;

        const focused = document.activeElement;
        const focusedGroup = focused?.dataset.themeGroup;
        const focusedValue = focused?.dataset.themeValue;
        const restoreFocus = panel.contains(focused) && focusedGroup;
        const scrollTop = panel.scrollTop;

        panel.querySelectorAll('[data-theme-group-container]').forEach(group => group.remove());

        for (const group of _themeGroups.values())
        {
            const container = document.createElement('div');
            container.className = 'theme-group';
            container.dataset.themeGroupContainer = group.id;
            container.setAttribute('role', 'group');
            container.setAttribute('aria-label', group.label);

            const title = document.createElement('span');
            title.className = 'theme-group-title';
            title.textContent = group.label;

            container.appendChild(title);

            for (const option of group.options)
            {
                const selected = option.value === group.value;
                const button = document.createElement('button');

                button.type = 'button';
                button.className = 'theme-option';
                button.dataset.themeGroup = group.id;
                button.dataset.themeValue = option.value;
                button.setAttribute('role', 'option');
                button.setAttribute('aria-selected', String(selected));
                button.classList.toggle('selected', selected);

                if (option.icon)
                {
                    const icon = document.createElement('i');
                    icon.setAttribute('aria-hidden', 'true');

                    renderIcon(icon, option.icon);

                    button.appendChild(icon);
                }

                button.append(document.createTextNode(option.label));
                container.appendChild(button);
            }

            panel.appendChild(container);
        }

        if (this._isOpen)
        {
            this._positionDropdown();
            panel.scrollTop = scrollTop;

            if (restoreFocus)
            {
                const next = Array.from(panel.querySelectorAll('[data-theme-group]')).find(button => button.dataset.themeGroup === focusedGroup && button.dataset.themeValue === focusedValue);

                (next || panel.querySelector('.theme-option'))?.focus();
            }
        }
    }

    /**
     * Dropdown event listeners.
     */
    _init()
    {
        if (!this.trigger || !this.optionsPanel) return;

        this._offThemeGroups = EVENTS.on('theme:groups', () => this._renderGroups());
        this._renderGroups();

        this.trigger.addEventListener('click', (e) =>
        {
            e.stopPropagation();
            this._toggle();
        });

        this.optionsPanel.addEventListener('click', (e) =>
        {
            const option = e.target.closest('.theme-option');

            if (!option) return;

            if (option.dataset.themeGroup)
            {
                const group = _themeGroups.get(option.dataset.themeGroup);

                group?.set(option.dataset.themeValue);
            }
            else if (option.dataset.theme)
            {
                this.manager.handleSelection(option.dataset.theme);
            }

            this._close();
            this.trigger.focus();
        });

        /**
         * Close on outside clicks, including when options are
         * mounted outside the selector.
         */
        this._onOutsideClick = (e) =>
        {
            if (!this._isOpen) return;
            const path = e.composedPath ? e.composedPath() : [];
            if (path.includes(this.container) || path.includes(this.optionsPanel)) return;
            this._close();
        };
        document.addEventListener('click', this._onOutsideClick);

        /**
         * Navigate options when focus is inside the dropdown.
         */
        this.optionsPanel.addEventListener('keydown', (e) =>
        {
            const items = Array.from(this.optionsPanel.querySelectorAll('.theme-option'));
            const current = document.activeElement;
            const index = items.indexOf(current);

            if (e.key === 'ArrowDown')
            {
                e.preventDefault();
                const next = items[index + 1] || items[0];
                next.focus();
            }
            else if (e.key === 'ArrowUp')
            {
                e.preventDefault();
                const prev = items[index - 1] || items[items.length - 1];
                prev.focus();
            }
        });

        /**
         * Handle Escape after the error dialog's capture handler.
         */
        this._onEsc = (e) =>
        {
            if (e.defaultPrevented) return;
            if (e.key !== 'Escape') return;
            if (!this._isOpen) return;
            e.preventDefault();
            this._close();
            this.trigger.focus();
        };
        document.addEventListener('keydown', this._onEsc);
    }

    /**
     * Dropdown visibility.
     */
    _toggle()
    {
        this._isOpen ? this._close() : this._open();
    }

    /**
     * Mount the open dropdown in body to escape the selector's
     * stacking context and position it within the viewport.
     */
    _open()
    {
        const panel = this.optionsPanel;
        if (!panel) return;

        this._timers.cancel('restore');

        if (panel.parentNode !== document.body)
        {
            this._portalParent = panel.parentNode;
            this._portalNext = panel.nextSibling;
            document.body.appendChild(panel);
        }
        panel.style.position = 'fixed';
        panel.style.zIndex = '5000';

        panel.style.display = 'block';
        panel.style.visibility = 'hidden';
        panel.style.opacity = '0';

        this._positionDropdown();

        panel.style.display = '';
        panel.style.visibility = '';
        panel.style.opacity = '';

        panel.classList.add('is-open');
        this.trigger.classList.add('is-active');
        this.trigger.setAttribute('aria-expanded', 'true');
        this._isOpen = true;

        const firstOption = panel.querySelector('.theme-option');
        if (firstOption) firstOption.focus();
    }

    /**
     * Restore the dropdown to the selector after closing.
     */
    _close()
    {
        const panel = this.optionsPanel;
        if (!panel) return;

        panel.classList.remove('is-open');
        this.trigger.classList.remove('is-active');
        this.trigger.setAttribute('aria-expanded', 'false');
        this._isOpen = false;

        if (this._portalParent)
        {
            const panelRef = panel;
            this._timers.timeout('restore', () =>
            {
                const parent = this._portalParent;
                const next = this._portalNext;
                this._portalParent = null;
                this._portalNext = null;

                if (panelRef.parentNode === document.body)
                {
                    parent.insertBefore(panelRef, next);

                    panelRef.classList.remove('drop-up', 'drop-down');
                    panelRef.style.position = '';
                    panelRef.style.zIndex = '';
                    panelRef.style.left = '';
                    panelRef.style.top = '';
                    panelRef.style.right = '';
                    panelRef.style.bottom = '';
                    panelRef.style.display = '';
                    panelRef.style.visibility = '';
                    panelRef.style.opacity = '';
                    panelRef.style.maxHeight = '';

                    void panelRef.offsetHeight;
                }
            }, 200);
        }
    }

    /**
     * Viewport-relative dropdown position
     */
    _positionDropdown()
    {
        const panel = this.optionsPanel;
        const trigger = this.trigger;
        panel.style.maxHeight = '';

        const triggerRect = trigger.getBoundingClientRect();
        const panelWidth = panel.offsetWidth;
        const panelHeight = panel.offsetHeight;
        const vw = window.innerWidth;
        const vh = window.innerHeight;

        const spaceBelow = vh - triggerRect.bottom;
        const spaceAbove = triggerRect.top;
        const vertical = (spaceBelow >= panelHeight || spaceBelow >= spaceAbove)
            ? 'down' : 'up';

        panel.classList.remove('drop-up', 'drop-down');
        panel.classList.add(vertical === 'up' ? 'drop-up' : 'drop-down');

        let left;
        const spaceLeft = triggerRect.left;
        const spaceRight = vw - triggerRect.right;

        if (spaceLeft >= panelWidth / 2 && spaceRight >= panelWidth / 2)
        {
            left = triggerRect.left + (triggerRect.width / 2) - (panelWidth / 2);
        }
        else if (spaceRight >= panelWidth)
        {
            left = triggerRect.left;
        }
        else if (spaceLeft >= panelWidth)
        {
            left = triggerRect.right - panelWidth;
        }
        else
        {
            left = vw - panelWidth;
        }
        left = clamp(left, 8, vw - panelWidth - 8);

        panel.style.left = left + 'px';
        panel.style.right = 'auto';

        const availableHeight = vertical === 'down' ? spaceBelow : spaceAbove;

        panel.style.maxHeight = `${Math.max(0, availableHeight - 16)}px`;

        if (vertical === 'down')
        {
            panel.style.top = `${triggerRect.bottom + 8}px`;
        }
        else
        {
            panel.style.top = `${Math.max(8, triggerRect.top - panel.offsetHeight - 8)}px`;
        }

        panel.style.bottom = 'auto';
    }

    /**
     * Theme widget teardown.
     */
    destroy()
    {
        this._offThemeGroups?.();
        this._offThemeGroups = null;

        this._timers.destroy();
        if (this.optionsPanel && this.optionsPanel.parentNode === document.body)
        {
            if (this._portalParent)
            {
                this._portalParent.insertBefore(this.optionsPanel, this._portalNext);
            }
            else
            {
                this.optionsPanel.remove();
            }
            this._portalParent = null;
            this._portalNext = null;
        }
        if (this._onOutsideClick)
        {
            document.removeEventListener('click', this._onOutsideClick);
            this._onOutsideClick = null;
        }
        if (this._onEsc)
        {
            document.removeEventListener('keydown', this._onEsc);
            this._onEsc = null;
        }
        if (this.container) this.container.remove();
    }
}