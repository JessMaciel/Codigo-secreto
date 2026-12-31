/**
 * Efeitos sonoros leves via Web Audio API (sem dependências ou arquivos MP3 externos).
 * Inclui try/catch para compatibilidade com iOS Safari e desbloqueio seguro no primeiro toque.
 */

const MUTE_KEY = 'codigo_secreto_sound_muted';

let audioCtx: AudioContext | null = null;
let gestureRegistered = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!audioCtx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctx) {
        audioCtx = new Ctx();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      void audioCtx.resume().catch(() => {
        // iOS Safari pode bloquear fora de um gesto do usuário
      });
    }
    return audioCtx;
  } catch {
    return null;
  }
}

export function registerAudioUnlock(): void {
  if (typeof window === 'undefined' || gestureRegistered) return;
  gestureRegistered = true;

  const unlock = () => {
    try {
      const ctx = getAudioContext();
      if (ctx && ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
    } catch {
      // ignora
    }
  };

  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('touchstart', unlock, { passive: true });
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
  try {
    const ctx = getAudioContext();
    if (!ctx || ctx.state === 'suspended') return;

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
  } catch {
    // ignora falhas transitórias de áudio no navegador
  }
}

export const soundEffects = {
  mark(): void {
    playTone(540, 0.06, 'sine', 0.045);
  },
  betLocked(): void {
    playTone(620, 0.07, 'sine', 0.055, 0);
    playTone(780, 0.1, 'sine', 0.055, 0.06);
  },
  tick(): void {
    playTone(880, 0.045, 'sine', 0.04);
  },
  timeout(): void {
    playTone(440, 0.12, 'sawtooth', 0.05, 0);
    playTone(300, 0.22, 'sawtooth', 0.05, 0.11);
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
  // Alameda Colonial sound effects
  diceRoll(): void {
    playTone(280, 0.04, 'triangle', 0.05, 0);
    playTone(390, 0.04, 'triangle', 0.05, 0.045);
    playTone(520, 0.06, 'triangle', 0.06, 0.09);
  },
  takeTile(): void {
    playTone(460, 0.06, 'sine', 0.055, 0);
    playTone(620, 0.08, 'sine', 0.055, 0.05);
  },
  buildTile(): void {
    playTone(330, 0.07, 'triangle', 0.07, 0);
    playTone(495, 0.11, 'triangle', 0.075, 0.055);
  },
  combo(): void {
    playTone(523.25, 0.08, 'triangle', 0.075, 0);
    playTone(659.25, 0.08, 'triangle', 0.075, 0.07);
    playTone(783.99, 0.14, 'triangle', 0.08, 0.14);
  },
  districtComplete(): void {
    playTone(587.33, 0.09, 'triangle', 0.08, 0);
    playTone(739.99, 0.09, 'triangle', 0.08, 0.08);
    playTone(880, 0.11, 'triangle', 0.085, 0.16);
    playTone(1174.66, 0.22, 'triangle', 0.09, 0.25);
  },
  epochEnd(): void {
    playTone(392, 0.11, 'sine', 0.065, 0);
    playTone(523.25, 0.16, 'sine', 0.07, 0.1);
  },
};
