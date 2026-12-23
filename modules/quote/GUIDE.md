# Pixelian Quote guide

Quote displays locally configured quotations through the shared Pixelian panel and rotation components. Each instance maintains independent playback and navigation state.

## Documentation

| Topic                                                 | Covers                                                     |
| ----------------------------------------------------- | ---------------------------------------------------------- |
| [Configuration](#configuration)                       | Panel settings, display options, and defaults.             |
| [Positions](#positions)                               | Configurable interface placement and visibility.           |
| [Quotations](#quotations)                             | Quotation formats, attribution, and shared content.        |
| [Rotation](#rotation)                                 | Playback, navigation, timing, and collection browsing.     |
| [Presentation](#presentation)                         | Themes, CSS variables, and module-specific styles.         |
| [Accessibility](#accessibility)                       | Keyboard operation, announcements, and motion preferences. |
| [Public API and lifecycle](#public-api-and-lifecycle) | Initialization, independent instances, and cleanup.        |
| [Troubleshooting](#troubleshooting)                   | Configuration, presentation, and playback issues.          |

Other references: [LICENSE](LICENSE) - [CHANGELOG](CHANGELOG.md) - [Pixelian GUIDE](https://github.com/antranikagopian/pixelian/blob/main/GUIDE.md)

## Configuration

Edit `data/quote.json` to configure Quote. The defaults below are the component fallback values used when no applicable site or module overrides are provided.

### Panel

Quote resolves its panel configuration from component fallback defaults, site `panelDefaults`, and the `panel` object in `data/quote.json`.

Only properties that differ from the inherited configuration need to be specified.

| Property             | Type             | Default         | Behavior                                                                   |
| -------------------- | ---------------- | --------------- | -------------------------------------------------------------------------- |
| `enabled`            | Boolean          | `true`          | Mount the standalone quotation panel.                                      |
| `showFrame`          | Boolean          | `true`          | Display the shared panel surface, border, and shadow.                      |
| `showHeader`         | Boolean          | `false`         | Display the shared panel titlebar when the frame is enabled.               |
| `id`                 | String           | `"quote"`       | Unique window identifier.                                                  |
| `title`              | String           | `display.title` | Override the quotation heading.                                            |
| `icon`               | String           | `"pixel"`       | Titlebar and taskbar icon.                                                 |
| `label`              | String or `null` | Dynamic title   | Optional fixed taskbar label.                                              |
| `draggable`          | Boolean          | `false`         | Enable movable and resizable window behavior.                              |
| `showMinimize`       | Boolean          | `true`          | Display the minimize control.                                              |
| `showMaximize`       | Boolean          | `true`          | Display the maximize control.                                              |
| `showInTaskbar`      | Boolean          | `true`          | Display the window in the taskbar.                                         |
| `persistInTaskbar`   | Boolean          | `false`         | Retain the taskbar entry after closing the window when explicitly enabled. |
| `startClosed`        | Boolean          | `false`         | Initially close the configured quotation window.                           |
| `autoExpand`         | Boolean          | `true`          | Automatically adjust the window height to accommodate quotation content.   |
| `autoMaximizeMobile` | Boolean          | `true`          | Automatically maximize the window when opened on compact viewports.        |
| `zIndexBase`         | Integer          | `3000`          | Window stacking tier.                                                      |
| `minWidth`           | Integer          | `260`           | Minimum window width in pixels.                                            |
| `minHeight`          | Integer          | `80`            | Minimum window height in pixels.                                           |

Set `enabled` to `false` to keep Quote registered without mounting its standalone panel or starting standalone rotation. Other modules can still consume the quotation collection, and explicit managed window requests remain available.

Disabling `showFrame` retains the panel layout without its visible surface, border, shadow, and background blur.

Enabling `showHeader` moves the quotation heading into the shared titlebar. Collection browsing displays `Quotes` in place of the configured title. An explicitly configured `label` remains unchanged.

Movable window behavior requires an enabled frame and titlebar. Enable `draggable` together with `showFrame` and `showHeader` to attach shared window behavior, including movement, resizing, closing, and optional minimization and maximization.

Explicit managed window requests enable the required framed and movable presentation independently of the standalone panel configuration.

Closing or minimizing the window temporarily suspends quotation rotation. Restoring the window resumes playback when it was previously requested.

Taskbar activation restores a minimized window or brings a background window into focus.

Closing the window removes its taskbar entry by default. Reopening the managed window recreates its taskbar entry.

Window geometry follows Pixelian's shared appearance persistence policy. Closing a window resets its saved geometry according to the core window lifecycle. Quotation position and playback state are not persisted between page loads.

Keep window identifiers unique across the site. When taskbar visibility is disabled, a closed window requires another opening mechanism, such as the public window API or a supported Terminal command.

Automatic content expansion respects the available viewport bounds. Content exceeding the available height remains vertically scrollable. Maximized windows retain their shared viewport geometry.

### Display

| Property          | Type    | Default      | Behavior                                                                                                                     |
| ----------------- | ------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| `title`           | String  | `"Quote"`    | Default quotation heading when `panel.title` is omitted. An empty or whitespace-only string hides the heading.               |
| `showTitle`       | Boolean | `true`       | Displays the heading.                                                                                                        |
| `titlePosition`   | String  | `"top-left"` | Sets the heading position when the shared titlebar is disabled.                                                              |
| `showAuthor`      | Boolean | `true`       | Displays available inline author attribution.                                                                                |
| `showSource`      | Boolean | `false`      | Displays available inline source attribution.                                                                                |
| `showCounter`     | Boolean | `true`       | Displays the current position and collection size.                                                                           |
| `counterPosition` | String  | `"auto"`     | Sets the quotation counter position. Accepts `auto`, `titlebar`, `top-left`, `top-right`, `bottom-left`, and `bottom-right`. |
| `showTags`        | Boolean | `true`       | Displays available publication tags.                                                                                         |
| `showPublishedAt` | Boolean | `true`       | Displays the available publication date.                                                                                     |
| `showCopy`        | Boolean | `true`       | Displays the quotation clipboard action.                                                                                     |
| `showLink`        | Boolean | `true`       | Displays the available quotation permalink action.                                                                           |
| `showCollection`  | Boolean | `true`       | Displays the All quotes action for collections containing multiple quotations.                                               |
| `showControls`    | Boolean | `true`       | Displays previous and next controls.                                                                                         |

Use Boolean values for visibility settings rather than strings containing `"true"` or `"false"`.

When automatic rotation is enabled and the collection contains multiple quotations, the playback control remains available even if `showControls` is `false`.

Disable both `showControls` and `rotation.enabled` to remove all navigation and playback controls.

### Deep links

| Property in `deepLinks` | Type    | Default | Behavior                                                     |
| ----------------------- | ------- | ------- | ------------------------------------------------------------ |
| `pathEnabled`           | Boolean | `true`  | Enables standalone quotation paths and permalink generation. |
| `pathPrefix`            | String  | `""`    | Optional quotation path prefix.                              |

Route `/quotes`, `/quotes/<id>`, and `/quote/<id>` to Pixelian on the web server.

The `/quotes` path displays the collection. Both identifier paths select the matching quotation and pause playback.

Singular quotation paths normalize to `/quotes/<id>` without adding a browser history entry. The configured path prefix, query parameters, and URL fragment are preserved.

When Terminal is registered and configured to handle quotation paths, Quote uses Terminal's path configuration and leaves quotation path execution to Terminal. Otherwise, the standalone panel handles its own quotation paths.

The `showCollection` setting controls the visibility of the All quotes button. It does not disable direct collection paths.

Switching presentation modes and navigating between quotations do not change the browser URL.

## Positions

The content heading supports four content positions. The heading position is ignored when the titlebar is enabled.

The counter supports the same content positions, together with `auto` and `titlebar`. Both additional values place the counter beside the title in parentheses when the titlebar is enabled. Otherwise, the counter appears at the top-right content position.

Collection presentation displays the number of available quotations in the same counter location.

| Position       | Placement                           |
| -------------- | ----------------------------------- |
| `top-left`     | Above the quotation, aligned left.  |
| `top-right`    | Above the quotation, aligned right. |
| `bottom-left`  | Below the quotation, aligned left.  |
| `bottom-right` | Below the quotation, aligned right. |

Multiple elements can occupy the same position. Elements wrap when the available width is insufficient.

Use the corresponding visibility property to hide an element. Empty slots and layout rows are hidden.

Invalid position values fall back to their documented defaults.

Author and source attribution remain part of the quotation content and do not use configurable positions.

Publication tags appear below the quotation, following a `Tags:` label. The publication date includes a visible `Published:` label and aligns to the right.

Copy, Link, and All quotes occupy the left side of the footer. Previous, next, and playback controls occupy the right side. The footer wraps when the available width is insufficient.

## Quotations

The `quotes` array accepts strings and objects.

```json
{
    "quotes":
    [
        "Keep building, one pixel at a time.",
        {
            "id": "rewarding-problems",
            "text": "The most rewarding problems are the ones without obvious answers.",
            "author": "Antranik Agopian",
            "publishedAt": "20261218",
            "tags": [
                "Rewarding Problems",
                "Problem Solving",
                "Design Thinking",
                "Ambiguity",
                "Creative Process"
            ]
        }
    ]
}
```

Objects support the following properties:

| Property      | Type   | Default | Required | Description                                                                            |
| ------------- | ------ | ------- | -------- | -------------------------------------------------------------------------------------- |
| `id`          | String | `""`    | No       | Unique lowercase identifier containing letters, numbers, and single hyphen separators. |
| `text`        | String | None    | Yes      | Nonempty quotation text.                                                               |
| `author`      | String | `""`    | No       | Author attribution.                                                                    |
| `source`      | String | `""`    | No       | Source attribution.                                                                    |
| `publishedAt` | String | `""`    | No       | Publication date in `YYYYMMDD` format.                                                 |
| `tags`        | Array  | `[]`    | No       | Descriptive quotation tags.                                                            |

Quotation normalization trims surrounding whitespace and omits entries without valid quotation text.

Invalid optional metadata is omitted without discarding the quotation. When identifiers are duplicated, only the first valid occurrence retains its identifier.

Publication dates must represent valid calendar dates.

Tags preserve their configured capitalization, spacing, and punctuation in the interface. Leading hashtag prefixes, empty values, and duplicate normalized tags are omitted.

See [CSS classes](#css-classes) for tag presentation and [Normalization](#normalization) for normalized tag data and display labels.

Collection browsing preserves the configured quotation order. Rotation follows the configured or shuffled order. Quotation text and attribution are rendered as plain text.

See [Shared helpers](#shared-helpers) for the quotation normalization API.

### Attribution

Author and source attribution follow the quotation inline using smaller, muted text. Attribution wraps naturally when space is limited.

| Visible attribution | Presentation                |
| ------------------- | --------------------------- |
| Neither             | Quotation                   |
| Author              | Quotation - Author          |
| Source              | Quotation - Source          |
| Author and source   | Quotation - Author (Source) |

Missing or disabled attribution is omitted together with its associated punctuation.

The `showAuthor` and `showSource` settings control attribution independently.

### Collection size

A missing or empty quotation collection does not mount a panel.

A single quotation does not display navigation, playback, or All quotes controls. Its counter, available publication metadata, and quotation actions remain visible when enabled.

### Quotation actions

| Action     | Behavior                                                                                                                    |
| ---------- | --------------------------------------------------------------------------------------------------------------------------- |
| Copy       | Copies the quotation and all available author and source attribution as plain text.                                         |
| Link       | Navigates to the permanent quotation URL. Available only for quotations with valid identifiers and enabled quotation paths. |
| All quotes | Displays the complete quotation collection without opening another panel.                                                   |
| Back       | Returns to the previously selected quotation.                                                                               |

Clipboard output excludes publication dates, tags, and URLs. Display attribution settings do not remove available attribution from copied quotations.

Copy provides temporary visual and accessible feedback without changing the action's dimensions.

### Shared content

Pixelian Terminal requires Quote and consumes the same quotation collection through its `quote` and `quotes` commands. Quote does not require Terminal.

Identifiers enable individual quotation selection and permalink generation. Publication dates and tags are optional.

The standalone Quote panel does not need to be enabled when quotations are used exclusively by another module. Its display and rotation settings do not affect Terminal output.

Route `/quotes`, `/quotes/<id>`, and `/quote/<id>`, including any configured path prefix, to `index.php`.

Quotation paths provide direct application navigation. Independently indexable quotation publications require site-specific server-rendered content and metadata.

## Rotation

Configure playback through the `rotation` object in `data/quote.json`.

| Property       | Type    | Default | Behavior                                                 |
| -------------- | ------- | ------- | -------------------------------------------------------- |
| `enabled`      | Boolean | `true`  | Enables automatic rotation.                              |
| `intervalMs`   | Integer | `15000` | Sets the time between automatic changes in milliseconds. |
| `transitionMs` | Integer | `200`   | Sets the fade-in duration in milliseconds.               |
| `shuffle`      | Boolean | `false` | Shuffles the collection once when creating an instance.  |

The rotation interval accepts integer values from 1000 through 2147483647 milliseconds. The transition duration accepts integer values from 0 through 1000 milliseconds.

Invalid values use the documented defaults. Set `transitionMs` to `0` to disable transitions.

See [Pixelian item rotation](https://github.com/antranikagopian/pixelian/blob/main/docs/core-api.md#item-rotation) for the shared rotation API.

### Navigation and playback

Previous and next navigation wrap at both ends of the collection.

Manual navigation pauses automatic rotation until the visitor explicitly resumes playback.

Shuffling occurs once during initialization. Previous and next navigation follow the resulting order without reshuffling the collection.

Automatic playback temporarily suspends scheduling when the document or window becomes hidden, the mouse pointer enters the panel, or keyboard focus moves to a descendant control.

Focusing the window itself through startup selection or taskbar activation does not suspend playback.

Scheduling resumes when the suspension conditions clear, provided playback remains enabled.

Explicit playback activation clears the current interaction suspension. A hidden document continues to suspend automatic rotation.

Resuming playback or ending a temporary suspension starts a new complete rotation interval.

### Collection browsing

The counter displays the current quotation position and total collection.

Selecting All quotes displays the complete collection in its original configured order. The heading changes to Quotes, and the counter displays the number of entries.

Collection entries display available identifiers beside an `ID:` label above the quotation and inline attribution. Selecting an identifier returns to the individual quotation and pauses playback.

Copy and Link actions appear beside the quotation when sufficient width is available. At panel content widths up to `480px`, the actions move below the quotation without reducing their shared button dimensions or hiding their labels.

Collection mode suspends automatic rotation without changing the selected quotation or requested playback state. Navigation and playback controls remain hidden while the collection is displayed.

Static panels expand to accommodate collection content.

When `autoExpand` is enabled, movable windows expand vertically to accommodate longer quotations and collection entries while preserving their current width. Returning from collection browsing fits the window to the individual quotation.

Automatic rotation does not shrink the window when a shorter quotation is displayed. Manual resizing remains available, and subsequent content changes can expand the window again.

Expansion respects the available viewport bounds. Content that exceeds the maximum available height remains vertically scrollable.

Selecting Back restores the previous quotation and its controls. Automatic scheduling resumes when all suspension conditions clear and playback remains enabled.

## Presentation

Quote inherits the active Pixelian panel theme, typography, and shared panel button styles.

The framed panel fills the available mount width up to `48rem` during quotation rotation and `62.5rem` during collection browsing. Opening and closing the collection adjusts the panel width automatically.

The minimum panel height responds to the viewport. Content can expand the panel vertically as required. Unframed presentation retains its compact layout.

The module-specific stylesheet is `css/quote.css`. Use site-specific CSS overrides to customize appearance without modifying the shared module stylesheet.

### CSS variables

| Variable                | Default                            | Purpose                                                                                                       |
| ----------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `--module-quote-accent` | `var(--panel-accent)`              | Heading color.                                                                                                |
| `--module-quote-muted`  | `rgba(var(--panel-text-rgb), 0.7)` | Attribution, publication date value, and counter color.                                                       |
| `--module-quote-gap`    | `1.125rem`                         | Spacing between visible panel layout rows. Reduced to `0.875rem` on viewports up to 600px wide or 450px high. |
| `--fs-module-quote-md`  | `0.9rem`                           | Quotation and heading font size.                                                                              |
| `--fs-module-quote-sm`  | `var(--fs-ui-sm, 0.75rem)`         | Attribution, publication date, and counter font size.                                                         |

### CSS classes

| Class                               | Purpose                                                                                  |
| ----------------------------------- | ---------------------------------------------------------------------------------------- |
| `.module-quote`                     | Module panel and appearance variables.                                                   |
| `.module-quote.is-unframed`         | Panel without a visible frame.                                                           |
| `.module-quote.is-collection`       | Active collection presentation with an increased maximum width for static framed panels. |
| `.module-quote.is-window`           | Quotation panel configured for shared movable window behavior.                           |
| `.module-quote-row`                 | Top or bottom layout row.                                                                |
| `.module-quote-slot`                | Configurable element placement.                                                          |
| `.module-quote-slot-left`           | Left-aligned layout slot.                                                                |
| `.module-quote-slot-right`          | Right-aligned layout slot.                                                               |
| `.module-quote-title`               | Quotation heading.                                                                       |
| `.module-quote-content`             | Quotation and attribution container.                                                     |
| `.module-quote-text`                | Quotation text.                                                                          |
| `.module-quote-caption`             | Inline attribution container.                                                            |
| `.module-quote-counter`             | Current position or collection size.                                                     |
| `.module-quote-metadata`            | Responsive publication metadata row.                                                     |
| `.module-quote-date`                | Right-aligned publication date with a visible label.                                     |
| `.module-quote-footer`              | Responsive action and navigation footer.                                                 |
| `.module-quote-actions`             | Left-aligned quotation and collection actions.                                           |
| `.module-quote-current-actions`     | Copy and Link actions for the current quotation.                                         |
| `.module-quote-controls`            | Right-aligned navigation and playback controls.                                          |
| `.module-quote-collection`          | Responsive quotation collection container.                                               |
| `.module-quote-collection-item`     | Individual collection entry with separators between entries.                             |
| `.module-quote-collection-id`       | Labeled quotation identifier.                                                            |
| `.module-quote-collection-id-value` | Interactive identifier for selecting a quotation.                                        |
| `.module-quote-collection-body`     | Responsive quotation and action layout.                                                  |
| `.module-quote-collection-text`     | Quotation text and inline attribution.                                                   |
| `.module-quote-collection-actions`  | Shared Copy and Link action group.                                                       |
| `.module-quote-collection-footer`   | Collection return controls.                                                              |

Quotation actions reuse `.core-button`, while navigation controls reuse `.core-panel-btn`. Both use the shared `.core-action` sizing and icon presentation.

Publication tags use the shared `.core-tags`, `.core-tag-list`, and `.core-tag` selectors. Tags appear after a `Tags:` label with muted square separators. Wrapped rows align beneath the first tag.

The `Tags:`, `Published:`, and collection `ID:` labels use the shared `.core-meta-label` selector for semibold, theme-aware typography.

Attribution, tags, and publication dates share a smaller font size than the quotation text. Attribution remains inline with the quotation and moves as a unit to the next line when space is insufficient.

At panel content widths up to `480px`, action labels outside collection entries are hidden visually while their accessible names and icons remain available.

Collection actions retain their labels and shared button dimensions. Their placement responds to the panel content width, including changes caused by window resizing.

Action groups wrap when necessary.

See the [Pixelian Core API](https://github.com/antranikagopian/pixelian/blob/main/docs/core-api.md) for shared panel styles and available icons.

## Accessibility

The quotation panel uses a labeled region containing quotation text and optional attribution.

Navigation uses native buttons with descriptive labels and visible keyboard focus indicators. The playback button updates its icon and accessible label according to the requested playback state.

Automatic rotation starts paused when reduced motion is preferred. Visitors can explicitly start playback, but quotation transitions remain disabled while reduced motion is enabled.

Enabling reduced motion during playback pauses rotation and cancels the active transition.

Manual quotation changes are announced politely to assistive technology. Announcements include the quotation, visible attribution, and collection position. Automatic changes do not update the live announcement region.

Quotation actions use native buttons for clipboard operations and anchors for navigation. Clipboard feedback is announced to assistive technology.

Long quotations, metadata, and action groups wrap within the available panel width. Shared action dimensions remain consistent across desktop and mobile layouts.

Icon-only actions retain descriptive accessible names and tooltips. Switching between collection and rotation modes moves keyboard focus to an available control.

The quotation position is available through the counter, when enabled, and manual navigation announcements.

## Public API and lifecycle

Import `Quote` or `initQuote()` from `js/modules/quote/main.js`.

The registered module receives resolved quotation data and mount options from the Pixelian module loader.

### Initialization

| Option           | Type             | Default     | Purpose                                                                                                                                     |
| ---------------- | ---------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `target`         | String           | `"#module"` | CSS selector for the mount container.                                                                                                       |
| `position`       | String           | `"first"`   | Mount position. Accepts `"first"` or `"last"`.                                                                                              |
| `data`           | Object           | `undefined` | Resolved quotation configuration and collection.                                                                                            |
| `delegatedPaths` | Object or `null` | `null`      | Optional peer path configuration. When supplied, Quote generates permalinks using those settings without executing quotation paths locally. |

For manually managed instances, ensure that `css/quote.css` is loaded before initialization.

```js
import { initQuote } from '/js/modules/quote/main.js';

const quote = await initQuote(
{
    target: '#module',
    position: 'last',
    data:
    {
        panel:
        {
            showHeader: false,
            draggable: false
        },
        deepLinks:
        {
            pathEnabled: false
        },
        quotes:
        [
            'Keep building, one pixel at a time.',
            {
                text: 'The most rewarding problems are the ones without obvious answers.',
                author: 'Antranik Agopian'
            }
        ]
    }
});
```

Manually managed instances inherit shared site panel defaults. Use a unique `panel.id` for each movable instance, or set `panel.draggable` to `false` for a static presentation.

Disable deep links for additional instances that should not handle the site's quotation paths.

Initialization returns without mounting a panel when `panel.enabled` is `false`, the mount target is missing, or the quotation collection is empty.

Use a valid CSS selector when specifying a custom mount target.

### Methods

| API                        | Return value       | Behavior                                                                                                                                                                                 |
| -------------------------- | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `new Quote(options)`       | `Quote`            | Creates an independent quotation instance without mounting its panel.                                                                                                                    |
| `Quote.init()`             | `Promise<Quote>`   | Mounts the enabled panel and initializes applicable rotation and interaction behavior.                                                                                                   |
| `initQuote(options)`       | `Promise<Quote>`   | Creates and initializes an independent instance.                                                                                                                                         |
| `Quote.open(options)`      | Boolean            | Restores a mounted quotation window and displays a random quotation, an identified quotation, or the collection. Returns `false` when the window or requested identifier is unavailable. |
| `openQuoteWindow(options)` | `Promise<boolean>` | Opens or restores the managed quotation window using the registered module configuration. Creates a separate window when the standalone panel uses static presentation.                  |
| `Quote.destroy()`          | `void`             | Cancels rotation and animations, releases event listeners, and removes the panel and associated window.                                                                                  |

Repeated initialization of an already mounted instance preserves its existing panel.

Destroy manually managed instances when they are no longer required:

```js
quote.destroy();
```

Destroying an unmounted or disabled instance is safe. Destroyed instances cannot be initialized again.

Quote does not persist quotation position, playback state, or display preferences.

### Managed quotation window

Import `openQuoteWindow()` from `js/modules/quote/main.js`.

The managed window requires Quote to be registered and initialized. The standalone panel can remain disabled.

| Option       | Type             | Default | Behavior                                                                                                                            |
| ------------ | ---------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `id`         | String or `null` | `null`  | Select a quotation by its identifier. Without an identifier, select a random quotation unless collection presentation is requested. |
| `collection` | Boolean          | `false` | Display the quotation collection.                                                                                                   |

Repeated opening requests reuse the same managed window. Destroying the managed instance permits a subsequent request to create a new window. Invalid identifiers do not change the window.

Selecting an identified quotation pauses playback. Opening the collection temporarily suspends playback.

### Shared helpers

Import quotation helpers from `js/modules/quote/utils.js`. Other modules can use these helpers without mounting the Quote panel.

| API                                      | Return value              | Behavior                                                                                     |
| ---------------------------------------- | ------------------------- | -------------------------------------------------------------------------------------------- |
| `normalizeQuotes(items)`                 | Object array              | Normalizes quotation strings and objects in configured order.                                |
| `formatQuoteAttribution(quote, options)` | String                    | Formats available attribution with its leading separator.                                    |
| `formatQuoteText(quote)`                 | String                    | Formats the quotation and all available attribution as plain text.                           |
| `getQuotePermalink(id, pathPrefix)`      | String or `null`          | Constructs an absolute quotation permalink from a valid identifier and optional path prefix. |
| `createQuoteActions(quote, options)`     | HTMLElement               | Creates quotation clipboard and permalink actions.                                           |
| `createQuoteDate(quote)`                 | HTMLTimeElement or `null` | Creates a publication date in `YYYY-MM-DD` format with a visible `Published:` label.         |

#### Normalization

The `normalizeQuotes()` function accepts an array of strings or quotation objects. Non-array input returns an empty array.

| Returned property | Type   | Behavior                                                                                                                                     |
| ----------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`              | String | Unique identifier containing lowercase letters, numbers, and single hyphen separators. Invalid or repeated identifiers become empty strings. |
| `text`            | String | Trimmed, nonempty quotation text.                                                                                                            |
| `author`          | String | Trimmed author attribution or an empty string.                                                                                               |
| `source`          | String | Trimmed source attribution or an empty string.                                                                                               |
| `publishedAt`     | String | Valid calendar date in `YYYYMMDD` format or an empty string.                                                                                 |
| `tags`            | Array  | Unique, nonempty tags using lowercase, hyphen-separated formatting.                                                                          |
| `tagLabels`       | Array  | Corresponding display labels preserving original capitalization, spacing, and punctuation.                                                   |

Both `tags` and `tagLabels` use the shared `normalizeTags()` function. They retain the same tag order and duplicate detection while providing normalized values and original display labels, respectively.

Entries without valid quotation text are omitted. Invalid optional metadata does not discard an otherwise valid quotation.

The returned array preserves the configured order. When identifiers are duplicated, the first valid occurrence retains its identifier.

#### Attribution and actions

Attribution options `showAuthor` and `showSource` default to `true`.

Quotation action options `showCopy` and `showLink` default to `true`, and `url` defaults to `null`.

Clipboard text includes the quotation and all available attribution, independently of presentation visibility.

Permalinks use the current document origin. The caller determines identifier availability, permitted paths, and route ownership.

## Troubleshooting

| Symptom                                        | What to check                                                                                                                                                 |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The panel is missing                           | Confirm module registration, the required Pixelian version, `panel.enabled`, the mount target, and valid quotation data.                                      |
| The panel appears without its expected styling | Confirm that `css/quote.css` is loaded and that site-specific overrides do not conflict with module styles.                                                   |
| An unwanted standalone panel appears           | Set `panel.enabled` to `false` in `data/quote.json`.                                                                                                          |
| Automatic rotation does not start              | Check `rotation.enabled`, reduced-motion preferences, document visibility, and collection size.                                                               |
| Automatic rotation temporarily stops           | Check whether collection mode is active, the document or window is hidden, the mouse pointer is within the panel, or a descendant control has keyboard focus. |
| Playback pauses during manual navigation       | Manual navigation pauses automatic rotation. Resume playback using its control.                                                                               |
| Quotations appear in an unexpected order       | Check `rotation.shuffle` and the configured collection order.                                                                                                 |
| An element appears in the wrong position       | Check its corresponding position property.                                                                                                                    |
| The playback control remains visible           | Automatic rotation retains a playback control even when manual navigation is disabled.                                                                        |
| Navigation controls are missing                | Confirm that the collection contains more than one valid quotation, collection mode is closed, and the corresponding display settings are enabled.            |
| Author or source information is missing        | Confirm the quotation properties and corresponding attribution settings.                                                                                      |
| The All quotes action is missing               | Confirm that `display.showCollection` is enabled and the collection contains multiple valid quotations.                                                       |
| The Copy action is missing                     | Check `display.showCopy`.                                                                                                                                     |
| The Link action is missing                     | Check `display.showLink`, the quotation identifier, and the active quotation path configuration.                                                              |
| A quotation path does not load                 | Check server routing, the configured path prefix, and the active module responsible for quotation paths.                                                      |
| Publication metadata is missing                | Check `publishedAt`, `tags`, and the corresponding display settings.                                                                                          |