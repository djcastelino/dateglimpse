import {Lock, Star} from 'lucide-react';
import {BirthdayPreference, GlimpseClip} from '../types';
import {
  formatDateKey,
  getDayAccessStatus,
  MONTHS,
  TODAY_KEY,
} from '../data/clips';

interface CalendarGridProps {
  selectedDateKey: string;
  birthday: BirthdayPreference | null;
  unlockedShareKey: string | null;
  remoteClips: Record<string, GlimpseClip>;
  onSelectDate: (dateKey: string) => void;
}

export function CalendarGrid({
  selectedDateKey,
  birthday,
  unlockedShareKey,
  remoteClips,
  onSelectDate,
}: CalendarGridProps) {
  return (
    <div className="space-y-6">
      {/* Unboxed legend explaining the hybrid access rules */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#57534e]">
        <span className="inline-flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-[2px] bg-[#1e3a8a]" aria-hidden="true" />
          Video ready
        </span>
        <span className="inline-flex items-center gap-2">
          <Star className="w-3 h-3 text-[#1e3a8a] fill-[#1e3a8a]" aria-hidden="true" />
          Your unlocked birthday
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-[2px] bg-white border border-[#d6d3cd]" aria-hidden="true" />
          Open archive
        </span>
        <span className="inline-flex items-center gap-2">
          <Lock className="w-3 h-3 text-[#a8a29e]" aria-hidden="true" />
          Premieres soon
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {MONTHS.map((m) => (
          <div
            key={m.num}
            className="bg-white border border-[#e6e3dd] rounded-xl p-4"
          >
            <div className="flex items-baseline justify-between mb-3 pb-2 border-b border-[#f0ede7]">
              <h3 className="font-sans text-sm font-semibold text-[#141413]">
                {m.name}
              </h3>
              <span className="font-mono text-[11px] tabular-nums text-[#78716c]">
                {m.days} days
              </span>
            </div>

            <div className="grid grid-cols-7 gap-1">
              {Array.from({length: m.days}, (_, i) => i + 1).map((d) => {
                const key = formatDateKey(m.num, d);
                const status = getDayAccessStatus(m.num, d, birthday, unlockedShareKey, remoteClips);
                const isSelected = key === selectedDateKey;
                const isToday = key === TODAY_KEY;

                let style =
                  'bg-[#faf9f7] text-[#292524] hover:bg-[#efece6] border-transparent';
                if (status === 'featured') {
                  style =
                    'bg-[#1e3a8a] text-white hover:bg-[#172e6e] border-[#1e3a8a] font-semibold';
                } else if (status === 'birthday') {
                  style =
                    'bg-[#1e3a8a]/10 text-[#1e3a8a] hover:bg-[#1e3a8a]/20 border-[#1e3a8a]/50 font-semibold';
                } else if (status === 'locked') {
                  style =
                    'bg-transparent text-[#a8a29e] hover:bg-[#f6f5f2] hover:text-[#57534e] border-dashed border-[#e2dfd8]';
                }

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onSelectDate(key)}
                    title={
                      status === 'featured'
                        ? `${m.name} ${d} — Video ready`
                        : status === 'birthday'
                          ? `${m.name} ${d} — Your birthday (unlocked)`
                          : status === 'locked'
                            ? `${m.name} ${d} — Premieres soon`
                            : `${m.name} ${d} — Open archive`
                    }
                    aria-label={`${m.name} ${d}${
                      status === 'locked' ? ', premieres soon' : ''
                    }${isToday ? ', today' : ''}`}
                    className={`relative h-8 rounded-[6px] border text-[11px] font-mono tabular-nums flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3a8a] ${style} ${
                      isSelected ? 'ring-2 ring-offset-1 ring-[#141413]' : ''
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
