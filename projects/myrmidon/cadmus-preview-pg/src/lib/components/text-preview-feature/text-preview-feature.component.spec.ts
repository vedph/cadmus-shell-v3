import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  ActivatedRoute,
  convertToParamMap,
  provideRouter,
} from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';

import { ItemService, PreviewService } from '@myrmidon/cadmus-api';
import { ThesaurusEntry } from '@myrmidon/cadmus-core';
import { AppRepository } from '@myrmidon/cadmus-state';

import { TextPreviewFeatureComponent } from './text-preview-feature.component';

describe('TextPreviewFeatureComponent', () => {
  let fixture: ComponentFixture<TextPreviewFeatureComponent>;
  let component: TextPreviewFeatureComponent;
  const params$ = new BehaviorSubject(convertToParamMap({}));
  const query$ = new BehaviorSubject(convertToParamMap({}));
  const types$ = new BehaviorSubject<
    { entries: ThesaurusEntry[] } | undefined
  >(undefined);
  const load = vi.fn();

  function create() {
    fixture = TestBed.createComponent(TextPreviewFeatureComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  beforeEach(() => {
    params$.next(convertToParamMap({ iid: 'item1', pid: 'part1' }));
    query$.next(convertToParamMap({}));
    types$.next(undefined);
    load.mockReset().mockResolvedValue(undefined);

    TestBed.configureTestingModule({
      imports: [TextPreviewFeatureComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: params$, queryParamMap: query$ },
        },
        {
          provide: ItemService,
          useValue: {
            getItem: () => of(null),
            getPart: () => of(null),
            getItemLayerInfo: () => of([]),
          },
        },
        {
          provide: PreviewService,
          useValue: {
            renderPart: () => of({ result: '' }),
            getTextSegments: () => of([]),
          },
        },
        {
          provide: AppRepository,
          useValue: { typeThesaurus$: types$, facets$: of([]), load },
        },
      ],
    });
  });

  it('should get the source from the route', () => {
    create();
    expect(component.source()).toEqual({ itemId: 'item1', partId: 'part1', layerId: undefined });
    expect(load).toHaveBeenCalled();
  });

  it('should follow changes in the route parameters', () => {
    create();
    params$.next(convertToParamMap({ iid: 'item2', pid: 'part2' }));
    expect(component.source().itemId).toBe('item2');
    expect(component.source().partId).toBe('part2');
  });

  it('should get the layer from the query', () => {
    create();
    query$.next(convertToParamMap({ lid: 'fr.it.vedph.comment' }));
    expect(component.source().layerId).toBe('fr.it.vedph.comment');
  });

  it('should get type entries when available', () => {
    create();
    expect(component.typeEntries()).toBeUndefined();
    const entries = [{ id: 'note', value: 'Note' }];
    types$.next({ entries });
    expect(component.typeEntries()).toEqual(entries);
  });

  it('should survive an error in loading app data', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    load.mockRejectedValue(new Error('down'));
    create();
    await fixture.whenStable();
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });

  it('should link back to the item', () => {
    create();
    const a = (fixture.nativeElement as HTMLElement).querySelector('a');
    expect(a?.getAttribute('href')).toBe('/items/item1');
  });
});
