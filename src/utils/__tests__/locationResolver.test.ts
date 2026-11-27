import { describe, expect, it } from 'vitest';
import {
  cleanDistrictName,
  extractStateAndDistrictFromAddress,
  getDetectLocationCopy,
  matchIndianStateCode,
} from '../locationResolver';

describe('locationResolver', () => {
  it('matches all canonical, legacy, and ISO Indian state/UT names accurately', () => {
    expect(matchIndianStateCode('Uttar Pradesh')).toEqual({ code: 'UP', name: 'Uttar Pradesh' });
    expect(matchIndianStateCode('Orissa')).toEqual({ code: 'OD', name: 'Odisha' });
    expect(matchIndianStateCode('Pondicherry')).toEqual({ code: 'PY', name: 'Puducherry' });
    expect(matchIndianStateCode('NCT of Delhi')).toEqual({ code: 'DL', name: 'Delhi (NCT)' });
    expect(matchIndianStateCode('IN-MH')).toEqual({ code: 'MH', name: 'Maharashtra' });
    expect(matchIndianStateCode('IN-OR')).toEqual({ code: 'OD', name: 'Odisha' });
    expect(matchIndianStateCode('Dadra and Nagar Haveli and Daman and Diu')?.code).toBe('DN');
    expect(matchIndianStateCode('')).toBeNull();
  });

  it('cleans Nominatim and administrative district suffixes properly', () => {
    expect(cleanDistrictName('Varanasi District')).toBe('Varanasi');
    expect(cleanDistrictName('Pune district')).toBe('Pune');
    expect(cleanDistrictName('आगरा जिला')).toBe('आगरा');
    expect(cleanDistrictName(undefined, 'Jaipur')).toBe('Jaipur');
  });

  it('extracts stateCode and district from Nominatim and BigDataCloud addresses and flags outside India', () => {
    const varanasi = extractStateAndDistrictFromAddress({
      country_code: 'in',
      state: 'Uttar Pradesh',
      state_district: 'Varanasi District',
      city: 'Varanasi',
    });
    expect(varanasi).toEqual({
      outsideIndia: false,
      countryName: 'India',
      stateCode: 'UP',
      stateName: 'Uttar Pradesh',
      district: 'Varanasi',
    });

    const mumbai = extractStateAndDistrictFromAddress({
      countryCode: 'IN',
      principalSubdivision: 'Maharashtra',
      city: 'Mumbai',
    });
    expect(mumbai.stateCode).toBe('MH');
    expect(mumbai.district).toBe('Mumbai');

    const foreign = extractStateAndDistrictFromAddress({
      country_code: 'us',
      country: 'United States',
      state: 'California',
    });
    expect(foreign.outsideIndia).toBe(true);
    expect(foreign.stateCode).toBeUndefined();
  });

  it('returns localized Detect My Location UI copy across languages', () => {
    expect(getDetectLocationCopy('hi').buttonLabel).toContain('खोजें');
    expect(getDetectLocationCopy('bn').buttonLabel).toContain('খুঁজুন');
    expect(getDetectLocationCopy('en').buttonLabel).toBe('Detect My Location');
  });
});
