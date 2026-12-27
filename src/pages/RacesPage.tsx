import {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Calendar,
  Pause,
  Play,
  RotateCcw,
  Search,
} from 'lucide-react';
import racesData from '../data/races.json';
import {HistoricalRace, RaceEntry} from '../types/playground';
import {navigate} from '../utils/router';
import {dateKeyToPath} from '../utils/dateSlugs';
import {SITE, syncPageSeo} from '../utils/seo';
import {formatReadableDate, parseDateKey} from '../data/clips';
import {trackEvent} from '../utils/analytics';
import {RoomSandBanner} from '../components/RoomSandBanner';

const RACES = racesData as HistoricalRace[];

function formatYear(year: number): string {
  const y = Math.round(year);
  if (y < 0) return `${Math.abs(y)} BCE`;
  return String(y);
}

function formatValue(val: number, unitShort: string): string {
  if (unitShort === '%') return `${val.toFixed(val >= 10 ? 0 : 1)}%`;
  if (unitShort === 'M') return val < 1 ? `${Math.round(val * 1000)}k` : `${val.toFixed(1)}M`;
  return `${Math.round(val).toLocaleString()}${unitShort}`;
}

export function RacesPage({slug}: {slug: string | null}) {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('All');

  const active = slug ? RACES.find((r) => r.slug === slug) ?? null : null;

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(RACES.map((r) => r.category || 'World')))],
    []
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return RACES.filter((r) => {
      const c = r.category || 'World';
      if (cat !== 'All' && c !== cat) return false;
      if (!q) return true;
      return r.title.toLowerCase().includes(q) || r.subtitle.toLowerCase().includes(q);
    });
  }, [query, cat]);

  if (active) {
    return <RacePlayerView race={active} />;
  }

  return (
    <>
      <RoomSandBanner
        kicker={`Room 03 · Playable 60fps Historical Data Races · ${RACES.length} Races`}
        title="Rise & Fall Races"
        description="Scrub across millennia to watch cities, towers, empires, and human speed overtake one another. Tap any bar at any year to pause and uncover why it surged—or collapsed."
        accentClass="text-[#0f766e]"
        shapes={[
          {id: 'skyline', label: 'Rising Skyline'},
          {id: 'ziggurat', label: 'Ancient Ziggurat'},
        ]}
        rightSlot={
          <label className="relative block w-full">
            <Search className="w-4 h-4 text-[#78716c] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search races..."
              className="w-full h-11 pl-10 pr-4 rounded-xl border border-[#d6d3cd] bg-white text-sm text-[#141413] placeholder:text-[#78716c] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]"
            />
          </label>
        }
      />

      <section className="max-w-[1200px] mx-auto px-5 sm:px-8 py-8 lg:py-10">

      <div className="flex items-center justify-between gap-3 pb-6 mb-4 border-b border-[#e6e3dd]">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar min-w-0 flex-1">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                cat === c
                  ? 'bg-[#141413] text-white'
                  : 'bg-[#efece6] text-[#57534e] hover:text-[#141413]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <span className="text-xs font-mono text-[#78716c] whitespace-nowrap shrink-0">
          {filtered.length} shown
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((race) => {
          const last = race.frames[race.frames.length - 1];
          const leader = [...last.entries].sort((a, b) => b.value - a.value)[0];
          return (
            <button
              key={race.slug}
              type="button"
              onClick={() => navigate(`/races/${race.slug}`)}
              className="group text-left bg-white border border-[#e6e3dd] rounded-2xl p-7 hover:border-[#1e3a8a] hover:shadow-[0_16px_32px_-22px_rgba(30,58,138,0.3)] transition-all cursor-pointer flex flex-col h-full"
            >
              <div className="flex items-center justify-between gap-3 mb-4">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium px-2.5 py-1 rounded-md bg-[#f6f5f2] text-[#1e3a8a]">
                  <BarChart3 className="w-3.5 h-3.5" />
                  {formatYear(race.startYear)} – {formatYear(race.endYear)}
                </span>
                <span className="font-mono text-xs text-[#78716c]">
                  {race.frames.length} eras
                </span>
              </div>

              <h2 className="font-serif text-2xl sm:text-[26px] font-medium text-[#141413] group-hover:text-[#1e3a8a] transition-colors">
                {race.title}
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#57534e] flex-1">
                {race.subtitle}
              </p>

              {/* Mini Preview Bar */}
              <div className="mt-5 p-3 rounded-xl bg-[#faf9f7] border border-[#efece6] flex items-center justify-between gap-3 text-xs">
                <span className="text-[#78716c]">
                  Leader ({formatYear(last.year)}):{' '}
                  <strong className="text-[#141413]">{leader.label}</strong>
                </span>
                <span className="font-mono font-semibold text-[#1e3a8a]">
                  {formatValue(leader.value, race.unitShort)}
                </span>
              </div>

              <div className="mt-5 pt-4 border-t border-[#efece6] flex items-center justify-between text-xs">
                <span className="text-[#78716c]">{race.unit}</span>
                <span className="font-medium text-[#1e3a8a] inline-flex items-center gap-1">
                  Launch race
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </button>
          );
        })}
      </div>
      </section>
    </>
  );
}

interface InterpolatedBar extends RaceEntry {
  rank: number;
  widthPct: number;
}

function RacePlayerView({race}: {race: HistoricalRace}) {
  const maxIdx = race.frames.length - 1;
  const [progress, setProgress] = useState(0); // continuous 0..maxIdx
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<0.5 | 1 | 2>(1);
  const [selectedBar, setSelectedBar] = useState<{bar: RaceEntry; yearLabel: string} | null>(
    null
  );
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);

  useEffect(() => {
    setProgress(0);
    setIsPlaying(false);
    setSelectedBar(null);
    syncPageSeo({
      title: `${race.title} (${formatYear(race.startYear)}–${formatYear(race.endYear)}) Interactive Chart | DateGlimpse`,
      description: `${race.subtitle} Scrub the interactive 60fps chart and tap any bar to see why it surged or collapsed.`,
      canonical: `${SITE}/races/${race.slug}`,
    });
  }, [race.slug, race.title, race.startYear, race.endYear, race.subtitle]);

  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastTsRef.current = null;
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      const id = window.setInterval(() => {
        setProgress((prev) => {
          const next = Math.floor(prev) + 1;
          if (next > maxIdx) {
            setIsPlaying(false);
            return maxIdx;
          }
          return next;
        });
      }, 1400 / speed);
      return () => window.clearInterval(id);
    }

    // 60fps smooth interpolation: ~2.6 seconds per keyframe era at 1x
    const ratePerMs = (1 / 2600) * speed;

    const tick = (ts: number) => {
      if (lastTsRef.current == null) {
        lastTsRef.current = ts;
      }
      const delta = ts - lastTsRef.current;
      lastTsRef.current = ts;

      setProgress((prev) => {
        const next = prev + delta * ratePerMs;
        if (next >= maxIdx) {
          setIsPlaying(false);
          return maxIdx;
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastTsRef.current = null;
    };
  }, [isPlaying, speed, maxIdx]);

  const {displayYear, displayLabel, bars, frameNote} = useMemo(() => {
    const i0 = Math.min(maxIdx, Math.max(0, Math.floor(progress)));
    const i1 = Math.min(maxIdx, i0 + 1);
    const t = progress - i0;
    const f0 = race.frames[i0];
    const f1 = race.frames[i1];

    const interpYear = f0.year + (f1.year - f0.year) * t;
    const map0 = new Map(f0.entries.map((e) => [e.id, e]));
    const map1 = new Map(f1.entries.map((e) => [e.id, e]));
    const allIds = Array.from(new Set([...map0.keys(), ...map1.keys()]));

    const combined: RaceEntry[] = allIds
      .map((id) => {
        const a = map0.get(id);
        const b = map1.get(id);
        const v0 = a?.value ?? 0;
        const v1 = b?.value ?? 0;
        const val = v0 + (v1 - v0) * t;
        const ref = t < 0.5 ? a ?? b! : b ?? a!;
        return {
          id,
          label: ref.label,
          value: val,
          color: ref.color,
          note: ref.note,
        };
      })
      .filter((e) => e.value > 0)
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);

    const maxVal = Math.max(combined[0]?.value ?? 1, 0.001);
    const ranked: InterpolatedBar[] = combined.map((entry, idx) => ({
      ...entry,
      rank: idx,
      widthPct: Math.max(6, (entry.value / maxVal) * 100),
    }));

    const activeEra = t < 0.5 ? f0 : f1;
    return {
      displayYear: interpYear,
      displayLabel: activeEra.label ?? formatYear(interpYear),
      bars: ranked,
      frameNote: `${formatYear(activeEra.year)}: ${activeEra.entries[0]?.label ?? ''}`,
    };
  }, [progress, race.frames, maxIdx]);

  const handleTogglePlay = () => {
    if (progress >= maxIdx - 0.01) {
      setProgress(0);
      setIsPlaying(true);
      setSelectedBar(null);
      return;
    }
    if (!isPlaying) {
      trackEvent('race_play', {slug: race.slug});
    }
    setIsPlaying((p) => !p);
  };

  const handleBarClick = (bar: RaceEntry) => {
    setIsPlaying(false);
    setSelectedBar({bar, yearLabel: formatYear(displayYear)});
    trackEvent('race_bar_inspect', {slug: race.slug, bar: bar.id});
  };

  const ROW_H = 66;
  const chartHeight = Math.max(bars.length, 4) * ROW_H;

  return (
    <section className="max-w-[1100px] mx-auto px-5 sm:px-8 py-10 lg:py-14">
      <button
        type="button"
        onClick={() => navigate('/races')}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#57534e] hover:text-[#141413] mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Rise &amp; Fall Races
      </button>

      {/* Main Chart Card */}
      <div className="bg-white border border-[#e6e3dd] rounded-2xl p-6 sm:p-9 space-y-7">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#efece6] pb-6">
          <div className="space-y-1.5 max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-wider text-[#1e3a8a]">
              Rise &amp; Fall Race · {race.unit}
            </p>
            <h1 className="font-serif text-[clamp(1.9rem,4vw,2.8rem)] font-medium tracking-[-0.02em] leading-[1.08] text-[#141413]">
              {race.title}
            </h1>
            <p className="text-sm text-[#57534e]">{race.subtitle}</p>
          </div>
          <div className="text-left md:text-right shrink-0">
            <div className="font-mono text-4xl sm:text-5xl font-medium tracking-tight text-[#141413] tabular-nums">
              {formatYear(displayYear)}
            </div>
            <div className="text-xs font-mono text-[#78716c] mt-0.5">{displayLabel}</div>
          </div>
        </div>

        {/* Interactive Animated Bar Chart Stage */}
        <div className="relative w-full" style={{height: `${chartHeight}px`}}>
          {bars.map((bar) => (
            <button
              key={bar.id}
              type="button"
              onClick={() => handleBarClick(bar)}
              style={{
                transform: `translate3d(0, ${bar.rank * ROW_H}px, 0)`,
              }}
              className="absolute left-0 right-0 h-[56px] text-left group transition-transform duration-150 ease-out cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3a8a] rounded-xl"
            >
              <div className="flex items-center justify-between text-xs sm:text-sm font-medium mb-1">
                <span className="text-[#141413] group-hover:text-[#1e3a8a] transition-colors truncate pr-2">
                  <span className="font-mono text-[11px] text-[#78716c] mr-2">
                    #{bar.rank + 1}
                  </span>
                  {bar.label}
                </span>
                <span className="font-mono text-xs sm:text-sm font-semibold text-[#141413] tabular-nums shrink-0">
                  {formatValue(bar.value, race.unitShort)}
                </span>
              </div>
              <div className="w-full h-6 bg-[#f6f5f2] rounded-lg overflow-hidden border border-[#efece6]">
                <div
                  className="h-full rounded-lg transition-[width] duration-75 ease-linear group-hover:brightness-110"
                  style={{
                    width: `${bar.widthPct}%`,
                    backgroundColor: bar.color,
                  }}
                />
              </div>
            </button>
          ))}
        </div>

        {/* Inspector Callout (when user taps any bar) */}
        {selectedBar ? (
          <div className="rounded-xl bg-[#faf9f7] border-l-4 border-[#1e3a8a] border border-t-[#e6e3dd] border-r-[#e6e3dd] border-b-[#e6e3dd] p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#1e3a8a]">
                Paused · {selectedBar.bar.label} ({selectedBar.yearLabel})
              </p>
              <p className="text-sm sm:text-[15px] leading-relaxed text-[#141413]">
                {selectedBar.bar.note}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedBar(null)}
              className="text-xs font-medium text-[#57534e] hover:text-[#141413] underline underline-offset-4 cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        ) : (
          <p className="text-xs font-mono text-[#78716c] text-center bg-[#faf9f7] border border-[#efece6] rounded-lg py-2.5 px-4">
            Tip: Tap any bar at any year to pause and see why it surged or collapsed · Leading era: {frameNote}
          </p>
        )}

        {/* Controls + Scrubbable Year Slider */}
        <div className="pt-4 border-t border-[#efece6] space-y-4">
          <div className="flex items-center gap-3">
            <span className="font-mono text-[11px] text-[#78716c] shrink-0">
              {formatYear(race.startYear)}
            </span>
            <input
              type="range"
              aria-label="Scrub year"
              min={0}
              max={maxIdx}
              step={0.01}
              value={progress}
              onChange={(e) => {
                setIsPlaying(false);
                setProgress(Number(e.target.value));
              }}
              className="w-full accent-[#1e3a8a] cursor-pointer"
            />
            <span className="font-mono text-[11px] text-[#78716c] shrink-0">
              {formatYear(race.endYear)}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="h-10 px-5 rounded-lg bg-[#1e3a8a] text-white text-sm font-medium hover:bg-[#172e6e] transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {isPlaying ? 'Pause' : progress >= maxIdx - 0.01 ? 'Replay' : 'Play Race'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setProgress(0);
                  setSelectedBar(null);
                }}
                aria-label="Reset race"
                className="h-10 px-3 rounded-lg border border-[#d6d3cd] bg-white text-[#292524] hover:border-[#1e3a8a] cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

            <div className="inline-flex rounded-lg bg-[#efece6] p-0.5 text-xs font-mono">
              {([0.5, 1, 2] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSpeed(s)}
                  className={`px-2.5 py-1.5 rounded-md cursor-pointer transition-colors ${
                    speed === s ? 'bg-white text-[#141413] shadow-xs' : 'text-[#57534e]'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Attribution & Cross-linked Calendar Dates */}
      <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#57534e]">
        <p>Sources: {race.sourceCredit}</p>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 font-medium text-[#141413]">
            <Calendar className="w-3.5 h-3.5 text-[#1e3a8a]" />
            Related dates:
          </span>
          {race.relatedDateKeys.map((dk) => {
            const p = parseDateKey(dk);
            const label = p ? formatReadableDate(p.month, p.day) : dk;
            return (
              <button
                key={dk}
                type="button"
                onClick={() => navigate(dateKeyToPath(dk))}
                className="px-2.5 py-1 rounded-md border border-[#d6d3cd] bg-white text-[#1e3a8a] hover:border-[#1e3a8a] cursor-pointer"
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
