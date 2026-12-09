import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  Hash,
  IndianRupee,
  LocateFixed,
  MapPin,
  Maximize2,
  Play,
  Search,
  Sparkles,
  Tag,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { getEventTheme } from '../data/eventArtwork';
import { calculateVenueCapacity, toSqFt } from '../engine/capacityCalculator';
import {
  lookupIndianPinCode,
  searchPhotonIndiaPlaces,
  VerifiedIndiaPlace,
} from '../engine/pincodeService';
import { getTodayLocalDateStr } from '../engine/presets';
import { timeToMinutes } from '../engine/simulationEngine';
import {
  fetchWeatherForLocationHierarchy,
  reverseGeocodeCity,
} from '../engine/weatherService';
import { useLanguage } from '../i18n/LanguageContext';
import { AreaUnit, CurrencyCode, EventInput, WeatherReport } from '../types/planner';

interface EventFormProps {
  input: EventInput;
  onChange: (next: EventInput) => void;
  onSubmit: (overrideInput?: EventInput, prefetchedWeather?: WeatherReport) => void;
  onNotify: (msg: string) => void;
  isRunning: boolean;
}

export function EventForm({
  input,
  onChange,
  onSubmit,
  onNotify,
  isRunning,
}: EventFormProps) {
  const { language, t } = useLanguage();
  const todayStr = getTodayLocalDateStr();
  const liveTheme = getEventTheme(input.eventType);

  const [locating, setLocating] = useState(false);
  const [loadingWeather, setLoadingWeather] = useState(false);
  const [previewWeather, setPreviewWeather] = useState<WeatherReport | null>(null);

  // PIN Code lookup state
  const [pinLoading, setPinLoading] = useState(false);
  const [pinError, setPinError] = useState(false);
  const [pinVillages, setPinVillages] = useState<string[]>([]);

  // Live Photon India search state
  const [searchQuery, setSearchQuery] = useState<string>(input.location || '');
  const [searchingPlaces, setSearchingPlaces] = useState(false);
  const [placeResults, setPlaceResults] = useState<VerifiedIndiaPlace[]>([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [noSearchResults, setNoSearchResults] = useState(false);

  // Validation error states
  const [dateError, setDateError] = useState(false);
  const [timeError, setTimeError] = useState(false);
  const [areaError, setAreaError] = useState(false);
  const [locationError, setLocationError] = useState(false);

  // Keep raw area string so user can clear or enter 0 to test strict validation
  const [areaText, setAreaText] = useState<string>(
    input.venueArea > 0 ? String(input.venueArea) : ''
  );

  useEffect(() => {
    const isEmptyZero = areaText.trim() === '' && input.venueArea === 0;
    if (!isEmptyZero && Number(areaText) !== input.venueArea) {
      setAreaText(input.venueArea > 0 ? String(input.venueArea) : '');
    }
  }, [input.venueArea, input.areaUnit, areaText]);

  useEffect(() => {
    if (input.locationVerified && input.location) {
      setSearchQuery(input.location);
    } else if (!input.locationVerified && !input.location && !input.pincode) {
      setSearchQuery('');
      setPinVillages([]);
      setDateError(false);
      setTimeError(false);
      setAreaError(false);
      setLocationError(false);
    }
  }, [input.locationVerified, input.location, input.pincode]);

  const isAreaValid = useMemo(() => {
    const num = Number(areaText);
    if (!areaText.trim() || Number.isNaN(num) || num <= 0) return false;
    return toSqFt(num, input.areaUnit) >= 50;
  }, [areaText, input.areaUnit]);

  const capacity = useMemo(
    () =>
      calculateVenueCapacity(
        isAreaValid ? Number(areaText) : 50,
        input.areaUnit,
        input.guests
      ),
    [areaText, isAreaValid, input.areaUnit, input.guests]
  );

  const isLocationVerified = Boolean(
    input.locationVerified && (input.village || input.district || input.gpsCoords)
  );

  // Fetch real live Open-Meteo weather whenever verified location or date changes
  useEffect(() => {
    if (!isLocationVerified) {
      setPreviewWeather(null);
      return;
    }

    let cancelled = false;
    setLoadingWeather(true);
    fetchWeatherForLocationHierarchy(input).then((report) => {
      if (!cancelled) {
        setPreviewWeather(report);
        setLoadingWeather(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [
    isLocationVerified,
    input.state,
    input.district,
    input.taluka,
    input.village,
    input.location,
    input.date,
    input.gpsCoords,
  ]);

  // 300ms debounced Photon API India search
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (
      trimmed.length < 2 ||
      (input.locationVerified && trimmed === input.location)
    ) {
      setPlaceResults([]);
      setNoSearchResults(false);
      setSearchingPlaces(false);
      return;
    }

    let cancelled = false;
    setSearchingPlaces(true);
    setNoSearchResults(false);

    const timer = setTimeout(async () => {
      const hits = await searchPhotonIndiaPlaces(trimmed);
      if (!cancelled) {
        setPlaceResults(hits);
        setNoSearchResults(hits.length === 0);
        setSearchingPlaces(false);
        setDropdownOpen(true);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery, input.locationVerified, input.location]);

  const handleSearchInputChange = (val: string) => {
    setSearchQuery(val);
    setLocationError(false);
    setDropdownOpen(true);
    // Editing search text invalidates previous verified pick until a new result is chosen
    if (input.locationVerified && val !== input.location) {
      onChange({
        ...input,
        pincode: '',
        state: '',
        district: '',
        taluka: '',
        village: '',
        location: val,
        locationVerified: false,
        gpsCoords: undefined,
      });
      setPinVillages([]);
    }
  };

  const handleSelectPhotonPlace = (place: VerifiedIndiaPlace) => {
    setLocationError(false);
    setPinError(false);
    setPinVillages([]);
    setDropdownOpen(false);
    setPlaceResults([]);
    setNoSearchResults(false);
    setSearchQuery(place.label);

    onChange({
      ...input,
      pincode: '',
      state: place.state,
      district: place.district,
      taluka: place.taluka,
      village: place.village,
      location: place.label,
      locationVerified: true,
      gpsCoords: { lat: place.latitude, lon: place.longitude },
    });
  };

  const handlePinChange = async (rawPin: string) => {
    const digits = rawPin.replace(/\D/g, '').slice(0, 6);
    setPinError(false);
    setLocationError(false);
    onChange({ ...input, pincode: digits });

    if (digits.length === 6) {
      setPinLoading(true);
      const res = await lookupIndianPinCode(digits);
      setPinLoading(false);

      if (!res) {
        setPinError(true);
        return;
      }

      const label = `${res.primaryVillage}, ${res.district}, ${res.state}`;
      setPinVillages(res.villages);
      setSearchQuery(label);
      setDropdownOpen(false);
      setPlaceResults([]);

      onChange({
        ...input,
        pincode: res.pincode,
        state: res.state,
        district: res.district,
        taluka: res.taluka,
        village: res.primaryVillage,
        location: label,
        locationVerified: true,
        gpsCoords:
          res.latitude != null && res.longitude != null
            ? { lat: res.latitude, lon: res.longitude }
            : undefined,
      });
    }
  };

  const handleSelectPinVillage = (villageName: string) => {
    const label = `${villageName}, ${input.district}, ${input.state}`;
    setSearchQuery(label);
    onChange({
      ...input,
      village: villageName,
      location: label,
      locationVerified: true,
    });
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      onNotify(t.toastLocationUnavailable);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        const city = await reverseGeocodeCity(lat, lon);
        const hits = await searchPhotonIndiaPlaces(city);
        const best = hits[0];

        const nextLabel = best ? best.label : city;
        setSearchQuery(nextLabel);
        setLocationError(false);
        setDropdownOpen(false);

        onChange({
          ...input,
          state: best?.state || input.state || 'Maharashtra',
          district: best?.district || city,
          taluka: best?.taluka || city,
          village: best?.village || city,
          location: nextLabel,
          locationVerified: true,
          gpsCoords: { lat, lon },
        });
        setLocating(false);
        onNotify(t.toastLocationFound(nextLabel));
      },
      () => {
        setLocating(false);
        onNotify(t.toastLocationUnavailable);
      },
      { timeout: 5000 }
    );
  };

  const handleCurrencyToggle = (currency: CurrencyCode) => {
    onChange({ ...input, currency });
  };

  const handleUnitToggle = (nextUnit: AreaUnit) => {
    if (nextUnit === input.areaUnit) return;
    const rawNum = Number(areaText) || 0;
    const converted =
      rawNum > 0
        ? nextUnit === 'sqm'
          ? Math.max(5, Math.round(rawNum / 10.7639))
          : Math.max(50, Math.round(rawNum * 10.7639))
        : 0;
    setAreaText(converted > 0 ? String(converted) : '');
    onChange({ ...input, areaUnit: nextUnit, venueArea: converted });
  };

  const handleAreaTextChange = (val: string) => {
    setAreaText(val);
    setAreaError(false);
    const num = Number(val);
    onChange({
      ...input,
      venueArea: val.trim() && !Number.isNaN(num) ? num : 0,
    });
  };

  const handleDateChange = (val: string) => {
    setDateError(Boolean(val && val < todayStr));
    onChange({ ...input, date: val });
  };

  const handleTimeChange = (field: 'startTime' | 'endTime', val: string) => {
    const nextStart = field === 'startTime' ? val : input.startTime;
    const nextEnd = field === 'endTime' ? val : input.endTime;
    if (nextStart && nextEnd) {
      setTimeError(timeToMinutes(nextEnd) <= timeToMinutes(nextStart));
    } else {
      setTimeError(false);
    }
    onChange({ ...input, [field]: val });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    let blocked = false;

    if (!input.date || input.date < todayStr) {
      setDateError(true);
      onNotify(t.errorPastDate);
      blocked = true;
    } else {
      setDateError(false);
    }

    if (
      !input.startTime ||
      !input.endTime ||
      timeToMinutes(input.endTime) <= timeToMinutes(input.startTime)
    ) {
      setTimeError(true);
      if (!blocked) onNotify(t.errorInvalidTimeRange);
      blocked = true;
    } else {
      setTimeError(false);
    }

    if (!isAreaValid) {
      setAreaError(true);
      if (!blocked) onNotify(t.errorInvalidArea);
      blocked = true;
    } else {
      setAreaError(false);
    }

    if (!isLocationVerified) {
      setLocationError(true);
      if (!blocked) onNotify(t.errorUnverifiedLocation);
      blocked = true;
    } else {
      setLocationError(false);
    }

    if (blocked) return;

    onSubmit(input, previewWeather ?? undefined);
  };

  return (
    <section
      className={`no-print rounded-2xl border bg-white/90 p-4 shadow-xl shadow-indigo-950/20 backdrop-blur-xl transition-all duration-500 dark:bg-zinc-950/85 sm:p-5 ${liveTheme.cardBorder}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-100 pb-3 dark:border-zinc-800/80">
        <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100">
          {t.configureBrief}
        </h2>
        <div className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 p-1 pr-2.5 dark:border-zinc-800 dark:bg-zinc-900/80">
          <img
            src={liveTheme.image}
            alt={input.eventType || 'Event'}
            data-testid="form-live-cover"
            className="h-8 w-14 rounded-lg object-cover shadow-sm"
          />
          <div>
            <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              {t.liveMoodPreviewLabel}
            </div>
            <div className="text-[11px] font-bold text-slate-900 dark:text-zinc-100">
              {liveTheme.moodLabels[language]}
            </div>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-3.5 space-y-3.5">
        {/* Row 1: Event Type, Budget, Guests */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-6">
            <label
              htmlFor="eventType"
              className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-zinc-400"
            >
              <Tag className="h-3.5 w-3.5 text-indigo-500" />
              {t.eventTypeLabel}
            </label>
            <input
              id="eventType"
              type="text"
              required
              placeholder={t.eventTypePlaceholder}
              value={input.eventType}
              onChange={(e) => onChange({ ...input, eventType: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-indigo-500 dark:focus:bg-zinc-950"
            />
          </div>

          <div className="sm:col-span-3">
            <div className="mb-1 flex items-center justify-between">
              <label
                htmlFor="eventBudget"
                className="flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-zinc-400"
              >
                {input.currency === 'INR' ? (
                  <IndianRupee className="h-3.5 w-3.5 text-emerald-500" />
                ) : (
                  <DollarSign className="h-3.5 w-3.5 text-emerald-500" />
                )}
                {t.budgetLabel}
              </label>
              <div className="inline-flex rounded-md border border-slate-200 bg-slate-100 p-0.5 dark:border-zinc-800 dark:bg-zinc-900">
                {(['INR', 'USD'] as CurrencyCode[]).map((curr) => (
                  <button
                    key={curr}
                    type="button"
                    onClick={() => handleCurrencyToggle(curr)}
                    className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold transition ${
                      input.currency === curr
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-zinc-800 dark:text-zinc-100'
                        : 'text-slate-500 hover:text-slate-700 dark:text-zinc-400'
                    }`}
                  >
                    {curr === 'INR' ? '₹' : '$'}
                  </button>
                ))}
              </div>
            </div>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm font-semibold text-slate-400">
                {input.currency === 'INR' ? '₹' : '$'}
              </span>
              <input
                id="eventBudget"
                type="number"
                min={1000}
                step={500}
                required
                value={input.budget || ''}
                onChange={(e) =>
                  onChange({ ...input, budget: Math.max(0, Number(e.target.value)) })
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-7 pr-2.5 font-mono text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-indigo-500 dark:focus:bg-zinc-950"
              />
            </div>
          </div>

          <div className="sm:col-span-3">
            <label
              htmlFor="eventGuests"
              className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-zinc-400"
            >
              <Users className="h-3.5 w-3.5 text-rose-500" />
              {t.guestsLabel}
            </label>
            <input
              id="eventGuests"
              type="number"
              min={5}
              max={50000}
              required
              value={input.guests || ''}
              onChange={(e) =>
                onChange({ ...input, guests: Math.max(1, Number(e.target.value)) })
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 font-mono text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-indigo-500 dark:focus:bg-zinc-950"
            />
          </div>
        </div>

        {/* Row 2: Event Date, Start Time, End Time */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-4">
            <label
              htmlFor="eventDate"
              className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-zinc-400"
            >
              <Calendar className="h-3.5 w-3.5 text-cyan-500" />
              {t.eventDateLabel}
            </label>
            <input
              id="eventDate"
              type="date"
              min={todayStr}
              required
              value={input.date}
              onChange={(e) => handleDateChange(e.target.value)}
              className={`w-full rounded-xl border bg-slate-50/70 px-3 py-2 text-sm text-slate-900 outline-none transition focus:bg-white dark:bg-zinc-900 dark:text-zinc-100 dark:focus:bg-zinc-950 ${
                dateError
                  ? 'border-rose-500 ring-2 ring-rose-500/25 dark:border-rose-500'
                  : 'border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800'
              }`}
            />
            {dateError && (
              <p
                role="alert"
                data-testid="date-error"
                className="mt-1 text-[11px] font-medium text-rose-500"
              >
                {t.errorPastDate}
              </p>
            )}
          </div>

          <div className="sm:col-span-4">
            <label
              htmlFor="eventStartTime"
              className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-zinc-400"
            >
              <Clock className="h-3.5 w-3.5 text-indigo-400" />
              {t.startTimeLabel}
            </label>
            <input
              id="eventStartTime"
              type="time"
              required
              value={input.startTime}
              onChange={(e) => handleTimeChange('startTime', e.target.value)}
              className={`w-full rounded-xl border bg-slate-50/70 px-3 py-2 font-mono text-sm text-slate-900 outline-none transition focus:bg-white dark:bg-zinc-900 dark:text-zinc-100 dark:focus:bg-zinc-950 ${
                timeError
                  ? 'border-rose-500 ring-2 ring-rose-500/25 dark:border-rose-500'
                  : 'border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800'
              }`}
            />
          </div>

          <div className="sm:col-span-4">
            <label
              htmlFor="eventEndTime"
              className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-zinc-400"
            >
              <Clock className="h-3.5 w-3.5 text-pink-400" />
              {t.endTimeLabel}
            </label>
            <input
              id="eventEndTime"
              type="time"
              required
              value={input.endTime}
              onChange={(e) => handleTimeChange('endTime', e.target.value)}
              className={`w-full rounded-xl border bg-slate-50/70 px-3 py-2 font-mono text-sm text-slate-900 outline-none transition focus:bg-white dark:bg-zinc-900 dark:text-zinc-100 dark:focus:bg-zinc-950 ${
                timeError
                  ? 'border-rose-500 ring-2 ring-rose-500/25 dark:border-rose-500'
                  : 'border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800'
              }`}
            />
            {timeError && (
              <p
                role="alert"
                data-testid="time-error"
                className="mt-1 text-[11px] font-medium text-rose-500"
              >
                {t.errorInvalidTimeRange}
              </p>
            )}
          </div>
        </div>

        {/* Row 3: All-India Verified Location Search (Photon API + PIN Code Auto-Fill) */}
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/40 p-3 dark:border-zinc-800/80 dark:bg-zinc-900/30">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <MapPin className="h-4 w-4 text-cyan-500" />
              <span className="text-xs font-semibold text-slate-700 dark:text-zinc-200">
                {t.locationSectionLabel}
              </span>
              <span className="rounded-full border border-indigo-500/25 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-semibold text-indigo-600 dark:text-indigo-300">
                🇮🇳 {t.indiaOnlyBadge}
              </span>

              {isLocationVerified ? (
                <span
                  data-testid="verified-location-badge"
                  className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300"
                >
                  <CheckCircle2 className="h-3 w-3" />
                  ✓ {t.verifiedLocationBadge}
                </span>
              ) : (
                <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                  {t.selectLocationPrompt}
                </span>
              )}

              {loadingWeather && (
                <span className="text-[11px] font-medium text-cyan-600 dark:text-cyan-400">
                  {t.fetchingLiveWeather}
                </span>
              )}

              {!loadingWeather && previewWeather && (
                <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-cyan-700 dark:text-cyan-300">
                  {previewWeather.temperatureC}°C •{' '}
                  {t.weatherConditions[previewWeather.condition]}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={locating}
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-xs font-medium text-cyan-700 transition hover:bg-cyan-500/20 dark:text-cyan-300"
            >
              <LocateFixed className="h-3.5 w-3.5" />
              {locating ? t.locating : `📍 ${t.useMyLocation}`}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
            {/* Live Photon Search Box */}
            <div className="relative lg:col-span-8">
              <label
                htmlFor="indiaLocationSearch"
                className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-zinc-400"
              >
                <Search className="h-3 w-3 text-cyan-500" />
                {t.townSearchLabel}
              </label>
              <div className="relative">
                <input
                  id="indiaLocationSearch"
                  type="text"
                  autoComplete="off"
                  placeholder={t.townSearchPlaceholder}
                  value={searchQuery}
                  onChange={(e) => handleSearchInputChange(e.target.value)}
                  onFocus={() => {
                    if (placeResults.length > 0) setDropdownOpen(true);
                  }}
                  className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition dark:bg-zinc-950 dark:text-zinc-100 ${
                    locationError
                      ? 'border-rose-500 ring-2 ring-rose-500/25 dark:border-rose-500'
                      : isLocationVerified
                      ? 'border-emerald-500/60 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20'
                      : 'border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800'
                  }`}
                />
                {searchingPlaces && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-cyan-500">
                    {t.searchingPlaces}
                  </span>
                )}
              </div>

              {dropdownOpen && placeResults.length > 0 && (
                <ul
                  role="listbox"
                  aria-label={t.townSearchLabel}
                  className="absolute z-40 mt-1 max-h-60 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xl dark:border-zinc-800 dark:bg-zinc-950"
                >
                  {placeResults.map((place, idx) => (
                    <li key={`${place.label}-${place.latitude}-${idx}`}>
                      <button
                        type="button"
                        role="option"
                        onClick={() => handleSelectPhotonPlace(place)}
                        className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-xs transition hover:bg-indigo-50 dark:hover:bg-zinc-900"
                      >
                        <div className="flex items-center gap-2">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                          <span className="font-semibold text-slate-900 dark:text-zinc-100">
                            {place.village}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                          {place.district}, {place.state}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {noSearchResults && !searchingPlaces && searchQuery.trim().length >= 2 && (
                <p className="mt-1 text-[11px] text-amber-600 dark:text-amber-400">
                  {t.noPlacesFound}
                </p>
              )}

              {locationError && (
                <p
                  role="alert"
                  data-testid="location-error"
                  className="mt-1 text-[11px] font-medium text-rose-500"
                >
                  {t.errorUnverifiedLocation}
                </p>
              )}
            </div>

            {/* 6-Digit Indian PIN Code Box */}
            <div className="lg:col-span-4">
              <label
                htmlFor="indiaPincode"
                className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-zinc-400"
              >
                <Hash className="h-3 w-3 text-indigo-500" />
                {t.pincodeLabel}
              </label>
              <div className="relative">
                <input
                  id="indiaPincode"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder={t.pincodePlaceholder}
                  value={input.pincode}
                  onChange={(e) => handlePinChange(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                />
                {pinLoading && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-cyan-500">
                    {t.pincodeChecking}
                  </span>
                )}
              </div>
              {pinError && (
                <p className="mt-1 text-[11px] text-rose-500">{t.pincodeInvalid}</p>
              )}
            </div>
          </div>

          {/* Verified Village / District / State Breakdown Chips */}
          {isLocationVerified && (
            <div
              data-testid="verified-location-details"
              className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-200/70 pt-3 text-xs dark:border-zinc-800/80"
            >
              {input.village && (
                <span className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 font-medium text-emerald-700 dark:text-emerald-300">
                  {input.village}
                </span>
              )}
              {input.district && (
                <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-slate-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
                  {input.district}
                </span>
              )}
              {input.state && (
                <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-slate-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
                  {input.state}
                </span>
              )}

              {pinVillages.length > 1 && (
                <select
                  aria-label={t.pinVillagesLabel}
                  value={input.village}
                  onChange={(e) => handleSelectPinVillage(e.target.value)}
                  className="ml-auto rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-800 outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
                >
                  {pinVillages.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}
        </div>

        {/* Row 4: Strict Venue Area Verification + Capacity Checker + Animated Submit */}
        <div className="space-y-3">
          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="venueArea"
                  className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-zinc-400"
                >
                  <Maximize2 className="h-3.5 w-3.5 text-indigo-500" />
                  {t.venueAreaLabel}
                </label>
                {isAreaValid && (
                  <span
                    data-testid="area-verified-badge"
                    className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300"
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    ✓ {t.areaVerifiedBadge}
                  </span>
                )}
              </div>

              <div className="inline-flex rounded-md border border-slate-200 bg-slate-100 p-0.5 dark:border-zinc-800 dark:bg-zinc-900">
                {(['sqft', 'sqm'] as AreaUnit[]).map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => handleUnitToggle(unit)}
                    className={`rounded px-2 py-0.5 text-[10px] font-semibold transition ${
                      input.areaUnit === unit
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-zinc-800 dark:text-zinc-100'
                        : 'text-slate-500 hover:text-slate-700 dark:text-zinc-400'
                    }`}
                  >
                    {unit === 'sqft' ? t.unitSqFt : t.unitSqM}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12 sm:items-start">
              <div className="sm:col-span-4">
                <input
                  id="venueArea"
                  type="number"
                  step={50}
                  required
                  value={areaText}
                  onChange={(e) => handleAreaTextChange(e.target.value)}
                  className={`w-full rounded-xl border bg-slate-50/70 px-3 py-2 font-mono text-sm text-slate-900 outline-none transition focus:bg-white dark:bg-zinc-900 dark:text-zinc-100 dark:focus:bg-zinc-950 ${
                    areaError
                      ? 'border-rose-500 ring-2 ring-rose-500/25 dark:border-rose-500'
                      : 'border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800'
                  }`}
                />
                {areaError && (
                  <p
                    role="alert"
                    data-testid="area-error"
                    className="mt-1 text-[11px] font-medium text-rose-500"
                  >
                    {t.errorInvalidArea}
                  </p>
                )}
              </div>

              {isAreaValid && (
                <div className="space-y-1 sm:col-span-8" data-testid="capacity-helper">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700 dark:bg-zinc-900 dark:text-zinc-300">
                      {t.seatedCapLabel}:{' '}
                      <strong className="font-mono">~{capacity.seatedCapacity}</strong>{' '}
                      {t.peopleUnit}
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700 dark:bg-zinc-900 dark:text-zinc-300">
                      {t.standingCapLabel}:{' '}
                      <strong className="font-mono">~{capacity.standingCapacity}</strong>{' '}
                      {t.peopleUnit}
                    </span>
                  </div>

                  {capacity.isOverStanding ? (
                    <div className="flex items-start gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/10 px-2 py-1 text-[11px] font-medium text-rose-600 dark:text-rose-300">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>
                        {t.overcrowdingShortWarning(
                          capacity.standingCapacity,
                          input.guests
                        )}
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 text-[11px] text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {t.comfortableFitNote(
                          capacity.seatedCapacity,
                          capacity.standingCapacity
                        )}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <motion.button
            type="submit"
            disabled={isRunning}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-500 to-cyan-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/30 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-65"
          >
            <Sparkles className="h-4 w-4" />
            <Play className="h-3.5 w-3.5 fill-current" />
            {isRunning ? t.agentsWorking : t.runAgentTrio}
          </motion.button>
        </div>
      </form>
    </section>
  );
}
