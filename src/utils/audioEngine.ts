/**
 * Lightweight, zero-asset Web Audio documentary underscore.
 * Gives the prototype clips atmospheric warmth without external MP3 dependencies.
 * Replaced automatically when a finished Flow + Flow Music MP4 is attached via `videoUrl`.
 */
class AmbientScoreEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private nodes: OscillatorNode[] = [];
  private activeMood: 'hearth' | 'lunar' | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    return this.ctx;
  }

  start(mood: 'hearth' | 'lunar') {
    if (this.activeMood === mood && this.nodes.length > 0) {
      this.resume();
      return;
    }
    this.stop();

    const ctx = this.ensureContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(0.045, ctx.currentTime + 1.4);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = mood === 'hearth' ? 540 : 420;
    filter.connect(master);
    master.connect(ctx.destination);

    // Warm D-major / A-major pad for 1843 London; open suspended fifths for 1969 Apollo
    const freqs =
      mood === 'hearth' ? [146.83, 220.0, 293.66, 369.99] : [110.0, 164.81, 220.0, 329.63];

    const oscillators: OscillatorNode[] = freqs.map((freq, idx) => {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = mood === 'hearth' ? (idx % 2 === 0 ? 'sine' : 'triangle') : 'sine';
      osc.frequency.value = freq;
      osc.detune.value = (idx - 1.5) * 3.5;
      oscGain.gain.value = idx === 0 ? 0.35 : 0.16;
      osc.connect(oscGain);
      oscGain.connect(filter);
      osc.start();
      return osc;
    });

    this.masterGain = master;
    this.nodes = oscillators;
    this.activeMood = mood;
  }

  resume() {
    if (!this.ctx || !this.masterGain) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
    this.masterGain.gain.setTargetAtTime(0.045, this.ctx.currentTime, 0.35);
  }

  pause() {
    if (!this.ctx || !this.masterGain) return;
    this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
    this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.25);
  }

  stop() {
    for (const osc of this.nodes) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    }
    this.nodes = [];
    if (this.masterGain) {
      try {
        this.masterGain.disconnect();
      } catch {
        // Ignore
      }
      this.masterGain = null;
    }
    this.activeMood = null;
  }
}

export const ambientScore = new AmbientScoreEngine();

export function speakCaption(text: string, enabled: boolean) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  if (!enabled) return;
  const utter = new SpeechSynthesisUtterance(text);
  utter.rate = 0.96;
  utter.pitch = 0.96;
  utter.volume = 0.9;
  window.speechSynthesis.speak(utter);
}

export function stopSpeech() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
}
