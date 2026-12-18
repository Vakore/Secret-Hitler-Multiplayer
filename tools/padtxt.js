const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});const ctx=await b.newContext({viewport:{width:1280,height:720}});
await ctx.addInitScript(()=>{window.__pad={connected:true,id:'f',index:0,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};navigator.getGamepads=()=>[window.__pad];});
const pg=await ctx.newPage();pg.on('pageerror',e=>console.log('PAGEERROR',e.message));
await pg.goto('http://localhost:8080/index.html?auto&n=10&hold');await pg.waitForFunction(()=>window.Duel&&Duel.G);await pg.waitForTimeout(2500);
const press=async(i)=>{await pg.evaluate((i)=>{__pad.buttons[i].pressed=true},i);await pg.waitForTimeout(200);await pg.evaluate((i)=>{__pad.buttons[i].pressed=false},i);await pg.waitForTimeout(300);};
const prompt=()=>pg.evaluate(()=>document.getElementById('prompt').innerText.replace(/\s+/g,' '));
for(const k of ['kill','peek','invest']){ await pg.evaluate((k)=>{Duel.power(k)},k); for(let i=0;i<30&&!(await pg.evaluate(()=>!!Duel.G.pick));i++) await pg.waitForTimeout(300);
 console.log(k,'(mouse mode):',await prompt()); await press(15); await pg.waitForTimeout(1500); console.log(k,'(gamepad):',await prompt());
 await pg.evaluate(()=>Duel.choose(0)); await pg.waitForTimeout(6000); await pg.evaluate(()=>{if(Duel.G.pick)Duel.choose(0)}); await pg.waitForTimeout(3000);}
await b.close();})();
