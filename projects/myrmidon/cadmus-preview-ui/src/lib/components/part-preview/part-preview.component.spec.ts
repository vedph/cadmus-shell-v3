import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';

import {
  ItemService,
  PreviewService,
  RenditionResult,
} from '@myrmidon/cadmus-api';

import { PartPreviewComponent } from './part-preview.component';

describe('PartPreviewComponent', () => {
  let component: PartPreviewComponent;
  let fixture: ComponentFixture<PartPreviewComponent>;
  const getItem = vi.fn();
  const getPart = vi.fn();
  const renderPart = vi.fn();

  const el = () => fixture.nativeElement as HTMLElement;
  const setSource = async (partId: string, stable = true) => {
    fixture.componentRef.setInput('source', { itemId: 'i', partId });
    fixture.detectChanges();
    if (stable) {
      await fixture.whenStable();
      fixture.detectChanges();
    }
  };

  beforeEach(() => {
    getItem.mockReset().mockReturnValue(of({ id: 'i', title: 'Title' }));
    getPart
      .mockReset()
      .mockReturnValue(of({ id: 'p', typeId: 'it.note', roleId: 'private' }));
    renderPart
      .mockReset()
      .mockReturnValue(of({ result: '<p class="pv-x">hello</p>' }));
    TestBed.configureTestingModule({
      imports: [PartPreviewComponent],
      providers: [
        { provide: ItemService, useValue: { getItem, getPart } },
        { provide: PreviewService, useValue: { renderPart } },
      ],
    });
    fixture = TestBed.createComponent(PartPreviewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should load nothing without a source', () => {
    expect(renderPart).not.toHaveBeenCalled();
    expect(el().textContent?.trim()).toBe('');
  });

  it('should show the preview with its heading', async () => {
    fixture.componentRef.setInput('typeEntries', [
      { id: 'it.note', value: 'Note' },
    ]);
    await setSource('p');
    expect(el().querySelector('p.pv-x')?.textContent).toBe('hello');
    expect(el().querySelector('h2')?.textContent).toContain('Note');
    expect(el().querySelector('.role')?.textContent).toBe('private');
    expect(el().querySelector('.item')?.textContent).toBe('Title');
  });

  it('should reload the same part on refresh', async () => {
    await setSource('p');
    renderPart.mockReturnValue(of({ result: '<p>new</p>' }));
    el().querySelector<HTMLButtonElement>('.refresh')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(renderPart).toHaveBeenLastCalledWith('i', 'p');
    expect(renderPart).toHaveBeenCalledTimes(2);
    expect(el().querySelector('.preview')?.textContent).toBe('new');
  });

  it('should show the last source when it changes while loading', async () => {
    const first = new Subject<RenditionResult>();
    renderPart.mockReturnValueOnce(first);
    await setSource('a', false);
    expect(el().querySelector('mat-progress-bar')).toBeTruthy();

    renderPart.mockReturnValue(of({ result: 'B' }));
    await setSource('b');
    expect(first.observed).toBe(false);
    expect(el().querySelector('.preview')?.textContent).toBe('B');
  });

  it('should show an error and allow to retry', async () => {
    renderPart.mockReturnValue(throwError(() => new Error('down')));
    await setSource('p');
    expect(component.failed()).toBe(true);

    renderPart.mockReturnValue(of({ result: 'ok' }));
    el().querySelector<HTMLButtonElement>('.error button')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(component.failed()).toBe(false);
    expect(el().querySelector('.preview')?.textContent).toBe('ok');
  });

  it('should show the preview even without item and part', async () => {
    getItem.mockReturnValue(throwError(() => new Error('down')));
    getPart.mockReturnValue(throwError(() => new Error('down')));
    await setSource('p');
    expect(el().querySelector('.preview')?.textContent).toBe('hello');
  });

  it('should tell when there is nothing to preview', async () => {
    renderPart.mockReturnValue(of({ result: ' ' }));
    await setSource('p');
    expect(el().querySelector('[role=status]')).toBeTruthy();
    expect(el().querySelector('.preview')).toBeNull();
  });

  it('should remove active content from HTML', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    renderPart.mockReturnValue(
      of({
        result:
          '<b class="k">x</b><img src="x" onerror="alert(1)">' +
          '<script>alert(1)</script><a href="javascript:alert(1)">y</a>',
      }),
    );
    await setSource('p');
    const html = el().querySelector('.preview')!.innerHTML;
    expect(html).toContain('class="k"');
    expect(html).not.toContain('onerror');
    expect(html).not.toContain('<script');
    expect(html).not.toContain('href="javascript:');
    warn.mockRestore();
  });
});
