/**
 * Core and module version registry with dependency
 * and primitive validation.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* CONSTANTS */

// Stable primitive identifiers.
const KNOWN_PRIMITIVES = new Set([
    'Panel',
    'Window',
    'TaskbarManager',
    'Events',
    'ThemeManager',
    'ThemeSelector',
    'ErrorDialog',
    'Api',
    'Sanitize',
    'Storage',
    'SSEClient',
    'TextRotator'
]);

/* STATE */

// Registered versions.
const _registry =
{
    core:
    {
        version: '',
        codeName: ''
    },
    modules: Object.create(null)
};

/* HELPERS */

/**
 * Parse a numeric version containing one to three components.
 *
 * Missing minor and patch components default to zero. Prerelease
 * and build metadata are not supported.
 *
 * @param {string} value - Version string.
 * @returns {number[]|null} Parsed components or null.
 */
function parseVersion(value)
{
    if (typeof value !== 'string' || !/^\d+(?:\.\d+){0,2}$/.test(value))
    {
        return null;
    }

    const [major, minor = 0, patch = 0] = value
        .split('.')
        .map(Number);

    const parts =
    [
        major,
        minor,
        patch
    ];

    return parts.every(Number.isSafeInteger) ? parts : null;
}

/* VERSIONING */

/**
 * Numeric version comparison.
 *
 * Missing minor and patch components default to zero.
 * Prerelease and build metadata are not supported.
 *
 * @param {string} actual - Installed version.
 * @param {string} required - Minimum version.
 * @returns {boolean} True when the minimum requirement is met
 *   or no minimum version is specified.
 */
export function versionSatisfies(actual, required)
{
    if (!required) return true;

    const a = parseVersion(actual);
    const r = parseVersion(required);

    if (!a || !r) return false;

    for (let i = 0; i < a.length; i++)
    {
        if (a[i] !== r[i]) return a[i] > r[i];
    }

    return true;
}

/* REGISTRATION */

/**
 * Core version registration.
 *
 * @param {string} version - Core version.
 * @param {string} codeName - Core code name.
 * @returns {void}
 */
export function registerCore(version, codeName)
{
    _registry.core.version = version;
    _registry.core.codeName = codeName;
}

/**
 * Module version and core requirement.
 *
 * @param {string} name - Module name.
 * @param {string} version - Module version.
 * @param {string} [requiresCore] - Minimum core version.
 * @returns {void}
 */
export function registerModule(name, version, requiresCore)
{
    _registry.modules[name] = {
        version,
        requiresCore
    };
}

/* REQUIREMENTS */

/**
 * Compatibility requirements.
 *
 * @param {string} name - Module name.
 * @param {string} version - Module version.
 * @param {string} [requiredCore] - Minimum core version.
 * @param {Object} [dependencies] - Module minimum versions.
 * @param {string[]} [requiredPrimitives] - Required primitives.
 * @returns {void}
 * @throws {Error} When a declared requirement is not satisfied.
 */
export function assertRequirements(name, version, requiredCore, dependencies = {}, requiredPrimitives = [])
{
    if (requiredCore && !versionSatisfies(_registry.core.version, requiredCore))
    {
        throw new Error(
            `Module "${name}" v${version} requires core v${requiredCore}, `
            + `but core is v${_registry.core.version}. `
            + 'Please upgrade the template core.'
        );
    }

    /* Peer validation before initialization */
    for (const [depName, minVersion] of Object.entries(dependencies))
    {
        const dep = _registry.modules[depName];

        if (!dep)
        {
            throw new Error(
                `Module "${name}" v${version} requires "${depName}", `
                + 'but it is not registered. '
                + 'Make sure it is loaded before this module.'
            );
        }

        if (!versionSatisfies(dep.version, minVersion))
        {
            throw new Error(
                `Module "${name}" v${version} requires `
                + `"${depName}" v${minVersion}, `
                + `but "${depName}" is v${dep.version}. `
                + `Please upgrade "${depName}".`
            );
        }
    }

    for (const primitive of requiredPrimitives)
    {
        if (!KNOWN_PRIMITIVES.has(primitive))
        {
            throw new Error(
                `Module "${name}" v${version} declares `
                + `unknown primitive "${primitive}". `
                + `Known primitives: ${[...KNOWN_PRIMITIVES].join(', ')}.`
            );
        }
    }
}

/* INSPECTION */

/**
 * Version information formats.
 *
 * @param {Object} [options]
 * @param {'object'|'array'} [options.format='object'] - Result type.
 * @param {boolean} [options.includeCore=true] - Include core info.
 * @param {boolean} [options.logToConsole=false] - Log the result.
 * @returns {Object|Array} Registered version information.
 */
export function getLoadedModules({ format = 'object', includeCore = true, logToConsole = false } = {})
{
    const coreInfo = includeCore
        ? {
            core:
            {
                version: _registry.core.version,
                codeName: _registry.core.codeName
            }
        }
        : {};

    const modulesInfo = Object.entries(_registry.modules)
        .map(([name, info]) => ({
            name,
            version: info.version,
            requiresCore: info.requiresCore
        }));

    let result;

    if (format === 'array')
    {
        result = includeCore
            ? [
                {
                    name: 'core',
                    version: _registry.core.version,
                    codeName: _registry.core.codeName
                },
                ...modulesInfo
            ]
            : modulesInfo;
    }
    else
    {
        result = {
            ...coreInfo,
            modules: Object.fromEntries(
                Object.entries(_registry.modules).map(([name, info]) => [
                    name,
                    {
                        version: info.version,
                        requiresCore: info.requiresCore
                    }
                ])
            )
        };
    }

    if (logToConsole)
    {
        console.group('Version Registry');

        if (includeCore)
        {
            console.log(`Core: ${_registry.core.version} (${_registry.core.codeName})`);
        }

        console.table(modulesInfo);
        console.groupEnd();
    }

    return result;
}