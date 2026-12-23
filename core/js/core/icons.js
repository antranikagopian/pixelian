/**
 * Shared SVG icons and named icon rendering.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* BRANDING */

export const ICON_PIXEL = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M2.5 2.5h11v11h-11z" fill="currentColor"/>
</svg>`;

export const ICON_ANTRANIK = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M7 4h2v2H7z M5 6h2v2H5z M9 6h2v2H9z M3 8h2v2H3z M11 8h2v2h-2z M1 10h2v2H1z M13 10h2v2h-2z" fill="currentColor"/>
</svg>`;

/* WINDOW CONTROLS */

export const ICON_HELP = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M4.5 4.8a3.5 3.5 0 1 1 5.6 2.8C8.6 8.7 8 9.2 8 10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
  <circle cx="8" cy="13.5" r="1.1" fill="currentColor"/>
</svg>`;

export const ICON_MINIMIZE = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M3 8h10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
</svg>`;

export const ICON_MAXIMIZE = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <rect x="3.5" y="3.5" width="9" height="9" fill="none" stroke="currentColor" stroke-width="1.3"/>
</svg>`;

export const ICON_RESTORE = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M8 2.5 13.5 8 8 13.5 2.5 8Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>
</svg>`;

export const ICON_CLOSE = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
</svg>`;

export const ICON_REFRESH = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M13.5 3v4h-4M13.2 7a5.5 5.5 0 1 0 .1 3" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

/* APPEARANCE */

export const ICON_PALETTE = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M8 1.5a6.5 6.5 0 0 0 0 13h.2a2 2 0 0 0 2-2c0-.57-.2-1.1-.46-1.59-.21-.4-.36-.75-.36-1.09 0-.65.47-1.12 1.12-1.12H12c1.86 0 3-1.15 3-2.8C15 3.46 12.04 1.5 8 1.5Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="4.1" cy="8.3" r=".8" fill="currentColor"/>
  <circle cx="5" cy="5.3" r=".8" fill="currentColor"/>
  <circle cx="8" cy="3.9" r=".8" fill="currentColor"/>
  <circle cx="11.2" cy="5.4" r=".8" fill="currentColor"/>
</svg>`;

export const ICON_MOON = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M6.39 2.22A6 6 0 1 0 13.78 9.61A5.5 5.5 0 0 1 6.39 2.22Z" fill="currentColor"/>
</svg>`;

export const ICON_SUN = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <circle cx="8" cy="8" r="2.8" fill="currentColor"/>
  <path d="M8 1v1.8M8 13.2V15M1 8h1.8M13.2 8H15M3.05 3.05l1.27 1.27M11.68 11.68l1.27 1.27M3.05 12.95l1.27-1.27M11.68 4.32l1.27-1.27" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
</svg>`;

export const ICON_CLOCK = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.4"/>
  <path d="M8 4.5V8l2.5 1.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

/* IDENTITY & WORK */

export const ICON_USER = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <circle cx="8" cy="5" r="2.5" fill="none" stroke="currentColor" stroke-width="1.2"/>
  <path d="M2.5 13.75c.2-2.65 2.3-4.25 5.5-4.25s5.3 1.6 5.5 4.25" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
</svg>`;

export const ICON_BRIEFCASE = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <rect x="1.75" y="5" width="12.5" height="8.5" rx="1.3" fill="none" stroke="currentColor" stroke-width="1.2"/>
  <path d="M5.5 5V3.5A1.5 1.5 0 0 1 7 2h2a1.5 1.5 0 0 1 1.5 1.5V5M1.75 8.5c1.8 1.1 4 1.6 6.25 1.6s4.45-.5 6.25-1.6M8 9.2v1.8" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

/* COMMUNICATION & CONTENT */

export const ICON_ENVELOPE = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <rect x="1.75" y="3.5" width="12.5" height="9" rx="1.3" fill="none" stroke="currentColor" stroke-width="1.2"/>
  <path d="M2.2 4.4 8 8.6l5.8-4.2" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export const ICON_GLOBE = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.2"/>
  <path d="M2 8h12M8 2c-1.7 1.6-2.6 3.6-2.6 6s.9 4.4 2.6 6M8 2c1.7 1.6 2.6 3.6 2.6 6s-.9 4.4-2.6 6" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export const ICON_NEWSPAPER = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <rect x="1.5" y="4" width="13" height="9" rx="0.5" fill="none" stroke="currentColor" stroke-width="1.3"/>
  <rect x="3.5" y="6" width="4" height="3.2" fill="currentColor" opacity="0.5"/>
  <path d="M9 6h3M9 8h3M9 10h3M3.5 11h8.5" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/>
</svg>`;

export const ICON_PHONE = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="m3 1.5 3.2 3.2-1.7 2.2a11 11 0 0 0 4.6 4.6l2.2-1.7 3.2 3.2-1.5 1.5C8 16 0 8 1.5 3Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export const ICON_LOCATION = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M8 15s5.5-5.5 5.5-8.5a5.5 5.5 0 0 0-11 0C2.5 9.5 8 15 8 15Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="8" cy="6.5" r="2" fill="none" stroke="currentColor" stroke-width="1.2"/>
</svg>`;

export const ICON_LINK = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="m6 5 2.5-2.5a3.5 3.5 0 0 1 5 5L11 10M5 6l-2.5 2.5a3.5 3.5 0 0 0 5 5L10 11M5.5 10.5l5-5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export const ICON_COPY = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <rect x="5" y="5" width="9" height="9" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.2"/>
  <path d="M11 3V2H2V11H3" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export const ICON_CHECK = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="m3 8 3.5 3.5L13 5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export const ICON_LIST = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M2 4h1M2 8h1M2 12h1M6 4h8M6 8h8M6 12h8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
</svg>`;

export const ICON_CALENDAR = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <rect x="1.5" y="3" width="13" height="11.5" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.2"/>
  <path d="M5 1.5v3M11 1.5v3M1.5 6.5h13" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
  <path d="M4.5 9h1M7.5 9h1M10.5 9h1M4.5 12h1M7.5 12h1M10.5 12h1" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
</svg>`;

/* CRYPTO ICONS */

export const ICON_CRYPTO = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.2"/>
  <path d="M8 4 12 8 8 12 4 8Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>
</svg>`;

export const ICON_SOLANA = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M4 2.5h10l-2.5 2.8h-10ZM1.5 6.6h10L14 9.4H4ZM4 10.7h10l-2.5 2.8h-10Z" fill="currentColor"/>
</svg>`;

export const ICON_ETHEREUM = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M8 0.8 3.5 8.2 8 10.8 12.5 8.2Z" fill="currentColor" opacity=".75"/>
  <path d="M8 0.8 12.5 8.2 8 10.8Z" fill="currentColor"/>
  <path d="M3.5 9.3 8 15.2 12.5 9.3 8 12Z" fill="currentColor"/>
</svg>`;

/* SOCIAL ICONS */

export const ICON_BEHANCE = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M1.5 3.5v9H5c2 0 3-1 3-2.5S7 7.7 5 7.7H1.5m0-4.2H5c1.5 0 2.3.8 2.3 2.1S6.5 7.7 5 7.7M10 4h4M14.5 9H9.3c0 2.5 1 3.5 2.7 3.5 1.2 0 2-.5 2.5-1.2M9.3 9c0-1.7 1-2.8 2.7-2.8S14.5 7.3 14.5 9Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export const ICON_BITBUCKET = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M1.5 2h13l-2 12h-9Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>
  <path d="M5.5 5.5h5l-.8 5h-3.4Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>
</svg>`;

export const ICON_BLUESKY = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M8 7C6.5 4.8 3.5 1.5 1.8 2.2.5 2.8 1.2 7 2 8.4c.8 1.4 2.5 1.6 4 1.3-2.4.4-3.5 1.5-2.5 3 1.1 1.8 3.6.3 4.5-2.1.9 2.4 3.4 3.9 4.5 2.1 1-1.5-.1-2.6-2.5-3 1.5.3 3.2.1 4-1.3.8-1.4 1.5-5.6.2-6.2C12.5 1.5 9.5 4.8 8 7Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>
</svg>`;

export const ICON_CODEPEN = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="m8 1 6.5 4.5v5L8 15l-6.5-4.5v-5ZM8 1v5M8 10v5M1.5 5.5 8 10l6.5-4.5M1.5 10.5 8 6l6.5 4.5" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export const ICON_DEV = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <rect x="1" y="2" width="14" height="12" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.2"/>
  <path d="M3 5.5v5h1.2c1.2 0 1.6-.8 1.6-2.5s-.4-2.5-1.6-2.5ZM9.5 5.5H7.2v5h2.3M7.2 8H9M10.7 5.5l1.4 5 1.4-5" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export const ICON_DISCORD = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M5.5 3.5 4.8 2.5 2.8 3.3C1.5 5.5 1 8 1.5 10.8L4.5 12.5l1-1.7M10.5 3.5l.7-1 2 .8c1.3 2.2 1.8 4.7 1.3 7.5l-3 1.7-1-1.7M4.5 4a10 10 0 0 1 7 0M4 10a9 9 0 0 0 8 0" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
  <ellipse cx="5.5" cy="7.5" rx="1" ry="1.2" fill="currentColor"/>
  <ellipse cx="10.5" cy="7.5" rx="1" ry="1.2" fill="currentColor"/>
</svg>`;

export const ICON_DRIBBBLE = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.2"/>
  <path d="M5 2.3c3.2 3 5.5 7.2 6.5 11.2M1.8 6.5c4.5.5 8.6-1 11-3M3.3 12.5c3-4 7-5 11.1-3.5" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
</svg>`;

export const ICON_FACEBOOK = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.2"/>
  <path d="M9 14.5V8.8h2l.4-2H9V5.5c0-.7.3-1 1-1h1.4V2.7H9.7C7.8 2.7 7 3.8 7 5.5v1.3H5.3v2H7v5.7" fill="currentColor"/>
</svg>`;

export const ICON_GITHUB = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M5.5 14v-2.5C3 11.2 2 9.9 2 7.8c0-1.1.4-2 1.1-2.7-.2-.8-.1-1.7.2-2.5 1.1 0 2 .5 2.8 1.1a8 8 0 0 1 3.8 0c.8-.6 1.7-1.1 2.8-1.1.3.8.4 1.7.2 2.5.7.7 1.1 1.6 1.1 2.7 0 2.1-1 3.4-3.5 3.7V14M5.5 12.5c-2.8.7-2.5-2.2-4-2.2" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export const ICON_GITLAB = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M1 7.5 3.3 1.5l2.2 6h5l2.2-6L15 7.5 8 14.5Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M1 7.5h4.5L8 14.5l2.5-7H15" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>
</svg>`;

export const ICON_INSTAGRAM = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <rect x="1.5" y="1.5" width="13" height="13" rx="3.5" fill="none" stroke="currentColor" stroke-width="1.2"/>
  <circle cx="8" cy="8" r="3" fill="none" stroke="currentColor" stroke-width="1.2"/>
  <circle cx="11.8" cy="4.2" r="0.9" fill="currentColor"/>
</svg>`;

export const ICON_LINKEDIN = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <rect x="1.5" y="1.5" width="13" height="13" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.2"/>
  <circle cx="4.8" cy="4.8" r=".9" fill="currentColor"/>
  <path d="M4.8 7.5V12M8 12V7.5M8 9.5c0-2.7 3.8-2.7 3.8 0V12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export const ICON_MASTODON = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M2 5c0-2.5 2-3.5 6-3.5s6 1 6 3.5v4.5c0 2-2.4 3-6 3H5c.5 1.2 2.2 1.5 5 1.1v1.2C5 15.5 2 13.8 2 10Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>
  <path d="M4.5 9V5.8c0-2 3.5-2 3.5 0V9m0-3.2c0-2 3.5-2 3.5 0V9" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export const ICON_MEDIUM = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <circle cx="4.8" cy="8" r="3.8" fill="currentColor"/>
  <ellipse cx="11" cy="8" rx="1.9" ry="3.8" fill="currentColor"/>
  <ellipse cx="14.3" cy="8" rx=".7" ry="3.5" fill="currentColor"/>
</svg>`;

export const ICON_MESSENGER = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M8 1.5c-3.8 0-6.5 2.6-6.5 6.2 0 1.8.8 3.3 2.1 4.4V15l2.5-1.5c.6.2 1.3.3 1.9.3 3.8 0 6.5-2.6 6.5-6.1S11.8 1.5 8 1.5Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>
  <path d="m3.8 9.5 3.6-4 2.1 2 2.7-1.8-3.6 4-2.1-2Z" fill="currentColor"/>
</svg>`;

export const ICON_PINTEREST = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.2"/>
  <path d="m5.8 14 2-8.5M6.8 9.5c.5 1.1 1.4 1.5 2.3 1.5 2 0 3-1.8 3-3.8 0-2.5-1.7-4-4.1-4-2.5 0-4.3 1.7-4.3 4 0 1.2.5 2 1.2 2.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export const ICON_REDDIT = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <ellipse cx="8" cy="9.5" rx="5.5" ry="3.8" fill="none" stroke="currentColor" stroke-width="1.2"/>
  <path d="M8 5.7 9 2l3.2.7M2.7 7.8C.5 6.5.2 10 2.5 10M13.3 7.8c2.2-1.3 2.5 2.2.2 2.2M5.5 11c1.5 1.2 3.5 1.2 5 0" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="13" cy="2.8" r="1.2" fill="none" stroke="currentColor" stroke-width="1.1"/>
  <circle cx="5.5" cy="9" r="0.8" fill="currentColor"/>
  <circle cx="10.5" cy="9" r="0.8" fill="currentColor"/>
</svg>`;

export const ICON_SIGNAL = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M3 11.5 1.5 14.5l3.5-1A6.5 6.5 0 1 0 3 11.5Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="1.7 1.3" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M4.5 10.5 4 12l2-.6A4.5 4.5 0 1 0 4.5 10.5Z" fill="currentColor"/>
</svg>`;

export const ICON_SNAPCHAT = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M8 1.5c-2.6 0-4 1.8-4 4.3v1.7L2.3 7c-.8-.2-1 .8-.4 1.3l1.8 1c-.4 1.2-1.4 2-2.7 2.5.3.9 1.5 1 2.5 1.1l.6 1 1.8-.3c.7.6 1.4.9 2.1.9s1.4-.3 2.1-.9l1.8.3.6-1c1-.1 2.2-.2 2.5-1.1-1.3-.5-2.3-1.3-2.7-2.5l1.8-1c.6-.5.4-1.5-.4-1.3l-1.7.5V5.8c0-2.5-1.4-4.3-4-4.3Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export const ICON_STACKOVERFLOW = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M2.5 10v4h11v-4M4.5 12h7M4.8 9.5l6.8 1M5.8 6.8l6.2 3M7.5 4.2l5.2 4.3M10 2l3.8 5.8" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export const ICON_STEAM = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <circle cx="10.8" cy="5.2" r="3.7" fill="none" stroke="currentColor" stroke-width="1.2"/>
  <circle cx="10.8" cy="5.2" r="2.1" fill="none" stroke="currentColor" stroke-width="1.1"/>
  <circle cx="5.2" cy="11.5" r="2.5" fill="none" stroke="currentColor" stroke-width="1.2"/>
  <path d="M7.7 3.5 3.5 9.7M12.5 8.4l-5 4.8M1 8.5l4.8 2.1a1.2 1.2 0 0 1-1 2.2L1 11.2" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export const ICON_TELEGRAM = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M1.5 7 14.5 2l-2.7 12-4.3-3.5-2.2 2 .4-4L12 4.5 4.8 8.8Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export const ICON_THREADS = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M13.5 5.5C13 2.7 11 1.5 8 1.5 4.1 1.5 2 4 2 8s2.1 6.5 6 6.5c3.3 0 5.5-1.8 5.5-4.2 0-2.5-2.3-3.7-5-3.7-2 0-3.2 1-3.2 2.4 0 1.3 1 2.2 2.5 2.2 2.2 0 3.3-1.8 3.3-4.2 0-2.1-1-3.3-3-3.3-1.2 0-2.1.5-2.7 1.2" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export const ICON_TIKTOK = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M8.5 1.5h2.2c.2 2.1 1.3 3.4 3.3 3.7v2.2c-1.3 0-2.4-.5-3.3-1.2v5c0 2.1-1.7 3.8-3.9 3.8s-4-1.7-4-3.8 1.8-3.8 4-3.8v2.2c-1 0-1.8.7-1.8 1.6s.8 1.6 1.8 1.6 1.7-.7 1.7-1.6Z" fill="currentColor"/>
</svg>`;

export const ICON_TWITCH = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M3 1.5h11.5v8L10 14H7l-2 1.5V14H1.5V5Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>
  <path d="M4.5 3.5v8H8v2l2-2 2.5-2.5V3.5ZM7 5v3.5M10 5v3.5" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/>
</svg>`;

export const ICON_KICK = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M2 1.25h4.5v3H8v-1.5h1.5v-1.5H14v4.5h-1.5v1.5H11v1.5h1.5v1.5H14v4.5H9.5v-1.5H8v-1.5H6.5v3H2Z" fill="currentColor"/>
</svg>`;

export const ICON_WHATSAPP = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M3 11.5 1.5 14.5l3.5-1A6.5 6.5 0 1 0 3 11.5Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>
  <path d="M5.3 4.5c-.7 0-1.2.7-1.2 1.5 0 2.7 3.2 5.8 5.8 5.8.8 0 1.6-.5 1.6-1.3l-2.4-1.2-.9 1C6.9 9.6 6 8.7 5.7 7.4l1-.8-1.4-2.1Z" fill="currentColor"/>
</svg>`;

export const ICON_X = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M2.5 2h3.3l7.7 12h-3.3Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>
  <path d="M13.5 2 8.8 7.4M7 9.5 2.5 14" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
</svg>`;

export const ICON_YOUTUBE = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <rect x="1" y="3" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.2"/>
  <path d="m6.3 5.5 4.5 2.5-4.5 2.5Z" fill="currentColor"/>
</svg>`;

/* SYSTEM & UTILITIES */

export const ICON_SYSTEM = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <rect x="4" y="4" width="8" height="8" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.2"/>
  <rect x="6.5" y="6.5" width="3" height="3" rx=".5" fill="none" stroke="currentColor" stroke-width="1.2"/>
  <path d="M6 2v2m4-2v2M6 12v2m4-2v2M2 6h2m-2 4h2m8-4h2m-2 4h2" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
</svg>`;

export const ICON_COG = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M8 1l1 2.2 2.4-.3.3 2.4L14 6l-1.4 2 1.4 2-2.3.6-.3 2.4-2.4-.3L8 15l-1-2.3-2.4.3-.3-2.4L2 10l1.4-2L2 6l2.3-.6.3-2.4L7 3.3 8 1z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>
  <circle cx="8" cy="8" r="2" fill="none" stroke="currentColor" stroke-width="1.3"/>
</svg>`;

export const ICON_TERMINAL = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <rect x="1.5" y="2.5" width="13" height="11" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.2"/>
  <path d="m4.5 6 2.5 2-2.5 2M8.5 10.5h3" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export const ICON_WARNING = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M8 2 15 14H1Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>
  <path d="M8 6v3.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
  <circle cx="8" cy="11.75" r=".75" fill="currentColor"/>
</svg>`;

/* NAVIGATION */

export const ICON_ARROW_UP = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M8 13V3M3.5 7.5L8 3l4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export const ICON_ARROW_RIGHT = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M3 8h10M8.5 3.5L13 8l-4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export const ICON_ARROW_DOWN = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M8 3v10M3.5 8.5L8 13l4.5-4.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export const ICON_ARROW_LEFT = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M13 8H3M7.5 3.5L3 8l4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export const ICON_CHEVRON_LEFT = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="m10 3-5 5 5 5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export const ICON_CHEVRON_RIGHT = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="m6 3 5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

/* PLAYBACK */

export const ICON_PLAY = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M5 3v10l8-5z" fill="currentColor"/>
</svg>`;

export const ICON_PAUSE = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M4 3h3v10H4z M9 3h3v10H9z" fill="currentColor"/>
</svg>`;

/* TECHNOLOGY */

export const ICON_SERVER = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <rect x="1.5" y="1.5" width="13" height="5" rx="1" fill="none" stroke="currentColor" stroke-width="1.2"/>
  <rect x="1.5" y="9.5" width="13" height="5" rx="1" fill="none" stroke="currentColor" stroke-width="1.2"/>
  <circle cx="4" cy="4" r=".75" fill="currentColor"/>
  <circle cx="4" cy="12" r=".75" fill="currentColor"/>
  <path d="M7 4h5M7 12h5" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
</svg>`;

export const ICON_MONITOR = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <rect x="1.5" y="1.5" width="13" height="10" rx="1" fill="none" stroke="currentColor" stroke-width="1.2"/>
  <path d="M8 11.5v3M5 14.5h6M6 4.5 4 6.5l2 2m4-4 2 2-2 2" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export const ICON_GAMEPAD = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M5 4h6c2 0 2.8 1.5 3.3 4.5l.4 2.5c.4 2-1.3 2.8-2.5 1.5L10 10H6l-2.2 2.5C2.6 13.8.9 13 1.3 11l.4-2.5C2.2 5.5 3 4 5 4Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>
  <path d="M5 5.5v4M3 7.5h4" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
  <circle cx="10.5" cy="6.5" r=".8" fill="currentColor"/>
  <circle cx="12" cy="8.5" r=".8" fill="currentColor"/>
</svg>`;

export const ICON_GIT_BRANCH = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <circle cx="4" cy="3" r="1.75" fill="none" stroke="currentColor" stroke-width="1.2"/>
  <circle cx="4" cy="13" r="1.75" fill="none" stroke="currentColor" stroke-width="1.2"/>
  <circle cx="12" cy="3" r="1.75" fill="none" stroke="currentColor" stroke-width="1.2"/>
  <path d="M4 4.75v6.5m8-6.5C12 9 4 6 4 11.25" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
</svg>`;

export const ICON_LINUX = `<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
  <path d="M5 6V4a3 3 0 0 1 6 0v2l2 4-1 2 2 2H9l-1-1-1 1H2l2-2-1-2Z" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/>
  <ellipse cx="8" cy="9.5" rx="2.8" ry="3.3" fill="currentColor" opacity=".3"/>
  <circle cx="7" cy="4" r=".55" fill="currentColor"/>
  <circle cx="9" cy="4" r=".55" fill="currentColor"/>
  <path d="m6.5 5.5 1.5 1 1.5-1" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

/* ICON MAP */

const ICONS = Object.freeze({
    // Branding
    pixel: ICON_PIXEL,
    antranik: ICON_ANTRANIK,

    // Window controls
    help: ICON_HELP,
    minimize: ICON_MINIMIZE,
    maximize: ICON_MAXIMIZE,
    restore: ICON_RESTORE,
    close: ICON_CLOSE,
    refresh: ICON_REFRESH,

    // Appearance
    palette: ICON_PALETTE,
    moon: ICON_MOON,
    sun: ICON_SUN,
    clock: ICON_CLOCK,

    // Identity & work
    user: ICON_USER,
    briefcase: ICON_BRIEFCASE,

    // Communication & content
    envelope: ICON_ENVELOPE,
    globe: ICON_GLOBE,
    newspaper: ICON_NEWSPAPER,
    phone: ICON_PHONE,
    location: ICON_LOCATION,
    link: ICON_LINK,
    copy: ICON_COPY,
    check: ICON_CHECK,
    list: ICON_LIST,
    calendar: ICON_CALENDAR,

    // Crypto icons
    crypto: ICON_CRYPTO,
    solana: ICON_SOLANA,
    ethereum: ICON_ETHEREUM,

    // Social icons
    behance: ICON_BEHANCE,
    bitbucket: ICON_BITBUCKET,
    bluesky: ICON_BLUESKY,
    codepen: ICON_CODEPEN,
    dev: ICON_DEV,
    discord: ICON_DISCORD,
    dribbble: ICON_DRIBBBLE,
    facebook: ICON_FACEBOOK,
    github: ICON_GITHUB,
    gitlab: ICON_GITLAB,
    instagram: ICON_INSTAGRAM,
    linkedin: ICON_LINKEDIN,
    mastodon: ICON_MASTODON,
    medium: ICON_MEDIUM,
    messenger: ICON_MESSENGER,
    pinterest: ICON_PINTEREST,
    reddit: ICON_REDDIT,
    signal: ICON_SIGNAL,
    snapchat: ICON_SNAPCHAT,
    stackoverflow: ICON_STACKOVERFLOW,
    steam: ICON_STEAM,
    telegram: ICON_TELEGRAM,
    threads: ICON_THREADS,
    tiktok: ICON_TIKTOK,
    twitch: ICON_TWITCH,
    kick: ICON_KICK,
    whatsapp: ICON_WHATSAPP,
    x: ICON_X,
    youtube: ICON_YOUTUBE,

    // Aliases
    'dev-to': ICON_DEV,
    'stack-overflow': ICON_STACKOVERFLOW,
    'x-twitter': ICON_X,
    twitter: ICON_X,
    email: ICON_ENVELOPE,
    website: ICON_GLOBE,
    'map-pin': ICON_LOCATION,

    // System & utilities
    system: ICON_SYSTEM,
    cog: ICON_COG,
    terminal: ICON_TERMINAL,
    warning: ICON_WARNING,

    // Technology
    server: ICON_SERVER,
    monitor: ICON_MONITOR,
    gamepad: ICON_GAMEPAD,
    'git-branch': ICON_GIT_BRANCH,
    linux: ICON_LINUX,

    // Navigation
    'arrow-up': ICON_ARROW_UP,
    'arrow-right': ICON_ARROW_RIGHT,
    'arrow-down': ICON_ARROW_DOWN,
    'arrow-left': ICON_ARROW_LEFT,
    'chevron-left': ICON_CHEVRON_LEFT,
    'chevron-right': ICON_CHEVRON_RIGHT,

    // Playback
    play: ICON_PLAY,
    pause: ICON_PAUSE
});

/* PUBLIC API */

/**
 * Named icon with a pixel fallback.
 *
 * Only SVG definitions from the internal icon map are inserted
 * as markup. Unknown names render the pixel icon.
 *
 * @param {HTMLElement} element - Icon container.
 * @param {string} name - Core icon name.
 * @returns {void}
 */
export function renderIcon(element, name)
{
    const value = typeof name === 'string' ? name : '';

    element.innerHTML = Object.hasOwn(ICONS, value) ? ICONS[value] : ICON_PIXEL;
}