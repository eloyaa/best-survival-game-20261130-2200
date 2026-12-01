// Ember Isle — tiny synthesised sounds. No audio files: every effect is a short
// WebAudio oscillator or filtered noise burst, created on first user gesture.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo) {
    const audio = ensure();
    if (!audio || muted) return;
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audio.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, audio.currentTime + dur);
    amp.gain.setValueAtTime(gain, audio.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    osc.connect(amp).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + dur);
  }

  function noise(dur, gain, filterFreq) {
    const audio = ensure();
    if (!audio || muted) return;
    const length = Math.floor(audio.sampleRate * dur);
    const buffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = audio.createBufferSource();
    source.buffer = buffer;
    const filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const amp = audio.createGain();
    amp.gain.setValueAtTime(gain, audio.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    source.connect(filter).connect(amp).connect(audio.destination);
    source.start();
  }

  return {
    /** Call from the first gesture so later sounds are allowed. */
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    chop() {
      noise(0.09, 0.25, 900);
      tone(140, 0.08, 'triangle', 0.18, 70);
    },
    whiff() {
      noise(0.06, 0.08, 2400);
    },
    pickup() {
      tone(660, 0.09, 'sine', 0.16, 990);
    },
    eat() {
      tone(420, 0.07, 'sine', 0.16);
      setTimeout(() => tone(540, 0.07, 'sine', 0.14), 70);
    },
    build() {
      tone(220, 0.12, 'triangle', 0.2, 330);
      setTimeout(() => tone(330, 0.14, 'triangle', 0.18, 440), 110);
    },
    hurt() {
      tone(160, 0.25, 'sawtooth', 0.2, 70);
    },
    howl() {
      tone(520, 0.9, 'sine', 0.07, 240);
      setTimeout(() => tone(390, 0.7, 'sine', 0.05, 300), 500);
    },
    win() {
      [523, 659, 784, 1047].forEach((freq, i) => setTimeout(() => tone(freq, 0.22, 'triangle', 0.18), i * 130));
    },
    lose() {
      [392, 330, 262, 196].forEach((freq, i) => setTimeout(() => tone(freq, 0.3, 'triangle', 0.16), i * 160));
    },
  };
}
