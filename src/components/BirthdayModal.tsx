import {useEffect, useState} from 'react';
import {X} from 'lucide-react';
import {BirthdayPreference} from '../types';
import {MONTHS} from '../data/clips';

interface BirthdayModalProps {
  isOpen: boolean;
  initialBirthday: BirthdayPreference | null;
  onClose: () => void;
  onSave: (pref: BirthdayPreference) => void;
  onClear: () => void;
}

export function BirthdayModal({
  isOpen,
  initialBirthday,
  onClose,
  onSave,
  onClear,
}: BirthdayModalProps) {
  const [month, setMonth] = useState(initialBirthday?.month ?? 7);
  const [day, setDay] = useState(initialBirthday?.day ?? 20);
  const [birthYear, setBirthYear] = useState(
    initialBirthday?.birthYear ? String(initialBirthday.birthYear) : ''
  );

  useEffect(() => {
    if (isOpen) {
      setMonth(initialBirthday?.month ?? 7);
      setDay(initialBirthday?.day ?? 20);
      setBirthYear(initialBirthday?.birthYear ? String(initialBirthday.birthYear) : '');
    }
  }, [isOpen, initialBirthday]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const selectedMonthMeta = MONTHS.find((m) => m.num === month) ?? MONTHS[0];
  const validDay = Math.min(day, selectedMonthMeta.days);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedYear = Number(birthYear.trim());
    const validYear =
      birthYear.trim().length === 4 &&
      Number.isInteger(parsedYear) &&
      parsedYear >= 1900 &&
      parsedYear <= 2026
        ? parsedYear
        : undefined;
    onSave({month, day: validDay, birthYear: validYear});
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141413]/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="birthday-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md bg-white border border-[#e6e3dd] rounded-2xl p-6 sm:p-7 shadow-[0_24px_60px_-20px_rgba(20,20,19,0.28)]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="birthday-modal-title"
              className="font-serif text-2xl font-medium tracking-tight text-[#141413]"
            >
              Jump to your birthday
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#57534e]">
              Your birthday unlocks immediately—even if it falls later in the calendar. Stored only on this device.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close birthday picker"
            className="w-9 h-9 -mr-1.5 -mt-1.5 flex items-center justify-center rounded-lg text-[#57534e] hover:text-[#141413] hover:bg-[#f6f5f2] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="birthday-month"
                className="block text-xs font-medium text-[#57534e] mb-1.5"
              >
                Month
              </label>
              <select
                id="birthday-month"
                value={month}
                onChange={(e) => {
                  const nextMonth = Number(e.target.value);
                  setMonth(nextMonth);
                  const maxDays =
                    MONTHS.find((m) => m.num === nextMonth)?.days ?? 31;
                  if (day > maxDays) setDay(maxDays);
                }}
                className="w-full h-11 px-3 rounded-lg border border-[#d6d3cd] bg-[#faf9f7] text-sm text-[#141413] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/30 focus:border-[#1e3a8a]"
              >
                {MONTHS.map((m) => (
                  <option key={m.num} value={m.num}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="birthday-day"
                className="block text-xs font-medium text-[#57534e] mb-1.5"
              >
                Day
              </label>
              <select
                id="birthday-day"
                value={validDay}
                onChange={(e) => setDay(Number(e.target.value))}
                className="w-full h-11 px-3 rounded-lg border border-[#d6d3cd] bg-[#faf9f7] text-sm font-mono tabular-nums text-[#141413] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/30 focus:border-[#1e3a8a]"
              >
                {Array.from({length: selectedMonthMeta.days}, (_, i) => i + 1).map(
                  (d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  )
                )}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="birthday-year"
              className="block text-xs font-medium text-[#57534e] mb-1.5"
            >
              Birth year (optional)
            </label>
            <input
              id="birthday-year"
              type="text"
              inputMode="numeric"
              maxLength={4}
              placeholder="e.g. 1990"
              value={birthYear}
              onChange={(e) => setBirthYear(e.target.value.replace(/\D/g, ''))}
              className="w-full h-11 px-3 rounded-lg border border-[#d6d3cd] bg-[#faf9f7] text-sm font-mono tabular-nums text-[#141413] placeholder:text-[#a8a29e] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/30 focus:border-[#1e3a8a]"
            />
            <p className="mt-1.5 text-xs text-[#78716c]">
              Adds a milestone card from the year you were born right below the story.
            </p>
          </div>

          <div className="pt-2 flex items-center justify-between gap-3">
            {initialBirthday ? (
              <button
                type="button"
                onClick={() => {
                  onClear();
                  onClose();
                }}
                className="text-xs font-medium text-[#57534e] hover:text-[#141413] underline underline-offset-4 cursor-pointer whitespace-nowrap"
              >
                Remove saved date
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-lg text-sm font-medium text-[#44403c] hover:bg-[#f6f5f2] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg text-sm font-medium bg-[#1e3a8a] text-white hover:bg-[#172e6e] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Go to {selectedMonthMeta.short} {validDay}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
