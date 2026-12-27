/**
 * Efeitos sonoros leves via Web Audio API (sem dependências ou arquivos MP3 externos).
 * Respeita o estado de mudo salvo no localStorage.
 */

const MUTE_KEY = 'codigo_secreto_sound_muted';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

export function isSoundMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setSoundMuted(muted: boolean): void {
  try {
    localStorage.setItem(MUTE_KEY, String(muted));
  } catch {
    // ignore
  }
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
  delay = 0,
): void {
  if (isSoundMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export const soundEffects = {
  mark(): void {
    playTone(540, 0.06, 'sine', 0.045);
  },
  clue(): void {
    playTone(523.25, 0.11, 'triangle', 0.07, 0);
    playTone(659.25, 0.15, 'triangle', 0.07, 0.09);
  },
  correct(): void {
    playTone(587.33, 0.1, 'triangle', 0.08, 0);
    playTone(880, 0.18, 'triangle', 0.08, 0.08);
  },
  neutralOrWrong(): void {
    playTone(310, 0.12, 'sawtooth', 0.045, 0);
    playTone(220, 0.18, 'sawtooth', 0.04, 0.1);
  },
  assassin(): void {
    playTone(150, 0.25, 'sawtooth', 0.09, 0);
    playTone(110, 0.4, 'sawtooth', 0.09, 0.16);
  },
  victory(): void {
    playTone(523.25, 0.12, 'triangle', 0.08, 0);
    playTone(659.25, 0.12, 'triangle', 0.08, 0.1);
    playTone(783.99, 0.14, 'triangle', 0.08, 0.2);
    playTone(1046.5, 0.3, 'triangle', 0.09, 0.31);
  },
};
