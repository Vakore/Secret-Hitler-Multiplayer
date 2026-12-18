const { chromium } = require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});
 const LOOKS=[{hat:'fedora',must:true,suit:1,tie:2,shirt:3},{hat:'none',must:false,suit:2,tie:1,shirt:0},{hat:'fedora',must:false,suit:3,tie:3,shirt:5}];
 const mk=async(n,i)=>{const ctx=await b.newContext({viewport:{width:520,height:320}}); await ctx.addInitScript((l)=>{localStorage.setItem('shset',JSON.stringify({look:l}))},LOOKS[i]); const pg=await ctx.newPage(); pg.on('pageerror',e=>console.log(n,'PAGEERROR',e.message)); await pg.goto('http://localhost:8080/index.html'); return pg;};
 const P=[await mk('A',0),await mk('B',1),await mk('C',2)], nm=['Alice','Bob','Cara'];
 await P[0].click('button[data-go=play]'); await P[0].click('button[data-act=gomulti]'); await P[0].waitForTimeout(600); await P[0].fill('#mpName','Alice'); await P[0].click('button[data-act=host]'); await P[0].click('[data-act=create]'); await P[0].waitForTimeout(800);
 for (const i of [1,2]){ await P[i].click('button[data-go=play]'); await P[i].click('button[data-act=gomulti]'); await P[i].fill('#mpName',nm[i]); await P[i].click('button[data-act=join]'); await P[i].waitForTimeout(1000); await P[i].click('.lobrow'); await P[i].waitForTimeout(600); }
 await P[0].click('#lobStart'); await P[0].waitForTimeout(3000);
 const info=(p)=>p.evaluate(()=>{const D=Duel,N=D.N; const o=[]; for(let l=0;l<N;l++){const g=D.toG(l),lk=D.looks[l]; o[g]={slot:l,hat:lk.hat,must:!!lk.mustache,suit:(lk.suitCol||[]).map(x=>+x.toFixed(2)).join(),gl:lk.glasses};} return {me:D.SY.me,ring:D.ring.join(''),byG:o};});
 const I=await Promise.all(P.map(info)); 
 const same=I.every(x=>x.ring===I[0].ring && JSON.stringify(x.byG.map(y=>[y.hat,y.must,y.suit,y.gl]))===JSON.stringify(I[0].byG.map(y=>[y.hat,y.must,y.suit,y.gl])));
 console.log('ring (identity at each chair):',I[0].ring,' identities of players:',I.map(x=>x.me).join(','),' looks consistent on all clients:',same);
 console.log('human looks by identity:',JSON.stringify(I[0].byG.slice(0,3).map(y=>[y.hat,y.must,y.suit])));
 console.log('local seat of each identity on A:',I[0].byG.map(y=>y.slot).join(''),' on B:',I[1].byG.map(y=>y.slot).join(''));
 // head sync: A looks hard to the side
 await P[0].mouse.move(500,160); await P[0].waitForTimeout(1500);
 const aId=I[0].me; const hy=await P[1].evaluate((g)=>Duel.bots[Duel.toL(g)].yaw,aId); const ay=await P[0].evaluate(()=>Duel.cam.yaw);
 console.log('A cam yaw',ay.toFixed(2),' -> A head yaw as seen on B',hy.toFixed(2));
 // death: kill B's identity everywhere
 const bId=I[1].me; await Promise.all(P.map(p=>p.evaluate((g)=>{Duel.kill(Duel.toL(g));},bId))); await P[0].waitForTimeout(3500);
 console.log('B dead: top-down',await P[1].evaluate(()=>[Duel.G.top,Duel.cam.ov.toFixed(2)]));
 const yb=await P[0].evaluate((g)=>Duel.bots[Duel.toL(g)].yaw,bId); await P[1].mouse.move(20,160); await P[1].waitForTimeout(1500); const yb2=await P[0].evaluate((g)=>Duel.bots[Duel.toL(g)].yaw,bId); console.log('B head frozen on A after death:',yb.toFixed(3),yb2.toFixed(3));
 // kill C too (so B can talk to a dead peer)
 const cId=I[2].me; await Promise.all(P.map(p=>p.evaluate((g)=>{Duel.kill(Duel.toL(g));},cId))); await P[0].waitForTimeout(3000);
 const send=async(p,t)=>{await p.keyboard.press('t'); await p.keyboard.type(t); await p.keyboard.press('Enter');};
 const chat=(p)=>p.evaluate(()=>document.getElementById('chatlog')?document.getElementById('chatlog').innerText:[...document.querySelectorAll('#chat div')].map(d=>d.innerText).join('|'));
 await send(P[1],'dead-hello'); await send(P[0],'alive-hello'); await P[0].waitForTimeout(1200);
 for(const [n,p] of [['A alive',P[0]],['B dead',P[1]],['C dead',P[2]]]) console.log(n,'sees:',(await chat(p)).replace(/\s+/g,' ').slice(-140));
 console.log('A hears dead B volume:', await P[0].evaluate((g)=>{const id=Duel.SY.gids[g];return VoiceNet.peers.get(id)?VoiceNet.peers.get(id).vol:'n/a'},bId), ' C(dead) hears B:', await P[2].evaluate((g)=>{const id=Duel.SY.gids[g];return VoiceNet.peers.get(id)?VoiceNet.peers.get(id).vol:'n/a'},bId));
 await b.close();
})();
