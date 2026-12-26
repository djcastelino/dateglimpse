import {lazy, Suspense, useEffect, useState} from 'react';
import {
  ArrowDown,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Sparkles,
} from 'lucide-react';
import {TIMELINE_ERAS} from './sand/sandShapes';
import {navigate} from '../utils/router';

const SandsOfTimeCanvas = lazy(() => import('./sand/SandsOfTimeCanvas'));
const ERA_IDS = TIMELINE_ERAS.map((e) => e.id);

export function SandsOfTimeStage() {
  const [eraIdx, setEraIdx] = useState(0);
  const [autoMorph, setAutoMorph] = useState(true);

  const activeEra = TIMELINE_ERAS[eraIdx];

  useEffect(() => {
    if (!autoMorph) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setEraIdx((prev) => (prev + 1) % TIMELINE_ERAS.length);
    }, 7500);
    return () => window.clearInterval(timer);
  }, [autoMorph]);

  const selectEra = (idx: number) => {
    setEraIdx((idx + TIMELINE_ERAS.length) % TIMELINE_ERAS.length);
    setAutoMorph(false);
  };

  const scrollToToday = () => {
    const el = document.getElementById('stage');
    el?.scrollIntoView({behavior: 'smooth', block: 'start'});
  };

  return (
    <section
      aria-label="Sands of Time interactive 3D timeline"
      className="bg-gradient-to-b from-[#f2ede3] via-[#f6f2ea] to-[#faf9f7] text-[#1c1917] relative overflow-hidden border-b border-[#e5dfd3]"
    >
      {/* Subtle warm gallery sunlight wash from upper right */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 60% 55% at 80% 15%, rgba(186, 134, 72, 0.14), transparent 70%)',
        }}
      />

      <div className="relative z-10 max-w-[1200px] mx-auto px-5 sm:px-8 pt-10 pb-8 lg:pt-12 lg:pb-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center min-h-[450px] lg:min-h-[490px]">
          {/* Left editorial column */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#8e6134] inline-flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5" />
              Sands of Time · Interactive 3D Timeline
            </p>

            <h1 className="font-serif text-[clamp(2.25rem,4.6vw,3.5rem)] font-medium leading-[1.04] tracking-[-0.025em] text-[#141413]">
              History, sculpted in living sand
            </h1>

            {/* Active Era Archival Card */}
            <div className="rounded-2xl border border-[#e5dfd3] bg-white/85 backdrop-blur-sm p-5 space-y-3 shadow-[0_12px_32px_-24px_rgba(28,25,23,0.18)]">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-mono font-semibold px-2.5 py-1 rounded-md bg-[#f2ede3] text-[#8e6134]">
                  {activeEra.yearLabel}
                </span>
                <span className="font-mono text-[#78716c]">{activeEra.eraLabel}</span>
              </div>

              <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#141413]">
                {activeEra.monumentName}
              </h2>

              <p className="text-sm leading-relaxed text-[#57534e]">
                {activeEra.caption}
              </p>

              <div className="pt-1 flex flex-wrap gap-2">
                {activeEra.links.map((link) => (
                  <button
                    key={link.href}
                    type="button"
                    onClick={() => navigate(link.href)}
                    className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-lg border border-[#ded7ca] bg-[#faf8f4] text-[#292524] hover:border-[#8e6134] hover:text-[#141413] transition-colors cursor-pointer"
                  >
                    {link.label}
                    <ArrowRight className="w-3 h-3 text-[#8e6134]" />
                  </button>
                ))}
              </div>
            </div>

            {/* Utility row */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={scrollToToday}
                className="h-11 px-5 rounded-lg bg-[#141413] text-white text-sm font-medium hover:bg-[#292524] transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                Watch Today’s Clip
                <ArrowDown className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setAutoMorph((p) => !p)}
                aria-pressed={autoMorph}
                className="h-11 px-4 rounded-lg border border-[#d6cfc2] bg-white text-sm font-medium text-[#292524] hover:border-[#8e6134] transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                {autoMorph ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {autoMorph ? 'Auto-morphing' : 'Resume morph'}
              </button>
            </div>
          </div>

          {/* Right GPU Sand-Particle Sculpture Stage */}
          <div className="lg:col-span-7 flex flex-col">
            {/* Clean compact coordinates row on narrow mobile screens */}
            <div className="sm:hidden flex items-center justify-between font-mono text-[11px] text-[#78716c] pb-1">
              <span className="text-[#8e6134] font-semibold">{activeEra.indexLabel}</span>
              <span>{activeEra.coordinates}</span>
            </div>

            <div className="relative h-[320px] sm:h-[400px] lg:h-[450px]">
              <Suspense
                fallback={
                  <div className="w-full h-full flex items-center justify-center">
                    <div className="w-40 h-40 rounded-full bg-[radial-gradient(circle,rgba(142,97,52,0.14),transparent_70%)] animate-pulse" />
                  </div>
                }
              >
                <SandsOfTimeCanvas
                  shapeId={activeEra.id}
                  preloadShapes={ERA_IDS}
                  onUserInteract={() => setAutoMorph(false)}
                />
              </Suspense>

              {/* Quiet floating museum coordinates (tablet & desktop) */}
              <div className="hidden sm:block pointer-events-none absolute top-3 right-3 text-right font-mono text-[11px] text-[#78716c] space-y-0.5">
                <div className="text-[#8e6134] font-semibold">{activeEra.indexLabel}</div>
                <div>{activeEra.coordinates}</div>
              </div>
            </div>

            {/* Clean caption strip below canvas — never overlaps sculptures */}
            <p className="mt-2 text-center font-mono text-[11px] text-[#78716c]">
              Move cursor to scatter sand · Drag to rotate
            </p>
          </div>
        </div>

        {/* Bottom 5-Era Timeline Scrubber Bar */}
        <div className="mt-6 pt-5 border-t border-[#e5dfd3] flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => selectEra(eraIdx - 1)}
            aria-label="Previous era"
            className="w-9 h-9 rounded-lg border border-[#d6cfc2] bg-white text-[#44403c] hover:border-[#8e6134] hover:text-[#141413] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div
            className="flex-1 flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar py-0.5"
            role="tablist"
            aria-label="Historical eras"
          >
            {TIMELINE_ERAS.map((era, idx) => {
              const active = idx === eraIdx;
              return (
                <button
                  key={era.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => selectEra(idx)}
                  className={`flex-1 min-w-[116px] text-left px-3 py-2 rounded-xl border transition-all cursor-pointer shrink-0 sm:shrink ${
                    active
                      ? 'border-[#8e6134] bg-white text-[#141413] shadow-[0_6px_18px_-12px_rgba(28,25,23,0.22)]'
                      : 'border-[#e5dfd3] bg-white/60 text-[#57534e] hover:border-[#c8bdae] hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-mono text-[11px] font-semibold ${
                        active ? 'text-[#8e6134]' : 'text-[#78716c]'
                      }`}
                    >
                      {era.yearLabel}
                    </span>
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        active ? 'bg-[#8e6134]' : 'bg-[#d6cfc2]'
                      }`}
                    />
                  </div>
                  <div className="text-xs font-medium mt-0.5 truncate">
                    {era.eraLabel}
                  </div>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => selectEra(eraIdx + 1)}
            aria-label="Next era"
            className="w-9 h-9 rounded-lg border border-[#d6cfc2] bg-white text-[#44403c] hover:border-[#8e6134] hover:text-[#141413] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
