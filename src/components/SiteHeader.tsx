import {useEffect, useState} from 'react';
import {Flame} from 'lucide-react';
import {RoomId} from '../types/playground';
import {navigate} from '../utils/router';
import {loadDailyRecord} from '../pages/DailyChallengePage';

const NAV_ITEMS: {id: RoomId; label: string; href: string}[] = [
  {id: 'today', label: 'Today', href: '/'},
  {id: 'objects', label: 'Objects', href: '/objects'},
  {id: 'dispatches', label: 'Dispatches', href: '/dispatches'},
  {id: 'races', label: 'Races', href: '/races'},
  {id: 'blunders', label: 'Blunders', href: '/blunders'},
  {id: 'daily', label: 'Daily', href: '/daily'},
];

export function SiteHeader({
  activeRoom,
  onOpenBirthday,
  onLogoClick,
}: {
  activeRoom: RoomId;
  onOpenBirthday: () => void;
  onLogoClick: () => void;
}) {
  const [streak, setStreak] = useState<number>(() => loadDailyRecord().streak);

  useEffect(() => {
    const sync = () => setStreak(loadDailyRecord().streak);
    window.addEventListener('dateglimpse:streak', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('dateglimpse:streak', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return (
    <header className="sticky top-0 z-40 bg-[#faf9f7]/95 backdrop-blur-md border-b border-[#e6e3dd]">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onLogoClick();
          }}
          className="font-serif text-[22px] font-semibold tracking-tight text-[#141413] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3a8a] rounded"
        >
          DateGlimpse
        </a>

        <nav
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#57534e]"
          aria-label="Primary navigation"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeRoom === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  if (item.id === 'today') onLogoClick();
                  else navigate(item.href);
                }}
                className={`transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
                  active
                    ? 'text-[#141413] font-semibold underline decoration-[#daaf4c] decoration-2 underline-offset-8'
                    : 'hover:text-[#141413]'
                }`}
              >
                {item.label}
                {item.id === 'daily' && streak > 0 && (
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-mono text-[#b45309] ml-0.5">
                    <Flame className="w-3 h-3" />
                    {streak}
                  </span>
                )}
              </a>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onOpenBirthday}
          className="px-4 py-2 rounded-lg text-sm font-medium bg-[#1e3a8a] text-white hover:bg-[#172e6e] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3a8a] focus-visible:ring-offset-2"
        >
          My Birthday
        </button>
      </div>

      {/* Compact scrollable room bar for mobile */}
      <nav
        className="md:hidden border-t border-[#efece6] px-4 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar"
        aria-label="Mobile rooms navigation"
      >
        {NAV_ITEMS.map((item) => {
          const active = activeRoom === item.id;
          return (
            <a
              key={item.id}
              href={item.href}
              onClick={(e) => {
                e.preventDefault();
                if (item.id === 'today') onLogoClick();
                else navigate(item.href);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
                active
                  ? 'bg-[#141413] text-white'
                  : 'bg-[#efece6]/70 text-[#57534e]'
              }`}
            >
              {item.label}
              {item.id === 'daily' && streak > 0 && (
                <span className="font-mono text-[10px]">🔥{streak}</span>
              )}
            </a>
          );
        })}
      </nav>
    </header>
  );
}
