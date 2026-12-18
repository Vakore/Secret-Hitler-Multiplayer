const { chromium } = require('playwright');
const MODE = process.argv[2]; // mouse | keyboard | gamepad | touch-portrait | touch-landscape
const touch = MODE.startsWith('touch'), vp = MODE==='touch-portrait'?{width:390,height:844}:MODE==='touch-landscape'?{width:844,height:390}:{width:1280,height:720};
const out=(n)=>`../shots/${MODE}_${n}.png`;
(async()=>{
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 const ctx=await b.newContext({viewport:vp,hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?1.5:1});
 await ctx.addInitScript(()=>{ window.__pad={connected:true,id:'fake',index:0,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}; if(location.search.includes('pad')) navigator.getGamepads=()=>[window.__pad]; });
 const pg=await ctx.newPage(); pg.on('pageerror',e=>console.log(MODE,'PAGEERROR',e.message));
 const url='http://localhost:8080/index.html?auto&n=10&role=F'+(MODE==='gamepad'?'&pad':'');
 const press=async(i)=>{await pg.evaluate((i)=>{__pad.buttons[i].pressed=true},i); await pg.waitForTimeout(160); await pg.evaluate((i)=>{__pad.buttons[i].pressed=false},i); await pg.waitForTimeout(160);};
 const center=()=>pg.evaluate(()=>{const gl=document.getElementById('gl'),W=gl.clientWidth,H=gl.clientHeight;const cs=Duel.G.pick.items.filter(x=>x.scr).map(x=>[(x.scr.x0+x.scr.x1)/2,(x.scr.y0+x.scr.y1)/2]).filter(c=>c[0]>40&&c[0]<W-40&&c[1]>60&&c[1]<H-40);cs.sort((a,b)=>Math.abs(a[0]-W/2)-Math.abs(b[0]-W/2));return cs[0]||null;});
 const kind=()=>pg.evaluate(()=>{const p=Duel.G.pick;if(!p)return null;const it=p.items[0];return it.kind==='seat'?'seat':it.kind==='pol'?'policy':(it.name==='ja'||it.name==='nein')?'vote':'ok';});
 // select (and show) the first sensible item with this input method, screenshot, then confirm
 const selectAndConfirm=async(tag)=>{
  const k=await kind(); const name=`${tag}_${k}`;
  if(MODE==='mouse'){ const c=await center(); if(c){ await pg.mouse.move(c[0],c[1]); await pg.waitForTimeout(500);} await pg.screenshot({path:out(name)}); if(c) await pg.mouse.click(c[0],c[1]); else await pg.keyboard.press('Enter'); }
  else if(MODE==='keyboard'){ await pg.keyboard.press('ArrowRight'); await pg.waitForTimeout(2200); await pg.screenshot({path:out(name)}); await pg.keyboard.press('Enter'); }
  else if(MODE==='gamepad'){ await press(15); await pg.waitForTimeout(2200); await pg.screenshot({path:out(name)}); await press(0); }
  else { const portrait=MODE==='touch-portrait'; if(k==='policy'||k==='vote'){ await pg.tap('#mchips button:nth-child(1)'); } else if(k==='seat'){ const c=await center(); if(c) await pg.touchscreen.tap(c[0],c[1]); } await pg.waitForTimeout(2200); await pg.screenshot({path:out(name)}); if(!(await pg.$eval('#mConfirm',e=>e.disabled))) await pg.tap('#mConfirm'); }
  await pg.waitForTimeout(600);
 };
 // 1) staged executive powers (instant)
 await pg.goto(url+'&hold'); await pg.waitForFunction(()=>window.Duel&&Duel.G); await pg.waitForTimeout(2500);
 for(const kind of ['peek','invest','special','kill']){ 
  await pg.evaluate((k)=>{Duel.power(k)},kind);
  for(let i=0;i<40;i++){ if(await pg.evaluate(()=>!!Duel.G.pick)) break; await pg.waitForTimeout(400);} 
  if(await pg.evaluate(()=>!!Duel.G.pick)){ await selectAndConfirm('power-'+kind); }
  for(let i=0;i<30&&await pg.evaluate(()=>Duel.G.pick||document.body.classList.contains('pick'));i++){ await pg.evaluate(()=>{ if(Duel.G.pick) Duel.choose(0); }); await pg.waitForTimeout(500);} await pg.waitForTimeout(kind==='kill'?9000:5500);
 }
 // 2) the natural flow in a fresh game: nominate, vote, discard (and enact if the human becomes chancellor)
 await pg.goto(url); await pg.waitForFunction(()=>window.Duel&&Duel.G); await pg.waitForTimeout(2000);
 const seen=new Set();
 for(let i=0;i<240&&seen.size<3;i++){ await pg.waitForTimeout(400); const k=await kind(); if(!k||seen.has(k)||k==='ok') { if(k&&k!=='ok'&&seen.has(k)) await pg.evaluate(()=>Duel.choose(0)); continue; }
  seen.add(k); await selectAndConfirm('flow'); }
 console.log(MODE,'captured:',[...seen].join(','));
 await b.close();
})();
