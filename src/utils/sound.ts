export type SoundEffectKind = 'positive' | 'deduct' | 'celebrate' | 'tap' | 'save';

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) {
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType,
  gainPeak: number
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playSound(kind: SoundEffectKind, enabled: boolean = true): void {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (kind === 'positive') {
      playTone(ctx, 523.25, 0, 0.14, 'triangle', 0.14); // C5
      playTone(ctx, 659.25, 0.07, 0.16, 'triangle', 0.14); // E5
      playTone(ctx, 783.99, 0.14, 0.22, 'sine', 0.16); // G5
      playTone(ctx, 1046.5, 0.22, 0.28, 'sine', 0.14); // C6
    } else if (kind === 'deduct') {
      playTone(ctx, 329.63, 0, 0.16, 'sine', 0.13); // E4
      playTone(ctx, 261.63, 0.12, 0.24, 'sine', 0.13); // C4
    } else if (kind === 'celebrate') {
      playTone(ctx, 587.33, 0, 0.12, 'triangle', 0.14); // D5
      playTone(ctx, 739.99, 0.08, 0.14, 'triangle', 0.14); // F#5
      playTone(ctx, 880.0, 0.16, 0.18, 'triangle', 0.15); // A5
      playTone(ctx, 1174.66, 0.24, 0.34, 'sine', 0.16); // D6
    } else if (kind === 'save') {
      playTone(ctx, 440.0, 0, 0.11, 'sine', 0.1);
      playTone(ctx, 587.33, 0.08, 0.18, 'sine', 0.11);
    } else {
      playTone(ctx, 660.0, 0, 0.06, 'sine', 0.06);
    }
  } catch {
    // ignore audio failures if blocked by browser policy
  }
}
