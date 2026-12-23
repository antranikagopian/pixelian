/**
 * Card module descriptor.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* IMPORTS */

import * as config from './config.js';
import { initCard } from './main.js';

/* PUBLIC API */

export default
{
    name: 'card',
    config,

    /**
     * Card initialization with resolved data and mount options.
     *
     * @param {Object} moduleData - Module data by file path.
     * @param {Object} [mount] - Mount options.
     * @param {string} [mount.target] - Mount selector.
     * @param {string} [mount.position] - Mount position.
     * @returns {Promise<void>}
     */
    init: async (moduleData, mount = {}) =>
    {
        await initCard({
            target: mount.target || '#module',
            position: mount.position || 'first',
            data: moduleData?.['/data/card.json']
        });
    }
};