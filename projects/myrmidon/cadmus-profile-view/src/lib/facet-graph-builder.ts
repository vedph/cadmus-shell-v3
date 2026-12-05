import { FacetDefinition } from '@myrmidon/cadmus-core';

import {
  FacetGraphData,
  FacetGraphLinkData,
  FacetGraphNodeData,
  FacetPartRef,
} from './facet-graph.models';

/**
 * The fill color of facets with no valid color.
 */
export const FACET_FALLBACK_COLOR = '#607d8b';
/**
 * The fill color of parts with no valid color.
 */
export const PART_FALLBACK_COLOR = '#9e9e9e';

/**
 * The size hint of facet nodes.
 */
export const FACET_NODE_RADIUS = 16;
/**
 * The radius of a part node linked to a single facet.
 */
export const PART_NODE_RADIUS = 7;

const CURVATURE_STEP = 0.3;

/**
 * Options for building a facet graph.
 */
export interface FacetGraphBuildOptions {
  /**
   * True to represent a part type used by several facets with a single
   * node.
   */
  sharedParts: boolean;
  /**
   * The function returning the foreground color with the best contrast
   * against the specified `#rrggbb` color. When not specified, black is
   * always used.
   */
  getContrastColor?: (color: string) => string;
}

/**
 * Normalize a Cadmus color key (`rrggbb` or `rgb`, with or without a
 * leading `#`) into a `#rrggbb` lowercase color.
 *
 * @param key The color key.
 * @param fallback The color to return when key is empty or invalid.
 * @returns The normalized color.
 */
export function normalizeColorKey(
  key: string | null | undefined,
  fallback: string,
): string {
  const m = key?.trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) {
    return fallback;
  }
  const hex =
    m[1].length === 3
      ? m[1]
          .split('')
          .map((c) => c + c)
          .join('')
      : m[1];
  return '#' + hex.toLowerCase();
}

/**
 * Get the ID of the node representing the specified facet.
 */
export function getFacetNodeId(facetId: string): string {
  return 'f:' + facetId;
}

/**
 * Get the ID of the node representing the specified part type.
 *
 * @param typeId The part type ID.
 * @param facetId The facet ID, when parts are not shared.
 */
export function getPartNodeId(typeId: string, facetId?: string): string {
  return facetId ? `p:${facetId}:${typeId}` : 'p:' + typeId;
}

/**
 * Build the data of a facet graph from the specified facets. Each visible
 * facet becomes a node, linked to a node for each of its parts. When parts
 * are shared, the same part type used by several facets is represented by
 * a single node, linked to all of them; its color and name come from its
 * first definition (in facets order, visible or not), so that they do not
 * change as facets are shown or hidden.
 *
 * @param facets The facets definitions.
 * @param hiddenFacetIds The IDs of the facets to exclude from the graph.
 * @param options The build options.
 * @returns The graph data.
 */
export function buildFacetGraph(
  facets: readonly FacetDefinition[],
  hiddenFacetIds: ReadonlySet<string> | readonly string[],
  options: FacetGraphBuildOptions,
): FacetGraphData {
  const hidden =
    hiddenFacetIds instanceof Set
      ? (hiddenFacetIds as ReadonlySet<string>)
      : new Set(hiddenFacetIds as readonly string[]);
  const contrast = options.getContrastColor ?? (() => 'black');

  // all the definitions of each part type, from all the facets, in order:
  // used for shared parts so that users see where else a part is used
  const allPartRefs = new Map<string, FacetPartRef[]>();
  if (options.sharedParts) {
    for (const facet of facets) {
      for (const def of facet.partDefinitions || []) {
        if (!def.typeId) continue;
        const refs = allPartRefs.get(def.typeId);
        if (refs) {
          refs.push({ facetId: facet.id, definition: def });
        } else {
          allPartRefs.set(def.typeId, [{ facetId: facet.id, definition: def }]);
        }
      }
    }
  }

  const nodes: FacetGraphNodeData[] = [];
  const partNodes = new Map<string, FacetGraphNodeData>();
  const links: FacetGraphLinkData[] = [];
  const linkIds = new Set<string>();

  for (const facet of facets) {
    if (hidden.has(facet.id)) continue;

    const facetColor = normalizeColorKey(facet.colorKey, FACET_FALLBACK_COLOR);
    const facetNodeId = getFacetNodeId(facet.id);
    const defs = (facet.partDefinitions || []).filter((d) => d.typeId);
    nodes.push({
      id: facetNodeId,
      kind: 'facet',
      label: facet.label || facet.id,
      color: facetColor,
      textColor: contrast(facetColor),
      radius: FACET_NODE_RADIUS,
      facet,
      facetIds: [facet.id],
    });

    for (const def of defs) {
      const partNodeId = getPartNodeId(
        def.typeId,
        options.sharedParts ? undefined : facet.id,
      );
      const linkId = `${facet.id}|${def.typeId}|${def.roleId || ''}`;
      // a duplicate definition in the same facet adds nothing
      if (linkIds.has(linkId)) continue;
      linkIds.add(linkId);

      let partNode = partNodes.get(partNodeId);
      if (!partNode) {
        const refs = options.sharedParts
          ? allPartRefs.get(def.typeId)!
          : [{ facetId: facet.id, definition: def }];
        const first = refs[0].definition;
        const color = normalizeColorKey(first.colorKey, PART_FALLBACK_COLOR);
        partNode = {
          id: partNodeId,
          kind: 'part',
          label: first.name || def.typeId,
          color,
          textColor: contrast(color),
          radius: PART_NODE_RADIUS,
          typeId: def.typeId,
          parts: refs,
          facetIds: [],
          required: false,
        };
        partNodes.set(partNodeId, partNode);
        nodes.push(partNode);
      }
      if (!partNode.facetIds.includes(facet.id)) {
        partNode.facetIds.push(facet.id);
      }
      if (def.isRequired) {
        partNode.required = true;
      }

      links.push({
        id: linkId,
        source: facetNodeId,
        target: partNodeId,
        facetId: facet.id,
        definition: def,
        roleId: def.roleId || undefined,
        required: !!def.isRequired,
        color: normalizeColorKey(def.colorKey, PART_FALLBACK_COLOR),
        curvature: 0,
        parallelCount: 1,
      });
    }
  }

  // parts linked to more facets are bigger
  for (const node of partNodes.values()) {
    node.radius =
      PART_NODE_RADIUS + 2 * Math.min(4, Math.max(0, node.facetIds.length - 1));
  }

  // spread parallel links (same facet and part, different roles)
  const parallel = new Map<string, FacetGraphLinkData[]>();
  for (const link of links) {
    const key = link.source + '\u0000' + link.target;
    const group = parallel.get(key);
    if (group) {
      group.push(link);
    } else {
      parallel.set(key, [link]);
    }
  }
  for (const group of parallel.values()) {
    if (group.length < 2) continue;
    const mid = (group.length - 1) / 2;
    group.forEach((link, i) => {
      link.curvature = (i - mid) * CURVATURE_STEP;
      link.parallelCount = group.length;
    });
  }

  return { nodes, links };
}

/**
 * Get the point at the middle of a link, and the link's angle, taking its
 * curvature into account exactly like force-graph does (a quadratic Bezier
 * curve whose control point is at distance `length * curvature` from the
 * middle of the segment, on its left).
 *
 * @param x1 The source X.
 * @param y1 The source Y.
 * @param x2 The target X.
 * @param y2 The target Y.
 * @param curvature The link curvature.
 * @returns The middle point of the link, its control point (null when
 * straight), and its angle in radians.
 */
export function getLinkGeometry(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  curvature: number,
): {
  x: number;
  y: number;
  cx: number | null;
  cy: number | null;
  angle: number;
} {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const angle = Math.atan2(dy, dx);
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  if (!curvature) {
    return { x: mx, y: my, cx: null, cy: null, angle };
  }
  const d = Math.sqrt(dx * dx + dy * dy) * curvature;
  const cx = mx + d * Math.cos(angle - Math.PI / 2);
  const cy = my + d * Math.sin(angle - Math.PI / 2);
  // quadratic Bezier at t=0.5: (p0 + 2c + p1) / 4; its tangent there is
  // parallel to p1 - p0
  return {
    x: (x1 + 2 * cx + x2) / 4,
    y: (y1 + 2 * cy + y2) / 4,
    cx,
    cy,
    angle,
  };
}

/**
 * Truncate the specified text to the specified maximum length, appending
 * an ellipsis when truncated.
 */
export function truncateText(text: string, max: number): string {
  if (!text || text.length <= max) {
    return text || '';
  }
  return text.substring(0, Math.max(1, max - 1)) + '…';
}
