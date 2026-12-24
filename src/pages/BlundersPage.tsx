import {useEffect, useState} from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ExternalLink,
  RotateCcw,
} from 'lucide-react';
import {BLUNDERS} from '../data/crosslinks';
import {BlunderCase} from '../types/playground';
import {navigate} from '../utils/router';
import {playFlawFound, playWrongTap} from '../utils/sfx';
import {trackEvent} from '../utils/analytics';

function BlueprintVector({type}: {type: BlunderCase['diagramType']}) {
  if (type === 'orbiter') {
    return (
      <g stroke="#1e3a8a" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {/* Solar Array Wing */}
        <rect x="65" y="135" width="150" height="80" rx="4" fill="#1e3a8a" fillOpacity="0.08" />
        <line x1="115" y1="135" x2="115" y2="215" strokeOpacity="0.4" />
        <line x1="165" y1="135" x2="165" y2="215" strokeOpacity="0.4" />
        <line x1="65" y1="175" x2="215" y2="175" strokeOpacity="0.4" />
        {/* Bus */}
        <rect x="245" y="135" width="130" height="100" rx="8" fill="#ffffff" />
        <line x1="215" y1="175" x2="245" y2="175" strokeWidth="4" />
        {/* High-Gain Dish */}
        <path d="M265 110 Q310 60 355 110" fill="#1e3a8a" fillOpacity="0.1" />
        <line x1="310" y1="135" x2="310" y2="95" />
        {/* Climate Sounder Optics */}
        <rect x="285" y="235" width="60" height="58" rx="4" fill="#daaf4c" fillOpacity="0.18" />
        <circle cx="315" cy="270" r="14" fill="#ffffff" />
        {/* Ground Thruster Unit Console */}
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
        {/* Water surface line */}
        <path d="M20 75 Q90 60 160 75 T300 75 T440 75 T580 75" stroke="#1e3a8a" strokeOpacity="0.3" strokeDasharray="6 5" />
        {/* Hull */}
        <path d="M75 215 C75 165 130 165 170 165 H485 C530 165 545 190 545 215 C545 240 530 265 485 265 H170 C130 265 75 265 75 215 Z" fill="#1e3a8a" fillOpacity="0.06" />
        {/* Sail / Conning tower */}
        <path d="M265 165 L278 122 H330 L342 165" fill="#ffffff" />
        <line x1="295" y1="122" x2="295" y2="92" />
        {/* Battery room */}
        <rect x="115" y="190" width="76" height="50" rx="4" fill="#daaf4c" fillOpacity="0.18" />
        {/* 3-Officer Veto Console */}
        <rect x="342" y="182" width="88" height="62" rx="6" fill="#ffffff" stroke="#9a3412" />
        <circle cx="364" cy="205" r="7" />
        <circle cx="386" cy="205" r="7" />
        <circle cx="408" cy="205" r="7" fill="#9a3412" fillOpacity="0.35" />
        <text x="386" y="232" textAnchor="middle" fill="#9a3412" stroke="none" fontSize="10" fontFamily="IBM Plex Mono, monospace">3-KEY VETO</text>
        {/* Torpedo tube */}
        <rect x="462" y="196" width="66" height="28" rx="14" fill="#9a3412" fillOpacity="0.15" />
        <text x="152" y="288" textAnchor="middle" fill="#57534e" stroke="none" fontSize="11" fontFamily="IBM Plex Mono, monospace">BATTERY</text>
        <text x="295" y="84" textAnchor="middle" fill="#57534e" stroke="none" fontSize="11" fontFamily="IBM Plex Mono, monospace">RADIO MAST</text>
        <text x="495" y="288" textAnchor="middle" fill="#57534e" stroke="none" fontSize="11" fontFamily="IBM Plex Mono, monospace">TORPEDO TUBE</text>
      </g>
    );
  }

  if (type === 'warship') {
    return (
      <g stroke="#1e3a8a" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {/* Waterline */}
        <line x1="25" y1="252" x2="575" y2="252" stroke="#1e3a8a" strokeOpacity="0.4" strokeDasharray="7 5" />
        {/* Hull */}
        <path d="M95 190 H425 L495 140 V215 L440 295 H150 L95 235 Z" fill="#1e3a8a" fillOpacity="0.06" />
        {/* Double gun decks */}
        <line x1="120" y1="215" x2="455" y2="215" strokeOpacity="0.55" />
        <line x1="140" y1="238" x2="445" y2="238" strokeOpacity="0.55" />
        {/* Gunports */}
        {[165, 205, 245, 285, 325, 365].map((gx) => (
          <rect key={gx} x={gx} y="205" width="12" height="10" fill="#141413" fillOpacity="0.7" />
        ))}
        {/* Ballast zone */}
        <path d="M180 260 H410 L392 288 H198 Z" fill="#9a3412" fillOpacity="0.18" stroke="#9a3412" />
        {/* Masts & sails */}
        <line x1="295" y1="190" x2="295" y2="42" strokeWidth="3" />
        <path d="M235 66 H355 Q340 105 355 135 H235 Q250 105 235 66 Z" fill="#ffffff" />
        <line x1="185" y1="190" x2="185" y2="92" strokeWidth="2.5" />
        {/* Stern carvings */}
        <rect x="442" y="138" width="46" height="42" rx="4" fill="#daaf4c" fillOpacity="0.28" stroke="#b45309" />
        <text x="295" y="34" textAnchor="middle" fill="#57534e" stroke="none" fontSize="11" fontFamily="IBM Plex Mono, monospace">MAINMAST &amp; SAILS</text>
        <text x="480" y="128" textAnchor="middle" fill="#57534e" stroke="none" fontSize="11" fontFamily="IBM Plex Mono, monospace">STERN</text>
        <text x="300" y="320" textAnchor="middle" fill="#9a3412" stroke="none" fontSize="11" fontFamily="IBM Plex Mono, monospace">SHALLOW BALLAST</text>
      </g>
    );
  }

  // Kodak 1975 prototype
  return (
    <g stroke="#1e3a8a" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round">
      {/* Prototype chassis */}
      <rect x="105" y="110" width="230" height="175" rx="14" fill="#1e3a8a" fillOpacity="0.06" />
      {/* Cassette recorder */}
      <rect x="128" y="190" width="88" height="68" rx="6" fill="#daaf4c" fillOpacity="0.2" />
      <circle cx="154" cy="224" r="10" fill="#ffffff" />
      <circle cx="190" cy="224" r="10" fill="#ffffff" />
      {/* Lens */}
      <circle cx="275" cy="158" r="32" fill="#ffffff" />
      <circle cx="275" cy="158" r="18" fill="#1e3a8a" fillOpacity="0.16" />
      {/* CCD sensor callout */}
      <rect x="355" y="128" width="66" height="54" rx="5" fill="#ffffff" />
      <rect x="369" y="142" width="38" height="26" fill="#0f766e" fillOpacity="0.2" stroke="#0f766e" />
      <line x1="307" y1="158" x2="355" y2="155" strokeDasharray="4 3" />
      {/* Executive veto memo */}
      <rect x="380" y="212" width="150" height="90" rx="8" fill="#faf9f7" stroke="#9a3412" />
      <text x="455" y="246" textAnchor="middle" fill="#9a3412" stroke="none" fontSize="11" fontFamily="IBM Plex Mono, monospace">BOARDROOM MEMO</text>
      <text x="455" y="270" textAnchor="middle" fill="#141413" stroke="none" fontSize="11" fontFamily="Plus Jakarta Sans, sans-serif">&ldquo;Don&apos;t tell anyone&rdquo;</text>
      <text x="172" y="308" textAnchor="middle" fill="#57534e" stroke="none" fontSize="11" fontFamily="IBM Plex Mono, monospace">CASSETTE DRIVE</text>
      <text x="388" y="114" textAnchor="middle" fill="#57534e" stroke="none" fontSize="11" fontFamily="IBM Plex Mono, monospace">0.01 MP CCD</text>
    </g>
  );
}

export function BlundersPage({slug}: {slug: string | null}) {
  const active = slug ? BLUNDERS.find((b) => b.slug === slug) ?? null : null;

  if (active) {
    return <BlunderDetailView item={active} />;
  }

  return (
    <section className="max-w-[1200px] mx-auto px-5 sm:px-8 py-12 lg:py-16">
      <div className="max-w-2xl space-y-3 mb-12">
        <p className="text-xs font-mono uppercase tracking-wider text-[#9a3412]">
          Room 04 · Spot the Fatal Flaw Museum
        </p>
        <h1 className="font-serif text-[clamp(2.2rem,4.5vw,3.4rem)] font-medium tracking-[-0.02em] leading-[1.06] text-[#141413]">
          Near-Misses &amp; Flops
        </h1>
        <p className="text-[16px] leading-relaxed text-[#57534e]">
          Inspect interactive schematics of history&apos;s costliest blind spots and
          closest calls. Tap directly on the blueprint to find the one-inch mistake that
          changed everything.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {BLUNDERS.map((b) => (
          <button
            key={b.slug}
            type="button"
            onClick={() => navigate(`/blunders/${b.slug}`)}
            className="group text-left bg-white border border-[#e6e3dd] rounded-2xl p-7 hover:border-[#9a3412] hover:shadow-[0_16px_32px_-22px_rgba(154,52,18,0.28)] transition-all cursor-pointer flex flex-col h-full"
          >
            <div className="flex items-center justify-between gap-3 mb-4">
              <span className="font-mono text-xs text-[#9a3412] bg-[#9a3412]/8 px-2.5 py-1 rounded-md font-medium">
                {b.displayDate}
              </span>
              <span className="font-mono text-xs text-[#57534e]">
                Disaster Meter: <strong className="text-[#9a3412]">{b.disasterScore}</strong>/100
              </span>
            </div>

            <h2 className="font-serif text-2xl sm:text-[26px] font-medium text-[#141413] group-hover:text-[#9a3412] transition-colors">
              {b.title}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#57534e] flex-1">
              {b.tagline}
            </p>

            {/* Mini Disaster Bar */}
            <div className="mt-5 w-full h-2.5 rounded-full bg-[#f6f5f2] overflow-hidden border border-[#efece6]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#daaf4c] via-[#c2410c] to-[#991b1b]"
                style={{width: `${b.disasterScore}%`}}
              />
            </div>

            <div className="mt-5 pt-4 border-t border-[#efece6] flex items-center justify-between text-xs">
              <span className="text-[#78716c]">{b.costStat}</span>
              <span className="font-medium text-[#9a3412] inline-flex items-center gap-1">
                Inspect blueprint
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </button>
        ))}
      </div>
    </section>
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
  }, [item.slug]);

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

      {/* Header & Disaster Meter */}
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

      {/* Interactive SVG Blueprint Card */}
      <div className="bg-[#f4f6fa] border-2 border-[#1e3a8a]/20 rounded-2xl p-4 sm:p-7 relative overflow-hidden">
        {/* Drafting Grid Background */}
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
            const strokeColor = showCorrect
              ? '#047857'
              : isWrong
                ? '#78716c'
                : '#9a3412';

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
                  fillOpacity={showCorrect ? 0.92 : isWrong ? 0.85 : 0.85}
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

        {/* Hotspot feedback row */}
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
      </div>

      {/* What Happened vs What Almost Happened Toggle */}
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
            onClick={() => navigate(`/?date=${item.dateKey}`)}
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
