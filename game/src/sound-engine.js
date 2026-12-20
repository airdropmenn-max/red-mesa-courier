// Procedural sound: a puttering radial engine, slipstream wind, and small
// chimes for rings and deliveries. Starts on the first user gesture only.
export function makeSound() {
  let ctx = null, engine = null, engineGain = null, windGain = null, muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    const master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    engine = ctx.createOscillator(); engine.type = 'sawtooth';
    const putter = ctx.createOscillator(); putter.type = 'square';
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.5;
    putter.connect(lfoGain); lfoGain.connect(engineGain.gain);
    engine.connect(filter); filter.connect(engineGain); engineGain.connect(master);
    engine.start(); putter.start();
    engine._putter = putter; engine._filter = filter; engine._master = master;
    // Wind: looped filtered noise, louder the faster she flies.
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource(); noise.buffer = buffer; noise.loop = true;
    const band = ctx.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 700; band.Q.value = 0.6;
    windGain = ctx.createGain(); windGain.gain.value = 0;
    noise.connect(band); band.connect(windGain); windGain.connect(master);
    noise.start();
    return true;
  }

  function tone(freq, dur, type = 'sine', vol = 0.22, delay = 0) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator(); osc.type = type; osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g); g.connect(engine._master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  return {
    start() { ensure(); },
    update(f) {
      if (!ctx) return;
      const on = !muted && f.started && !f.paused;
      const rpm = 38 + f.throttle * 74;
      engine.frequency.setTargetAtTime(rpm, ctx.currentTime, 0.08);
      engine._putter.frequency.setTargetAtTime(rpm * 0.5, ctx.currentTime, 0.08);
      engine._filter.frequency.setTargetAtTime(320 + f.throttle * 620, ctx.currentTime, 0.1);
      engineGain.gain.setTargetAtTime(on ? 0.05 + f.throttle * 0.075 : 0, ctx.currentTime, 0.12);
      windGain.gain.setTargetAtTime(on ? Math.min(0.14, f.speed / 900) : 0, ctx.currentTime, 0.15);
    },
    ring() { tone(880, 0.28); tone(1318, 0.4, 'sine', 0.2, 0.09); },
    delivered() { tone(659, 0.3); tone(880, 0.3, 'sine', 0.22, 0.12); tone(1174, 0.55, 'sine', 0.22, 0.24); },
    thud() { tone(72, 0.4, 'sine', 0.4); tone(48, 0.55, 'triangle', 0.35, 0.03); },
    toggleMute() { muted = !muted; return muted; },
  };
}
