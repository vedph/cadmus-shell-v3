import { ThesaurusEntry } from '@myrmidon/cadmus-core';
import { AnnotatedTextRange, ExportedSegment } from '@myrmidon/cadmus-api';

/**
 * The feature of a segment at the end of its line.
 */
const F_EOL_TAIL = 'eol-tail';

/**
 * The colors used for layers without a color in their facet definition.
 */
const DEFAULT_LAYER_COLORS = [
  '#4285f4',
  '#e8710a',
  '#1e8e3e',
  '#d01884',
  '#9334e6',
  '#129eaf',
  '#b06000',
  '#d93025',
];

/**
 * The components of a fragment ID, having form `typeId:roleId@index`, where
 * `roleId` is the role ID of the layer part (e.g. `fr.it.vedph.comment`, or
 * `fr.it.vedph.comment:scholarly`).
 */
export interface FragmentRef {
  id: string;
  typeId: string;
  roleId: string;
  index: number;
}

/**
 * A layer to display in a text preview.
 */
export interface PreviewLayer {
  /** The ID of the layer part. */
  id: string;
  typeId: string;
  roleId: string;
  name: string;
  color: string;
  fragmentCount: number;
}

/**
 * A span of text, linked to the same fragments in all its extent.
 */
export interface PreviewSpan {
  /** The span's ordinal number in the whole text (0-N). */
  index: number;
  text: string;
  fragments: FragmentRef[];
  /** The layers of the fragments, without duplicates. */
  layers: PreviewLayer[];
}

/**
 * Parse the specified fragment ID.
 *
 * @param id The ID.
 * @returns The parsed ID or undefined if invalid.
 */
export function parseFragmentId(id: string): FragmentRef | undefined {
  const m = /^([^:@]+):([^@]+)@(\d+)$/.exec(id);
  return m ? { id, typeId: m[1], roleId: m[2], index: +m[3] } : undefined;
}

/**
 * Get the key of a layer, which is equal to the part of fragment IDs before
 * `@`.
 */
export function getLayerKey(layer: {
  typeId: string;
  roleId?: string;
}): string {
  return `${layer.typeId}:${layer.roleId || ''}`;
}

/**
 * Get the human-friendly name of a part or layer from the model types
 * thesaurus. A role following the fragment type ID is added to its name, e.g.
 * `comment (scholarly)`.
 *
 * @param typeId The type ID: for layers, this is their role ID.
 * @param entries The thesaurus entries.
 * @returns The name, or the ID itself when not found.
 */
export function getTypeName(
  typeId: string,
  entries?: readonly ThesaurusEntry[],
): string {
  const find = (id: string) => entries?.find((e) => e.id === id)?.value;

  const name = find(typeId);
  if (name) {
    return name;
  }
  const i = typeId.indexOf(':');
  return i === -1
    ? typeId
    : `${find(typeId.substring(0, i)) || typeId.substring(0, i)} (${typeId.substring(i + 1)})`;
}

/**
 * Get the color for a layer without a color.
 *
 * @param index The layer's index.
 * @returns CSS color.
 */
export function getDefaultLayerColor(index: number): string {
  return DEFAULT_LAYER_COLORS[index % DEFAULT_LAYER_COLORS.length];
}

function getFragmentIds(segment: ExportedSegment): string[] {
  const ids = new Set<string>();
  for (const range of (segment.payloads || []) as AnnotatedTextRange[]) {
    range?.fragmentIds?.forEach((id) => ids.add(id));
  }
  return [...ids];
}

/**
 * Build the lines of spans to display from the received segments and layers.
 * Fragments belonging to other layers are ignored, and adjacent segments
 * linked to the same fragments are merged into a single span.
 *
 * @param segments The segments.
 * @param layers The visible layers.
 * @returns Lines of spans. A blank line has no spans.
 */
export function buildPreviewLines(
  segments: readonly ExportedSegment[],
  layers: readonly PreviewLayer[],
): PreviewSpan[][] {
  const layerMap = new Map(layers.map((l) => [getLayerKey(l), l]));
  const lines: PreviewSpan[][] = [];
  let line: PreviewSpan[] = [];
  let open = false;
  let index = 0;

  for (const segment of segments) {
    open = true;
    const fragments = getFragmentIds(segment)
      .map((id) => parseFragmentId(id))
      .filter((f) => !!f && layerMap.has(getLayerKey(f))) as FragmentRef[];

    if (segment.text) {
      const last = line[line.length - 1];
      if (
        last?.fragments.length === fragments.length &&
        last.fragments.every((f, i) => f.id === fragments[i].id)
      ) {
        last.text += segment.text;
      } else {
        line.push({
          index: index++,
          text: segment.text,
          fragments,
          layers: [
            ...new Set(fragments.map((f) => layerMap.get(getLayerKey(f))!)),
          ],
        });
      }
    }

    if (segment.features?.some((f) => f.name === F_EOL_TAIL)) {
      lines.push(line);
      line = [];
      open = false;
    }
  }
  if (open) {
    lines.push(line);
  }
  return lines;
}

/**
 * Get the fragments which are not linked to any portion of the text. This
 * happens when the text was edited after its layers, so that the location
 * of a fragment no longer exists.
 *
 * @param segments The segments.
 * @param layers The layers to check.
 * @returns The fragments.
 */
export function getLostFragments(
  segments: readonly ExportedSegment[],
  layers: readonly PreviewLayer[],
): FragmentRef[] {
  const found = new Set(segments.flatMap((s) => getFragmentIds(s)));
  return layers.flatMap((l) =>
    Array.from({ length: l.fragmentCount }, (_, i) => ({
      id: `${getLayerKey(l)}@${i}`,
      typeId: l.typeId,
      roleId: l.roleId,
      index: i,
    })).filter((f) => !found.has(f.id)),
  );
}
