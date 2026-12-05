import { FacetDefinition } from '@myrmidon/cadmus-core';

import {
  buildFacetGraph,
  FACET_FALLBACK_COLOR,
  getFacetNodeId,
  getLinkGeometry,
  getPartNodeId,
  normalizeColorKey,
  PART_FALLBACK_COLOR,
  PART_NODE_RADIUS,
  truncateText,
} from './facet-graph-builder';

const FACETS: FacetDefinition[] = [
  {
    id: 'person',
    label: 'Person',
    colorKey: 'ff0000',
    description: 'A person',
    partDefinitions: [
      {
        typeId: 'it.vedph.metadata',
        name: 'metadata',
        colorKey: '00ff00',
        isRequired: true,
      },
      {
        typeId: 'it.vedph.note-set',
        name: 'notes',
        colorKey: '0000ff',
      },
      {
        typeId: 'it.vedph.note-set',
        roleId: 'bio',
        name: 'bio notes',
        colorKey: '0000ff',
      },
    ],
  },
  {
    id: 'place',
    label: 'Place',
    colorKey: '#abc',
    description: 'A place',
    partDefinitions: [
      {
        typeId: 'it.vedph.metadata',
        name: 'meta (place)',
        colorKey: '112233',
      },
      { typeId: 'it.vedph.chronotopes', name: 'chronotopes' },
    ],
  },
];

describe('normalizeColorKey', () => {
  it('should normalize 6-digits keys with or without #', () => {
    expect(normalizeColorKey('FF8800', '#000000')).toBe('#ff8800');
    expect(normalizeColorKey('#ff8800', '#000000')).toBe('#ff8800');
  });

  it('should expand 3-digits keys', () => {
    expect(normalizeColorKey('abc', '#000000')).toBe('#aabbcc');
    expect(normalizeColorKey('#ABC', '#000000')).toBe('#aabbcc');
  });

  it('should return the fallback for empty or invalid keys', () => {
    expect(normalizeColorKey('', '#123456')).toBe('#123456');
    expect(normalizeColorKey(undefined, '#123456')).toBe('#123456');
    expect(normalizeColorKey('red', '#123456')).toBe('#123456');
    expect(normalizeColorKey('12345', '#123456')).toBe('#123456');
  });
});

describe('truncateText', () => {
  it('should leave short texts unchanged', () => {
    expect(truncateText('abc', 3)).toBe('abc');
    expect(truncateText('', 3)).toBe('');
  });

  it('should truncate long texts with an ellipsis within max length', () => {
    const t = truncateText('abcdefghij', 5);
    expect(t).toBe('abcd…');
    expect(t.length).toBe(5);
  });
});

describe('getLinkGeometry', () => {
  it('should return the segment middle for straight links', () => {
    const g = getLinkGeometry(0, 0, 10, 0, 0);
    expect(g).toEqual({ x: 5, y: 0, cx: null, cy: null, angle: 0 });
  });

  it('should return the curve middle for curved links', () => {
    // length 10, curvature 0.5: control point 5 units on the left of the
    // segment middle (which for angle 0 is -y), curve middle at half that
    const g = getLinkGeometry(0, 0, 10, 0, 0.5);
    expect(g.cx).toBeCloseTo(5);
    expect(g.cy).toBeCloseTo(-5);
    expect(g.x).toBeCloseTo(5);
    expect(g.y).toBeCloseTo(-2.5);
    expect(g.angle).toBe(0);
  });
});

describe('buildFacetGraph', () => {
  it('should build a node per facet and per shared part type', () => {
    const data = buildFacetGraph(FACETS, [], { sharedParts: true });

    const ids = data.nodes.map((n) => n.id);
    expect(ids).toEqual([
      getFacetNodeId('person'),
      getPartNodeId('it.vedph.metadata'),
      getPartNodeId('it.vedph.note-set'),
      getFacetNodeId('place'),
      getPartNodeId('it.vedph.chronotopes'),
    ]);
    expect(data.links.length).toBe(5);
  });

  it('should link a shared part to all its visible facets', () => {
    const data = buildFacetGraph(FACETS, [], { sharedParts: true });
    const meta = data.nodes.find(
      (n) => n.id === getPartNodeId('it.vedph.metadata'),
    )!;
    expect(meta.facetIds).toEqual(['person', 'place']);
    // shared parts are bigger
    expect(meta.radius).toBeGreaterThan(PART_NODE_RADIUS);
    // name and color come from the first definition
    expect(meta.label).toBe('metadata');
    expect(meta.color).toBe('#00ff00');
    // all the definitions are listed
    expect(meta.parts!.map((p) => p.facetId)).toEqual(['person', 'place']);
    expect(meta.required).toBe(true);
  });

  it('should give each facet its own part nodes when not shared', () => {
    const data = buildFacetGraph(FACETS, [], { sharedParts: false });
    const parts = data.nodes.filter((n) => n.kind === 'part');
    expect(parts.map((n) => n.id)).toEqual([
      getPartNodeId('it.vedph.metadata', 'person'),
      getPartNodeId('it.vedph.note-set', 'person'),
      getPartNodeId('it.vedph.metadata', 'place'),
      getPartNodeId('it.vedph.chronotopes', 'place'),
    ]);
    const placeMeta = parts[2];
    expect(placeMeta.label).toBe('meta (place)');
    expect(placeMeta.color).toBe('#112233');
    expect(placeMeta.radius).toBe(PART_NODE_RADIUS);
    expect(placeMeta.required).toBe(false);
  });

  it('should exclude hidden facets, keeping shared part colors stable', () => {
    const data = buildFacetGraph(FACETS, new Set(['person']), {
      sharedParts: true,
    });
    expect(data.nodes.map((n) => n.id)).toEqual([
      getFacetNodeId('place'),
      getPartNodeId('it.vedph.metadata'),
      getPartNodeId('it.vedph.chronotopes'),
    ]);
    const meta = data.nodes[1];
    // still from the first definition, in the hidden facet
    expect(meta.color).toBe('#00ff00');
    expect(meta.facetIds).toEqual(['place']);
    // not required in the visible facets
    expect(meta.required).toBe(false);
    expect(meta.radius).toBe(PART_NODE_RADIUS);
  });

  it('should label links with role IDs and spread parallel links', () => {
    const data = buildFacetGraph(FACETS, [], { sharedParts: true });
    const notes = data.links.filter(
      (l) => l.target === getPartNodeId('it.vedph.note-set'),
    );
    expect(notes.length).toBe(2);
    expect(notes.map((l) => l.roleId)).toEqual([undefined, 'bio']);
    expect(notes[0].curvature).toBe(-notes[1].curvature);
    expect(notes[0].curvature).not.toBe(0);
    expect(notes.map((l) => l.parallelCount)).toEqual([2, 2]);
    // single links are straight
    const chrono = data.links.find(
      (l) => l.target === getPartNodeId('it.vedph.chronotopes'),
    )!;
    expect(chrono.curvature).toBe(0);
    expect(chrono.parallelCount).toBe(1);
  });

  it('should set required and colors on links', () => {
    const data = buildFacetGraph(FACETS, [], { sharedParts: true });
    const metaLink = data.links.find((l) => l.id === 'person|it.vedph.metadata|')!;
    expect(metaLink.required).toBe(true);
    expect(metaLink.color).toBe('#00ff00');
    expect(metaLink.source).toBe(getFacetNodeId('person'));
    const chrono = data.links.find(
      (l) => l.id === 'place|it.vedph.chronotopes|',
    )!;
    expect(chrono.required).toBe(false);
    expect(chrono.color).toBe(PART_FALLBACK_COLOR);
  });

  it('should use fallback colors and the contrast function', () => {
    const contrast = vi.fn((c: string) => (c === '#ff0000' ? 'white' : 'black'));
    const facets: FacetDefinition[] = [
      { ...FACETS[0] },
      {
        id: 'x',
        label: '',
        colorKey: 'nope',
        description: '',
        partDefinitions: [],
      },
    ];
    const data = buildFacetGraph(facets, [], {
      sharedParts: true,
      getContrastColor: contrast,
    });
    expect(data.nodes[0].textColor).toBe('white');
    const x = data.nodes.find((n) => n.id === getFacetNodeId('x'))!;
    expect(x.color).toBe(FACET_FALLBACK_COLOR);
    // the label falls back to the ID
    expect(x.label).toBe('x');
    expect(contrast).toHaveBeenCalledWith('#ff0000');
  });

  it('should ignore duplicate definitions and parts without type', () => {
    const facets: FacetDefinition[] = [
      {
        id: 'a',
        label: 'A',
        colorKey: 'ffffff',
        description: '',
        partDefinitions: [
          { typeId: 't', name: 'T' },
          { typeId: 't', name: 'T again' },
          { typeId: '', name: 'empty' },
        ],
      },
    ];
    const data = buildFacetGraph(facets, [], { sharedParts: true });
    expect(data.nodes.length).toBe(2);
    expect(data.links.length).toBe(1);
  });

  it('should return an empty graph for no facets', () => {
    expect(buildFacetGraph([], [], { sharedParts: true })).toEqual({
      nodes: [],
      links: [],
    });
  });
});
