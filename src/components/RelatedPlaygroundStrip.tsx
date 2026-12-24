import {AlertTriangle, ArrowRight, BarChart3, Layers, Radio, Sparkles} from 'lucide-react';
import {BLUNDERS, DISPATCHES, getCrossLinksForDate, OBJECTS, RACES} from '../data/crosslinks';
import {navigate} from '../utils/router';

export function RelatedPlaygroundStrip({
  dateKey,
  readableDate,
}: {
  dateKey: string;
  readableDate: string;
}) {
  const links = getCrossLinksForDate(dateKey);
  if (links.length === 0) return null;

  return (
    <section className="max-w-[1200px] mx-auto px-5 sm:px-8 pb-12">
      <div className="bg-white border border-[#e6e3dd] rounded-2xl p-6 sm:p-7 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <p className="font-mono text-xs uppercase tracking-wider text-[#1e3a8a] inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            Interactive Rooms Linked to {readableDate}
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {links.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.href)}
              className="group text-left rounded-xl bg-[#faf9f7] border border-[#e6e3dd] p-4 hover:border-[#1e3a8a] transition-colors cursor-pointer flex flex-col justify-between gap-2"
            >
              <div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#78716c]">
                  {item.roomLabel}
                </span>
                <h3 className="mt-1 font-serif text-base font-medium text-[#141413] group-hover:text-[#1e3a8a] transition-colors">
                  {item.title}
                </h3>
                <p className="mt-0.5 text-xs text-[#57534e]">{item.subtitle}</p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1e3a8a]">
                Open room
                <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

export function PlaygroundHubSection() {
  const rooms = [
    {
      href: '/objects',
      icon: Layers,
      accent: 'text-[#9a3412] bg-[#9a3412]/8',
      label: 'Room 01 · Microhistory',
      title: 'Object Dominoes',
      desc: 'Tap Nutmeg, Salt, Glass, or the Shipping Container to tip a 5-step butterfly-effect chain linked straight into the calendar.',
      stat: `${OBJECTS.length} interactive chains`,
    },
    {
      href: '/dispatches',
      icon: Radio,
      accent: 'text-[#1e3a8a] bg-[#1e3a8a]/8',
      label: 'Room 02 · Primary Sources',
      title: 'Live Dispatches',
      desc: 'Replay Titanic wireless signals, Apollo 11’s final descent, Pliny’s Vesuvius letter, and the Zimmermann Telegram with sound & PNG share cards.',
      stat: `${DISPATCHES.length} verbatim archives`,
    },
    {
      href: '/races',
      icon: BarChart3,
      accent: 'text-[#0f766e] bg-[#0f766e]/8',
      label: 'Room 03 · Data Races',
      title: 'Rise & Fall Races',
      desc: 'Scrub 60fps animated races of cities, towers, speed, and empires—tap any bar at any year to see why it surged or collapsed.',
      stat: `${RACES.length} playable races`,
    },
    {
      href: '/blunders',
      icon: AlertTriangle,
      accent: 'text-[#b45309] bg-[#b45309]/10',
      label: 'Room 04 · Fatal Flaw Museum',
      title: 'Near-Misses & Flops',
      desc: 'Inspect interactive SVG blueprints to tap the exact 1-inch mistake that doomed Mars Climate Orbiter, Warship Vasa, and Kodak.',
      stat: `${BLUNDERS.length} blueprints`,
    },
  ];

  return (
    <section
      id="playground"
      className="border-t border-[#e6e3dd] bg-[#f6f4ef] py-16 lg:py-20"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-wider text-[#1e3a8a]">
              Interactive History &amp; Timeline Playground
            </p>
            <h2 className="mt-1.5 font-serif text-3xl sm:text-[36px] font-medium tracking-tight text-[#141413]">
              Four rooms beyond today’s clip
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/daily')}
            className="h-10 px-4 rounded-lg bg-[#141413] text-white text-sm font-medium hover:bg-[#292524] transition-colors inline-flex items-center gap-2 cursor-pointer self-start md:self-auto whitespace-nowrap"
          >
            Play 60s Daily Challenge
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {rooms.map((r) => {
            const Icon = r.icon;
            return (
              <button
                key={r.href}
                type="button"
                onClick={() => navigate(r.href)}
                className="group text-left bg-white border border-[#e6e3dd] rounded-2xl p-6 hover:border-[#1e3a8a] hover:shadow-[0_14px_30px_-20px_rgba(30,58,138,0.28)] transition-all cursor-pointer flex flex-col h-full"
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${r.accent}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#78716c]">
                  {r.label}
                </p>
                <h3 className="mt-1 font-serif text-xl font-medium text-[#141413] group-hover:text-[#1e3a8a] transition-colors">
                  {r.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#57534e] flex-1">
                  {r.desc}
                </p>
                <div className="mt-5 pt-3.5 border-t border-[#efece6] flex items-center justify-between text-xs">
                  <span className="font-mono text-[#78716c]">{r.stat}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#1e3a8a] transition-transform group-hover:translate-x-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
