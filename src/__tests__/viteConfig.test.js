import { describe, expect, it } from 'vitest';
import { validateProductionApiBaseUrl } from '../../vite.config.js';

describe('validateProductionApiBaseUrl', () => {
  it('accepts valid absolute non-local HTTPS URLs', () => {
    expect(validateProductionApiBaseUrl('https://api.example.org')).toBe(
      'https://api.example.org'
    );
    expect(
      validateProductionApiBaseUrl('https://api.campus-portal.ac.in:8443/')
    ).toBe('https://api.campus-portal.ac.in:8443');
    expect(
      validateProductionApiBaseUrl('https://attendease.example.com/backend')
    ).toBe('https://attendease.example.com/backend');
  });

  it('rejects missing or blank values without echoing input', () => {
    for (const value of [undefined, null, '', '   ']) {
      expect(() => validateProductionApiBaseUrl(value)).toThrow(
        /VITE_API_BASE_URL/
      );
    }
  });

  it('rejects HTTP, localhost, loopback, wildcard, credentialed, and malformed URLs safely', () => {
    const sentinel = 'secret-value-never-echo';
    const invalidValues = [
      `http://api.example.org/${sentinel}`,
      'https://localhost:8081',
      'https://sub.localhost',
      'https://127.0.0.1:8081',
      'https://127.0.1.5',
      'https://0.0.0.0',
      'https://[::1]:8081',
      'https://[::]',
      'https://*.example.org',
      `https://user:${sentinel}@api.example.org`,
      `https://api.example.org?token=${sentinel}`,
      `https://api.example.org#${sentinel}`,
      `not-a-url-${sentinel}`,
      'ftp://api.example.org',
    ];

    for (const badValue of invalidValues) {
      let caught = null;
      try {
        validateProductionApiBaseUrl(badValue);
      } catch (err) {
        caught = err;
      }
      expect(caught, `Expected rejection for invalid URL`).toBeInstanceOf(Error);
      expect(caught.message).toContain('VITE_API_BASE_URL');
      expect(caught.message).not.toContain(sentinel);
      expect(caught.message).not.toContain(badValue);
    }
  });
});
