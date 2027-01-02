import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { forkJoin, Observable, of } from 'rxjs';
import { catchError, map, switchMap, tap } from 'rxjs/operators';

import { MatButton, MatIconButton } from '@angular/material/button';
import { MatChipListbox, MatChipOption } from '@angular/material/chips';
import { MatIcon } from '@angular/material/icon';
import { MatProgressBar } from '@angular/material/progress-bar';
import { MatTooltip } from '@angular/material/tooltip';

import { ItemService, PreviewService } from '@myrmidon/cadmus-api';
import { ThesaurusEntry } from '@myrmidon/cadmus-core';
import { AppRepository } from '@myrmidon/cadmus-state';

import {
  buildPreviewLines,
  FragmentRef,
  getDefaultLayerColor,
  getLayerKey,
  getLostFragments,
  getTypeName,
  parseFragmentId,
  PreviewLayer,
  PreviewSpan,
} from '../../utils/text-preview';
import { PartPreviewSource } from '../part-preview/part-preview.component';
import { TextSegmentsViewComponent } from '../text-segments-view/text-segments-view.component';

/**
 * The preview of a fragment.
 */
export interface FragmentPreview {
  fragment: FragmentRef;
  layer: PreviewLayer;
  html?: string;
  failed?: boolean;
}

/**
 * Layered text preview. This displays a base text with the annotations from
 * any of its layers. Picking an annotated portion of the text displays the
 * previews of all its fragments.
 *
 * All the layers are loaded at once, so that showing or hiding them does not
 * require the server; the previews of fragments are loaded when required, and
 * cached until the text is reloaded.
 *
 * - ▶️ input:
 *   - `source`: the IDs of the base text part. If it has a `layerId` (the role
 *   ID of a layer part), only that layer is initially visible.
 *   - `typeEntries`: the entries of the model types thesaurus, used to
 *   display the names of layers.
 */
@Component({
  selector: 'cadmus-text-preview',
  templateUrl: './text-preview.component.html',
  styleUrls: ['./text-preview.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatButton,
    MatChipListbox,
    MatChipOption,
    MatIcon,
    MatIconButton,
    MatProgressBar,
    MatTooltip,
    TextSegmentsViewComponent,
  ],
})
export class TextPreviewComponent {
  private readonly _previewService = inject(PreviewService);
  private readonly _itemService = inject(ItemService);
  private readonly _appRepository = inject(AppRepository);
  private readonly _facets = toSignal(this._appRepository.facets$);
  private readonly _view = viewChild(TextSegmentsViewComponent);

  /**
   * The source of the part to be previewed.
   */
  public readonly source = input<PartPreviewSource>();

  /**
   * The model types thesaurus entries.
   */
  public readonly typeEntries = input<ThesaurusEntry[]>();

  // a request still pending is canceled when the source changes
  private readonly _data = rxResource({
    params: () => {
      const source = this.source();
      return source?.itemId && source.partId ? source : undefined;
    },
    stream: ({ params }) =>
      forkJoin({
        // the item is used only for the heading and the facet
        item: this._itemService
          .getItem(params.itemId, false)
          .pipe(catchError(() => of(null))),
        layers: this._itemService
          .getItemLayerInfo(params.itemId, false)
          .pipe(map((layers) => layers.filter((l) => !l.isAbsent))),
      }).pipe(
        switchMap(({ item, layers }) =>
          this._previewService
            .getTextSegments(
              params.partId,
              layers.map((l) => l.id),
            )
            .pipe(
              map((segments) => ({
                // each loading has its own cache
                cache: new Map<string, string>(),
                itemId: params.itemId,
                layerId: params.layerId,
                item,
                layers,
                segments,
              })),
            ),
        ),
      ),
  });

  private readonly _value = computed(() =>
    this._data.hasValue() ? this._data.value() : undefined,
  );

  public readonly busy = this._data.isLoading;
  public readonly failed = computed(() => !!this._data.error());
  public readonly loaded = computed(() => !!this._value());
  public readonly item = computed(() => this._value()?.item || undefined);

  /**
   * All the layers of the text, sorted by name.
   */
  public readonly layers = computed<PreviewLayer[]>(() => {
    const value = this._value();
    // prefer the color from the facet of the item
    const facets = this._facets() || [];
    const defs = [
      ...facets.filter((f) => f.id === value?.item?.facetId),
      ...facets,
    ].flatMap((f) => f.partDefinitions);

    return (value?.layers || [])
      .map((l, i) => {
        const roleId = l.roleId || '';
        const key = defs.find(
          (d) => d.typeId === l.typeId && d.roleId === roleId && d.colorKey,
        )?.colorKey;
        return {
          id: l.id,
          typeId: l.typeId,
          roleId,
          name: getTypeName(roleId, this.typeEntries()),
          // this gets into CSS code, so it must be a valid color
          color:
            key && /^[0-9a-f]{6}$/i.test(key)
              ? '#' + key
              : getDefaultLayerColor(i),
          fragmentCount: l.fragmentCount,
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  });

  /**
   * The IDs of the visible layers. Reloading the same text keeps them.
   */
  public readonly visibleIds = linkedSignal<
    ReturnType<typeof this._value>,
    ReadonlySet<string>
  >({
    source: this._value,
    computation: (value, previous) => {
      if (!value) {
        return previous?.value || new Set<string>();
      }
      const old = previous?.source;
      if (
        old &&
        old.itemId === value.itemId &&
        old.layerId === value.layerId
      ) {
        // keep the choice made by the user, but show new layers
        const oldIds = new Set(old.layers.map((l) => l.id));
        return new Set(
          value.layers
            .map((l) => l.id)
            .filter((id) => !oldIds.has(id) || previous.value.has(id)),
        );
      }
      const requested = value.layers.filter((l) => l.roleId === value.layerId);
      return new Set(
        (requested.length ? requested : value.layers).map((l) => l.id),
      );
    },
  });

  private readonly _visibleLayers = computed(() =>
    this.layers().filter((l) => this.visibleIds().has(l.id)),
  );

  public readonly lines = computed(() =>
    buildPreviewLines(this._value()?.segments || [], this._visibleLayers()),
  );

  /**
   * The fragments of the visible layers which are not linked to the text.
   */
  public readonly lostFragments = computed(() =>
    getLostFragments(this._value()?.segments || [], this._visibleLayers()),
  );

  /**
   * The annotated spans.
   */
  public readonly annotatedSpans = computed(() =>
    this.lines().flatMap((l) => l.filter((s) => s.fragments.length)),
  );

  // the IDs of the picked fragments: reset when loading another text
  private readonly _pickedIds = linkedSignal<string | undefined, string[]>({
    source: () => this.source()?.partId,
    computation: () => [],
  });

  /**
   * The IDs of the picked fragments belonging to visible layers.
   */
  public readonly selectedIds = computed(() => {
    const keys = new Set(this._visibleLayers().map((l) => getLayerKey(l)));
    return this._pickedIds().filter((id) => {
      const f = parseFragmentId(id);
      return !!f && keys.has(getLayerKey(f));
    });
  });

  /**
   * The ID of the fragment pointed by the user among the selected ones.
   */
  public readonly pointedId = signal<string | undefined>(undefined);

  /**
   * The IDs of the fragments highlighted in the text.
   */
  public readonly highlightedIds = computed(() => {
    const ids = this.selectedIds();
    const pointed = this.pointedId();
    return pointed && ids.includes(pointed) ? [pointed] : ids;
  });

  /**
   * The position of the selected span among the annotated ones; -1 if none.
   */
  public readonly position = computed(() => {
    const key = this.selectedIds().join();
    return key
      ? this.annotatedSpans().findIndex(
          (s) => s.fragments.map((f) => f.id).join() === key,
        )
      : -1;
  });

  private readonly _previews = rxResource({
    params: () => {
      const value = this._value();
      const ids = this.selectedIds();
      return value && ids.length ? { value, ids } : undefined;
    },
    stream: ({ params }) =>
      forkJoin(
        params.ids.map((id) =>
          this.loadFragment(
            id,
            params.value.itemId,
            params.value.layers,
            params.value.cache,
          ),
        ),
      ),
  });

  public readonly fragmentsBusy = this._previews.isLoading;

  /**
   * The previews of the selected fragments.
   */
  public readonly fragments = computed<FragmentPreview[]>(() => {
    const previews = this._previews.hasValue() ? this._previews.value() : [];
    const layers = new Map(this.layers().map((l) => [getLayerKey(l), l]));
    return previews
      .map((p) => {
        const fragment = parseFragmentId(p.id)!;
        return {
          ...p,
          fragment,
          layer: layers.get(getLayerKey(fragment))!,
        };
      })
      .filter((p) => !!p.layer);
  });

  private loadFragment(
    id: string,
    itemId: string,
    layers: { id: string; typeId: string; roleId?: string }[],
    cache: Map<string, string>,
  ): Observable<{ id: string; html?: string; failed?: boolean }> {
    const html = cache.get(id);
    if (html !== undefined) {
      return of({ id, html });
    }
    const fragment = parseFragmentId(id)!;
    const layer = layers.find((l) => getLayerKey(l) === getLayerKey(fragment));
    if (!layer) {
      return of({ id, failed: true });
    }
    return this._previewService
      .renderFragment(itemId, layer.id, fragment.index)
      .pipe(
        map((r) => ({ id, html: r.result?.trim() || '' })),
        tap((r) => cache.set(id, r.html)),
        // an error in a fragment must not prevent from seeing the others
        catchError(() => of({ id, failed: true })),
      );
  }

  /**
   * Reload the text and its layers.
   */
  public refresh(): void {
    this._data.reload();
  }

  /**
   * Retry loading the previews of the selected fragments.
   */
  public retryFragments(): void {
    this._previews.reload();
  }

  public setLayerVisible(id: string, visible: boolean): void {
    this.visibleIds.update((ids) => {
      const set = new Set(ids);
      if (visible) {
        set.add(id);
      } else {
        set.delete(id);
      }
      return set;
    });
  }

  public setAllVisible(visible: boolean): void {
    this.visibleIds.set(
      new Set(visible ? this.layers().map((l) => l.id) : []),
    );
  }

  public onSpanPick(span: PreviewSpan): void {
    this.pickFragments(span.fragments);
  }

  public pickFragments(fragments: readonly FragmentRef[]): void {
    this.pointedId.set(undefined);
    this._pickedIds.set(fragments.map((f) => f.id));
  }

  public clearSelection(): void {
    this.pickFragments([]);
  }

  /**
   * Go to the previous or next annotated span.
   */
  public move(delta: -1 | 1): void {
    this._view()?.move(delta, this.annotatedSpans()[this.position()]?.index);
  }
}
