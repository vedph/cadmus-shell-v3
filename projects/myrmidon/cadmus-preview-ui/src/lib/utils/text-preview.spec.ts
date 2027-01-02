import { ExportedSegment } from '@myrmidon/cadmus-api';

import {
  buildPreviewLines,
  getLostFragments,
  getTypeName,
  parseFragmentId,
  PreviewLayer,
} from './text-preview';

const T = 'it.vedph.token-text-layer';

function layer(roleId: string, fragmentCount = 1): PreviewLayer {
  return {
    id: roleId,
    typeId: T,
    roleId,
    name: roleId,
    color: '#ff0000',
    fragmentCount,
  };
}

function segment(
  text: string,
  ids: string[] = [],
  eol = false,
): ExportedSegment {
  return {
    sourceId: 1,
    text,
    payloads: [{ start: 0, end: 0, fragmentIds: ids }],
    features: eol ? [{ name: 'eol-tail', value: '1' }] : undefined,
  };
}

describe('text-preview utils', () => {
  it('should parse fragment IDs', () => {
    expect(parseFragmentId(`${T}:fr.a@12`)).toEqual({
      id: `${T}:fr.a@12`,
      typeId: T,
      roleId: 'fr.a',
      index: 12,
    });
    expect(parseFragmentId(`${T}:fr.a:x@0`)?.roleId).toBe('fr.a:x');
    expect(parseFragmentId('')).toBeUndefined();
    expect(parseFragmentId(`${T}:fr.a`)).toBeUndefined();
  });

  it('should get type names', () => {
    const entries = [
      { id: 'fr.a', value: 'comment' },
      { id: 'fr.a:y', value: 'special' },
    ];
    expect(getTypeName('fr.a', entries)).toBe('comment');
    expect(getTypeName('fr.a:x', entries)).toBe('comment (x)');
    expect(getTypeName('fr.a:y', entries)).toBe('special');
    expect(getTypeName('fr.b', entries)).toBe('fr.b');
    expect(getTypeName('fr.b:x')).toBe('fr.b (x)');
  });

  it('should build lines, keeping blank ones', () => {
    const lines = buildPreviewLines(
      [segment('a', [], true), segment('', [], true), segment('b')],
      [],
    );
    expect(lines.map((l) => l.map((s) => s.text).join(''))).toEqual([
      'a',
      '',
      'b',
    ]);
  });

  it('should have no lines without segments', () => {
    expect(buildPreviewLines([], [])).toEqual([]);
  });

  it('should link spans only to visible layers, merging equal ones', () => {
    const a = `${T}:fr.a@0`;
    const b = `${T}:fr.b@0`;
    const segments = [segment('x', [a]), segment('y', [a, b]), segment('z')];

    const all = buildPreviewLines(segments, [layer('fr.a'), layer('fr.b')])[0];
    expect(all.map((s) => s.text)).toEqual(['x', 'y', 'z']);
    expect(all[1].layers.map((l) => l.id)).toEqual(['fr.a', 'fr.b']);

    const some = buildPreviewLines(segments, [layer('fr.a')])[0];
    expect(some.map((s) => s.text)).toEqual(['xy', 'z']);
    expect(some[0].fragments.map((f) => f.id)).toEqual([a]);
  });

  it('should not confuse a layer with the same layer with a role', () => {
    const lines = buildPreviewLines(
      [segment('x', [`${T}:fr.a:r@0`])],
      [layer('fr.a')],
    );
    expect(lines[0][0].fragments).toEqual([]);
  });

  it('should not merge different fragments of the same layer', () => {
    const lines = buildPreviewLines(
      [segment('x', [`${T}:fr.a@0`]), segment('y', [`${T}:fr.a@1`])],
      [layer('fr.a', 2)],
    );
    expect(lines[0].length).toBe(2);
  });

  it('should survive segments without payloads', () => {
    const lines = buildPreviewLines(
      [{ sourceId: 1, text: 'x' }, { sourceId: 1, text: 'y', payloads: [null] }],
      [layer('fr.a')],
    );
    expect(lines[0].map((s) => s.text)).toEqual(['xy']);
  });

  it('should find the fragments not linked to the text', () => {
    const lost = getLostFragments(
      [segment('x', [`${T}:fr.a@1`])],
      [layer('fr.a', 3)],
    );
    expect(lost.map((f) => f.index)).toEqual([0, 2]);
  });
});
