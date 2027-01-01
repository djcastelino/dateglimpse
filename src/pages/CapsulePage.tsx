import {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  CloudRain,
  Copy,
  Download,
  ExternalLink,
  Headphones,
  Loader2,
  MapPin,
  Share2,
  Sparkles,
  Sun,
  Volume2,
  X,
} from 'lucide-react';
import capsuleCitiesData from '../data/capsuleCities.json';
import eraAudioData from '../data/eraAudio.json';
import {RoomSandBanner} from '../components/RoomSandBanner';
import {navigate} from '../utils/router';
import {dateKeyToPath, dateKeyToReadable} from '../utils/dateSlugs';
import {SITE, syncPageSeo} from '../utils/seo';
import {trackEvent} from '../utils/analytics';
import {
  CapsuleDate,
  formatCapsuleDateLong,
  getDayOfWeek,
  getDaysElapsedAndMilestone,
  getDecadeKey,
  getEraLabel,
  getMoonPhase,
  getTodayIsoLocal,
  parseCapsuleDate,
  readCapsuleCache,
  writeCapsuleCache,
} from '../utils/capsuleMath';
import {downloadCapsuleCardPng, renderCapsuleCardBlob} from '../utils/capsuleCard';

interface CityItem {
  name: string;
  country: string;
  lat: number;
  lon: number;
}

interface EraAudioClip {
  id: string;
  decade: string;
  title: string;
  year: number;
  context: string;
  sourceCredit: string;
  sourceUrl: string;
  audioUrl: string;
}

interface HistoryEvent {
  year: number | null;
  text: string;
  title: string | null;
  url: string | null;
  thumbnail: string | null;
}

interface HistoryPayload {
  month: string;
  day: string;
  targetYear: number | null;
  sameYearMilestone: HistoryEvent | null;
  events: HistoryEvent[];
  births: HistoryEvent[];
  sourceUrl: string;
}

interface WeatherPayload {
  available: boolean;
  reason?: string;
  message?: string;
  date?: string;
  highC?: number;
  lowC?: number;
  highF?: number;
  lowF?: number;
  precipMm?: number;
  condition?: 'Dry' | 'Light Rain' | 'Rainy';
  source?: string;
}

interface BookItem {
  title: string;
  author: string;
  year: number;
  coverUrl: string | null;
  openLibraryUrl: string;
}

interface BooksPayload {
  year: number;
  books: BookItem[];
}

const CITIES = capsuleCitiesData as CityItem[];
const ERA_AUDIO = eraAudioData as Record<string, EraAudioClip[]>;

const FEATURED_DATES = [
  {iso: '1969-07-20', label: 'Apollo 11 Moon Landing', year: '1969'},
  {iso: '1989-11-09', label: 'Fall of the Berlin Wall', year: '1989'},
  {iso: '1991-08-06', label: 'First Website Goes Live', year: '1991'},
  {iso: '1928-09-28', label: 'Penicillin Discovered', year: '1928'},
  {iso: '2007-06-29', label: 'First iPhone Released', year: '2007'},
];

const DEFAULT_ISO = '1969-07-20';

function MoonPhaseSvg({phaseRatio, size = 76}: {phaseRatio: number; size?: number}) {
  const cosP = Math.cos(phaseRatio * 2 * Math.PI);
  const isWaxing = phaseRatio <= 0.5;
  const rx = Math.max(0.5, Math.abs(cosP) * 34);
  const crescent = (isWaxing && phaseRatio < 0.25) || (!isWaxing && phaseRatio > 0.75);
  const clipId = `moon-clip-${Math.round(phaseRatio * 1000)}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <clipPath id={clipId}>
          <circle cx="40" cy="40" r="34" />
        </clipPath>
      </defs>
      <circle cx="40" cy="40" r="35" fill="#1b1f27" stroke="#daaf4c" strokeWidth="2.2" />
      <g clipPath={`url(#${clipId})`}>
        {isWaxing ? (
          <path d="M40 6 A34 34 0 0 1 40 74 Z" fill="#f5e7bf" />
        ) : (
          <path d="M40 6 A34 34 0 0 0 40 74 Z" fill="#f5e7bf" />
        )}
        <ellipse
          cx="40"
          cy="40"
          rx={rx}
          ry="34"
          fill={crescent ? '#1b1f27' : '#f5e7bf'}
        />
      </g>
    </svg>
  );
}

function CardSkeleton({rows = 3}: {rows?: number}) {
  return (
    <div className="space-y-3 animate-pulse" aria-hidden="true">
      {Array.from({length: rows}).map((_, idx) => (
        <div key={idx} className="space-y-1.5">
          <div className="h-3.5 w-24 rounded bg-[#e6e3dd]" />
          <div className="h-4 w-full rounded bg-[#efece6]" />
          <div className="h-4 w-4/5 rounded bg-[#efece6]" />
        </div>
      ))}
    </div>
  );
}

function BookCard({book}: {book: BookItem}) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(book.coverUrl) && !imgFailed;

  return (
    <a
      href={book.openLibraryUrl}
      target="_blank"
      rel="noreferrer"
      className="group flex flex-col gap-2.5 rounded-xl border border-[#e6e3dd] bg-[#faf9f7] p-3 hover:border-[#1e3a8a] transition-colors"
    >
      <div className="aspect-[2/3] w-full rounded-lg overflow-hidden bg-[#1e2430] border border-[#d6d3cd] flex items-center justify-center">
        {showImage ? (
          <img
            src={book.coverUrl!}
            alt={`Cover of ${book.title}`}
            loading="eager"
            decoding="async"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full p-3 flex flex-col justify-between bg-gradient-to-br from-[#23201c] via-[#342e25] to-[#1e3a8a] text-[#faf9f7]">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#daaf4c]">
              {book.year}
            </span>
            <p className="font-serif text-sm font-medium leading-snug line-clamp-4">
              {book.title}
            </p>
            <p className="text-[11px] text-[#d6d3cd] truncate">{book.author}</p>
          </div>
        )}
      </div>
      <div className="min-w-0">
        <h3 className="font-serif text-sm font-medium text-[#141413] leading-snug line-clamp-2 group-hover:text-[#1e3a8a] transition-colors">
          {book.title}
        </h3>
        <p className="mt-0.5 text-xs text-[#57534e] truncate">{book.author}</p>
      </div>
    </a>
  );
}

export function CapsulePage({slug}: {slug: string | null}) {
  const initialDate = useMemo(
    () => parseCapsuleDate(slug) ?? parseCapsuleDate(DEFAULT_ISO)!,
    [slug]
  );

  const [selectedIso, setSelectedIso] = useState<string>(initialDate.iso);
  const [dateInput, setDateInput] = useState<string>(initialDate.iso);
  const [cityQuery, setCityQuery] = useState('');
  const [cityOpen, setCityOpen] = useState(false);
  const [selectedCity, setSelectedCity] = useState<CityItem | null>(null);
  const [tempUnit, setTempUnit] = useState<'F' | 'C'>('F');

  const [historyData, setHistoryData] = useState<HistoryPayload | null>(null);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const [weatherData, setWeatherData] = useState<WeatherPayload | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);

  const [booksData, setBooksData] = useState<BooksPayload | null>(null);
  const [booksLoading, setBooksLoading] = useState(true);
  const [booksError, setBooksError] = useState<string | null>(null);

  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const cityBoxRef = useRef<HTMLDivElement | null>(null);
  const todayIso = useMemo(() => getTodayIsoLocal(), []);

  // Sync URL slug changes into local date state
  useEffect(() => {
    const parsed = parseCapsuleDate(slug);
    if (parsed && parsed.iso !== selectedIso) {
      setSelectedIso(parsed.iso);
      setDateInput(parsed.iso);
    }
  }, [slug]);

  const activeDate: CapsuleDate = useMemo(
    () => parseCapsuleDate(selectedIso) ?? parseCapsuleDate(DEFAULT_ISO)!,
    [selectedIso]
  );

  const longDate = useMemo(() => formatCapsuleDateLong(activeDate), [activeDate]);
  const dayOfWeek = useMemo(
    () => getDayOfWeek(activeDate.year, activeDate.month, activeDate.day),
    [activeDate]
  );
  const moon = useMemo(
    () => getMoonPhase(activeDate.year, activeDate.month, activeDate.day),
    [activeDate]
  );
  const milestone = useMemo(
    () => getDaysElapsedAndMilestone(activeDate.year, activeDate.month, activeDate.day),
    [activeDate]
  );
  const eraLabel = useMemo(() => getEraLabel(activeDate.year), [activeDate]);
  const decadeKey = useMemo(() => getDecadeKey(activeDate.year), [activeDate]);
  const audioClips = useMemo(
    () => ERA_AUDIO[decadeKey] ?? ERA_AUDIO['1960s'] ?? [],
    [decadeKey]
  );
  const readableShort = useMemo(() => dateKeyToReadable(activeDate.dateKey), [activeDate]);

  // Dynamic SEO metadata + BreadcrumbList JSON-LD
  useEffect(() => {
    const isDeepLink = Boolean(slug && parseCapsuleDate(slug));
    const canonical = isDeepLink ? `${SITE}/capsule/${activeDate.iso}` : `${SITE}/capsule`;
    syncPageSeo({
      title: isDeepLink
        ? `Date Time Capsule: ${longDate} — Moon Phase, History, Weather & Books | DateGlimpse`
        : 'Date Time Capsule — Moon Phase, Weather, History & Books for Any Date | DateGlimpse',
      description: `Open a free magazine-style Time Capsule for ${longDate}: born on a ${dayOfWeek}, ${moon.phaseName} (${moon.illuminationPct}% illuminated), historic headlines, NASA weather, books from ${activeDate.year}, and era audio.`,
      canonical,
    });

    const ldId = 'capsule-breadcrumb-ld';
    let script = document.getElementById(ldId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = ldId;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    const items = [
      {'@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/`},
      {'@type': 'ListItem', position: 2, name: 'Date Time Capsule', item: `${SITE}/capsule`},
    ];
    if (isDeepLink) {
      items.push({
        '@type': 'ListItem',
        position: 3,
        name: longDate,
        item: `${SITE}/capsule/${activeDate.iso}`,
      });
    }
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: items,
    });

    return () => {
      document.getElementById(ldId)?.remove();
    };
  }, [slug, activeDate.iso, activeDate.year, longDate, dayOfWeek, moon.phaseName, moon.illuminationPct]);

  // Close city dropdown on outside click
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (cityBoxRef.current && !cityBoxRef.current.contains(e.target as Node)) {
        setCityOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  // Filtered cities from local JSON (0ms, zero network calls)
  const filteredCities = useMemo(() => {
    const q = cityQuery.trim().toLowerCase();
    if (!q) return CITIES.slice(0, 8);
    return CITIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.country.toLowerCase().includes(q)
    ).slice(0, 10);
  }, [cityQuery]);

  // Card 2: Fetch "On This Day in History" (non-blocking, 24h localStorage cache)
  useEffect(() => {
    const mm = String(activeDate.month).padStart(2, '0');
    const dd = String(activeDate.day).padStart(2, '0');
    const cacheKey = `history.${activeDate.year}-${mm}-${dd}`;
    const cached = readCapsuleCache<HistoryPayload>(cacheKey);
    if (cached) {
      setHistoryData(cached);
      setHistoryError(null);
      setHistoryLoading(false);
      return;
    }

    const controller = new AbortController();
    setHistoryLoading(true);
    setHistoryError(null);

    fetch(`/api/capsule-history?month=${mm}&day=${dd}&year=${activeDate.year}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as HistoryPayload;
      })
      .then((json) => {
        writeCapsuleCache(cacheKey, json);
        setHistoryData(json);
        setHistoryLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        console.error('Capsule history load error:', err);
        setHistoryError('Historical headlines are temporarily unavailable. Try refreshing in a moment.');
        setHistoryLoading(false);
      });

    return () => controller.abort();
  }, [activeDate.year, activeDate.month, activeDate.day]);

  // Card 3: Fetch "What the Weather Was Like" (async non-blocking, 24h cache)
  useEffect(() => {
    if (!selectedCity) {
      setWeatherData(null);
      setWeatherLoading(false);
      return;
    }

    if (activeDate.iso < '1981-01-01') {
      setWeatherData({
        available: false,
        reason: 'pre_1981',
        message: 'NASA satellite weather records begin on January 1, 1981. Pick a date from 1981 onward to see historical temperatures and rainfall.',
      });
      setWeatherLoading(false);
      return;
    }

    const cacheKey = `weather.${activeDate.iso}.${selectedCity.lat}.${selectedCity.lon}`;
    const cached = readCapsuleCache<WeatherPayload>(cacheKey);
    if (cached) {
      setWeatherData(cached);
      setWeatherLoading(false);
      return;
    }

    const controller = new AbortController();
    setWeatherLoading(true);
    setWeatherData(null);

    fetch(
      `/api/capsule-weather?date=${activeDate.iso}&lat=${selectedCity.lat}&lon=${selectedCity.lon}`,
      {signal: controller.signal}
    )
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as WeatherPayload;
      })
      .then((json) => {
        if (json.available) {
          writeCapsuleCache(cacheKey, json);
        }
        setWeatherData(json);
        setWeatherLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        console.error('Capsule weather load error:', err);
        setWeatherData({
          available: false,
          reason: 'error',
          message: 'Could not reach NASA POWER right now. Everything else in your capsule is ready!',
        });
        setWeatherLoading(false);
      });

    return () => controller.abort();
  }, [activeDate.iso, selectedCity]);

  // Card 4: Fetch "Books Published That Year" (non-blocking, 24h cache)
  useEffect(() => {
    const cacheKey = `books.${activeDate.year}`;
    const cached = readCapsuleCache<BooksPayload>(cacheKey);
    if (cached) {
      setBooksData(cached);
      setBooksError(null);
      setBooksLoading(false);
      return;
    }

    const controller = new AbortController();
    setBooksLoading(true);
    setBooksError(null);

    fetch(`/api/capsule-books?year=${activeDate.year}`, {signal: controller.signal})
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as BooksPayload;
      })
      .then((json) => {
        writeCapsuleCache(cacheKey, json);
        setBooksData(json);
        setBooksLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        console.error('Capsule books load error:', err);
        setBooksError('Book catalog is temporarily busy. Please try again shortly.');
        setBooksLoading(false);
      });

    return () => controller.abort();
  }, [activeDate.year]);

  const applyDate = (iso: string, source: 'picker' | 'preset') => {
    const parsed = parseCapsuleDate(iso);
    if (!parsed) return;
    setSelectedIso(parsed.iso);
    setDateInput(parsed.iso);
    navigate(`/capsule/${parsed.iso}`, {preserveScroll: true});
    trackEvent('capsule_generated', {
      date: parsed.iso,
      year: parsed.year,
      hasCity: Boolean(selectedCity),
      source,
    });
  };

  const handlePreset = (iso: string, label: string) => {
    trackEvent('capsule_preset_clicked', {date: iso, label});
    applyDate(iso, 'preset');
  };

  const buildCardPayload = () => {
    const topEv = historyData?.sameYearMilestone ?? historyData?.events?.[0] ?? null;
    const weatherLine =
      weatherData?.available && selectedCity
        ? tempUnit === 'F'
          ? `High ${weatherData.highF}°F / Low ${weatherData.lowF}°F · ${weatherData.condition}`
          : `High ${weatherData.highC}°C / Low ${weatherData.lowC}°C · ${weatherData.condition}`
        : null;
    const book = booksData?.books?.[0] ?? null;

    return {
      isoDate: activeDate.iso,
      longDate,
      dayOfWeek,
      eraLabel,
      moon,
      daysElapsed: milestone.daysElapsed,
      topEvent: topEv?.text ?? null,
      topEventYear: topEv?.year ?? null,
      weatherLine,
      cityLabel: selectedCity ? `${selectedCity.name}, ${selectedCity.country}` : null,
      notableBook: book?.title ?? null,
      notableBookAuthor: book?.author ?? null,
    };
  };

  const handleDownloadCard = async () => {
    setDownloading(true);
    try {
      const ok = await downloadCapsuleCardPng(buildCardPayload());
      if (ok) {
        trackEvent('capsule_card_downloaded', {date: activeDate.iso});
      }
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyLink = async () => {
    const shareUrl = `${window.location.origin}/capsule/${activeDate.iso}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // Clipboard fallback ignored
    }
    setCopied(true);
    trackEvent('capsule_link_copied', {date: activeDate.iso});
    window.setTimeout(() => setCopied(false), 2200);
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/capsule/${activeDate.iso}`;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        const blob = await renderCapsuleCardBlob(buildCardPayload());
        const file = blob
          ? new File([blob], `dateglimpse-capsule-${activeDate.iso}.png`, {type: 'image/png'})
          : null;
        if (file && navigator.canShare?.({files: [file]})) {
          await navigator.share({
            title: `Date Time Capsule: ${longDate}`,
            text: `Explore ${longDate} on DateGlimpse — born on a ${dayOfWeek}, ${moon.phaseName}.`,
            url: shareUrl,
            files: [file],
          });
          return;
        }
        await navigator.share({
          title: `Date Time Capsule: ${longDate}`,
          text: `Explore ${longDate} on DateGlimpse — ${moon.phaseName}, historic events, books & era audio.`,
          url: shareUrl,
        });
        return;
      } catch {
        // User canceled or unsupported; fall back to copy
      }
    }
    await handleCopyLink();
  };

  return (
    <>
      <RoomSandBanner
        kicker="Interactive Archive · Any Date Since 1800"
        title="Date Time Capsule"
        description="Pick any birthday, wedding, or historic milestone to uncover its exact moon phase, world headlines, satellite weather, bestselling books, and iconic sound of that era."
        accentClass="text-[#8e6134]"
        shapes={[
          {id: 'hourglass', label: 'Hourglass'},
          {id: 'sundial', label: 'Sundial'},
        ]}
      />

      <section className="max-w-[1200px] mx-auto px-5 sm:px-8 py-8 lg:py-10 space-y-6">
        {/* Interactive Picker Bar */}
        <div className="bg-white border border-[#e6e3dd] rounded-2xl p-5 sm:p-6 shadow-[0_8px_24px_-18px_rgba(20,20,19,0.2)] space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-4">
              <label
                htmlFor="capsule-date-input"
                className="block font-mono text-[11px] uppercase tracking-wider text-[#57534e] mb-1.5"
              >
                Select any date (1800 – Today)
              </label>
              <div className="flex gap-2">
                <input
                  id="capsule-date-input"
                  type="date"
                  min="1800-01-01"
                  max={todayIso}
                  value={dateInput}
                  onChange={(e) => {
                    setDateInput(e.target.value);
                    if (parseCapsuleDate(e.target.value)) {
                      applyDate(e.target.value, 'picker');
                    }
                  }}
                  className="flex-1 h-11 px-3.5 rounded-xl border border-[#d6d3cd] bg-[#faf9f7] text-sm text-[#141413] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]"
                />
                <button
                  type="button"
                  onClick={() => applyDate(dateInput, 'picker')}
                  className="h-11 px-4 rounded-xl bg-[#141413] text-white text-sm font-medium hover:bg-[#292524] transition-colors cursor-pointer shrink-0"
                >
                  Open
                </button>
              </div>
            </div>

            <div className="md:col-span-5 relative" ref={cityBoxRef}>
              <label
                htmlFor="capsule-city-input"
                className="block font-mono text-[11px] uppercase tracking-wider text-[#57534e] mb-1.5"
              >
                City for historical weather (optional, 1981+)
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-[#78716c] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="capsule-city-input"
                  type="text"
                  value={selectedCity ? `${selectedCity.name}, ${selectedCity.country}` : cityQuery}
                  onFocus={() => setCityOpen(true)}
                  onChange={(e) => {
                    setSelectedCity(null);
                    setCityQuery(e.target.value);
                    setCityOpen(true);
                  }}
                  placeholder="Search 269 world cities (e.g., New York, Tokyo)…"
                  className="w-full h-11 pl-10 pr-9 rounded-xl border border-[#d6d3cd] bg-[#faf9f7] text-sm text-[#141413] placeholder:text-[#78716c] focus:outline-none focus:ring-2 focus:ring-[#0f766e]"
                />
                {(selectedCity || cityQuery) && (
                  <button
                    type="button"
                    aria-label="Clear city"
                    onClick={() => {
                      setSelectedCity(null);
                      setCityQuery('');
                      setCityOpen(false);
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#78716c] hover:text-[#141413] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {cityOpen && (
                <ul
                  role="listbox"
                  className="absolute z-30 left-0 right-0 mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-[#d6d3cd] bg-white shadow-lg py-1"
                >
                  {filteredCities.length === 0 ? (
                    <li className="px-3.5 py-2.5 text-xs text-[#78716c]">
                      No matching city found.
                    </li>
                  ) : (
                    filteredCities.map((c) => (
                      <li key={`${c.name}-${c.country}`}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCity(c);
                            setCityQuery('');
                            setCityOpen(false);
                          }}
                          className="w-full text-left px-3.5 py-2 text-sm hover:bg-[#f6f4ef] flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <span className="font-medium text-[#141413]">{c.name}</span>
                          <span className="text-xs text-[#78716c]">{c.country}</span>
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              )}
            </div>

            <div className="md:col-span-3 flex items-center justify-start md:justify-end gap-2">
              <button
                type="button"
                onClick={handleDownloadCard}
                disabled={downloading}
                className="h-11 px-4 rounded-xl bg-[#1e3a8a] text-white text-sm font-medium hover:bg-[#172e6e] transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                Download Card
              </button>
            </div>
          </div>

          {/* 5 Featured Historic Date Pills */}
          <div className="pt-2 border-t border-[#efece6] flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#78716c] mr-1">
              Featured:
            </span>
            {FEATURED_DATES.map((preset) => {
              const active = activeDate.iso === preset.iso;
              return (
                <button
                  key={preset.iso}
                  type="button"
                  onClick={() => handlePreset(preset.iso, preset.label)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'border-[#141413] bg-[#141413] text-white'
                      : 'border-[#d6d3cd] bg-[#faf9f7] text-[#44403c] hover:border-[#8e6134] hover:text-[#141413]'
                  }`}
                >
                  <span className="font-mono mr-1.5 opacity-75">{preset.year}</span>
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Share Action Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-2">
            <span className="font-serif text-xl sm:text-2xl font-medium text-[#141413]">
              {longDate}
            </span>
            <span className="hidden sm:inline-block font-mono text-xs text-[#78716c]">
              · {dayOfWeek}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleShare}
              className="h-9 px-3.5 rounded-lg border border-[#d6d3cd] bg-white text-xs font-medium text-[#141413] hover:border-[#1e3a8a] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              Share
            </button>
            <button
              type="button"
              onClick={handleCopyLink}
              className="h-9 px-3.5 rounded-lg border border-[#d6d3cd] bg-white text-xs font-medium text-[#141413] hover:border-[#1e3a8a] inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#0f766e]" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied!' : 'Copy Link'}
            </button>
          </div>
        </div>

        {/* Magazine Grid (5 Non-Blocking Cards) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Card 1: Instant Date Snapshot (0ms, zero API) */}
          <article className="lg:col-span-7 bg-[#141413] text-[#faf9f7] rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6 border border-[#292524]">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#daaf4c]">
                  <Sparkles className="w-3.5 h-3.5" />
                  Instant Snapshot · {eraLabel}
                </span>
                <h2 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight">
                  It fell on a {dayOfWeek}
                </h2>
                <p className="text-sm text-[#d6d3cd]">
                  {milestone.isFuture
                    ? 'A date still ahead on the calendar.'
                    : `${milestone.daysElapsed.toLocaleString()} days ago today.`}
                </p>
              </div>
              <div className="flex flex-col items-center gap-1.5 shrink-0">
                <MoonPhaseSvg phaseRatio={moon.phaseRatio} size={76} />
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#daaf4c] text-center">
                  {moon.phaseName}
                </span>
                <span className="text-[11px] text-[#a8a29e]">
                  {moon.illuminationPct}% lit
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-white/10">
              <div className="rounded-xl bg-white/5 border border-white/10 p-3.5">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#a8a29e]">
                  Days Elapsed
                </span>
                <p className="mt-1 font-serif text-2xl text-white">
                  {milestone.daysElapsed.toLocaleString()}
                </p>
              </div>
              <div className="rounded-xl bg-white/5 border border-white/10 p-3.5">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#a8a29e]">
                  Next Fun Milestone
                </span>
                <p className="mt-1 text-sm font-medium text-white">
                  {milestone.nextMilestoneDays && milestone.nextMilestoneDate
                    ? `${milestone.nextMilestoneDays.toLocaleString()}th day · ${milestone.nextMilestoneDate}`
                    : 'Historic century milestone passed'}
                </p>
                {milestone.daysUntilMilestone !== null && (
                  <p className="text-[11px] text-[#daaf4c] mt-0.5">
                    in {milestone.daysUntilMilestone.toLocaleString()} days
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => navigate(dateKeyToPath(activeDate.dateKey))}
                className="h-9 px-3.5 rounded-lg bg-[#daaf4c] text-[#141413] text-xs font-semibold hover:bg-[#e5be65] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5" />
                Watch {readableShort} Video
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/daily')}
                className="h-9 px-3.5 rounded-lg bg-white/10 text-white text-xs font-medium hover:bg-white/20 transition-colors cursor-pointer"
              >
                Play 60s Daily Quiz
              </button>
            </div>
          </article>

          {/* Card 3: Historical Weather (Async NASA POWER, non-blocking) */}
          <article className="lg:col-span-5 bg-white border border-[#e6e3dd] rounded-2xl p-6 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#0f766e]">
                  Card 03 · Satellite Weather
                </p>
                <h2 className="mt-1 font-serif text-2xl font-medium text-[#141413]">
                  What the weather was like
                </h2>
              </div>
              {weatherData?.available && (
                <div className="inline-flex rounded-lg border border-[#d6d3cd] bg-[#faf9f7] p-0.5 text-xs font-mono shrink-0">
                  {(['F', 'C'] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setTempUnit(u)}
                      className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                        tempUnit === u ? 'bg-[#141413] text-white' : 'text-[#57534e]'
                      }`}
                    >
                      °{u}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {!selectedCity ? (
              <div className="flex-1 rounded-xl border border-dashed border-[#d6d3cd] bg-[#faf9f7] p-5 flex flex-col items-center justify-center text-center gap-2">
                <Sun className="w-7 h-7 text-[#b45309]" />
                <p className="text-sm font-medium text-[#141413]">
                  Add a city above for historical weather
                </p>
                <p className="text-xs text-[#57534e] max-w-[34ch]">
                  Powered by keyless NASA POWER satellite records from January 1, 1981 onward.
                </p>
                <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                  {['New York', 'London', 'Tokyo'].map((cityName) => {
                    const match = CITIES.find((c) => c.name === cityName);
                    if (!match) return null;
                    return (
                      <button
                        key={cityName}
                        type="button"
                        onClick={() => setSelectedCity(match)}
                        className="px-2.5 py-1 rounded-md border border-[#d6d3cd] bg-white text-xs text-[#1e3a8a] hover:border-[#1e3a8a] cursor-pointer"
                      >
                        {cityName}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : weatherLoading ? (
              <div className="flex-1 flex flex-col justify-center">
                <CardSkeleton rows={3} />
                <p className="mt-3 text-xs text-[#78716c]">
                  Fetching NASA POWER satellite readings for {selectedCity.name}…
                </p>
              </div>
            ) : weatherData?.available ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-xs text-[#57534e]">
                  <MapPin className="w-3.5 h-3.5 text-[#0f766e]" />
                  <span>
                    {selectedCity.name}, {selectedCity.country}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-[#faf9f7] border border-[#e6e3dd] p-4">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#78716c]">
                      High
                    </span>
                    <p className="mt-1 font-serif text-3xl font-medium text-[#b45309]">
                      {tempUnit === 'F' ? `${weatherData.highF}°F` : `${weatherData.highC}°C`}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#faf9f7] border border-[#e6e3dd] p-4">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#78716c]">
                      Low
                    </span>
                    <p className="mt-1 font-serif text-3xl font-medium text-[#1e3a8a]">
                      {tempUnit === 'F' ? `${weatherData.lowF}°F` : `${weatherData.lowC}°C`}
                    </p>
                  </div>
                </div>
                <div className="rounded-xl bg-[#f0f7f6] border border-[#cce4e0] p-3.5 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-sm font-medium text-[#0f766e]">
                    {weatherData.condition === 'Dry' ? (
                      <Sun className="w-4 h-4" />
                    ) : (
                      <CloudRain className="w-4 h-4" />
                    )}
                    {weatherData.condition}
                  </span>
                  <span className="font-mono text-xs text-[#44403c]">
                    {weatherData.precipMm} mm precip
                  </span>
                </div>
                <p className="text-[11px] text-[#78716c]">Source: {weatherData.source}</p>
              </div>
            ) : (
              <div className="flex-1 rounded-xl bg-[#faf9f7] border border-[#e6e3dd] p-5 flex flex-col justify-center gap-1.5">
                <p className="text-sm font-medium text-[#141413]">
                  Weather unavailable for {selectedCity.name} on {activeDate.iso}
                </p>
                <p className="text-xs leading-relaxed text-[#57534e]">
                  {weatherData?.message ?? 'NASA POWER records cover January 1, 1981 up to ~7 days ago.'}
                </p>
              </div>
            )}
          </article>

          {/* Card 2: On This Day in History */}
          <article className="lg:col-span-7 bg-white border border-[#e6e3dd] rounded-2xl p-6 sm:p-7 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#1e3a8a]">
                  Card 02 · {readableShort} Archive
                </p>
                <h2 className="mt-1 font-serif text-2xl font-medium text-[#141413]">
                  On this day in history
                </h2>
              </div>
              {historyData?.sourceUrl && (
                <a
                  href={historyData.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-[#57534e] hover:text-[#1e3a8a] inline-flex items-center gap-1 shrink-0"
                >
                  Wikipedia
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            {historyLoading ? (
              <CardSkeleton rows={4} />
            ) : historyError ? (
              <div className="rounded-xl bg-[#faf9f7] border border-[#e6e3dd] p-4 text-sm text-[#57534e]">
                {historyError}
              </div>
            ) : (
              <div className="space-y-5">
                {historyData?.sameYearMilestone && (
                  <div className="rounded-xl bg-[#fdf8ea] border border-[#e6cf8e] p-4 space-y-1.5">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#8e6134] font-semibold">
                      Same-Year Milestone · {historyData.sameYearMilestone.year}
                    </span>
                    <p className="font-serif text-lg font-medium text-[#141413] leading-snug">
                      {historyData.sameYearMilestone.text}
                    </p>
                    {historyData.sameYearMilestone.url && (
                      <a
                        href={historyData.sameYearMilestone.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#1e3a8a] hover:underline underline-offset-4"
                      >
                        Read full entry
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}

                <ul className="divide-y divide-[#efece6]">
                  {(historyData?.events ?? []).map((ev, idx) => (
                    <li key={`${ev.year}-${idx}`} className="py-3 flex gap-3.5 items-start">
                      <span className="font-mono text-xs font-semibold text-[#1e3a8a] w-12 shrink-0 pt-0.5">
                        {ev.year ?? '—'}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm leading-relaxed text-[#292524]">{ev.text}</p>
                        {ev.url && (
                          <a
                            href={ev.url}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-1 inline-flex items-center gap-1 text-xs text-[#57534e] hover:text-[#1e3a8a]"
                          >
                            {ev.title || 'Source'}
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>

                {(historyData?.births?.length ?? 0) > 0 && (
                  <div className="pt-3 border-t border-[#efece6] space-y-2.5">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#78716c]">
                      Notable Births on {readableShort}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {historyData!.births.map((b, idx) => (
                        <div
                          key={`${b.year}-${idx}`}
                          className="rounded-lg bg-[#faf9f7] border border-[#e6e3dd] px-3.5 py-2.5 text-xs text-[#44403c]"
                        >
                          <span className="font-mono font-semibold text-[#8e6134] mr-1.5">
                            {b.year}
                          </span>
                          {b.text}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </article>

          {/* Card 5: Sound of That Era (Pre-curated public-domain audio) */}
          <article className="lg:col-span-5 bg-white border border-[#e6e3dd] rounded-2xl p-6 space-y-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#7e22ce] inline-flex items-center gap-1.5">
                <Headphones className="w-3.5 h-3.5" />
                Card 05 · {decadeKey === 'pre-1920s' ? 'Early Recordings' : `${decadeKey} Sound Archive`}
              </p>
              <h2 className="mt-1 font-serif text-2xl font-medium text-[#141413]">
                Sound of that era
              </h2>
            </div>

            <div className="space-y-3.5">
              {audioClips.map((clip) => (
                <div
                  key={clip.id}
                  className="rounded-xl bg-[#faf9f7] border border-[#e6e3dd] p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#8e6134]">
                        {clip.year} · Public Domain
                      </span>
                      <h3 className="font-serif text-base font-medium text-[#141413] leading-snug">
                        {clip.title}
                      </h3>
                    </div>
                    <Volume2 className="w-4 h-4 text-[#7e22ce] shrink-0 mt-1" />
                  </div>
                  <p className="text-xs leading-relaxed text-[#57534e]">{clip.context}</p>
                  <audio
                    controls
                    preload="none"
                    className="w-full h-10"
                    onPlay={() =>
                      trackEvent('capsule_audio_played', {
                        decade: clip.decade,
                        clipId: clip.id,
                        date: activeDate.iso,
                      })
                    }
                  >
                    <source src={clip.audioUrl} type="audio/mpeg" />
                    Your browser does not support audio playback.
                  </audio>
                  <a
                    href={clip.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-[#78716c] hover:text-[#1e3a8a]"
                  >
                    {clip.sourceCredit}
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                </div>
              ))}
            </div>
          </article>

          {/* Card 4: Books Published That Year */}
          <article className="lg:col-span-12 bg-white border border-[#e6e3dd] rounded-2xl p-6 sm:p-7 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#9a3412] inline-flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" />
                  Card 04 · Open Library
                </p>
                <h2 className="mt-1 font-serif text-2xl font-medium text-[#141413]">
                  Books published in {activeDate.year}
                </h2>
              </div>
              <a
                href={`https://openlibrary.org/search?q=first_publish_year%3A${activeDate.year}`}
                target="_blank"
                rel="noreferrer"
                className="text-xs text-[#57534e] hover:text-[#1e3a8a] inline-flex items-center gap-1 shrink-0"
              >
                Open Library
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            {booksLoading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                {Array.from({length: 6}).map((_, idx) => (
                  <div
                    key={idx}
                    className="aspect-[2/3] rounded-xl bg-[#efece6] animate-pulse"
                    aria-hidden="true"
                  />
                ))}
              </div>
            ) : booksError ? (
              <div className="rounded-xl bg-[#faf9f7] border border-[#e6e3dd] p-4 text-sm text-[#57534e]">
                {booksError}
              </div>
            ) : (booksData?.books?.length ?? 0) === 0 ? (
              <div className="rounded-xl bg-[#faf9f7] border border-[#e6e3dd] p-4 text-sm text-[#57534e]">
                No cataloged editions returned for {activeDate.year}.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                {booksData!.books.map((book) => (
                  <BookCard key={`${book.openLibraryUrl}-${book.title}`} book={book} />
                ))}
              </div>
            )}
          </article>
        </div>
      </section>
    </>
  );
}
