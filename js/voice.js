/* Peer-to-peer voice chat (WebRTC mesh). The game server only relays the small signalling messages ({t:'rtc'}); audio flows directly
   between players. Lower player id makes the offer. Each remote voice goes through its own GainNode, so the per-player volume/mute menu works. */
(function (root) {
  'use strict';
  function VoiceChat(opt) {
    opt = opt || {};
    const V = { peers: new Map(), active: false, ctx: null }, ICE = opt.ice || [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }].concat(root.SH_ICE || [], { urls: ['turn:openrelay.metered.ca:80', 'turn:openrelay.metered.ca:443', 'turn:openrelay.metered.ca:443?transport=tcp'], username: 'openrelayproject', credential: 'openrelayproject' }); // the TURN relay is a free public one, used only when a direct connection is impossible
    const early = new Map(); let net = null, stream = null, me = 0, offF = null, recF = null;
    const RTC = () => opt.RTCPeerConnection || root.RTCPeerConnection;
    function getCtx() { if (!V.ctx) { const AC = root.AudioContext || root.webkitAudioContext; V.ctx = new AC(); } if (V.ctx.state === 'suspended') V.ctx.resume().catch(() => {}); return V.ctx; }
    function kill(id) { const p = V.peers.get(id); if (!p) return; V.peers.delete(id); try { p.pc.close(); } catch (e) { /* */ } try { p.src && p.src.disconnect(); p.gain && p.gain.disconnect(); } catch (e) { /* */ } if (p.el) { p.el.srcObject = null; } }
    function make(id) {
      kill(id); const pc = new (RTC())({ iceServers: ICE }), p = { id, pc, vol: 1, gain: null, an: null, src: null, el: null, pend: [], remote: false, state: 'new', got: false };
      V.peers.set(id, p);
      if (stream && stream.getAudioTracks().length) stream.getAudioTracks().forEach((t) => pc.addTrack(t, stream)); else pc.addTransceiver('audio', { direction: 'recvonly' });
      pc.onicecandidate = (e) => { if (e.candidate) net.send({ t: 'rtc', to: id, data: { k: 'ice', c: e.candidate } }); };
      pc.onconnectionstatechange = () => { p.state = pc.connectionState; if (opt.onState) opt.onState(id, p.state); if (p.state === 'failed' && V.active && me < id) setTimeout(() => V.active && V.peers.get(id) === p && offer(id), 500); };
      pc.ontrack = (e) => {
        const ms = e.streams[0] || new root.MediaStream([e.track]); p.got = true;
        p.el = root.document ? root.document.createElement('audio') : null; if (p.el) { p.el.srcObject = ms; p.el.muted = true; p.el.play && p.el.play().catch(() => {}); } // Chromium only delivers remote WebRTC audio to WebAudio if the stream is also attached to a media element
        const c = getCtx(); p.src = c.createMediaStreamSource(ms); p.gain = c.createGain(); p.gain.gain.value = p.vol; p.an = c.createAnalyser(); p.an.fftSize = 512; p.src.connect(p.gain); p.gain.connect(p.an); if (c.createStereoPanner) { p.pan = c.createStereoPanner(); p.pan.pan.value = p.panV || 0; p.gain.connect(p.pan); p.pan.connect(c.destination); } else p.gain.connect(c.destination);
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
    V.sync = function (ids) { V.want = ids.slice(); for (const id of [...V.peers.keys()]) if (!ids.includes(id)) kill(id); for (const id of ids) if (me < id && (!V.peers.has(id) || V.peers.get(id).state === 'failed' || V.peers.get(id).state === 'closed')) offer(id); };
    V.stop = function () { V.active = false; for (const id of [...V.peers.keys()]) kill(id); if (net) { if (offF) net.off('rtc', offF); if (recF) net.off('reconnected', recF); } offF = recF = null; };
    V.setPan = (id, v) => { const p = V.peers.get(id); if (p) { p.panV = v; if (p.pan) p.pan.pan.value = v; } }; // -1 = left ear, +1 = right ear
    V.setVolume = (id, v) => { const p = V.peers.get(id); if (p) { p.vol = v; if (p.gain) p.gain.gain.value = v; } };
    /* 0..1 loudness of a remote player right now (for a speaking indicator) */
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
