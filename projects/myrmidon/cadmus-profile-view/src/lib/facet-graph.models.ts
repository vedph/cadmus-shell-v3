import { FacetDefinition, PartDefinition } from '@myrmidon/cadmus-core';

/**
 * The rendering mode of a facet graph.
 */
export type FacetGraphMode = '2d' | '3d';

/**
 * What to use as the label of part nodes: the part's human-friendly name,
 * its type ID, or nothing.
 */
export type FacetGraphPartLabel = 'name' | 'type' | 'none';

/**
 * The view options of a facet graph, which users can change interactively.
 */
export interface FacetGraphViewOptions {
  /**
   * True to represent a part type used by several facets with a single
   * node, linked to all of them; false to give each facet its own part
   * nodes.
   */
  sharedParts: boolean;
  /**
   * The label of part nodes.
   */
  partLabel: FacetGraphPartLabel;
  /**
   * True to show role IDs as labels of the links between facets and parts.
   */
  roleLabels: boolean;
  /**
   * True to zoom to fit the whole graph each time its layout settles after
   * a change (e.g. checking or unchecking a facet).
   */
  autoFit: boolean;
  /**
   * True to show the legend.
   */
  legend: boolean;
}

/**
 * The default view options of a facet graph.
 */
export const DEFAULT_FACET_GRAPH_VIEW_OPTIONS: Readonly<FacetGraphViewOptions> =
  Object.freeze({
    sharedParts: true,
    partLabel: 'name',
    roleLabels: true,
    autoFit: true,
    legend: true,
  });

/**
 * A part definition with the facet it belongs to.
 */
export interface FacetPartRef {
  facetId: string;
  definition: PartDefinition;
}

/**
 * The data of a node in a facet graph. A node represents either a facet or
 * a part type.
 */
export interface FacetGraphNodeData {
  /**
   * The node ID: `f:` + facet ID for facets; `p:` + type ID for shared
   * parts, or `p:` + facet ID + `:` + type ID for unshared parts.
   */
  id: string;
  kind: 'facet' | 'part';
  /**
   * The node's main label: the facet label, or the part name.
   */
  label: string;
  /**
   * The fill color, in `#rrggbb` format.
   */
  color: string;
  /**
   * The foreground color with the best contrast against `color`.
   */
  textColor: string;
  /**
   * The radius of the node: for facets, it is just a size hint, as they
   * are drawn as labelled cards.
   */
  radius: number;
  /**
   * The facet definition, for facet nodes.
   */
  facet?: FacetDefinition;
  /**
   * The part type ID, for part nodes.
   */
  typeId?: string;
  /**
   * The part definitions represented by this node, for part nodes. This
   * includes the definitions from all the facets (visible or not) when
   * parts are shared, so that users can see where else the part is used.
   */
  parts?: FacetPartRef[];
  /**
   * The IDs of the visible facets linked to this node.
   */
  facetIds: string[];
  /**
   * True if the part is required by at least one of the visible facets
   * linked to it.
   */
  required?: boolean;
}

/**
 * The data of a link between a facet node (source) and a part node (target).
 */
export interface FacetGraphLinkData {
  /**
   * The link ID: facet ID + `|` + type ID + `|` + role ID.
   */
  id: string;
  source: string;
  target: string;
  facetId: string;
  definition: PartDefinition;
  /**
   * The part's role ID, if any. This is the label of the link.
   */
  roleId?: string;
  required: boolean;
  /**
   * The color of the link: the color of the part definition.
   */
  color: string;
  /**
   * The link curvature: 0 for a straight link. This is non-zero when there
   * are several links between the same nodes (i.e. the same part type with
   * different roles in the same facet), so that they do not overlap.
   */
  curvature: number;
  /**
   * The count of links between the same nodes as this link, including it:
   * 1 for a link with no parallel links.
   */
  parallelCount: number;
}

/**
 * The data of a facet graph.
 */
export interface FacetGraphData {
  nodes: FacetGraphNodeData[];
  links: FacetGraphLinkData[];
}
