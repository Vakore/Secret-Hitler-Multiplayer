/* Bot brain for Secret Hitler: coherent voting, nominations, policy play and power use.
   Pure functions of a game snapshot S plus a random source rf() in [0,1). Nothing is stored between calls, so every client that runs the
   same game with the same seeded rf() makes the same decision.  A bot only reads what a player in its seat could know:
   its own role, the allies its role reveals, public events, and the cards it held itself.

   S = { N, alive[], roles[] ('L'|'F'|'H'), lib, fas, tracker, pres, chan, lastPres, lastChan, hist[] }
   hist events (all appended by the game in order):
     {k:'gov',   pres, chan, votes:[0|1|-1 per seat], ok, fas}                  every election
     {k:'enact', pres, chan, type, hp:[3 types drawn], hc:[2 types handed], votes, veto}   a policy enacted by a government
     {k:'chaos', type}                                                              top card enacted after 3 failed elections
     {k:'inv',   pres, target, claim, real}                                         investigation (claim is public, real is only the president's)
     {k:'kill',  pres, target}                                                      execution                                                    */
(function (root) {
  'use strict';
  const lg = (p) => Math.log(p / (1 - p)), sg = (x) => 1 / (1 + Math.exp(-x)), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const nFas = (N) => Math.floor((N - 3) / 2) + 1; // Fascists including Hitler
  const party = (r) => (r === 'L' ? 'L' : 'F');
  const C3 = (n) => (n < 3 ? 0 : (n * (n - 1) * (n - 2)) / 6), C2 = (n) => (n < 2 ? 0 : (n * (n - 1)) / 2);

  /* what the bot in seat `me` knows for certain about seat i: 'L' | 'F' | 'H' | null */
  function known(S, me, i) {
    if (i === me) return S.roles[me];
    const r = S.roles[me];
    if (r === 'F') return S.roles[i];
    if (r === 'H' && S.N <= 6) return S.roles[i] === 'F' ? 'F' : 'L';
    return null;
  }

  /* Beliefs: s[i] = chance seat i is a Fascist (from my seat), pub[i] = what the table at large would believe (public evidence only),
     hit[i] = chance i is Hitler, cleared = elected Chancellor after the third Fascist policy (so surely not Hitler). */
  function beliefs(S, me) {
    const N = S.N, nf = nFas(N), prior = lg(clamp(nf / N, 0.05, 0.9));
    const run = (priv) => {
      const lo = Array(N).fill(prior); let fasNow = 0, lastPeek = null; const cleared = new Set(), invd = new Set();
      for (const e of S.hist) {
        if (e.k === 'gov') { if (e.ok && fasNow >= 3) cleared.add(e.chan); }
        else if (e.k === 'chaos') { if (e.type === 'F') fasNow++; lastPeek = null; }
        else if (e.k === 'peek') lastPeek = e;
        else if (e.k === 'say') { // a human's table talk
          if (!S.alive[e.who]) continue;
          if (e.t === 'acc') { if (priv && e.target === me && S.roles[me] === 'L' && e.claim === 'F') lo[e.who] += 2; else { const w = 1 - sg(lo[e.who]); lo[e.target] += e.claim === 'L' ? -0.8 * w : 1.2 * w; } }
          else if (e.t === 'self') lo[e.who] += e.claim === 'L' ? -0.25 : 1.5;
        }
        else if (e.k === 'enact') {
          if (!e.type) continue; // a vetoed government: nothing was enacted
          if (e.type === 'F') { lo[e.chan] += 0.8; lo[e.pres] += 0.45; fasNow++; } else { lo[e.chan] -= 1.1; lo[e.pres] -= 0.7; }
          if (e.votes) for (let i = 0; i < N; i++) { const v = e.votes[i]; if (v < 0 || i === e.pres || i === e.chan) continue; if (e.type === 'F') lo[i] += v ? 0.14 : -0.08; else lo[i] += v ? -0.1 : 0.16; }
          if (priv && !e.veto) {
            if (e.pres === me && e.hc && e.hc.includes('L') && e.type === 'F') lo[e.chan] = 6; // I handed over a Liberal and they enacted Fascist
            if (e.chan === me && e.hc && e.hc.length === 2 && e.hc[0] === 'F' && e.hc[1] === 'F' && e.type === 'F' && S.roles[me] === 'L') { // handed two Fascists: draw odds decide how guilty the President is
              lo[e.pres] += 0.9; // handed two Fascists: the draw was either unlucky or rigged
            }
          }
        } else if (e.k === 'inv') {
          invd.add(e.target);
          if (e.pres === me && priv) lo[e.target] = e.real === 'F' ? 6 : -6;
          else if (priv && e.target === me && S.roles[me] === 'L' && e.claim === 'F') lo[e.pres] = 6; // they called ME a Fascist, so they lie
          else if (e.claim) { const w = 1 - sg(lo[e.pres]); lo[e.target] += e.claim === 'F' ? 2.2 * w : -1.4 * w; if (e.claim === 'F') lo[e.pres] += 0.9 * (1 - sg(lo[e.target])); }
        } else if (e.k === 'claim') { // what the President and Chancellor said about the cards: if the stories differ, one of them lies
          const clash = (x, y, truthA, truthB) => { // x and y are seats whose stories differ; truthA/B: seat I know to be honest
            if (priv && S.roles[me] === 'L' && x === me) lo[y] = 6; else if (priv && S.roles[me] === 'L' && y === me) lo[x] = 6;
            else { const a = sg(lo[x]), b = sg(lo[y]), t = a + b || 1; lo[x] += (1.9 * a) / t + 0.2; lo[y] += (1.9 * b) / t + 0.2; }
          };
          if (lastPeek && e.pd && lastPeek.pres !== e.pres) { // the next President saw exactly the cards the peek revealed
            const mine = priv && S.roles[me] === 'L';
            if (mine && lastPeek.pres === me) { if (e.pd !== lastPeek.real) lo[e.pres] = 6; }
            else if (mine && e.pres === me && e.hd) { if (e.hd !== lastPeek.claim) lo[lastPeek.pres] = 6; }
            else if (e.pd !== lastPeek.claim) clash(lastPeek.pres, e.pres);
          }
          lastPeek = null;
          if (e.pr != null && e.cr != null && e.pr !== e.cr) clash(e.pres, e.chan);
        }
      }
      return { lo, cleared, invd };
    };
    const pubR = run(false), prR = run(true);
    const pub = pubR.lo.map(sg), s = prR.lo.map(sg);
    for (let i = 0; i < N; i++) { const k = known(S, me, i); if (k) { s[i] = k === 'L' ? 0.001 : 0.999; } }
    s[me] = S.roles[me] === 'L' ? 0.001 : 0.999;
    for (let i = 0; i < N; i++) if (!S.alive[i]) { s[i] = pub[i] = 0.5; }
    const hit = Array(N).fill(0); let tot = 0;
    for (let i = 0; i < N; i++) {
      if (!S.alive[i] || prR.cleared.has(i)) continue; const k = known(S, me, i);
      hit[i] = k ? (k === 'H' ? 1 : 0) : i === me ? 0 : s[i] * s[i]; tot += hit[i];
    }
    if (tot > 0) for (let i = 0; i < N; i++) hit[i] /= tot;
    return { s, pub, hit, cleared: prR.cleared, invd: prR.invd, prior: sg(prior) };
  }

  const others = (S, me) => [...Array(S.N).keys()].filter((i) => i !== me && S.alive[i]);
  const isTeam = (S, me, i) => known(S, me, i) === 'F' || known(S, me, i) === 'H';

  /* ---------- voting ---------- */
  function vote(S, me, p, c, rf) {
    const role = S.roles[me], B = beliefs(S, me), tr = S.tracker, j = (rf() - 0.5);
    if (role === 'L') {
      const mine = me === p || me === c, mem = [p, c].filter((x) => x !== me);
      if (S.fas >= 3 && c !== me && !B.cleared.has(c) && B.hit[c] > (tr >= 2 ? 3 : 1.25) / S.alive.filter(Boolean).length) return false; // could be Hitler
      if (mem.some((x) => B.s[x] > 0.82 && tr < 2)) return false;
      let m = mem.length === 2 ? B.s[p] * 0.4 + B.s[c] * 0.6 : B.s[mem[0]];
      let margin = B.prior + 0.06 + (tr === 1 ? 0.08 : tr >= 2 ? 0.3 : 0) + (mine ? 0.12 : 0);
      return m + j * 0.2 < margin;
    }
    const team = (x) => x !== me && isTeam(S, me, x), self = me === p || me === c;
    if (S.fas >= 3 && S.roles[c] === 'H') return true; // Hitler Chancellor wins the game
    const allyIn = team(p) || team(c);
    if (self) return rf() < 0.95;
    if (allyIn) { const ally = team(c) ? c : p; if (S.fas < 3 && B.pub[ally] > 0.8 && rf() < 0.35) return false; return rf() < 0.92; }
    // an all-Liberal government: Fascists block it, but sometimes wave one through to look reasonable
    const cover = role === 'H' ? (S.fas < 3 ? 0.4 : 0.2) : S.fas < 2 ? 0.2 : 0.08;
    return rf() < (tr >= 2 ? Math.max(cover, 0.3) : cover);
  }

  /* ---------- nominations ---------- */
  function nominate(S, me, cand, rf) {
    const role = S.roles[me], B = beliefs(S, me); let best = cand[0], bs = -1e9;
    for (const c of cand) {
      let sc;
      if (role === 'L') {
        sc = -B.s[c] + (S.fas >= 3 ? (B.cleared.has(c) ? 0.6 : -B.hit[c] * 1.2) : 0) + (B.invd.has(c) && B.s[c] < 0.2 ? 0.25 : 0);
      } else {
        const ally = isTeam(S, me, c), hitler = S.roles[c] === 'H';
        if (role === 'H') sc = (1 - B.pub[c]) + (ally ? (S.fas >= 3 ? 0.25 : -0.2) : 0);
        else sc = (1 - B.pub[c]) * 0.6 + (ally ? (B.pub[c] < 0.6 ? 0.35 : -0.15) : 0) + (hitler && S.fas >= 3 && B.pub[c] < 0.75 ? 2 : 0);
      }
      sc += (rf() - 0.5) * 0.12;
      if (sc > bs) { bs = sc; best = c; }
    }
    return best;
  }

  /* ---------- policy play. Hands are arrays of 'L' / 'F'. ---------- */
  function discard(S, me, hand, chan, rf) {
    const role = S.roles[me], iF = hand.indexOf('F'), iL = hand.indexOf('L');
    if (role === 'L') return iF >= 0 ? iF : 0;
    const cover = role === 'H' ? (S.fas < 3 ? 0.3 : 0.1) : S.fas < 2 ? 0.12 : 0.03, ally = isTeam(S, me, chan);
    if (iL >= 0 && iF >= 0 && !ally && rf() < cover) return iF; // pass a Liberal along to look clean
    return iL >= 0 ? iL : 0;
  }
  function enact(S, me, hand, pres, canVeto, rf) { // returns the index to enact, or -1 = propose a veto
    const role = S.roles[me], iF = hand.indexOf('F'), iL = hand.indexOf('L');
    if (role === 'L') { if (iL >= 0) return iL; return canVeto && rf() < 0.85 ? -1 : 0; }
    if (canVeto && iF < 0 && rf() < (isTeam(S, me, pres) ? 0.9 : 0.6)) return -1;
    if (iF < 0) return 0; if (iL < 0) return iF;
    const cover = role === 'H' ? (S.fas < 3 ? 0.25 : 0.05) : S.fas < 2 ? 0.1 : 0; // sneaky
    if (S.N % 2 === 0) { /* fewer liberals to hide among: more reckless */ }
    return rf() < cover ? iL : iF;
  }
  function vetoAgree(S, me, hand, rf) {
    const role = S.roles[me], bothF = hand.every((x) => x === 'F'), bothL = hand.every((x) => x === 'L');
    if (role === 'L') return bothF || (!bothL && rf() < 0.05);
    return bothL || (!bothF && rf() < 0.05);
  }

  /* ---------- powers ---------- */
  function target(S, me, kind, cand, rf) {
    const role = S.roles[me], B = beliefs(S, me); let best = cand[0], bs = -1e9;
    for (const c of cand) {
      let sc;
      if (kind === 'inv') {
        if (role === 'L') sc = B.s[c] * (1 - 0.6 * (B.s[c] > 0.9 ? 1 : 0)) - (B.invd.has(c) ? 0.5 : 0);
        else sc = isTeam(S, me, c) ? -1 : (1 - B.pub[c]) * 0.7 + 0.1 - (B.invd.has(c) ? 0.5 : 0); // a Liberal everyone trusts
      } else if (kind === 'special') {
        sc = role === 'L' ? -B.s[c] : (isTeam(S, me, c) ? (S.fas >= 3 && S.roles[c] === 'H' && B.pub[c] < 0.7 ? 2 : 0.6 - B.pub[c]) : -1 + (1 - B.pub[c]) * 0.3);
      } else { // execution
        if (role === 'L') sc = S.fas >= 3 ? B.hit[c] + B.s[c] * 0.2 : B.s[c];
        else sc = isTeam(S, me, c) ? -3 : (1 - B.pub[c]) + (B.invd.has(c) ? 0.05 : 0); // shoot the Liberal most likely to be believed
      }
      sc += (rf() - 0.5) * 0.08;
      if (sc > bs) { bs = sc; best = c; }
    }
    return best;
  }
  /* what the President announces after an investigation: 'L' or 'F' */
  function claimInv(S, me, tg, rf) {
    const role = S.roles[me], real = party(S.roles[tg]);
    if (role === 'L') return real;
    if (role === 'H') { const first = !S.hist.some((e) => e.k === 'inv'); return S.N >= 9 && first ? (real === 'L' ? 'F' : 'L') : 'L'; }
    if (isTeam(S, me, tg)) return 'L';
    return rf() < 0.8 ? 'F' : 'L';
  }

  /* what the President says about the cards. drawn/passed are arrays of 'L'/'F'. Fascists lie to hide a Liberal policy they threw away */
  const str = (a) => a.slice().sort().join('');
  function claimPres(S, me, drawn, passed, chan, rf) {
    let d = str(drawn); const p = str(passed);
    if (S.roles[me] !== 'L' && !passed.includes('L') && drawn.includes('L') && rf() < 0.85) d = 'FFF';
    return { drawn: d, passed: p };
  }
  /* what the Chancellor says they were handed. A Fascist who buried a Liberal policy blames the President (who then seems to lie) */
  function claimChan(S, me, recv, enacted, pres, rf) {
    let r = str(recv);
    if (S.roles[me] !== 'L' && recv.includes('L') && enacted === 'F' && !isTeam(S, me, pres) && rf() < 0.7) r = 'FF';
    return { recv: r };
  }
  /* what the President says the top three cards were after a policy peek (5-6 players). Fascists hide Liberal policies from a non-teammate. */
  function claimPeek(S, me, top, nextPres, rf) {
    const t = str(top);
    if (S.roles[me] !== 'L' && top.includes('L') && !isTeam(S, me, nextPres) && rf() < 0.6) return 'FFF';
    return t;
  }
  /* ---- table talk: understands a few fixed phrases (no opinions, only the same facts bots state) ----
     "Bob is a liberal / fascist / hitler", "I checked Bob: fascist", "I am liberal", "I drew FFL", "I passed FL", "I got LF" / "I was handed LF", "top three FLL" */
  const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function parseChat(text, names) {
    const t = ' ' + String(text).toLowerCase().replace(/[“”"'`]/g, '').replace(/\s+/g, ' ') + ' ', out = [];
    const cl = (w) => (/^(lib|liberal|libby|lib\.|l)$/.test(w) ? 'L' : 'F');
    const order = names.map((n, g) => [n && String(n).toLowerCase().replace(/ \(away\)| \(dead\)/g, ''), g]).filter(([n]) => n).sort((a, b) => b[0].length - a[0].length);
    const role = '(liberal|libby|lib|fascist|facist|fash|fas|hitler)';
    for (const [n, g] of order) {
      const e = esc(n);
      let m = t.match(new RegExp('\\b' + e + '\\b[ ,:=-]*(?:is |was |seems |looks |has been |came back |checked |investigated )*(?:a |the |100% |definitely |totally |100 )*' + role + '\\b'));
      if (!m) m = t.match(new RegExp('(?:investigated|inspected|checked|looked at) ' + e + '\\b[^.!?]{0,24}?\\b' + role + '\\b'));
      if (m) { out.push({ t: 'acc', target: g, claim: cl(m[1]) }); break; }
    }
    if (!out.length) { const m = t.match(new RegExp(' i(?: am|m|\'m| a)? (?:a |definitely |totally )?' + role + '\\b')); if (m) out.push({ t: 'self', claim: cl(m[1]) }); }
    const d = t.match(/(?:drew|drawn|draw|saw) ([lf]{3})\b/), pa = t.match(/(?:passed|gave|sent|pass) (?:you |him |her |them )?([lf]{2})\b/), rc = t.match(/(?:got|received|was handed|was given|handed me|had|recv) ([lf]{2})\b/), pk = t.match(/(?:peek(?:ed)?|top (?:three|3|cards)|top is|top are)[^lf]{0,16}\b([lf]{3})\b/);
    const so = (x) => x.toUpperCase().split('').sort().join('');
    if (d || pa) out.push({ t: 'cards', drawn: d ? so(d[1]) : null, passed: pa ? so(pa[1]) : null });
    if (rc) out.push({ t: 'cards', recv: so(rc[1]) });
    if (pk) out.push({ t: 'peek', claim: so(pk[1]) });
    return out;
  }
  const Brain = { parseChat, claimPeek, claimPres, claimChan, beliefs, vote, nominate, discard, enact, vetoAgree, target, claimInv, known, nFas };
  root.Brain = Brain;
  if (typeof module !== 'undefined') module.exports = Brain;
})(typeof window !== 'undefined' ? window : globalThis);
