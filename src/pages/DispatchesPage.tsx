import {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Download,
  ExternalLink,
  Info,
  Pause,
  Play,
  Radio,
  RotateCcw,
  ScrollText,
  Search,
  ShieldAlert,
  Volume2,
  VolumeX,
} from 'lucide-react';
import dispatchesData from '../data/dispatches.json';
import {DispatchMessage, LiveDispatch} from '../types/playground';
import {navigate} from '../utils/router';
import {dateKeyToPath} from '../utils/dateSlugs';
import {SITE, syncPageSeo} from '../utils/seo';
import {playLetterRustle, playMorseClick, playQuindarBeep} from '../utils/sfx';
import {downloadTelegramCard} from '../utils/shareCard';
import {trackEvent} from '../utils/analytics';
import {RoomSandBanner} from '../components/RoomSandBanner';

const DISPATCHES = dispatchesData as LiveDispatch[];

function ChannelIcon({type}: {type: LiveDispatch['channelType']}) {
  if (type === 'radio') return <Radio className="w-4 h-4" />;
  if (type === 'letter') return <ScrollText className="w-4 h-4" />;
  if (type === 'cipher') return <ShieldAlert className="w-4 h-4" />;
  return <Radio className="w-4 h-4" />;
}

const CHANNEL_FILTERS: {id: 'all' | LiveDispatch['channelType']; label: string}[] = [
  {id: 'all', label: 'All'},
  {id: 'telegraph', label: 'Telegraph'},
  {id: 'radio', label: 'Radio'},
  {id: 'letter', label: 'Letter'},
  {id: 'cipher', label: 'Cipher'},
];

export function DispatchesPage({slug}: {slug: string | null}) {
  const [query, setQuery] = useState('');
  const [channel, setChannel] = useState<'all' | LiveDispatch['channelType']>('all');

  const active = slug ? DISPATCHES.find((d) => d.slug === slug) ?? null : null;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DISPATCHES.filter((d) => {
      if (channel !== 'all' && d.channelType !== channel) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.summary.toLowerCase().includes(q) ||
        d.displayDate.toLowerCase().includes(q)
      );
    });
  }, [query, channel]);

  if (active) {
    return <DispatchReplayView dispatch={active} />;
  }

  return (
    <>
      <RoomSandBanner
        kicker={`Room 02 · Primary-Source Inbox Replay · ${DISPATCHES.length} Archives`}
        title="Live Dispatches"
        description="Read history word-for-word as it hit the wire. Replay authentic public-domain wireless logs, lunar radio transcripts, and eyewitness letters—tap any line for hidden context or download a 9:16 vintage telegram card."
        accentClass="text-[#1e3a8a]"
        shapes={[
          {id: 'telegraph', label: 'Telegraph Waves'},
          {id: 'dish', label: 'Lunar Dish'},
        ]}
        rightSlot={
          <label className="relative block w-full">
            <Search className="w-4 h-4 text-[#78716c] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search archives..."
              className="w-full h-11 pl-10 pr-4 rounded-xl border border-[#d6d3cd] bg-white text-sm text-[#141413] placeholder:text-[#78716c] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]"
            />
          </label>
        }
      />

      <section className="max-w-[1200px] mx-auto px-5 sm:px-8 py-8 lg:py-10">

      <div className="flex items-center justify-between gap-3 pb-6 mb-4 border-b border-[#e6e3dd]">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar min-w-0 flex-1">
          {CHANNEL_FILTERS.map((cf) => (
            <button
              key={cf.id}
              type="button"
              onClick={() => setChannel(cf.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                channel === cf.id
                  ? 'bg-[#141413] text-white'
                  : 'bg-[#efece6] text-[#57534e] hover:text-[#141413]'
              }`}
            >
              {cf.label}
            </button>
          ))}
        </div>
        <span className="text-xs font-mono text-[#78716c] whitespace-nowrap shrink-0">
          {filtered.length} shown
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((d) => (
          <button
            key={d.slug}
            type="button"
            onClick={() => navigate(`/dispatches/${d.slug}`)}
            className="group text-left bg-white border border-[#e6e3dd] rounded-2xl p-7 hover:border-[#1e3a8a] hover:shadow-[0_16px_32px_-22px_rgba(30,58,138,0.3)] transition-all cursor-pointer flex flex-col h-full"
          >
            <div className="flex items-center justify-between gap-3 mb-4">
              <span className="inline-flex items-center gap-1.5 text-xs font-mono font-medium px-2.5 py-1 rounded-md bg-[#f6f5f2] text-[#1e3a8a]">
                <ChannelIcon type={d.channelType} />
                {d.channelLabel}
              </span>
              <span className="font-mono text-xs text-[#78716c]">{d.displayDate}</span>
            </div>

            <h2 className="font-serif text-2xl sm:text-[26px] font-medium text-[#141413] group-hover:text-[#1e3a8a] transition-colors">
              {d.title}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#57534e] flex-1">
              {d.summary}
            </p>

            <div className="mt-6 pt-4 border-t border-[#efece6] flex items-center justify-between text-xs">
              <span className="font-mono text-[#78716c]">{d.messages.length} primary-source lines</span>
              <span className="font-medium text-[#1e3a8a] inline-flex items-center gap-1">
                Replay thread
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

function DispatchReplayView({dispatch}: {dispatch: LiveDispatch}) {
  const [visibleCount, setVisibleCount] = useState(2);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<1 | 2 | 4>(1);
  const [sfxOn, setSfxOn] = useState(true);
  const [openContextId, setOpenContextId] = useState<string | null>(
    dispatch.messages[1]?.id ?? dispatch.messages[0]?.id ?? null
  );
  const [savingId, setSavingId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setVisibleCount(2);
    setIsPlaying(false);
    setOpenContextId(dispatch.messages[1]?.id ?? dispatch.messages[0]?.id ?? null);
    syncPageSeo({
      title: `${dispatch.title} (${dispatch.displayDate}): Full Transcript & Context | DateGlimpse`,
      description: `${dispatch.summary} Replay verbatim public-domain messages with hidden context and a shareable telegram card.`,
      canonical: `${SITE}/dispatches/${dispatch.slug}`,
    });
  }, [dispatch.slug, dispatch.title, dispatch.displayDate, dispatch.summary]);

  const playChannelSfx = (msg: DispatchMessage) => {
    if (!sfxOn) return;
    if (dispatch.channelType === 'radio') playQuindarBeep(false);
    else if (dispatch.channelType === 'letter') playLetterRustle();
    else playMorseClick(msg.isKeyMoment);
  };

  useEffect(() => {
    if (!isPlaying) return;
    if (visibleCount >= dispatch.messages.length) {
      setIsPlaying(false);
      return;
    }

    const delayMs = Math.max(450, Math.round(1800 / speed));
    const timer = window.setTimeout(() => {
      const nextMsg = dispatch.messages[visibleCount];
      if (nextMsg) playChannelSfx(nextMsg);
      setVisibleCount((c) => c + 1);
      bottomRef.current?.scrollIntoView({behavior: 'smooth', block: 'nearest'});
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [isPlaying, visibleCount, speed, dispatch, sfxOn]);

  const handlePlayToggle = () => {
    if (visibleCount >= dispatch.messages.length) {
      setVisibleCount(1);
      setIsPlaying(true);
      playChannelSfx(dispatch.messages[0]);
      return;
    }
    if (!isPlaying && dispatch.messages[visibleCount]) {
      playChannelSfx(dispatch.messages[visibleCount]);
      trackEvent('dispatch_replay', {slug: dispatch.slug});
    }
    setIsPlaying((p) => !p);
  };

  const handleSaveCard = async (msg: DispatchMessage) => {
    setSavingId(msg.id);
    try {
      await downloadTelegramCard(dispatch, msg);
      trackEvent('telegram_png_saved', {slug: dispatch.slug});
    } finally {
      window.setTimeout(() => setSavingId(null), 600);
    }
  };

  const visibleMessages = dispatch.messages.slice(0, visibleCount);
  const finished = visibleCount >= dispatch.messages.length;

  return (
    <section className="max-w-[960px] mx-auto px-5 sm:px-8 py-10 lg:py-14">
      <button
        type="button"
        onClick={() => navigate('/dispatches')}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#57534e] hover:text-[#141413] mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Live Dispatches
      </button>

      {/* Header Card */}
      <div className="bg-white border border-[#e6e3dd] rounded-2xl p-6 sm:p-8 mb-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium px-2.5 py-1 rounded-md bg-[#1e3a8a]/8 text-[#1e3a8a]">
            <ChannelIcon type={dispatch.channelType} />
            {dispatch.channelLabel}
          </span>
          <span className="font-mono text-xs text-[#78716c]">{dispatch.displayDate}</span>
        </div>

        <div>
          <h1 className="font-serif text-[clamp(1.9rem,4vw,2.75rem)] font-medium leading-[1.08] tracking-[-0.02em] text-[#141413]">
            {dispatch.title}
          </h1>
          <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-[#57534e]">
            {dispatch.summary}
          </p>
        </div>

        {/* Replay Control Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#efece6]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePlayToggle}
              className="h-10 px-4 rounded-lg bg-[#141413] text-white text-sm font-medium hover:bg-[#292524] transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {isPlaying ? 'Pause' : finished ? 'Replay' : 'Play Log'}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setVisibleCount(dispatch.messages.length);
              }}
              className="h-10 px-3.5 rounded-lg border border-[#d6d3cd] bg-white text-xs font-medium text-[#292524] hover:border-[#1e3a8a] transition-colors cursor-pointer"
            >
              Show all ({dispatch.messages.length})
            </button>

            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setVisibleCount(1);
              }}
              aria-label="Restart transcript"
              className="h-10 px-3 rounded-lg border border-[#d6d3cd] bg-white text-[#292524] hover:border-[#1e3a8a] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg bg-[#efece6] p-0.5 text-xs font-mono">
              {([1, 2, 4] as const).map((s) => (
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
            <button
              type="button"
              onClick={() => setSfxOn((s) => !s)}
              aria-label={sfxOn ? 'Mute dispatch SFX' : 'Enable dispatch SFX'}
              className="h-9 w-9 rounded-lg border border-[#d6d3cd] bg-white flex items-center justify-center text-[#292524] hover:border-[#1e3a8a] cursor-pointer"
            >
              {sfxOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-[#a8a29e]" />}
            </button>
          </div>
        </div>
      </div>

      {/* Thread Viewport */}
      <div className="bg-[#f4f1ea] border border-[#e2ddd2] rounded-2xl p-5 sm:p-8 space-y-4">
        <p className="text-center text-xs font-mono text-[#78716c] pb-2">
          Showing {visibleCount} of {dispatch.messages.length} lines · Tap any message for Hidden Context
        </p>

        {visibleMessages.map((msg) => {
          const isOpen = openContextId === msg.id;
          const isSystem = msg.align === 'system';
          const isRight = msg.align === 'right';

          return (
            <div
              key={msg.id}
              className={`msg-enter flex flex-col ${
                isSystem ? 'items-center' : isRight ? 'items-end' : 'items-start'
              }`}
            >
              <button
                type="button"
                onClick={() => setOpenContextId(isOpen ? null : msg.id)}
                className={`text-left transition-all cursor-pointer ${
                  isSystem
                    ? 'w-full max-w-xl bg-[#141413] text-white rounded-xl px-5 py-4'
                    : isRight
                      ? 'max-w-[92%] sm:max-w-[78%] bg-[#1e3a8a] text-white rounded-2xl rounded-tr-sm px-5 py-4'
                      : 'max-w-[92%] sm:max-w-[78%] bg-white border border-[#ded9cf] text-[#141413] rounded-2xl rounded-tl-sm px-5 py-4'
                } ${msg.isKeyMoment ? 'ring-2 ring-[#daaf4c]/70' : ''}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] font-mono opacity-80 mb-1.5">
                  <span className="font-medium">
                    {msg.sender} · {msg.role}
                  </span>
                  <span>{msg.timestamp}</span>
                </div>
                <p
                  className={`text-[15px] sm:text-[16px] leading-relaxed ${
                    dispatch.channelType === 'telegraph' || dispatch.channelType === 'cipher'
                      ? 'font-mono text-[14px]'
                      : 'font-serif text-[17px]'
                  }`}
                >
                  {msg.text}
                </p>
                <div className="mt-2.5 flex items-center justify-between gap-3 text-[11px] opacity-75">
                  <span className="inline-flex items-center gap-1">
                    <Info className="w-3 h-3" />
                    {isOpen ? 'Hide context' : 'Tap for hidden context'}
                  </span>
                  {msg.isKeyMoment && (
                    <span className="font-mono text-[#daaf4c]">Key Moment</span>
                  )}
                </div>
              </button>

              {isOpen && (
                <div
                  className={`mt-2 max-w-[92%] sm:max-w-[78%] rounded-xl bg-white border border-[#d6d3cd] px-4 py-3.5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isSystem ? 'w-full max-w-xl' : ''
                  }`}
                >
                  <p className="text-xs sm:text-sm leading-relaxed text-[#44403c]">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wide text-[#1e3a8a] mr-1.5">
                      Hidden Context:
                    </span>
                    {msg.hiddenContext}
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleSaveCard(msg)}
                    className="h-9 px-3.5 rounded-lg border border-[#141413] bg-[#faf9f7] text-xs font-medium text-[#141413] hover:bg-[#141413] hover:text-white transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {savingId === msg.id ? 'Saved!' : '9:16 Telegram PNG'}
                  </button>
                </div>
              )}
            </div>
          );
        })}

        <div ref={bottomRef} />
      </div>

      {/* Footer Attribution & Calendar Link */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#57534e]">
        <div className="space-y-1">
          <p>{dispatch.sourceCredit}</p>
          <a
            href={dispatch.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[#1e3a8a] hover:underline underline-offset-4"
          >
            Read archive entry
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        <button
          type="button"
          onClick={() => navigate(dateKeyToPath(dispatch.dateKey))}
          className="h-10 px-4 rounded-lg bg-[#1e3a8a] text-white text-sm font-medium hover:bg-[#172e6e] transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <Calendar className="w-4 h-4" />
          Open {dispatch.displayDate} on Calendar
        </button>
      </div>
    </section>
  );
}
