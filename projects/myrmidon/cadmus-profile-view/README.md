# CadmusProfileView

Views of a Cadmus profile. The library currently provides `FacetGraphComponent` (`cadmus-facet-graph`), an interactive graph of facets and their parts. It is rendered in 2D or 3D as a force-directed graph.

- [CadmusProfileView](#cadmusprofileview)
  - [Installation](#installation)
  - [Facet Graph](#facet-graph)
    - [What the Graph Shows](#what-the-graph-shows)
    - [Interaction](#interaction)
    - [Usage](#usage)
    - [API](#api)
    - [View Options](#view-options)
    - [Exporting SVG](#exporting-svg)
    - [Rendering Engine](#rendering-engine)
    - [Building Blocks](#building-blocks)
    - [Styling](#styling)
  - [Testing](#testing)

## Installation

```bash
npm i @myrmidon/cadmus-profile-view
```

Peer dependencies:

- Angular 22 (`@angular/common`, `@angular/core`, `@angular/forms` for signal forms, `@angular/material`).
- `@myrmidon/cadmus-core` (facet models), `@myrmidon/ngx-tools` (`ColorService`, used for the contrast color of node labels).
- `force-graph` (2D), `3d-force-graph` and `three` (3D), and `d3-force` (collision force).

The graph libraries are loaded **lazily** when the component first renders. three.js is loaded only when the 3D mode is first used, so none of them adds to your main bundle. If your app does not use 3D, you still need these packages installed, because the bundler must resolve the dynamic imports. The 3D chunk is simply never downloaded.

## Facet Graph

### What the Graph Shows

Each **facet** is a rounded card filled with the facet color. Its label color is picked for the best contrast against that fill. Each **part** is a circle filled with the part color and linked to its facet. When a part definition has a **role ID**, the role is the link's label.

So that the graph stays readable:

- **Shared parts**: by default, a part type used by several facets is a single node, linked to all of them. Its name and color come from its first definition, in the order of the facets, so they do not change when facets are hidden. A shared node is bigger and has a double ring. You can turn sharing off to give each facet its own part nodes.
- **Required parts** have solid links. Optional parts have dashed links.
- **Parallel links** are curved and spread apart. These are links between the same facet and part type with different roles, such as text layers.
- **Facets are checkable** in the side panel, and all are checked at first. A facet appears or disappears with a fade. Its parts are placed near their neighbors, so the existing layout is kept.

### Interaction

- Drag the background to pan and use the wheel to zoom (orbit, zoom and pan in 3D). Drag a node to move it: it then stays pinned where you dropped it (in 2D, a small dot marks pinned nodes), until you re-run the layout.
- Hover a node or link to highlight its neighborhood and see a tooltip. Click a node to select it and open a details card (facet description, part definitions, the facets sharing a part, and so on). Click the background or press the close button to clear the selection. Hovering a facet in the panel highlights it in the graph.
- The **toolbar** toggles the panel and switches between 2D and 3D. It also has buttons to zoom in or out, zoom to fit, re-run the layout, and export SVG.
- The **panel** lists the facets with their color and part count. It has a filter, "all", "none" and "invert" buttons, and a "show only this facet" button per facet. It also holds the [view options](#view-options).
- The graph **fills its container** and follows its size. On narrow containers (below 720px) the panel becomes an overlay with a scrim. After each change, the view zooms to fit once the layout settles, unless you have zoomed or panned in the meantime.
- The colors follow the Material theme, including dark mode, and update when the theme changes. Animations respect `prefers-reduced-motion`. The stage has an ARIA summary of the graph, and all controls have labels and tooltips.

### Usage

Import the standalone component and pass it the facets. The host element must have a size: the component fills it.

```ts
import { Component, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { AppRepository } from "@myrmidon/cadmus-state";
import { FacetGraphComponent } from "@myrmidon/cadmus-profile-view";

@Component({
  selector: "app-facet-graph-page",
  imports: [FacetGraphComponent],
  template: `<cadmus-facet-graph class="graph" [facets]="facets() || []" />`,
  styles: `
    :host {
      display: block;
      height: calc(100dvh - 120px);
    }
    .graph {
      height: 100%;
    }
  `,
})
export class FacetGraphPageComponent {
  private readonly _repository = inject(AppRepository);
  public readonly facets = toSignal(this._repository.facets$, {
    initialValue: [],
  });
}
```

This shell includes such a page, at route `facets/graph` (menu item "Facets"): see `src/app/facet-graph-page`. It also loads the facets if the repository has not loaded them yet, and has a reload button.

Most of the state is two-way bindable, so a page can persist it or set it up:

```html
<cadmus-facet-graph [facets]="facets()" [(hiddenFacetIds)]="hidden" [(mode)]="mode" [(viewOptions)]="options" [(panelOpen)]="panelOpen" exportFileName="my-profile" (nodeSelect)="onNodeSelect($event)" />
```

### API

Inputs:

| name             | type                | default         | description                                           |
| ---------------- | ------------------- | --------------- | ----------------------------------------------------- |
| `facets`         | `FacetDefinition[]` | `[]`            | the facets to display.                                |
| `exportFileName` | `string`            | `cadmus-facets` | the name of the exported SVG file, without extension. |

Models (two-way bindable):

| name             | type                    | default                            | description                                                                                                                 |
| ---------------- | ----------------------- | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `hiddenFacetIds` | `string[]`              | `[]`                               | the IDs of the unchecked facets. The graph tracks unchecked facets, not checked ones, so new facets are visible by default. |
| `mode`           | `'2d' \| '3d'`          | `'2d'`                             | the rendering mode. If the 3D engine cannot start (e.g. no WebGL), the component falls back to 2D and shows an error.       |
| `viewOptions`    | `FacetGraphViewOptions` | `DEFAULT_FACET_GRAPH_VIEW_OPTIONS` | the [view options](#view-options).                                                                                          |
| `panelOpen`      | `boolean`               | `true`                             | true when the side panel is open.                                                                                           |

Outputs:

| name         | type                         | description                                                             |
| ------------ | ---------------------------- | ----------------------------------------------------------------------- |
| `nodeSelect` | `FacetGraphNodeData \| null` | emitted when the user selects a node, or clears the selection (`null`). |

Public methods, which you can call through a `viewChild` reference:

- `zoomToFit()`, `zoomBy(factor)`, `relayout()`, `toggleMode()`, `togglePanel()`.
- `exportSvg()` downloads the SVG. `buildSvg()` returns the SVG code, or `null` when the graph is not ready.
- `setFacetChecked(id, checked)`, `checkAll()`, `uncheckAll()`, `invertChecked()`, `showOnly(id)`.
- `selectNode(nodeId | null)`, `highlightFacet(facetId | null)`.

Read-only signals are also available, e.g. `graphData()` (the current nodes and links), `stats()`, `selectedNode()`, `loading()` and `error()`.

### View Options

Users change these in the panel, which edits the `viewOptions` model through a signal form:

| option        | default | description                                                                                      |
| ------------- | ------- | ------------------------------------------------------------------------------------------------ |
| `sharedParts` | `true`  | one node per part type, linked to all its facets; when false, each facet has its own part nodes. |
| `partLabel`   | `name`  | the label of parts: `name` (human-friendly name), `type` (type ID), or `none`.                   |
| `roleLabels`  | `true`  | show role IDs on links. The layout makes links longer to leave room for them.                    |
| `autoFit`     | `true`  | zoom to fit after each change and resize, unless the user has zoomed or panned since.            |
| `legend`      | `true`  | show the legend.                                                                                 |

Labels hide automatically when they would be too small to read at the current zoom.

### Exporting SVG

The export button (or `exportSvg()`) downloads a standalone SVG of the current graph. The SVG has these features:

- It uses the current positions, colors and visibility. Hidden labels stay hidden, and dimmed nodes keep their opacity.
- Its view box fits the whole graph, whatever the current zoom.
- It uses the theme's background and font. The font list always ends with a generic family, so viewers never fall back to a serif font.

In 3D, the export is a projection of the current view: what you see, flattened. Facets are drawn as cards and parts as circles, like in 2D.

The SVG is built by the pure function `buildFacetGraphSvg(snapshot, measure?, padding?, scale?)`. You can also use it on your own data: see [Building Blocks](#building-blocks).

### Rendering Engine

The component gets its rendering libraries from the `FACET_GRAPH_ENGINE_LOADER` token. Its default, `loadDefaultFacetGraphEngine`, lazily imports `force-graph` for 2D, and `3d-force-graph` plus a small subset of three.js for 3D. Override the token to provide a different engine, for instance a fake one in unit tests:

```ts
import { FACET_GRAPH_ENGINE_LOADER } from "@myrmidon/cadmus-profile-view";

TestBed.configureTestingModule({
  imports: [FacetGraphComponent],
  providers: [provideZonelessChangeDetection(), { provide: FACET_GRAPH_ENGINE_LOADER, useValue: async () => fakeEngine }],
});
```

An engine is `{ create(container): graph; three?: FacetGraphThree }`. Here `graph` has the chainable API of force-graph or 3d-force-graph. See the component's spec for a complete fake engine.

### Building Blocks

The component's logic is built on pure functions, which are exported and tested separately:

- `buildFacetGraph(facets, hiddenFacetIds, { sharedParts, getContrastColor? })` returns a `FacetGraphData` (`nodes`, `links`). Node IDs follow these patterns:
  - `f:<facetId>` for facets.
  - `p:<typeId>` for shared parts.
  - `p:<facetId>:<typeId>` for unshared parts.

  Links carry the facet, the part definition, the role ID, whether the part is required, and the curvature for parallel links.

- `normalizeColorKey(key, fallback)` normalizes a Cadmus color key (`rrggbb` or `rgb`, with or without `#`) to `#rrggbb`. The fallback colors are `FACET_FALLBACK_COLOR` and `PART_FALLBACK_COLOR`.
- `getFacetNodeId`, `getPartNodeId`, `getLinkGeometry` (the middle point and angle of a link, curved or straight), and `truncateText`.
- `buildFacetGraphSvg(snapshot, measure?, padding?, scale?)` renders a `FacetGraphSnapshot` (positioned nodes and links, plus a `FacetGraphSvgTheme`) as SVG code. You can also use `escapeXml`, `estimateTextWidth` and `getReadableAngle`.

### Styling

The component uses Material system tokens, such as `--mat-sys-surface`, `--mat-sys-on-surface`, `--mat-sys-outline-variant` and `--mat-sys-primary`. The panel, toolbar and cards all follow your theme, and the graph's canvas colors are taken from the same tokens.

The host is a block element that fills its container (`width: 100%; height: 100%`). Give it a height, either directly or through a sized parent.

## Testing

```bash
npm run test:prv
```

From the workspace, this runs the unit tests of the builder, the SVG renderer, and the component (with a fake engine, as jsdom has neither canvas nor WebGL).
