import {useEffect, useMemo, useState} from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  Flame,
  RotateCcw,
  Share2,
  Trophy,
} from 'lucide-react';
import {BLUNDERS, DISPATCHES, OBJECTS, RACES} from '../data/crosslinks';
import {DailyChallengeRecord, RoomId} from '../types/playground';
import {navigate} from '../utils/router';
import {playFlawFound, playSuccessChime, playWrongTap} from '../utils/sfx';
import {trackEvent} from '../utils/analytics';
import {RoomSandBanner} from '../components/RoomSandBanner';

const STORAGE_KEY = 'dateglimpse.daily.v1';

interface ChallengeQuestion {
  id: string;
  prompt: string;
  excerpt?: string;
  options: {id: string; label: string}[];
  correctId: string;
  explanation: string;
  sourceHref: string;
  sourceLabel: string;
}

type ChallengeRoom = Exclude<RoomId, 'today' | 'daily'>;

const ROOM_META: Record<ChallengeRoom, {label: string; title: string; emoji: string}> = {
  objects: {label: 'Object Dominoes', title: 'Fix the Domino Chain', emoji: '🁢'},
  dispatches: {label: 'Live Dispatches', title: 'Who Sent This Dispatch?', emoji: '📡'},
  races: {label: 'Rise & Fall Races', title: 'Who Was #1 in That Year?', emoji: '📊'},
  blunders: {label: 'Near-Misses & Flops', title: 'Spot the Fatal Flaw', emoji: '🔍'},
};

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getYesterdayIso(todayIso: string): string {
  const [y, m, d] = todayIso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function roomForDate(dateIso: string): ChallengeRoom {
  const [y, m, d] = dateIso.split('-').map(Number);
  const dow = new Date(y, m - 1, d).getDay(); // 0=Sun..6=Sat
  const map: Record<number, ChallengeRoom> = {
    1: 'objects',    // Mon
    2: 'dispatches', // Tue
    3: 'races',      // Wed
    4: 'blunders',   // Thu
    5: 'objects',    // Fri
    6: 'dispatches', // Sat
    0: 'races',      // Sun
  };
  return map[dow] ?? 'objects';
}

function buildQuestions(dateIso: string, room: ChallengeRoom): ChallengeQuestion[] {
  const seed = hashSeed(dateIso);

  if (room === 'objects') {
    const picked = [0, 1, 2].map((i) => OBJECTS[(seed + i * 3) % OBJECTS.length]);
    return picked.map((obj, idx) => {
      const targetStep = obj.dominoes[Math.min(3, obj.dominoes.length - 1)];
      const distractors = OBJECTS.filter((o) => o.slug !== obj.slug)
        .slice(0, 3)
        .map((o) => ({id: o.slug, label: `${o.dominoes[3].headline} (${o.name})`}));
      const opts = [
        {id: obj.slug, label: `${targetStep.headline}`},
        ...distractors.slice(0, 2).map((d) => ({id: d.id, label: d.label.split(' (')[0]})),
      ].sort((a, b) => hashSeed(a.id + dateIso + idx) - hashSeed(b.id + dateIso + idx));

      return {
        id: `obj-q-${idx}`,
        prompt: `Which milestone belongs in the ${obj.name} domino chain (${targetStep.year})?`,
        excerpt: `Context: ${obj.tagline}`,
        options: opts,
        correctId: obj.slug,
        explanation: `${obj.name} (${targetStep.year}): ${targetStep.detail}`,
        sourceHref: `/objects/${obj.slug}`,
        sourceLabel: `Explore ${obj.name} chain`,
      };
    });
  }

  if (room === 'dispatches') {
    const allKeyMsgs = DISPATCHES.flatMap((d) =>
      d.messages.filter((m) => m.isKeyMoment).map((m) => ({dispatch: d, msg: m}))
    );
    const chosen = [0, 1, 2].map((i) => allKeyMsgs[(seed + i * 5) % allKeyMsgs.length]);
    return chosen.map(({dispatch, msg}, idx) => {
      const others = DISPATCHES.filter((d) => d.slug !== dispatch.slug)
        .slice(0, 2)
        .map((d) => ({id: d.slug, label: d.title}));
      const opts = [{id: dispatch.slug, label: dispatch.title}, ...others].sort(
        (a, b) => hashSeed(a.id + dateIso + idx) - hashSeed(b.id + dateIso + idx)
      );
      return {
        id: `disp-q-${idx}`,
        prompt: 'Which primary-source archive sent this exact line?',
        excerpt: `“${msg.text}”`,
        options: opts,
        correctId: dispatch.slug,
        explanation: `${msg.sender} (${dispatch.displayDate}): ${msg.hiddenContext}`,
        sourceHref: `/dispatches/${dispatch.slug}`,
        sourceLabel: `Replay ${dispatch.title}`,
      };
    });
  }

  if (room === 'races') {
    const candidates = RACES.flatMap((r) =>
      r.frames.map((f) => ({race: r, frame: f}))
    );
    const chosen = [0, 1, 2].map((i) => candidates[(seed + i * 7) % candidates.length]);
    return chosen.map(({race, frame}, idx) => {
      const sorted = [...frame.entries].sort((a, b) => b.value - a.value);
      const winner = sorted[0];
      const opts = sorted.slice(0, 3).map((e) => ({id: e.id, label: e.label})).sort(
        (a, b) => hashSeed(a.id + dateIso + idx) - hashSeed(b.id + dateIso + idx)
      );
      const yrLabel = frame.label ?? (frame.year < 0 ? `${Math.abs(frame.year)} BCE` : String(frame.year));
      return {
        id: `race-q-${idx}`,
        prompt: `In ${race.title}, who was #1 in ${yrLabel}?`,
        excerpt: `Metric: ${race.unit}`,
        options: opts,
        correctId: winner.id,
        explanation: `${winner.label} led in ${yrLabel}. ${winner.note}`,
        sourceHref: `/races/${race.slug}`,
        sourceLabel: `Play ${race.title}`,
      };
    });
  }

  // blunders
  const picked = [0, 1, 2].map((i) => BLUNDERS[(seed + i) % BLUNDERS.length]);
  return picked.map((b, idx) => {
    const fatal = b.hotspots.find((h) => h.isFatalFlaw) ?? b.hotspots[0];
    const others = b.hotspots.filter((h) => !h.isFatalFlaw).slice(0, 2);
    const opts = [fatal, ...others].map((h) => ({id: h.id, label: h.label})).sort(
      (a, b) => hashSeed(a.id + dateIso + idx) - hashSeed(b.id + dateIso + idx)
    );
    return {
      id: `blund-q-${idx}`,
      prompt: `What was the exact fatal flaw in ${b.title} (${b.year})?`,
      excerpt: b.tagline,
      options: opts,
      correctId: fatal.id,
      explanation: b.fatalFlawSummary,
      sourceHref: `/blunders/${b.slug}`,
      sourceLabel: `Inspect ${b.title} blueprint`,
    };
  });
}

export function loadDailyRecord(): DailyChallengeRecord {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {lastCompletedDate: null, streak: 0, bestStreak: 0, history: {}};
    const parsed = JSON.parse(raw) as DailyChallengeRecord;
    return {
      lastCompletedDate: parsed.lastCompletedDate ?? null,
      streak: typeof parsed.streak === 'number' ? parsed.streak : 0,
      bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
      history: parsed.history && typeof parsed.history === 'object' ? parsed.history : {},
    };
  } catch {
    return {lastCompletedDate: null, streak: 0, bestStreak: 0, history: {}};
  }
}

export function DailyChallengePage() {
  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  const challengeDate = params.get('challenge') || getTodayIso();
  const beatScoreRaw = params.get('beat');
  const beatScore = beatScoreRaw !== null ? Number(beatScoreRaw) : null;

  const room = useMemo(() => roomForDate(challengeDate), [challengeDate]);
  const meta = ROOM_META[room];
  const questions = useMemo(() => buildQuestions(challengeDate, room), [challengeDate, room]);

  const [record, setRecord] = useState<DailyChallengeRecord>(() => loadDailyRecord());
  const [phase, setPhase] = useState<'intro' | 'playing' | 'done'>(() =>
    loadDailyRecord().history[challengeDate] ? 'done' : 'intro'
  );
  const [qIdx, setQIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [pickedOption, setPickedOption] = useState<string | null>(null);
  const [copiedMode, setCopiedMode] = useState<'share' | 'beat' | null>(null);

  useEffect(() => {
    if (phase !== 'playing' || pickedOption !== null) return;
    if (secondsLeft <= 0) {
      setAnswers((prev) => {
        const padded = [...prev];
        while (padded.length < questions.length) padded.push(false);
        finishChallenge(padded);
        return padded;
      });
      return;
    }
    const id = window.setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, secondsLeft, pickedOption, questions.length]);

  const finishChallenge = (finalAnswers: boolean[]) => {
    const score = finalAnswers.filter(Boolean).length;
    const emojis = finalAnswers.map((ok) => (ok ? '🟩' : '⬜')).join('');
    const current = loadDailyRecord();
    const yesterday = getYesterdayIso(challengeDate);
    const alreadyDone = Boolean(current.history[challengeDate]);

    const nextStreak = alreadyDone
      ? current.streak
      : current.lastCompletedDate === yesterday
        ? current.streak + 1
        : 1;

    const updated: DailyChallengeRecord = {
      lastCompletedDate: alreadyDone ? current.lastCompletedDate : challengeDate,
      streak: nextStreak,
      bestStreak: Math.max(current.bestStreak, nextStreak),
      history: {
        ...current.history,
        [challengeDate]: {score, total: questions.length, room, emojis},
      },
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore quota issues
    }
    setRecord(updated);
    setPhase('done');
    window.dispatchEvent(new Event('dateglimpse:streak'));
    playSuccessChime();
    trackEvent('daily_complete', {room, score, streak: nextStreak});
  };

  const handleSelectOption = (optionId: string) => {
    if (pickedOption !== null) return;
    const q = questions[qIdx];
    const ok = optionId === q.correctId;
    setPickedOption(optionId);
    if (ok) playFlawFound();
    else playWrongTap();
    setAnswers((prev) => [...prev, ok]);
  };

  const handleNext = () => {
    if (qIdx + 1 >= questions.length) {
      finishChallenge(answers);
      return;
    }
    setQIdx((i) => i + 1);
    setPickedOption(null);
  };

  const handleReplay = () => {
    setQIdx(0);
    setSecondsLeft(60);
    setAnswers([]);
    setPickedOption(null);
    setPhase('playing');
  };

  const doneEntry = record.history[challengeDate];
  const displayScore = doneEntry?.score ?? answers.filter(Boolean).length;
  const displayEmojis = doneEntry?.emojis ?? answers.map((ok) => (ok ? '🟩' : '⬜')).join('');

  const handleCopyShare = async (mode: 'share' | 'beat') => {
    const shareUrl = `${window.location.origin}/daily?challenge=${challengeDate}&beat=${displayScore}`;
    const text =
      mode === 'beat'
        ? `I scored ${displayScore}/${questions.length} on today's DateGlimpse Daily Challenge (${meta.label}). Beat my score: ${shareUrl}`
        : `DateGlimpse Daily · ${challengeDate} ${meta.emoji}\n${meta.title}: ${displayScore}/${questions.length}\n${displayEmojis} · 🔥 ${record.streak} streak\n${shareUrl}`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback ignored
    }
    setCopiedMode(mode);
    window.setTimeout(() => setCopiedMode(null), 2200);
  };

  const activeQ = questions[qIdx];

  return (
    <>
      <RoomSandBanner
        narrow
        kicker={`${challengeDate} · Rotating Daily Challenge`}
        title={meta.title}
        description="One fresh 60-second challenge every day, rotating Mon–Sun across Object Dominoes, Live Dispatches, Rise & Fall Races, and Near-Misses & Flops."
        accentClass="text-[#8e6134]"
        shapes={[
          {id: 'sundial', label: 'Bronze Sundial'},
          {id: 'hourglass', label: '60s Hourglass'},
        ]}
        rightSlot={
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-[#e5dfd3] font-mono text-sm">
            <Flame className="w-4 h-4 text-[#b45309]" />
            <span className="font-semibold text-[#141413]">{record.streak}</span>
            <span className="text-[#78716c] text-xs">day streak</span>
          </div>
        }
      />

      <section className="max-w-[780px] mx-auto px-5 sm:px-8 py-8 lg:py-12">
        {/* Incoming Friend Challenge Banner */}
        {beatScore !== null && !Number.isNaN(beatScore) && phase !== 'done' && (
          <div className="mb-6 rounded-xl bg-[#1e3a8a] text-white px-5 py-3.5 flex items-center justify-between gap-3 text-sm">
            <span>
              A friend scored <strong>{beatScore}/{questions.length}</strong> on{' '}
              <span className="font-mono">{challengeDate}</span>. Can you beat them?
            </span>
            <Trophy className="w-4 h-4 text-[#daaf4c] shrink-0" />
          </div>
        )}

      {phase === 'intro' && (
        <div className="bg-white border border-[#e6e3dd] rounded-2xl p-8 sm:p-10 space-y-6">
          <div className="flex items-center gap-3 text-xs font-mono text-[#57534e]">
            <span className="px-2.5 py-1 rounded bg-[#f6f5f2] text-[#1e3a8a] font-medium">
              {meta.emoji} {meta.label}
            </span>
            <span>·</span>
            <span>3 quick rounds</span>
            <span>·</span>
            <span>60 seconds</span>
          </div>
          <p className="text-[16px] leading-relaxed text-[#44403c]">
            One fresh 60-second challenge every day, rotating Mon–Sun across Object
            Dominoes, Live Dispatches, Rise &amp; Fall Races, and Near-Misses &amp; Flops.
            Zero login—your streak lives privately on your device.
          </p>
          <button
            type="button"
            onClick={() => {
              trackEvent('daily_start', {room});
              setPhase('playing');
            }}
            className="h-12 px-6 rounded-xl bg-[#1e3a8a] text-white text-sm font-medium hover:bg-[#172e6e] transition-colors inline-flex items-center gap-2 cursor-pointer"
          >
            Start 60-Second Challenge
            <ArrowRight className="w-4 h-4" />
          </button>

          {/* Rotation legend */}
          <div className="pt-6 border-t border-[#efece6] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-[#57534e]">
            <div><strong className="text-[#141413]">Mon / Fri:</strong> Dominoes</div>
            <div><strong className="text-[#141413]">Tue / Sat:</strong> Dispatches</div>
            <div><strong className="text-[#141413]">Wed / Sun:</strong> Races</div>
            <div><strong className="text-[#141413]">Thu:</strong> Fatal Flaw</div>
          </div>
        </div>
      )}

      {phase === 'playing' && activeQ && (
        <div className="bg-white border border-[#e6e3dd] rounded-2xl p-6 sm:p-9 space-y-6">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-[#57534e]">
              ROUND {qIdx + 1} OF {questions.length}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-semibold ${
                secondsLeft <= 15
                  ? 'bg-[#991b1b]/10 text-[#991b1b]'
                  : 'bg-[#f6f5f2] text-[#141413]'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              {secondsLeft}s
            </span>
          </div>

          <h2 className="font-serif text-2xl sm:text-[26px] font-medium text-[#141413] leading-snug">
            {activeQ.prompt}
          </h2>

          {activeQ.excerpt && (
            <div className="rounded-xl bg-[#faf9f7] border-l-4 border-[#daaf4c] px-5 py-4 text-sm sm:text-[15px] italic text-[#44403c]">
              {activeQ.excerpt}
            </div>
          )}

          <div className="space-y-3">
            {activeQ.options.map((opt) => {
              const isPicked = pickedOption === opt.id;
              const isCorrect = opt.id === activeQ.correctId;
              let style =
                'bg-white border-[#d6d3cd] text-[#141413] hover:border-[#1e3a8a]';
              if (pickedOption !== null) {
                if (isCorrect) style = 'bg-[#ecfdf5] border-[#047857] text-[#064e3b]';
                else if (isPicked) style = 'bg-[#fef2f2] border-[#991b1b] text-[#7f1d1d]';
                else style = 'bg-[#f6f5f2] border-[#e6e3dd] text-[#78716c]';
              }
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={pickedOption !== null}
                  onClick={() => handleSelectOption(opt.id)}
                  className={`w-full text-left px-5 py-4 rounded-xl border text-sm sm:text-[15px] font-medium transition-colors cursor-pointer disabled:cursor-default ${style}`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {pickedOption !== null && (
            <div className="pt-5 border-t border-[#efece6] space-y-4">
              <p className="text-sm leading-relaxed text-[#44403c]">
                <strong className="text-[#141413]">
                  {pickedOption === activeQ.correctId ? 'Correct! ' : 'Not quite. '}
                </strong>
                {activeQ.explanation}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => navigate(activeQ.sourceHref)}
                  className="text-xs font-medium text-[#1e3a8a] hover:underline underline-offset-4 cursor-pointer"
                >
                  {activeQ.sourceLabel} →
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  className="h-10 px-5 rounded-lg bg-[#141413] text-white text-sm font-medium hover:bg-[#292524] transition-colors inline-flex items-center gap-2 cursor-pointer"
                >
                  {qIdx + 1 >= questions.length ? 'See Results' : 'Next Question'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {phase === 'done' && (
        <div className="bg-white border border-[#e6e3dd] rounded-2xl p-8 sm:p-10 text-center space-y-6">
          <div className="text-4xl tracking-widest" aria-label="Score grid">
            {displayEmojis}
          </div>
          <div>
            <p className="font-mono text-xs uppercase tracking-wider text-[#1e3a8a]">
              {challengeDate} Complete
            </p>
            <h2 className="font-serif text-4xl font-medium text-[#141413] mt-1">
              {displayScore} / {questions.length}
            </h2>
            <p className="text-sm text-[#57534e] mt-2">
              Streak: <strong className="text-[#141413]">{record.streak}</strong> · Best:{' '}
              <strong className="text-[#141413]">{record.bestStreak}</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => void handleCopyShare('share')}
              className="h-11 px-5 rounded-lg bg-[#141413] text-white text-sm font-medium hover:bg-[#292524] transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              {copiedMode === 'share' ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
              {copiedMode === 'share' ? 'Copied Emoji Card!' : 'Share Emoji Card'}
            </button>
            <button
              type="button"
              onClick={() => void handleCopyShare('beat')}
              className="h-11 px-5 rounded-lg border border-[#1e3a8a] bg-[#faf9f7] text-[#1e3a8a] text-sm font-medium hover:bg-[#1e3a8a]/8 transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              {copiedMode === 'beat' ? <Check className="w-4 h-4" /> : <Trophy className="w-4 h-4" />}
              {copiedMode === 'beat' ? 'Challenge Link Copied!' : 'Beat My Score Link'}
            </button>
          </div>

          <div className="pt-5 border-t border-[#efece6] flex flex-wrap items-center justify-center gap-4 text-xs">
            <button
              type="button"
              onClick={handleReplay}
              className="inline-flex items-center gap-1 text-[#57534e] hover:text-[#141413] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Practice again
            </button>
            <button
              type="button"
              onClick={() => navigate(`/${room}`)}
              className="text-[#1e3a8a] font-medium hover:underline underline-offset-4 cursor-pointer"
            >
              Explore {meta.label} →
            </button>
          </div>
        </div>
      )}
      </section>
    </>
  );
}
