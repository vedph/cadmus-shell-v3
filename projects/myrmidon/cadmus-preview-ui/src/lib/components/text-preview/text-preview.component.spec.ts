import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BehaviorSubject, of, Subject, throwError } from 'rxjs';

import {
  ExportedSegment,
  ItemService,
  PreviewService,
} from '@myrmidon/cadmus-api';
import { AppRepository } from '@myrmidon/cadmus-state';

import { TextPreviewComponent } from './text-preview.component';

const T = 'it.vedph.token-text-layer';

const info = (id: string, roleId: string, fragmentCount = 1) => ({
  id,
  itemId: 'i',
  typeId: T,
  roleId,
  fragmentCount,
  isAbsent: false,
});
const segment = (text: string, ...ids: string[]): ExportedSegment => ({
  sourceId: 1,
  text,
  payloads: [{ start: 0, end: 0, fragmentIds: ids.map((id) => `${T}:${id}`) }],
});

describe('TextPreviewComponent', () => {
  let component: TextPreviewComponent;
  let fixture: ComponentFixture<TextPreviewComponent>;
  const getItem = vi.fn();
  const getItemLayerInfo = vi.fn();
  const getTextSegments = vi.fn();
  const renderFragment = vi.fn();
  let facets$: BehaviorSubject<any[]>;

  const el = () => fixture.nativeElement as HTMLElement;
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const setSource = async (partId = 'p', layerId?: string) => {
    fixture.componentRef.setInput('source', { itemId: 'i', partId, layerId });
    await settle();
  };
  const pick = async (index: number) => {
    el().querySelector<HTMLElement>(`[data-span="${index}"]`)!.click();
    await settle();
  };
  const cards = () =>
    [...el().querySelectorAll('section')].map((s) =>
      [...s.children].map((c) => c.textContent?.trim()).join(' '),
    );

  beforeEach(() => {
    getItem
      .mockReset()
      .mockReturnValue(of({ id: 'i', title: 'Title', facetId: 'f2' }));
    getItemLayerInfo
      .mockReset()
      .mockReturnValue(
        of([
          info('la', 'fr.a', 2),
          info('lb', 'fr.b'),
          { ...info('', 'fr.c', 0), isAbsent: true },
        ]),
      );
    getTextSegments
      .mockReset()
      .mockReturnValue(
        of([
          segment('one', 'fr.a@0'),
          segment('two', 'fr.a@0', 'fr.b@0'),
          segment('three', 'fr.a@1'),
        ]),
      );
    renderFragment
      .mockReset()
      .mockImplementation((_i: string, l: string, n: number) =>
        of({ result: `<i>${l}-${n}</i>` }),
      );
    facets$ = new BehaviorSubject<any[]>([]);
    TestBed.configureTestingModule({
      imports: [TextPreviewComponent],
      providers: [
        { provide: ItemService, useValue: { getItem, getItemLayerInfo } },
        {
          provide: PreviewService,
          useValue: { getTextSegments, renderFragment },
        },
        { provide: AppRepository, useValue: { facets$ } },
      ],
    });
    fixture = TestBed.createComponent(TextPreviewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should load nothing without a source', () => {
    expect(getItemLayerInfo).not.toHaveBeenCalled();
    expect(el().textContent?.trim()).toBe('');
  });

  it('should load the text with all its existing layers', async () => {
    await setSource();
    expect(getTextSegments).toHaveBeenCalledWith('p', ['la', 'lb']);
    expect(el().querySelector('.line')?.textContent).toBe('onetwothree');
    expect(component.layers().map((l) => l.id)).toEqual(['la', 'lb']);
    expect(component.visibleIds().size).toBe(2);
  });

  it('should get names and colors also when received later', async () => {
    await setSource();
    expect(component.layers()[0].name).toBe('fr.a');
    const def = (colorKey: string) => ({
      partDefinitions: [{ typeId: T, roleId: 'fr.a', colorKey }],
    });
    facets$.next([
      { id: 'f1', ...def('111111') },
      { id: 'f2', ...def('222222') },
    ]);
    fixture.componentRef.setInput('typeEntries', [
      { id: 'fr.a', value: 'zeta' },
    ]);
    await settle();
    const layer = component.layers().find((l) => l.id === 'la');
    expect(layer?.name).toBe('zeta');
    expect(layer?.color).toBe('#222222');
  });

  it('should not use an invalid color', async () => {
    facets$.next([
      {
        id: 'f2',
        partDefinitions: [
          { typeId: T, roleId: 'fr.a', colorKey: 'red) url(x' },
        ],
      },
    ]);
    await setSource();
    expect(component.layers()[0].color).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('should show only the requested layer', async () => {
    await setSource('p', 'fr.b');
    expect([...component.visibleIds()]).toEqual(['lb']);
    expect(component.annotatedSpans().map((s) => s.text)).toEqual(['two']);
  });

  it('should show all the layers when the requested one is missing', async () => {
    await setSource('p', 'fr.x');
    expect(component.visibleIds().size).toBe(2);
  });

  it('should filter layers without the server', async () => {
    await setSource();
    component.setLayerVisible('la', false);
    await settle();
    expect(component.annotatedSpans().map((s) => s.text)).toEqual(['two']);
    component.setAllVisible(false);
    expect(component.annotatedSpans()).toEqual([]);
    component.setAllVisible(true);
    expect(component.annotatedSpans().length).toBe(3);
    expect(getTextSegments).toHaveBeenCalledTimes(1);
  });

  it('should toggle a layer from its chip', async () => {
    await setSource();
    el()
      .querySelector<HTMLElement>('mat-chip-option button')!
      .click();
    await settle();
    expect([...component.visibleIds()]).toEqual(['lb']);
  });

  it('should show the fragments of the picked text, once loaded', async () => {
    await setSource();
    await pick(1);
    expect(cards()).toEqual(['fr.a la-0', 'fr.b lb-0']);
    await pick(0);
    expect(cards()).toEqual(['fr.a la-0']);
    // cached
    expect(renderFragment).toHaveBeenCalledTimes(2);
  });

  it('should hide the fragments of hidden layers', async () => {
    await setSource();
    await pick(1);
    component.setLayerVisible('la', false);
    await settle();
    expect(cards()).toEqual(['fr.b lb-0']);
  });

  it('should show the other fragments when one fails, and retry', async () => {
    renderFragment.mockImplementation((_i: string, l: string) =>
      l === 'la'
        ? throwError(() => new Error('down'))
        : of({ result: 'B' }),
    );
    await setSource();
    await pick(1);
    expect(cards()[0]).toContain('could not be loaded');
    expect(cards()[1]).toBe('fr.b B');

    renderFragment.mockReturnValue(of({ result: 'A' }));
    component.retryFragments();
    await settle();
    expect(cards()).toEqual(['fr.a A', 'fr.b B']);
  });

  it('should show only the last picked text', async () => {
    const first = new Subject<{ result: string }>();
    renderFragment.mockReturnValueOnce(first);
    await setSource();
    el().querySelector<HTMLElement>('[data-span="0"]')!.click();
    fixture.detectChanges();
    await pick(2);
    expect(first.observed).toBe(false);
    expect(cards()).toEqual(['fr.a la-1']);
  });

  it('should move among annotations', async () => {
    await setSource();
    expect(component.position()).toBe(-1);
    component.move(1);
    await settle();
    component.move(1);
    await settle();
    expect(component.position()).toBe(1);
    expect(cards().length).toBe(2);
    component.clearSelection();
    await settle();
    expect(cards()).toEqual([]);
  });

  it('should reload, keeping the visible layers', async () => {
    await setSource();
    component.setLayerVisible('la', false);
    await settle();
    await pick(1);
    getItemLayerInfo.mockReturnValue(
      of([info('la', 'fr.a', 2), info('lb', 'fr.b'), info('ld', 'fr.d', 0)]),
    );
    renderFragment.mockReturnValue(of({ result: 'new' }));
    component.refresh();
    await settle();
    await settle();
    expect([...component.visibleIds()]).toEqual(['lb', 'ld']);
    expect(cards()).toEqual(['fr.b new']);
  });

  it('should reset the choices for another text', async () => {
    await setSource();
    component.setLayerVisible('la', false);
    await settle();
    await pick(1);
    getItem.mockReturnValue(of({ id: 'j', title: 'J', facetId: '' }));
    fixture.componentRef.setInput('source', { itemId: 'j', partId: 'q' });
    await settle();
    expect(component.visibleIds().size).toBe(2);
    expect(component.selectedIds()).toEqual([]);
  });

  it('should show an error and allow to retry', async () => {
    getTextSegments.mockReturnValue(throwError(() => new Error('down')));
    await setSource();
    expect(el().querySelector('.error')).toBeTruthy();
    getTextSegments.mockReturnValue(of([segment('x')]));
    el().querySelector<HTMLButtonElement>('.error button')!.click();
    await settle();
    expect(el().querySelector('.line')?.textContent).toBe('x');
  });

  it('should tell when there is no text', async () => {
    getTextSegments.mockReturnValue(of([]));
    getItemLayerInfo.mockReturnValue(of([]));
    await setSource();
    expect(el().textContent).toContain('There is no text to preview');
  });

  it('should show the annotations not linked to the text', async () => {
    getTextSegments.mockReturnValue(of([segment('one', 'fr.a@0')]));
    await setSource();
    expect(component.lostFragments().length).toBe(2);
    el().querySelector<HTMLButtonElement>('.lost')!.click();
    await settle();
    expect(cards()).toEqual(['fr.a la-1', 'fr.b lb-0']);
  });
});
