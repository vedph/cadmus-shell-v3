import { InjectionToken } from '@angular/core';

import { FacetGraphMode } from './facet-graph.models';
import type { FacetGraphThree } from './facet-graph-three';

/**
 * A rendering engine for a facet graph: a factory for force-graph (2D) or
 * 3d-force-graph (3D) instances.
 */
export interface FacetGraphEngine {
  /**
   * Create a graph instance rendered into the specified container. The
   * instance has the chainable API of force-graph (2D) or 3d-force-graph
   * (3D), according to the engine's mode.
   */
  // the two libraries have different, incompatible chainable types
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  create(container: HTMLElement): any;
  /**
   * The three.js classes used to build 3D objects. Present only in 3D.
   */
  three?: FacetGraphThree;
}

/**
 * A function loading the rendering engine for the specified mode.
 */
export type FacetGraphEngineLoader = (
  mode: FacetGraphMode,
) => Promise<FacetGraphEngine>;

/**
 * The default engine loader. Libraries are loaded lazily, so that they are
 * not in the bundle of pages which do not use the graph, and three.js (by
 * far the largest one) is loaded only when the 3D mode is first used.
 */
export const loadDefaultFacetGraphEngine: FacetGraphEngineLoader = async (
  mode: FacetGraphMode,
) => {
  if (mode === '2d') {
    const { default: ForceGraph } = await import('force-graph');
    return {
      create: (container: HTMLElement) => new ForceGraph(container),
    };
  }
  const [{ default: ForceGraph3D }, { FACET_GRAPH_THREE }] = await Promise.all([
    import('3d-force-graph'),
    import('./facet-graph-three'),
  ]);
  return {
    create: (container: HTMLElement) =>
      new ForceGraph3D(container, { controlType: 'orbit' }),
    three: FACET_GRAPH_THREE,
  };
};

/**
 * The injection token for the engine loader used by `FacetGraphComponent`.
 * By default, this loads force-graph and 3d-force-graph. Override it to
 * provide a different engine, e.g. a fake one in tests.
 */
export const FACET_GRAPH_ENGINE_LOADER =
  new InjectionToken<FacetGraphEngineLoader>('FACET_GRAPH_ENGINE_LOADER', {
    providedIn: 'root',
    factory: () => loadDefaultFacetGraphEngine,
  });
