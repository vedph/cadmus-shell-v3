import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { MatIconButton } from '@angular/material/button';
import { MatCard, MatCardContent, MatCardHeader } from '@angular/material/card';
import { MatIcon } from '@angular/material/icon';
import { MatTooltip } from '@angular/material/tooltip';

import {
  PartPreviewComponent,
  PartPreviewSource,
} from '@myrmidon/cadmus-preview-ui';
import { AppRepository } from '@myrmidon/cadmus-state';

/**
 * Part preview page.
 */
@Component({
  selector: 'cadmus-part-preview-feature',
  templateUrl: './part-preview-feature.component.html',
  styleUrls: ['./part-preview-feature.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatCard,
    MatCardContent,
    MatCardHeader,
    MatIcon,
    MatIconButton,
    MatTooltip,
    PartPreviewComponent,
    RouterLink,
  ],
})
export class PartPreviewFeatureComponent {
  private readonly _appRepository = inject(AppRepository);
  // the router reuses this component when only its parameters change
  private readonly _params = toSignal(inject(ActivatedRoute).paramMap);
  private readonly _typeThesaurus = toSignal(
    this._appRepository.typeThesaurus$,
  );

  public readonly source = computed<PartPreviewSource>(() => ({
    itemId: this._params()?.get('iid') || '',
    partId: this._params()?.get('pid') || '',
  }));

  public readonly typeEntries = computed(() => this._typeThesaurus()?.entries);

  constructor() {
    // ensure app data is loaded: without it, only type names are missing
    this._appRepository.load().catch((error) => console.error(error));
  }
}
