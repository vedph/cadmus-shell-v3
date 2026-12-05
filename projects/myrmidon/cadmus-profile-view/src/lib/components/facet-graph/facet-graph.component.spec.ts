import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FacetDefinition } from '@myrmidon/cadmus-core';

import {
  FacetGraphComponent,
  withAlpha,
  withGenericFont,
} from './facet-graph.component';
import {
  FACET_GRAPH_ENGINE_LOADER,
  FacetGraphEngine,
} from '../../facet-graph-engine';
import { FacetGraphMode } from '../../facet-graph.models';
import { getFacetNodeId, getPartNodeId } from '../../facet-graph-builder';

/**
 * A fake force-graph instance: every method is chainable, stores its first
 * argument as a property value, and returns it when called with no
 * arguments, like the real kapsule-based instances. This lets us test the
 * component without canvas/WebGL, which jsdom does not provide.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function createFakeGraph(): any {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const props: Record<string, any> = {};
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const calls: { name: string; args: any[] }[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const chainable: any = new Proxy(() => chainable, {
    get: () => chainable,
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const forces: Record<string, any> = { link: chainable, charge: chainable };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const graph: any = new Proxy(
    {},
    {
      get(_, prop: string) {
        if (prop === '__calls') return calls;
        if (prop === '__props') return props;
        if (prop === 'then') return undefined; // not a promise
        if (prop === 'd3Force') {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          return (name: string, force?: any) => {
            if (force === undefined) return forces[name];
            forces[name] = force;
            return graph;
          };
        }
        if (prop === 'graph2ScreenCoords') {
          return (x: number, y: number) => ({ x: x * 2, y: y * 2 });
        }
        if (prop === 'cameraPosition' ) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          return (...args: any[]) => {
            calls.push({ name: prop, args });
            return args.length ? graph : { x: 0, y: 0, z: 400 };
          };
        }
        if (prop === 'controls') {
          return () => ({ target: { x: 0, y: 0, z: 0 } });
        }
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return (...args: any[]) => {
          calls.push({ name: prop, args });
          if (!args.length) return props[prop];
          props[prop] = args[0];
          return graph;
        };
      },
    },
  );
  return graph;
}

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
      { typeId: 'it.vedph.note-set', roleId: 'bio', name: 'bio notes' },
    ],
  },
  {
    id: 'place',
    label: 'Place',
    colorKey: '0000ff',
    description: 'A geographic place',
    partDefinitions: [
      { typeId: 'it.vedph.metadata', name: 'metadata', colorKey: '00ff00' },
    ],
  },
  {
    id: 'work',
    label: 'Work',
    colorKey: 'ffff00',
    description: 'A literary work',
    partDefinitions: [],
  },
];

describe('withAlpha', () => {
  it('should convert hex colors', () => {
    expect(withAlpha('#ff0000', 0.5)).toBe('rgba(255,0,0,0.5)');
    expect(withAlpha('#f00', 1)).toBe('rgba(255,0,0,1)');
  });

  it('should convert rgb and rgba colors, multiplying alpha', () => {
    expect(withAlpha('rgb(1, 2, 3)', 0.5)).toBe('rgba(1,2,3,0.5)');
    expect(withAlpha('rgba(1, 2, 3, 0.5)', 0.5)).toBe('rgba(1,2,3,0.25)');
    expect(withAlpha('rgb(1 2 3 / 50%)', 1)).toBe('rgba(1,2,3,0.5)');
  });

  it('should clamp alpha and leave unknown formats unchanged', () => {
    expect(withAlpha('#000000', 2)).toBe('rgba(0,0,0,1)');
    expect(withAlpha('red', 0.5)).toBe('red');
  });
});

describe('withGenericFont', () => {
  it('should append a generic fallback when missing', () => {
    expect(withGenericFont('Roboto')).toBe(
      'Roboto, "Helvetica Neue", Arial, sans-serif',
    );
  });

  it('should keep families already ending with a generic family', () => {
    expect(withGenericFont('Roboto, sans-serif')).toBe('Roboto, sans-serif');
    expect(withGenericFont('"Fira Code", monospace')).toBe(
      '"Fira Code", monospace',
    );
  });

  it('should return a default for empty values', () => {
    expect(withGenericFont('')).toContain('sans-serif');
    expect(withGenericFont(null)).toContain('sans-serif');
  });
});

describe('FacetGraphComponent', () => {
  let fixture: ComponentFixture<FacetGraphComponent>;
  let component: FacetGraphComponent;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let graphs: { mode: FacetGraphMode; graph: any }[];
  let loader: ReturnType<typeof vi.fn>;
  let failMode: FacetGraphMode | null;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const lastGraph = (): any => graphs[graphs.length - 1].graph;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pushedData = (): { nodes: any[]; links: any[] } =>
    lastGraph().__props['graphData'];

  async function settle(): Promise<void> {
    await fixture.whenStable();
    // let the async engine loading complete
    await new Promise((r) => setTimeout(r));
    await fixture.whenStable();
  }

  beforeEach(async () => {
    graphs = [];
    failMode = null;
    // jsdom has no canvas: the component falls back to estimated text
    // widths, but jsdom would log a "not implemented" error
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    loader = vi.fn(async (mode: FacetGraphMode): Promise<FacetGraphEngine> => {
      if (mode === failMode) throw new Error('no WebGL');
      return {
        create: () => {
          const graph = createFakeGraph();
          graphs.push({ mode, graph });
          return graph;
        },
      };
    });

    await TestBed.configureTestingModule({
      imports: [FacetGraphComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: FACET_GRAPH_ENGINE_LOADER, useValue: loader },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(FacetGraphComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('facets', FACETS);
    await settle();
  });

  afterEach(() => vi.restoreAllMocks());

  it('should create and load the 2D engine', () => {
    expect(component).toBeTruthy();
    expect(loader).toHaveBeenCalledWith('2d');
    expect(graphs.length).toBe(1);
    expect(component.loading()).toBe(false);
  });

  it('should initially check all the facets', () => {
    expect(component.checkedCount()).toBe(3);
    expect(component.stats()).toEqual({ facets: 3, parts: 2, links: 3 });
  });

  it('should push the graph data, placing all the nodes', () => {
    const data = pushedData();
    expect(data.nodes.map((n) => n.id)).toEqual([
      getFacetNodeId('person'),
      getPartNodeId('it.vedph.metadata'),
      getPartNodeId('it.vedph.note-set'),
      getFacetNodeId('place'),
      getFacetNodeId('work'),
    ]);
    expect(data.links.length).toBe(3);
    for (const node of data.nodes) {
      expect(typeof node.x).toBe('number');
      expect(typeof node.y).toBe('number');
    }
    // links reference node objects
    expect(data.links[0].source).toBe(data.nodes[0]);
  });

  it('should render a checkbox per facet and the stats', () => {
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelectorAll('mat-checkbox').length).toBe(3);
    expect(el.querySelector('.fg-stats')?.textContent).toContain('3 facets');
    expect(el.querySelector('.fg-count')?.textContent?.trim()).toBe('3/3');
  });

  it('should fade out the nodes of an unchecked facet, then remove them', async () => {
    const placeNode = pushedData().nodes.find(
      (n) => n.id === getFacetNodeId('place'),
    );
    const placeX = placeNode.x;

    component.setFacetChecked('place', false);
    await fixture.whenStable();

    expect(component.hiddenFacetIds()).toEqual(['place']);
    expect(component.checkedCount()).toBe(2);
    // still there, fading out
    let node = pushedData().nodes.find((n) => n.id === getFacetNodeId('place'));
    expect(node.__dying).toBeGreaterThan(0);
    // the shared part survives, as person still uses it
    const meta = pushedData().nodes.find(
      (n) => n.id === getPartNodeId('it.vedph.metadata'),
    );
    expect(meta.__dying).toBe(0);
    expect(meta.facetIds).toEqual(['person']);

    // removed after the fade
    await new Promise((r) => setTimeout(r, 600));
    node = pushedData().nodes.find((n) => n.id === getFacetNodeId('place'));
    expect(node).toBeUndefined();
    expect(pushedData().links.length).toBe(2);

    // checking it again adds it back
    component.setFacetChecked('place', true);
    await fixture.whenStable();
    node = pushedData().nodes.find((n) => n.id === getFacetNodeId('place'));
    expect(node.__dying).toBe(0);
    expect(node.__born).toBeGreaterThan(0);
    expect(placeX).toBeDefined();
  });

  it('should keep the positions of existing nodes when the data change', async () => {
    const person = pushedData().nodes[0];
    person.x = 123;
    person.y = -45;
    component.setFacetChecked('work', false);
    await fixture.whenStable();
    const again = pushedData().nodes.find((n) => n.id === person.id);
    expect(again).toBe(person);
    expect(again.x).toBe(123);
    expect(again.y).toBe(-45);
  });

  it('should filter facets and apply bulk actions to the filtered ones', async () => {
    component.filterForm.filter().value.set('place');
    await fixture.whenStable();
    expect(component.filteredFacets().map((f) => f.id)).toEqual(['place']);

    component.uncheckAll();
    expect(component.hiddenFacetIds()).toEqual(['place']);

    component.clearFilter();
    component.uncheckAll();
    expect(component.hiddenFacetIds()).toEqual(['person', 'place', 'work']);

    component.checkAll();
    expect(component.hiddenFacetIds()).toEqual([]);
  });

  it('should match facets by ID, label or description', () => {
    component.filterForm.filter().value.set('GEOGRAPHIC');
    expect(component.filteredFacets().map((f) => f.id)).toEqual(['place']);
  });

  it('should invert the selection', () => {
    component.setFacetChecked('person', false);
    component.invertChecked();
    expect(component.hiddenFacetIds()).toEqual(['place', 'work']);
  });

  it('should show only one facet', () => {
    component.showOnly('work');
    expect(component.hiddenFacetIds()).toEqual(['person', 'place']);
    expect(component.stats().facets).toBe(1);
  });

  it('should show a hint when no facet is checked', async () => {
    component.uncheckAll();
    await fixture.whenStable();
    const hint = fixture.nativeElement.querySelector('.fg-hint');
    expect(hint?.textContent).toContain('Check some facets');
  });

  it('should rebuild part nodes when toggling shared parts', async () => {
    component.viewOptions.update((o) => ({ ...o, sharedParts: false }));
    await fixture.whenStable();
    expect(component.stats().parts).toBe(3);
    const ids = pushedData()
      .nodes.filter((n) => !n.__dying)
      .map((n) => n.id);
    expect(ids).toContain(getPartNodeId('it.vedph.metadata', 'place'));
  });

  it('should select a node, show its details, and emit it', async () => {
    const spy = vi.fn();
    component.nodeSelect.subscribe(spy);
    component.selectNode(getFacetNodeId('person'));
    await fixture.whenStable();

    expect(component.selectedNode()?.label).toBe('Person');
    expect(spy).toHaveBeenCalledWith(
      expect.objectContaining({ id: getFacetNodeId('person') }),
    );
    const details = fixture.nativeElement.querySelector('.fg-details');
    expect(details?.textContent).toContain('A person');
    expect(lastGraph().__calls.some((c: any) => c.name === 'centerAt')).toBe(
      true,
    );
  });

  it('should show all the definitions of a selected shared part', async () => {
    component.selectNode(getPartNodeId('it.vedph.metadata'));
    await fixture.whenStable();
    const items = fixture.nativeElement.querySelectorAll('.fg-details-defs li');
    expect(items.length).toBe(2);
    expect(items[0].textContent).toContain('required');
  });

  it('should clear the selection when the selected node disappears', async () => {
    const spy = vi.fn();
    component.nodeSelect.subscribe(spy);
    component.selectNode(getFacetNodeId('place'));
    component.setFacetChecked('place', false);
    await fixture.whenStable();
    expect(component.selectedId()).toBeNull();
    expect(spy).toHaveBeenLastCalledWith(null);
  });

  it('should highlight a facet hovered in the list', () => {
    component.highlightFacet('person');
    expect(component.hovered()).toEqual({
      kind: 'node',
      id: getFacetNodeId('person'),
    });
    component.highlightFacet(null);
    expect(component.hovered()).toBeNull();
  });

  it('should focus on the selected node when the hovered one disappears', async () => {
    component.selectNode(getPartNodeId('it.vedph.metadata'));
    // hovering a facet in the list, then unchecking it
    component.highlightFacet('place');
    component.setFacetChecked('place', false);
    await fixture.whenStable();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const focus = (component as any)._focus();
    expect(focus).toBeTruthy();
    expect(focus.nodes.has(getPartNodeId('it.vedph.metadata'))).toBe(true);
    expect(focus.nodes.has(getFacetNodeId('person'))).toBe(true);
    expect(focus.nodes.has(getFacetNodeId('work'))).toBe(false);
  });

  it('should focus on a hovered link and its ends', () => {
    component.hovered.set({ kind: 'link', id: 'person|it.vedph.note-set|bio' });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const focus = (component as any)._focus();
    expect([...focus.links]).toEqual(['person|it.vedph.note-set|bio']);
    expect([...focus.nodes].sort()).toEqual(
      [getFacetNodeId('person'), getPartNodeId('it.vedph.note-set')].sort(),
    );
  });

  it('should switch to 3D, disposing the 2D graph', async () => {
    const first = lastGraph();
    component.toggleMode();
    await settle();

    expect(loader).toHaveBeenLastCalledWith('3d');
    expect(first.__calls.some((c: any) => c.name === '_destructor')).toBe(true);
    expect(graphs.length).toBe(2);
    expect(graphs[1].mode).toBe('3d');
    // the data are pushed into the new graph, in fresh objects
    const nodes = pushedData().nodes;
    expect(nodes.length).toBe(5);
    expect(
      first.__props['graphData'].nodes.includes(nodes[0]),
    ).toBe(false);
  });

  it('should fall back to 2D when 3D cannot be loaded', async () => {
    failMode = '3d';
    vi.spyOn(console, 'error').mockImplementation(() => {});
    component.mode.set('3d');
    await settle();
    await settle();

    expect(component.mode()).toBe('2d');
    expect(component.error()).toContain('3D view unavailable');
    expect(graphs[graphs.length - 1].mode).toBe('2d');
  });

  it('should zoom in 2D', () => {
    lastGraph().zoom(2);
    component.zoomBy(1.5);
    expect(lastGraph().__props['zoom']).toBe(3);
  });

  it('should release pinned nodes on relayout', () => {
    const node = pushedData().nodes[0];
    node.fx = 10;
    node.fy = 20;
    component.relayout();
    expect(node.fx).toBeUndefined();
    expect(node.fy).toBeUndefined();
    expect(
      lastGraph().__calls.some((c: any) => c.name === 'd3ReheatSimulation'),
    ).toBe(true);
  });

  it('should build an SVG of the current layout', () => {
    const svg = component.buildSvg()!;
    expect(svg).toContain('<svg');
    expect(svg).toContain('>Person</text>');
    expect(svg).toContain('>metadata</text>');
    expect(svg).toContain('>bio</text>');
  });

  it('should omit role labels from the SVG when disabled', () => {
    component.viewOptions.update((o) => ({ ...o, roleLabels: false }));
    const svg = component.buildSvg()!;
    expect(svg).not.toContain('>bio</text>');
  });

  it('should use type IDs as part labels when requested', () => {
    component.viewOptions.update((o) => ({ ...o, partLabel: 'type' }));
    const svg = component.buildSvg()!;
    expect(svg).toContain('>it.vedph.metadata</text>');
  });

  it('should toggle the panel', async () => {
    expect(component.isPanelVisible()).toBe(true);
    component.togglePanel();
    await fixture.whenStable();
    expect(component.panelOpen()).toBe(false);
    expect(component.isPanelVisible()).toBe(false);
  });

  it('should use the compact panel state in compact layout', () => {
    component.compact.set(true);
    expect(component.isPanelVisible()).toBe(false);
    component.togglePanel();
    expect(component.compactPanelOpen()).toBe(true);
    expect(component.panelOpen()).toBe(true);
  });

  it('should dispose the graph on destroy', () => {
    const graph = lastGraph();
    fixture.destroy();
    expect(graph.__calls.some((c: any) => c.name === '_destructor')).toBe(true);
  });
});
