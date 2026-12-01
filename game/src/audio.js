// All sound is synthesized with WebAudio at run time: short oscillator blips for
// actions and a quiet plucked-note loop for music. No audio files are shipped,
// so the game loads nothing over the network and stays silent until the player
// first interacts (browsers keep the context suspended before that).

const NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5]; // C5 pentatonic

export function createAudio() {
  let context = null;
  let muted = false;
  let musicTimer = null;
  let noteIndex = 0;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(frequency, seconds, type, gainValue, when = 0) {
    const ctx = ensure();
    if (!ctx || muted) return;
    try {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      const start = ctx.currentTime + when;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
      oscillator.connect(gain).connect(ctx.destination);
      oscillator.start(start);
      oscillator.stop(start + seconds + 0.05);
    } catch {
      // Sound is decoration: a failure here never breaks the game.
    }
  }

  function resume() {
    const ctx = ensure();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  return {
    /** Call from the first user gesture so later sounds are allowed to play. */
    unlock() {
      resume();
      this.startMusic();
    },
    plant() {
      tone(392, 0.12, 'triangle', 0.12);
      tone(523.25, 0.14, 'triangle', 0.1, 0.07);
    },
    water() {
      tone(880, 0.1, 'sine', 0.07);
      tone(659.25, 0.16, 'sine', 0.07, 0.08);
      tone(523.25, 0.2, 'sine', 0.06, 0.16);
    },
    harvest() {
      tone(659.25, 0.1, 'triangle', 0.12);
      tone(783.99, 0.1, 'triangle', 0.12, 0.08);
      tone(1046.5, 0.18, 'triangle', 0.12, 0.16);
    },
    coin() {
      tone(1318.5, 0.09, 'sine', 0.1);
      tone(1567.98, 0.16, 'sine', 0.09, 0.07);
    },
    error() {
      tone(196, 0.16, 'square', 0.05);
    },
    dayEnd() {
      tone(523.25, 0.14, 'triangle', 0.09);
      tone(392, 0.14, 'triangle', 0.09, 0.12);
      tone(329.63, 0.24, 'triangle', 0.09, 0.24);
    },
    /** A slow pentatonic pluck, one note every 1.4 seconds, while the game runs. */
    startMusic() {
      if (musicTimer !== null) return;
      musicTimer = window.setInterval(() => {
        if (muted) return;
        const note = NOTES[noteIndex % NOTES.length];
        noteIndex += 1;
        tone(note, 0.9, 'sine', 0.035);
      }, 1400);
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
  };
}
