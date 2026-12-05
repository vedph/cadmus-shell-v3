import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  effect,
  ElementRef,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import type * as Three from 'three';
import { forceCollide } from 'd3-force';

import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';

import { ColorService } from '@myrmidon/ngx-tools';
import { FacetDefinition } from '@myrmidon/cadmus-core';

import {
  DEFAULT_FACET_GRAPH_VIEW_OPTIONS,
  FacetGraphData,
  FacetGraphLinkData,
  FacetGraphMode,
  FacetGraphNodeData,
  FacetGraphViewOptions,
} from '../../facet-graph.models';
import {
  buildFacetGraph,
  FACET_FALLBACK_COLOR,
  getFacetNodeId,
  normalizeColorKey,
  getLinkGeometry,
  truncateText,
} from '../../facet-graph-builder';
import {
  buildFacetGraphSvg,
  escapeXml,
  FacetGraphSnapshot,
  FacetGraphSvgTheme,
  getReadableAngle,
  TextMeasurer,
} from '../../facet-graph-svg';
import {
  FACET_GRAPH_ENGINE_LOADER,
  FacetGraphEngine,
} from '../../facet-graph-engine';
import type { FacetGraphThree } from '../../facet-graph-three';

/**
 * The duration of fade in/out transitions of nodes and links, in ms.
 */
const FADE_MS = 450;
/**
 * The opacity of nodes and links out of focus while a node is hovered or
 * selected.
 */
const DIM_ALPHA = 0.12;
/**
 * The width below which the component switches to its compact layout.
 */
const COMPACT_WIDTH = 720;
/**
 * The minimum interval between automatic fits while the layout changes.
 */
const FIT_INTERVAL_MS = 900;
/**
 * The maximum zoom of an automatic fit in 2D.
 */
const MAX_FIT_ZOOM = 2;

/** Font sizes, in graph units. */
const FACET_FONT_SIZE = 12;
const PART_FONT_SIZE = 9;
const LINK_FONT_SIZE = 7.5;
/** Minimum on-screen size (px) for drawing part and link labels. */
const MIN_LABEL_PX = 5.5;

/**
 * A graph node in the simulation: the node data plus the properties set
 * by the layout engine and by this component.
 */
interface SimNode extends FacetGraphNodeData {
  x?: number;
  y?: number;
  z?: number;
  vx?: number;
  vy?: number;
  vz?: number;
  fx?: number;
  fy?: number;
  fz?: number;
  /** The time the node was added, for fade-in; 0 if not fading in. */
  __born: number;
  /** The time the node was removed, for fade-out; 0 if alive. */
  __dying: number;
  /** The width of a facet card in 2D, as last drawn. */
  __w?: number;
  /** The height of a facet card in 2D, as last drawn. */
  __h?: number;
  /** The 3D object representing the node. */
  __obj?: Three.Object3D;
}

/**
 * A graph link in the simulation.
 */
interface SimLink extends Omit<FacetGraphLinkData, 'source' | 'target'> {
  source: SimNode;
  target: SimNode;
  __born: number;
  __dying: number;
  /** The 3D label of the link, if any. */
  __obj?: Three.Object3D;
}

/**
 * The colors and font used to draw the graph, resolved from the
 * Material theme.
 */
interface FacetGraphPalette {
  text: string;
  muted: string;
  surface: string;
  outline: string;
  primary: string;
  fontFamily: string;
}

const FALLBACK_PALETTE: FacetGraphPalette = {
  text: '#1d1b20',
  muted: '#49454f',
  surface: '#fdfcff',
  outline: '#79747e',
  primary: '#005cbb',
  fontFamily: 'Roboto, "Helvetica Neue", sans-serif',
};

/**
 * Ensure that the specified CSS font family ends with a generic family, so
 * that texts (e.g. in an exported SVG) never fall back to a serif font when
 * the preferred font is not available.
 *
 * @param fontFamily The font family, e.g. `Roboto`.
 * @returns The font family with a generic fallback, e.g. `Roboto, sans-serif`.
 */
export function withGenericFont(fontFamily: string | null | undefined): string {
  const family = fontFamily?.trim();
  if (!family) return FALLBACK_PALETTE.fontFamily;
  return /(^|,)\s*(sans-serif|serif|monospace|system-ui|cursive|fantasy)\s*$/i.test(
    family,
  )
    ? family
    : `${family}, "Helvetica Neue", Arial, sans-serif`;
}

/**
 * Convert a CSS color (`#rgb`, `#rrggbb`, `rgb()` or `rgba()`) into an
 * `rgba()` color with the specified alpha, multiplied by the color's own
 * alpha if any. Other formats are returned unchanged.
 *
 * @param color The color.
 * @param alpha The alpha (0-1).
 */
export function withAlpha(color: string, alpha: number): string {
  const a = Math.max(0, Math.min(1, alpha));
  let m = color.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (m) {
    const hex =
      m[1].length === 3
        ? m[1]
            .split('')
            .map((c) => c + c)
            .join('')
        : m[1];
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    return `rgba(${r},${g},${b},${a})`;
  }
  m = color.match(
    /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i,
  );
  if (m) {
    let own = 1;
    if (m[4]) {
      own = m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
    }
    return `rgba(${m[1]},${m[2]},${m[3]},${Math.round(a * own * 1000) / 1000})`;
  }
  return color;
}

/**
 * Interactive force-directed graph of facets and their parts, in 2D or 3D.
 *
 * Each checked facet is a node (a card filled with the facet color), linked
 * to a node (a circle filled with the part color) for each of its parts.
 * The role ID of a part, if any, labels its link. Users can check and
 * uncheck facets to add or remove them from the graph, zoom, pan, drag
 * nodes (which pins them), switch between 2D and 3D, inspect nodes, change
 * view options, and export the graph as SVG.
 */
@Component({
  selector: 'cadmus-facet-graph',
  imports: [
    FormField,
    MatButtonModule,
    MatCheckboxModule,
    MatDividerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatTooltipModule,
  ],
  templateUrl: './facet-graph.component.html',
  styleUrl: './facet-graph.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FacetGraphComponent {
  private readonly _host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly _doc = inject(DOCUMENT);
  private readonly _colorService = inject(ColorService);
  private readonly _loadEngine = inject(FACET_GRAPH_ENGINE_LOADER);

  private readonly _graphHost =
    viewChild.required<ElementRef<HTMLDivElement>>('graphHost');

  // --- public API -------------------------------------------------------

  /**
   * The facets to display.
   */
  public readonly facets = input<FacetDefinition[]>([]);

  /**
   * The IDs of the facets which are unchecked, i.e. excluded from the
   * graph. By default this is empty, so that all the facets are checked,
   * including any facet added later.
   */
  public readonly hiddenFacetIds = model<string[]>([]);

  /**
   * The rendering mode.
   */
  public readonly mode = model<FacetGraphMode>('2d');

  /**
   * The view options.
   */
  public readonly viewOptions = model<FacetGraphViewOptions>({
    ...DEFAULT_FACET_GRAPH_VIEW_OPTIONS,
  });

  /**
   * True to show the side panel with the facets list and view options
   * when there is enough space. In the compact layout the panel is always
   * initially closed, and can be opened as an overlay.
   */
  public readonly panelOpen = model<boolean>(true);

  /**
   * The name of the exported SVG file, without extension.
   */
  public readonly exportFileName = input<string>('cadmus-facets');

  /**
   * Emitted when the selected node changes; null when deselected.
   */
  public readonly nodeSelect = output<FacetGraphNodeData | null>();

  // --- state -------------------------------------------------------------

  /** The facets filter form. */
  public readonly filterForm = form(signal({ filter: '' }));
  /** The view options form, bound to `viewOptions`. */
  public readonly optionsForm = form(this.viewOptions);

  /** True while the rendering engine is loading. */
  public readonly loading = signal<boolean>(false);
  /** The last rendering error, if any. */
  public readonly error = signal<string | null>(null);
  /** True when the component is too narrow for the side-by-side layout. */
  public readonly compact = signal<boolean>(false);
  /** True when the panel is open in the compact layout. */
  public readonly compactPanelOpen = signal<boolean>(false);
  /** True when the panel is visible in the current layout. */
  public readonly isPanelVisible = computed(() =>
    this.compact() ? this.compactPanelOpen() : this.panelOpen(),
  );

  /** The ID of the hovered node or link, if any. */
  public readonly hovered = signal<{
    kind: 'node' | 'link';
    id: string;
  } | null>(null);
  /** The ID of the selected node, if any. */
  public readonly selectedId = signal<string | null>(null);

  /** The set of the hidden facet IDs. */
  public readonly hiddenSet = computed(
    () => new Set(this.hiddenFacetIds()),
  );

  /** The facets matching the filter, if any. */
  public readonly filteredFacets = computed(() => {
    const filter = this.filterForm.filter().value().trim().toLowerCase();
    const facets = this.facets() || [];
    if (!filter) return facets;
    return facets.filter(
      (f) =>
        f.id.toLowerCase().includes(filter) ||
        f.label?.toLowerCase().includes(filter) ||
        f.description?.toLowerCase().includes(filter),
    );
  });

  /** The count of checked facets. */
  public readonly checkedCount = computed(() => {
    const hidden = this.hiddenSet();
    return (this.facets() || []).filter((f) => !hidden.has(f.id)).length;
  });

  /** The graph data built from the checked facets. */
  public readonly graphData = computed<FacetGraphData>(() =>
    buildFacetGraph(this.facets() || [], this.hiddenSet(), {
      sharedParts: this.viewOptions().sharedParts,
      getContrastColor: (c) => this._colorService.getContrastColor(c),
    }),
  );

  /** Statistics about the graph. */
  public readonly stats = computed(() => {
    const data = this.graphData();
    let facets = 0;
    for (const n of data.nodes) if (n.kind === 'facet') facets++;
    return {
      facets,
      parts: data.nodes.length - facets,
      links: data.links.length,
    };
  });

  /** The accessible summary of the graph. */
  public readonly ariaSummary = computed(() => {
    const s = this.stats();
    return (
      `Facets graph (${this.mode().toUpperCase()}): ` +
      `${s.facets} facets, ${s.parts} part nodes, ${s.links} links`
    );
  });

  /** The selected node data, if any. */
  public readonly selectedNode = computed<FacetGraphNodeData | null>(() => {
    const id = this.selectedId();
    if (!id) return null;
    return this.graphData().nodes.find((n) => n.id === id) || null;
  });

  /** A map from facet ID to facet definition. */
  public readonly facetMap = computed(() => {
    const map = new Map<string, FacetDefinition>();
    for (const f of this.facets() || []) map.set(f.id, f);
    return map;
  });

  /**
   * The IDs of the nodes and links in focus, i.e. the hovered (or else
   * the selected) node or link and their neighbors; null when nothing is
   * in focus.
   */
  private readonly _focus = computed<{
    nodes: Set<string>;
    links: Set<string>;
  } | null>(() => {
    const data = this.graphData();
    const exists = (t: { kind: 'node' | 'link'; id: string }) =>
      t.kind === 'node'
        ? data.nodes.some((n) => n.id === t.id)
        : data.links.some((l) => l.id === t.id);
    // the hovered object may have gone (e.g. a facet hovered in the list
    // and then unchecked): fall back to the selected node
    let target = this.hovered();
    if (target && !exists(target)) target = null;
    const selectedId = this.selectedId();
    if (!target && selectedId) target = { kind: 'node', id: selectedId };
    if (!target || !exists(target)) return null;

    const nodes = new Set<string>();
    const links = new Set<string>();
    if (target.kind === 'link') {
      const link = data.links.find((l) => l.id === target!.id)!;
      links.add(link.id);
      nodes.add(link.source);
      nodes.add(link.target);
      return { nodes, links };
    }
    nodes.add(target.id);
    for (const link of data.links) {
      if (link.source === target.id || link.target === target.id) {
        links.add(link.id);
        nodes.add(link.source);
        nodes.add(link.target);
      }
    }
    return { nodes, links };
  });

  /** The theme palette, resolved from CSS. */
  private readonly _palette = signal<FacetGraphPalette>(FALLBACK_PALETTE);

  // --- engine ------------------------------------------------------------

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private _graph: any = null;
  private _three?: FacetGraphThree;
  private _graphMode: FacetGraphMode = '2d';
  // incremented at each engine (re)creation, to discard stale loads
  private _engineGen = 0;
  // incremented when a graph instance is ready, to push data into it
  private readonly _graphVersion = signal(0);
  private readonly _viewReady = signal(false);

  private readonly _nodes = new Map<string, SimNode>();
  private readonly _links = new Map<string, SimLink>();
  private _purgeTimer?: ReturnType<typeof setTimeout>;
  // the time of the last automatic fit
  private _lastFit = 0;
  private _fadeFrame = 0;
  private _pendingFit = false;
  // the label options used to configure the forces
  private _forcesKey?: string;
  private _measureCtx?: CanvasRenderingContext2D | null;

  constructor() {
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      this.updatePalette();
      this.observeSize(destroyRef);
      this.observeTheme(destroyRef);
      this._viewReady.set(true);
    });

    // (re)create the engine when the mode changes
    effect(() => {
      const mode = this.mode();
      if (!this._viewReady()) return;
      untracked(() => this.initEngine(mode));
    });

    // push data into the graph when they change
    effect(() => {
      const data = this.graphData();
      if (!this._graphVersion()) return;
      untracked(() => this.updateGraph(data));
    });

    // refresh visuals when the focus changes
    effect(() => {
      this._focus();
      if (!this._graphVersion()) return;
      untracked(() => this.refreshVisuals());
    });

    // labels are drawn on the fly in 2D, but are objects in 3D
    effect(() => {
      const options = this.viewOptions();
      options.partLabel;
      options.roleLabels;
      if (!this._graphVersion()) return;
      untracked(() =>
        this._graphMode === '3d'
          ? this.rebuild3dObjects()
          : this.refreshVisuals(),
      );
    });

    // labels affect link distances and node collisions in the layout.
    // Reheat only when they change: reheating a graph which has not yet
    // received its data makes the libraries tick a layout which does not
    // exist yet
    effect(() => {
      const { roleLabels, partLabel } = this.viewOptions();
      if (
        !this._graphVersion() ||
        `${roleLabels}|${partLabel}` === this._forcesKey
      ) {
        return;
      }
      untracked(() => this.configureForces(true));
    });

    // the selected node may disappear (e.g. its facet was unchecked)
    effect(() => {
      if (this.selectedId() && !this.selectedNode()) {
        this.selectedId.set(null);
        this.nodeSelect.emit(null);
      }
    });

    destroyRef.onDestroy(() => {
      this._engineGen++;
      this.destroyGraph();
      clearTimeout(this._purgeTimer);
      cancelAnimationFrame(this._fadeFrame);
    });
  }

  // --- facets list -------------------------------------------------------

  /**
   * Check or uncheck the specified facet.
   *
   * @param facetId The facet ID.
   * @param checked True to check, false to uncheck.
   */
  public setFacetChecked(facetId: string, checked: boolean): void {
    const hidden = new Set(this.hiddenFacetIds());
    if (checked) {
      hidden.delete(facetId);
    } else {
      hidden.add(facetId);
    }
    this.setHidden(hidden);
  }

  /**
   * Check all the facets matching the current filter.
   */
  public checkAll(): void {
    const hidden = new Set(this.hiddenFacetIds());
    this.filteredFacets().forEach((f) => hidden.delete(f.id));
    this.setHidden(hidden);
  }

  /**
   * Uncheck all the facets matching the current filter.
   */
  public uncheckAll(): void {
    const hidden = new Set(this.hiddenFacetIds());
    this.filteredFacets().forEach((f) => hidden.add(f.id));
    this.setHidden(hidden);
  }

  /**
   * Invert the checked state of the facets matching the current filter.
   */
  public invertChecked(): void {
    const hidden = new Set(this.hiddenFacetIds());
    this.filteredFacets().forEach((f) =>
      hidden.has(f.id) ? hidden.delete(f.id) : hidden.add(f.id),
    );
    this.setHidden(hidden);
  }

  /**
   * Check only the specified facet.
   *
   * @param facetId The facet ID.
   */
  public showOnly(facetId: string): void {
    this.setHidden(
      new Set(
        (this.facets() || []).map((f) => f.id).filter((id) => id !== facetId),
      ),
    );
  }

  private setHidden(hidden: Set<string>): void {
    // keep the facets order, so that the value is stable
    const ids = (this.facets() || [])
      .map((f) => f.id)
      .filter((id) => hidden.has(id));
    // keep the IDs of facets not (yet) in the list
    for (const id of hidden) {
      if (!ids.includes(id)) ids.push(id);
    }
    this.hiddenFacetIds.set(ids);
  }

  /**
   * Highlight in the graph the node of the specified facet, e.g. while
   * hovering it in the list.
   *
   * @param facetId The facet ID, or null to remove the highlight.
   */
  public highlightFacet(facetId: string | null): void {
    if (!facetId || this.hiddenSet().has(facetId)) {
      if (this.hovered()?.id.startsWith('f:')) this.hovered.set(null);
      return;
    }
    this.hovered.set({ kind: 'node', id: getFacetNodeId(facetId) });
  }

  /**
   * Clear the facets filter.
   */
  public clearFilter(): void {
    this.filterForm.filter().value.set('');
  }

  /**
   * Get the color of the specified facet, for the list.
   */
  public getFacetColor(facet: FacetDefinition): string {
    return normalizeColorKey(facet.colorKey, FACET_FALLBACK_COLOR);
  }

  // --- panel -------------------------------------------------------------

  /**
   * Toggle the visibility of the side panel.
   */
  public togglePanel(): void {
    if (this.compact()) {
      this.compactPanelOpen.update((v) => !v);
    } else {
      this.panelOpen.update((v) => !v);
    }
  }

  // --- selection ---------------------------------------------------------

  /**
   * Select the node with the specified ID, centering the view on it.
   *
   * @param id The node ID, or null to deselect.
   */
  public selectNode(id: string | null): void {
    this.selectedId.set(id);
    const node = id ? this._nodes.get(id) : null;
    this.nodeSelect.emit(this.selectedNode());
    if (node) this.centerOn(node);
  }

  /**
   * Get the label of the facet with the specified ID.
   */
  public getFacetLabel(facetId: string): string {
    return this.facetMap().get(facetId)?.label || facetId;
  }

  /**
   * Get the count of required parts of the specified facet.
   */
  public getRequiredCount(facet: FacetDefinition): number {
    return (facet.partDefinitions || []).filter((p) => p.isRequired).length;
  }

  // --- toolbar -----------------------------------------------------------

  /**
   * Switch between 2D and 3D.
   */
  public toggleMode(): void {
    this.mode.set(this.mode() === '2d' ? '3d' : '2d');
  }

  /**
   * Zoom in or out by the specified factor.
   *
   * @param factor The zoom factor: > 1 to zoom in, < 1 to zoom out.
   */
  public zoomBy(factor: number): void {
    const g = this._graph;
    if (!g) return;
    this._userNavigated = true;
    this.cancelFit();
    if (this._graphMode === '2d') {
      g.zoom(g.zoom() * factor, 300);
      return;
    }
    const pos = g.cameraPosition();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const target = (g.controls() as any)?.target ?? { x: 0, y: 0, z: 0 };
    const k = 1 / factor;
    g.cameraPosition(
      {
        x: target.x + (pos.x - target.x) * k,
        y: target.y + (pos.y - target.y) * k,
        z: target.z + (pos.z - target.z) * k,
      },
      { x: target.x, y: target.y, z: target.z },
      300,
    );
  }

  /**
   * Zoom to fit the whole graph.
   */
  public zoomToFit(): void {
    this.cancelFit();
    this.fit();
  }

  private fit(): void {
    const g = this._graph;
    if (!g) return;
    if (this._graphMode === '3d') {
      g.zoomToFit(600, 64);
      return;
    }
    // like zoomToFit, but never zooming in beyond MAX_FIT_ZOOM, so that a
    // small graph is not blown up; the padding leaves room for labels,
    // which are outside node bounds
    const box = g.getGraphBbox?.();
    if (!box) return;
    const pad = 64;
    const w = Math.max(1, box.x[1] - box.x[0]);
    const h = Math.max(1, box.y[1] - box.y[0]);
    const k = Math.min(
      MAX_FIT_ZOOM,
      Math.max(0.05, (g.width() - pad * 2) / w),
      Math.max(0.05, (g.height() - pad * 2) / h),
    );
    g.centerAt((box.x[0] + box.x[1]) / 2, (box.y[0] + box.y[1]) / 2, 600);
    g.zoom(k, 600);
  }

  /**
   * Release all the pinned nodes and restart the layout.
   */
  public relayout(): void {
    if (!this._graph || !this._nodes.size) return;
    for (const node of this._nodes.values()) {
      node.fx = undefined;
      node.fy = undefined;
      node.fz = undefined;
    }
    this._graph.d3ReheatSimulation();
    if (this.viewOptions().autoFit) this.scheduleFit();
  }

  /**
   * Export the graph as an SVG file. In 3D, the graph is projected as it
   * is currently seen.
   */
  public exportSvg(): void {
    const svg = this.buildSvg();
    if (!svg) return;
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = this._doc.createElement('a');
    a.href = url;
    a.download = (this.exportFileName() || 'cadmus-facets') + '.svg';
    this._doc.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /**
   * Build the SVG code of the graph as currently laid out.
   *
   * @returns The SVG code, or null if there is no graph.
   */
  public buildSvg(): string | null {
    if (!this._graph) return null;
    const p = this._palette();
    const options = this.viewOptions();
    const project3d = this._graphMode === '3d';
    const measure = this.getMeasurer(p.fontFamily);

    const pos = (n: SimNode) => {
      if (!project3d) return { x: n.x ?? 0, y: n.y ?? 0 };
      return this._graph.graph2ScreenCoords(n.x ?? 0, n.y ?? 0, n.z ?? 0);
    };

    const theme: FacetGraphSvgTheme = {
      background: p.surface,
      text: p.text,
      labelBackground: p.surface,
      outline: withAlpha(p.text, 0.35),
      fontFamily: p.fontFamily,
      facetFontSize: FACET_FONT_SIZE,
      partFontSize: PART_FONT_SIZE,
      linkFontSize: LINK_FONT_SIZE,
    };
    const snapshot: FacetGraphSnapshot = {
      title: 'Cadmus facets',
      theme,
      nodes: [],
      links: [],
    };
    for (const n of this._nodes.values()) {
      if (n.__dying || n.x === undefined) continue;
      const { x, y } = pos(n);
      if (n.kind === 'facet') {
        const label = truncateText(n.label, 28);
        const h = FACET_FONT_SIZE * 2;
        const w = Math.max(
          measure(label, FACET_FONT_SIZE) + FACET_FONT_SIZE * 1.6,
          h * 1.6,
        );
        snapshot.nodes.push({
          kind: 'facet',
          x,
          y,
          radius: n.radius,
          width: w,
          height: h,
          color: n.color,
          textColor: n.textColor,
          label,
        });
      } else {
        snapshot.nodes.push({
          kind: 'part',
          x,
          y,
          radius: n.radius,
          color: n.color,
          textColor: n.textColor,
          label: this.getPartLabel(n) || undefined,
          shared: n.facetIds.length > 1,
        });
      }
    }
    for (const l of this._links.values()) {
      if (l.__dying || l.source.x === undefined) continue;
      const s = pos(l.source);
      const t = pos(l.target);
      snapshot.links.push({
        x1: s.x,
        y1: s.y,
        x2: t.x,
        y2: t.y,
        curvature: l.curvature,
        color: withAlpha(l.source.color, 0.7),
        width: l.required ? 1.6 : 1,
        dashed: !l.required,
        label:
          options.roleLabels && l.roleId
            ? truncateText(l.roleId, 32)
            : undefined,
      });
    }
    // graph units are small in 2D, while 3D is projected in screen pixels
    return buildFacetGraphSvg(snapshot, measure, 40, project3d ? 1 : 2);
  }

  // --- engine lifecycle --------------------------------------------------

  private async initEngine(mode: FacetGraphMode): Promise<void> {
    const gen = ++this._engineGen;
    this.destroyGraph();
    this.loading.set(true);

    let engine: FacetGraphEngine;
    try {
      engine = await this._loadEngine(mode);
    } catch (err) {
      if (gen !== this._engineGen) return;
      this.onEngineError(mode, err);
      return;
    }
    if (gen !== this._engineGen) return;

    try {
      const container = this._graphHost().nativeElement;
      container.replaceChildren();
      const graph = engine.create(container);
      this.listenForUserNavigation(container);
      this._graph = graph;
      this._three = engine.three;
      this._graphMode = mode;
      if (mode === '2d') {
        this.configure2d(graph);
      } else {
        this.configure3d(graph);
      }
      graph
        .width(container.clientWidth || 800)
        .height(container.clientHeight || 600);
      this.configureForces(false);

      // the new engine gets fresh objects: the libraries store private
      // (and mutually incompatible) properties in them
      this.resetSimObjects();
      this.scheduleFit();
      if (mode === '3d') this.error.set(null);
      this.loading.set(false);
      this._graphVersion.update((v) => v + 1);
    } catch (err) {
      this.destroyGraph();
      this.onEngineError(mode, err);
    }
  }

  private _navListening = false;

  // any user navigation cancels the pending automatic fit. The container
  // is kept across engines, so this is done once.
  private listenForUserNavigation(container: HTMLElement): void {
    if (this._navListening) return;
    this._navListening = true;
    const cancel = () => {
      this._userNavigated = true;
      this.cancelFit();
    };
    for (const type of ['wheel', 'pointerdown', 'touchstart']) {
      container.addEventListener(type, cancel, { passive: true });
    }
  }

  private onEngineError(mode: FacetGraphMode, err: unknown): void {
    this.loading.set(false);
    const message = err instanceof Error ? err.message : String(err);
    console.error(`FacetGraph: ${mode} engine error`, err);
    if (mode === '3d') {
      this.error.set(
        `3D view unavailable (${message}). Showing the 2D view instead.`,
      );
      this.mode.set('2d');
    } else {
      this.error.set(`Unable to render the graph: ${message}`);
    }
  }

  private destroyGraph(): void {
    const g = this._graph;
    if (!g) return;
    this._graph = null;
    try {
      // dispose the WebGL context too, as browsers allow only a few active
      // contexts, and the renderer's dispose does not release it
      const renderer = this._graphMode === '3d' ? g.renderer?.() : null;
      g._destructor?.();
      renderer?.forceContextLoss?.();
    } catch (err) {
      console.warn('FacetGraph: error disposing graph', err);
    }
    this._graphHost().nativeElement.replaceChildren();
  }

  private resetSimObjects(): void {
    const nodes = [...this._nodes.values()].filter((n) => !n.__dying);
    this._nodes.clear();
    for (const old of nodes) {
      const node: SimNode = {
        ...this.pickNodeData(old),
        x: old.x,
        y: old.y,
        z: this._graphMode === '3d' ? old.z : undefined,
        fx: old.fx,
        fy: old.fy,
        fz: this._graphMode === '3d' ? old.fz : undefined,
        __born: 0,
        __dying: 0,
      };
      this._nodes.set(node.id, node);
    }
    const links = [...this._links.values()].filter((l) => !l.__dying);
    this._links.clear();
    for (const old of links) {
      const source = this._nodes.get(old.source.id);
      const target = this._nodes.get(old.target.id);
      if (!source || !target) continue;
      this._links.set(old.id, {
        ...this.pickLinkData(old),
        source,
        target,
        __born: 0,
        __dying: 0,
      });
    }
  }

  private pickNodeData(n: FacetGraphNodeData): FacetGraphNodeData {
    return {
      id: n.id,
      kind: n.kind,
      label: n.label,
      color: n.color,
      textColor: n.textColor,
      radius: n.radius,
      facet: n.facet,
      typeId: n.typeId,
      parts: n.parts,
      facetIds: n.facetIds,
      required: n.required,
    };
  }

  private pickLinkData(
    l: FacetGraphLinkData | SimLink,
  ): Omit<FacetGraphLinkData, 'source' | 'target'> {
    return {
      id: l.id,
      facetId: l.facetId,
      definition: l.definition,
      roleId: l.roleId,
      required: l.required,
      color: l.color,
      curvature: l.curvature,
      parallelCount: l.parallelCount,
    };
  }

  /**
   * Reconcile the simulation objects with the specified data, keeping the
   * positions of existing nodes, placing new nodes near their neighbors,
   * and fading removed nodes out before removing them.
   */
  private updateGraph(data: FacetGraphData): void {
    if (!this._graph) return;
    const now = performance.now();
    const wanted = new Set<string>();
    let needsRebuild = false;

    // nodes
    for (const d of data.nodes) {
      wanted.add(d.id);
      const existing = this._nodes.get(d.id);
      if (existing) {
        const objectChanged =
          existing.label !== d.label ||
          existing.color !== d.color ||
          existing.radius !== d.radius ||
          existing.facetIds.length !== d.facetIds.length;
        Object.assign(existing, this.pickNodeData(d));
        if (existing.__dying) {
          existing.__dying = 0;
          existing.__born = now;
        }
        if (objectChanged) needsRebuild = true;
      } else {
        this._nodes.set(d.id, {
          ...this.pickNodeData(d),
          __born: now,
          __dying: 0,
        });
      }
    }
    for (const node of this._nodes.values()) {
      if (!wanted.has(node.id) && !node.__dying) node.__dying = now;
    }

    // links
    const wantedLinks = new Set<string>();
    for (const d of data.links) {
      wantedLinks.add(d.id);
      const source = this._nodes.get(d.source)!;
      const target = this._nodes.get(d.target)!;
      const existing = this._links.get(d.id);
      if (existing) {
        Object.assign(existing, this.pickLinkData(d));
        existing.source = source;
        existing.target = target;
        if (existing.__dying) {
          existing.__dying = 0;
          existing.__born = now;
        }
      } else {
        this._links.set(d.id, {
          ...this.pickLinkData(d),
          source,
          target,
          __born: now,
          __dying: 0,
        });
      }
    }
    for (const link of this._links.values()) {
      if (!wantedLinks.has(link.id) && !link.__dying) link.__dying = now;
    }

    // place the new nodes near their (already placed) neighbors
    this.placeNewNodes(data);

    this.pushData();
    if (needsRebuild) this.rebuild3dObjects();
    this.schedulePurge();
    this.startFadeLoop();
    if (this.viewOptions().autoFit) this.scheduleFit();
  }

  private placeNewNodes(data: FacetGraphData): void {
    const is3d = this._graphMode === '3d';
    const jitter = () => (Math.random() - 0.5) * 40;
    const placed = (n?: SimNode) => n && n.x !== undefined && !n.__dying;

    // facets first, near their placed parts (or near the center)
    for (const d of data.nodes) {
      if (d.kind !== 'facet') continue;
      const node = this._nodes.get(d.id)!;
      if (node.x !== undefined) continue;
      const near = data.links
        .filter((l) => l.source === d.id)
        .map((l) => this._nodes.get(l.target))
        .filter(placed) as SimNode[];
      const cx = near.length
        ? near.reduce((s, n) => s + n.x!, 0) / near.length
        : 0;
      const cy = near.length
        ? near.reduce((s, n) => s + n.y!, 0) / near.length
        : 0;
      const cz = near.length
        ? near.reduce((s, n) => s + (n.z ?? 0), 0) / near.length
        : 0;
      node.x = cx + jitter() * (near.length ? 1 : 3);
      node.y = cy + jitter() * (near.length ? 1 : 3);
      if (is3d) node.z = cz + jitter();
    }
    // parts near their facet
    for (const d of data.links) {
      const part = this._nodes.get(d.target)!;
      if (part.x !== undefined) continue;
      const facet = this._nodes.get(d.source)!;
      part.x = (facet.x ?? 0) + jitter();
      part.y = (facet.y ?? 0) + jitter();
      if (is3d) part.z = (facet.z ?? 0) + jitter();
    }
  }

  private pushData(): void {
    if (!this._graph) return;
    this._graph.graphData({
      nodes: [...this._nodes.values()],
      links: [...this._links.values()],
    });
  }

  private schedulePurge(): void {
    clearTimeout(this._purgeTimer);
    const hasDying =
      [...this._nodes.values()].some((n) => n.__dying) ||
      [...this._links.values()].some((l) => l.__dying);
    if (!hasDying) return;
    this._purgeTimer = setTimeout(() => this.purge(), FADE_MS + 50);
  }

  private purge(): void {
    const now = performance.now();
    let changed = false;
    for (const [id, link] of this._links) {
      if (link.__dying && now - link.__dying >= FADE_MS) {
        this._links.delete(id);
        changed = true;
      }
    }
    for (const [id, node] of this._nodes) {
      if (node.__dying && now - node.__dying >= FADE_MS) {
        this._nodes.delete(id);
        changed = true;
      }
    }
    if (changed) this.pushData();
    this.schedulePurge();
  }

  // the opacity of a node or link, from its fade state and the focus
  private getAlpha(
    entity: { id: string; __born: number; __dying: number },
    kind: 'node' | 'link',
    now = performance.now(),
  ): number {
    let alpha = 1;
    if (entity.__dying) {
      alpha = Math.max(0, 1 - (now - entity.__dying) / FADE_MS);
    } else if (entity.__born) {
      alpha = Math.min(1, (now - entity.__born) / FADE_MS);
    }
    const focus = this._focus();
    if (focus) {
      const set = kind === 'node' ? focus.nodes : focus.links;
      if (!set.has(entity.id)) alpha *= DIM_ALPHA;
    }
    return alpha;
  }

  private isFading(now: number): boolean {
    const fading = (e: { __born: number; __dying: number }) =>
      (e.__born && now - e.__born < FADE_MS) ||
      (e.__dying && now - e.__dying < FADE_MS + 50);
    for (const n of this._nodes.values()) if (fading(n)) return true;
    for (const l of this._links.values()) if (fading(l)) return true;
    return false;
  }

  private startFadeLoop(): void {
    if (this._fadeFrame) return;
    const step = () => {
      this._fadeFrame = 0;
      this.refreshVisuals();
      if (this._graph && this.isFading(performance.now())) {
        this._fadeFrame = requestAnimationFrame(step);
      }
    };
    this._fadeFrame = requestAnimationFrame(step);
  }

  private refreshVisuals(): void {
    const g = this._graph;
    if (!g) return;
    if (this._graphMode === '2d') {
      // re-setting an accessor makes force-graph redraw even when idle
      g.nodeCanvasObject(g.nodeCanvasObject());
      return;
    }
    const now = performance.now();
    for (const node of this._nodes.values()) {
      this.setObjectOpacity(node.__obj, this.getAlpha(node, 'node', now));
    }
    for (const link of this._links.values()) {
      this.setObjectOpacity(link.__obj, this.getAlpha(link, 'link', now));
    }
    // re-evaluate link colors (their alpha)
    g.linkColor(g.linkColor());
  }

  private configureForces(reheat: boolean): void {
    const g = this._graph;
    if (!g) return;
    const { roleLabels, partLabel } = this.viewOptions();
    this._forcesKey = `${roleLabels}|${partLabel}`;
    g.d3Force('link')
      ?.distance((l: SimLink) => {
        let d = 46 + l.target.radius * 2;
        if (l.target.facetIds.length > 1) d += 24;
        if (roleLabels && l.roleId) {
          // parallel links need longer arcs, to keep their labels apart
          d += 22 + (l.parallelCount - 1) * 14;
        }
        return d;
      })
      .strength((l: SimLink) => (l.target.facetIds.length > 1 ? 0.35 : 0.7));
    g.d3Force('charge')?.strength((n: SimNode) =>
      n.kind === 'facet' ? -420 : -110,
    );
    if (this._graphMode === '2d') {
      g.d3Force(
        'collide',
        forceCollide<SimNode>((n) => {
          if (n.kind === 'facet') return Math.max(n.__w ?? 70, 40) / 2 + 6;
          // part labels are below the node: keep room for their width
          const labelWidth =
            this.getPartLabel(n).length * PART_FONT_SIZE * 0.56;
          return Math.max(n.radius + 10, labelWidth / 2 + 2);
        }).iterations(2),
      );
    }
    if (reheat) g.d3ReheatSimulation();
  }

  /**
   * Zoom to fit the graph while its new layout takes shape, following its
   * expansion (see `onEngineTick`), and once more when it settles. This
   * stops as soon as the user zooms, pans or drags, so that it never fights
   * the user.
   */
  private scheduleFit(): void {
    this._pendingFit = true;
    this._userNavigated = false;
    // the first fit comes shortly, when the layout has taken some shape
    this._lastFit = performance.now() - FIT_INTERVAL_MS + 400;
  }

  private cancelFit(): void {
    this._pendingFit = false;
  }

  // true when the user has zoomed, panned or dragged since the last
  // automatic fit
  private _userNavigated = false;

  private onEngineTick(): void {
    if (!this._pendingFit) return;
    const now = performance.now();
    if (now - this._lastFit >= FIT_INTERVAL_MS) {
      this._lastFit = now;
      this.fit();
    }
  }

  private onEngineStop(): void {
    if (this._pendingFit) {
      this.cancelFit();
      this.fit();
    }
  }

  private centerOn(node: SimNode): void {
    const g = this._graph;
    if (!g || node.x === undefined) return;
    if (this._graphMode === '2d') {
      g.centerAt(node.x, node.y, 600);
      return;
    }
    const { x = 0, y = 0, z = 0 } = node;
    const dist = Math.hypot(x, y, z);
    const ratio = dist > 1 ? 1 + 140 / dist : 1;
    g.cameraPosition(
      dist > 1 ? { x: x * ratio, y: y * ratio, z: z * ratio } : { z: 180 },
      { x, y, z },
      800,
    );
  }

  // --- interaction ------------------------------------------------------

  private onNodeHover(node: SimNode | null): void {
    this._graphHost().nativeElement.style.cursor = node ? 'pointer' : '';
    this.hovered.set(
      node && !node.__dying ? { kind: 'node', id: node.id } : null,
    );
  }

  private onLinkHover(link: SimLink | null): void {
    if (this.hovered()?.kind === 'node' && !link) return;
    this.hovered.set(
      link && !link.__dying ? { kind: 'link', id: link.id } : null,
    );
  }

  private onNodeClick(node: SimNode): void {
    if (node.__dying) return;
    this.selectNode(this.selectedId() === node.id ? null : node.id);
  }

  private onBackgroundClick(): void {
    if (this.selectedId()) this.selectNode(null);
  }

  private onNodeDragEnd(node: SimNode): void {
    // dragged nodes stay where they are dropped
    node.fx = node.x;
    node.fy = node.y;
    if (this._graphMode === '3d') node.fz = node.z;
  }

  // --- labels and tooltips -----------------------------------------------

  private getPartLabel(node: SimNode): string {
    switch (this.viewOptions().partLabel) {
      case 'name':
        return truncateText(node.label, 24);
      case 'type':
        return truncateText(node.typeId || '', 32);
      default:
        return '';
    }
  }

  private getNodeTooltip(node: SimNode): string {
    if (node.__dying) return '';
    if (node.kind === 'facet') {
      const f = node.facet!;
      const count = f.partDefinitions?.length || 0;
      return (
        `<div class="cadmus-fg-tip"><b>${escapeXml(node.label)}</b>` +
        `<div class="cadmus-fg-tip-id">${escapeXml(f.id)} · ${count} part${count === 1 ? '' : 's'}</div>` +
        (f.description
          ? `<div class="cadmus-fg-tip-desc">${escapeXml(f.description)}</div>`
          : '') +
        `</div>`
      );
    }
    const facets = node.facetIds.map((id) => this.getFacetLabel(id));
    const roles = [
      ...new Set(
        (node.parts || [])
          .filter((p) => node.facetIds.includes(p.facetId))
          .map((p) => p.definition.roleId)
          .filter((r): r is string => !!r),
      ),
    ];
    return (
      `<div class="cadmus-fg-tip"><b>${escapeXml(node.label)}</b>` +
      `<div class="cadmus-fg-tip-id">${escapeXml(node.typeId || '')}</div>` +
      (roles.length
        ? `<div>roles: ${roles.map((r) => escapeXml(r)).join(', ')}</div>`
        : '') +
      `<div>in: ${facets.map((f) => escapeXml(f)).join(', ')}</div>` +
      `</div>`
    );
  }

  private getLinkTooltip(link: SimLink): string {
    if (link.__dying) return '';
    return (
      `<div class="cadmus-fg-tip">` +
      `<b>${escapeXml(link.source.label)}</b> → ${escapeXml(link.target.label)}` +
      (link.roleId
        ? `<div class="cadmus-fg-tip-id">role: ${escapeXml(link.roleId)}</div>`
        : '') +
      `<div>${link.required ? 'required' : 'optional'}</div>` +
      `</div>`
    );
  }

  private getLinkColor(link: SimLink): string {
    const focused = this._focus()?.links.has(link.id);
    const alpha = this.getAlpha(link, 'link');
    return withAlpha(link.source.color, alpha * (focused ? 1 : 0.6));
  }

  private getMeasurer(fontFamily: string): TextMeasurer {
    if (this._measureCtx === undefined) {
      this._measureCtx = this._doc.createElement('canvas').getContext('2d');
    }
    const ctx = this._measureCtx;
    if (!ctx) return (text, size) => text.length * size * 0.6;
    return (text, size) => {
      ctx.font = `${size}px ${fontFamily}`;
      return ctx.measureText(text).width;
    };
  }

  // --- 2D rendering ------------------------------------------------------

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private configure2d(g: any): void {
    g.backgroundColor('rgba(0,0,0,0)')
      .nodeId('id')
      .nodeRelSize(1)
      .nodeVal((n: SimNode) => n.radius * n.radius)
      .nodeLabel((n: SimNode) => this.getNodeTooltip(n))
      .nodeCanvasObjectMode(() => 'replace')
      .nodeCanvasObject(
        (n: SimNode, ctx: CanvasRenderingContext2D, k: number) =>
          this.drawNode2d(n, ctx, k),
      )
      .nodePointerAreaPaint(
        (n: SimNode, color: string, ctx: CanvasRenderingContext2D) =>
          this.paintNodeArea2d(n, color, ctx),
      )
      .linkCurvature('curvature')
      .linkColor((l: SimLink) => this.getLinkColor(l))
      .linkWidth((l: SimLink) =>
        this._focus()?.links.has(l.id)
          ? l.required
            ? 2.6
            : 2
          : l.required
            ? 1.6
            : 1,
      )
      .linkLineDash((l: SimLink) => (l.required ? null : [4, 3]))
      .linkLabel((l: SimLink) => this.getLinkTooltip(l))
      .linkCanvasObjectMode(() => 'after')
      .linkCanvasObject(
        (l: SimLink, ctx: CanvasRenderingContext2D, k: number) =>
          this.drawLinkLabel2d(l, ctx, k),
      )
      .onNodeHover((n: SimNode | null) => this.onNodeHover(n))
      .onLinkHover((l: SimLink | null) => this.onLinkHover(l))
      .onNodeClick((n: SimNode) => this.onNodeClick(n))
      .onBackgroundClick(() => this.onBackgroundClick())
      .onNodeDragEnd((n: SimNode) => this.onNodeDragEnd(n))
      .onEngineTick(() => this.onEngineTick())
      .onEngineStop(() => this.onEngineStop())
      .d3AlphaDecay(0.035)
      .cooldownTime(8000)
      .minZoom(0.05)
      .maxZoom(12);
  }

  private drawNode2d(
    node: SimNode,
    ctx: CanvasRenderingContext2D,
    k: number,
  ): void {
    if (node.x == null || node.y == null) return;
    const alpha = this.getAlpha(node, 'node');
    if (alpha <= 0.001) return;
    const p = this._palette();
    const focused = !!this._focus()?.nodes.has(node.id);
    const selected = this.selectedId() === node.id;
    const pinned = node.fx != null;

    ctx.save();
    ctx.globalAlpha = alpha;

    if (node.kind === 'facet') {
      // facets are cards, with a minimum on-screen font size of 11px
      const fs = Math.max(FACET_FONT_SIZE, 11 / k);
      ctx.font = `600 ${fs}px ${p.fontFamily}`;
      const label = truncateText(node.label, 28);
      const h = fs * 2;
      const w = Math.max(ctx.measureText(label).width + fs * 1.6, h * 1.6);
      node.__w = w;
      node.__h = h;
      const x = node.x - w / 2;
      const y = node.y - h / 2;
      const r = Math.min(h / 2, 10);

      if (selected) {
        ctx.beginPath();
        ctx.roundRect(x - 4 / k, y - 4 / k, w + 8 / k, h + 8 / k, r + 4 / k);
        ctx.strokeStyle = withAlpha(p.primary, 0.5);
        ctx.lineWidth = 3 / k;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      ctx.shadowColor = 'rgba(0,0,0,0.28)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 2;
      ctx.fillStyle = node.color;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = (focused || selected ? 2 : 1) / k;
      ctx.strokeStyle =
        focused || selected ? p.primary : withAlpha(p.text, 0.35);
      ctx.stroke();
      if (pinned) {
        ctx.beginPath();
        ctx.arc(x + w - r * 0.6, y + r * 0.6, Math.max(2, fs * 0.16), 0, 2 * Math.PI);
        ctx.fillStyle = node.textColor;
        ctx.fill();
      }
      ctx.fillStyle = node.textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, node.x, node.y);
    } else {
      const r = node.radius;
      if (selected) {
        ctx.beginPath();
        ctx.arc(node.x, node.y, r + 6 / k, 0, 2 * Math.PI);
        ctx.strokeStyle = withAlpha(p.primary, 0.5);
        ctx.lineWidth = 3 / k;
        ctx.stroke();
      }
      if (node.facetIds.length > 1) {
        ctx.beginPath();
        ctx.arc(node.x, node.y, r + 2.5, 0, 2 * Math.PI);
        ctx.strokeStyle = node.color;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(node.x, node.y, r, 0, 2 * Math.PI);
      ctx.fillStyle = node.color;
      ctx.fill();
      ctx.lineWidth = (focused || selected ? 2 : 1) / k;
      ctx.strokeStyle =
        focused || selected ? p.primary : withAlpha(p.text, 0.35);
      ctx.stroke();
      if (pinned) {
        ctx.beginPath();
        ctx.arc(node.x, node.y, r * 0.3, 0, 2 * Math.PI);
        ctx.fillStyle = node.textColor;
        ctx.fill();
      }

      const label = this.getPartLabel(node);
      if (label && (PART_FONT_SIZE * k >= MIN_LABEL_PX || focused)) {
        const fs = focused
          ? Math.max(PART_FONT_SIZE, MIN_LABEL_PX / k + 2 / k)
          : PART_FONT_SIZE;
        ctx.font = `${focused ? '600 ' : ''}${fs}px ${p.fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        const ly = node.y + r + (node.facetIds.length > 1 ? 4 : 2.5);
        // a halo keeps the label readable over links
        ctx.lineJoin = 'round';
        ctx.lineWidth = 3 / k;
        ctx.strokeStyle = withAlpha(p.surface, 0.9);
        ctx.strokeText(label, node.x, ly);
        ctx.fillStyle = p.text;
        ctx.fillText(label, node.x, ly);
      }
    }
    ctx.restore();
  }

  private paintNodeArea2d(
    node: SimNode,
    color: string,
    ctx: CanvasRenderingContext2D,
  ): void {
    if (node.x == null || node.y == null || node.__dying) return;
    ctx.fillStyle = color;
    if (node.kind === 'facet') {
      const w = node.__w ?? 60;
      const h = node.__h ?? 24;
      ctx.fillRect(node.x - w / 2, node.y - h / 2, w, h);
    } else {
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius + 3, 0, 2 * Math.PI);
      ctx.fill();
    }
  }

  private drawLinkLabel2d(
    link: SimLink,
    ctx: CanvasRenderingContext2D,
    k: number,
  ): void {
    if (!link.roleId || !this.viewOptions().roleLabels) return;
    const s = link.source;
    const t = link.target;
    if (s.x == null || s.y == null || t.x == null || t.y == null) return;
    const focused = !!this._focus()?.links.has(link.id);
    if (LINK_FONT_SIZE * k < MIN_LABEL_PX && !focused) return;
    const alpha = this.getAlpha(link, 'link');
    if (alpha <= 0.001) return;

    const p = this._palette();
    const g = getLinkGeometry(s.x, s.y, t.x, t.y, link.curvature);
    const fs = focused
      ? Math.max(LINK_FONT_SIZE, (MIN_LABEL_PX + 2) / k)
      : LINK_FONT_SIZE;
    const label = truncateText(link.roleId, 32);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(g.x, g.y);
    ctx.rotate(getReadableAngle(g.angle));
    ctx.font = `${fs}px ${p.fontFamily}`;
    const w = ctx.measureText(label).width + fs * 0.8;
    const h = fs * 1.5;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, h / 2);
    ctx.fillStyle = withAlpha(p.surface, 0.94);
    ctx.fill();
    ctx.lineWidth = (focused ? 1.2 : 0.6) / k;
    ctx.strokeStyle = s.color;
    ctx.stroke();
    ctx.fillStyle = focused ? p.text : p.muted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 0);
    ctx.restore();
  }

  // --- 3D rendering ------------------------------------------------------

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private configure3d(g: any): void {
    g.backgroundColor('rgba(0,0,0,0)')
      .showNavInfo(false)
      .nodeId('id')
      .nodeLabel((n: SimNode) => this.getNodeTooltip(n))
      .nodeThreeObject((n: SimNode) => this.createNode3d(n))
      .nodeThreeObjectExtend(false)
      .linkCurvature('curvature')
      .linkColor((l: SimLink) => this.getLinkColor(l))
      .linkOpacity(1)
      .linkWidth((l: SimLink) => (l.required ? 0.9 : 0))
      .linkLabel((l: SimLink) => this.getLinkTooltip(l))
      .linkThreeObjectExtend(true)
      .linkThreeObject((l: SimLink) => this.createLinkLabel3d(l))
      .linkPositionUpdate(
        (
          obj: Three.Object3D | undefined,
          ends: {
            start: { x: number; y: number; z: number };
            end: { x: number; y: number; z: number };
          },
          l: SimLink,
        ) => {
          if (!obj) return false;
          const { start, end } = ends;
          const geo = getLinkGeometry(
            start.x,
            start.y,
            end.x,
            end.y,
            l.curvature,
          );
          obj.position.set(geo.x, geo.y, (start.z + end.z) / 2);
          // let the library position the link line itself
          return false;
        },
      )
      .onNodeHover((n: SimNode | null) => this.onNodeHover(n))
      .onLinkHover((l: SimLink | null) => this.onLinkHover(l))
      .onNodeClick((n: SimNode) => this.onNodeClick(n))
      .onBackgroundClick(() => this.onBackgroundClick())
      .onNodeDragEnd((n: SimNode) => this.onNodeDragEnd(n))
      .onEngineTick(() => this.onEngineTick())
      .onEngineStop(() => this.onEngineStop())
      .d3AlphaDecay(0.035)
      .cooldownTime(8000);
  }

  private createTextSprite(
    text: string,
    options: {
      fontSize: number;
      color: string;
      background?: string;
      border?: string;
      halo?: string;
      bold?: boolean;
      height: number;
    },
  ): Three.Sprite {
    const THREE = this._three!;
    const p = this._palette();
    const scale = 4; // canvas pixels per font pixel, for crisp text
    const fs = options.fontSize * scale;
    const canvas = this._doc.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    const font = `${options.bold ? '600 ' : ''}${fs}px ${p.fontFamily}`;
    ctx.font = font;
    const padX = options.background ? fs * 0.8 : fs * 0.3;
    const padY = options.background ? fs * 0.5 : fs * 0.25;
    canvas.width = Math.ceil(ctx.measureText(text).width + padX * 2);
    canvas.height = Math.ceil(fs + padY * 2);
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (options.background) {
      const r = Math.min(canvas.height / 2, fs * 0.8);
      ctx.beginPath();
      ctx.roundRect(1, 1, canvas.width - 2, canvas.height - 2, r);
      ctx.fillStyle = options.background;
      ctx.fill();
      if (options.border) {
        ctx.lineWidth = scale;
        ctx.strokeStyle = options.border;
        ctx.stroke();
      }
    }
    if (options.halo) {
      ctx.lineJoin = 'round';
      ctx.lineWidth = fs * 0.25;
      ctx.strokeStyle = options.halo;
      ctx.strokeText(text, canvas.width / 2, canvas.height / 2);
    }
    ctx.fillStyle = options.color;
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    const material = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(material);
    const h = options.height;
    sprite.scale.set((canvas.width / canvas.height) * h, h, 1);
    return sprite;
  }

  private createNode3d(node: SimNode): Three.Object3D {
    const THREE = this._three!;
    const p = this._palette();
    let obj: Three.Object3D;
    if (node.kind === 'facet') {
      obj = this.createTextSprite(truncateText(node.label, 28), {
        fontSize: FACET_FONT_SIZE,
        color: node.textColor,
        background: node.color,
        border: withAlpha(p.text, 0.4),
        bold: true,
        height: 18,
      });
      obj.renderOrder = 2;
    } else {
      const group = new THREE.Group();
      const r = node.radius * 0.8;
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(r, 24, 16),
        new THREE.MeshLambertMaterial({
          color: node.color,
          transparent: true,
        }),
      );
      group.add(sphere);
      if (node.facetIds.length > 1) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(r + 2, 0.35, 8, 32),
          new THREE.MeshBasicMaterial({
            color: node.color,
            transparent: true,
          }),
        );
        group.add(ring);
      }
      const label = this.getPartLabel(node);
      if (label) {
        const sprite = this.createTextSprite(label, {
          fontSize: PART_FONT_SIZE,
          color: p.text,
          halo: withAlpha(p.surface, 0.9),
          height: 8,
        });
        sprite.position.set(0, -(r + 6), 0);
        group.add(sprite);
      }
      obj = group;
    }
    node.__obj = obj;
    this.setObjectOpacity(obj, this.getAlpha(node, 'node'));
    return obj;
  }

  private createLinkLabel3d(link: SimLink): Three.Object3D | null {
    if (!link.roleId || !this.viewOptions().roleLabels) {
      link.__obj = undefined;
      return null;
    }
    const p = this._palette();
    const sprite = this.createTextSprite(truncateText(link.roleId, 32), {
      fontSize: LINK_FONT_SIZE,
      color: p.text,
      background: withAlpha(p.surface, 0.92),
      border: link.source.color,
      height: 6.5,
    });
    link.__obj = sprite;
    this.setObjectOpacity(sprite, this.getAlpha(link, 'link'));
    return sprite;
  }

  private setObjectOpacity(obj: Three.Object3D | undefined, alpha: number) {
    if (!obj) return;
    obj.visible = alpha > 0.001;
    obj.traverse((o) => {
      const material = (o as Three.Mesh).material as
        | Three.Material
        | Three.Material[]
        | undefined;
      if (!material) return;
      for (const m of Array.isArray(material) ? material : [material]) {
        m.transparent = true;
        m.opacity = alpha;
      }
    });
  }

  /**
   * Rebuild the 3D objects of nodes and links, e.g. when labels change.
   */
  private rebuild3dObjects(): void {
    const g = this._graph;
    if (!g || this._graphMode !== '3d') return;
    g.nodeThreeObject(g.nodeThreeObject());
    g.linkThreeObject(g.linkThreeObject());
  }

  // --- theme and size ----------------------------------------------------

  private updatePalette(): void {
    const host = this._host.nativeElement;
    const view = this._doc.defaultView;
    if (!view) return;
    const probe = this._doc.createElement('span');
    probe.style.display = 'none';
    host.appendChild(probe);
    const resolve = (token: string, fallback: string) => {
      probe.style.color = '';
      probe.style.color = `var(${token}, ${fallback})`;
      return view.getComputedStyle(probe).color || fallback;
    };
    const palette: FacetGraphPalette = {
      text: resolve('--mat-sys-on-surface', FALLBACK_PALETTE.text),
      muted: resolve('--mat-sys-on-surface-variant', FALLBACK_PALETTE.muted),
      surface: resolve('--mat-sys-surface', FALLBACK_PALETTE.surface),
      outline: resolve('--mat-sys-outline-variant', FALLBACK_PALETTE.outline),
      primary: resolve('--mat-sys-primary', FALLBACK_PALETTE.primary),
      fontFamily: withGenericFont(view.getComputedStyle(host).fontFamily),
    };
    probe.remove();
    const old = this._palette();
    if (JSON.stringify(old) !== JSON.stringify(palette)) {
      this._palette.set(palette);
      this.rebuild3dObjects();
    }
  }

  private observeTheme(destroyRef: DestroyRef): void {
    const view = this._doc.defaultView;
    if (!view) return;
    // the theme is switched by classes/styles on the root element, or by
    // the OS color scheme
    const observer = new MutationObserver(() => this.updatePalette());
    observer.observe(this._doc.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'style'],
    });
    const media = view.matchMedia?.('(prefers-color-scheme: dark)');
    const onMedia = () => this.updatePalette();
    media?.addEventListener?.('change', onMedia);
    destroyRef.onDestroy(() => {
      observer.disconnect();
      media?.removeEventListener?.('change', onMedia);
    });
  }

  private observeSize(destroyRef: DestroyRef): void {
    if (typeof ResizeObserver === 'undefined') return;
    const host = this._host.nativeElement;
    const container = this._graphHost().nativeElement;
    let frame = 0;
    const observer = new ResizeObserver(() => {
      // coalesce bursts of resize notifications into one per frame
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        this.compact.set(host.clientWidth > 0 && host.clientWidth < COMPACT_WIDTH);
        if (this._graph && container.clientWidth && container.clientHeight) {
          this._graph
            .width(container.clientWidth)
            .height(container.clientHeight);
          // keep the graph fitted, unless the user has navigated it
          if (this.viewOptions().autoFit && !this._userNavigated) {
            this.fit();
          }
        }
      });
    });
    observer.observe(host);
    observer.observe(container);
    destroyRef.onDestroy(() => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    });
  }
}
