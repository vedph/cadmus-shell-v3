# History

- 2027-01-02: 💄 **previews**.
  - `@myrmidon/cadmus-preview-ui` (20.1.0): part and text previews have been rewritten. See the [README](projects/myrmidon/cadmus-preview-ui/README.md).
    - the text preview shows numbered lines of normal text, where each annotated portion is underlined with the color of each of its layers. Layers can be shown or hidden together, without reloading the text. The previews of annotations are beside the text, or below it on narrow screens, with buttons to move among them. Everything can be used with the keyboard.
    - annotations whose location no longer exists in the text are listed in a warning.
    - previews have a heading with the item and part type, and messages for loading, errors (with a retry button), and nothing to preview.
    - 🐛 the refresh button of the part preview emptied it.
    - 🐛 a change of part, layer or annotation while loading was ignored, so that the wrong data were displayed.
    - 🐛 the colors and names of layers were missing when opening the page directly.
    - 🐛 an error in a single annotation prevented from seeing the others.
    - 🔒 the HTML code of previews is now sanitized by Angular. Before this, active content in the data could be executed.
    - ⚠️ `TextSegmentsViewComponent` gets `lines` and `selectedIds` in place of `segments` and `layers`, and emits `spanPick`; `DecoratedLayerPartInfo` was replaced by `PreviewLayer`. `MiniBarChartComponent` is no more used, and is deprecated.
  - `@myrmidon/cadmus-preview-pg` (20.1.0): pages have a link to go back to the item, and follow changes in their URL.
  - `@myrmidon/cadmus-item-editor` (20.3.0):
    - 🆕 preview button for text layers.
    - 🐛 the preview button was missing for parts with a role.
    - 🐛 the preview of a base text without layered preview (e.g. tiled text) opened an empty page: now it opens the part preview.
    - 🐛 an error in loading the base text of a layer to preview was ignored.
- 2026-12-26: `@myrmidon/cadmus-part-general-ui`: fixes in `AssertedHistoricalDatesPartComponent`:
  - 🐛 an edited date could not be saved when its position in time was unchanged (e.g. when changing only its tag or assertion).
  - 🐛 a date different from the others could not be added when it had the same sort value (e.g. `1230:1240` and `1235`).
- 2026-12-18: updated Angular and packages.
- 2026-12-06: updated Angular and packages.
- 2026-12-05: 🆕 **facets graph**. New library `@myrmidon/cadmus-profile-view`, with `FacetGraphComponent` (`cadmus-facet-graph`): an interactive 2D/3D force-directed graph of the facets of a profile and their parts. Facets are colored cards and parts are colored circles, with the role ID of each part as the label of its link. Facets can be checked or unchecked, with smooth transitions. The graph supports zoom, pan, node dragging, hover highlighting, a details card, a legend, view options (shared part nodes, part labels, role labels, auto-fit) and SVG export. The graph libraries are loaded lazily, and three.js only when 3D is first used. See its [README](projects/myrmidon/cadmus-profile-view/README.md). The shell has a new "Facets" page using it (route `facets/graph`).
  - `@myrmidon/cadmus-graph-ui-ex` (20.0.3), fixes in `ForceGraphRendererComponent`:
    - 🐛 in 2D, nodes and link labels with a coordinate equal to 0 were not drawn, because of a falsy check on their coordinates.
    - 🐛 the WebGL context of the 3D renderer was not released when the graph was disposed (mode switch or destroy), so that browsers could run out of contexts after several switches.
    - 🐛 the 2D/3D toggle button kept the icon and tooltip of the `mode` input after being clicked, rather than reflecting the mode actually rendered.
    - removed debug console logs.

- 2026-11-24: 💄 **responsive lists and item editor**.
  - `@myrmidon/cadmus-ui` (20.2.0): new `DataTableComponent` (`cadmus-data-table`), a wrapper for plain HTML tables providing M3 styles (cells aligned to the top), horizontal scroll as a last resort, and columns shown or hidden according to the width available to the table (`dt-hide-lt-*`, `dt-only-lt-*` classes, via CSS container queries), plus `width`/`size` signals and a `pick` helper. See its [README](projects/myrmidon/cadmus-ui/README.md#data-table). Also fixed the `PartBadgeComponent` tooltip, which showed the description of the first definition with the same type ID for parts differing only by role (e.g. text layers): the definition is now matched by both type and role ID.
  - `@myrmidon/cadmus-item-list` (20.1.1): the items list uses the new data table: cells aligned to the top, metadata columns hidden and description shortened (full text in tooltip) when space is short, filters below the list on narrow screens, with full-width fields in the side panel.
  - `@myrmidon/cadmus-item-search` (20.0.3): the search results list uses the new data table, like the items list.
  - `@myrmidon/cadmus-item-editor` (20.2.0): the parts tab has a new toolbar with the item's facet (colored, with its description as tooltip), the count of parts in the item vs. the parts defined by its facet, and an expand/collapse all button. Part groups have the same column widths, so that columns are aligned across groups, and their headers are colored by group ID (the same group always gets the same color). On narrow screens, the secondary part actions move into a menu. The new part selector and its add button are disabled when all the parts defined by the facet are present. The layers list uses the new data table too.
  - `@myrmidon/cadmus-profile-editor` (20.1.0): the facets editor uses the new data table, with an M3 toolbar, colored facet chips, the status of each facet (new, modified, renamed), and the count of unsaved changes. Fixes:
    - 🐛 saving now deletes from the server the facets removed from the list, and the old copy of a facet whose ID was changed: before, both were left on the server, as saving only added or updated facets. Deletions happen only after all the other changes are saved, and the final confirmation lists all the changes, warning about renamed and deleted facets.
    - only new or changed facets are sent to the server, and the list is dirty only when it differs from the server (e.g. undoing an edit makes it clean again).
    - the result of saving is shown; before, it was computed but never displayed.
    - facets can no longer be reordered, as their order is not stored (the server returns them sorted by label).
    - the delete confirmation names the right facet; deleting a facet no longer breaks the editing of another one.
    - opening another facet, or saving, asks for confirmation or is disabled while the facet editor has unaccepted changes; leaving the page is guarded for these changes too.
    - a new facet gets a valid default color; facet IDs with spaces or URL-reserved characters are rejected.
    - in the facet editor, part definitions are sorted numerically by sort key (2 before 10), an open part editor is closed when another facet is bound, and the facet cannot be accepted while a part is being edited, as the part's changes would be lost.
    - in the part editor, a type or role ID missing from the model settings stays selectable instead of being blanked, and role, group and sort key lengths are validated.
    - the validator also reports facet IDs with reserved characters, invalid colors, and parts with an empty type ID or name.
    - "reload app" honors the app's base href.
  - ⚠️ these libraries require `@myrmidon/cadmus-ui` `^20.2.0`.

- 2026-11-23: 🆕 **edit history**. New library `@myrmidon/cadmus-ui-history`, to browse the edit history of items and parts on a timeline, view each version in its editor (read-only), compare it with the current version (JSON diff), download and restore it. See its [README](projects/myrmidon/cadmus-ui-history/README.md) and [Edit History](README.md#edit-history). This requires the history API of the Cadmus backend 18.1.0+, and `@myrmidon/timeline-view` (⚠️ new dependency). See [Migration to edit history](#migration-to-edit-history) below.
  - `@myrmidon/cadmus-core` (20.1.0): new history models (`EditStatus`, `HistoryInfo`, `HistoryItemInfo`, `HistoryItem`, `HistoryPartInfo`, `HistoryPart`, `HistoryFilter`).
  - `@myrmidon/cadmus-api` (20.1.0): new `HistoryService`, for the history endpoints of the API.
  - `@myrmidon/cadmus-ui` (20.1.0): read-only mode for part and fragment editors. `ModelEditorComponentBase` has a new `readonly` input and `isReadonly` signal; it is also forced into read-only mode when the new `CADMUS_EDITOR_READONLY` token is provided with true. In read-only mode the editor's root form is disabled, and `save()` never emits data. `CloseSaveButtonsComponent` hides its save button when the token is provided. No change is required in editors; those which want to hide their other editing controls too in read-only mode can use `isReadonly()`.
  - `@myrmidon/cadmus-item-editor` (20.1.0): ⚠️ the item metadata form was moved from the item editor page (`ItemEditorComponent`) into the new "dumb" `ItemMetadataEditorComponent` (`cadmus-item-metadata-editor`). This edits the item received in its `item` input, and emits requests (`saveRequest`, `generateRequest`, `generateItemsRequest`, `dirtyChange`) rather than saving; it has a `readonly` input. The page still loads the item from its route and saves it, so its route and behavior are unchanged; its tabs now preserve their content, so that unsaved metadata edits are kept when switching tabs. The metadata form helpers (`ItemMetadata`, `ItemMetadataControls`, `toItemMetadataDraft`, `toItemMetadata`, `itemMetadataOf`) are exported with the new component. The parts and layers lists have a new history button.
  - `@myrmidon/cadmus-item-list` (20.1.0): the items list has a new history button.
  - the history buttons are shown only when `historyEnabled` is true in `env.js`, so that apps not using the history are not affected.
  - 🐛 item editor: an error while generating the item's title or description left the editor busy.

### Migration to edit history

No change is required in apps not using the history: the history buttons are hidden by default. To enable it:

1. update the backend API to Cadmus 18.1.0+ (history endpoints).
2. add `@myrmidon/cadmus-ui-history`, `@myrmidon/cadmus-ui-diff`, `@myrmidon/timeline-view` and `jsondiffpatch` (peer dependency of `cadmus-ui-diff`) to your app's dependencies, and update `@myrmidon/cadmus-core`, `@myrmidon/cadmus-api`, `@myrmidon/cadmus-ui`, `@myrmidon/cadmus-item-editor` and `@myrmidon/cadmus-item-list` to `^20.1.0` in your `package.json` (a range like `^20.0.2` lets the package manager keep an older installed version, which lacks e.g. `CADMUS_EDITOR_READONLY`).
3. in your app routes, add the item history route, and wrap the routes of each parts library (yours too) with `withHistoryRoutes`, loading the history library lazily with them (so that it is not included in the main bundle):

   ```ts
   {
     path: 'items/:id/history',
     loadComponent: () =>
       import('@myrmidon/cadmus-ui-history').then(
         (module) => module.ItemHistoryPageComponent,
       ),
     canActivate: [jwtGuard],
   },
   // for each parts library:
   {
     path: 'items/:iid/general',
     loadChildren: () =>
       Promise.all([
         import('@myrmidon/cadmus-part-general-pg'),
         import('@myrmidon/cadmus-ui-history'),
       ]).then(([module, history]) =>
         history.withHistoryRoutes(module.CADMUS_PART_GENERAL_PG_ROUTES),
       ),
     canActivate: [jwtGuard],
   },
   ```

4. set `window.__env.historyEnabled = true;` in your `env.js`.

Other recommendations:

- your part editor wrappers need no change, provided that they derive from `EditPartFeatureBase` and load their data in its `ngOnInit`, as all the standard wrappers do. Wrappers loading data in other ways get no editor view in history, just the code view.
- in read-only mode, editors disable all the fields bound to their root form and never save; yet, controls not bound to the form (e.g. add/delete buttons, child editors with their own forms) may still look enabled, even if nothing done there can be saved. Consider using `isReadonly()` in your editors to hide them.
- ⚠️ if your code accesses the metadata form of `ItemEditorComponent` (e.g. `metadata`, `save()`, `onFlagCheckedIdsChange`, `generateTitle`, `generateDescription`, `flagSetFlags`, `checkedFlagIds`), use `ItemMetadataEditorComponent` instead. The page now has `metadataEditor` (the editor component), `onMetadataSave`, `onGenerateMetadata`, `metadataDirty` and `viewPartHistory`.
- if you have your own `ICadmusRepository` implementation in the backend, consider overriding `GetHistoryPartContent` (Cadmus 18.1.0) to return the stored part content as it is.


- 2026-11-23: updated Angular and packages.
- 2026-11-20: 🆕 new library `@myrmidon/cadmus-ui-thestaxo` with `ThesOrTaxoPicker`, a control for picking a string value from a thesaurus (flat or hierarchical), a TaxoStore taxonomy, or free text, according to its configuration. See its [README](projects/myrmidon/cadmus-ui-thestaxo/README.md).
  - the historical events part (`@myrmidon/cadmus-part-general-ui`) now picks the event type with this control (⚠️ new dependency). By default nothing changes: the type is picked from the `event-types` thesaurus as a tree, or typed when the thesaurus is not available. The new part settings (`eventType`, global or role-specific) let you pick it from another thesaurus or from a taxonomy instead. See the library [README](projects/myrmidon/cadmus-part-general-ui/README.md).
  - revised the historical event editor (`@myrmidon/cadmus-part-general-ui`):
    - new settings `relation`, to pick relations from another thesaurus or from a taxonomy, and `relationFilter`, to configure how relations are filtered by the event type (filter mode, separators, tail cut, parent suffix, fallback to all relations). The filter logic is exported as `resolveRelationFilter`, `buildRelationPrefix` and `filterRelationEntries`. See the library [README](projects/myrmidon/cadmus-part-general-ui/README.md#relations).
    - ⚠️ `HistoricalEventEditorComponent` now gets all the part settings via its `settings` input (replacing `typeSettings`); `eventTypeTailCut` is deprecated in favor of `settings.relationFilter.tailCut`. `RelatedEntityComponent` has a new `relationSettings` input.
    - 🐛 the relation prefix of types with more than two levels replaced only their first dot (e.g. `person.job.bishop` gave `person:job.bishop:` rather than `person:job:bishop:`); when cutting the tail leaves nothing, relations are no longer filtered by a bare `:`.
    - 🐛 deleting a related entity before the one being edited made the editor replace the wrong entity on save; binding a new event now closes the related entity being edited.
    - new responsive layout based on container queries; tab labels show error/warning icons and counts; related entities whose relation does not fit the event type are marked; a relation not found in the list is still shown; the event tag can be cleared.
  - 🐛 fixed the `build:lib`, `build:all` and `test:all` scripts, which called non-existing scripts (`build-cor` rather than `build:cor`, etc.).
- 2026-11-20: 🆕 context help (`EditorHelpService` in `@myrmidon/cadmus-ui`) now supports fallback help sites and localized help. No change is required in existing apps: the previous settings work as before. See [Context Help](README.md#context-help) for the full documentation.
  - `helpUrlTemplate` in `env.js` can now be an array of templates (or a string with whitespace-separated templates), tried in their order: so a project can provide only its specific help pages, and inherit all the others from a general-purpose help site.
  - the new `helpUrlLanguage` setting (a language code, or `auto` for the browser language) fills the new `{language}` placeholder. Localized pages are tried first, falling back to non-localized ones (e.g. `help[-{language}]/` gives `help-it/`, then `help/`).
  - new exported helpers: `parseHelpUrlTemplates`, `normalizeHelpLanguage`, `getHelpLanguageFallbacks`, `resolveHelpLanguage`. `buildHelpUrlCandidates` accepts an array of templates and an optional list of languages; `HelpUrlParams` has a new `language` property. `EditorHelpService` has a new `getCandidates` method and an overridable `getLanguages` method.
- 2026-11-19: 🆕 replaced old text-selection based text layer UI with text-segment based UI.
- 2026-11-19: reimplemented the token-based text selection of text layers on top of the new `@myrmidon/cadmus-text-segment` package (⚠️ new dependency). The coordinates system is unchanged.
  - `DecoratedTokenTextComponent` (`@myrmidon/cadmus-ui`) is now built on `SegmentedTextView`, with the new `TokenTextSegmenter` implementing the token-based coordinates exactly like the legacy `TextLayerService` and the backend (its tests check parity with the legacy service for every possible selection in a set of sample texts). Its selector and its `baseText`/`locations`/`selectedLocation` bindings are unchanged, so fragment editors using it to display their base text need no change. The characters of existing fragments are now blocked, so that users can no longer select text overlapping a fragment.
  - text layer part editor (`@myrmidon/cadmus-part-general-pg`): click a fragment to select it for editing or deleting (rather than selecting some of its text); the toolbar shows the selected fragment and the selection location, and disables the commands which have nothing to act on. Editing a fragment uses its location as stored in the part, so that fragments stored with non-canonical locations (e.g. `1.1@1x1`) are found by the fragment editor.
  - 🐛 `EditedLayerRepository.deleteFragment` (`@myrmidon/cadmus-state`) now prefers the fragment equal to the location to the first overlapping one, which could be a different fragment in the same token.
  - the DOM-based methods of `TextLayerService` (`@myrmidon/cadmus-core`) are deprecated.
  - refactored the text layers demo page (`@myrmidon/cadmus-layer-demo`).

- 2026-11-06: revised the semantic graph libraries after the backend graph revision (Cadmus 17.1.0). No code change is required in consumers.
  - 🐛 `GraphService` (`@myrmidon/cadmus-api`):
    - multiple class IDs (`classIds`) and predicate IDs (`predicateIds`, `notPredicateIds`) in filters were sent as a single value (the last one), so that only the last class or predicate was used in filtering nodes, linked nodes, triples and triple groups.
    - `getNodeSet` sent the IDs under a parameter name not recognized by the API (`id` rather than `ids`), so it always returned an empty list: e.g. the predicates and classes picked in walker filters disappeared when the filter was shown again.
    - the literal filters (`literalPattern`, `literalType`, `literalLanguage`, `minLiteralNumber`, `maxLiteralNumber`) of triples and triple groups were never sent, so they had no effect (e.g. the literal filter of the triples list, or of the walker's node filters).
  - 🐛 graph walker (`@myrmidon/cadmus-graph-ui-ex`):
    - nodes discovered by expanding a property group had their own filters set to page 0 (rejected by the API) and to the node of the group rather than to themselves, so that filtering them failed.
    - when two expansions were pending at the same time (e.g. quickly expanding two nodes), the last one to complete discarded the results of the other.
    - when the same predicate linked a node both as a subject and as an object, the shared property group showed only the count of one direction; now it shows the sum.
    - literal edges were never labeled with their literal type; nodes without a label had no label (now they show their URI); the selected node's color in the filters panel was not shown; removed debug subscriptions which were never released.
  - 🐛 graph editors (`@myrmidon/cadmus-graph-ui`):
    - editing a node dropped its SID, and editing a triple dropped its SID and tag. As the SID tells which item or part owns the node or triple, an edited node or triple generated by mapping was no longer updated or deleted with its source.
    - the triples filter never sent its SID prefix option.
- 2026-11-05: updated search documentation in `@myrmidon/cadmus-item-search` after refactoring backend to v17.
- 2026-10-24: reset password page fix.
- 2026-10-23:
  - updated Angular and packages.
  - updated `@myrmidon/cadmus-part-taxo-ui` to remove flags.
- 2026-10-09: updated packages.

## 20.0.1

- 2026-10-03: 🐛 `isImplicitSubmission` (`@myrmidon/cadmus-ui`) is now false for inputs which belong to a native form, e.g. one rendered by a widget embedded in the editor (like the thesaurus tree filter). Enter there submits that form, and before this fix it also saved the editor hosting the widget. This restores the behavior editors had before they dropped their `<form>`, where Enter submitted only the innermost form.

## 20.0.0

- 2026-10-02:
  - ⚠️ removed legacy validators from `@myrmidon/cadmus-ui`.
  - bumped all major versions to 20.
  - 🐛 fixed false pending changes in part/fragment editors (`@myrmidon/cadmus-part-general-ui`, `@myrmidon/cadmus-part-philology-ui`). Several editors became dirty right after they were opened, e.g. historical date and district location, when their data contained nulls. The cause was child editors (doc references, proper name etc.) emitting a normalized copy of the value they had just received. Their handlers now ignore values equal to the field's (`setFieldFromChild`). See the [migration checklist](#migration-checklist).
  - 🆕 `@myrmidon/cadmus-ui` now exports the signal form helpers for editors: `copyFormValue`, `sameFormValue`, `setFieldFromChild`, `setFieldFromEditor` and `isImplicitSubmission`. They were internal copies in `@myrmidon/cadmus-part-general-ui` and `@myrmidon/cadmus-part-philology-ui`, which now import them from `@myrmidon/cadmus-ui`.
- 2026-10-01:
  - ⚠️ migrated the part/fragment editors base to Angular signal forms (`@myrmidon/cadmus-ui`). This is breaking for all the part and fragment editors, including those of your own apps. See [Migrating a part editor](#migrating-a-part-editor) below.
    - `ModelEditorComponentBase`:
      - `form` is now an abstract signal form field tree (`FieldTree`), which the derived class creates from its draft with the new `createForm(draft, schema?)`. The whole form is disabled while the `disabled` input is true.
      - `buildForm(formBuilder)` was removed, and the constructor no longer takes parameters: call `super()`. `authService` is still available to derived classes.
      - `onDataSet(data)` is no longer abstract: override it only to react to new data beyond the form's draft.
      - `isDirty` is now a read-only computed signal. `dirtyChange` is still emitted only when the dirty state changes.
      - Whenever new data is bound (or saved), the form's interaction state (dirty, touched) is cleared.
      - Saving an invalid form now also marks it as touched, so that its errors appear.
    - `CloseSaveButtonsComponent`: its `form` input is now a signal form, and its save button is a plain button emitting the new `saveRequest` output. So editors need no `<form>` element: bind `(saveRequest)="save()"`.
    - 🆕 `CustomSignalValidators.minChecked(path, min)` and `JsonSignalValidators.json(path)`: signal forms versions of `CustomValidators.minChecked` and `JsonValidators.json`, which are now deprecated.
  - ⚠️ migrated to signal forms the taxonomy nodes part editor (`@myrmidon/cadmus-part-taxo-ui`). Its former `nodeIds` control is now `form.nodeIds`.
  - ⚠️ migrated to signal forms all the part and fragment editors of `@myrmidon/cadmus-part-general-ui`, and their sub-editors (asserted historical date, bibliography author(s) and entry, historical event, index keyword, related entity, text tile, tiled data). Breaking for code that reached into their internals: the former public `FormControl`/`FormGroup`/`FormArray` fields are now fields of the signal form `form` (e.g. `NotePartComponent.text` is now `form.text`), and the new-item sub-forms are separate signal forms (`newForm` in the keywords part and tiled data, `keyForm` in the bibliography entry, `filterForm` in the tiled data). Also:
    - no editor renders a `<form>` any more. The part editors save through the close/save buttons, so Enter in a part editor's input no longer saves the part. The sub-editors (e.g. the bibliography entry or the historical event editor) still save on Enter in a text input, when their save button is enabled; and Enter still adds a new item where it did (new keyword, new datum, bibliography keyword).
    - empty optional text values are now saved as missing rather than as empty strings (e.g. the note of a bibliography entry, the tag of a historical event, the label and event ID of a chronology fragment).
    - `TextTileComponent`: `checker` was removed (the check box is bound to `checked`), and `text` is now a computed signal.
    - `TiledDataComponent`: `keys` is now a computed signal.
    - `HistoricalEventEditorComponent`: `typeEntryPrefix` is now a computed signal, derived from the event type. With no type, relations are no longer filtered.
  - 🐛 fixed in `@myrmidon/cadmus-part-general-ui`:
    - flags part: changes to the notes did not make the part dirty; the notes were built from the settings available when the part was loaded, ignoring settings loaded later; removed debug console output.
    - tiled text part: a tile text edited in the tile was not stored, so it was lost on save; after deleting a tile, the tile following the one which took its place was selected, and the selection got lost when tiles were renumbered; the "citation too long" error had no text.
    - tiled data: adding or deleting a datum immediately saved the data, which closed the data editor and discarded the unsaved changes to the other data. Now these changes are saved with the save button, like any other change.
    - token text part: removed debug console output.
    - asserted historical date: removed a "tag too long" message which could never appear.
  - ⚠️ migrated to signal forms all the fragment editors of `@myrmidon/cadmus-part-philology-ui` and their sub-editors (apparatus entry, quotation entry, edit operation, MSP operation). Breaking for code that reached into their internals, as above. Also:
    - `QuotationEntryComponent`: `authors$` and `authorWorks$` are now the computed signals `authors` and `authorWorks`.
    - `WitnessesFragmentComponent`: `witness` is now a separate signal form for the witness being edited; Enter in its ID or citation input saves the witness, as before.
    - `OrthographyFragmentComponent`, `QuotationsFragmentComponent`, `ApparatusFragmentComponent`, `WitnessesFragmentComponent`: `frText` is now a computed signal.
    - `MspValidators.msp` (internal) is now a signal forms rule.
  - 🐛 fixed in `@myrmidon/cadmus-part-philology-ui`:
    - orthography fragment: the "ref. → text" option was never saved; the "too long" errors of the reference and language could never appear.
    - edit operation: the "too long" errors of the DSL, text and note could never appear; the "required" errors of fields which were never required were removed, and the minimum value errors of at, run, to and to-run now appear.
    - MSP operation: the "too long" errors could never appear.
  - 🐛 fixed in the editors using the Monaco text editor (note, comment, token text, witnesses): the editor reports as a user change also any text it receives programmatically, so a part could become dirty with no user change, e.g. right after loading it (when the editor was ready before the data) or after saving a text which got trimmed. Now these editors ignore changes which do not alter the text.
- 2026-09-30:
  - ⚠️ migrated from reactive forms to Angular signal forms (`@angular/forms/signals`) the components of `@myrmidon/cadmus-ui` (layer hints, lookup pin), `cadmus-flags-ui`, `cadmus-graph-ui`, `cadmus-graph-ui-ex`, `cadmus-item-list`, `cadmus-item-editor`, `cadmus-item-search`, `cadmus-layer-demo`, `cadmus-preview-ui`, `cadmus-profile-editor`, `cadmus-profile-import`, `cadmus-statistics`, `cadmus-thesaurus-ui` and `cadmus-thesaurus-list`. Inputs, models and outputs are unchanged. Breaking for code that reached into these components' internals:
    - each component now exposes its form as a signal form field tree (usually `form`; `metadata` and `newPart` in the item editor, `rendition` in the layer demo, `filterForm` and `newThesaurusForm` in the thesaurus editor/list), replacing the former public `FormControl`/`FormGroup` fields (e.g. `ItemEditorComponent.title` is now `metadata.title`, `facetCtrl` is `metadata.facet`; `TextPreviewComponent.selectedLayer`/`selectedLayerValue` are now `form.selectedLayer`; `LayerHintsComponent.checks` is now `form.checks`);
    - embeddable widgets no longer render a `<form>` element, so they no longer create nested forms. Their action buttons are plain buttons, and Enter-to-confirm is kept where it existed through explicit key handlers. Components that are real submission roots (item editor metadata, item generation dialog, layer demo, new thesaurus adder) use `<form [formRoot]>`;
    - `EditFrameStatsComponent`'s `createdSignal`/`updatedSignal`/`deletedSignal` are now read-only computed signals.
  - 🐛 validation messages which could never appear because of a wrong error key (`maxLength` vs `maxlength`), e.g. in the item editor and thesaurus editor, now appear; the "Target ID must differ from ID" message in the thesaurus list now appears; the walker's triple filter now shows the excluded predicates of the filter it is bound to.
  - ℹ️ not yet migrated: `ModelEditorComponentBase`, `CloseSaveButtonsComponent`, `CustomValidators`, `JsonValidators` and the `extract*Changes` helpers (`@myrmidon/cadmus-ui`), and `TaxoStoreNodesPartComponent` (`@myrmidon/cadmus-part-taxo-ui`). These are the reactive-forms contract of all part/fragment editors, including those in `cadmus-part-general-*`, `cadmus-part-philology-*` and in your own apps, and will be migrated together with them.
  - 🐛 fixed:
    - layer hints (`cadmus-ui`): the "Edit this fragment" button now emits `requestEdit`.
    - graph (`cadmus-api`, `cadmus-graph-ui`, `cadmus-graph-ui-ex`):
      - the walker's linked-node filter now correctly sends "not-class" (`isClass: false`) and the "user" source type (`0`), which were lost or inverted;
      - `0` literal number bounds are no longer dropped, by the filters nor by `GraphService`;
      - the walker filters' paginators now get the total count;
      - their subject/predicate/object lookups now show the nodes loaded from the filter;
      - the graph node filter's reset now also clears the linked node and class nodes;
      - the graph triple filter now has its tag input;
      - the graph triple editor and walker filters ignore node data arriving late for a triple/filter no longer being edited.
    - items: the item filter's flags matching select now shows its value, and the user picked in its user lookup is now displayed (`cadmus-item-list`); unsaved item metadata edits are no longer discarded when the item is reloaded unchanged, e.g. after setting the parts thesaurus scope (`cadmus-item-editor`).
    - layer demo: removing a location no longer re-renders the text.
    - text preview (`cadmus-preview-ui`): "all" layers now appears selected; removed debug console output.
    - thesauri (`cadmus-thesaurus-ui`, `cadmus-thesaurus-list`):
      - a new thesaurus can now be saved once it has nodes, and a thesaurus whose nodes were all deleted can no longer be saved as a non-alias;
      - "Discard changes" in a thesaurus node now reverts the edits;
      - the thesaurus lookup `resetOnPick` input now works;
      - the thesauri list filter's "(any)" alias option no longer hides aliases, and is the default.
    - the libraries' `package.json` files now declare as peer dependencies all the Cadmus libraries they import.
  - 🛠️ added `pnpm build:libs [lib...]` (`scripts/build-libs.mjs`), which builds the specified libraries and all the libraries depending on them (or all the libraries), in dependency order.
- 2026-09-26:
  - 🆕 added context help to part and fragment editors (`@myrmidon/cadmus-ui`, `@myrmidon/cadmus-part-general-ui`, `@myrmidon/cadmus-part-philology-ui`). `ModelEditorComponentBase` now exposes `helpUrl()` (the URL of the help page for the edited model, or undefined when not available) and `hasHelp()`. The new `HelpLinkComponent` (`<cadmus-help-link [url]="helpUrl()" />`) shows a help button opening that page in a new tab, or nothing when no page is available. It has been added to the right edge of the card header of all the part/fragment editors in the general and philology libraries; to add it to your own editors, import `HelpLinkComponent` from `@myrmidon/cadmus-ui` and place it as the last child of `mat-card-header`. See below for configuring it.
  - 🐛 fixed `hasMetadataBuilders` in item editor (`@myrmidon/cadmus-item-editor`) always being false when set to `true` (boolean) in `env.js`.

## Migrating a part editor

Since version 20 (2026-10-01), `ModelEditorComponentBase` uses Angular signal forms. A part (or fragment) editor derived from it is migrated like this (example from the note part editor):

```ts
// the editable shape behind the form
interface NotePartControls {
  tag: string;
  text: string;
}

// bound part -> editable draft
function toDraft(part?: NotePart | null): NotePartControls {
  return { tag: part?.tag || "", text: part?.text || "" };
}

export class NotePartComponent extends ModelEditorComponentBase<NotePart> {
  // the draft is derived from the bound data, and rebuilt when it changes
  private readonly _draft = linkedSignal(() => toDraft(this.data()?.value));
  // the form: the base class adds the disabled state
  public readonly form = this.createForm(this._draft, (p) => {
    maxLength(p.tag, 100);
    required(p.text);
  });

  constructor() {
    super();
  }

  // editable draft -> part
  protected getValue(): NotePart {
    const part = this.getEditedPart(NOTE_PART_TYPEID) as NotePart;
    const draft = this._draft();
    part.tag = draft.tag || undefined;
    part.text = draft.text.trim();
    return part;
  }
}
```

In the template:

- remove the `<form [formGroup]="form" (submit)="save()">` wrapper;
- bind each control with `[formField]="form.tag"` instead of `[formControl]`/`formControlName`, and read its state as `form.tag().getError('maxLength')`, `form.tag().dirty()`, `form.tag().touched()` etc. Note that some error kinds differ from reactive forms, e.g. `maxLength` instead of `maxlength`;
- add `(saveRequest)="save()"` to `<cadmus-close-save-buttons>`.

Finally, replace `ReactiveFormsModule` with `FormField` in the component's imports.

### Migration checklist

The rules below come from migrating all the editors in `cadmus-part-general-ui`, `cadmus-part-philology-ui` and `cadmus-part-taxo-ui`. Each one fixes a bug found during that work. Apply them to every part or fragment editor, and to the sub-editors they embed.

#### Helpers

Import these helpers from `@myrmidon/cadmus-ui`, which exports them since 2026-10-02. Do not copy them into your library:

| Helper                            | Use                                                                                                                        |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `copyFormValue(value)`            | Deep copy (`structuredClone`) of a value that goes into or comes out of a form.                                            |
| `setFieldFromChild(field, value)` | Handler for a child editor's model output. It ignores echoes.                                                              |
| `sameFormValue(a, b)`             | Deep equality that treats `null`, `undefined`, `''` and a missing property as the same value. `setFieldFromChild` uses it. |
| `setFieldFromEditor(field, text)` | Handler for the Monaco editor's `valueChange`.                                                                             |
| `isImplicitSubmission(event)`     | Keeps Enter-to-save in sub-editors, which no longer render a `<form>`.                                                     |

#### Draft and form

- Use `_draft = linkedSignal(() => toDraft(this.data()?.value))` and `form = this.createForm(this._draft, schema)`.
  - `toDraft()` must return a value for every field, also when there is no data. Text fields use `''`, not `null`, because native inputs need strings. Selects bound to a field that can also be a text input use `''` for their "(none)" option.
  - `getValue()` maps the draft back to the model. Trim strings, and save empty optional strings and empty arrays as `undefined`.
- Remove `buildForm()`, `FormBuilder` and the constructor parameters (call `super()`), along with `updateForm()` and every `markAsPristine()`. The base class resets the form's interaction state whenever new data is bound or saved. Override `onDataSet()` only for work beyond the draft.
- Turn thesaurus entries into `computed()` signals over `this.data()?.thesauri?.['…']?.entries`, replacing the `updateThesauri()` setters.
- Load settings with `this.initSettings(typeId, callback)` in the constructor. If the draft depends on settings, as in the flags part, put them in a signal and read it from the `linkedSignal`/`computed`. Settings can arrive after the data.

#### Copying values: the Symbol tag

A signal form tags every object in its arrays with an identity `Symbol`, and object spread (`{ ...x }`) copies that tag. So:

- copy arrays of objects with `copyFormValue()` (or field by field) on the way in (`toDraft`), on the way out (`getValue`), and when taking them from child outputs. Never use spread;
- keep class instances whose methods you need as they are, e.g. `EditOperation` in the orthography fragment. Do not clone them;
- in specs, set fields from copies of shared constants. Otherwise the tag leaks between tests.

#### Child editors: avoid false dirty states

This is the most common regression. Many child editors in the `@myrmidon/cadmus-refs-*` libraries and the bricks libraries autosave after a debounce: doc references, proper name, asserted IDs, decorated counts, physical measurements, historical date, assertion, and others. Right after data is bound, they emit a normalized copy of what they received, e.g. `tag: undefined` for `tag: null`.

A handler that always calls `markAsDirty()` therefore makes the editor dirty as soon as it opens, and the pending changes guard fires when the user closes it without editing anything. So:

- every handler bound to the model output (`(xxxChange)`) of a child editor that stays mounted must be written like this:

  ```ts
  public onReferencesChange(references: DocReference[]): void {
    setFieldFromChild(this.form.references, copyFormValue(references || []));
  }
  ```

  It must never be written as `value.set(...)` followed by `markAsDirty()`;

- in the template, bind the child's input to the field value, e.g. `[references]="form.references().value()"`. A child editor that resets its state on every new object, like `NoteSetComponent`, should instead get a `computed()` built from data (and settings) only, so that it does not get a new object after each of its own changes;
- handlers for actions the user takes (add, remove, move, pick from a list, save a sub-editor) still set the value and call `markAsDirty()` directly.

#### Monaco editor

The Monaco editor reports text set by code as a user change. Do not bind it with `[formField]`. Bind it like this:

```html
<ngx-monaco-editor [value]="form.text().value()" (valueChange)="setFieldFromEditor(form.text, $event)" (blur)="form.text().markAsTouched()" />
```

To use `setFieldFromEditor` in the template, expose it on the component as a field: `public readonly setFieldFromEditor = setFieldFromEditor;`.

#### No `<form>` and the Enter key

- Part and fragment editors render no `<form>`. Otherwise Enter in any child widget's input would submit it and save the whole part. As a result, Enter no longer saves a part.
- Sub-editors such as entry editors also drop their `<form>`, and use `type="button" (click)` for their buttons. To keep Enter-to-save, add `(keydown.enter)="onEnterKey($event)"` to their root element:

  ```ts
  public onEnterKey(event: Event): void {
    if (!isImplicitSubmission(event)) return;
    event.preventDefault();
    this.save(); // must do nothing where the save button would be disabled
  }
  ```

- Keep Enter-to-add (e.g. a new keyword input) with an explicit `(keydown.enter)` handler on that input.

#### Sub-editors (not derived from `ModelEditorComponentBase`)

- Use the same pattern: `_draft = linkedSignal(() => toDraft(this.model()))`, then `form = form(this._draft, schema)`.
- Reset the interaction state with an effect keyed on the bound model, not on the draft. The draft changes with every keystroke, so an effect keyed on it resets each edit, and a save button that requires a dirty form never gets enabled:

  ```ts
  effect(() => {
    this.entity();
    untracked(() => this.form().reset());
  });
  ```

- An editor that emits its model while it is being edited (autosave) must not rebuild its draft from the echo of its own emission. Use `linkedSignal({ source, computation: (value, previous) => ... })` and keep `previous.value` when the incoming model equals what the draft maps to.

#### Rows (former `FormArray` of `FormGroup`)

- Make them arrays in the draft, with `applyEach(p.rows, (row) => { ... })` for their rules, and iterate the field tree in the template: `@for (row of form.rows; track row) { <input [formField]="row.name" /> }`.
- Remove the `_uid` counters and the per-row `valueChanges` subscriptions.

#### Validation

- Error kinds are camel case: `maxLength`, `minLength`. Reactive forms used `maxlength`. Check every `getError`/`hasError` key, because many old messages could never appear.
- `required()` does not flag an empty array. Port a reactive `Validators.required` on an array as `validate(p.items, ({ value }) => value().length ? null : { kind: 'required' })`.
- Static validation attributes such as `min`, `max` and `required` are not allowed on `[formField]` elements (`NG8022`). Make them schema rules, using `{ when: ... }` for conditional ones. Replace `valueChanges` subscriptions that swapped validators with rules that use `when`.
- Use `disabled(p.x, () => cond)` rules instead of `enable()`/`disable()` calls. The base class already disables the whole form while the `disabled` input is true.
- Replace the deprecated `CustomValidators.minChecked` and `JsonValidators.json` with `CustomSignalValidators.minChecked` and `JsonSignalValidators.json`.
- `mat-error` shows signal form errors only after the field is touched, as with reactive forms. `save()` marks an invalid form as touched.

#### Reactivity

- Replace `valueChanges`/`toSignal(...valueChanges)` with `computed()` over `form.x().value()`. Under `OnPush`, templates must read signals such as `form.x().value()`, not plain properties.
- Replace synchronous "ignore the next change" flags with value comparisons, because signal writes propagate later.

#### Tests and checks

- Create forms in specs inside an injection context: `TestBed.runInInjectionContext(() => form(model))`.
- For each editor, consider specs for:
  - binding data, which leaves the editor pristine;
  - typing, which makes it dirty;
  - a child echo, which leaves it pristine;
  - saving, where the emitted model carries no Symbol tags;
  - the absence of a `<form>` around the close/save buttons.
- Before you finish, open every editor in the app with real data, which usually contains `null`s, and close it without changes. No pending changes prompt should appear.

---

## Context Help Configuration

>ℹ️ This section describes the original configuration. For the current documentation, including multiple templates and localization, see [Context Help](README.md#context-help).

Help is configured in the app's `env.js`. When no template is set, no help button is shown:

```js
// URL template for help pages
window.__env.helpUrlTemplate = "https://www.mysite.com/help/topics/{typeId}{separator}{roleId}{separator}{frRoleId}.html";
// value of {separator} (optional, default: __)
window.__env.helpUrlSeparator = "__";
// false to skip checking page availability (optional, default: true)
window.__env.helpUrlCheck = true;
```

The template can include these **placeholders**. Their values are URL-encoded; an empty value is replaced by nothing:

| placeholder   | part editor   | fragment editor                               |
| ------------- | ------------- | --------------------------------------------- |
| `{typeId}`    | part type ID  | fragment type ID (e.g. `fr.it.vedph.comment`) |
| `{roleId}`    | part role ID  | always empty                                  |
| `{frRoleId}`  | always empty  | fragment role ID                              |
| `{separator}` | the separator | the separator                                 |

**Optional groups** in square brackets are output (without brackets) only when all the placeholders inside them have a value; otherwise, the whole group is dropped. `{separator}` immediately followed by a placeholder is a shortcut for such a group, so `{separator}{roleId}` is the same as `[{separator}{roleId}]`. Groups cannot be nested.

**Fallback**: when `helpUrlCheck` is not false, candidate URLs are tried from the most specific to the least specific: first with all the values, then without `{frRoleId}`, then without `{roleId}`. The first available page is used. So you can write a single page for a type ID, and add role-specific pages only where needed. When no page is found, the URLs tried are logged in the browser console (as info), so you can see which topics are missing. Checks use `fetch` (so no credentials are sent) and their results are cached for the session. The help site must allow cross-origin requests (CORS); GitHub Pages does. If your site does not, set `helpUrlCheck` to false: the most specific URL is then always used, without any check.

**Examples** using template `https://www.mysite.com/help/topics/{typeId}{separator}{roleId}{separator}{frRoleId}.html`:

- note part with no role: `.../topics/it.vedph.note.html`.
- note part with role `history`: `.../topics/it.vedph.note__history.html`, falling back to `.../topics/it.vedph.note.html`.
- comment fragment with role `sch`: `.../topics/fr.it.vedph.comment__sch.html`, falling back to `.../topics/fr.it.vedph.comment.html`.

**Other template styles**:

- one page per type, with a bookmark per role: `https://www.mysite.com/help/{typeId}.html[#{roleId}][#{frRoleId}]`. Bookmarks do not affect the availability check, so the check is done on the type page only.
- query string: `https://www.mysite.com/help?type={typeId}[&role={roleId}][&frRole={frRoleId}]`.
- Jekyll with pretty permalinks: `https://www.mysite.com/help/{typeId}[-{roleId}][-{frRoleId}]/`.

**Topic naming with Jekyll** (e.g. GitHub Pages): with the first template above, create one Markdown file for each part/fragment type, named after its type ID (e.g. `topics/it.vedph.note.md`, `topics/fr.it.vedph.comment.md`). For role-specific help, add a file named after type ID, separator and role ID (e.g. `topics/it.vedph.note__history.md`, `topics/fr.it.vedph.comment__sch.md`). Avoid characters in role IDs which are not valid in file names; when needed, pick a different separator or template.

- 2026-09-25: 🆕 added download button for each item and an upload button at the bottom in the items list (`@myrmidon/cadmus-item-list`). The corresponding API client methods have been added to the item service in `@myrmidon/cadmus-api`. This allows to export/import a single item within the editor. Note that import is allowed only if the target item does not exist (=there is no item with the same ID). If that item was deleted, the imported item (and its parts) will get new IDs to avoid confusing it with the existing history. This is exactly what would happen if you manually deleted an item and then recreated it with the same data: you get a new record, with new IDs, even though its data are just a clone of the deleted one.
- 2026-09-25: updated Angular and packages.
- 2026-09-22: 🆕 added formulas from settings in measurements part (`@myrmidon/cadmus-part-general-ui`). If there are settings for that part, whenever measurements are changed the component must compute all the formulas defined in settings, showing properly formatted results in a table at the bottom of the component, with the label and value of each result. Each formula contains only basic math operators (`+-*/`) and brackets for precedence; plus variables prefixed by `$`. Variables refer to measurements name. If there is a measurement named "width" and another named "height" and there is a formula in settings involving any of these variables, it will be evaluated and displayed. All the variables for a formula must be present for the formula to be evaluated. If more than a single measurement have the same name and a formula uses it, we just pick the first one.

For instance, for these settings:

```json
"it.vedph.physical-measurements": {
  "formulas": {
    "proportion": {
      "expression": "$height / $width",
      "minIntDigits": 1,
      "maxDecDigits": 2
    },
    "size": {
      "expression": "$height + $width",
      "intervals": [
        {
          "max": 321,
          "name": "small"
        },
        {
          "min": 322,
          "max": 490,
          "name": "medium-small"
        },
        {
          "min": 491,
          "max": 670,
          "name": "medium-large"
        },
        {
          "min": 671,
          "name": "large"
        }
      ]
    }
  }
},
```

when starting blank and a user adds width=210, nothing happens because both formulas require both width and height. Later, if the user adds height=297, both formulas are evaluated and expected results are like (displayed in alphabetical order):

|            |      |              |
| ---------- | ---- | ------------ |
| proportion | 1.41 |              |
| size       | 507  | medio-grande |

- 2026-09-13: updated packages.
- 2026-09-05: ⚠️ moved (and improved) `ColorService` from `@myrmidon/cadmus-ui` to `@myrmidon/ngx-tools`, updating also `@myrmidon/cadmus-editor` which imported this service. Major version of both libraries has been bumped.
- 2026-08-26: ⚠️ migrated from Karma to Vitest and implemented tests, fixing bugs found and bumping all libraries release versions by 1.
- 2026-07-28: 🆕 responsive menu layout in `app.component`.
- 2026-07-04:
  - 🆕 added `getItemMetadata` to API item service and buttons to generate item's title and description when environment `hasMetadataBuilders` is set to true (`env.js`): `@myrmidon/cadmus-api`, `@myrmidon/cadmus-item-editor`.
- 2026-07-02:
  - display facet label instead of its ID in items list.
  - updated Angular and packages.
- 2026-06-12:
  - updated Angular and packages.
  - ⚠️ migrated from Monaco editor wrapper `@cisstech/nge` to a new wrapper `@jean-merelis/ngx-monaco-editor` + `marked` for Markdown rendering, so to get rid of `@cisstech/nge` altogether.
- 2026-06-08: ⚠️ upgraded to Angular 22 bumping all libraries major version.
- 2026-05-20:
  - added ID display to event type.
  - updated Angular and packages.
- 2026-05-13: better event editor layout.
- 2026-03-30: fix to pending changes triggered on new item in item editor.
- 2026-03-27:
  - updated Angular and packages.
  - refactored index keywords.
  - refactored metadata template.
  - ⚠️ migrated shell app to zoneless.
- 2026-03-22:
  - updated Angular and packages.
  - `@myrmidon/cadmus-api`:
    - added methods to facet service for additional endpoints and increased version number (14.0.8).
    - added `getFacetModelSettings` to facet service.
  - `@myrmidon/cadmus-profile-import`: do not request reload on dry run (bumped to 0.0.4).
  - 🆕 adding new library `@myrmidon/cadmus-profile-editor` to provide facet editing UI.
  - `@myrmidon/cadmus-item-editor`: style changes and components review for modernization (bumped to 16.1.4).
  - `@myrmidon/cadmus-thesaurus-editor`: replaced thesaurus editor (bumped to 16.1.1).
  - `@myrmidon/cadmus-thesaurus-list`: reviewed for minor issues (bumped to 16.1.2).
  - shell: adjusted profile routes and menu links in shell app.
  - ⚠️ `@myrmidon/cadmus-core`: removed optional `settings` property from `PartDefinition` (bumped to 12.0.4). This was unused, and has been superseded by general server-side settings which can also differentiate part types by their roles.
- 2026-03-18:
  - ⚠️ `CurrentItemBarComponent` and `CurrentLayerPartBarComponent` moved into `@myrmidon/cadmus-item-editor` from library ❌ `@myrmidon/cadmus-ui-pg` which had no other code and has thus been removed. This is a breaking change which avoids potential circular references and removes the need for this tiny library. To upgrade, just update `@myrmidon/cadmus-item-editor` and remove package `@myrmidon/cadmus-ui-pg` altogether, then change the imports accordingly. Libraries affected in this project were `@myrmidon/cadmus-part-general-pg`, `@myrmidon/cadmus-part-philology-pg`, `@myrmidon/cadmus-part-taxo-ui`.
  - 🆕 migrated shell app to M3 themes and added dark theme support to components.
  - item title in cadmus-item-editor, cadmus-item-list, cadmus-ui-pg.
  - published libraries.
- 2026-03-03: fixes to Monaco and Markdown preview in note and comment parts when used in zoneless environments.

## 18.0.0

- 2026-02-28: dirty-state reliability improvements across `cadmus-ui`, `cadmus-state`, `cadmus-part-general-ui`:
  - bug fixes (no migration needed):
    - `HistoricalDatePartComponent`: `updateForm()` was missing the `this.form.markAsPristine()` call after populating form controls, which caused a persistent false-positive dirty state every time the editor was opened.
    - `MonacoEditorHelper`: the `onDidChangeContent` listener was unconditionally calling `markAsDirty()`, including for programmatic `setValue()` calls issued from `updateForm()`. A `_settingValue` guard flag now suppresses `markAsDirty()` during programmatic updates, so only genuine user input marks the control as dirty.
    - `EditFragmentFeatureBase.onDirtyChange()`: fixed log message that erroneously said "part" instead of "fragment".
    - `EditPartFeatureBase.save()` and `EditFragmentFeatureBase.save()`: on backend save failure the editor form had already been marked pristine (dirty = false), meaning the guard would not fire if the user navigated away immediately after. Both error handlers now call `this.dirty.set(true)` to restore the dirty flag.
  - ⚠️ breaking changes:
    - `cadmus-ui`: `ModelEditorComponentBase` `isDirty$: BehaviorSubject<boolean>` has been replaced by `isDirty: Signal<boolean>` (zoneless-safe). Migration steps for client code: 1. Search for `\.isDirty\$` across your project. 2. For every **read** (`isDirty$.value` or `.subscribe`): replace with a signal read `isDirty()` or wrap in `effect()`/`toObservable()`. There should be no external **writes** (`isDirty$.next()`) — that was always an internal call.
    - `cadmus-state`: `EditPartFeatureBase` and `EditFragmentFeatureBase`: `dirty: Signal<boolean | undefined>` is now `dirty: Signal<boolean>` (initialized to `false` instead of `undefined`). Functionally equivalent — `!undefined === !false === true` — but removes the need for null-checks. Migration steps for client code: 1. Search for `dirty()` calls in your feature components or templates where you check for `undefined`, e.g. `dirty() === undefined` or `dirty() == null`. 2. Remove those undefined checks; `dirty()` is always a `boolean` now.
  - updated Angular and packages.

The dirty state check approach implemented in this workspace has been refactored. The workspace contains many part/fragment editors. Each is a component implementing `ModelEditorComponentBase<T>` where `T` is the model type, which can be a part or a fragment.

These part/fragment editors are generic components which do not know about their context because we need a fully modular design. So, in turn they get wrapped into so-called "feature" components, which are thin wrapper components which become the target of a navigation route. This allows building a dynamic system where you add new parts/fragments with their editors and routes, defined in -pg libraries.

As these are web editors, when the user navigates away from an editor we need to prompt him for confirmation; otherwise, he might unadvertently close an editor without saving.

So this requires a guard, which checks for the dirty state of each editor component. This is `pendingChangesGuard` from cadmus-core; it is used to decide when the prompt is issued before navigating away. This guard assumes that the component under check implements interface `ComponentCanDeactivate` and invokes this method to check for its dirty state.

In turn, the model editor base implements the interface with `canDeactivate`, which relies on the `dirty` signal; this is set by `onDirtyChange`.

The feature wrapper components derive from `EditPartFeatureBase` or `EditFragmentFeatureBase` according to whether they wrap a part or fragment editor. Both these base classes do implement `ComponentCanDeactivate`. So, in turn the wrapper needs to be notified by the wrapped child component when something changes in its root form state.

To this end, the wrapper has an `onDirtyChange` event which handles the `dirtyChange` event fired by the wrapped editor. This `dirtyChange` is found in `ModelEditorComponentBase<T>`. In turn, it just reflects changes in `isDirty$`, and is a facility for propagating it to the parent's component. In the OnInit event handler there is this subscription:

```ts
// dirty check on form
this._mebSubs.push(
  this.form.events.subscribe((e) => {
    if (e instanceof PristineChangeEvent) {
      console.log("dirty change: ", !e.pristine);
      this.isDirty$.next(!e.pristine);
      this.dirtyChange.emit(this.isDirty$.value);
    }
  }),
);
```

So, the idea is that:

1. the editor (derived from `ModelEditorComponentBase<T>`) fires `dirtyChange` when its form data change.
2. the editor wrapper (the feature component) handles this event.
3. the guard checks the feature component.

- 2026-02-28:
  - ⚠️ migrate all components to `OnPush`, adjusting them where required. This prepares them for Zone-less apps. In practice, look for `[identity]=` and `[data]=` in your part editors and ensure they have `()` to call the signal.
    Libraries changed:
    - `cadmus-flags-pg`
    - `cadmus-flags-ui`
    - `cadmus-graph-pg`
    - `cadmus-graph-pg-ex`
    - `cadmus-graph-ui`
    - `cadmus-graph-ui-ex`
    - `cadmus-item-editor`
    - `cadmus-item-list`
    - `cadmus-item-search`
    - `cadmus-layer-demo`
    - `cadmus-part-general-pg`
    - `cadmus-part-general-ui`
    - `cadmus-part-philology-pg`
    - `cadmus-part-philology-ui`
    - `cadmus-part-taxo-ui`
    - `cadmus-preview-pg`
    - `cadmus-preview-ui`
    - ⚠️ `cadmus-state`: this is a breaking change because plain public get/set properties of `EditPartFeatureBase` and `EditFragmentFeatureBase` have been refactored as signals. This means that now they must be written with `set` and read by calling them, e.g. `this.data.set(...)` and `this.data()`, rather than `this.data = ...` and `this.data`. The properties are:
      - `data`
      - `identity`
      - `dirty`
      - `loading`
      - `saving`
      - `frLoc` (for `EditFragmentFeatureBase` only)
    - `cadmus-statistics`
    - `cadmus-thesaurus-editor`
    - `cadmus-thesaurus-list`
    - `cadmus-thesaurus-ui`
    - `cadmus-ui-pg`
    - `cadmus-ui`
  - fixed `CloseSaveButtonsComponent`: with `OnPush`, the save button stayed disabled even when the form became valid, because `FormGroup` validity changes don't change the object reference. Fixed by adding an `invalid` signal that subscribes to `form.statusChanges` via an `effect()`, making the disabled binding reactive: `[disabled]="invalid()"`.
  - demo app: migrated all components to `OnPush`. Fixed anti-pattern in `GraphDemoPageComponent`: `nodeId` converted from a plain mutable property (set async via subscription) to a signal; template updated to use `nodeId()`.

👉 So, in **part templates** ensure to use `identity()` and `data()`:

```html
<cadmus-current-item-bar /> <cadmus-decorated-counts-part [identity]="identity()" [data]="$any(data())" (dataChange)="save($event!.value!)" (editorClose)="close()" (dirtyChange)="onDirtyChange($event)" />
```

👉 Similarly, in **fragment templates** ensure to use `data()` and capture `frLoc()` with `@let` to avoid double-calling the signal:

```html
<cadmus-current-item-bar />
@let loc = frLoc();
<div class="base-text">
  <cadmus-decorated-token-text [baseText]="data()?.baseText || ''" [locations]="loc ? [loc] : []" />
</div>
<cadmus-chronology-fragment [data]="$any(data())" (dataChange)="save($event!.value!)" (editorClose)="close()" (dirtyChange)="onDirtyChange($event)" />
```

- 2026-02-16: 🆕 added `@myrmidon/cadmus-profile-import` with import pages for facets and settings, while also improving a bit the thesaurus importer in `@myrmidon/cadmus-thesaurus-list`. To integrate them in your app:

1. `pnpm i @myrmidon/cadmus-profile-import`.
2. add to your app routes:

   ```ts
     // cadmus - profile import
     {
       path: 'profile',
       loadChildren: () =>
         import('@myrmidon/cadmus-profile-import').then(
           (module) => module.CADMUS_PROFILE_IMPORT_ROUTES,
         ),
       canActivate: [jwtAdminGuard],
     },
   ```

3. add new entries to your app template admin menu:

   ```html
   <mat-menu #adminMenu>
     <!-- ... -->
     <a mat-menu-item routerLink="/profile/facets"> Import facets </a>
     <a mat-menu-item routerLink="/profile/settings"> Import settings </a>
   </mat-menu>
   ```

> ⚠️ Ensure to update your backend API to get the new controllers with their additional endpoints to import facets and settings.

- 2026-02-08:
  - added `initSettings<S>` to `ModelEditorComponentBase`. All the part/fragment editors using settings should call this from their constructor to opt into settings loading. When `identity` becomes available, settings are fetched using the specified type ID and the role ID from identity. Hint: to update editors, look for those calling `getSettingFor`.
  - added get user by ID method to users API and leveraged it in `UserRefLookupService`.
  - added `getById` to graph lookup service.
- 2026-02-04: updated Angular and packages, adjusting lookup services to changes in lookup after adding lookup provider options. This implied minimal changes to these libraries:
  - `@myrmidon/cadmus-graph-ui`
  - `@myrmidon/cadmus-ui`
  - 🆕 `@myrmidon/cadmus-part-general-ui`: for comment part, pin links part, pin links fragment, settings are fetched to configure lookup scopes if defined. The added code is like this:

```ts
// add settings model for the part:
interface __NAME__PartSettings {
  lookupProviderOptions?: LookupProviderOptions;
}

// add property:
// lookup options depending on role
public readonly lookupProviderOptions = signal<
  LookupProviderOptions | undefined
>(undefined);

// in onDataSet handler, load settings:
// settings
this._appRepository
  ?.getSettingFor<__NAME__PartSettings>(
    __NAME__PART_TYPEID,
    this.identity()?.roleId || undefined,
  )
  .then((settings) => {
    const options = settings?.lookupProviderOptions;
    this.lookupProviderOptions.set(options || undefined);
  });
```

- 2026-02-03: refactored thesaurus list to add thesauri or thesauri aliases (`@myrmidon/cadmus-thesaurus-list`). This prepares the change of the thesaurus editor with an entries editor which implies an existing thesaurus.
- 2026-02-02: added `getThesaurusAliases` to `ThesaurusService` in `@myrmidon/cadmus-api`.
- 2026-01-31: minor improvements and fixes to parts.

## 17.0.0

- 2025-09-15:
  - refactored authors/contributors editing in bibliography entry editor.
  - generated Docker image.
- 2025-09-13:
  - updated bricks to their `OnPush`-based version.
  - ⚠️ refactored components so that their state is fully reactive. This is the first step towards a future Zone-less system.
  - ⚠️ removed legacy modules from `@myrmidon/cadmus-part-general-pg` and `@myrmidon/cadmus-part-philology-pg`, `@myrmidon/cadmus-preview-pg`, replacing them with the routes to export.
  - removed legacy animations from some old components.
  - added `forceConsistentCasingInFileNames`=true and `sourceMap`=true to libraries `tsconfig.json`.
  - minor fixes and improvements.
  - bumped all versions to their next major release. Effectively there is no breaking change, except for those listed above with ⚠️, but this allows to easily distinguish this code generation from the previous one. Note that `cadmus-api`, `cadmus-core`, `cadmus-flags-*`, `cadmus-profile-core`, `cadmus-state` were not changed as they did not require any modification.

- 2025-09-01: fixed performance of tracking expressions in item editor by tracking parts by the combination of their type ID and role ID, groups by their key, and facets by their ID (`@myrmidon/cadmus-item-editor`).
- 2025-08-31:
  - updated Angular and packages.
  - 🆕 added functional pending changes guard counterpart (`@myrmidon/cadmus-core`) and replaced guards with functional guards in app routes.
  - 🆕 replaced doc references brick in `DocReferencesPart` to use the lookup-based version. This does not change the underlying data model, but allows to leverage the optional lookup functions provided by this brick, so that the part can be used to assist in entering citations, create lists of bibliographic items from an external service, etc.

## 16.0.1

- 2025-08-07:
  - 🆕 added flags part.
  - updated packages.
- 2025-08-02:
  - removed legacy pin settings and the corresponding properties (`@myrmidon/cadmus-part-general-ui`, `@myrmidon/cadmus-part-general-pg`).
  - fixes to historical event editor.
- 2025-07-24:
  - fix to event editor related entities (`@myrmidon/cadmus-part-general-ui`, `@myrmidon/cadmus-part-general-pg`).
  - updated Angular and packages.
  - 👉 added functional guards to API library (`@myrmidon/cadmus-api`).
  - 👉 adjusted for renamed bricks `cadmus-ref-...` components into `cadmus-refs-...` (`@myrmidon/cadmus-graph-ui`, `@myrmidon/cadmus-graph-ui-ex`, `@myrmidon/cadmus-item-editor`, `@myrmidon/cadmus-item-list`).
  - 👉 replaced interceptors and guards with their functional counterparts (`jwtInterceptor`, `jwtGuard`, `jwtAdminGuard`). Added configuration of JWT exclusions for interceptor via `AUTH_JWT_EXCLUDED_URLS`.

## 16.0.0

- 2025-07-14: ⚠️ refactored **graph** visualization to replace obsolete Swimlane `ngx-graph` with [force-graph](https://github.com/vasturiano/force-graph):
  - added graph test page.
  - `@myrmidon/cadmus-core`: ⚠️ added to core library **interfaces** for `PartIdentity`, `FragmentIdentity`, `EditedObject` removing them from `@myrmidon/cadmus-ui` model editor component base. This avoids a _circular reference_ between `@myrmidon/cadmus-ui` and `@myrmidon/cadmus-state`. So, in your apps just change the import source from `@myrmidon/cadmus-ui` to `@myrmidon/cadmus-core`.
  - `@myrmidon/cadmus-graph-ui-ex`: ⚠️ replaced `swimlane/ngx-graph` (which had long-standing issues and appears to be no longer maintained) with `force-graph`. The underlying graph service and walker were essentially unchanged, but the walker component using them to display an interactive graph has been totally rewritten for replacing the old library with the new one.
  - `@myrmidon/cadmus-api`: added optional injection token to `GraphService` to allow for different URI endpoints for real world projects and mock data for the test page.
- 2025-06-22: 🆕 added `StatsService` (`@myrmidon/cadmus-api`), statistics library, and statistics page, updating routes and menus accordingly. Note that this requires `ngx-echarts` and `echarts`.
- 2025-06-05:
  - updated packages and renamed constant for lookup as `LOOKUP_CONFIGS_KEY`.
  - better loading message.
  - after user registration, navigate to users manager.

## 15.0.0

- 2025-05-30: ⚠️ upgraded to Angular 20.

## 14.0.0

- 2025-05-02: ⚠️ breaking changes: refactored rendering for [backend migration V3](https://github.com/vedph/cadmus-migration-v3):
  - in `cadmus-api`, replaced `TextSpan` with `ExportedSegment` and refactored service accordingly.
  - in `cadmus-preview-ui`, refactored `TextPreviewComponent` and `TextSegmentsView` (formerly `TextSpansView`).
  - bumped dependent libraries versions also for: `cadmus-preview-pg`.
- 2025-04-18:
  - updated Angular and packages.
  - added new general part `AssertedHistoricalDatesPart`.
  - made \_appRepository protected in `ModelEditorComponentBase`.
- 2025-03-26:
  - updated Angular and packages.
  - ➕ improved part badge in `@myrmidon/cadmus-ui`: now you can use suffixed part IDs in the `model-types` thesaurus to have customized names for parts with roles. For instance, you can add a thesaurus entry with ID `it.vedph.token-text-layer:fr.it.vedph.comment` and a value of `comment layer` to display `comment layer` for the comment layers, rather than the generic `text layer` (corresponding to the part's ID) plus the role name. The part badge exposes this logic via an exported function named `getPartIdName` which is then used elsewhere (like in item editor and model editor base).
  - same logic applied also to the item editor for the list of parts to be added in `@myrmidon/cadmus-item-editor`.
  - improved all the generic and philology parts (`@myrmidon/cadmus-part-general-ui`, `@myrmidon/cadmus-part-philology-ui`) to take advantage of the human-friendly model name (see the next point).
  - ➕ added to `ModelEditorComponentBase` a computed `modelName` property of type `string | undefined` which is automatically populated with the human-friendly model name for the edited model, as per the `getPartIdName` function. To take advantage of this property, you should change your part's template like in this example, taken from the generic categories part (note that this implies you should add `TitleCasePipe` to the corresponding code imports. This way, when a human-friendly model name is available, it will replace the default fixed title "Categories Part"):

```html
<mat-card-title> {{ (modelName() | titlecase) || "Categories Part" }} </mat-card-title>
```

- 2025-03-09:
  - ➕ added features to API preview text span model (`@myrmidon/cadmus-api`).
  - updated Angular.
- 2025-03-06: fix to item editor thesaurus assignment (`@myrmidon/cadmus-item-editor`).

## 13.0.0

- 2025-03-02:
  - ⚠️ refactored **preview** (rendering) components for [backend migration V2](https://github.com/vedph/cadmus-migration-v2) (and consequently Cadmus API version 11.x.x). The only relevant change in backend for the preview UI refers to a few endpoints, as most of the refactoring in backend affected the export process for more powerful renditions into TEI etc. The essential change here was replacing the block model with the `TextSpan` model for layered text preview. The related UI components have been modified accordingly, and dependencies from the text view brick have been removed. Also, a few API services for preview have changed to use this model, which implied bumping their major version. In turn, this bumped the major versions of all the dependent libraries, even if their only changes refer to the peer dependencies versions. Finally, in the state library a new function was added to `AppService` for getting the layer color to use in preview UI.
  - updated Angular and packages.

- 2025-02-08: ➕ added editor **settings**:
  - new editor settings service in `@myrmidon/cadmus-api` (11.0.1).
  - new methods `getSetting` and `getSettingFor` added to `AppRepository` in `@myrmidon/cadmus-state` (11.0.1).

Editor **settings** are defined in the backend JSON profile under the root's `settings` property, which is a single object where each property is an object setting: the property name is the setting key, and the property value is the setting value.

By convention, each setting refers to an editor and its ID is the editor's type ID optionally followed by its role ID prefixed by an underscore. For instance, categories editor's settings are under `it.vedph.categories`, and the role-specific settings are under `it.vedph.categories_role`. In MongoDB, each setting is stored as a document in the `settings` collection, with an ID equal to this identifier.

This allows adding specific settings for configurable editors in the UI. Until now, this was possible via thesauri used for this purpose; but this forced settings to be structured as flat string entries, which is not flexible except for simple cases. Now, each editor type (also distinguishing its roles, if required) can have its own settings, and these can be structured as needed in a freely modeled object.

💡 To use this feature in your part or fragment editor:

1. inject the `AppRepository` service.
2. request the setting object for the editor of the part/fragment type ID and role via `getSettingFor(typeId, roleId?)`. This will return an object with any model, representing all the settings for that specific editor. The repository will cache these settings for future requests, thus avoiding further trips to the server.

This being an opt-in feature, no change is required for all the existing editors.

## 12.0.1

- 2025-02-05: increased apparatus entry note limit from 1000 to 5000.

## 12.0.0

- 2025-01-26: ⚠️ migrated to signals with a few BREAKING CHANGES:
  - in `ModelEditorComponentBase` the following properties are now signals, which implies having to read them with `()`: `identity`, `data`, `disabled`. Correspondingly, the ⚠️ `dataChange` event signature has changed; before migrating, the object was `T`; now it is `EditedObject<T>` to align with the corresponding property. This implies a breaking change: whenever you handle `dataChange` you must pass `event$!.value!` rather than just `event$`.
  - while refactoring, the missing parts component was fixed so that now it should correctly report all the missing properties in an item editor, providing a button to add them.
  - fixes to physical measurements part.
  - fixes to physical states part.
  - minor aesthetic improvements.
  - note that the following libraries were not affected by this migration and so their version number did not bump to 12; yet, all the latest versions are meant to work together: `cadmus-core`, `cadmus-api`, `cadmus-profile-core`, `cadmus-state`.

Migration to signals here does not carry a huge impact as all the part/fragment editors do not use input/output properties as they behave like top-level components, being miniature editors for their data model. The migration mostly affected sub-components used by these editors. Yet, it also affected generic libraries, and above all the base component for editors as illustrated above.

## 11.0.0

- 2025-01-02: BREAKING CHANGES:
  - ⚠️ migrated to standalone components.
  - ⚠️ consequently, in [routes](src/app/app.routes.ts) most routes have been updated to load single components (via `loadComponent`) rather than modules (`loadChildren`), except when they have multiple sub-routes like for general and philology parts: so the changes affect routes `demo/layers`, `items/:id`, `items`, `search`, `thesauri/:id`, `thesauri`, `graph`, `flags`.
  - refactored shell app for modern Angular.
  - refactored `AppRepository` to return `Promise` when loading data and avoid reloading if any data has already been loaded, unless you force it (with `load(true)` or by first clearing the repository). This allows lazily loading its data at any point, and avoids [issues](https://github.com/angular/angular/issues/53120) arising from standalone components and singleton services. Correspondingly, all the consumers of this service call `load`(without force) at the right place to ensure that data are loaded.
  - fixed some potential leaks when subscriptions were not unsubscribed on component destroy.
  - added `metadata-names` thesaurus to metadata part.
  - better console error messages.
  - better UI layout in many editors.

## 10.2.2

- 2025-01-01: adjusted some typings after updates for library `@myrmidon/cadmus-part-general-ui`.

## 10.2.1

- 2025-01-01:
  - updated packages.
  - adjusted some typings after updates for libraries `@myrmidon/cadmus-graph-ui`, `@myrmidon/cadmus-graph-ui-ex`, `@myrmidon/cadmus-item-editor`, `@myrmidon/cadmus-item-list`.
- 2024-12-23: better layout in index keywords part.

## 10.2.0

- 2024-12-23:
  - ⚠️ updated to [bricks V3](https://github.com/vedph/cadmus-bricks-shell-v3).
  - removed legacy `color` directive, which was already replaced by classes.
  - fixed user service (new model from API).

## 10.1.0

- 2024-12-21: ⚠️ updated dependencies removing `EnvServiceProvider`. This is no longer required because the new `EnvService` now auto-configures itself from object `window.__env`.

## 10.0.0

- 2024-12-02: ⚠️ updated dependencies:
  - ngx-tools and ngx-mat-tools; the old libraries are ng-tools and ng-mat-tools. The new one has the correct name according to Angular conventions.
  - ngx-data-browser;
  - authjwt;
  - bricks.

All these dependencies have been refactored and their major version has been increased, in order to lay the foundation for a more general modernization of the codebase. These being the lowest layers of the frontend, they have been refactored as a first stage. Next stages will involve a progressive refactoring of the libraries in bricks, then in this shell, and finally of all the single Cadmus projects. The modernization refers to:

1. migrate to standalone: `ng generate @angular/core:standalone`. This usually requires to manually define the imports of each component. Also, most of the work is then spent in changing the consumer code, which needs to import components at a more granular level.
2. migrate dependency injection to function-based paradigm: `ng generate @angular/core:inject`. This usually is trivial.
3. migrate properties from decorators to signal-based: `ng generate @angular/core:signals --insert-todos`. This is the step requiring most work, because the schematics are applied only to a minor subset of trivial cases. All the others must be manually refactored into signals: `input` or `model` for properties, `output` for events; the corresponding code and template must be updated so that whenever it reads a signal it calls a function, and whenever it writes it either sets it via output if it's an input, or uses a `model`.

Currently the libraries listed above except bricks were fully migrated (points 1-3); bricks instead were just updated for their dependencies for the listed libraries; and finally, here all the libraries have been updated for their dependencies on these libraries and on bricks.

## 9.0.2

- 2024-11-29: updated `@myrmidon/cadmus-core` to add `isAdmin` to flag definitions.
- 2024-11-22: updated some peer dependencies.

## 9.0.0

- 2024-11-22: ⚠️ upgraded to Angular 19 and updated packages except for `@swimlane/ngx-graph` whose version 9 has [issues](https://github.com/swimlane/ngx-graph/issues/559) when loading a zero nodes graph. Until the fix is merged, we will stick to version 8.4.0.
- 2024-11-21: fix to district location part.
- 2024-11-18:
  - updated Angular.
  - changed port number in `env.js` so that it fits the API http development port.
- 2024-10-30:
  - updated Angular and packages.
  - added district location part.
- 2024-09-29: fix to flags editor.
- 2024-09-28: affected libraries: `@myrmidon/cadmus-api`, `@myrmidon/cadmus-item-editor`, `@myrmidon/cadmus-item-list`:
  - added generate items feature in item editor. This allows using the edited item as a template to generate a specific number of new items. When using this feature, it may be a good idea having a flag marking items used as pure templates, and another one marking generated items, so you can be sure to edit them after their generation.
  - added copy to item feature in item editor. This allows copying any part of the edited item into another item, provided that the target item does not already have such a part with that role. Items must belong to the same facet.
  - added messaging service for inter-component notifications. This is used when generating new items, so that the items list is reset after generation.
- 2024-08-09: note layout: preview side by side.

## 8.1.3

- 2024-07-17:
  - updated Angular and packages.
  - added new general parts: decorated counts, physical measurements, physical states (`@myrmidon/cadmus-part-general-ui`, `@myrmidon/cadmus-part-general-pg`).
  - [refactored Gravatar](https://myrmex.github.io/overview/cadmus/dev/history/f-gravatar)
- 2024-06-09:
  - applied [M3 theme](https://material.angular.io/guide/theming).
  - minor aesthetic changes in some libraries.

## 8.1.2

- 2024-06-07:
  - added `class="mat-X"` for each `color="X"` (e.g. `class="mat-primary"` wherever there is a `color="primary"`) to allow transitioning to Angular Material M3 from M2. This also implies adding it directly to the target element, so in the case of `mat-icon` inside a `button` with `color` the class is added to `mat-icon` directly (unless the button too has the same color). This allows to keep the old M2 clients while using the new M3, because it seems that the compatibility mixin is not effective in some cases like inheritance of `color`, and in the future `color` will be replaced by `class` altogether.
  - changed `h2` to `h3` (`h2` is too big in M3).
  - better styles for item editor.
- 2024-06-05:
  - added opt-in for role-dependent thesauri for external IDs part in `@myrmidon/cadmus-part-general-pg`.
  - updated packages.

## 8.1.1

- 2024-05-25:
  - updated packages.
  - added property to `@for` track where possible.

## 8.1.0

- 2024-05-23:
  - ⚠️ updated to Angular 18.
  - bumped all the library versions to 8.1.0 and updated their peer dependencies for Angular 18.
  - migrated to new control flow syntax via `ng g @angular/core:control-flow`.
  - removed `@myrmidon/ngx-dirty-check` package, replacing it with an implementation based on Angular 18 `AbstractControl`'s `events`. This just listens for changes of the pristine state in the root editor form, and updates the dirty property while also emitting the corresponding event.
- 2024-05-22: updated packages and Angular.
- 2024-05-14: updated packages and Angular.
- 2024-05-02: added plugins support to note editor.

## 8.0.2

- 2024-04-30:
  - updated packages.
  - Docker compose fixes.

## 8.0.1

- 2024-04-30:
  - added plugins support to comment editor.
  - updated Angular.
- 2024-04-13: **V3 shell**:
  - migrated to [V2 bricks](https://github.com/vedph/cadmus-bricks-shell-v2#migration-from-v1). All the libraries of V2 repository start from version number 5.x.x and have dropped modules, thus using standalone components, directives, and pipes.
  - ⚠️ replaced `ngx-monaco-editor-v2` and `ngx-markdown` with NG essentials, affecting:
    - `@myrmidon/cadmus-part-general-ui` and `@myrmidon/cadmus-part-general-pg` (for comment, note, token text). These were bumped to version 8.0.0.
    - `@myrmidon/cadmus-part-philology-ui` and `@myrmidon/cadmus-part-philology-ui` (for witnesses). These were bumped to version 8.0.0.
    - `@myrmidon/cadmus-ui`: here Monaco dependency was no longer needed and has been removed.

- 2024-03-23:
  - ⚠️ removed rangy replaced with vanilla JS (`@myrmidon/cadmus-core` bumped to major version 7.0.0). This removes a legacy depenency which also caused issues in newer Angular 17-based apps.
  - added `forChild` to `MarkdownModule` in general and philology parts (`@myrmidon/cadmus-part-general-ui`, `@myrmidon/cadmus-part-philology-ui`).
- 2024-03-21:
  - updated Angular and packages.
  - ⚠️ replaced `ngx-monaco-editor` with [ngx-monaco-editor-v2](https://github.com/miki995/ngx-monaco-editor-v2).
  - updated version for `@myrmidon/cadmus-ui` (6.0.1), `@myrmidon/cadmus-part-general-ui` (7.0.1), `@myrmidon/cadmus-part-philology-ui` (6.0.1) affected by Monaco editor change.
- 2023-11-21:
  - added optional `settings` to `PartDefinition` and honored the optionality of other properties in it. This way, your editor can now access part definition settings for editors via `AppRepository`. Affected libraries: `@myrmidon/cadmus-api`, `@myrmidon/cadmus-core`, `@myrmidon/cadmus-item-editor`, `@myrmidon/cadmus-item-search`.
- 2023-11-17:
  - more load methods added to app state (`@myrmidon/cadmus-state`).
  - update app state flags on flags saved (`@myrmidon/cadmus-flags-ui`).
  - update app state thesauri on thesauri saved (`@myrmidon/cadmus-thesaurus-editor`).

---

## 7.0.0

- 2023-11-09: ⚠️ upgraded to Angular 17.
- 2023-11-06: added **flags editor** route and page. To opt in to use a flags editor:

1. `npm i @myrmidon/cadmus-flags-ui @myrmidon/cadmus-flags-pg --force`
2. add this route to your app routes:

```ts
// cadmus - flags
{
  path: 'flags',
  loadChildren: () =>
    import('@myrmidon/cadmus-flags-pg').then(
      (module) => module.CadmusFlagsPgModule
    ),
},
```

3. add a menu for that route in `app.component.html` (flags editing is reserved to admin users only), e.g. (including thesauri and flags in the same menu):

```html
<!-- profile menu -->
<ng-container *ngIf="user && (user.roles.includes('admin') || user.roles.includes('editor'))">
  <button type="button" mat-button [matMenuTriggerFor]="profileMenu">Profile</button>
  <mat-menu #profileMenu>
    <a mat-menu-item routerLink="/flags"> Flags </a>
    <a mat-menu-item routerLink="/thesauri"> Thesauri </a>
  </mat-menu>
</ng-container>
```

- 2023-11-04: added `addFlags` to API service.

- 2023-10-31:
  - updated Angular and packages.
  - fixed missing `@Output` decorator in an event in a thesaurus list component.
  - removed legacy options (hash navigation) from router config:

```ts
RouterModule.forRoot(routes, {
  initialNavigation: 'enabledBlocking',
  useHash: true,
}),
```

- 2023-10-05:
  - updated Angular.
  - updated packages (`@myrmidon/cadmus-graph-ui-ex`).
- ⚠️ 2023-10-03: removed ELF dependencies. For trivial repositories like this, we can dispose of more powerful libraries and just use vanilla Angular. This makes the UI more robust and easier to use for newcomers.
  - updated Angular and packages.
  - refactored `@myrmidon/cadmus-graph-ui` (bumped to 6.0.0) to replace ELF with simpler repository from `@myrmidon/paged-data-browsers`.
  - refactored `@myrmidon/cadmus-item-editor` (bumped to 6.0.0) to replace ELF with simpler repository from `@myrmidon/paged-data-browsers`.
  - refactored `@myrmidon/cadmus-item-list` (bumped to 6.0.0) to replace ELF with simpler repository from `@myrmidon/paged-data-browsers`.
  - refactored `@myrmidon/cadmus-item-search` (bumped to 6.0.0) to replace ELF with simpler repository from `@myrmidon/paged-data-browsers`.
  - refactored `@myrmidon/cadmus-thesaurus-list` (bumped to 6.0.0) to replace ELF with simpler repository from `@myrmidon/paged-data-browsers`.
  - refactored `@myrmidon/cadmus-state` (bumped to 6.0.0) to replace ELF with simpler repository from `@myrmidon/paged-data-browsers`.
  - refactored `@myrmidon/cadmus-thesaurus-ui` (bumped to 6.0.0) to replace ELF with simpler repository from `@myrmidon/paged-data-browsers`.
  - refactored `@myrmidon/cadmus-ui-pg` (bumped to 6.0.0) to replace ELF with simpler repository from `@myrmidon/paged-data-browsers`.
- 2023-09-28: enabled download in thesaurus list even when import setting is not enabled.

## 6.0.2

- 2023-09-24:
  - added upload service to `@myrmidon/cadmus-api`.
  - added thesaurus download and thesauri import to thesaurus list in `@myrmidon/cadmus-thesaurus-list`. Note that for importing you must opt-in by setting an env variable like this: `window.__env.thesImportEnabled = true;`. At any rate, import is available only to admin users. To enable import on the server side, be sure to import `Cadmus.Api.Controllers.Import` in your API project.
  - fixes to list layout in `@myrmidon/cadmus-item-list`.
  - fixes to list layout in `@myrmidon/cadmus-item-search`.
  - fixes to list layout in `@myrmidon/cadmus-graph-ui`.
- 2023-09-22:
  - updated Angular and packages.
  - added method `getItemGroupIds` to item service in `@myrmidon/cadmus-api`.
- 2023-09-04: updated Angular.
- 2023-07-17:
  - updated packages.
  - set default internal link for most asserted composite IDs used in general parts (except comments).
- 2023-07-05:
  - added `noErrIfNotFound` for item service `getPartFromTypeAndRole`.
  - added `noErrIfNotFound` for item service `getItem`.
- 2023-07-01: updated Angular.
- 2023-06-23: more controls for triple literal (`@myrmidon/cadmus-graph-ui@5.0.3`).

## 6.0.1

- 2023-06-16:
  - updated Angular.
  - refactored Docker compose script for PostgreSQL.
- 2023-05-26:
  - fix default facet in new item.
  - removed stale code from events.
  - refactored event editor for related entities.
- 2023-05-25: fix validation in triple editor (conditional validator did not work because control value was not up to date when evaluating).

## 6.0.0

- ⚠️ 2023-05-22: breaking changes for parts using the new [asserted composite ID](https://github.com/vedph/cadmus-bricks-shell/blob/master/projects/myrmidon/cadmus-refs-asserted-ids/README.md#asserted-composite-id):
  - refactored _pin links part_ and _pin links fragment_ (`@myrmidon/cadmus-part-general-ui`, `@myrmidon/cadmus-part-general-pg`: bump version to 6.0.0): links are now of type `AssertedCompositeId` (from bricks).
  - refactored related entity ID for _historical events part_: ID now is an `AssertedCompositeId` rather than a string.
  - refactored comments for _comments part and fragment_: `externalIds` (an array of items of type `AssertedId`) now is `links`, an array of items of type `AssertedCompositeId`.

## 5.0.0

- 2023-05-19:
  - preserve content for graph page in `CadmusGraphPgEx`.
  - added move to source capability to `CadmusGraphPgEx`.
- 2023-05-16: updated source type filters in graph UI (`@myrmidon/cadmus-graph-ui`).
- 2023-05-11: updated to Angular 16.
- 2023-04-28: added `this.roleIdInThesauri = true;` to comment, names, and note parts.
- 2023-04-21: added `this.roleIdInThesauri = true;` to the historical events part, thus enabling it to have role-dependent thesauri like the categories part.

## 4.1.0

- 2023-03-11:
  - moved imaging parts (gallery image annotations part) out of general parts into its own library, removing unnecessary packages from this demo.
  - better UI layout in categories and index keywords.
- 2023-03-07: updated packages.

## 4.0.12

- 2023-03-02:
  - added gallery image annotations part, using the [image gallery bricks](https://github.com/vedph/cadmus-bricks-shell/blob/master/projects/myrmidon/cadmus-img-gallery/README.md). In the demo shell I added new modules (`CadmusImgAnnotatorModule`, `CadmusImgGalleryModule`) and an `img_anno_eid` index lookup definition to let users play with references to image annotations via EID. Also, the gallery requires additional injection providers in `app.module`, and the following libraries:
    - `@myrmidon/cadmus-img-annotator` (brick)
    - `@myrmidon/cadmus-img-gallery` (brick)
    - `@recogito/annotorious` which also requires adding CSS to `angular.json`.
  - updated Angular.
- 2023-02-27:
  - added `tag` to historical event.
  - added feature: role ID suffix for thesauri (in `edit-part-feature-base.ts`): this is a new opt-in mechanism by which a part can request its thesauri IDs to be suffixed by its role ID (preceded by underscore). The categories part now opts into this new mechanism, so that you can have multiple categories parts each with its own, distinct set of categories. To opt in, just add `this.roleIdInThesauri = true;` in your feature component constructor: the part will then request suffixed thesauri. For instance, the categories part, which requests a `categories` thesaurus, when having a role equal to `eras` will rather request a `categories_eras` thesaurus to the server. Still, the returned set key will not change: its name will still be `categories`, so that the part code is not broken, but in fact the content of the thesaurus was got from `categories_eras` (which is still the ID of the thesaurus keyed under `categories`). If some of the requested thesauri need not to change, just add an alias thesaurus with the role suffix, pointing to the original thesaurus.
- 2023-02-26: multiple chronotopes in historical event (`@myrmidon/cadmus-part-general-ui`).
- 2023-02-24: added pin links fragment layer (`@myrmidon/cadmus-part-general-ui` and (`@myrmidon/cadmus-part-general-pg`)).
- 2023-02-22:
  - updated Angular.
  - fix to event editor: relation reset when picking lookup item (`@myrmidon/cadmus-part-general-ui`).
- 2023-02-17:
  - edited node as a bindable property in graph node list (`@myrmidon/cadmus-graph-ui`).
  - refactored API graph service (`@myrmidon/cadmus-api`).
  - replaced graph lookup component with the generic lookup brick (`@myrmidon/cadmus-graph-ui`; added `GraphNodeLookupService`).
- 2023-02-15: added optional `tag` to pin links part entries (`@myrmidon/cadmus-part-general-ui` and `@myrmidon/cadmus-part-general-pg`).

## 4.0.11

- 2023-02-15: improvements to graph UI.
- 2023-02-14:
  - updated Angular and packages.
  - clear user list cache on new registered user in `RegisterUserPageComponent`.
- 2023-02-07:
  - fix to chronotopes part.
  - use contrast color in Th-Scopes tab in item editor.
  - cut tail `.-` in filtering related event thesauri.

## 4.0.10

- 2023-02-06: changes to binding in bibliography-entry; chronotopes-part; comment-editor; doc-references-part; external-ids-part; historical-date-part; historical-event-editor; index-keyword; tiled-data; quotation-entry. These reflect the new bricks (mostly assertions or chronotopes), whose binding has been fixed so that now the initial-property hack is no more required.
- 2023-02-03:
  - fixed a label in chronotopes part.
  - updated packages and Angular.
- 2023-02-01: fixed a label in `@myrmidon/cadmus-graph-ui`.

## 4.0.9

- 2023-01-25: minor refactorings in historical event editor.
- 2023-01-24: added lookup to historical event editor. To test this, just add an `eid` metadatum to an item's metadata part, and then in another item events part refer to its value via lookup.
- 2023-01-22: changed historical events part related events thesaurus so that it uses `:` as separator.
- 2023-01-20: updated Angular and packages.
- 2023-01-17:
  - fix null in comment editor `getValue`.
  - added `TextLayerService.getTextFragment` to be used by orthography layer when comparing the original with the standard form.
  - added `frText` display to all the layer fragment editors requiring it (orthography, apparatus, quotations, witnesses).
- 2023-01-16: updated Angular and packages.
- 2023-01-05: added more methods to `ColorService` in `@myrmidon/cadmus-ui` (getting them from `cadmus-show-app`).

## 4.0.8

- 2022-12-22:
  - fix to thesaurus editor validation (`@myrmidon/cadmus-thesaurus-ui`).
  - upgraded Monaco editor changing the glob in `angular.json` to:

```json
{
  "glob": "**/*",
  "input": "node_modules/monaco-editor",
  "output": "assets/monaco-editor"
}
```

- 2022-12-19:
  - added lookup pipe to event relations list in historical event editor (`@myrmidon/cadmus-part-general-ui`).
  - updated packages.
- 2022-12-15:
  - added `flatLookup` pipe to event type in part editor (`@myrmidon/cadmus-part-general-ui`).
  - updated Angular.
  - aesthetics for philology parts, thesaurus list and UI (`@myrmidon/cadmus-part-philology-ui`, `@myrmidon/cadmus-thesaurus-list`, `@myrmidon/cadmus-thesaurus-ui`).

## 4.0.7

- 2022-12-22: fixed missing label in thesaurus add node button (`@myrmidon/cadmus-thesaurus-ui`).
- 2022-12-15: fixes:
  - wrong available parts list after saving a new item with a facet not equal to the default one (`@myrmidon/cadmus-item-editor`).
  - refresh in items list did not reload page 1 (`@myrmidon/cadmus-item-list`).
- 2022-12-14: fixed label position for note in `@myrmidon/cadmus-part-general-ui`.

## 4.0.6

- 2022-12-14:
  - updated Angular.
  - minor compilation fixes in item editor and item list.

## 4.0.5

- 2022-12-03:
  - fixed flags not displayed correctly in item editor.
  - fixed item list not in synch after item saved from editor.
  - export repositories from item list and thesaurus list.
  - changed input of flags and facets badge so that both definitions and value are input at the same time.

## 4.0.4

- 2022-12-02:
  - added repository reset to layer editors when initing them.
  - added thesaurus to orthography tags.

## 4.0.3

- 2022-12-02: fixed identity update on saving new part not reflected in editor's data (`@myrmidon/cadmus-state`, `@myrmidon-cadmus-ui`).

## 4.0.2

- 2022-12-01: updated packages.

## 4.0.1

- 2022-11-30:
  - fixes to `@myrmidon/cadmus-ui` and `@myrmidon/cadmus-state` for newly created parts.
  - allow `null` in `updateForm` part/fragment editors to make TS compiler happy.

## 4.0.0

- 2022-11-30:
  - **breaking change**: renamed thesaurus `categories` as `comment-categories` for comment part/fragment. This allows using different categories for comments and categories parts. Should you need to use the same categories, just create a thesaurus alias.
  - removed `@angular/flex-layout` from `@myrmidon/cadmus-graph-ui`, `@myrmidon/cadmus-item-editor`, `@myrmidon/cadmus-item-list`, `@myrmidon/cadmus-item-search`, `@myrmidon/cadmus-thesaurus-list`, `@myrmidon/cadmus-thesaurus-ui`, tiled text layer part and token text layer part.
  - removed `@angular/flex-layout` package from app.
- 2022-11-25: added `PinLinksPart`.
- 2022-11-24:
  - minor fixes to `@myrmidon/cadmus-item-list` and `@myrmidon/cadmus-ui`.
  - `@myrmidon/cadmus-item-editor`: wider buttons space.
  - removed `CadmusValidators` (they are now under `@myrmidon/ng-tools` as `NgxToolsValidators`)
- 2022-11-08:
  - updated Angular.
  - changed prefix building in historical event editor.
  - added lookup pipe to selected event type in historical event editor.

The following history refers to version 1.

## 3.1.5

- 2022-11-03:
  - updated Angular and packages.
  - fixes to events editor.
  - hierarchical thesauri for events and relations in events editor. When specified, selecting an event type triggers filtering of relations according to the selected ID prefix. This is equal to the ID of the selected entry up to the last dot, i.e. from event type `person.crm:E67_birth` we filter all the relation entries starting with `person.`. This allows different granularity levels in filtering: for instance, should we have `person.birth.crm:E67_birth` (prefix `person.birth.`), we could have two relation entries `person.birth.P96_by_mother` and `person.birth.P97_from_father`, which are available only when a person's birth event is selected (rather than just a person's event). If no thesauri are specified, you can just fill the IDs without constraints.

## 3.1.4

- 2022-10-25:
  - in `@myrmidon/cadmus-core` fix to `textLayerService.selHasAnySpan`: check for SPAN element did not stop when adding a new selection and another selection in the context of the same ancestor is found after the insertion point.
  - updated `rangy` to 1.3.1.
  - updated Angular.

## 3.1.3

- 2022-10-10:
  - preview samples fixes.
  - updated Angular.

## 3.1.2

- 2022-10-04:
  - changed two endpoint addresses in preview API service. This affected `@myrmidon/cadmus-api` and `@myrmidon/cadmus-preview-ui`.
  - updated Angular.
  - added styles for apparatus preview.
- 2022-09-14: updated Angular.

## 3.1.1

- 2022-08-21: added matching mode to flags in items filter, API service, and core models. Now items can be filtered by flags not only by looking at all the flags set, but also to any flag set, all flags clear, and any flags clear. Affected libraries:
  - cadmus-core
  - cadmus-api
  - cadmus-state
  - cadmus-item-list
  - cadmus-item-editor
- 2022-08-08:
  - added preview service to `cadmus-api` and increased its version number.
  - added preview keys to app state in `cadmus-state` and increased its version number.
  - added preview button in item editor when preview is available (`cadmus-item-editor`).
  - replaced deprecated `substr` with `substring` in the above libraries and in `cadmus-core`, `cadmus-part-general-ui`, `cadmus-profile-core`, `cadmus-thesaurus-ui`, `cadmus-ui`, `cadmus-ui-pg`, `cadmus-graph-pg` increasing their version numbers.
  - added `cadmus-preview-ui` and `cadmus-preview-pg`.
- 2022-08-07: updated Angular.
- 2022-08-05: thesauri names for proper names/chronotopes.

## 3.1.0

- 2022-08-04: replaced `ExternalId` with `AssertedId` in comments and removed dependency from `@myrmidon/cadmus-refs-external-ids` (in `cadmus-part-general-ui` and `cadmus-part-general-pg`).
- 2022-08-02: fixes to `HistoricalEventEditor` and `NamesPartComponent`. Minor fix to `ThesaurusTreeComponent` template (removed redundant `?`).
- 2022-07-30: raised length limits for apparatus fragment notes.
- 2022-07-19: historical event editor fixes.
- 2022-07-14: updated Angular.
- 2022-07-10: updated Angular.

## 3.0.0

- 2022-06-11: upgraded to Angular 14; refactored all the forms (except those related to lookups) to typed.
- 2022-05-31: updated API version in Docker scripts.

- 2022-05-21:
  - upgraded Angular.
  - fixed historical events chronotope visualization in events list (`cadmus-part-general-ui`).

## 2.0.3

- 2022-04-29:
  - upgraded Angular to 13.3.5.
  - fixed item editor flags on logout/login.
  - fixed item search layout.
- 2022-03-19: removed moment and fixes to metadata part editor. Libraries affected: cadmus-item-editor, cadmus-item-list, cadmus-item-search, cadmus-part-general-ui, cadmus-ui.

## 2.0.1

- 2022-03-10: upgraded Angular to 13.2.6.
- added in `tsconfig.json` `"allowSyntheticDefaultImports": true` in order to work around [this issue](https://github.com/urish/ngx-moment/issues/275) in `ngx-moment`.

## 2.0.0

- 2022-03-01: upgraded Angular to 13.2.4.
- 2022-02-13: `ModelEditorComponentBase`: internally access `model` via private member rather than property setter/getter. Using the setter would unnecessarily trigger `onModelSet`.
- 2022-01-31: removed `DocReference`, `PhysicalDimension` and `PhysicalSize` interfaces from models (these are now in bricks). Upgraded Angular to 13.2.0.
- 2022-01-16: added `ChronotopesPart` to `cadmus-part-general-ui` and `cadmus-part-general-pg`. Image: 2.0.1.
- 2022-01-04: added `MetadataPart` to `cadmus-part-general-ui` and `cadmus-part-general-pg`. Removed physical size from `cadmus-ui` (now moved to bricks), increasing `cadmus-ui` version to 2.0.0.
- 2021-12-20: upgraded Angular and fixed ID passed via `getItemLayerInfo` in state library.
- 2021-12-18: recreated an Angular 13.0.4 workspace and moved old shell libraries into it while refactoring:
  - auth-related libraries replaced with `@myrmidon/auth-jwt-login` and `@myrmidon/auth-jwt-admin`.
  - base model editor slightly refactored to use new services.
  - generic models and their editors replaced with bricks.
  - comment part and fragment now uses `ExternalId`'s for IDs rather than an array of strings. This is also reflected in the backend models (`Cadmus.Parts` from version 2.7.0, `Cadmus.Seed.Parts` from version 1.5.0).
  - Cadmus material removed, and replaced by more granular imports in each Material consumer.
