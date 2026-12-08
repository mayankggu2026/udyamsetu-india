import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { printA4HtmlDocument } from '../printablePdf';

describe('PDF download opens a print tab', () => {
  const frames: unknown[] = [];
  let open: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    frames.length = 0;
    open = vi.fn();
    (globalThis as any).window = { open };
    (globalThis as any).document = {
      createElement: () => ({ setAttribute() {}, style: {}, parentNode: null }),
      body: { appendChild: (f: unknown) => frames.push(f) },
    };
    (globalThis as any).URL.createObjectURL = vi.fn(() => 'blob:x');
    (globalThis as any).URL.revokeObjectURL = vi.fn();
  });
  afterEach(() => { delete (globalThis as any).window; delete (globalThis as any).document; });

  const payload = { title: 'T', bodyHtml: '<p>x</p>' } as any;
  it('opens a tab and adds no hidden frame', () => {
    open.mockReturnValue({});
    printA4HtmlDocument(payload);
    expect(open).toHaveBeenCalledTimes(1);
    expect(frames.length).toBe(0);
  });
  it('falls back to the frame when the tab is blocked', () => {
    open.mockReturnValue(null);
    printA4HtmlDocument(payload);
    expect(frames.length).toBe(1);
  });
});
