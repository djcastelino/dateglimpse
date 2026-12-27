import {useEffect, useMemo, useState} from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ExternalLink,
  RotateCcw,
  Search,
} from 'lucide-react';
import blundersData from '../data/blunders.json';
import {BlunderCase} from '../types/playground';
import {navigate} from '../utils/router';
import {dateKeyToPath} from '../utils/dateSlugs';
import {SITE, syncPageSeo} from '../utils/seo';
import {playFlawFound, playWrongTap} from '../utils/sfx';
import {trackEvent} from '../utils/analytics';
import {RoomSandBanner} from '../components/RoomSandBanner';

const BLUNDERS = blundersData as BlunderCase[];

function BlueprintVector({type}: {type: BlunderCase['diagramType']}) {
  if (type === 'orbiter') {
    return (
      <g stroke="#1e3a8a" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <rect x="65" y="135" width="150" height="80" rx="4" fill="#1e3a8a" fillOpacity="0.08" />
        <line x1="115" y1="135" x2="115" y2="215" strokeOpacity="0.4" />
        <line x1="165" y1="135" x2="165" y2="215" strokeOpacity="0.4" />
        <line x1="65" y1="175" x2="215" y2="175" strokeOpacity="0.4" />
        <rect x="245" y="135" width="130" height="100" rx="8" fill="#ffffff" />
        <line x1="215" y1="175" x2="245" y2="175" strokeWidth="4" />
        <path d="M265 110 Q310 60 355 110" fill="#1e3a8a" fillOpacity="0.1" />
        <line x1="310" y1="135" x2="310" y2="95" />
        <rect x="285" y="235" width="60" height="58" rx="4" fill="#daaf4c" fillOpacity="0.18" />
        <circle cx="315" cy="270" r="14" fill="#ffffff" />
        <line x1="375" y1="205" x2="410" y2="205" strokeDasharray="5 4" />
        <rect x="410" y="155" width="130" height="100" rx="10" fill="#faf9f7" stroke="#9a3412" />
        <text x="475" y="185" textAnchor="middle" fill="#9a3412" stroke="none" fontSize="12" fontFamily="IBM Plex Mono, monospace">CMD INPUT</text>
        <text x="475" y="210" textAnchor="middle" fill="#141413" stroke="none" fontSize="13" fontFamily="IBM Plex Mono, monospace">lbf·s ≠ N·s</text>
        <text x="475" y="274" textAnchor="middle" fill="#57534e" stroke="none" fontSize="11" fontFamily="IBM Plex Mono, monospace">SOFTWARE</text>
        <text x="140" y="242" textAnchor="middle" fill="#57534e" stroke="none" fontSize="11" fontFamily="IBM Plex Mono, monospace">SOLAR WING</text>
        <text x="310" y="54" textAnchor="middle" fill="#57534e" stroke="none" fontSize="11" fontFamily="IBM Plex Mono, monospace">HIGH-GAIN DISH</text>
        <text x="315" y="316" textAnchor="middle" fill="#57534e" stroke="none" fontSize="11" fontFamily="IBM Plex Mono, monospace">OPTICS</text>
      </g>
    );
  }
  if (type === 'submarine') {
    return (
      <g stroke="#1e3a8a" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 75 Q90 60 160 75 T300 75 T440 75 T580 75" stroke="#1e3a8a" strokeOpacity="0.3" strokeDasharray="6 5" />
        <path d="M75 215 C75 165 130 165 170 165 H485 C530 165 545 190 545 215 C545 240 530 265 485 265 H170 C130 265 75 265 75 215 Z" fill="#1e3a8a" fillOpacity="0.06" />
        <path d="M265 165 L278 122 H330 L342 165" fill="#ffffff" />
        <line x1="295" y1="122" x2="295" y2="92" />
        <rect x="115" y="190" width="76" height="50" rx="4" fill="#daaf4c" fillOpacity="0.18" />
        <rect x="342" y="182" width="88" height="62" rx="6" fill="#ffffff" stroke="#9a3412" />
        <rect x="462" y="196" width="66" height="28" rx="14" fill="#9a3412" fillOpacity="0.15" />
        <text x="152" y="288" textAnchor="middle" fill="#57534e" stroke="none" fontSize="11" fontFamily="IBM Plex Mono, monospace">BATTERY</text>
        <text x="295" y="84" textAnchor="middle" fill="#57534e" stroke="none" fontSize="11" fontFamily="IBM Plex Mono, monospace">RADIO MAST</text>
        <text x="386" y="288" textAnchor="middle" fill="#9a3412" stroke="none" fontSize="11" fontFamily="IBM Plex Mono, monospace">3-KEY VETO</text>
        <text x="495" y="288" textAnchor="middle" fill="#57534e" stroke="none" fontSize="11" fontFamily="IBM Plex Mono, monospace">TORPEDO</text>
      </g>
    );
  }
  if (type === 'warship' || type === 'ship') {
    return (
      <g stroke="#1e3a8a" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <line x1="25" y1="252" x2="575" y2="252" stroke="#1e3a8a" strokeOpacity="0.4" strokeDasharray="7 5" />
        <path d="M85 190 H445 L510 148 V222 L455 292 H140 L85 232 Z" fill="#1e3a8a" fillOpacity="0.06" />
        <line x1="120" y1="215" x2="465" y2="215" strokeOpacity="0.55" />
        <line x1="140" y1="238" x2="455" y2="238" strokeOpacity="0.55" />
        <path d="M180 260 H410 L392 288 H198 Z" fill="#9a3412" fillOpacity="0.16" stroke="#9a3412" />
        <line x1="295" y1="190" x2="295" y2="52" strokeWidth="3" />
        <path d="M235 74 H355 Q340 108 355 138 H235 Q250 108 235 74 Z" fill="#ffffff" />
        <line x1="190" y1="190" x2="190" y2="96" strokeWidth="2.5" />
        <rect x="448" y="138" width="52" height="46" rx="4" fill="#daaf4c" fillOpacity="0.22" stroke="#b45309" />
      </g>
    );
  }
  if (type === 'camera' || type === 'storefront' || type === 'server') {
    return (
      <g stroke="#1e3a8a" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <rect x="75" y="105" width="145" height="175" rx="10" fill="#1e3a8a" fillOpacity="0.06" />
        {[135, 170, 205, 240].map((y) => (
          <line key={y} x1="95" y1={y} x2="200" y2={y} strokeOpacity="0.4" strokeWidth="2" />
        ))}
        <rect x="250" y="120" width="115" height="145" rx="10" fill="#ffffff" />
        <circle cx="307" cy="175" r="28" fill="#1e3a8a" fillOpacity="0.12" />
        <rect x="395" y="125" width="135" height="135" rx="10" fill="#faf9f7" stroke="#9a3412" />
        <line x1="220" y1="192" x2="250" y2="192" strokeDasharray="4 3" />
        <line x1="365" y1="192" x2="395" y2="192" strokeDasharray="4 3" />
        <text x="148" y="308" textAnchor="middle" fill="#57534e" stroke="none" fontSize="11" fontFamily="IBM Plex Mono, monospace">SYSTEM CORE</text>
        <text x="307" y="294" textAnchor="middle" fill="#57534e" stroke="none" fontSize="11" fontFamily="IBM Plex Mono, monospace">INTERFACE</text>
        <text x="462" y="290" textAnchor="middle" fill="#9a3412" stroke="none" fontSize="11" fontFamily="IBM Plex Mono, monospace">DECISION NODE</text>
      </g>
    );
  }
  if (type === 'bridge' || type === 'dam') {
    return (
      <g stroke="#1e3a8a" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <line x1="25" y1="285" x2="575" y2="285" stroke="#1e3a8a" strokeOpacity="0.35" strokeDasharray="6 5" />
        <rect x="135" y="85" width="26" height="200" fill="#ffffff" />
        <rect x="435" y="85" width="26" height="200" fill="#ffffff" />
        <line x1="30" y1="205" x2="570" y2="205" strokeWidth="8" stroke="#141413" />
        <path d="M30 198 Q85 170 148 88 Q298 202 448 88 Q510 170 570 198" stroke="#9a3412" strokeWidth="2.5" />
        {[200, 240, 280, 320, 360, 400].map((x) => (
          <line key={x} x1={x} y1="145" x2={x} y2="205" strokeOpacity="0.45" />
        ))}
        <rect x="245" y="188" width="110" height="34" rx="4" fill="#daaf4c" fillOpacity="0.2" stroke="#9a3412" />
      </g>
    );
  }
  if (type === 'tower' || type === 'rocket' || type === 'shuttle') {
    return (
      <g stroke="#1e3a8a" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <line x1="40" y1="315" x2="560" y2="315" stroke="#141413" strokeWidth="3" />
        <path d="M250 315 L268 100 L300 50 L332 100 L350 315 Z" fill="#1e3a8a" fillOpacity="0.07" />
        <line x1="258" y1="255" x2="342" y2="255" stroke="#9a3412" strokeWidth="3" strokeDasharray="5 3" />
        <line x1="264" y1="185" x2="336" y2="185" strokeOpacity="0.5" />
        <line x1="268" y1="125" x2="332" y2="125" strokeOpacity="0.5" />
        <path d="M250 315 L205 290 L248 250" fill="#daaf4c" fillOpacity="0.18" />
        <path d="M350 315 L395 290 L352 250" fill="#daaf4c" fillOpacity="0.18" />
        <rect x="385" y="135" width="130" height="80" rx="8" fill="#ffffff" stroke="#9a3412" />
        <line x1="335" y1="175" x2="385" y2="175" strokeDasharray="4 3" />
      </g>
    );
  }
  if (type === 'telescope' || type === 'spacecraft') {
    return (
      <g stroke="#1e3a8a" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <rect x="115" y="125" width="335" height="120" rx="18" fill="#1e3a8a" fillOpacity="0.07" />
        <ellipse cx="145" cy="185" rx="22" ry="52" fill="#ffffff" stroke="#9a3412" strokeWidth="2.5" />
        <ellipse cx="425" cy="185" rx="18" ry="48" fill="#daaf4c" fillOpacity="0.2" />
        <rect x="240" y="65" width="90" height="60" rx="4" fill="#1e3a8a" fillOpacity="0.12" />
        <rect x="240" y="245" width="90" height="60" rx="4" fill="#1e3a8a" fillOpacity="0.12" />
        <line x1="170" y1="185" x2="405" y2="185" stroke="#9a3412" strokeDasharray="6 4" />
      </g>
    );
  }
  if (type === 'radar' || type === 'reactor' || type === 'tank') {
    return (
      <g stroke="#1e3a8a" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="290" cy="195" r="115" fill="#1e3a8a" fillOpacity="0.05" />
        <circle cx="290" cy="195" r="78" strokeOpacity="0.45" strokeDasharray="5 4" />
        <circle cx="290" cy="195" r="40" fill="#daaf4c" fillOpacity="0.18" stroke="#9a3412" />
        <line x1="160" y1="195" x2="420" y2="195" strokeOpacity="0.35" />
        <line x1="290" y1="65" x2="290" y2="325" strokeOpacity="0.35" />
        <rect x="435" y="145" width="115" height="95" rx="8" fill="#ffffff" stroke="#9a3412" />
      </g>
    );
  }
  // aircraft default
  return (
    <g stroke="#1e3a8a" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M65 190 C90 140 480 140 535 190 C480 240 90 240 65 190 Z" fill="#1e3a8a" fillOpacity="0.07" />
      <path d="M235 162 L290 85 L345 162" fill="#ffffff" />
      <path d="M235 218 L290 295 L345 218" fill="#ffffff" />
      <rect x="425" y="168" width="60" height="44" rx="6" fill="#daaf4c" fillOpacity="0.22" stroke="#9a3412" />
      <rect x="135" y="170" width="75" height="40" rx="6" fill="#ffffff" />
    </g>
  );
}

export function BlundersPage({slug}: {slug: string | null}) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'nearmiss' | 'engineering' | 'strategy'>('all');

  const active = slug ? BLUNDERS.find((b) => b.slug === slug) ?? null : null;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BLUNDERS.filter((b) => {
      if (filter === 'nearmiss' && b.disasterScore < 90) return false;
      if (filter === 'strategy' && (b.category || '').toLowerCase() !== 'strategy') return false;
      if (filter === 'engineering' && (b.category || '').toLowerCase() === 'strategy') return false;
      if (!q) return true;
      return b.title.toLowerCase().includes(q) || b.tagline.toLowerCase().includes(q);
    });
  }, [query, filter]);

  if (active) {
    return <BlunderDetailView item={active} />;
  }

  return (
    <>
      <RoomSandBanner
        kicker={`Room 04 · Spot the Fatal Flaw Museum · ${BLUNDERS.length} Cases`}
        title="Near-Misses & Flops"
        description="Inspect interactive schematics of history's costliest blind spots and closest calls. Tap directly on the blueprint to find the one-inch mistake that changed everything."
        accentClass="text-[#9a3412]"
        shapes={[
          {id: 'calipers', label: 'Drafting Calipers'},
          {id: 'fracture', label: 'Fractured Orbit'},
        ]}
        rightSlot={
          <label className="relative block w-full">
            <Search className="w-4 h-4 text-[#78716c] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search blueprints..."
              className="w-full h-11 pl-10 pr-4 rounded-xl border border-[#d6d3cd] bg-white text-sm text-[#141413] placeholder:text-[#78716c] focus:outline-none focus:ring-2 focus:ring-[#9a3412]"
            />
          </label>
        }
      />

      <section className="max-w-[1200px] mx-auto px-5 sm:px-8 py-8 lg:py-10">

      <div className="flex items-center justify-between gap-3 pb-6 mb-4 border-b border-[#e6e3dd]">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar min-w-0 flex-1">
          {[
            {id: 'all', label: 'All Cases'},
            {id: 'nearmiss', label: 'Severe / Near-Miss (90+)'},
            {id: 'engineering', label: 'Engineering'},
            {id: 'strategy', label: 'Strategy'},
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id as typeof filter)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                filter === f.id
                  ? 'bg-[#9a3412] text-white'
                  : 'bg-[#efece6] text-[#57534e] hover:text-[#141413]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <span className="text-xs font-mono text-[#78716c] whitespace-nowrap shrink-0">
          {filtered.length} shown
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((b) => (
          <button
            key={b.slug}
            type="button"
            onClick={() => navigate(`/blunders/${b.slug}`)}
            className="group text-left bg-white border border-[#e6e3dd] rounded-2xl p-6 hover:border-[#9a3412] hover:shadow-[0_16px_32px_-22px_rgba(154,52,18,0.28)] transition-all cursor-pointer flex flex-col h-full"
          >
            <div className="flex items-center justify-between gap-2 mb-4">
              <span className="font-mono text-xs text-[#9a3412] bg-[#9a3412]/8 px-2.5 py-1 rounded-md font-medium">
                {b.displayDate}
              </span>
              <span className="font-mono text-xs text-[#57534e]">
                <strong className="text-[#9a3412]">{b.disasterScore}</strong>/100
              </span>
            </div>

            <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#141413] group-hover:text-[#9a3412] transition-colors">
              {b.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#57534e] flex-1">
              {b.tagline}
            </p>

            <div className="mt-5 w-full h-2.5 rounded-full bg-[#f6f5f2] overflow-hidden border border-[#efece6]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#daaf4c] via-[#c2410c] to-[#991b1b]"
                style={{width: `${b.disasterScore}%`}}
              />
            </div>

            <div className="mt-4 pt-3.5 border-t border-[#efece6] flex items-center justify-between text-xs">
              <span className="text-[#78716c] truncate pr-2">{b.costStat}</span>
              <span className="font-medium text-[#9a3412] inline-flex items-center gap-1 shrink-0">
                Inspect
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </button>
        ))}
      </div>
      </section>
    </>
  );
}

function BlunderDetailView({item}: {item: BlunderCase}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [foundFlaw, setFoundFlaw] = useState(false);
  const [wrongAttempts, setWrongAttempts] = useState<string[]>([]);
  const [mode, setMode] = useState<'happened' | 'almost'>('happened');

  useEffect(() => {
    setSelectedId(null);
    setFoundFlaw(false);
    setWrongAttempts([]);
    setMode('happened');
    syncPageSeo({
      title: `${item.title} (${item.year}): The Fatal Flaw Explained | DateGlimpse`,
      description: `${item.tagline} Inspect the interactive blueprint and spot the fatal flaw on DateGlimpse.`,
      canonical: `${SITE}/blunders/${item.slug}`,
    });
  }, [item.slug, item.title, item.year, item.tagline]);

  const activeHotspot = item.hotspots.find((h) => h.id === selectedId) ?? null;

  const handleTapHotspot = (id: string, isFatal: boolean) => {
    setSelectedId(id);
    if (isFatal) {
      if (!foundFlaw) {
        playFlawFound();
        trackEvent('blunder_flaw_found', {slug: item.slug, attempts: wrongAttempts.length + 1});
      }
      setFoundFlaw(true);
    } else {
      playWrongTap();
      setWrongAttempts((prev) => (prev.includes(id) ? prev : [...prev, id]));
    }
  };

  return (
    <section className="max-w-[1100px] mx-auto px-5 sm:px-8 py-10 lg:py-14">
      <button
        type="button"
        onClick={() => navigate('/blunders')}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#57534e] hover:text-[#141413] mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Near-Misses &amp; Flops
      </button>

      <div className="bg-white border border-[#e6e3dd] rounded-2xl p-6 sm:p-8 mb-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-wider text-[#9a3412]">
            Spot the Fatal Flaw · {item.displayDate}
          </p>
          <h1 className="font-serif text-[clamp(1.9rem,4vw,2.8rem)] font-medium leading-[1.08] tracking-[-0.02em] text-[#141413]">
            {item.title}
          </h1>
          <p className="text-sm sm:text-[15px] text-[#57534e]">{item.tagline}</p>
        </div>

        <div className="w-full lg:w-[270px] rounded-xl bg-[#faf9f7] border border-[#e6e3dd] p-4 space-y-2 shrink-0">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-[#57534e]">DISASTER METER</span>
            <span className="font-semibold text-[#9a3412]">{item.disasterScore}/100</span>
          </div>
          <div className="w-full h-3 rounded-full bg-[#efece6] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#daaf4c] via-[#c2410c] to-[#991b1b] transition-all duration-700"
              style={{width: `${foundFlaw ? item.disasterScore : 20}%`}}
            />
          </div>
          <p className="text-xs font-medium text-[#292524]">
            {foundFlaw ? item.disasterLabel : 'Tap the blueprint to diagnose'}
          </p>
        </div>
      </div>

      <div className="bg-[#f4f6fa] border-2 border-[#1e3a8a]/20 rounded-2xl p-4 sm:p-7 relative overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none opacity-35"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(30,58,138,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(30,58,138,0.12) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />

        <div className="relative flex items-center justify-between gap-2 mb-3 text-xs font-mono text-[#1e3a8a]">
          <span>
            {foundFlaw
              ? '✓ FATAL FLAW LOCATED'
              : `DIAGNOSTIC BLUEPRINT · TAP A PULSING PIN (${item.hotspots.length} ZONES)`}
          </span>
          {(selectedId || foundFlaw) && (
            <button
              type="button"
              onClick={() => {
                setSelectedId(null);
                setFoundFlaw(false);
                setWrongAttempts([]);
              }}
              className="inline-flex items-center gap-1 hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          )}
        </div>

        <svg
          viewBox={item.blueprintViewBox}
          className="relative w-full h-auto max-h-[430px] select-none"
          role="img"
          aria-label={`Interactive blueprint diagram of ${item.title}`}
        >
          <BlueprintVector type={item.diagramType} />

          {item.hotspots.map((hs, idx) => {
            const isSelected = selectedId === hs.id;
            const isWrong = wrongAttempts.includes(hs.id);
            const showCorrect = foundFlaw && hs.isFatalFlaw;

            return (
              <g
                key={hs.id}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`Inspect ${hs.label}`}
                onClick={() => handleTapHotspot(hs.id, hs.isFatalFlaw)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleTapHotspot(hs.id, hs.isFatalFlaw);
                  }
                }}
              >
                {!foundFlaw && !isWrong && (
                  <circle
                    cx={hs.x}
                    cy={hs.y}
                    r={hs.r * 0.72}
                    fill="none"
                    stroke="#9a3412"
                    strokeWidth="2"
                    className="hotspot-ring"
                  />
                )}
                <circle
                  cx={hs.x}
                  cy={hs.y}
                  r={isSelected ? hs.r * 0.65 : hs.r * 0.56}
                  fill={showCorrect ? '#047857' : isWrong ? '#d6d3cd' : '#9a3412'}
                  fillOpacity={showCorrect ? 0.92 : isWrong ? 0.85 : 0.88}
                  stroke="#ffffff"
                  strokeWidth="2.5"
                />
                <text
                  x={hs.x}
                  y={hs.y + 5}
                  textAnchor="middle"
                  fill={isWrong ? '#44403c' : '#ffffff'}
                  fontSize="13"
                  fontWeight="700"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {showCorrect ? '✓' : idx + 1}
                </text>
              </g>
            );
          })}
        </svg>

        {activeHotspot && (
          <div
            className={`relative mt-4 rounded-xl p-5 border flex items-start gap-3 ${
              activeHotspot.isFatalFlaw
                ? 'bg-[#ecfdf5] border-[#6ee7b7] text-[#064e3b]'
                : 'bg-white border-[#d6d3cd] text-[#292524]'
            }`}
          >
            {activeHotspot.isFatalFlaw ? (
              <CheckCircle2 className="w-5 h-5 text-[#047857] shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-[#b45309] shrink-0 mt-0.5" />
            )}
            <div className="space-y-1">
              <p className="text-xs font-mono uppercase tracking-wider font-semibold">
                {activeHotspot.label}
              </p>
              <p className="text-sm leading-relaxed">{activeHotspot.feedback}</p>
            </div>
          </div>
        )}

        {/* Accessible quick-tap pin buttons */}
        <div className="relative mt-4 flex flex-wrap gap-2">
          {item.hotspots.map((hs, idx) => (
            <button
              key={hs.id}
              type="button"
              onClick={() => handleTapHotspot(hs.id, hs.isFatalFlaw)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                foundFlaw && hs.isFatalFlaw
                  ? 'bg-[#047857] text-white border-[#047857]'
                  : wrongAttempts.includes(hs.id)
                    ? 'bg-[#efece6] text-[#78716c] border-[#d6d3cd]'
                    : 'bg-white text-[#292524] border-[#d6d3cd] hover:border-[#9a3412]'
              }`}
            >
              {idx + 1}. {hs.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 bg-white border border-[#e6e3dd] rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex rounded-xl bg-[#efece6] p-1">
            <button
              type="button"
              onClick={() => setMode('happened')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                mode === 'happened'
                  ? 'bg-white text-[#141413] shadow-xs'
                  : 'text-[#57534e] hover:text-[#141413]'
              }`}
            >
              What Actually Happened
            </button>
            <button
              type="button"
              onClick={() => setMode('almost')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                mode === 'almost'
                  ? 'bg-[#1e3a8a] text-white shadow-xs'
                  : 'text-[#57534e] hover:text-[#141413]'
              }`}
            >
              What Almost Happened
            </button>
          </div>

          <span className="font-mono text-xs text-[#78716c]">{item.costStat}</span>
        </div>

        <p className="text-[16px] leading-relaxed text-[#292524] max-w-[70ch]">
          {mode === 'happened' ? item.whatHappened : item.whatAlmostHappened}
        </p>

        {foundFlaw && (
          <div className="pt-4 border-t border-[#efece6] text-sm text-[#44403c]">
            <strong className="text-[#141413]">Root cause:</strong> {item.fatalFlawSummary}
          </div>
        )}

        <div className="pt-4 border-t border-[#efece6] flex flex-wrap items-center justify-between gap-4 text-xs">
          <a
            href={item.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[#57534e] hover:text-[#1e3a8a] underline underline-offset-4"
          >
            Read primary archive source
            <ExternalLink className="w-3 h-3" />
          </a>

          <button
            type="button"
            onClick={() => navigate(dateKeyToPath(item.dateKey))}
            className="h-10 px-4 rounded-lg bg-[#1e3a8a] text-white text-sm font-medium hover:bg-[#172e6e] transition-colors inline-flex items-center gap-2 cursor-pointer"
          >
            <Calendar className="w-4 h-4" />
            Watch {item.displayDate} on Calendar
          </button>
        </div>
      </div>
    </section>
  );
}
