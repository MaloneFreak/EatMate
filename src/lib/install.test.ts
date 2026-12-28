import { afterEach, describe, expect, it, vi } from 'vitest';
import { isIOS } from './install';

const MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/26.0 Safari';

const device = (userAgent: string, maxTouchPoints: number) =>
  vi.stubGlobal('navigator', { userAgent, maxTouchPoints });

afterEach(() => vi.unstubAllGlobals());

describe('isIOS', () => {
  it('reconhece o iPhone e o iPad, que se apresenta como um Mac', () => {
    device('Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)', 5);
    expect(isIOS()).toBe(true);
    device(MAC, 5);
    expect(isIOS()).toBe(true);
  });

  it('não confunde o Mac e o Android', () => {
    device(MAC, 0);
    expect(isIOS()).toBe(false);
    device('Mozilla/5.0 (Linux; Android 16; Pixel 9)', 5);
    expect(isIOS()).toBe(false);
  });
});
