import { describe, expect, it } from 'vitest';
import { httpsUrlOrEmpty } from './config';

describe('httpsUrlOrEmpty', () => {
  it('keeps an https support link', () => {
    expect(httpsUrlOrEmpty(' https://github.com/sponsors/WhAnci ')).toBe('https://github.com/sponsors/WhAnci');
  });

  it('drops anything that is not a plain https URL', () => {
    for (const value of [undefined, '', 'http://example.com', 'javascript:alert(1)', 'https://a.b/"x', 'https://a b']) {
      expect(httpsUrlOrEmpty(value)).toBe('');
    }
  });
});
