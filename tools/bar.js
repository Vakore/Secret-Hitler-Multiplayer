const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
for(const [n,vp] of [['portrait',{width:390,height:844}],['landscape',{width:844,height:390}]]){const pg=await (await b.newContext({viewport:vp,hasTouch:true,isMobile:true,deviceScaleFactor:1.5})).newPage();
await pg.goto('http://localhost:8080/index.html?auto&n=10&hold');await pg.waitForFunction(()=>window.Duel&&Duel.G);await pg.waitForTimeout(2500);
await pg.evaluate(()=>{Duel.G.nominated=true;Duel.G.chan=3; document.getElementById('title').innerHTML='<b>Bot 7</b> President &nbsp;·&nbsp; <i>Bot 8</i> Chancellor';});
await pg.waitForTimeout(800);console.log(n,await pg.evaluate(()=>Math.round(document.getElementById('title').getBoundingClientRect().width)+'px of '+innerWidth));await pg.screenshot({path:`../bar_${n}.png`,clip:{x:0,y:0,width:vp.width,height:160}});}
await b.close();})();
