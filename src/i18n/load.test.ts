import { describe, expect, it } from 'vitest';
import { localeFromPath } from './load';

describe('localeFromPath', () => {
  it('reads the /ko/ prefix of the Korean static pages', () => {
    expect(localeFromPath('/ko/')).toBe('ko');
    expect(localeFromPath('/ko/seoul-city-hall')).toBe('ko');
    expect(localeFromPath('/ko/guides/find-next-raid-hour')).toBe('ko');
    expect(localeFromPath('/pokenow/ko/hotspots')).toBe('ko');
    expect(localeFromPath('/ko')).toBe('ko');
  });

  it('leaves every other path to the saved choice and the browser', () => {
    expect(localeFromPath('/')).toBeNull();
    expect(localeFromPath('/tokyo-harajuku')).toBeNull();
    expect(localeFromPath('/guides/how-pokenow-recommends')).toBeNull();
    expect(localeFromPath('/kobe')).toBeNull();
    expect(localeFromPath('/hotspots/ko-x')).toBeNull();
  });
});
