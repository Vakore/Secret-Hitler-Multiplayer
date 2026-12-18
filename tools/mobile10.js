const { chromium } = require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2}); const pg=await ctx.newPage(); pg.on('pageerror',e=>console.log('PAGEERROR',e.message));
 await pg.goto('http://localhost:8080/index.html?auto&n=10&role=L'); await pg.waitForFunction(()=>window.Duel&&Duel.G);
 await pg.evaluate(()=>{Duel.G.fas=Duel.G.df=5;}); let shots=0;
 for(let i=0;i<160&&shots<3;i++){ await pg.waitForTimeout(500);
  const pk=await pg.evaluate(()=>{const p=Duel.G.pick;return p?{k:p.items[0].kind||p.items[0].name,btn:p.btn}:null});
  if(!pk){ if(await pg.evaluate(()=>!document.getElementById('ask').hidden)) { await pg.tap('#ask [data-y]'); } continue; }
  if(pk.k==='pol'&&shots<2){ shots++; await pg.tap('#mchips button:nth-child(1)'); await pg.waitForTimeout(400); await pg.screenshot({path:`../mob10_policy_${shots}.png`}); console.log('policy pick',JSON.stringify(pk), await pg.evaluate(()=>document.getElementById('mConfirm').textContent), 'veto btn visible:', await pg.evaluate(()=>!document.getElementById('mVeto').hidden)); }
  if(pk.k==='seat'&&!global.s1){global.s1=1; await pg.tap('#mplayers button.cand'); await pg.waitForTimeout(400); await pg.screenshot({path:'../mob10_seat.png'});}
  if((pk.k==='ja'||pk.k==='nein')&&!global.s2){global.s2=1; await pg.tap('#mchips button:nth-child(1)'); await pg.waitForTimeout(400); await pg.screenshot({path:'../mob10_vote.png'});}
  if(pk.k==='ja'||pk.k==='nein'){ await pg.tap('#mchips button:nth-child(1)'); }
  else if(pk.k==='seat'){ await pg.tap('#mplayers button.cand'); }
  else if(pk.k==='pol'){ await pg.tap('#mchips button:nth-child(1)'); }
  await pg.waitForTimeout(250); if(await pg.evaluate(()=>!document.getElementById('mConfirm').disabled)) await pg.tap('#mConfirm');
 }
 await b.close();
})();
