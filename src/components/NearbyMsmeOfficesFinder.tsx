import React, { useRef, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Mic,
  MicOff,
  Navigation,
  UserCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getLanguageInfo, getUiStrings, resolveLanguageSupport } from '../data/languages';
import { EnterpriseProfile, LanguageCode, StatePolicyRecord } from '../types/msme';
import {
  isVoiceInputSupported,
  speakText,
  startVoiceRecognition,
  stopSpeech,
} from '../utils/speech';

interface MapsPlaceResult {
  title: string;
  uri: string;
  snippets: string[];
}

interface NearbyMsmeOfficesFinderProps {
  profile: EnterpriseProfile;
  statePolicy: StatePolicyRecord;
  language?: LanguageCode;
}

const FACILITY_TYPES = [
  'District Industries Centre (DIC) & MSME-DFO',
  'SIDBI & Lead District Bank (LDM) MSME Branch',
  'Industrial Park / Estate (MIDC / GIDC / RIICO / SIPCOT)',
  'KVIC / Coir / Food Processing Incubation Centre',
  'FSSAI Food Safety & State Pollution Control Board (SPCB) Office',
];

export const NearbyMsmeOfficesFinder: React.FC<NearbyMsmeOfficesFinderProps> = ({
  profile,
  statePolicy,
  language = 'en',
}) => {
  const ui = getUiStrings(language);
  const langInfo = getLanguageInfo(language);
  const { effective } = resolveLanguageSupport(language);
  const [facilityType, setFacilityType] = useState(FACILITY_TYPES[0]);
  const [customLocation, setCustomLocation] = useState('');
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<string | null>(null);
  const [addressHint, setAddressHint] = useState<string | null>(null);
  const [officerDesignation, setOfficerDesignation] = useState<string | null>(null);
  const [documentsToCarry, setDocumentsToCarry] = useState<string[]>([]);
  const [officeHours, setOfficeHours] = useState<string | null>(null);
  const [places, setPlaces] = useState<MapsPlaceResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [listeningPlace, setListeningPlace] = useState(false);
  const [speakingSummary, setSpeakingSummary] = useState(false);
  const stopVoiceRef = useRef<(() => void) | null>(null);

  const fetchNearby = (coords?: { latitude: number; longitude: number }, overrideDistrict?: string) => {
    setLoading(true);
    setError(null);
    fetch('/api/ai/nearby-offices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        district: overrideDistrict?.trim() || customLocation.trim() || profile.district,
        stateName: statePolicy.name,
        sector: profile.sector,
        facilityType,
        languageCode: effective.code,
        languageName: effective.englishName,
        nativeName: effective.nativeName,
        script: effective.script,
        ...(coords ?? {}),
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        setSummary(data.summary || null);
        setAddressHint(data.addressHint || null);
        setOfficerDesignation(data.officerDesignation || null);
        setDocumentsToCarry(Array.isArray(data.documentsToCarry) ? data.documentsToCarry : []);
        setOfficeHours(data.officeHours || null);
        setPlaces(Array.isArray(data.places) ? data.places : []);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Unable to query Google Maps locations.');
      })
      .finally(() => setLoading(false));
  };

  const handleVoiceLocationSearch = () => {
    if (listeningPlace) {
      stopVoiceRef.current?.();
      stopVoiceRef.current = null;
      setListeningPlace(false);
      return;
    }
    if (!isVoiceInputSupported()) {
      setError('Speech recognition unavailable here. Type your district or tap Search.');
      return;
    }
    setError(null);
    setListeningPlace(true);
    stopVoiceRef.current = startVoiceRecognition(
      langInfo.speechLang,
      (transcript) => {
        setCustomLocation(transcript);
        fetchNearby(undefined, transcript);
      },
      () => {
        setListeningPlace(false);
        stopVoiceRef.current = null;
      },
      (err) => {
        setListeningPlace(false);
        stopVoiceRef.current = null;
        if (err === 'not-allowed') {
          setError('Microphone permission denied.');
        }
      },
      {
        languageCode: language,
        languageName: langInfo.englishName,
        nativeName: langInfo.nativeName,
        hintContext: 'Indian district or city name',
      }
    );
  };

  const handleToggleSpeak = () => {
    if (!summary) return;
    if (speakingSummary) {
      stopSpeech();
      setSpeakingSummary(false);
      return;
    }
    const fullSpoken = [
      summary,
      addressHint ? `Address: ${addressHint}` : '',
      officerDesignation ? `Whom to meet: ${officerDesignation}` : '',
      documentsToCarry.length > 0 ? `Carry these documents: ${documentsToCarry.join(', ')}` : '',
    ]
      .filter(Boolean)
      .join('. ');

    speakText(
      fullSpoken,
      langInfo.speechLang,
      () => setSpeakingSummary(true),
      () => setSpeakingSummary(false)
    );
  };

  const handleFindWithGeolocation = () => {
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      setLoading(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          fetchNearby({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          });
        },
        () => {
          fetchNearby();
        },
        { timeout: 4000 }
      );
    } else {
      fetchNearby();
    }
  };

  return (
    <div className="no-print bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#0F2A4A]" />
            <span>{ui.dicFinderHeading}</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Find exact local department address, officer to meet, papers to carry, and Google Maps link in{' '}
            {customLocation.trim() || profile.district || statePolicy.name}, {statePolicy.name}.
          </p>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-2.5">
        <select
          aria-label="Select facility type to locate"
          value={facilityType}
          onChange={(e) => setFacilityType(e.target.value)}
          className="flex-1 h-11 px-3 text-sm bg-white border border-slate-200 rounded-lg"
        >
          {FACILITY_TYPES.map((ft) => (
            <option key={ft} value={ft}>
              {ft}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1.5 flex-1">
          <input
            type="text"
            value={customLocation}
            onChange={(e) => setCustomLocation(e.target.value)}
            placeholder={`District/City (default: ${profile.district || statePolicy.name})`}
            className="flex-1 h-11 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#0F2A4A]"
          />
          {isVoiceInputSupported() && (
            <button
              type="button"
              onClick={handleVoiceLocationSearch}
              aria-label="Speak district or city name"
              className={`min-h-[44px] px-3 rounded-lg border text-xs font-semibold flex items-center gap-1 cursor-pointer shrink-0 ${
                listeningPlace
                  ? 'bg-[#B91C1C] border-[#B91C1C] text-white'
                  : 'bg-emerald-50 border-emerald-300 text-[#15803D] hover:bg-emerald-100'
              }`}
            >
              {listeningPlace ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              <span>{listeningPlace ? ui.stopAudio : ui.simpleTapSpeak}</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => fetchNearby()}
          disabled={loading}
          className="min-h-[44px] px-4 rounded-lg bg-[#0F2A4A] text-white text-xs sm:text-sm font-semibold hover:bg-[#163A63] disabled:opacity-50 whitespace-nowrap cursor-pointer"
        >
          {loading ? 'Searching...' : `Find Offices (${customLocation.trim() || profile.district || statePolicy.code})`}
        </button>

        <button
          type="button"
          onClick={handleFindWithGeolocation}
          disabled={loading}
          className="min-h-[44px] px-3.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
        >
          <Navigation className="w-3.5 h-3.5 text-[#0F2A4A]" />
          <span>GPS</span>
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
          {error}
        </div>
      )}

      {summary && (
        <div className="space-y-3">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-[#0F2A4A] uppercase tracking-wide">
                {facilityType}
              </div>
              <button
                type="button"
                onClick={handleToggleSpeak}
                className="min-h-[38px] px-3 py-1 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0F2A4A] hover:bg-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
              >
                {speakingSummary ? (
                  <VolumeX className="w-4 h-4 text-[#B91C1C]" />
                ) : (
                  <Volume2 className="w-4 h-4 text-[#15803D]" />
                )}
                <span>{speakingSummary ? ui.stopAudio : `${ui.listen} (${langInfo.nativeName})`}</span>
              </button>
            </div>

            <div className="text-xs sm:text-sm text-slate-800 whitespace-pre-line leading-relaxed">
              {summary}
            </div>

            {(addressHint || officerDesignation || officeHours) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-2 border-t border-slate-200 text-xs">
                {addressHint && (
                  <div className="p-3 rounded-lg bg-white border border-slate-200 space-y-1">
                    <div className="font-bold text-[#0F2A4A] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span>Where to Go / Address</span>
                    </div>
                    <p className="text-slate-700 leading-relaxed">{addressHint}</p>
                  </div>
                )}

                {officerDesignation && (
                  <div className="p-3 rounded-lg bg-white border border-slate-200 space-y-1">
                    <div className="font-bold text-[#15803D] flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>Whom to Meet (Officer / Counter)</span>
                    </div>
                    <p className="text-slate-800 font-medium leading-relaxed">{officerDesignation}</p>
                  </div>
                )}

                {documentsToCarry.length > 0 && (
                  <div className="p-3 rounded-lg bg-white border border-slate-200 space-y-1.5 md:col-span-2">
                    <div className="font-bold text-slate-900 flex items-center gap-1.5">
                      <Briefcase className="w-3.5 h-3.5 text-[#0F2A4A] shrink-0" />
                      <span>Documents to Carry in Your File</span>
                    </div>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-slate-700">
                      {documentsToCarry.map((doc, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D] shrink-0 mt-0.5" />
                          <span>{doc}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {officeHours && (
                  <div className="md:col-span-2 flex items-center gap-1.5 text-slate-600 pt-0.5">
                    <Clock className="w-3.5 h-3.5 text-[#0F2A4A] shrink-0" />
                    <span>{officeHours}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {places.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-600">
                Google Maps Places &amp; Directions ({places.length})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {places.map((place, idx) => (
                  <a
                    key={`${place.uri}-${idx}`}
                    href={place.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3 rounded-lg border border-slate-200 bg-white hover:border-[#0F2A4A] transition-colors flex flex-col justify-between gap-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-bold text-[#0F2A4A]">{place.title}</span>
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </div>
                    {place.snippets.length > 0 && (
                      <p className="text-[11px] text-slate-500 line-clamp-2">
                        {place.snippets[0]}
                      </p>
                    )}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
