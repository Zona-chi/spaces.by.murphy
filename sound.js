// Murphy sound: every sound is synthesized live with the Web Audio API (no audio files, no third-party samples).
// Kept calm and sparse: quiet desk clicks, paper-flip brushes when images change, an airy sweep for the menu,
// and a low warm pad that follows the scroll. No bells or chimes.
// Off by default; the visitor's choice is remembered in localStorage.
(() => {
 const KEY = 'murphy.sound';
 let on = false; try { on = localStorage.getItem(KEY) === 'on'; } catch {}
 let ctx = null, out = null, verb = null, padBus = null, padFilter = null, pad = null, noiseBuf = null;
 const last = {};
 const listeners = new Set();
 const PENTA = [392, 440, 523.25, 587.33, 659.25, 783.99, 880]; // G major pentatonic, two octaves of taps
 // Pad chords per home-page scene (frequencies of a soft voicing).
 const CHORDS = {
  hero:   [146.83, 220, 277.18, 329.63, 440],    // D maj9-ish
  feature:[123.47, 185, 220, 293.66, 369.99],    // B m11-ish
  ring:   [98, 146.83, 196, 246.94, 369.99],     // G maj7
  wall:   [110, 164.81, 196, 261.63, 329.63],    // A m7
  stack:  [130.81, 196, 246.94, 293.66, 392],    // C maj9
  gallery:[82.41, 123.47, 185, 246.94, 293.66],  // E m9
  about:  [146.83, 220, 293.66, 369.99, 440]     // D add9
 };

 function boot() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return null; // wait for a gesture
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  ctx = new AC();
  out = ctx.createDynamicsCompressor(); out.threshold.value = -20; out.ratio.value = 3;
  const master = ctx.createGain(); master.gain.value = .5; out.connect(master); master.connect(ctx.destination);
  // Small synthetic room: a generated decaying-noise impulse response.
  verb = ctx.createConvolver();
  const len = Math.floor(ctx.sampleRate * 1.6), ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
  verb.buffer = ir; const wet = ctx.createGain(); wet.gain.value = .32; verb.connect(wet); wet.connect(out);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  // Pad bus with a scroll-driven low-pass.
  padFilter = ctx.createBiquadFilter(); padFilter.type = 'lowpass'; padFilter.frequency.value = 520; padFilter.Q.value = .6;
  padBus = ctx.createGain(); padBus.gain.value = 0; padFilter.connect(padBus); padBus.connect(out); padBus.connect(verb);
  return ctx;
 }
 const send = (node, dry = 1, wet = .5) => { const g = ctx.createGain(), w = ctx.createGain(); g.gain.value = dry; w.gain.value = wet; node.connect(g); node.connect(w); g.connect(out); w.connect(verb); };
 function env(g, t, peak, a, d) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
 function noise(t, dur) { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.start(t, Math.random() * .5, dur + .05); return s; }

 // Timber knock: a noise strike through two tuned resonators plus a short sine body.
 function knock(f, gain = .09) {
  const t = ctx.currentTime, s = noise(t, .06), mix = ctx.createGain();
  [[f, 30], [f * 2.71, 22]].forEach(([fr, q], k) => { const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = fr; bp.Q.value = q; const g = ctx.createGain(); env(g, t, gain * (k ? .45 : 1), .001, .09 + (k ? 0 : .05)); s.connect(bp); bp.connect(g); g.connect(mix); });
  const o = ctx.createOscillator(), og = ctx.createGain(); o.frequency.value = f; env(og, t, gain * .5, .002, .11); o.connect(og); og.connect(mix); o.start(t); o.stop(t + .2);
  send(mix, 1, .35);
 }
 // Felt thock for presses.
 function thock() {
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(90, t + .12); env(g, t, .07, .006, .16); o.connect(g);
  const s = noise(t, .03), lp = ctx.createBiquadFilter(), ng = ctx.createGain(); lp.type = 'lowpass'; lp.frequency.value = 900; env(ng, t, .012, .003, .03); s.connect(lp); lp.connect(ng);
  const mix = ctx.createGain(); g.connect(mix); ng.connect(mix); send(mix, 1, .2); o.start(t); o.stop(t + .2);
 }
 // Glass chime: inharmonic partials with long decay (rising scene change).
 function chime(base = 1046.5, at = 0) {
  const t = ctx.currentTime + at, mix = ctx.createGain();
  [[1, .026, 1.6], [2.76, .008, .9], [5.4, .003, .5]].forEach(([r, gain, d]) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = base * r; env(g, t, gain, .003, d); o.connect(g); g.connect(mix); o.start(t); o.stop(t + d + .1); });
  send(mix, .8, .9);
 }
 // Stone thud + air (falling scene change).
 function thud() {
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(92, t); o.frequency.exponentialRampToValueAtTime(48, t + .35); env(g, t, .14, .004, .4); o.connect(g);
  const s = noise(t, .6), bp = ctx.createBiquadFilter(), ng = ctx.createGain(); bp.type = 'bandpass'; bp.Q.value = .9;
  bp.frequency.setValueAtTime(1800, t); bp.frequency.exponentialRampToValueAtTime(260, t + .55); env(ng, t, .035, .06, .5); s.connect(bp); bp.connect(ng);
  const mix = ctx.createGain(); g.connect(mix); ng.connect(mix); send(mix, 1, .6); o.start(t); o.stop(t + .5);
 }
 // Pencil grain for text decoding.
 function grain() {
  const t = ctx.currentTime, s = noise(t, .012), hp = ctx.createBiquadFilter(), g = ctx.createGain();
  hp.type = 'highpass'; hp.frequency.value = 4200 + Math.random() * 2500; env(g, t, .022, .001, .012); s.connect(hp); hp.connect(g); send(g, 1, .1);
 }
 // Curtain: a soft airy sweep for the menu.
 function curtain(up) {
  const t = ctx.currentTime, s = noise(t, .7), bp = ctx.createBiquadFilter(), g = ctx.createGain(); bp.type = 'bandpass'; bp.Q.value = 2.2;
  bp.frequency.setValueAtTime(up ? 380 : 1500, t); bp.frequency.exponentialRampToValueAtTime(up ? 1500 : 380, t + .7); env(g, t, .022, .2, .55); s.connect(bp); bp.connect(g); send(g, 1, .7);
 }

 // Warm pad: a few detuned triangles per note, crossfaded when the chord changes.
 function setChord(name) {
  if (!ctx || !CHORDS[name] || (pad && pad.name === name)) return;
  const t = ctx.currentTime, old = pad;
  if (old) { old.gain.gain.cancelScheduledValues(t); old.gain.gain.setValueAtTime(old.gain.gain.value, t); old.gain.gain.linearRampToValueAtTime(0, t + 2.4); old.oscs.forEach(o => o.stop(t + 2.6)); }
  const g = ctx.createGain(); g.gain.value = 0; g.gain.linearRampToValueAtTime(1, t + 2.4); g.connect(padFilter);
  const oscs = [];
  CHORDS[name].forEach((f, i) => [-5, 5].forEach(det => { const o = ctx.createOscillator(), og = ctx.createGain(); o.type = i === 0 ? 'sine' : 'triangle'; o.frequency.value = f; o.detune.value = det + (Math.random() * 4 - 2); og.gain.value = (i === 0 ? .05 : .022); o.connect(og); og.connect(g); o.start(t); oscs.push(o); }));
  pad = {name, gain: g, oscs};
 }
 let scene = 'hero';
 function ambient(enable) {
  if (!ctx) return; const t = ctx.currentTime;
  padBus.gain.cancelScheduledValues(t); padBus.gain.setValueAtTime(padBus.gain.value, t);
  padBus.gain.linearRampToValueAtTime(enable ? .26 : 0, t + (enable ? 4 : .8));
  if (enable) setChord(scene);
 }

 // Page flip: a dry paper brush (band-passed noise sweeping down) with a faint second flick.
 function flip(gain = .05) {
  const t = ctx.currentTime;
  [[0, 1], [.07, .45]].forEach(([at, k]) => {
   const s = noise(t + at, .22), bp = ctx.createBiquadFilter(), hp = ctx.createBiquadFilter(), g = ctx.createGain();
   bp.type = 'bandpass'; bp.Q.value = .8; bp.frequency.setValueAtTime(3200, t + at); bp.frequency.exponentialRampToValueAtTime(900, t + at + .2);
   hp.type = 'highpass'; hp.frequency.value = 500;
   g.gain.setValueAtTime(0, t + at); g.gain.linearRampToValueAtTime(gain * k, t + at + .03); g.gain.exponentialRampToValueAtTime(.0001, t + at + .21);
   s.connect(bp); bp.connect(hp); hp.connect(g); send(g, 1, .12);
  });
 }
 // Desk click: a short, muted mechanical tick with a little low body, like a quiet mouse or key.
 function click() {
  const t = ctx.currentTime, s = noise(t, .012), bp = ctx.createBiquadFilter(), g = ctx.createGain();
  bp.type = 'bandpass'; bp.frequency.value = 2300; bp.Q.value = 1.4; env(g, t, .05, .0008, .018); s.connect(bp); bp.connect(g);
  const o = ctx.createOscillator(), og = ctx.createGain(); o.frequency.value = 140; env(og, t, .03, .001, .035); o.connect(og); o.start(t); o.stop(t + .06);
  const mix = ctx.createGain(); g.connect(mix); og.connect(mix); send(mix, 1, .05);
 }
 // Deliberately sparse and calm: desk clicks, paper flips and an airy menu sweep. No bells or chimes.
 function play(name, n = 0) {
  if (!on || !boot()) return;
  const now = performance.now(), gap = {click: 120, step: 350}[name] || 0;
  if (gap && now - (last[name] || 0) < gap) return; last[name] = now;
  if (name === 'click' || name === 'on') click();
  else if (name === 'open') { curtain(true); flip(.035); }
  else if (name === 'close') curtain(false);
  else if (name === 'step') flip();
 } function set(v) {
  on = !!v; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch {}
  if (on) { if (boot()) { play('on'); ambient(true); } } else ambient(false);
  listeners.forEach(f => f(on));
 }
 // Scroll-reactive pad: brighter while moving, darker at rest; chord follows the scene in view.
 let lastY = scrollY, bright = 0, raf = 0;
 function tickPad() { bright *= .93; if (ctx && padFilter) padFilter.frequency.setTargetAtTime(420 + bright * 900, ctx.currentTime, .25); raf = bright > .01 ? requestAnimationFrame(tickPad) : 0; }
 addEventListener('scroll', () => { const d = Math.abs(scrollY - lastY); lastY = scrollY; bright = Math.min(1, bright + d / 900); if (!raf) raf = requestAnimationFrame(tickPad); }, {passive: true});
 function setScene(name) { if (name === scene) return; scene = name; if (on && ctx && padBus.gain.value > 0) setChord(name); }
 // First gesture after a remembered "on": start the room quietly.
 const wake = () => { if (on && boot()) ambient(true); };
 ['pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, wake, {once: true, passive: true}));
 document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (on) ctx.resume(); });

 window.murphySound = {play, set, setScene, isOn: () => on, onChange: f => listeners.add(f), state: () => (ctx ? ctx.state : 'idle')};
})();
