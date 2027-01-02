import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { MatIconButton } from '@angular/material/button';
import { MatCard, MatCardContent, MatCardHeader } from '@angular/material/card';
import { MatIcon } from '@angular/material/icon';
import { MatTooltip } from '@angular/material/tooltip';

import {
  PartPreviewSource,
  TextPreviewComponent,
} from '@myrmidon/cadmus-preview-ui';
import { AppRepository } from '@myrmidon/cadmus-state';

/**
 * Layered text preview page. The `lid` query parameter is the role ID of the
 * layer to show; when missing, all the layers are visible.
 */
@Component({
  selector: 'cadmus-text-preview-feature',
  templateUrl: './text-preview-feature.component.html',
  styleUrls: ['./text-preview-feature.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatCard,
    MatCardContent,
    MatCardHeader,
    MatIcon,
    MatIconButton,
    MatTooltip,
    RouterLink,
    TextPreviewComponent,
  ],
})
export class TextPreviewFeatureComponent {
  private readonly _appRepository = inject(AppRepository);
  private readonly _route = inject(ActivatedRoute);
  // the router reuses this component when only its parameters change
  private readonly _params = toSignal(this._route.paramMap);
  private readonly _query = toSignal(this._route.queryParamMap);
  private readonly _typeThesaurus = toSignal(
    this._appRepository.typeThesaurus$,
  );

  public readonly source = computed<PartPreviewSource>(() => ({
    itemId: this._params()?.get('iid') || '',
    partId: this._params()?.get('pid') || '',
    layerId: this._query()?.get('lid') || undefined,
  }));

  public readonly typeEntries = computed(() => this._typeThesaurus()?.entries);

  constructor() {
    // ensure app data is loaded: without it, only type names and colors
    // are missing
    this._appRepository.load().catch((error) => console.error(error));
  }
}
