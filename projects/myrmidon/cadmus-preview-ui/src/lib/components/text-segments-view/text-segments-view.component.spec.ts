import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PreviewSpan } from '../../utils/text-preview';
import { TextSegmentsViewComponent } from './text-segments-view.component';

const layer = (id: string, color: string) => ({
  id,
  typeId: 't',
  roleId: id,
  name: id,
  color,
  fragmentCount: 1,
});
const A = layer('fr.a', '#ff0000');
const B = layer('fr.b', '#00ff00');

function span(index: number, text: string, layers = [A]): PreviewSpan {
  return {
    index,
    text,
    layers,
    fragments: layers.map((l) => ({
      id: `t:${l.id}@${index}`,
      typeId: 't',
      roleId: l.id,
      index,
    })),
  };
}

describe('TextSegmentsViewComponent', () => {
  let component: TextSegmentsViewComponent;
  let fixture: ComponentFixture<TextSegmentsViewComponent>;
  let picked: number[];

  const el = () => fixture.nativeElement as HTMLElement;
  const at = (i: number) =>
    el().querySelector<HTMLElement>(`[data-span="${i}"]`)!;
  const key = (i: number, k: string, init?: KeyboardEventInit) => {
    const e = new KeyboardEvent('keydown', {
      key: k,
      cancelable: true,
      ...init,
    });
    at(i).dispatchEvent(e);
    fixture.detectChanges();
    return e;
  };

  beforeEach(() => {
    fixture = TestBed.createComponent(TextSegmentsViewComponent);
    component = fixture.componentInstance;
    document.body.appendChild(fixture.nativeElement);
    picked = [];
    component.spanPick.subscribe((s) => picked.push(s.index));
    fixture.componentRef.setInput('lines', [
      [span(0, 'one  ', []), span(1, 'two')],
      [],
      [span(2, 'three', [A, B]), span(3, 'four')],
    ]);
    fixture.detectChanges();
  });
  afterEach(() => vi.restoreAllMocks());

  it('should keep the text as it is', () => {
    const lines = [...el().querySelectorAll('.line')];
    expect(lines.map((l) => l.textContent)).toEqual([
      'one  two',
      '',
      'threefour',
    ]);
  });

  it('should have a mark for each layer', () => {
    expect(at(0)).toBeNull();
    expect(component.decoratedLines()[2][0].background).toContain('#ff0000');
    expect(component.decoratedLines()[2][0].background).toContain('#00ff00');
    expect(component.markHeight()).toBe(8);
    expect(at(2).title).toBe('fr.a, fr.b');
  });

  it('should emit the clicked span', () => {
    at(2).click();
    expect(picked).toEqual([2]);
  });

  it('should ignore clicks while selecting text', () => {
    vi.spyOn(window, 'getSelection').mockReturnValue({
      toString: () => 'tw',
    } as Selection);
    at(1).click();
    expect(picked).toEqual([]);
  });

  it('should highlight the selected fragments', () => {
    fixture.componentRef.setInput('selectedIds', ['t:fr.b@2']);
    fixture.detectChanges();
    expect(at(2).classList).toContain('selected');
    expect(at(1).classList).not.toContain('selected');
  });

  it('should be used with the keyboard', () => {
    const tabs = () =>
      [1, 2, 3].filter((i) => at(i).getAttribute('tabindex') === '0');
    expect(tabs()).toEqual([1]);
    key(1, 'ArrowRight');
    expect(document.activeElement).toBe(at(2));
    expect(tabs()).toEqual([2]);
    key(2, 'End');
    expect(document.activeElement).toBe(at(3));
    key(3, 'ArrowRight');
    expect(document.activeElement).toBe(at(3));
    key(3, 'Home');
    expect(document.activeElement).toBe(at(1));
    expect(picked).toEqual([]);
    expect(key(1, 'Enter').defaultPrevented).toBe(true);
    expect(picked).toEqual([1]);
  });

  it('should leave other keys to the browser', () => {
    expect(key(1, 'a').defaultPrevented).toBe(false);
    expect(key(1, 'End', { ctrlKey: true }).defaultPrevented).toBe(false);
  });

  it('should move among annotated spans', () => {
    component.move(1);
    component.move(1, 1);
    component.move(1, 3);
    component.move(-1, 3);
    component.move(-1);
    expect(picked).toEqual([1, 2, 2, 3]);
  });
});
