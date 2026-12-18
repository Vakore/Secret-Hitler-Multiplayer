const { chromium } = require('playwright');
const MODE = process.argv[2] || 'basic';
(async()=>{
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});
 const mk=async(n)=>{const ctx=await b.newContext({viewport:{width:480,height:300}}); const pg=await ctx.newPage(); pg.on('pageerror',e=>console.log(n,'PAGEERROR',e.message)); await pg.goto('http://localhost:8080/index.html'); return pg;};
 const P=[await mk('A'),await mk('B'),await mk('C')], nm=['Alice','Bob','Cara'];
 await P[0].click('button[data-go=play]'); await P[0].click('button[data-act=gomulti]'); await P[0].waitForTimeout(600); await P[0].fill('#mpName','Alice'); await P[0].click('button[data-act=host]'); await P[0].click('[data-act=create]'); await P[0].waitForTimeout(800);
 for (const i of [1,2]){ await P[i].click('button[data-go=play]'); await P[i].click('button[data-act=gomulti]'); await P[i].fill('#mpName',nm[i]); await P[i].click('button[data-act=join]'); await P[i].waitForTimeout(1000); await P[i].click('.lobrow'); await P[i].waitForTimeout(600); }
 await P[0].click('#lobStart'); await P[0].waitForTimeout(1500);
 const driver=(p)=>p.evaluate(()=>{ if(window.__drv) return; window.__drv=setInterval(()=>{ try{ const g=Duel.G; if(g.pick){ const pk=g.pick; const it=pk.items; if(it.length&&it[0].name==='ja'){ Duel.choose('ja'); } else if(it.length) Duel.choose(Math.floor(Math.random()*it.length)); else Duel.choose(0);} const intro=document.getElementById('intro'); }catch(e){} },350); });
 for(const p of P) await driver(p);
 const snap=(p)=>p.evaluate(()=>{const D=Duel,G=D.G,N=D.N,me=D.SY.me,g=(l)=>Duel.toG(l); const roles=[];G.roles.forEach((r,l)=>roles[g(l)]=r); const alive=[];G.alive.forEach((a,l)=>alive[g(l)]=a); return JSON.stringify({round:G.round,pres:g(G.pres),chan:g(G.chan),lib:G.lib,fas:G.fas,dl:G.dl,df:G.df,tr:G.tracker,deck:G.deck.join(''),disc:G.discard.join(''),roles:roles.join(''),alive:alive.map(x=>+x).join(''),over:G.over,ff:!!G.ff});});
 const wait=(ms)=>P[0].waitForTimeout(ms);
 const compare=async(label,ps)=>{ // wait until round counters equal, then diff
   const S=await Promise.all(ps.map(snap)); const o=S.map(x=>JSON.parse(x)); const keys=Object.keys(o[0]); const bad=keys.filter(k=>k!=='round'&&k!=='ff'&&k!=='chan'&&k!=='disc'&&k!=='deck'&&o.some(x=>x[k]!==o[0][k]));
   console.log(label,'rounds',o.map(x=>x.round).join('/'),'L/F',o.map(x=>x.lib+'/'+x.fas).join(' '),'tracker',o.map(x=>x.tr).join(','),bad.length?'DIFF '+bad.join(','):'IN SYNC', o.some(x=>x.over)?'(over)':''); if(bad.length) console.log(S.join('\n')); };
 for(const k of ['g','0','`','F3']) await P[0].keyboard.press(k); console.log('debug keys: G.dbg=',await P[0].evaluate(()=>Duel.G.dbg),' dbg panel hidden=',await P[0].evaluate(()=>document.getElementById('dbg').hidden),' fas after 3s:',await P[0].evaluate(()=>Duel.G.fas));
 await wait(45000); await compare('t=45s',P);
 await wait(45000); await compare('t=90s',P);
 if (MODE==='leave') {
   const pre=JSON.parse(await snap(P[0])).round; console.log('closing Bob at round',pre);
   await P[1].close(); await wait(45000);
   await compare('after Bob left (A,C)',[P[0],P[2]]);
   // rejoin
   await wait(40000); await compare('later (A,C)',[P[0],P[2]]);
   const ctxB=await b.newContext({viewport:{width:480,height:300}}); // fresh ctx loses pid => cannot rejoin; real rejoin test uses reload below
 }
 if (MODE==='reload') {
   console.log('reloading Bob'); await P[1].reload(); await P[1].waitForTimeout(2500); await P[1].click('#rjGo'); await P[1].waitForTimeout(1000);
   console.log('Bob ff after rejoin:', JSON.parse(await snap(P[1])).ff); await driver(P[1]);
   await wait(20000); await compare('after Bob rejoined +20s',P); await wait(25000); await compare('+45s',P); await wait(25000); await compare('+70s',P);
 }
 await b.close();
})();
