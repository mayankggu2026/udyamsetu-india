import { useCallback, useState } from 'react';
import { resolveLanguageSupport } from '../data/languages';
import { LanguageCode } from '../types/msme';
import { getDetectLocationCopy } from '../utils/locationResolver';

export interface DetectedLocationResult {
  stateCode: string;
  stateName: string;
  district: string;
}

export interface UseDetectLocationOptions {
  language?: LanguageCode;
  onDetected?: (location: DetectedLocationResult) => void;
}

export function useDetectLocation(options: UseDetectLocationOptions = {}) {
  const { language = 'en', onDetected } = options;
  const effLang = resolveLanguageSupport(language).effective.code;
  const copy = getDetectLocationCopy(effLang);

  const [detecting, setDetecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detected, setDetected] = useState<DetectedLocationResult | null>(null);

  const clearStatus = useCallback(() => {
    setError(null);
  }, []);

  const detectLocation = useCallback(async (): Promise<DetectedLocationResult | null> => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setError(copy.unavailableMsg);
      return null;
    }

    setDetecting(true);
    setError(null);

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: false,
          timeout: 9000,
          maximumAge: 300000,
        });
      });

      const response = await fetch('/api/location/reverse-geocode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          languageCode: effLang,
        }),
      });

      const data = (await response.json()) as {
        stateCode?: string | null;
        stateName?: string | null;
        district?: string;
        outsideIndia?: boolean;
        error?: string;
      };

      if (data.outsideIndia) {
        setError(copy.outsideIndiaMsg);
        return null;
      }

      if (!response.ok || !data.stateCode || !data.stateName) {
        setError(copy.unavailableMsg);
        return null;
      }

      const result: DetectedLocationResult = {
        stateCode: data.stateCode,
        stateName: data.stateName,
        district: data.district || data.stateName,
      };
      setDetected(result);
      onDetected?.(result);
      return result;
    } catch (err) {
      const geoErr = err as { code?: number };
      if (geoErr && geoErr.code === 1) {
        setError(copy.permissionDeniedMsg);
      } else {
        setError(copy.unavailableMsg);
      }
      return null;
    } finally {
      setDetecting(false);
    }
  }, [copy.outsideIndiaMsg, copy.permissionDeniedMsg, copy.unavailableMsg, effLang, onDetected]);

  return {
    detecting,
    error,
    detected,
    copy,
    detectLocation,
    clearStatus,
  };
}
