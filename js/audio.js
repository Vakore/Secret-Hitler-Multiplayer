/* Audio: procedurally synthesised sound effects/ambience (original, dedicated CC0) + local voice-chat controls. */
'use strict';
const Sound = (() => {
  let ctx = null, master, sfxBus, ambBus, musicBus, noiseBuf, ambNodes = [], musicTimer = null;
  const vol = { master: 0.8, sfx: 0.9, amb: 0.5, music: 0.35 };
  let enabled = true;

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.connect(ctx.destination);
    sfxBus = ctx.createGain(); ambBus = ctx.createGain(); musicBus = ctx.createGain();
    sfxBus.connect(master); ambBus.connect(master); musicBus.connect(master);
    applyVol();
    const n = ctx.sampleRate * 2; noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    startAmbience();
  }
  function applyVol() {
    if (!ctx) return;
    master.gain.value = enabled ? vol.master : 0;
    sfxBus.gain.value = vol.sfx; ambBus.gain.value = vol.amb * 0.5; musicBus.gain.value = vol.music * 0.5;
  }
  function setVol(k, v) { vol[k] = v; applyVol(); }
  function setEnabled(b) { enabled = b; applyVol(); }

  const noise = (dur, type, f, q, g0, g1, t0 = 0, dest) => {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    const g = ctx.createGain(); const t = ctx.currentTime + t0;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(g0, t + Math.min(0.01, dur/3)); g.gain.exponentialRampToValueAtTime(Math.max(g1, 0.0001), t + dur);
    s.connect(fl); fl.connect(g); g.connect(dest || sfxBus); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  };
  const tone = (f, dur, type = 'sine', g0 = 0.3, t0 = 0, f1 = null, dest) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + t0;
    o.type = type; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(g0, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || sfxBus); o.start(t); o.stop(t + dur + 0.05);
  };

  // Minimalist palette: soft paper / wood / room sounds only. No beeps, no music.
  const fx = {
    click() { noise(0.035, 'bandpass', 1500, 1.2, 0.07, 0.001); },
    hover() {},
    card() { noise(0.12, 'bandpass', 2600, 0.9, 0.3, 0.001); noise(0.07, 'highpass', 5000, 0.5, 0.12, 0.001, 0.03); },
    shuffle() { for (let i = 0; i < 9; i++) noise(0.07, 'bandpass', 2000 + Math.random()*2500, 1, 0.2, 0.001, i * 0.055); },
    place() { noise(0.09, 'lowpass', 600, 1, 0.45, 0.001); },
    vote() { noise(0.09, 'bandpass', 1800, 0.7, 0.22, 0.001); },
    reveal() { noise(0.3, 'bandpass', 1400, 0.4, 0.22, 0.001); },
    passed() { noise(0.1, 'lowpass', 500, 1, 0.3, 0.001); },
    failed() { noise(0.14, 'lowpass', 260, 1, 0.45, 0.001); },
    liberal() { noise(0.12, 'bandpass', 2400, 0.8, 0.22, 0.001); },
    fascist() { noise(0.25, 'lowpass', 220, 1, 0.5, 0.001); },
    gavel() { noise(0.08, 'lowpass', 900, 1, 0.8, 0.001); tone(90, 0.2, 'sine', 0.5, 0, 45); },
    intro() { noise(7.5, 'lowpass', 90, 1, 0.04, 0.7); noise(6, 'lowpass', 420, 2, 0.0, 0.12, 1.5); for (let i = 0; i < 9; i++) { const t = i * 0.8; tone(50, 0.22, 'sine', 0.7, t, 28); tone(44, 0.2, 'sine', 0.5, t + 0.2, 26); } },
    shot() { noise(0.35, 'lowpass', 1800, 0.6, 0.8, 0.001); tone(70, 0.4, 'sine', 0.6, 0, 30); },
    gong() {}, peek() { noise(0.1, 'bandpass', 3000, 0.9, 0.2, 0.001); },
    ping() { noise(0.06, 'lowpass', 900, 1, 0.14, 0.001); },
    turn() {},
    chair() { noise(0.35, 'bandpass', 380, 4, 0.1, 0.001); },
    win() { for (let i = 0; i < 5; i++) noise(0.08, 'bandpass', 2200 + i * 400, 1, 0.18, 0.001, i * 0.07); },
    lose() { noise(0.3, 'lowpass', 200, 1, 0.5, 0.001); },
    mic() { noise(0.03, 'bandpass', 2000, 1.5, 0.08, 0.001); },
    micoff() { noise(0.03, 'bandpass', 1200, 1.5, 0.08, 0.001); },
  };
  function play(name) { if (!ctx || (typeof window !== "undefined" && window.__ff)) return; if (ctx.state === 'suspended') ctx.resume(); fx[name] && fx[name](); }

  function startAmbience() {
    // room tone: brown-ish noise through lowpass, plus slow "wind in the eaves" modulation
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220;
    const g = ctx.createGain(); g.gain.value = 0.5;
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 90; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
    s.connect(lp); lp.connect(g); g.connect(ambBus); s.start();
    const creak = () => { if (enabled && Math.random() < 0.6) noise(0.5 + Math.random()*0.5, 'bandpass', 300 + Math.random()*200, 6, 0.05, 0.001, 0, ambBus); setTimeout(creak, 6000 + Math.random()*9000); };
    setTimeout(creak, 4000);
  }
  function startMusic() { // slow smoky minor-key pad, gentle walking bass
    const chords = [[220,261.6,329.6,392],[174.6,220,261.6,329.6],[196,246.9,293.7,349.2],[164.8,207.7,246.9,329.6]];
    let i = 0;
    const bar = () => {
      if (!ctx) return;
      const c = chords[i++ % chords.length];
      if (enabled) {
        c.forEach((f) => tone(f / 2, 4.4, 'triangle', 0.045, 0, null, musicBus));
        tone(c[0] / 4, 1.8, 'sine', 0.1, 0, null, musicBus); tone(c[2] / 4, 1.8, 'sine', 0.08, 2, null, musicBus);
        if (Math.random() < 0.7) tone(c[3 * Math.random() | 0] * 2, 1.2, 'sine', 0.04, 1 + Math.random() * 2, null, musicBus);
      }
      musicTimer = setTimeout(bar, 4000);
    };
    bar();
  }
  return { init, play, setVol, setEnabled, vol, get ctx() { return ctx; }, get ready() { return !!ctx; } };
})();

/* ---------------- Voice chat controls ----------------
   Local microphone capture, level meter, noise gate, push-to-talk / open-mic / muted modes,
   device selection, loopback monitor and per-player volumes. Peer transport (WebRTC) is
   intentionally stubbed: this prototype has bots, so remote voices are simulated indicators. */
const Voice = (() => {
  const s = { mode: 'ptt', muted: false, deafened: false, gate: 0.04, micGain: 1, outVol: 0.8, loopback: false, deviceId: '', ttsBots: false, level: 0, speaking: false, pttDown: false, hasMic: false, error: '' };
  let stream = null, actx = null, analyser, src, gainNode, monitor, buf, listeners = [];
  const players = {}; // id -> {muted, vol}
  const emit = () => listeners.forEach((f) => f(s));
  async function enable() {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (stream) stream.getTracks().forEach((t) => t.stop());
      stream = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: s.deviceId ? { exact: s.deviceId } : undefined, echoCancellation: true, noiseSuppression: true } });
      src = actx.createMediaStreamSource(stream); gainNode = actx.createGain(); gainNode.gain.value = s.micGain;
      analyser = actx.createAnalyser(); analyser.fftSize = 1024; buf = new Float32Array(analyser.fftSize);
      monitor = actx.createGain(); monitor.gain.value = s.loopback ? s.outVol : 0;
      src.connect(gainNode); gainNode.connect(analyser); gainNode.connect(monitor); monitor.connect(actx.destination);
      s.hasMic = true; s.error = ''; emit(); return true;
    } catch (e) { s.hasMic = false; s.error = e.name === 'NotAllowedError' ? 'Microphone permission denied' : (e.message || 'No microphone'); emit(); return false; }
  }
  async function devices() { try { return (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput'); } catch (e) { return []; } }
  function tick() { // call each frame
    let lvl = 0;
    if (analyser) { analyser.getFloatTimeDomainData(buf); let sum = 0; for (let i = 0; i < buf.length; i++) sum += buf[i]*buf[i]; lvl = Math.min(1, Math.sqrt(sum / buf.length) * 5); }
    s.level = s.level * 0.7 + lvl * 0.3;
    const open = !s.muted && s.hasMic && (s.mode === 'open' ? s.level > s.gate : s.mode === 'ptt' ? s.pttDown : false);
    const was = s.speaking; s.speaking = open; if (was !== open) emit();
  }
  const set = (k, v) => { s[k] = v; if (k === 'micGain' && gainNode) gainNode.gain.value = v; if ((k === 'loopback' || k === 'outVol') && monitor) monitor.gain.value = s.loopback ? s.outVol : 0; emit(); };
  const player = (id) => (players[id] = players[id] || { muted: false, vol: 1 });
  function say(text) { // optional text-to-speech for bot lines
    if (!s.ttsBots || s.deafened || !window.speechSynthesis) return;
    const u = new SpeechSynthesisUtterance(text); u.volume = s.outVol; u.rate = 1.05; u.pitch = 0.8 + Math.random() * 0.6; speechSynthesis.speak(u);
  }
  return { s, enable, devices, tick, set, player, say, on: (f) => listeners.push(f) };
})();
