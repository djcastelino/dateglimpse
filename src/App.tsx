import {lazy, Suspense, useEffect, useMemo, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Cake,
  Calendar,
  Check,
  Clock,
  Download,
  ExternalLink,
  Lock,
  MapPin,
  Share2,
  Shuffle,
} from 'lucide-react';
import {
  BirthdayPreference,
  DateEventItem,
  GlimpseClip,
  LensCategory,
} from './types';
import {
  CURATED_EVENTS,
  daysUntilDate,
  FEATURED_CLIPS,
  fetchCuratedThumbnails,
  fetchRemoteCatalog,
  fetchWikipediaOnThisDay,
  formatDateKey,
  formatReadableDate,
  getAdjacentDate,
  getBirthYearMilestone,
  getDayAccessStatus,
  getRandomOpenDateKey,
  LENS_CATEGORIES,
  parseDateKey,
  TODAY_DAY,
  TODAY_KEY,
  TODAY_MONTH,
} from './data/clips';
import {ReelPlayer} from './components/ReelPlayer';
import {BirthdayModal} from './components/BirthdayModal';
import {CalendarGrid} from './components/CalendarGrid';
import {SiteHeader} from './components/SiteHeader';
import {PlaygroundHubSection, RelatedPlaygroundStrip} from './components/RelatedPlaygroundStrip';
import {SandsOfTimeStage} from './components/SandsOfTimeStage';
import {navigate, useRoute} from './utils/router';
import {dateKeyToPath} from './utils/dateSlugs';

const ObjectsPage = lazy(() =>
  import('./pages/ObjectsPage').then((m) => ({default: m.ObjectsPage}))
);
const DispatchesPage = lazy(() =>
  import('./pages/DispatchesPage').then((m) => ({default: m.DispatchesPage}))
);
const RacesPage = lazy(() =>
  import('./pages/RacesPage').then((m) => ({default: m.RacesPage}))
);
const BlundersPage = lazy(() =>
  import('./pages/BlundersPage').then((m) => ({default: m.BlundersPage}))
);
const DailyChallengePage = lazy(() =>
  import('./pages/DailyChallengePage').then((m) => ({default: m.DailyChallengePage}))
);
const CapsulePage = lazy(() =>
  import('./pages/CapsulePage').then((m) => ({default: m.CapsulePage}))
);

const BIRTHDAY_STORAGE_KEY = 'dateglimpse.birthday.v1';
const SAVED_DATES_STORAGE_KEY = 'dateglimpse.savedDates.v1';

function loadBirthday(): BirthdayPreference | null {
  try {
    const raw = localStorage.getItem(BIRTHDAY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as BirthdayPreference;
    if (
      typeof parsed?.month === 'number' &&
      typeof parsed?.day === 'number'
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function loadSavedDates(): string[] {
  try {
    const raw = localStorage.getItem(SAVED_DATES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export default function App() {
  const route = useRoute();

  const [unlockedShareKey, setUnlockedShareKey] = useState<string | null>(() => {
    if (route.room === 'today' && route.slug && parseDateKey(route.slug)) {
      return route.slug;
    }
    const params = new URLSearchParams(window.location.search);
    const paramDate = params.get('date');
    return paramDate && parseDateKey(paramDate) ? paramDate : null;
  });

  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => {
    if (route.room === 'today' && route.slug && parseDateKey(route.slug)) {
      return route.slug;
    }
    const params = new URLSearchParams(window.location.search);
    const paramDate = params.get('date');
    if (paramDate && parseDateKey(paramDate)) return paramDate;
    return TODAY_KEY;
  });

  // Sync /on-this-day/[month-day] or ?date=MM-DD when navigating back from interactive rooms to Today
  useEffect(() => {
    if (route.room !== 'today') return;
    if (route.slug && parseDateKey(route.slug)) {
      setUnlockedShareKey(route.slug);
      setSelectedDateKey(route.slug);
      setActiveLens('All');
      return;
    }
    const params = new URLSearchParams(route.search);
    const paramDate = params.get('date');
    if (paramDate && parseDateKey(paramDate)) {
      setUnlockedShareKey(paramDate);
      setSelectedDateKey(paramDate);
      setActiveLens('All');
    }
  }, [route.room, route.slug, route.search]);

  const [birthday, setBirthday] = useState<BirthdayPreference | null>(loadBirthday);
  const [savedDates, setSavedDates] = useState<string[]>(loadSavedDates);
  const [isBirthdayOpen, setIsBirthdayOpen] = useState(false);
  const [activeLens, setActiveLens] = useState<LensCategory>('All');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [autoPlayNext, setAutoPlayNext] = useState(false);
  const [liveEvents, setLiveEvents] = useState<DateEventItem[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [eventsError, setEventsError] = useState(false);
  const [curatedThumbs, setCuratedThumbs] = useState<Record<string, string>>({});
  const [failedThumbIds, setFailedThumbIds] = useState<Record<string, boolean>>({});
  const [remoteClips, setRemoteClips] = useState<Record<string, GlimpseClip>>({});

  // Auto-load uploaded videos from Backblaze B2 / Cloudflare catalog.json
  useEffect(() => {
    const controller = new AbortController();
    fetchRemoteCatalog(controller.signal)
      .then((clips) => {
        if (Object.keys(clips).length > 0) {
          setRemoteClips(clips);
        }
      })
      .catch(() => {
        // Silently ignore if catalog.json is not yet reachable (e.g. CORS not added yet)
      });
    return () => controller.abort();
  }, []);

  const allClips = useMemo(
    () => ({...FEATURED_CLIPS, ...remoteClips}),
    [remoteClips]
  );

  const parsed = useMemo(
    () => parseDateKey(selectedDateKey) ?? {month: 12, day: 19},
    [selectedDateKey]
  );

  const accessStatus = getDayAccessStatus(
    parsed.month,
    parsed.day,
    birthday,
    unlockedShareKey,
    remoteClips
  );

  const activeClip = allClips[selectedDateKey] ?? null;
  const readableDate = formatReadableDate(parsed.month, parsed.day);
  const isSaved = savedDates.includes(selectedDateKey);

  // Persist birthday & saved dates locally
  useEffect(() => {
    try {
      if (birthday) {
        localStorage.setItem(BIRTHDAY_STORAGE_KEY, JSON.stringify(birthday));
      } else {
        localStorage.removeItem(BIRTHDAY_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota issues
    }
  }, [birthday]);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_DATES_STORAGE_KEY, JSON.stringify(savedDates));
    } catch {
      // Ignore storage quota issues
    }
  }, [savedDates]);

  // Load verified Wikipedia On This Day entries for non-featured open dates,
  // and live Wikimedia archival thumbnails for curated prototype dates.
  useEffect(() => {
    const curated = CURATED_EVENTS[selectedDateKey];
    if (curated) {
      setLiveEvents([]);
      setLoadingEvents(false);
      setEventsError(false);
      const controller = new AbortController();
      fetchCuratedThumbnails(curated, controller.signal).then((thumbs) => {
        if (Object.keys(thumbs).length > 0) {
          setCuratedThumbs((prev) => ({...prev, ...thumbs}));
        }
      });
      return () => controller.abort();
    }

    if (accessStatus === 'locked') {
      setLiveEvents([]);
      setLoadingEvents(false);
      setEventsError(false);
      return;
    }

    const controller = new AbortController();
    setLoadingEvents(true);
    setEventsError(false);

    fetchWikipediaOnThisDay(parsed.month, parsed.day, controller.signal)
      .then((items) => {
        setLiveEvents(items);
        setLoadingEvents(false);
      })
      .catch((err) => {
        if ((err as Error)?.name === 'AbortError') return;
        setEventsError(true);
        setLoadingEvents(false);
      });

    return () => controller.abort();
  }, [selectedDateKey, parsed.month, parsed.day, accessStatus]);

  const dateEvents = useMemo(() => {
    const curated = CURATED_EVENTS[selectedDateKey];
    if (curated) {
      return curated.map((item) => ({
        ...item,
        thumbnailUrl: curatedThumbs[item.id] ?? item.thumbnailUrl,
      }));
    }
    return liveEvents;
  }, [selectedDateKey, curatedThumbs, liveEvents]);
  const filteredEvents = useMemo(() => {
    if (activeLens === 'All') return dateEvents;
    return dateEvents.filter((item) => item.category === activeLens);
  }, [dateEvents, activeLens]);

  const birthYearMilestone = useMemo(() => {
    if (!birthday?.birthYear) return null;
    return getBirthYearMilestone(birthday.birthYear);
  }, [birthday?.birthYear]);

  const navigateToDate = (key: string, shouldAutoPlay = false) => {
    setSelectedDateKey(key);
    setAutoPlayNext(shouldAutoPlay);
    setActiveLens('All');
    if (window.scrollY > 360) {
      window.scrollTo({top: 0, behavior: 'smooth'});
    }
  };

  const handleSaveBirthday = (pref: BirthdayPreference) => {
    setBirthday(pref);
    const key = formatDateKey(pref.month, pref.day);
    setUnlockedShareKey(key);
    if (route.room !== 'today') {
      navigate(dateKeyToPath(key));
    } else {
      navigateToDate(key, Boolean(allClips[key]));
    }
  };

  const handleUnlockAsBirthday = () => {
    handleSaveBirthday({
      month: parsed.month,
      day: parsed.day,
      birthYear: birthday?.birthYear,
    });
  };

  const handleToggleSave = () => {
    setSavedDates((prev) =>
      prev.includes(selectedDateKey)
        ? prev.filter((k) => k !== selectedDateKey)
        : [...prev, selectedDateKey]
    );
  };

  const handleShareDate = async () => {
    const shareUrl = `${window.location.origin}${dateKeyToPath(selectedDateKey)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // Fallback ignored if clipboard blocked inside sandbox iframe
    }
    setCopiedKey(selectedDateKey);
    window.setTimeout(() => setCopiedKey(null), 2200);
  };

  const handleRandomDay = () => {
    navigateToDate(getRandomOpenDateKey(), false);
  };

  const handleDownloadScene = async (url: string, filename: string) => {
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    } catch {
      // Fallback: anchor download
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
    }
  };

  const leadArchiveItem =
    !activeClip && accessStatus !== 'locked' && dateEvents.length > 0
      ? dateEvents[0]
      : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#faf9f7] text-[#141413]">
      <SiteHeader
        activeRoom={route.room}
        onLogoClick={() => {
          navigate('/');
          navigateToDate(TODAY_KEY, false);
        }}
      />

      <main id="top" className="flex-1">
        <Suspense
          fallback={
            <div className="max-w-[1200px] mx-auto px-5 py-24 text-center font-mono text-xs uppercase tracking-widest text-[#78716c]">
              Loading archive…
            </div>
          }
        >
          {route.room === 'capsule' && <CapsulePage slug={route.slug} />}
          {route.room === 'objects' && <ObjectsPage slug={route.slug} />}
          {route.room === 'dispatches' && <DispatchesPage slug={route.slug} />}
          {route.room === 'races' && <RacesPage slug={route.slug} />}
          {route.room === 'blunders' && <BlundersPage slug={route.slug} />}
          {route.room === 'daily' && <DailyChallengePage />}
        </Suspense>
        {route.room === 'today' && (
          <>
        {/* Signature 3D Sands of Time Interactive Timeline */}
        <SandsOfTimeStage />

        {/* Hero Stage */}
        <section
          id="stage"
          className="max-w-[1200px] mx-auto px-5 sm:px-8 pt-8 pb-16 lg:pt-12 lg:pb-20"
        >
          {/* On This Day label + Prev/Next/Random utility bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-8 border-b border-[#e6e3dd]">
            <div className="flex flex-wrap items-center gap-3">
              <p className="font-mono text-xs uppercase tracking-wider text-[#78716c]">
                On This Day · <span className="text-[#141413] font-medium">{readableDate}</span>
              </p>
              {selectedDateKey !== TODAY_KEY && (
                <button
                  type="button"
                  onClick={() => navigateToDate(TODAY_KEY, false)}
                  className="text-xs font-medium text-[#1e3a8a] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
                >
                  Jump to today
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  navigateToDate(getAdjacentDate(parsed.month, parsed.day, -1), false)
                }
                aria-label="Previous day"
                className="h-9 px-3 rounded-lg border border-[#e6e3dd] bg-white text-xs font-medium text-[#292524] hover:border-[#c8c4bc] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Prev
              </button>
              <button
                type="button"
                onClick={() =>
                  navigateToDate(getAdjacentDate(parsed.month, parsed.day, 1), false)
                }
                aria-label="Next day"
                className="h-9 px-3 rounded-lg border border-[#e6e3dd] bg-white text-xs font-medium text-[#292524] hover:border-[#c8c4bc] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                Next
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleRandomDay}
                className="h-9 px-3 rounded-lg border border-[#e6e3dd] bg-white text-xs font-medium text-[#292524] hover:border-[#c8c4bc] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Shuffle className="w-3.5 h-3.5" />
                Random day
              </button>
              <button
                type="button"
                onClick={() => setIsBirthdayOpen(true)}
                title="See what happened in history on your birthday — zero login"
                className={`h-9 px-3 rounded-lg border text-xs font-medium transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  birthday
                    ? 'border-[#8e6134] bg-[#f6f2ea] text-[#141413]'
                    : 'border-[#e6e3dd] bg-white text-[#292524] hover:border-[#8e6134]'
                }`}
              >
                <Cake className="w-3.5 h-3.5 text-[#8e6134]" />
                {birthday
                  ? formatReadableDate(birthday.month, birthday.day).replace(/(\w{3})\w+\s/, '$1 ')
                  : 'Your Birthday'}
              </button>
            </div>
          </div>

          {/* Balanced 2-Column Hero */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            {/* Left column: 9:16 Vertical Stage */}
            <div className="lg:col-span-5 flex justify-center lg:justify-start">
              {activeClip ? (
                <ReelPlayer clip={activeClip} autoPlayOnSwitch={autoPlayNext} />
              ) : accessStatus === 'locked' ? (
                <div className="w-full max-w-[360px] aspect-[9/16] rounded-2xl bg-[#141413] text-white p-8 flex flex-col justify-between shadow-[0_24px_60px_-20px_rgba(17,17,16,0.28)]">
                  <div className="flex items-center justify-between text-xs text-stone-400">
                    <span className="font-mono tabular-nums">{readableDate}</span>
                    <span className="inline-flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5" />
                      Upcoming
                    </span>
                  </div>

                  <div className="space-y-4">
                    <p className="font-serif text-4xl font-medium tracking-tight leading-[1.08]">
                      Premieres {readableDate}
                    </p>
                    <p className="text-sm leading-relaxed text-stone-300">
                      Drops in{' '}
                      <span className="font-mono tabular-nums text-white">
                        {daysUntilDate(parsed.month, parsed.day)}
                      </span>{' '}
                      {daysUntilDate(parsed.month, parsed.day) === 1 ? 'day' : 'days'}—completely
                      ad-free. If this is your birthday, you can unlock it right now.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleUnlockAsBirthday}
                    className="w-full py-3 px-4 rounded-lg bg-white text-[#141413] text-sm font-medium hover:bg-stone-100 transition-colors cursor-pointer"
                  >
                    Unlock as my birthday
                  </button>
                </div>
              ) : (
                <div className="w-full max-w-[360px] aspect-[9/16] rounded-2xl overflow-hidden bg-[#1a1917] text-white flex flex-col justify-between relative shadow-[0_24px_60px_-20px_rgba(17,17,16,0.28)]">
                  {leadArchiveItem?.thumbnailUrl &&
                    !failedThumbIds[leadArchiveItem.id] && (
                      <img
                        src={leadArchiveItem.thumbnailUrl}
                        alt={leadArchiveItem.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedThumbIds((prev) => ({
                            ...prev,
                            [leadArchiveItem.id]: true,
                          }))
                        }
                        className="absolute inset-0 w-full h-full object-cover opacity-55"
                      />
                    )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/45 to-black/65 pointer-events-none" />
                  <div className="relative z-10 p-6 flex items-center justify-between text-xs text-white/85">
                    <span className="font-mono tabular-nums">{readableDate}</span>
                    <span>Archive Preview</span>
                  </div>
                  <div className="relative z-10 p-6 space-y-3">
                    {loadingEvents ? (
                      <p className="font-serif text-2xl text-white/85">
                        Loading verified archive…
                      </p>
                    ) : leadArchiveItem ? (
                      <>
                        <p className="font-mono text-xs tabular-nums text-white/80">
                          {leadArchiveItem.year} · {leadArchiveItem.category}
                        </p>
                        <h3 className="font-serif text-2xl leading-snug text-white">
                          {leadArchiveItem.title}
                        </h3>
                        <p className="text-xs leading-relaxed text-white/80 line-clamp-4">
                          {leadArchiveItem.summary}
                        </p>
                      </>
                    ) : (
                      <p className="text-sm text-white/80">
                        Select Dec 19 or an uploaded day above to watch a video clip, or browse another date below.
                      </p>
                    )}
                    <p className="pt-2 border-t border-white/15 text-[11px] text-white/65">
                      Custom Flow MP4 not uploaded yet for {readableDate}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Right column: Clean Curatorial Story & Actions */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              {activeClip ? (
                <>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[#57534e]">
                    <span className="text-[#1e3a8a]">
                      {selectedDateKey === TODAY_KEY
                        ? 'Today’s glimpse'
                        : accessStatus === 'birthday'
                          ? 'Your birthday glimpse'
                          : 'Featured prototype reel'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {readableDate}, {activeClip.year}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{activeClip.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {activeClip.totalDurationSec}s
                    </span>
                  </div>

                  <h1 className="font-serif text-[clamp(2.1rem,4vw,3.35rem)] font-medium leading-[1.08] tracking-[-0.02em] text-[#141413]">
                    {activeClip.title}
                  </h1>

                  <p className="text-[16px] sm:text-[17px] leading-[1.68] text-[#44403c] max-w-[60ch]">
                    {activeClip.hook}
                  </p>

                  {/* Primary action row */}
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={handleShareDate}
                      className="h-11 px-5 rounded-lg bg-[#141413] text-white text-sm font-medium hover:bg-[#292524] transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {copiedKey === selectedDateKey ? (
                        <>
                          <Check className="w-4 h-4" />
                          Link copied
                        </>
                      ) : (
                        <>
                          <Share2 className="w-4 h-4" />
                          Share {readableDate}
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleToggleSave}
                      className={`h-11 px-4 rounded-lg border text-sm font-medium transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                        isSaved
                          ? 'border-[#1e3a8a] bg-[#1e3a8a]/8 text-[#1e3a8a]'
                          : 'border-[#d6d3cd] bg-white text-[#292524] hover:border-[#a8a29e]'
                      }`}
                    >
                      <Bookmark
                        className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`}
                      />
                      {isSaved ? 'Saved' : 'Save date'}
                    </button>

                    <a
                      href={activeClip.youtubeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="h-11 px-3 text-sm font-medium text-[#57534e] hover:text-[#141413] underline underline-offset-4 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                    >
                      YouTube
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <a
                      href={activeClip.tiktokUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="h-11 px-3 text-sm font-medium text-[#57534e] hover:text-[#141413] underline underline-offset-4 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                    >
                      TikTok
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>

                  {/* Museum-style accession metadata list */}
                  <dl className="mt-4 pt-6 border-t border-[#e6e3dd] grid grid-cols-1 sm:grid-cols-2 gap-y-5 gap-x-8">
                    <div>
                      <dt className="text-xs text-[#78716c]">Location</dt>
                      <dd className="mt-1 text-sm font-medium text-[#141413] flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#57534e] shrink-0" />
                        <span>{activeClip.location}</span>
                      </dd>
                      <dd className="mt-0.5 text-xs font-mono tabular-nums text-[#78716c]">
                        {activeClip.coordinates}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#78716c]">Archival source</dt>
                      <dd className="mt-1 text-sm font-medium text-[#141413]">
                        <a
                          href={activeClip.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="hover:text-[#1e3a8a] underline underline-offset-4 decoration-[#d6d3cd] hover:decoration-[#1e3a8a] inline-flex items-center gap-1"
                        >
                          {activeClip.sourceLabel}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </dd>
                      <dd className="mt-0.5 text-xs text-[#78716c]">
                        Zero ads · No account required
                      </dd>
                    </div>
                  </dl>

                  {activeClip.scenes.length > 0 && (
                    <div className="pt-4 border-t border-[#e6e3dd] flex flex-wrap items-center gap-2 text-xs text-[#57534e]">
                      <span className="font-medium text-[#141413] mr-1">
                        Save scenes for Colab:
                      </span>
                      {activeClip.scenes.map((scene, idx) => (
                        <button
                          key={scene.id}
                          type="button"
                          onClick={() =>
                            void handleDownloadScene(
                              scene.imageUrl,
                              `${activeClip.dateKey}-scene-${idx + 1}.jpg`
                            )
                          }
                          className="h-8 px-3 rounded-lg border border-[#d6d3cd] bg-white text-xs font-mono text-[#292524] hover:border-[#1e3a8a] hover:text-[#1e3a8a] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Download className="w-3 h-3" />
                          {idx + 1}.jpg
                        </button>
                      ))}
                    </div>
                  )}
                </>
              ) : accessStatus === 'locked' ? (
                <>
                  <div className="flex items-center gap-2 text-xs font-medium text-[#57534e]">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Scheduled daily release</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{readableDate}</span>
                  </div>
                  <h1 className="font-serif text-[clamp(2.1rem,4vw,3.35rem)] font-medium leading-[1.08] tracking-[-0.02em] text-[#141413]">
                    {readableDate} hasn’t premiered yet.
                  </h1>
                  <p className="text-[16px] leading-[1.68] text-[#44403c] max-w-[58ch]">
                    DateGlimpse releases one new under-60-second story each day, while
                    keeping the entire past archive open. Is{' '}
                    <span className="font-medium text-[#141413]">{readableDate}</span>{' '}
                    your birthday? Unlock it immediately with one click.
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={handleUnlockAsBirthday}
                      className="h-11 px-5 rounded-lg bg-[#1e3a8a] text-white text-sm font-medium hover:bg-[#172e6e] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Unlock {readableDate} as my birthday
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateToDate(TODAY_KEY, false)}
                      className="h-11 px-4 rounded-lg border border-[#d6d3cd] bg-white text-sm font-medium text-[#292524] hover:border-[#a8a29e] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Back to today ({formatReadableDate(TODAY_MONTH, TODAY_DAY).replace(/(\w{3})\w+\s/, '$1 ')})
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#57534e]">
                    <span>
                      {accessStatus === 'birthday'
                        ? 'Your birthday archive'
                        : 'Open calendar archive'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{readableDate}</span>
                    {leadArchiveItem && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{leadArchiveItem.category}</span>
                      </>
                    )}
                  </div>
                  <h1 className="font-serif text-[clamp(2rem,3.8vw,3.1rem)] font-medium leading-[1.1] tracking-[-0.02em] text-[#141413]">
                    {loadingEvents
                      ? `Exploring ${readableDate}…`
                      : leadArchiveItem
                        ? leadArchiveItem.title
                        : `On ${readableDate} across the world`}
                  </h1>
                  <p className="text-[16px] leading-[1.68] text-[#44403c] max-w-[60ch]">
                    {loadingEvents
                      ? 'Pulling verified historical milestones for this date.'
                      : leadArchiveItem
                        ? leadArchiveItem.summary
                        : eventsError
                          ? 'Live archive lookup is unavailable right now. Jump back to Dec 19 to watch the featured clip.'
                          : 'Browse the moments below, or switch back to Dec 19 to watch the featured vertical clip.'}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => navigateToDate('12-19', true)}
                      className="h-11 px-5 rounded-lg bg-[#1e3a8a] text-white text-sm font-medium hover:bg-[#172e6e] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Watch Dec 19 clip
                    </button>
                    <button
                      type="button"
                      onClick={handleShareDate}
                      className="h-11 px-3 text-sm font-medium text-[#57534e] hover:text-[#141413] underline underline-offset-4 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {copiedKey === selectedDateKey ? (
                        <>
                          <Check className="w-4 h-4" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Share2 className="w-4 h-4" />
                          Share link
                        </>
                      )}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </section>

        {/* Cross-linked Interactive Rooms for this exact date */}
        <RelatedPlaygroundStrip dateKey={selectedDateKey} readableDate={readableDate} />

        {/* Birth-year highlight (appears only after the visitor enters a birth year) */}
        {birthYearMilestone && (
          <section className="max-w-[1200px] mx-auto px-5 sm:px-8 pb-12">
            <div className="bg-white border border-[#e6e3dd] rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-1.5 max-w-2xl">
                <p className="text-xs font-medium text-[#1e3a8a]">
                  From your birth year ·{' '}
                  <span className="font-mono tabular-nums">
                    {birthYearMilestone.year}
                  </span>{' '}
                  · {birthYearMilestone.category}
                </p>
                <h2 className="font-serif text-2xl font-medium text-[#141413]">
                  {birthYearMilestone.title}
                </h2>
                <p className="text-sm leading-relaxed text-[#57534e]">
                  {birthYearMilestone.summary}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsBirthdayOpen(true)}
                className="px-4 py-2.5 rounded-lg border border-[#d6d3cd] bg-[#faf9f7] text-sm font-medium text-[#292524] hover:border-[#a8a29e] transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start md:self-center"
              >
                Update birthday
              </button>
            </div>
          </section>
        )}

        {/* Category Lens Bar + "Also On This Date" Strip */}
        <section
          id="explore"
          className="border-t border-[#e6e3dd] bg-white py-16 lg:py-20"
        >
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-[#e6e3dd]">
              <div>
                <h2 className="font-serif text-3xl sm:text-[34px] font-medium tracking-tight text-[#141413]">
                  Also on {readableDate}
                </h2>
                <p className="mt-1.5 text-sm text-[#57534e]">
                  Switch lenses to explore history, geography, science, architecture, and everyday wonders on this date.
                </p>
              </div>

              <div
                className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5"
                role="tablist"
                aria-label="Category lenses"
              >
                {LENS_CATEGORIES.map((lens) => {
                  const active = activeLens === lens;
                  return (
                    <button
                      key={lens}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveLens(lens)}
                      className={`px-3.5 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#141413] text-white'
                          : 'text-[#57534e] hover:text-[#141413] hover:bg-[#f6f5f2]'
                      }`}
                    >
                      {lens}
                    </button>
                  );
                })}
              </div>
            </div>

            {accessStatus === 'locked' ? (
              <div className="py-12 text-center max-w-md mx-auto">
                <Lock className="w-5 h-5 mx-auto text-[#a8a29e] mb-3" />
                <p className="text-sm text-[#57534e]">
                  Stories for {readableDate} open on that day—or click{' '}
                  <button
                    type="button"
                    onClick={handleUnlockAsBirthday}
                    className="text-[#1e3a8a] font-medium underline underline-offset-4 cursor-pointer"
                  >
                    Unlock as my birthday
                  </button>{' '}
                  to read them now.
                </p>
              </div>
            ) : loadingEvents ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-8">
                {[0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="border border-[#e6e3dd] rounded-xl p-6 space-y-3 animate-pulse"
                  >
                    <div className="h-3 w-24 bg-[#efece6] rounded" />
                    <div className="h-5 w-4/5 bg-[#efece6] rounded" />
                    <div className="h-12 w-full bg-[#f6f5f2] rounded" />
                  </div>
                ))}
              </div>
            ) : filteredEvents.length === 0 ? (
              <div className="py-12 text-center max-w-md mx-auto">
                <p className="text-sm text-[#57534e]">
                  No {activeLens.toLowerCase()} entry listed yet for {readableDate}.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveLens('All')}
                  className="mt-3 text-sm font-medium text-[#1e3a8a] underline underline-offset-4 cursor-pointer"
                >
                  Show all lenses
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-8">
                {filteredEvents.map((item) => {
                  const hasPhoto = Boolean(item.thumbnailUrl && !failedThumbIds[item.id]);
                  return (
                    <article
                      key={item.id}
                      className="group flex flex-col h-full bg-[#faf9f7] border border-[#e6e3dd] rounded-xl overflow-hidden hover:border-[#c8c4bc] transition-colors"
                    >
                      <div className="relative aspect-[16/10] w-full bg-[#efece6] overflow-hidden border-b border-[#e6e3dd]">
                        {hasPhoto ? (
                          <img
                            src={item.thumbnailUrl}
                            alt={item.title}
                            loading="eager"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedThumbIds((prev) => ({
                                ...prev,
                                [item.id]: true,
                              }))
                            }
                            className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#f2efe9] to-[#e7e2d8]">
                            <span className="font-serif text-4xl font-medium tracking-tight text-[#141413]/75 tabular-nums">
                              {item.year}
                            </span>
                            <span className="mt-1 text-[11px] font-medium text-[#57534e]">
                              {item.category} · Archive
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col flex-1 p-6">
                        <div className="flex items-center gap-2 text-xs text-[#78716c]">
                          <span className="font-mono tabular-nums font-medium text-[#141413]">
                            {item.year}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{item.category}</span>
                        </div>

                        <h3 className="mt-2.5 font-serif text-xl font-medium leading-snug text-[#141413]">
                          {item.title}
                        </h3>

                        <p className="mt-2.5 text-sm leading-relaxed text-[#57534e] line-clamp-3 flex-1">
                          {item.summary}
                        </p>

                        <div className="mt-5 pt-4 border-t border-[#e6e3dd] flex items-center justify-between gap-3 text-xs text-[#78716c]">
                          <span className="truncate">{item.location ?? readableDate}</span>
                          {item.sourceUrl && (
                            <a
                              href={item.sourceUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="font-medium text-[#292524] hover:text-[#1e3a8a] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                            >
                              Source
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Hybrid 366-Day Calendar */}
        <section
          id="calendar"
          className="border-t border-[#e6e3dd] bg-[#faf9f7] py-16 lg:py-20"
        >
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h2 className="font-serif text-3xl sm:text-[34px] font-medium tracking-tight text-[#141413] flex items-center gap-3">
                  <Calendar className="w-6 h-6 text-[#1e3a8a] shrink-0 hidden sm:block" />
                  366-Day Calendar
                </h2>
                <p className="mt-1.5 text-sm text-[#57534e] max-w-xl">
                  Includes February 29. Past dates stay open anytime, future dates tease
                  their premiere, and your birthday unlocks on the spot.
                </p>
              </div>
              {birthday && (
                <button
                  type="button"
                  onClick={() =>
                    navigateToDate(
                      formatDateKey(birthday.month, birthday.day),
                      Boolean(allClips[formatDateKey(birthday.month, birthday.day)])
                    )
                  }
                  className="text-sm font-medium text-[#1e3a8a] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-end"
                >
                  Jump to my birthday ({formatReadableDate(birthday.month, birthday.day)})
                </button>
              )}
            </div>

            <CalendarGrid
              selectedDateKey={selectedDateKey}
              birthday={birthday}
              unlockedShareKey={unlockedShareKey}
              remoteClips={remoteClips}
              onSelectDate={(key) => navigateToDate(key, Boolean(allClips[key]))}
            />
          </div>
        </section>

        {/* Four Interactive Playground Rooms Hub */}
        <PlaygroundHubSection />

        {/* Quiet Editorial About Section */}
        <section
          id="about"
          className="border-t border-[#e6e3dd] bg-white py-16 lg:py-20"
        >
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8 grid grid-cols-1 md:grid-cols-3 gap-10">
            <div className="space-y-2.5">
              <h2 className="font-serif text-2xl font-medium text-[#141413]">
                Built to stay quiet
              </h2>
              <p className="text-sm leading-relaxed text-[#57534e]">
                DateGlimpse is 100% ad-free with no popups, no subscriptions, and no
                account wall. Open the page, watch today’s 60-second story, or explore
                four interactive history rooms offline.
              </p>
            </div>
            <div className="space-y-2.5">
              <h3 className="font-serif text-2xl font-medium text-[#141413]">
                Daily drop + birthday access
              </h3>
              <p className="text-sm leading-relaxed text-[#57534e]">
                Every past day stays open to explore. Upcoming dates display a gentle
                countdown—except when someone enters their birthday or opens a shared
                date link, which unlocks immediately.
              </p>
            </div>
            <div className="space-y-2.5">
              <h3 className="font-serif text-2xl font-medium text-[#141413]">
                All 366 days, zero API cost
              </h3>
              <p className="text-sm leading-relaxed text-[#57534e]">
                All 366 daily vertical stories stream smoothly via Backblaze B2 and
                Cloudflare, paired with static-JSON microhistory dominoes, verbatim
                primary-source dispatches, data races, and interactive blueprints.
              </p>
            </div>
          </div>
        </section>
          </>
        )}
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-[#e6e3dd] bg-[#faf9f7]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#57534e]">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-serif text-sm font-semibold text-[#141413]">
              DateGlimpse
            </span>
            <span aria-hidden="true">·</span>
            <span>Always ad-free</span>
            <span aria-hidden="true">·</span>
            <span>No sign-up</span>
            {savedDates.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {savedDates.length} saved
                </span>
              </>
            )}
          </div>
          <div className="flex items-center gap-6">
            <a
              href="https://youtube.com/@DateGlimpse"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#141413] transition-colors"
            >
              YouTube
            </a>
            <a
              href="https://tiktok.com/@dateglimpse"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#141413] transition-colors"
            >
              TikTok
            </a>
            <a
              href="https://glancepedia.com"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#141413] transition-colors"
            >
              Glancepedia
            </a>
          </div>
        </div>
      </footer>

      <BirthdayModal
        isOpen={isBirthdayOpen}
        initialBirthday={birthday}
        onClose={() => setIsBirthdayOpen(false)}
        onSave={handleSaveBirthday}
        onClear={() => setBirthday(null)}
      />
    </div>
  );
}
