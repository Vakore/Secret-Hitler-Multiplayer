const { chromium } = require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required']});
 const mk=async(name)=>{const ctx=await b.newContext({viewport:{width:900,height:500}}); const pg=await ctx.newPage(); pg.on('pageerror',e=>console.log(name,'PAGEERROR',e.message)); await pg.goto('http://localhost:8080/index.html'); return pg;};
 const P=[await mk('A'),await mk('B'),await mk('C')], nm=['Alice','Bob','Cara'];
 await P[0].click('button[data-go=play]'); await P[0].click('button[data-act=gomulti]'); await P[0].waitForTimeout(600); await P[0].fill('#mpName','Alice'); await P[0].click('button[data-act=host]'); await P[0].click('[data-act=create]'); await P[0].waitForTimeout(800);
 for (const i of [1,2]){ await P[i].click('button[data-go=play]'); await P[i].click('button[data-act=gomulti]'); await P[i].fill('#mpName',nm[i]); await P[i].click('button[data-act=join]'); await P[i].waitForTimeout(1000); await P[i].click('.lobrow'); await P[i].waitForTimeout(600); }
 await P[0].click('#lobStart'); await P[0].waitForTimeout(2500);
 const info=(p)=>p.evaluate(()=>({id:Net.id,conn:VoiceNet.connected(),ids:[...VoiceNet.peers.keys()],states:[...VoiceNet.peers.keys()].map(k=>VoiceNet.state(k))}));
 for (let t=0;t<12;t++){ await P[0].waitForTimeout(1000); const c=await Promise.all(P.map(p=>p.evaluate(()=>VoiceNet.connected()))); if(c.every(x=>x===2)) break; }
 const ids=await Promise.all(P.map(info)); console.log('mesh:', JSON.stringify(ids));
 const peak=(p,id,ms=3500)=>p.evaluate(async([id,ms])=>{let m=0;const t=Date.now();while(Date.now()-t<ms){m=Math.max(m,VoiceNet.level(id));await new Promise(r=>setTimeout(r,40));}return +m.toFixed(3);},[id,ms]);
 const idOf=ids.map(x=>x.id);
 console.log('A hears B/C:', await peak(P[0],idOf[1]), await peak(P[0],idOf[2]));
 console.log('C hears A/B:', await peak(P[2],idOf[0]), await peak(P[2],idOf[1]));
 // per-player mute in A's voice menu model (seat 1 = Bob by lobby order)
 await P[0].evaluate(()=>{Duel.VOICE[1].mute=true;}); await P[0].waitForTimeout(1200);
 console.log('A muted seat1 -> level B:', await peak(P[0],idOf[1],2500), ' (C unaffected:', await peak(P[0],idOf[2],2500),')');
 await P[0].evaluate(()=>{Duel.VOICE[1].mute=false;Duel.VOICE[1].vol=0.3;}); await P[0].waitForTimeout(1200);
 console.log('A seat1 vol 0.3 -> level B:', await peak(P[0],idOf[1],2500));
 await P[2].keyboard.press('m'); await P[2].waitForTimeout(800);
 console.log('C pressed M (mic', await P[2].textContent('#micind'),') A hears C:', await peak(P[0],idOf[2],2500));
 await P[1].close(); await P[0].waitForTimeout(3500);
 console.log('after Bob closes tab, A peers:', JSON.stringify(await info(P[0])));
 await b.close();
})();
