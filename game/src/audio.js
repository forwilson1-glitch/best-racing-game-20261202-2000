// Sound, synthesised live with WebAudio — no audio files, no network.
// A low engine hum that follows speed, a rising beep for the start lights,
// a chime when a lap lands and a soft scrape while drifting.

export function createAudio() {
  let ctx = null;
  let engine = null;
  let engineGain = null;
  let engineFilter = null;
  let enabled = true;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      engine = ctx.createOscillator();
      engine.type = 'sawtooth';
      engine.frequency.value = 60;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      engineFilter = filter;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      engine.connect(filter);
      filter.connect(engineGain);
      engineGain.connect(ctx.destination);
      engine.start();
      return true;
    } catch {
      return false;
    }
  }

  function beep(freq, duration, volume, when = 0) {
    if (!ctx || !enabled) return;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.05);
  }

  return {
    /** Call from a user gesture so the browser lets audio start. */
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    setMuted(muted) {
      enabled = !muted;
      if (engineGain) engineGain.gain.value = 0;
    },
    /** Engine hum follows speed; call every frame while racing. */
    engine(speedRatio, drifting) {
      if (!ctx || !engineGain || !enabled) return;
      engine.frequency.value = 55 + speedRatio * 165 + (drifting ? 18 : 0);
      // The exhaust opens up with speed so the hum brightens as you go faster.
      if (engineFilter) engineFilter.frequency.value = 380 + speedRatio * 900;
      engineGain.gain.value = 0.02 + speedRatio * 0.05;
    },
    countBeep(final) {
      if (!ensure()) return;
      beep(final ? 880 : 440, final ? 0.5 : 0.18, 0.16);
    },
    lapChime() {
      if (!ensure()) return;
      beep(660, 0.16, 0.14);
      beep(880, 0.28, 0.14, 0.12);
    },
    finishFanfare() {
      if (!ensure()) return;
      [523, 659, 784, 1047].forEach((freq, i) => beep(freq, 0.3, 0.14, i * 0.13));
    },
    scrape() {
      if (!ctx || !enabled) return;
      const noise = ctx.createBufferSource();
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.08, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * 0.25;
      noise.buffer = buffer;
      const gain = ctx.createGain();
      gain.gain.value = 0.05;
      noise.connect(gain);
      gain.connect(ctx.destination);
      noise.start();
    },
  };
}
