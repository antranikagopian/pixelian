/**
 * Quote module descriptor.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* IMPORTS */

import * as config from './config.js';
import { initRegisteredQuote } from './main.js';
import { getLoadedModules } from '../../core/registry.js';
import { readInlineData, loadJSON } from '../../core/data.js';
import { resolvePanelOptions } from '../../core/panel.js';
/* PUBLIC API */

export default
{
    name: 'quote',
    config,

    /**
     * Initialize Quote with resolved data and mount options.
     *
     * @param {Object} moduleData - Data keyed by file URL.
     * @param {Object} [mount] - Mount options.
     * @returns {Promise<void>}
     */
    init: async (moduleData, mount = {}) =>
    {
        const data = moduleData?.['/data/quote.json'];
        const modules = getLoadedModules().modules;

        let delegatedPaths = null;

        if (Object.hasOwn(modules, 'terminal'))
        {
            const terminal = readInlineData('terminal')
                ?? await loadJSON('/data/terminal.json');

            const terminalPanel = resolvePanelOptions(
                { enabled: true },
                window.__SITE_DATA__?.panelDefaults,
                terminal,
                terminal?.panel
            );

            const paths = terminalPanel.enabled
                ? terminal?.deepLinks
                : null;

            if (paths?.pathEnabled !== false && Array.isArray(paths?.pathAllowed) && paths.pathAllowed.includes('quotes') && terminal?.commands?.quotes?.enabled !== false)
            {
                delegatedPaths = paths;
            }
        }

        await initRegisteredQuote(
        {
            target: mount.target || '#module',
            position: mount.position || 'first',
            data,
            delegatedPaths
        });
    }
};