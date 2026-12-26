import {lazy, ReactNode, Suspense, useEffect, useMemo, useState} from 'react';
import {Pause, Play} from 'lucide-react';
import {SandShapeId} from './sand/sandShapes';

const SandsOfTimeCanvas = lazy(() => import('./sand/SandsOfTimeCanvas'));

export interface RoomSandShapeOption {
  id: SandShapeId;
  label: string;
}

interface RoomSandBannerProps {
  kicker: string;
  title: string;
  description: string;
  accentClass?: string;
  shapes: RoomSandShapeOption[];
  rightSlot?: ReactNode;
  narrow?: boolean;
}

export function RoomSandBanner({
  kicker,
  title,
  description,
  accentClass = 'text-[#8e6134]',
  shapes,
  rightSlot,
  narrow = false,
}: RoomSandBannerProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [autoMorph, setAutoMorph] = useState(true);

  const preloadShapes = useMemo(() => shapes.map((s) => s.id), [shapes]);
  const activeShape = shapes[activeIdx] ?? shapes[0];

  useEffect(() => {
    if (!autoMorph || shapes.length < 2) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % shapes.length);
    }, 8000);
    return () => window.clearInterval(timer);
  }, [autoMorph, shapes.length]);

  const handleSelect = (idx: number) => {
    setActiveIdx(idx);
    setAutoMorph(false);
  };

  return (
    <div className="bg-gradient-to-b from-[#f2ede3] via-[#f6f2ea] to-[#faf9f7] border-b border-[#e5dfd3] relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 55% 65% at 85% 20%, rgba(186, 134, 72, 0.12), transparent 72%)',
        }}
      />

      <div
        className={`relative z-10 mx-auto px-5 sm:px-8 py-8 lg:py-10 ${
          narrow ? 'max-w-[960px]' : 'max-w-[1200px]'
        }`}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className={`text-xs font-mono uppercase tracking-wider ${accentClass}`}>
              {kicker}
            </p>
            <h1 className="font-serif text-[clamp(2.1rem,4.2vw,3.2rem)] font-medium tracking-[-0.02em] leading-[1.06] text-[#141413]">
              {title}
            </h1>
            <p className="text-[15px] sm:text-[16px] leading-relaxed text-[#57534e] max-w-[58ch]">
              {description}
            </p>

            {/* Morph shape switcher pills */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {shapes.map((s, idx) => {
                const active = idx === activeIdx;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleSelect(idx)}
                    aria-pressed={active}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'border-[#8e6134] bg-white text-[#141413] shadow-[0_4px_12px_-8px_rgba(28,25,23,0.2)]'
                        : 'border-[#e0d8c8] bg-white/60 text-[#57534e] hover:border-[#8e6134]/60 hover:text-[#141413]'
                    }`}
                  >
                    {s.label}
                  </button>
                );
              })}

              {shapes.length > 1 && (
                <button
                  type="button"
                  onClick={() => setAutoMorph((p) => !p)}
                  aria-label={autoMorph ? 'Pause auto-morph' : 'Resume auto-morph'}
                  title={autoMorph ? 'Pause auto-morph' : 'Resume auto-morph'}
                  className="w-8 h-8 rounded-lg border border-[#e0d8c8] bg-white/75 text-[#57534e] hover:border-[#8e6134] hover:text-[#141413] inline-flex items-center justify-center cursor-pointer transition-colors"
                >
                  {autoMorph ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>
              )}
            </div>

            {rightSlot && <div className="pt-1 max-w-[320px]">{rightSlot}</div>}
          </div>

          <div className="lg:col-span-5 flex flex-col">
            <div className="h-[220px] sm:h-[250px] w-full">
              <Suspense
                fallback={
                  <div className="w-full h-full flex items-center justify-center">
                    <div className="w-28 h-28 rounded-full bg-[radial-gradient(circle,rgba(142,97,52,0.12),transparent_70%)] animate-pulse" />
                  </div>
                }
              >
                <SandsOfTimeCanvas
                  shapeId={activeShape.id}
                  preloadShapes={preloadShapes}
                  compact
                  onUserInteract={() => setAutoMorph(false)}
                />
              </Suspense>
            </div>
            <p className="mt-1 text-center font-mono text-[10px] text-[#78716c]">
              Hover sand · Drag to rotate
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
