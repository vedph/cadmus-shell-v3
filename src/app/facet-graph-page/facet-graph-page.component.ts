import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';

import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';

import { AppRepository } from '@myrmidon/cadmus-state';
import { FacetGraphComponent } from '@myrmidon/cadmus-profile-view';

/**
 * Page showing an interactive graph of the facets defined in the current
 * Cadmus profile, with their parts.
 */
@Component({
  selector: 'app-facet-graph-page',
  imports: [
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatTooltipModule,
    FacetGraphComponent,
  ],
  templateUrl: './facet-graph-page.component.html',
  styleUrl: './facet-graph-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FacetGraphPageComponent {
  private readonly _repository = inject(AppRepository);

  /** The facets defined in the profile. */
  public readonly facets = toSignal(this._repository.facets$, {
    initialValue: [],
  });
  public readonly loading = signal<boolean>(false);
  public readonly error = signal<string | null>(null);

  constructor() {
    // facets are loaded when the user logs in; load them if not yet there
    if (!this._repository.getFacets().length) {
      this.reload(false);
    }
  }

  /**
   * Reload the facets from the server.
   *
   * @param refresh True to reload even if already loaded.
   */
  public async reload(refresh = true): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      await this._repository.load(refresh);
    } catch (err) {
      console.error('Error loading facets', err);
      this.error.set('Unable to load the facets.');
    } finally {
      this.loading.set(false);
    }
  }
}
