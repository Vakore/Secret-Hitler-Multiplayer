const { chromium } = require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 const pg=await (await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1})).newPage(); pg.on('pageerror',e=>console.log('PAGEERROR',e.message));
 await pg.goto('http://localhost:8080/index.html?auto&n=10&role=L'); await pg.waitForFunction(()=>window.Duel&&Duel.G);
 let done=0;
 for(let i=0;i<200&&done<2;i++){ await pg.waitForTimeout(400);
  const k=await pg.evaluate(()=>{const p=Duel.G.pick; if(!p) return null; const it=p.items[0]; if(it.kind==='pol'||it.name==='ja'||it.name==='nein') return it.kind||it.name; Duel.choose(0); return 'auto';});
  if(k==='pol'){ await pg.tap('#mchips button:nth-child(1)'); await pg.waitForTimeout(500); done++; await pg.screenshot({path:`../mob10b_${done}.png`}); console.log('shot',done,await pg.evaluate(()=>[document.getElementById('mConfirm').textContent,document.getElementById('mhint').textContent,getComputedStyle(document.getElementById('mplayers')).display,document.getElementById('prompt').textContent].join(' | '))); await pg.tap('#mConfirm'); }
  else if(k==='ja'||k==='nein'){ await pg.evaluate(()=>Duel.choose('ja')); }
 }
 await b.close();
})();
