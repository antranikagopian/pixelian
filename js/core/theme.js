/**
 * Site and panel theme management, persistence, and selection.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* IMPORTS */

import { ICON_PALETTE, ICON_SUN, ICON_MOON } from './icons.js';
import { EVENTS } from './events.js';
import { canSaveAppearance, siteStorageKey } from './storage.js';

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

export class ThemeManager
{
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
     * Saved appearance.
     * 
     * @returns {void}
     */
    static saveAppearance()
    {
        writeTheme('siteTheme', ThemeManager.getCurrentSite());

        if (document.getElementById('module'))
        {
            writeTheme('panelTheme', ThemeManager.getCurrentPanel());
        }
    }

    /**
     * Initial theme from the DOM. The inline script already applied the 
     * correct site class, so this syncs localStorage and updates the widget UI. 
     * Panel theme is restored from localStorage.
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
 * ThemeSelector creates the theme-switching widget and inserts it
 * into a configurable container. The dropdown auto-adapts its position:
 * vertical opens upward when space below is insufficient, horizontal
 * stays within the viewport.
 */
export class ThemeSelector
{
    /**
     * @param {Object} [options]
     * @param {string|HTMLElement} [options.target='header'] CSS selector 
     *   or element to mount into.
     * @param {'first'|'last'} [options.position='first'] Insert as first
     *   or last child of the target.
     */
    constructor({ target = 'header', position = 'first' } = {})
    {
        this.container = null;
        this.trigger = null;
        this.optionsPanel = null;
        this.manager = null;
        this._isOpen = false;

        // Portal state. Populated while the dropdown is open.
        this._portalParent = null;
        this._portalNext = null;

        // Restore timer handle. Set by _close(), cancelled by _open().
        this._restoreTimer = null;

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
            <div id="themeOptions" class="theme-options" role="listbox" aria-label="Theme options">
                <div class="theme-group">
                    <span class="theme-group-title">Site</span>
                    <button class="theme-option" data-theme="site-dark" role="option" aria-selected="true">
                        <i aria-hidden="true">${ICON_MOON}</i> Dark
                    </button>
                    <button class="theme-option" data-theme="site-light" role="option" aria-selected="false">
                        <i aria-hidden="true">${ICON_SUN}</i> Light
                    </button>
                </div>
                <div class="theme-group">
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
     * Dropdown event listeners. 
     */
    _init()
    {
        if (!this.trigger || !this.optionsPanel) return;

        this.trigger.addEventListener('click', (e) =>
        {
            e.stopPropagation();
            this._toggle();
        });

        this.optionsPanel.addEventListener('click', (e) =>
        {
            const option = e.target.closest('.theme-option');
            if (option)
            {
                this.manager.handleSelection(option.dataset.theme);
                this._close();
            }
        });

        /** 
         * Click outside closes. Uses composedPath so the check works even though 
         * .theme-options may be portaled to <body>. Stored as an instance property 
         * so destroy() can remove it. 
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
         * Arrow navigation between options. Only fires when focus is inside the panel. 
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
         * ESC. Document-level, bubble phase. Fires after ErrorDialog's 
         * capture-phase handler, so an open error dialog always closes 
         * first. Stored as an instance property so destroy() can remove it. 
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
     * Open dropdown and portal placement. Reparents .theme-options to <body> with
     * fixed positioning so it escapes the taskbar's stacking context
     * and sits above all panels (z-index 5000).
     */
    _open()
    {
        const panel = this.optionsPanel;
        if (!panel) return;

        if (this._restoreTimer)
        {
            clearTimeout(this._restoreTimer);
            this._restoreTimer = null;
        }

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
     * Closed dropdown and portal restoration. After the closing transition, restores
     * .theme-options to its original DOM position inside the theme
     * selector so the widget stays self-contained when idle.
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
            this._restoreTimer = setTimeout(() =>
            {
                this._restoreTimer = null;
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
        left = Math.max(8, Math.min(left, vw - panelWidth - 8));

        panel.style.left = left + 'px';
        panel.style.right = 'auto';

        if (vertical === 'down')
        {
            panel.style.top = (triggerRect.bottom + 8) + 'px';
        }
        else
        {
            panel.style.top = Math.max(8, triggerRect.top - panelHeight - 8) + 'px';
        }
        panel.style.bottom = 'auto';
    }

    /**
     * Theme widget teardown.
     */
    destroy()
    {
        if (this._restoreTimer)
        {
            clearTimeout(this._restoreTimer);
            this._restoreTimer = null;
        }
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