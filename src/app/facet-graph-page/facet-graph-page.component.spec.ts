import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';

import { FacetDefinition } from '@myrmidon/cadmus-core';
import { AppRepository } from '@myrmidon/cadmus-state';
import { FACET_GRAPH_ENGINE_LOADER } from '@myrmidon/cadmus-profile-view';

import { FacetGraphPageComponent } from './facet-graph-page.component';

describe('FacetGraphPageComponent', () => {
  let fixture: ComponentFixture<FacetGraphPageComponent>;
  let facets$: BehaviorSubject<FacetDefinition[]>;
  let repository: {
    facets$: BehaviorSubject<FacetDefinition[]>;
    getFacets: () => FacetDefinition[];
    load: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    facets$ = new BehaviorSubject<FacetDefinition[]>([]);
    repository = {
      facets$,
      getFacets: () => facets$.value,
      load: vi.fn(async () => {
        facets$.next([
          {
            id: 'person',
            label: 'Person',
            colorKey: 'ff0000',
            description: '',
            partDefinitions: [],
          },
        ]);
      }),
    };

    await TestBed.configureTestingModule({
      imports: [FacetGraphPageComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: AppRepository, useValue: repository },
        // never load the real rendering libraries in tests
        {
          provide: FACET_GRAPH_ENGINE_LOADER,
          useValue: () => new Promise(() => {}),
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(FacetGraphPageComponent);
    await fixture.whenStable();
  });

  it('should load the facets when not loaded', () => {
    expect(repository.load).toHaveBeenCalledWith(false);
    expect(fixture.componentInstance.facets().length).toBe(1);
  });

  it('should reload the facets on demand', async () => {
    await fixture.componentInstance.reload();
    expect(repository.load).toHaveBeenLastCalledWith(true);
  });

  it('should show an error when loading fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    repository.load.mockRejectedValueOnce(new Error('boom'));
    await fixture.componentInstance.reload();
    await fixture.whenStable();
    expect(fixture.componentInstance.error()).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.error')).toBeTruthy();
  });
});
