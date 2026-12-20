import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ImageOff,
  Pause,
  Play,
  RotateCcw,
  Subtitles,
  Volume2,
  VolumeX,
  AudioLines,
} from 'lucide-react';
import {GlimpseClip} from '../types';
import {formatTimecode} from '../data/clips';
import {ambientScore, speakCaption, stopSpeech} from '../utils/audioEngine';

interface ReelPlayerProps {
  clip: GlimpseClip;
  autoPlayOnSwitch?: boolean;
}

export function ReelPlayer({clip, autoPlayOnSwitch = false}: ReelPlayerProps) {
  const [sceneIndex, setSceneIndex] = useState(0);
  const [sceneElapsed, setSceneElapsed] = useState(0);
  const [isPlaying, setIsPlaying] = useState(autoPlayOnSwitch);
  const [isFinished, setIsFinished] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [voiceOn, setVoiceOn] = useState(false);
  const [captionsOn, setCaptionsOn] = useState(true);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [videoError, setVideoError] = useState(false);
  const lastFrameRef = useRef<number | null>(null);
  const spokenSceneRef = useRef<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    setVideoError(false);
  }, [clip.videoUrl]);

  const scenes = clip.scenes;
  const activeScene = scenes[sceneIndex] ?? scenes[0];

  const sceneOffsets = useMemo(() => {
    const offsets: number[] = [];
    let acc = 0;
    for (const s of scenes) {
      offsets.push(acc);
      acc += s.durationSec;
    }
    return offsets;
  }, [scenes]);

  const totalElapsed = Math.min(
    clip.totalDurationSec,
    (sceneOffsets[sceneIndex] ?? 0) + sceneElapsed
  );

  // Reset cleanly whenever clip changes
  useEffect(() => {
    setSceneIndex(0);
    setSceneElapsed(0);
    setIsFinished(false);
    setIsPlaying(autoPlayOnSwitch);
    spokenSceneRef.current = null;
    stopSpeech();
    if (!autoPlayOnSwitch) {
      ambientScore.pause();
    }
  }, [clip.dateKey, autoPlayOnSwitch]);

  // Ambient score sync
  useEffect(() => {
    if (clip.videoUrl) return;
    if (isPlaying && soundOn && !isFinished) {
      ambientScore.start(clip.mood);
    } else {
      ambientScore.pause();
    }
  }, [isPlaying, soundOn, isFinished, clip.mood, clip.videoUrl]);

  // Speech narration sync
  useEffect(() => {
    if (clip.videoUrl) return;
    if (isPlaying && voiceOn && !isFinished && activeScene) {
      const token = `${clip.dateKey}-${activeScene.id}`;
      if (spokenSceneRef.current !== token) {
        spokenSceneRef.current = token;
        speakCaption(activeScene.caption, true);
      }
    } else {
      stopSpeech();
      if (!voiceOn) {
        spokenSceneRef.current = null;
      }
    }
  }, [isPlaying, voiceOn, isFinished, activeScene, clip.dateKey, clip.videoUrl]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      ambientScore.stop();
      stopSpeech();
    };
  }, []);

  // Playback timer loop for multi-scene prototype reels
  useEffect(() => {
    if (clip.videoUrl || !isPlaying || isFinished) {
      lastFrameRef.current = null;
      return;
    }

    let rafId = 0;
    const tick = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const delta = Math.min(0.25, (now - lastFrameRef.current) / 1000);
      lastFrameRef.current = now;

      setSceneElapsed((prev) => {
        const next = prev + delta;
        const duration = activeScene?.durationSec ?? 15;
        if (next >= duration) {
          if (sceneIndex < scenes.length - 1) {
            setSceneIndex((idx) => idx + 1);
            return 0;
          }
          setIsPlaying(false);
          setIsFinished(true);
          return duration;
        }
        return next;
      });

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, isFinished, sceneIndex, scenes.length, activeScene, clip.videoUrl]);

  const togglePlay = useCallback(() => {
    if (clip.videoUrl && videoRef.current) {
      if (videoRef.current.paused) {
        void videoRef.current.play();
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
      return;
    }
    if (isFinished) {
      setSceneIndex(0);
      setSceneElapsed(0);
      setIsFinished(false);
      spokenSceneRef.current = null;
      setIsPlaying(true);
      return;
    }
    setIsPlaying((prev) => !prev);
  }, [clip.videoUrl, isFinished]);

  const goToScene = useCallback(
    (targetIdx: number) => {
      const clamped = Math.max(0, Math.min(scenes.length - 1, targetIdx));
      setSceneIndex(clamped);
      setSceneElapsed(0);
      setIsFinished(false);
      spokenSceneRef.current = null;
    },
    [scenes.length]
  );

  const handleReplay = useCallback(() => {
    if (clip.videoUrl && videoRef.current) {
      videoRef.current.currentTime = 0;
      void videoRef.current.play();
      setIsPlaying(true);
      return;
    }
    setSceneIndex(0);
    setSceneElapsed(0);
    setIsFinished(false);
    spokenSceneRef.current = null;
    setIsPlaying(true);
  }, [clip.videoUrl]);

  const motionClass =
    activeScene?.motion === 'pan-right'
      ? 'kb-pan-right'
      : activeScene?.motion === 'zoom-out'
        ? 'kb-zoom-out'
        : 'kb-zoom-in';

  // If a real hosted Flow MP4 (Backblaze B2 / R2) is attached, render it natively.
  if (clip.videoUrl) {
    return (
      <div className="relative w-full max-w-[360px] mx-auto aspect-[9/16] rounded-2xl overflow-hidden bg-[#111110] shadow-[0_24px_60px_-20px_rgba(17,17,16,0.32)] flex items-center justify-center">
        {videoError ? (
          <div className="p-6 text-center space-y-3 text-stone-200">
            <p className="font-serif text-xl text-white">Unable to load video</p>
            <p className="text-xs text-stone-400 break-all">{clip.videoUrl}</p>
            <a
              href={clip.videoUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-block px-4 py-2 rounded-lg bg-white text-[#141413] text-xs font-medium hover:bg-stone-100 transition-colors"
            >
              Open MP4 directly
            </a>
          </div>
        ) : (
          <video
            ref={videoRef}
            src={clip.videoUrl}
            poster={clip.scenes[0]?.imageUrl}
            playsInline
            controls
            preload="metadata"
            className="w-full h-full object-contain bg-[#111110]"
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onError={() => setVideoError(true)}
          />
        )}
      </div>
    );
  }

  return (
    <div
      className="relative w-full max-w-[360px] mx-auto aspect-[9/16] rounded-2xl overflow-hidden bg-[#141413] shadow-[0_24px_60px_-20px_rgba(17,17,16,0.34)] select-none"
      role="region"
      aria-label={`Under 60 second reel for ${clip.title}`}
    >
      {/* Visual scene layer with smooth Ken Burns camera motion */}
      {scenes.map((scene, idx) => {
        const isActive = idx === sceneIndex;
        const failed = failedImages[scene.id];
        return (
          <div
            key={scene.id}
            className={`absolute inset-0 transition-opacity duration-700 ease-out ${
              isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
            }`}
          >
            {failed ? (
              <div className="w-full h-full flex flex-col items-center justify-center px-8 text-center bg-gradient-to-b from-[#1e293b] to-[#0f172a] text-stone-200">
                <ImageOff className="w-8 h-8 mb-3 opacity-70" />
                <p className="font-serif text-xl text-white">{clip.title}</p>
                <p className="mt-2 text-xs text-stone-400">{scene.chapterLabel}</p>
              </div>
            ) : (
              <img
                key={isActive ? `${scene.id}-active` : scene.id}
                src={scene.imageUrl}
                alt={scene.imageAlt}
                referrerPolicy="no-referrer"
                onError={() =>
                  setFailedImages((prev) => ({...prev, [scene.id]: true}))
                }
                style={{animationDuration: `${scene.durationSec}s`}}
                className={`w-full h-full object-cover ${
                  isActive ? motionClass : ''
                } ${!isPlaying || isFinished ? 'kb-paused' : ''}`}
              />
            )}
          </div>
        );
      })}

      {/* Contrast scrims (WCAG AA >= 4.5:1 for top metadata & bottom captions) */}
      <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/75 via-black/30 to-transparent z-20 pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-black/90 via-black/55 to-transparent z-20 pointer-events-none" />

      {/* Top progress bars & quiet chapter metadata */}
      <div className="absolute inset-x-0 top-0 z-30 p-4 space-y-3">
        <div className="flex items-center gap-1.5" role="group" aria-label="Reel progress">
          {scenes.map((scene, idx) => {
            const pct =
              idx < sceneIndex
                ? 100
                : idx === sceneIndex
                  ? Math.min(100, (sceneElapsed / scene.durationSec) * 100)
                  : 0;
            return (
              <button
                key={scene.id}
                type="button"
                onClick={() => goToScene(idx)}
                aria-label={`Jump to chapter ${idx + 1}: ${scene.chapterLabel}`}
                className="flex-1 h-2 py-[3px] flex items-center cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 rounded-full"
              >
                <span className="block w-full h-[2.5px] rounded-full bg-white/30 overflow-hidden">
                  <span
                    className="block h-full bg-white transition-[width] duration-100 ease-linear"
                    style={{width: `${pct}%`}}
                  />
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3 text-[11px] font-medium text-white/90 tracking-wide">
          <span className="truncate">{activeScene?.chapterLabel}</span>
          <span className="font-mono tabular-nums text-white/85 whitespace-nowrap shrink-0">
            {formatTimecode(totalElapsed)} / {formatTimecode(clip.totalDurationSec)}
          </span>
        </div>
      </div>

      {/* Tap surface to play / pause */}
      <button
        type="button"
        onClick={togglePlay}
        aria-label={isPlaying ? 'Pause reel' : isFinished ? 'Replay reel' : 'Play reel'}
        className="absolute inset-0 z-20 flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/80"
      >
        {(!isPlaying || isFinished) && (
          <span className="flex items-center justify-center w-16 h-16 rounded-full bg-white/95 text-[#141413] shadow-lg transition-transform duration-150 hover:scale-105">
            {isFinished ? (
              <RotateCcw className="w-6 h-6" />
            ) : (
              <Play className="w-6 h-6 ml-0.5 fill-current" />
            )}
          </span>
        )}
      </button>

      {/* Bottom captions & clean single-line media controls */}
      <div className="absolute inset-x-0 bottom-0 z-30 p-5 flex flex-col gap-4">
        {captionsOn && activeScene && (
          <p className="text-[15px] leading-[1.48] font-medium text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)] min-h-[66px]">
            {activeScene.caption}
          </p>
        )}

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/15">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="w-9 h-9 flex items-center justify-center rounded-lg text-white hover:bg-white/15 transition-colors cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : isFinished ? (
                <RotateCcw className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => goToScene(sceneIndex - 1)}
              disabled={sceneIndex === 0}
              aria-label="Previous scene"
              className="w-9 h-9 flex items-center justify-center rounded-lg text-white hover:bg-white/15 transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => goToScene(sceneIndex + 1)}
              disabled={sceneIndex === scenes.length - 1}
              aria-label="Next scene"
              className="w-9 h-9 flex items-center justify-center rounded-lg text-white hover:bg-white/15 transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setSoundOn((v) => !v)}
              title={soundOn ? 'Mute ambient score' : 'Play ambient score'}
              aria-label={soundOn ? 'Mute ambient score' : 'Play ambient score'}
              aria-pressed={soundOn}
              className={`w-9 h-9 flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                soundOn
                  ? 'bg-white/25 text-white'
                  : 'text-white/80 hover:bg-white/15 hover:text-white'
              }`}
            >
              {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setVoiceOn((v) => !v)}
              title={voiceOn ? 'Turn off narration' : 'Turn on voice narration'}
              aria-label={voiceOn ? 'Turn off narration' : 'Turn on voice narration'}
              aria-pressed={voiceOn}
              className={`w-9 h-9 flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                voiceOn
                  ? 'bg-white/25 text-white'
                  : 'text-white/80 hover:bg-white/15 hover:text-white'
              }`}
            >
              <AudioLines className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setCaptionsOn((v) => !v)}
              title={captionsOn ? 'Hide captions' : 'Show captions'}
              aria-label={captionsOn ? 'Hide captions' : 'Show captions'}
              aria-pressed={captionsOn}
              className={`w-9 h-9 flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                captionsOn
                  ? 'bg-white/25 text-white'
                  : 'text-white/80 hover:bg-white/15 hover:text-white'
              }`}
            >
              <Subtitles className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleReplay}
              title="Restart reel"
              aria-label="Restart reel"
              className="w-9 h-9 flex items-center justify-center rounded-lg text-white/80 hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
