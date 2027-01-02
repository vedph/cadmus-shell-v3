import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';

import { PreviewSpan } from '../../utils/text-preview';

/**
 * The maximum count of layer marks displayed below a span.
 */
const MAX_MARKS = 5;

interface DecoratedSpan extends PreviewSpan {
  /** The CSS background with a mark for each layer, and a light tint. */
  background: string;
  label: string;
}

/**
 * A text with its annotations. The text is displayed as normal text, so it
 * can be selected, copied, or searched with the browser. The spans having
 * any annotations have a colored line for each of their layers, and can be
 * picked with the mouse or the keyboard (arrows, Home, End, and Enter).
 *
 * - ▶️ input:
 *   - `lines`: the lines of spans to display: see `buildPreviewLines`.
 *   - `selectedIds`: the IDs of the fragments to highlight.
 * - 🔥 output:
 *   - `spanPick`: emitted when a span with annotations is picked.
 */
@Component({
  selector: 'cadmus-text-segments-view',
  templateUrl: './text-segments-view.component.html',
  styleUrl: './text-segments-view.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TextSegmentsViewComponent {
  private readonly _host: ElementRef<HTMLElement> = inject(ElementRef);

  /**
   * The lines of spans to display.
   */
  public readonly lines = input<PreviewSpan[][]>([]);

  /**
   * The IDs of the fragments to highlight.
   */
  public readonly selectedIds = input<readonly string[]>([]);

  /**
   * Emitted when a span with annotations is picked.
   */
  public readonly spanPick = output<PreviewSpan>();

  public readonly decoratedLines = computed<DecoratedSpan[][]>(() =>
    this.lines().map((line) =>
      line.map((span) => ({
        ...span,
        background: this.getBackground(span),
        label: span.layers.map((l) => l.name).join(', '),
      })),
    ),
  );

  /**
   * The space required by the marks below the text.
   */
  public readonly markHeight = computed(
    () =>
      4 *
      Math.min(
        MAX_MARKS,
        Math.max(0, ...this.lines().flatMap((l) => l.map((s) => s.layers.length))),
      ),
  );

  public readonly selectedSet = computed(() => new Set(this.selectedIds()));

  private readonly _annotated = computed(() =>
    this.lines().flatMap((l) => l.filter((s) => s.fragments.length)),
  );

  // the index of the last focused span
  private readonly _focusedIndex = signal<number>(-1);

  /**
   * The index of the only span reachable with TAB.
   */
  public readonly tabIndex = computed(() => {
    const spans = this._annotated();
    const focused = this._focusedIndex();
    return spans.some((s) => s.index === focused)
      ? focused
      : (spans[0]?.index ?? -1);
  });

  private getBackground(span: PreviewSpan): string {
    if (!span.layers.length) {
      return '';
    }
    const layers = span.layers.slice(0, MAX_MARKS);
    return [
      ...layers.map(
        (l, i) =>
          `linear-gradient(${l.color}, ${l.color}) 0 calc(100% - ${i * 4}px) / 100% 3px no-repeat`,
      ),
      `color-mix(in srgb, ${layers[0].color} 14%, transparent)`,
    ].join(', ');
  }

  public isSelected(span: PreviewSpan): boolean {
    const set = this.selectedSet();
    return set.size > 0 && span.fragments.some((f) => set.has(f.id));
  }

  public onSpanClick(span: PreviewSpan): void {
    // ignore the click ending a selection of text
    if (window.getSelection()?.toString()) {
      return;
    }
    this.pick(span);
  }

  private pick(span: PreviewSpan): void {
    this._focusedIndex.set(span.index);
    this.spanPick.emit(span);
  }

  /**
   * Pick the annotated span before or after the specified one.
   *
   * @param delta -1 or 1.
   * @param index The index of the current span, or undefined to start from
   * the first or last one.
   */
  public move(delta: -1 | 1, index?: number): void {
    const spans = this._annotated();
    const i = spans.findIndex((s) => s.index === index);
    const target =
      i === -1 ? spans.at(delta === 1 ? 0 : -1) : spans[i + delta];
    if (target) {
      this.focusSpan(target);
      this.pick(target);
    }
  }

  private focusSpan(span?: PreviewSpan): void {
    if (!span) {
      return;
    }
    this._focusedIndex.set(span.index);
    const element = this._host.nativeElement.querySelector<HTMLElement>(
      `[data-span="${span.index}"]`,
    );
    element?.focus({ preventScroll: true });
    element?.scrollIntoView?.({ block: 'nearest' });
  }

  public onKeydown(event: KeyboardEvent, span: PreviewSpan): void {
    // leave shortcuts to the browser
    if (event.ctrlKey || event.altKey || event.metaKey) {
      return;
    }
    const spans = this._annotated();
    const i = spans.findIndex((s) => s.index === span.index);
    switch (event.key) {
      case 'Enter':
      case ' ':
        this.pick(span);
        break;
      case 'ArrowRight':
      case 'ArrowDown':
        this.focusSpan(spans[i + 1]);
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        this.focusSpan(spans[i - 1]);
        break;
      case 'Home':
        this.focusSpan(spans[0]);
        break;
      case 'End':
        this.focusSpan(spans.at(-1));
        break;
      default:
        return;
    }
    event.preventDefault();
  }
}
