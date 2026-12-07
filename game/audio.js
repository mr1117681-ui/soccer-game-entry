// audio.js — all sounds are synthesized with WebAudio. No audio files,
// no network. Created lazily on the first user gesture so browsers allow it.

const AudioFX = (() => {
  let ctx = null;
  let crowdGain = null;
  let crowdNodes = [];

  function ensureContext() {
    if (ctx) return ctx;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    ctx = new AudioContext();
    startCrowdBed(ctx);
    return ctx;
  }

  // A soft looping crowd murmur made from filtered noise.
  function startCrowdBed(audioCtx) {
    const length = audioCtx.sampleRate * 2;
    const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.25;
    }
    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 480;
    filter.Q.value = 0.6;
    crowdGain = audioCtx.createGain();
    crowdGain.gain.value = 0.05;
    noise.connect(filter);
    filter.connect(crowdGain);
    crowdGain.connect(audioCtx.destination);
    noise.start();
    crowdNodes = [noise];
  }

  function beep(freq, duration, type, volume, when) {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    const start = audioCtx.currentTime + (when || 0);
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume || 0.15, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  function kick() {
    beep(140, 0.09, 'triangle', 0.25);
    beep(70, 0.12, 'sine', 0.2);
  }

  function pass() {
    beep(320, 0.06, 'sine', 0.12);
  }

  function whistle(times) {
    for (let i = 0; i < times; i++) {
      beep(2200, 0.28, 'square', 0.08, i * 0.35);
    }
  }

  // The crowd roars: raise the murmur and add a cheer swell.
  function cheer() {
    const audioCtx = ensureContext();
    if (!audioCtx || !crowdGain) return;
    const now = audioCtx.currentTime;
    crowdGain.gain.cancelScheduledValues(now);
    crowdGain.gain.setValueAtTime(crowdGain.gain.value, now);
    crowdGain.gain.linearRampToValueAtTime(0.35, now + 0.15);
    crowdGain.gain.exponentialRampToValueAtTime(0.05, now + 2.5);
    beep(660, 0.5, 'sine', 0.06);
    beep(880, 0.5, 'sine', 0.05, 0.1);
  }

  function unlock() {
    ensureContext();
    if (ctx && ctx.state === 'suspended') ctx.resume();
  }

  return { kick, pass, whistle, cheer, unlock };
})();
