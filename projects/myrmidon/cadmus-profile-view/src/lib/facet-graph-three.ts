import {
  CanvasTexture,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TorusGeometry,
} from 'three';

/**
 * The subset of three.js used to build the 3D objects of a facet graph.
 * It is imported by name (rather than as a namespace), so that bundlers can
 * leave out the rest of three.js.
 */
export const FACET_GRAPH_THREE = {
  CanvasTexture,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TorusGeometry,
};

/**
 * The subset of three.js used to build the 3D objects of a facet graph.
 */
export type FacetGraphThree = typeof FACET_GRAPH_THREE;
