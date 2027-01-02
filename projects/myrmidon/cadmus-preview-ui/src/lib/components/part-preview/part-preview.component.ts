import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { MatButton, MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatProgressBar } from '@angular/material/progress-bar';
import { MatTooltip } from '@angular/material/tooltip';

import { ItemService, PreviewService } from '@myrmidon/cadmus-api';
import { ThesaurusEntry } from '@myrmidon/cadmus-core';

import { getTypeName } from '../../utils/text-preview';

/**
 * Source IDs for a part preview.
 */
export interface PartPreviewSource {
  itemId: string;
  partId: string;
  // layer type i.e. layer part's role ID
  layerId?: string;
}

/**
 * Generic part preview. This displays the HTML code got from the server for
 * a part. HTML is sanitized by Angular, because it includes data entered by
 * users: so scripts, event handlers, and `style` and `id` attributes are
 * removed. Previews must use CSS classes for their styles.
 *
 * - ▶️ input:
 *   - `source`: the IDs of the part to preview.
 *   - `typeEntries`: the entries of the model types thesaurus, used to
 *   display the name of the part's type.
 */
@Component({
  selector: 'cadmus-part-preview',
  templateUrl: './part-preview.component.html',
  styleUrls: ['./part-preview.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButton, MatIcon, MatIconButton, MatProgressBar, MatTooltip],
})
export class PartPreviewComponent {
  private readonly _previewService = inject(PreviewService);
  private readonly _itemService = inject(ItemService);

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
        // the item and part are used only for the heading
        item: this._itemService
          .getItem(params.itemId, false)
          .pipe(catchError(() => of(null))),
        part: this._itemService
          .getPart(params.partId)
          .pipe(catchError(() => of(null))),
        preview: this._previewService.renderPart(params.itemId, params.partId),
      }),
  });

  private readonly _value = computed(() =>
    this._data.hasValue() ? this._data.value() : undefined,
  );

  public readonly busy = this._data.isLoading;
  public readonly failed = computed(() => !!this._data.error());
  public readonly item = computed(() => this._value()?.item || undefined);

  /**
   * The HTML code of the preview; undefined when not loaded, empty when there
   * is nothing to preview.
   */
  public readonly html = computed(() => {
    const value = this._value();
    return value ? value.preview?.result?.trim() || '' : undefined;
  });

  /**
   * The name of the part's type.
   */
  public readonly typeName = computed(() => {
    const part = this._value()?.part;
    return part ? getTypeName(part.typeId, this.typeEntries()) : '';
  });

  /**
   * The role of the part, if any.
   */
  public readonly role = computed(() => this._value()?.part?.roleId || '');

  /**
   * Reload the preview.
   */
  public refresh(): void {
    this._data.reload();
  }
}
