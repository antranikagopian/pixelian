/**
 * Window taskbar with grouped entries, lifecycle controls,
 * horizontal scrolling, and widget placement.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* IMPORTS */

import { EVENTS } from './events.js';
import { WINDOW_REGISTRY } from './window.js';
import { renderIcon } from './icons.js';

/* HELPERS */

/**
 * Taskbar dependency validation.
 *
 * @throws {Error} When the event bus or registry is unavailable.
 */
function assertDependencies()
{
    if (typeof EVENTS?.on !== 'function')
    {
        throw new Error('Taskbar: core/events.js is missing or does not export a working events bus.');
    }
    if (!WINDOW_REGISTRY || typeof WINDOW_REGISTRY.getAll !== 'function')
    {
        throw new Error('Taskbar: core/window.js does not export WINDOW_REGISTRY.');
    }
}

/* PUBLIC API */

export class TaskbarManager
{
    /**
     * @param {Object} [options]
     * @param {string|HTMLElement} [options.target='.taskbar'] - Mount target.
     * @param {string[]} [options.slotOrder=['buttons', 'widgets']] - Slot order.
     */
    constructor({ target = '.taskbar', slotOrder = ['buttons', 'widgets'] } = {})
    {
        assertDependencies();

        this._buttons = new Map();
        this._groups = new Map();
        this._activeGroup = null;
        this._groupSequence = 0;

        this._destroyed = false;
        this._eventUnsubs = [];
        this._entryControllers = new Map();
        this._listenerController = new AbortController();
        this._resizeObserver = null;
        this._focusFrame = null;

        this.container = document.createElement('div');
        this.container.id = 'taskbar';
        this.container.className = 'taskbar-container';
        this.container.setAttribute('role', 'group');
        this.container.setAttribute('aria-label', 'Windows and widgets');

        this.widgetSlot = document.createElement('div');
        this.widgetSlot.className = 'taskbar-slot taskbar-widgets';

        this.buttonSlot = document.createElement('div');
        this.buttonSlot.className = 'taskbar-slot taskbar-windows';
        this.buttonSlot.hidden = true;

        this._scrollViewport = document.createElement('div');
        this._scrollViewport.className = 'taskbar-scroll';
        this._scrollViewport.setAttribute('role', 'group');
        this._scrollViewport.setAttribute('aria-label', 'Windows');

        this._scrollBack = this._createScrollButton(-1);
        this._scrollForward = this._createScrollButton(1);

        this.buttonSlot.append(
            this._scrollBack,
            this._scrollViewport,
            this._scrollForward
        );

        const slotMap =
        {
            widgets: this.widgetSlot,
            buttons: this.buttonSlot
        };
        for (const name of slotOrder)
        {
            if (slotMap[name])
            {
                this.container.appendChild(slotMap[name]);
                delete slotMap[name];
            }
        }
        for (const el of Object.values(slotMap))
        {
            this.container.appendChild(el);
        }

        const mount = typeof target === 'string' ? document.querySelector(target) : target;
        (mount || document.body).appendChild(this.container);

        this._syncWithRegistry();
        this._subscribe();
        this._updateVisibility();
        this._bindScrolling();
        this._bindGroups();
        this._syncFocus();
    }

    /**
     * Taskbar teardown.
     *
     * Removes event subscriptions, control listeners, resize
     * monitoring, pending animation frames, and the container.
     * Registered windows and externally owned widgets are not
     * destroyed.
     *
     * Safe to call repeatedly.
     *
     * @returns {void}
     */
    destroy()
    {
        if (this._destroyed) return;

        this._destroyed = true;

        for (const off of this._eventUnsubs.splice(0))
        {
            off();
        }

        if (this._focusFrame !== null)
        {
            cancelAnimationFrame(this._focusFrame);
            this._focusFrame = null;
        }

        this._resizeObserver?.disconnect();
        this._resizeObserver = null;
        this._listenerController.abort();

        for (const controller of this._entryControllers.values())
        {
            controller.abort();
        }

        for (const group of this._groups.values())
        {
            group.controller.abort();
            group.popup.remove();
        }

        this._groups.clear();
        this._activeGroup = null;
        this._entryControllers.clear();
        this._buttons.clear();

        this._scrollViewport.replaceChildren();
        this.container.remove();
    }

    /** 
     * Existing taskbar windows. 
     */
    _syncWithRegistry()
    {
        for (const win of WINDOW_REGISTRY.getAll())
        {
            if (!win.showInTaskbar) continue;
            if (!win.isVisible && !win.isMinimized && !win.persistInTaskbar) continue;
            this._createButton(win);
            if (win.isMinimized) this._setButtonState(win.id, 'minimized');
            else if (!win.isVisible) this._setButtonState(win.id, 'closed');
        }
    }

    /**
     * Window lifecycle subscriptions retained for teardown.
     */
    _subscribe()
    {
        const on = (event, handler) =>
        {
            this._eventUnsubs.push(EVENTS.on(event, handler));
        };

        on('window:opened', (info) =>
        {
            const win = WINDOW_REGISTRY.get(info.id);

            if (win?.showInTaskbar)
            {
                if (win.isMinimized)
                {
                    this._createButton(info);
                    this._setButtonState(info.id, 'minimized');
                }
                else if (win.isVisible || win.persistInTaskbar)
                {
                    this._createButton(info);

                    this._setButtonState(
                        info.id,
                        win.isVisible ? 'open' : 'closed'
                    );
                }
            }

            this._updateVisibility();

            if (this._focusFrame !== null)
            {
                cancelAnimationFrame(this._focusFrame);
            }

            this._focusFrame = requestAnimationFrame(() =>
            {
                this._focusFrame = null;

                if (!this._destroyed)
                {
                    this._syncFocus();
                }
            });
        });

        on('window:minimized', (info) =>
        {
            this._setButtonState(info.id, 'minimized');
        });

        on('window:restored', info =>
        {
            // Restored entries for non-persistent windows.
            if (!this._buttons.has(info.id) && info.showInTaskbar)
            {
                this._createButton(info);
                this._updateVisibility();
            }

            this._setButtonState(info.id, 'open');
            this._revealButton(this._buttons.get(info.id));
        });

        on('window:closed', (info) =>
        {
            if (info.persistInTaskbar)
            {
                this._setButtonState(info.id, 'closed');
            }
            else
            {
                this._removeButton(info.id);
            }
            this._updateVisibility();
        });

        on('window:destroyed', (info) =>
        {
            this._removeButton(info.id);
            this._updateVisibility();
        });

        on('window:focused', () =>
        {
            this._syncFocus();
        });

        on('window:renamed', info =>
        {
            const btn = this._buttons.get(info.id);
            if (!btn) return;
            const label = btn.querySelector('.taskbar-button-label');
            const icon = btn.querySelector('.taskbar-button-icon');
            const close = btn.closest('.taskbar-entry') ?.querySelector('.taskbar-close');

            if (label)
            {
                label.textContent = info.label || info.id;
                btn.title = label.textContent;
            }
            if (icon)
            {
                renderIcon(icon, info.icon || 'pixel');
            }
            if (close)
            {
                close.title = `Close ${btn.title}`;

                close.setAttribute(
                    'aria-label',
                    close.title
                );
            }
            this._updateOverflow();
        });
    }

    /** 
     * Independent window and close controls.
     */
    _createButton(info)
    {
        if (this._destroyed || this._buttons.has(info.id)) return;

        const controller = new AbortController();
        const signal = controller.signal;

        const entry = document.createElement('div');
        entry.className = 'taskbar-entry';

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'taskbar-button is-open';
        btn.dataset.windowId = info.id;
        btn.setAttribute('aria-pressed', 'true');

        const icon = document.createElement('span');
        icon.className = 'taskbar-button-icon';
        icon.setAttribute('aria-hidden', 'true');

        renderIcon(icon, info.icon || 'pixel');

        const label = document.createElement('span');
        label.className = 'taskbar-button-label';
        label.textContent = info.label || info.id;

        btn.title = label.textContent;

        btn.append(icon, label);

        btn.addEventListener('click', () =>
        {
            this._onButtonClick(info.id);
        }, { signal });

        const close = document.createElement('button');
        close.type = 'button';
        close.className = 'taskbar-close';
        close.title = `Close ${label.textContent}`;

        close.setAttribute('aria-label', close.title);

        renderIcon(close, 'close');

        close.addEventListener('click', () =>
        {
            const win = WINDOW_REGISTRY.get(info.id);

            if (!win || (!win.isVisible && !win.isMinimized))
            {
                return;
            }

            const hadFocus = document.activeElement === close;

            const next = entry.nextElementSibling
                ?.querySelector('.taskbar-button');

            const previous = entry.previousElementSibling
                ?.querySelector('.taskbar-button');

            win.close();

            if (hadFocus && (document.activeElement === document.body || document.activeElement === close))
            {
                const controls =
                [
                    btn,
                    next,
                    previous,
                    this._groupForButton(btn)?.button,
                    this._scrollViewport.querySelector('.taskbar-button'),
                    this.widgetSlot.querySelector('button:not([disabled])')
                ];
                const fallback = controls.find(control => control?.isConnected && !control.closest('[hidden]'));

                fallback?.focus({ preventScroll: true });
            }
        }, { signal });

        entry.append(btn, close);

        this._scrollViewport.appendChild(entry);

        this._buttons.set(info.id, btn);
        this._entryControllers.set(info.id, controller);

        if (info.taskbarGroup)
        {
            this._addGroupMember(info.taskbarGroup, btn);
        }

        this._updateVisibility();
        this._revealButton(btn);
    }

    /** 
     * Entry and listener cleanup.
     */
    _removeButton(id)
    {
        const btn = this._buttons.get(id);

        if (!btn) return;

        this._entryControllers.get(id)?.abort();
        this._entryControllers.delete(id);

        const group = this._groupForButton(btn);
        const hadFocus = btn.closest('.taskbar-entry')?.contains(document.activeElement);

        btn.closest('.taskbar-entry')?.remove();
        this._buttons.delete(id);

        if (group)
        {
            this._removeGroupMember(group, btn, hadFocus);
        }

        this._syncFocus();
    }

    /** 
     * Entry lifecycle, appearance, and close control.
     */
    _setButtonState(id, state)
    {
        const btn = this._buttons.get(id);

        if (!btn) return;

        btn.classList.remove(
            'is-open',
            'is-minimized',
            'is-closed',
            'is-focused'
        );

        btn.classList.add(`is-${state}`);

        btn.setAttribute(
            'aria-pressed',
            String(state === 'open')
        );

        const close = btn.closest('.taskbar-entry')
            ?.querySelector('.taskbar-close');

        if (close)
        {
            close.hidden = state === 'closed';
        }

        this._syncFocus();
        this._updateOverflow();
    }

    /** 
     * Foreground window state.
     */
    _syncFocus()
    {
        const front = WINDOW_REGISTRY.getFrontmost();

        for (const [id, btn] of this._buttons)
        {
            const focused = front?.id === id
                && btn.classList.contains('is-open');

            btn.classList.toggle('is-focused', focused);

            if (focused)
            {
                btn.setAttribute('aria-current', 'true');
            }
            else
            {
                btn.removeAttribute('aria-current');
            }
        }

        for (const group of this._groups.values())
        {
            this._syncGroupState(group);
        }
    }

    /**
     * Window activation, minimization, and restoration.
     * Grouped entries activate without minimizing.
     *
     * @param {string} id - Window identifier.
     */
    _onButtonClick(id)
    {
        const win = WINDOW_REGISTRY.get(id);
        if (!win) return;

        const group = this._groupForButton(this._buttons.get(id));
        const grouped = group?.members.size > 1;

        if (grouped)
        {
            this._closeGroup(true);
        }

        if (!win.isVisible)
        {
            win.restore();
        }
        else if (!grouped && win.canMinimize && WINDOW_REGISTRY.getFrontmost() === win)
        {
            win.minimize();
        }
        else
        {
            win.focus();
        }
    }

    /* GROUPS */

    /**
     * Resolve the group associated with a window button.
     *
     * @param {HTMLButtonElement} [button] - Window button.
     * @returns {Object|null} Associated group or null.
     */
    _groupForButton(button)
    {
        return this._groups.get(button?.dataset.taskbarGroup) || null;
    }

    /**
     * Group controls with a body-level popup to avoid clipping
     * and the taskbar's lower stacking context.
     *
     * @param {Object} info - Group descriptor.
     * @param {string} info.id - Group identifier.
     * @param {string} info.label - Group label.
     * @param {string} info.icon - Group icon.
     * @returns {Object} Taskbar group.
     */
    _createGroup(info)
    {
        const controller = new AbortController();
        const signal = controller.signal;

        const entry = document.createElement('div');
        entry.className = 'taskbar-entry core-taskbar-group';

        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'taskbar-button core-taskbar-group-button';
        button.setAttribute('aria-expanded', 'false');

        const icon = document.createElement('span');
        icon.className = 'taskbar-button-icon';
        icon.setAttribute('aria-hidden', 'true');
        renderIcon(icon, info.icon);

        const label = document.createElement('span');
        label.className = 'taskbar-button-label';
        label.textContent = info.label;

        const count = document.createElement('span');
        count.className = 'core-taskbar-group-count';
        count.setAttribute('aria-hidden', 'true');

        const indicator = document.createElement('span');
        indicator.className = 'core-taskbar-group-indicator';
        indicator.setAttribute('aria-hidden', 'true');

        button.append(icon, label, count, indicator);
        entry.append(button);

        const popup = document.createElement('div');
        popup.id = `${this.container.id}-group-${++this._groupSequence}`;
        popup.className = 'core-taskbar-group-popup';
        popup.setAttribute('role', 'group');
        popup.setAttribute('aria-label', `${info.label} windows`);
        popup.hidden = true;
        button.setAttribute('aria-controls', popup.id);

        const header = document.createElement('div');
        header.className = 'core-taskbar-group-header';

        const heading = document.createElement('div');
        heading.className = 'core-taskbar-group-heading';
        heading.setAttribute('aria-hidden', 'true');

        const closeAll = document.createElement('button');
        closeAll.type = 'button';
        closeAll.className = 'core-taskbar-group-close';
        closeAll.setAttribute('aria-label', `Close all ${info.label} windows`);

        const closeIcon = document.createElement('span');
        closeIcon.className = 'taskbar-button-icon';
        closeIcon.setAttribute('aria-hidden', 'true');

        renderIcon(closeIcon, 'close');

        closeAll.append(closeIcon, 'Close all');
        header.append(heading, closeAll);

        const list = document.createElement('div');
        list.className = 'core-taskbar-group-list';
        popup.append(header, list);

        const group =
        {
            id: info.id,
            label: info.label,
            controller,
            members: new Set(),
            entry,
            button,
            count,
            popup,
            heading,
            closeAll,
            list
        };

        button.addEventListener('click', () =>
        {
            if (this._activeGroup === group)
            {
                this._closeGroup(true);
            }
            else
            {
                this._openGroup(group);
            }
        }, { signal });

        closeAll.addEventListener('click', () =>
        {
            this._closeGroupWindows(group);
        }, { signal });

        this._groups.set(info.id, group);
        return group;
    }

    /**
     * Group membership and entry placement.
     * Preserve registration order and existing window controls.
     *
     * @param {Object} info - Group descriptor.
     * @param {HTMLButtonElement} button - Window button.
     */
    _addGroupMember(info, button)
    {
        const group = this._groups.get(info.id) || this._createGroup(info);
        button.dataset.taskbarGroup = info.id;
        group.members.add(button);

        if (group.members.size === 1) return;

        const entry = button.closest('.taskbar-entry');

        if (group.members.size === 2)
        {
            const first = group.members.values().next().value;
            const firstEntry = first.closest('.taskbar-entry');
            const hadFocus = firstEntry.contains(document.activeElement) || entry.contains(document.activeElement);

            firstEntry.before(group.entry);
            group.list.append(firstEntry, entry);
            document.body.append(group.popup);

            if (hadFocus)
            {
                group.button.focus({ preventScroll: true });
            }
        }
        else
        {
            group.list.append(entry);
        }

        this._syncGroupState(group);
        this._positionGroup();
    }

    /**
     * Group membership removal.
     * Restore the individual entry when one member remains.
     *
     * @param {Object} group - Taskbar group.
     * @param {HTMLButtonElement} button - Removed window button.
     * @param {boolean} hadFocus - Removed entry contained focus.
     */
    _removeGroupMember(group, button, hadFocus)
    {
        group.members.delete(button);

        if (group.members.size > 1)
        {
            this._syncGroupState(group);
            this._positionGroup();

            return;
        }

        const restoreFocus = hadFocus || group.entry.contains(document.activeElement) || group.popup.contains(document.activeElement);

        if (this._activeGroup === group)
        {
            this._closeGroup();
        }

        if (group.members.size === 1)
        {
            const remaining = group.members.values().next().value;
            group.entry.before(remaining.closest('.taskbar-entry'));
            group.entry.remove();
            group.popup.remove();

            if (restoreFocus)
            {
                remaining.focus({ preventScroll: true });
            }
        }
        else
        {
            group.controller.abort();
            group.entry.remove();
            group.popup.remove();
            this._groups.delete(group.id);
        }
    }

    /**
     * Group closure with persistent taskbar entries retained.
     *
     * @param {Object} group - Taskbar group.
     */
    _closeGroupWindows(group)
    {
        // Snapshot IDs because closure changes group membership.
        const ids = [...group.members].map(button => button.dataset.windowId);

        this._closeGroup(true);

        for (const id of ids)
        {
            const win = WINDOW_REGISTRY.get(id);

            if (win && (win.isVisible || win.isMinimized))
            {
                win.close();
            }
        }

        if (this._destroyed) return;

        if (document.activeElement === document.body)
        {
            const remaining = this._groups.get(group.id);
            const fallback = remaining?.members.size > 1
                ? remaining.button
                : remaining?.members.values().next().value;

            const control = fallback
                || this._scrollViewport.querySelector('.taskbar-button')
                || this.widgetSlot.querySelector('button:not([disabled])');

            control?.focus({ preventScroll: true });
        }
    }

    /**
     * Group button state derived from individual window states.
     *
     * @param {Object} group - Taskbar group.
     */
    _syncGroupState(group)
    {
        const members = [...group.members];
        if (members.length < 2) return;

        const open = members.some(button => button.classList.contains('is-open'));
        const minimized = members.some(button => button.classList.contains('is-minimized'));
        const focused = members.some(button => button.classList.contains('is-focused'));

        group.closeAll.hidden = !open && !minimized;

        const state = open ? 'open' : minimized ? 'minimized' : 'closed';
        group.button.classList.remove('is-open', 'is-minimized', 'is-closed');
        group.button.classList.add(`is-${state}`);
        group.button.classList.toggle('is-focused', focused);

        if (focused)
        {
            group.button.setAttribute('aria-current', 'true');
        }
        else
        {
            group.button.removeAttribute('aria-current');
        }

        const label = `${group.label} (${members.length})`;
        group.count.textContent = String(members.length);
        group.heading.textContent = label;
        group.button.title = label;
        group.button.setAttribute('aria-label', `${group.label}, ${members.length} windows`);
    }

    /**
     * Group popup activation.
     * Focus the foreground member or the first registered member.
     *
     * @param {Object} group - Taskbar group.
     */
    _openGroup(group)
    {
        this._closeGroup();
        this._activeGroup = group;
        group.button.setAttribute('aria-expanded', 'true');
        group.button.classList.add('is-expanded');
        group.popup.hidden = false;

        this._revealButton(group.button);
        this._positionGroup();

        if (this._activeGroup !== group) return;

        const first = group.list.querySelector('.taskbar-button.is-focused') || group.members.values().next().value;
        first?.focus();
    }

    /**
     * Group popup dismissal.
     *
     * @param {boolean} [restoreFocus=false] - Focus group button.
     */
    _closeGroup(restoreFocus = false)
    {
        const group = this._activeGroup;
        if (!group) return;

        this._activeGroup = null;
        group.button.classList.remove('is-expanded');
        group.button.setAttribute('aria-expanded', 'false');
        group.popup.hidden = true;

        if (restoreFocus)
        {
            group.button.focus({ preventScroll: true });
        }
    }

    /**
     * Keep the popup within viewport bounds and above the taskbar
     * where possible. Close it when its anchor scrolls out of view.
     */
    _positionGroup()
    {
        const group = this._activeGroup;
        if (!group) return;

        const anchor = group.button.getBoundingClientRect();
        const strip = this._scrollViewport.getBoundingClientRect();
        const width = document.documentElement.clientWidth;
        const height = document.documentElement.clientHeight;

        if (anchor.right <= strip.left || anchor.left >= strip.right || anchor.bottom <= 0 || anchor.top >= height)
        {
            this._closeGroup();
            return;
        }

        const gap = parseFloat(getComputedStyle(document.documentElement).fontSize) * 0.5;
        const above = Math.max(0, anchor.top - gap * 2);
        const below = Math.max(0, height - anchor.bottom - gap * 2);
        const up = above >= below;

        const popup = group.popup;
        popup.style.setProperty('--core-taskbar-group-space', `${up ? above : below}px`);

        const left = anchor.left + (anchor.width - popup.offsetWidth) / 2;
        popup.style.left = `${Math.max(gap, Math.min(left, width - popup.offsetWidth - gap))}px`;
        popup.style.top = up ? 'auto' : `${anchor.bottom + gap}px`;
        popup.style.bottom = up ? `${height - anchor.top + gap}px` : 'auto';
    }

    /**
     * Group popup listeners.
     * Use the taskbar controller for cleanup during destruction.
     */
    _bindGroups()
    {
        const signal = this._listenerController.signal;

        /**
         * Dismiss the popup on pointer input or focus outside it.
         *
         * @param {Event} event - Pointer or focus event.
         */
        const dismissOutside = event =>
        {
            const group = this._activeGroup;
            if (!group || group.popup.contains(event.target) || group.button.contains(event.target)) return;

            this._closeGroup();
        };

        document.addEventListener('pointerdown', dismissOutside, { signal });
        document.addEventListener('focusin', dismissOutside, { signal });
        document.addEventListener('keydown', event =>
        {
            if (event.defaultPrevented || !this._activeGroup) return;

            if (event.key === 'Escape')
            {
                event.preventDefault();
                this._closeGroup(true);
                return;
            }

            const group = this._activeGroup;
            if (event.key !== 'Tab' || !group.popup.contains(document.activeElement)) return;

            const controls = group.popup.querySelectorAll('button:not([hidden]):not([disabled])');
            const boundary = event.shiftKey ? controls[0] : controls[controls.length - 1];

            if (document.activeElement === boundary)
            {
                event.preventDefault();
                this._closeGroup(true);
            }
        }, { signal });

        window.addEventListener('resize', () => this._positionGroup(), { signal });
        window.addEventListener('scroll', () => this._positionGroup(), { capture: true, passive: true, signal });
    }

    /* SCROLLING */

    /**
     * Taskbar directional scroll control.
     *
     * @param {number} direction - Negative for backward scrolling.
     * @returns {HTMLButtonElement}
     */
    _createScrollButton(direction)
    {
        const button = document.createElement('button');

        const label = direction < 0
            ? 'Scroll windows backward'
            : 'Scroll windows forward';

        button.type = 'button';
        button.className = 'taskbar-scroll-button';
        button.title = label;
        button.hidden = true;
        button.setAttribute('aria-label', label);
        button.setAttribute('aria-disabled', 'true');

        renderIcon(
            button,
            direction < 0 ? 'chevron-left' : 'chevron-right'
        );

        button.addEventListener('click', () =>
        {
            if (button.getAttribute('aria-disabled') === 'true')
            {
                return;
            }

            this._scrollButtons(direction);
        }, {
            signal: this._listenerController.signal
        });

        return button;
    }

    /** 
     * Taskbar scroll, focus, and size listeners.
     * Register listeners with the taskbar's lifecycle signal. 
     */
    _bindScrolling()
    {
        const signal = this._listenerController.signal;

        this._scrollViewport.addEventListener('scroll', () =>
        {
            this._updateScrollButtons();
        }, {
            passive: true,
            signal
        });

        this._scrollViewport.addEventListener('focusin', event =>
        {
            const control = event.target.closest(
                '.taskbar-button, .taskbar-close'
            );

            if (control)
            {
                this._revealButton(control);
            }
        }, { signal });

        if (typeof ResizeObserver === 'function')
        {
            this._resizeObserver = new ResizeObserver(() =>
            {
                if (!this._destroyed)
                {
                    this._updateOverflow();
                }
            });

            this._resizeObserver.observe(this.buttonSlot);
            this._resizeObserver.observe(this.widgetSlot);
        }
        else
        {
            window.addEventListener('resize', () =>
            {
                this._updateOverflow();
            }, { signal });
        }

        this._updateOverflow();
    }

    /**
     * Overflow measurement excludes scroll controls to prevent
     * the controls from keeping themselves visible.
     */
    _updateOverflow()
    {
        if (this.buttonSlot.hidden) return;

        const viewport = this._scrollViewport;

        const overflowing =
            viewport.scrollWidth > this.buttonSlot.clientWidth + 1;

        const active = document.activeElement;
        const hadControlFocus = active === this._scrollBack
            || active === this._scrollForward;

        this._scrollBack.hidden = !overflowing;
        this._scrollForward.hidden = !overflowing;

        if (!overflowing)
        {
            viewport.scrollLeft = 0;

            if (hadControlFocus)
            {
                this._scrollViewport.querySelector('.taskbar-button')?.focus(
                {
                    preventScroll: true
                });
            }
        }

        this._updateScrollButtons();
        this._positionGroup();
    }

    /** 
     * Boundary control focus and activation.
     * Unavailable directions remain focusable but inactive. 
     */
    _updateScrollButtons()
    {
        const viewport = this._scrollViewport;
        const max = Math.max(
            0,
            viewport.scrollWidth - viewport.clientWidth
        );

        this._scrollBack.setAttribute(
            'aria-disabled',
            String(viewport.scrollLeft <= 1)
        );

        this._scrollForward.setAttribute(
            'aria-disabled',
            String(viewport.scrollLeft >= max - 1)
        );
    }

    /** 
     * Entry-aligned scrolling. 
     * Entry widths may differ according to their labels. 
     */
    _scrollButtons(direction)
    {
        const viewport = this._scrollViewport;
        const style = getComputedStyle(viewport);
        const bounds = viewport.getBoundingClientRect();

        const padding = parseFloat(style.paddingLeft) || 0;
        const origin = bounds.left
            + viewport.clientLeft
            + padding;

        const current = viewport.scrollLeft;

        const max = Math.max(
            0,
            viewport.scrollWidth - viewport.clientWidth
        );

        const positions = Array.from(
            viewport.children,
            entry => entry.getBoundingClientRect().left
                - origin
                + current
        );

        let target;

        if (direction > 0)
        {
            target = positions.find(
                position => position > current + 1
            ) ?? max;
        }
        else
        {
            target = positions.reverse().find(
                position => position < current - 1
            ) ?? 0;
        }

        viewport.scrollLeft = Math.max(
            0,
            Math.min(max, target)
        );

        this._updateScrollButtons();
    }

    /** 
     * Entry visibility within the viewport. 
     * Otherwise reveal the requested control independently. 
     */
    _revealButton(button)
    {
        const group = this._groupForButton(button);
        if (group?.members.size > 1)
        {
            button = group.button;
        }

        if (!button?.isConnected || this.buttonSlot.hidden)
        {
            return;
        }

        const entry = button.closest('.taskbar-entry');

        if (!entry) return;

        const viewport = this._scrollViewport;
        const bounds = viewport.getBoundingClientRect();
        const style = getComputedStyle(viewport);

        const left = bounds.left
            + viewport.clientLeft
            + (parseFloat(style.paddingLeft) || 0);

        const right = bounds.left
            + viewport.clientLeft
            + viewport.clientWidth
            - (parseFloat(style.paddingRight) || 0);

        const entryRect = entry.getBoundingClientRect();

        const rect = entryRect.width <= right - left
            ? entryRect
            : button.getBoundingClientRect();

        if (rect.width > right - left || rect.left < left)
        {
            viewport.scrollLeft += rect.left - left;
        }
        else if (rect.right > right)
        {
            viewport.scrollLeft += rect.right - right;
        }

        this._updateScrollButtons();
    }

    /** 
     * Empty slots and overflow.
     */
    _updateVisibility()
    {
        const visible = this._buttons.size > 0;

        this.buttonSlot.hidden = !visible;

        this.buttonSlot.classList.toggle(
            'taskbar-visible',
            visible
        );

        this._updateOverflow();
    }
}