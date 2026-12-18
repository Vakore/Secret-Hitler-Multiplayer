/* Peer-to-peer voice chat (WebRTC mesh). The game server only relays the small signalling messages ({t:'rtc'}); audio flows directly
   between players. Lower player id makes the offer. Each remote voice goes through its own GainNode, so the per-player volume/mute menu works. */
(function (root) {
  'use strict';
  function VoiceChat(opt) {
    opt = opt || {};
    const V = { peers: new Map(), active: false, ctx: null }, ICE = opt.ice || [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }].concat(root.SH_ICE || [], { urls: ['turn:openrelay.metered.ca:80', 'turn:openrelay.metered.ca:443', 'turn:openrelay.metered.ca:443?transport=tcp'], username: 'openrelayproject', credential: 'openrelayproject' }); // the TURN relay is a free public one, used only when a direct connection is impossible
    /* output mode: 'wa' = WebAudio (volume + left/right panning + level meter), 'el' = plain audio element (simplest and cleanest on many phones, no panning) */
    const touch = !!(root.matchMedia && root.matchMedia('(pointer:coarse)').matches);
    V.mode = 'wa';
    const early = new Map(); let net = null, stream = null, me = 0, offF = null, recF = null;
    const RTC = () => opt.RTCPeerConnection || root.RTCPeerConnection;
    function getCtx() { if (!V.ctx) { const AC = root.AudioContext || root.webkitAudioContext; V.ctx = new AC(); } if (V.ctx.state === 'suspended') V.ctx.resume().catch(() => {}); return V.ctx; }
    function kill(id) { const p = V.peers.get(id); if (!p) return; V.peers.delete(id); try { p.pc.close(); } catch (e) { /* */ } try { p.src && p.src.disconnect(); p.gain && p.gain.disconnect(); } catch (e) { /* */ } if (p.el) { p.el.srcObject = null; } }
    /* phones: WebAudio can stay suspended (or never pull the remote stream) until a tap. While it is not running, let the plain audio element play the voice instead, so people are never silent. */
    const fallback = () => { if (V.mode !== 'wa') return; const run = V.ctx && V.ctx.state === 'running'; for (const p of V.peers.values()) { if (!p.el || !p.got) continue; if (run) { if (!p.el.muted) p.el.muted = true; } else { p.el.muted = false; p.el.volume = Math.max(0, Math.min(1, p.vol)); if (p.el.paused && p.el.play) p.el.play().catch(() => {}); } } };
    V.audioState = () => (V.ctx ? V.ctx.state : 'none');
    if (root.setInterval) root.setInterval(fallback, 600);
    if (root.addEventListener) ['pointerdown', 'keydown', 'touchend'].forEach((ev) => root.addEventListener(ev, () => { if (V.ctx && V.ctx.state !== 'running') V.ctx.resume().catch(() => {}); for (const p of V.peers.values()) if (p.el && p.el.paused && p.el.play) p.el.play().catch(() => {}); }, { passive: true }));
    function make(id) {
      kill(id); const pc = new (RTC())({ iceServers: ICE }), p = { id, pc, vol: 1, gain: null, an: null, src: null, el: null, pend: [], remote: false, state: 'new', got: false, t0: Date.now() };
      V.peers.set(id, p);
      if (stream && stream.getAudioTracks().length) stream.getAudioTracks().forEach((t) => pc.addTrack(t, stream)); else pc.addTransceiver('audio', { direction: 'recvonly' });
      pc.onicecandidate = (e) => { if (e.candidate) net.send({ t: 'rtc', to: id, data: { k: 'ice', c: e.candidate } }); };
      pc.onconnectionstatechange = () => { p.state = pc.connectionState; if (opt.onState) opt.onState(id, p.state); if (p.state === 'failed' && V.active && me < id) setTimeout(() => V.active && V.peers.get(id) === p && offer(id), 500); };
      pc.ontrack = (e) => {
        const ms = e.streams[0] || new root.MediaStream([e.track]); p.got = true;
        p.el = root.document ? root.document.createElement('audio') : null;
        if (V.mode === 'el' && p.el) { p.el.srcObject = ms; p.el.muted = false; p.el.volume = Math.max(0, Math.min(1, p.vol)); p.el.play && p.el.play().catch(() => {}); return; }
        if (p.el) { p.el.srcObject = ms; p.el.muted = true; p.el.play && p.el.play().catch(() => {}); } // Chromium only delivers remote WebRTC audio to WebAudio if the stream is also attached
        const c = getCtx(); p.src = c.createMediaStreamSource(ms); p.gain = c.createGain(); p.gain.gain.value = p.vol; p.an = c.createAnalyser(); p.an.fftSize = 512; p.src.connect(p.gain); p.gain.connect(p.an);
        if (c.createStereoPanner) { p.pan = c.createStereoPanner(); p.pan.pan.value = p.panV || 0; p.gain.connect(p.pan); p.pan.connect(c.destination); } else p.gain.connect(c.destination);
      };
      return p;
    }
    async function offer(id) { const p = make(id); try { const o = await p.pc.createOffer(); await p.pc.setLocalDescription(o); net.send({ t: 'rtc', to: id, data: { k: 'offer', sdp: p.pc.localDescription } }); } catch (e) { /* peer gone */ } }
    async function onSignal(m) {
      if (!V.active) return; const id = m.from, d = m.data || {};
      try {
        if (d.k === 'offer') { const p = make(id); await p.pc.setRemoteDescription(d.sdp); p.remote = true; for (const c of p.pend.splice(0).concat(early.get(id) || [])) await p.pc.addIceCandidate(c).catch(() => {}); early.delete(id); const a = await p.pc.createAnswer(); await p.pc.setLocalDescription(a); net.send({ t: 'rtc', to: id, data: { k: 'answer', sdp: p.pc.localDescription } }); }
        else if (d.k === 'reset') { if (me < id) offer(id); }
        else if (d.k === 'answer') { const p = V.peers.get(id); if (p && p.pc.signalingState === 'have-local-offer') { await p.pc.setRemoteDescription(d.sdp); p.remote = true; for (const c of p.pend.splice(0)) await p.pc.addIceCandidate(c).catch(() => {}); } }
        else if (d.k === 'ice') { const p = V.peers.get(id); if (!p) { early.set(id, (early.get(id) || []).concat([d.c])); } else if (p.remote) await p.pc.addIceCandidate(d.c).catch(() => {}); else p.pend.push(d.c); }
      } catch (e) { /* ignore a bad signal */ }
    }
    /* join the voice mesh: ids = the other players' ids that should be connected */
    V.start = function (n, mediaStream, myId, ids) {
      V.stop(); net = n; stream = mediaStream; me = myId; V.active = true;
      offF = n.on('rtc', onSignal); recF = n.on('reconnected', () => { if (V.active) V.sync(V.want); });
      V.sync(ids);
    };
    /* the microphone became available after the connections were made: rebuild them so we actually send audio (the lower id re-offers; the higher id asks it to) */
    V.setStream = function (s) { if (!V.active || !s || s === stream) return; stream = s; for (const id of [...V.peers.keys()]) { if (me < id) offer(id); else net.send({ t: 'rtc', to: id, data: { k: 'reset' } }); } };
    V.want = [];
    V.sync = function (ids) { V.want = ids.slice(); for (const [id, p] of V.peers) if (ids.includes(id) && p.state !== 'connected' && Date.now() - p.t0 > 12000) { p.t0 = Date.now(); if (me < id) offer(id); else net.send({ t: 'rtc', to: id, data: { k: 'reset' } }); } /* stuck connecting: start over */ for (const id of [...V.peers.keys()]) if (!ids.includes(id)) kill(id); for (const id of ids) if (me < id && (!V.peers.has(id) || V.peers.get(id).state === 'failed' || V.peers.get(id).state === 'closed')) offer(id); };
    V.stop = function () { V.active = false; for (const id of [...V.peers.keys()]) kill(id); if (net) { if (offF) net.off('rtc', offF); if (recF) net.off('reconnected', recF); } offF = recF = null; };
    V.setPan = (id, v) => { const p = V.peers.get(id); if (p) { p.panV = v; if (p.pan) p.pan.pan.value = v; } }; // -1 = left ear, +1 = right ear
    V.setVolume = (id, v) => { const p = V.peers.get(id); if (p) { p.vol = v; if (p.gain) p.gain.gain.value = v; else if (V.mode === 'el' && p.el) p.el.volume = Math.max(0, Math.min(1, v)); } };
    V.setMode = function (m) { V.mode = m === 'el' ? 'el' : 'wa'; try { root.localStorage.setItem('shvmode', V.mode); } catch (e) { /* ignore */ } if (!V.active) return; for (const id of [...V.peers.keys()]) { if (me < id) offer(id); else net.send({ t: 'rtc', to: id, data: { k: 'reset' } }); } };
    /* 0..1 loudness of a remote player right now (for a speaking indicator) */
    /* link quality per peer from WebRTC stats: how the audio travels (direct/relay), packet loss and jitter of what we RECEIVE, round trip */
    V.diag = async function () { const out = []; for (const p of V.peers.values()) { const o = { id: p.id, state: p.state, ice: p.pc.iceConnectionState, sig: p.pc.signalingState, got: p.got }; try { const st = await p.pc.getStats(); let pair = null; const rep = {}; st.forEach((r) => { if (r.type === 'inbound-rtp' && r.kind === 'audio') { o.recv = r.packetsReceived; o.lost = r.packetsLost; o.jitter = Math.round((r.jitter || 0) * 1000); o.conceal = r.concealedSamples && r.totalSamplesReceived ? Math.round(100 * r.concealedSamples / r.totalSamplesReceived) : 0; } if (r.type === 'candidate-pair' && (r.state === 'succeeded' || r.nominated) && r.nominated) pair = r; rep[r.id] = r; }); if (pair) { const l = rep[pair.localCandidateId], rm = rep[pair.remoteCandidateId]; o.route = (l && l.candidateType === 'relay') || (rm && rm.candidateType === 'relay') ? 'relay' : 'direct'; o.rtt = Math.round((pair.currentRoundTripTime || 0) * 1000); } } catch (e) { /* ignore */ } out.push(o); } return out; };
    V.level = (id) => { const p = V.peers.get(id); if (!p || !p.an) return 0; const b = new Uint8Array(p.an.fftSize); p.an.getByteTimeDomainData(b); let s = 0; for (let i = 0; i < b.length; i++) { const x = (b[i] - 128) / 128; s += x * x; } return Math.sqrt(s / b.length); };
    V.state = (id) => { const p = V.peers.get(id); return p ? p.state : 'none'; };
    /* human-readable voice status for the lobby / HUD */
    V.status = () => { const ps = [...V.peers.values()]; if (!V.active) return 'off'; if (!ps.length) return 'alone'; const ok = ps.filter((p) => p.state === 'connected').length, bad = ps.filter((p) => p.state === 'failed' || p.pc.iceConnectionState === 'failed').length; return ok === ps.length ? 'ok ' + ok : bad ? 'failed ' + bad : 'connecting ' + (ps.length - ok); };
    V.connected = () => [...V.peers.values()].filter((p) => p.state === 'connected').length;
    return V;
  }
  root.VoiceChat = VoiceChat; root.VoiceNet = root.document ? VoiceChat() : null;
  if (typeof module !== 'undefined') module.exports = { VoiceChat };
})(typeof window !== 'undefined' ? window : globalThis);
