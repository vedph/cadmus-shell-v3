import { getLinkGeometry } from './facet-graph-builder';

/**
 * A node in a facet graph snapshot, ready to be rendered as SVG.
 */
export interface FacetGraphSvgNode {
  kind: 'facet' | 'part';
  x: number;
  y: number;
  /**
   * The circle radius, for parts.
   */
  radius: number;
  /**
   * The card width, for facets.
   */
  width?: number;
  /**
   * The card height, for facets.
   */
  height?: number;
  color: string;
  textColor: string;
  /**
   * The label: inside the card for facets, below the circle for parts.
   */
  label?: string;
  /**
   * True to draw a double ring, for parts shared by several facets.
   */
  shared?: boolean;
  /**
   * The node opacity (0-1), default 1.
   */
  opacity?: number;
}

/**
 * A link in a facet graph snapshot, ready to be rendered as SVG.
 */
export interface FacetGraphSvgLink {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  curvature: number;
  color: string;
  width: number;
  dashed: boolean;
  label?: string;
  /**
   * The link opacity (0-1), default 1.
   */
  opacity?: number;
}

/**
 * The colors and fonts of a facet graph snapshot.
 */
export interface FacetGraphSvgTheme {
  /**
   * The background color, or null for a transparent background.
   */
  background: string | null;
  /**
   * The color of labels drawn outside nodes.
   */
  text: string;
  /**
   * The background color of link labels.
   */
  labelBackground: string;
  /**
   * The stroke color of node borders.
   */
  outline: string;
  fontFamily: string;
  facetFontSize: number;
  partFontSize: number;
  linkFontSize: number;
}

/**
 * A snapshot of a facet graph, ready to be rendered as SVG.
 */
export interface FacetGraphSnapshot {
  title?: string;
  nodes: FacetGraphSvgNode[];
  links: FacetGraphSvgLink[];
  theme: FacetGraphSvgTheme;
}

/**
 * The function used to measure the width of a text with the specified
 * font size.
 */
export type TextMeasurer = (text: string, fontSize: number) => number;

/**
 * Estimate the width of a text, when no real measurer is available.
 */
export const estimateTextWidth: TextMeasurer = (text, fontSize) =>
  text.length * fontSize * 0.6;

/**
 * Escape the specified text for XML content or attributes.
 */
export function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function n(value: number): string {
  // 2 decimals are more than enough, and keep the file small
  return String(Math.round(value * 100) / 100);
}

function opacityAttr(opacity: number | undefined): string {
  return opacity !== undefined && opacity < 1
    ? ` opacity="${n(Math.max(0, opacity))}"`
    : '';
}

/**
 * Get the angle at which a label along a link must be rotated so that it
 * is parallel to the link and never upside down.
 *
 * @param angle The link angle in radians.
 * @returns The label angle in radians.
 */
export function getReadableAngle(angle: number): number {
  if (angle > Math.PI / 2) return angle - Math.PI;
  if (angle < -Math.PI / 2) return angle + Math.PI;
  return angle;
}

/**
 * Render the specified facet graph snapshot as a standalone SVG document.
 * The SVG view box fits the whole graph, with the specified padding.
 *
 * @param snapshot The snapshot.
 * @param measure The function used to measure texts, used to size the
 * background of link labels.
 * @param padding The padding around the graph.
 * @param scale The ratio between the SVG default display size (its width
 * and height) and its view box. Being a vector image, this affects only
 * the size at which it is displayed by default.
 * @returns The SVG code.
 */
export function buildFacetGraphSvg(
  snapshot: FacetGraphSnapshot,
  measure: TextMeasurer = estimateTextWidth,
  padding = 40,
  scale = 1,
): string {
  const { theme } = snapshot;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const extend = (x1: number, y1: number, x2: number, y2: number) => {
    minX = Math.min(minX, x1);
    minY = Math.min(minY, y1);
    maxX = Math.max(maxX, x2);
    maxY = Math.max(maxY, y2);
  };

  // links
  const linkSvg: string[] = [];
  const linkLabelSvg: string[] = [];
  for (const link of snapshot.links) {
    const g = getLinkGeometry(
      link.x1,
      link.y1,
      link.x2,
      link.y2,
      link.curvature,
    );
    const d =
      g.cx === null
        ? `M${n(link.x1)},${n(link.y1)} L${n(link.x2)},${n(link.y2)}`
        : `M${n(link.x1)},${n(link.y1)} Q${n(g.cx)},${n(g.cy!)} ${n(link.x2)},${n(link.y2)}`;
    extend(
      Math.min(link.x1, link.x2),
      Math.min(link.y1, link.y2),
      Math.max(link.x1, link.x2),
      Math.max(link.y1, link.y2),
    );
    linkSvg.push(
      `<path d="${d}" fill="none" stroke="${escapeXml(link.color)}" ` +
        `stroke-width="${n(link.width)}"` +
        (link.dashed ? ` stroke-dasharray="${n(link.width * 4)} ${n(link.width * 3)}"` : '') +
        `${opacityAttr(link.opacity)}/>`,
    );
    if (link.label) {
      const fs = theme.linkFontSize;
      const w = measure(link.label, fs) + fs * 0.8;
      const h = fs * 1.5;
      const deg = (getReadableAngle(g.angle) * 180) / Math.PI;
      extend(g.x - w / 2, g.y - w / 2, g.x + w / 2, g.y + w / 2);
      linkLabelSvg.push(
        `<g transform="translate(${n(g.x)},${n(g.y)}) rotate(${n(deg)})"${opacityAttr(link.opacity)}>` +
          `<rect x="${n(-w / 2)}" y="${n(-h / 2)}" width="${n(w)}" height="${n(h)}" ` +
          `rx="${n(h / 2)}" fill="${escapeXml(theme.labelBackground)}" ` +
          `stroke="${escapeXml(link.color)}" stroke-width="0.5"/>` +
          `<text font-size="${n(fs)}" fill="${escapeXml(theme.text)}" ` +
          `text-anchor="middle" dominant-baseline="central">${escapeXml(link.label)}</text>` +
          `</g>`,
      );
    }
  }

  // nodes: parts first, so that facets are on top
  const nodeSvg: string[] = [];
  const ordered = [
    ...snapshot.nodes.filter((nd) => nd.kind === 'part'),
    ...snapshot.nodes.filter((nd) => nd.kind === 'facet'),
  ];
  for (const node of ordered) {
    if (node.kind === 'facet') {
      const w = node.width ?? node.radius * 4;
      const h = node.height ?? node.radius * 2;
      extend(node.x - w / 2, node.y - h / 2, node.x + w / 2, node.y + h / 2);
      nodeSvg.push(
        `<g${opacityAttr(node.opacity)}>` +
          `<rect x="${n(node.x - w / 2)}" y="${n(node.y - h / 2)}" ` +
          `width="${n(w)}" height="${n(h)}" rx="${n(Math.min(h / 2, 10))}" ` +
          `fill="${escapeXml(node.color)}" stroke="${escapeXml(theme.outline)}" stroke-width="1"/>` +
          (node.label
            ? `<text x="${n(node.x)}" y="${n(node.y)}" font-size="${n(theme.facetFontSize)}" ` +
              `font-weight="600" fill="${escapeXml(node.textColor)}" ` +
              `text-anchor="middle" dominant-baseline="central">${escapeXml(node.label)}</text>`
            : '') +
          `</g>`,
      );
    } else {
      const r = node.radius;
      const fs = theme.partFontSize;
      const labelY = node.y + r + fs * 1.1;
      extend(node.x - r - 2, node.y - r - 2, node.x + r + 2, node.y + r + 2);
      if (node.label) {
        const w = measure(node.label, fs);
        extend(node.x - w / 2, labelY - fs, node.x + w / 2, labelY + fs * 0.5);
      }
      nodeSvg.push(
        `<g${opacityAttr(node.opacity)}>` +
          (node.shared
            ? `<circle cx="${n(node.x)}" cy="${n(node.y)}" r="${n(r + 2.5)}" ` +
              `fill="none" stroke="${escapeXml(node.color)}" stroke-width="1"/>`
            : '') +
          `<circle cx="${n(node.x)}" cy="${n(node.y)}" r="${n(r)}" ` +
          `fill="${escapeXml(node.color)}" stroke="${escapeXml(theme.outline)}" stroke-width="1"/>` +
          (node.label
            ? `<text x="${n(node.x)}" y="${n(labelY)}" font-size="${n(fs)}" ` +
              `fill="${escapeXml(theme.text)}" text-anchor="middle">${escapeXml(node.label)}</text>`
            : '') +
          `</g>`,
      );
    }
  }

  if (!isFinite(minX)) {
    minX = minY = 0;
    maxX = maxY = 0;
  }
  minX -= padding;
  minY -= padding;
  const width = Math.max(1, maxX + padding - minX);
  const height = Math.max(1, maxY + padding - minY);

  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<svg xmlns="http://www.w3.org/2000/svg" ` +
    `viewBox="${n(minX)} ${n(minY)} ${n(width)} ${n(height)}" ` +
    `width="${n(width * scale)}" height="${n(height * scale)}" ` +
    `font-family="${escapeXml(theme.fontFamily)}">\n` +
    (snapshot.title ? `<title>${escapeXml(snapshot.title)}</title>\n` : '') +
    (theme.background
      ? `<rect x="${n(minX)}" y="${n(minY)}" width="${n(width)}" height="${n(height)}" ` +
        `fill="${escapeXml(theme.background)}"/>\n`
      : '') +
    `<g class="links">${linkSvg.join('')}</g>\n` +
    `<g class="link-labels">${linkLabelSvg.join('')}</g>\n` +
    `<g class="nodes">${nodeSvg.join('')}</g>\n` +
    `</svg>\n`
  );
}
