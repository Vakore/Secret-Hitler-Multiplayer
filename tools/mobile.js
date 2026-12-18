const { chromium, devices } = require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 for (const [name,vp] of [['portrait',{width:390,height:844}],['landscape',{width:844,height:390}]]) {
  const ctx=await b.newContext({viewport:vp,hasTouch:true,isMobile:true,deviceScaleFactor:2}); const pg=await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>{errs.push(e.message);console.log(name,'PAGEERROR',e.message)});
  await pg.goto('http://localhost:8080/index.html?auto&n=7&role=F');
  await pg.waitForFunction(()=>window.Duel&&Duel.G); await pg.waitForTimeout(6000);
  console.log(name,'classes:',await pg.evaluate(()=>document.body.className), 'panel h:',await pg.evaluate(()=>document.getElementById('mpanel').offsetHeight), 'gl size:',await pg.evaluate(()=>[document.getElementById('gl').clientWidth,document.getElementById('gl').clientHeight].join('x')));
  await pg.screenshot({path:`../mob_${name}_1.png`});
  // wait for a pick
  for(let i=0;i<40;i++){ if(await pg.evaluate(()=>!!Duel.G.pick)) break; await pg.waitForTimeout(500);} 
  const pick=await pg.evaluate(()=>{const pk=Duel.G.pick; return pk?{btn:pk.btn,n:pk.items.length,kind:pk.items[0].kind||pk.items[0].name,conf:document.getElementById('mConfirm').textContent,dis:document.getElementById('mConfirm').disabled}:null});
  console.log(name,'pick:',JSON.stringify(pick));
  // tap first chip/player to select, confirm
  if(pick){ const sel=pick.kind==='seat'?'#mplayers button.cand':'#mchips button'; if(await pg.$(sel) && await (await pg.$(sel)).isVisible()){ await pg.tap(sel);} else { const c=await pg.evaluate(()=>{const it=Duel.G.pick.items.find(x=>x.scr); return it?[(it.scr.x0+it.scr.x1)/2,(it.scr.y0+it.scr.y1)/2]:null}); if(c) await pg.touchscreen.tap(c[0],c[1]); } await pg.waitForTimeout(600);
   console.log(name,'after select:',await pg.evaluate(()=>({tsel:Duel.G.pick&&Duel.G.pick.tsel,conf:document.getElementById('mConfirm').textContent,dis:document.getElementById('mConfirm').disabled})));
   await pg.screenshot({path:`../mob_${name}_2.png`});
   await pg.tap('#mConfirm'); await pg.waitForTimeout(800); console.log(name,'after confirm pick cleared:',await pg.evaluate(()=>!Duel.G.pick)); }
  console.log(name,'errors',errs.length); await ctx.close();
 }
 await b.close();
})();
