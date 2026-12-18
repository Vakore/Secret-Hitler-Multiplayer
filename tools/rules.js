const { chromium } = require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 const pg=await (await b.newContext({viewport:{width:480,height:300}})).newPage(); const errs=[];
 pg.on('pageerror',e=>{errs.push(e.message);console.log('PAGEERROR',e.message)});
 await pg.goto('http://localhost:8080/index.html?auto&n=5&role=L');
 await pg.waitForFunction(()=>window.Duel&&Duel.G); 
 await pg.evaluate(()=>{ const G=Duel.G; G.fas=G.df=5; window.__log=[]; window.__sawNom=[]; let lastRound=-1;
  setInterval(()=>{ try{
   const ask=document.getElementById('ask'); if(!ask.hidden){ window.__log.push('ASK:'+ask.querySelector('.q').textContent); ask.querySelector('[data-y]').click(); return; }
   if(G.pick){ const it=G.pick.items; if(it.length&&it[0].kind==='seat'){ window.__sawNom.push({pres:G.pres,lastC:G.lastChan,lastP:G.lastPres,cands:it.map(x=>x.i)}); Duel.choose(0); }
    else if(it.length&&it[0].name==='ja') Duel.choose('ja');
    else if(G.pick.keys&&G.pick.keys.x){ window.__log.push('veto offered r'+G.round); document.getElementById('vetoBtn').click(); }
    else Duel.choose(0);} }catch(e){window.__log.push('ERR '+e.message)} },250); });
 for(let i=0;i<10;i++){ await pg.waitForTimeout(10000); const st=await pg.evaluate(()=>({round:Duel.G.round,fas:Duel.G.fas,tr:Duel.G.tracker,over:Duel.G.over,log:window.__log.slice(-6)})); console.log(JSON.stringify(st)); if(st.over)break; }
 const nom=await pg.evaluate(()=>window.__sawNom); console.log('nominations seen:',JSON.stringify(nom.slice(0,6)));
 console.log('eligibility violations:',nom.filter(n=>n.cands.includes(n.lastC)||n.cands.includes(n.pres)).length, 'errors',errs.length);
 await b.close();
})();
