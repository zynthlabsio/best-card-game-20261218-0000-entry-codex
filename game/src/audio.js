// Procedural WebAudio sounds: no audio files, everything is synthesized.
// The context is created on the first user gesture; headless runs stay silent.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      return null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = 0) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    try {
      const t0 = ac.currentTime + when;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain).connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch {
      // Audio is decoration: never let it break the game.
    }
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    play() { tone(660, 0.09, 'triangle', 0.12); tone(990, 0.07, 'sine', 0.07, 0.03); },
    hit() { tone(180, 0.16, 'sawtooth', 0.14, 0, 70); tone(90, 0.12, 'square', 0.08, 0, 50); },
    block() { tone(320, 0.1, 'sine', 0.1, 0, 220); },
    draw() { tone(520, 0.06, 'sine', 0.07); tone(780, 0.06, 'sine', 0.06, 0.05); },
    coin() { tone(880, 0.08, 'sine', 0.1); tone(1318, 0.12, 'sine', 0.1, 0.07); },
    turn() { tone(440, 0.07, 'triangle', 0.08); },
    win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.12, i * 0.11)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.28, 'sawtooth', 0.08, i * 0.13)); },
  };
}
