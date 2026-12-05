import {
  buildFacetGraphSvg,
  escapeXml,
  estimateTextWidth,
  FacetGraphSnapshot,
  getReadableAngle,
} from './facet-graph-svg';

const THEME = {
  background: '#ffffff',
  text: '#111111',
  labelBackground: '#fafafa',
  outline: '#999999',
  fontFamily: 'Roboto, sans-serif',
  facetFontSize: 12,
  partFontSize: 9,
  linkFontSize: 7.5,
};

function snapshot(): FacetGraphSnapshot {
  return {
    title: 'Facets & parts',
    theme: THEME,
    nodes: [
      {
        kind: 'facet',
        x: 0,
        y: 0,
        radius: 16,
        width: 80,
        height: 24,
        color: '#ff0000',
        textColor: 'white',
        label: 'Person <1>',
      },
      {
        kind: 'part',
        x: 100,
        y: 50,
        radius: 7,
        color: '#00ff00',
        textColor: 'black',
        label: 'notes',
        shared: true,
      },
    ],
    links: [
      {
        x1: 0,
        y1: 0,
        x2: 100,
        y2: 50,
        curvature: 0,
        color: '#ff0000',
        width: 1.6,
        dashed: false,
      },
      {
        x1: 0,
        y1: 0,
        x2: 100,
        y2: 50,
        curvature: 0.3,
        color: '#ff0000',
        width: 1,
        dashed: true,
        label: 'bio',
      },
    ],
  };
}

describe('escapeXml', () => {
  it('should escape XML special characters', () => {
    expect(escapeXml(`<a href="x">'&'</a>`)).toBe(
      '&lt;a href=&quot;x&quot;&gt;&apos;&amp;&apos;&lt;/a&gt;',
    );
  });
});

describe('getReadableAngle', () => {
  it('should keep angles within ±90°', () => {
    expect(getReadableAngle(0.5)).toBe(0.5);
    expect(getReadableAngle(Math.PI)).toBeCloseTo(0);
    expect(getReadableAngle(-Math.PI * 0.75)).toBeCloseTo(Math.PI * 0.25);
  });
});

describe('buildFacetGraphSvg', () => {
  it('should build a standalone SVG document', () => {
    const svg = buildFacetGraphSvg(snapshot());
    expect(svg.startsWith('<?xml')).toBe(true);
    expect(svg).toContain('<svg xmlns="http://www.w3.org/2000/svg"');
    expect(svg).toContain('<title>Facets &amp; parts</title>');
    expect(svg.trim().endsWith('</svg>')).toBe(true);
  });

  it('should escape labels', () => {
    const svg = buildFacetGraphSvg(snapshot());
    expect(svg).toContain('Person &lt;1&gt;');
    expect(svg).not.toContain('Person <1>');
  });

  it('should render straight, curved and dashed links', () => {
    const svg = buildFacetGraphSvg(snapshot());
    expect(svg).toContain('d="M0,0 L100,50"');
    expect(svg).toMatch(/d="M0,0 Q[-\d.]+,[-\d.]+ 100,50"/);
    expect(svg.match(/stroke-dasharray/g)?.length).toBe(1);
  });

  it('should render link labels, facet cards and part circles', () => {
    const svg = buildFacetGraphSvg(snapshot());
    expect(svg).toContain('>bio</text>');
    expect(svg).toContain('<rect x="-40" y="-12" width="80" height="24"');
    // shared parts have a double ring
    expect(svg.match(/<circle/g)?.length).toBe(2);
    expect(svg).toContain('>notes</text>');
  });

  it('should draw facets after parts, so that they are on top', () => {
    const svg = buildFacetGraphSvg(snapshot());
    expect(svg.indexOf('>notes<')).toBeLessThan(svg.indexOf('Person &lt;1'));
  });

  it('should fit the view box to the graph with padding', () => {
    const svg = buildFacetGraphSvg(snapshot(), estimateTextWidth, 10);
    const m = svg.match(/viewBox="([-\d.]+) ([-\d.]+) ([-\d.]+) ([-\d.]+)"/)!;
    const [x, y, w, h] = m.slice(1).map(Number);
    // the facet card starts at -40,-12
    expect(x).toBeLessThanOrEqual(-50);
    expect(y).toBeLessThanOrEqual(-22);
    // the part circle ends at 107,57 and its label below
    expect(x + w).toBeGreaterThanOrEqual(117);
    expect(y + h).toBeGreaterThanOrEqual(67);
  });

  it('should scale the default display size, not the view box', () => {
    const svg = buildFacetGraphSvg(snapshot(), estimateTextWidth, 10, 2);
    const vb = svg.match(/viewBox="[-\d.]+ [-\d.]+ ([\d.]+) ([\d.]+)"/)!;
    const size = svg.match(/ width="([\d.]+)" height="([\d.]+)"/)!;
    expect(Number(size[1])).toBeCloseTo(Number(vb[1]) * 2, 1);
    expect(Number(size[2])).toBeCloseTo(Number(vb[2]) * 2, 1);
  });

  it('should omit the background when null', () => {
    const s = snapshot();
    s.theme = { ...THEME, background: null };
    const svg = buildFacetGraphSvg(s);
    expect(svg).not.toContain('fill="#ffffff"');
  });

  it('should use the specified text measurer', () => {
    const measure = vi.fn(() => 50);
    buildFacetGraphSvg(snapshot(), measure);
    expect(measure).toHaveBeenCalledWith('bio', THEME.linkFontSize);
  });

  it('should handle an empty snapshot', () => {
    const svg = buildFacetGraphSvg({ theme: THEME, nodes: [], links: [] });
    expect(svg).toContain('<svg');
    expect(svg).toContain('viewBox="-40 -40 80 80"');
  });

  it('should set opacity when less than 1', () => {
    const s = snapshot();
    s.nodes[1].opacity = 0.5;
    expect(buildFacetGraphSvg(s)).toContain('opacity="0.5"');
  });
});
