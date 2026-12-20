// Synthesized sound: prop engine hum tied to throttle, gate chimes,
// drop whistle, damage thud and a dawn arpeggio. No audio files.

export function createAudio() {
  let ctx = null, engineOsc = null, engineGain = null, windGain = null;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 420;
      engineGain = ctx.createGain(); engineGain.gain.value = 0;
      engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
      engineOsc.start();
      const noise = ctx.createBufferSource();
      const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      noise.buffer = buf; noise.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900;
      windGain = ctx.createGain(); windGain.gain.value = 0;
      noise.connect(bp).connect(windGain).connect(ctx.destination);
      noise.start();
      return true;
    } catch { return false; }
  }
  function tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
    if (!ensure()) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  return {
    unlock: ensure,
    engine(throttle, speed, flying) {
      if (!ctx) return;
      engineOsc.frequency.value = 52 + throttle * 74;
      engineGain.gain.value = flying ? 0.028 + throttle * 0.05 : 0;
      windGain.gain.value = flying ? Math.min(0.06, speed / 1600) : 0;
    },
    gate(center) { tone(center ? 1180 : 880, 0.22, 'sine', 0.18); tone(center ? 1760 : 1320, 0.3, 'sine', 0.13, null, 0.07); },
    drop() { tone(1400, 0.65, 'sine', 0.1, 420); },
    splash(hit) { if (hit) { tone(660, 0.18, 'triangle', 0.18); tone(990, 0.3, 'triangle', 0.16, null, 0.1); } else tone(220, 0.35, 'sine', 0.12, 140); },
    fuel() { tone(520, 0.16, 'triangle', 0.16); tone(780, 0.24, 'triangle', 0.15, null, 0.09); },
    thud() { tone(90, 0.32, 'sine', 0.3, 45); },
    stall() { tone(740, 0.14, 'square', 0.05); },
    upgrade() { [523, 659, 784].forEach((f, i) => tone(f, 0.26, 'triangle', 0.15, null, i * 0.09)); },
    dawn() { [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.5, 'sine', 0.16, null, i * 0.14)); },
    crash() { tone(160, 0.8, 'sawtooth', 0.2, 38); },
  };
}
