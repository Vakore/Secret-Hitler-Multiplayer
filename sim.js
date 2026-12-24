// headless bot-only simulator: node sim.js [games] [smart|random]
const Brain=require('../proj/js/brain.js');
const GAMES=+process.argv[2]||2000, MODE=process.argv[3]||'smart';
let seed=1;const R=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
const sh=(a)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
function game(N){
  const nf=Brain.nFas(N);let roles=Array(N).fill('L');const ids=sh([...Array(N).keys()]);roles[ids[0]]='H';for(let k=1;k<nf;k++)roles[ids[k]]='F';
  const S={N,alive:Array(N).fill(true),roles,lib:0,fas:0,tracker:0,pres:-1,chan:-1,lastPres:-1,lastChan:-1,hist:[]};
  let deck=sh([...Array(6).fill('L'),...Array(11).fill('F')]),disc=[];
  const POW=N<=6?[0,0,'peek','kill','kill']:N<=8?[0,'invest','special','kill','kill']:['invest','invest','special','kill','kill'];
  let vetoUsed=false,presI=Math.floor(R()*N),special=-1,stats={votesCoherent:0};
  const draw=(n)=>{if(deck.length<n){deck=sh(deck.concat(disc));disc=[];}return deck.splice(0,n);};
  const alive=()=>[...Array(N).keys()].filter(i=>S.alive[i]);
  const rnd=()=>R();
  const smart=MODE==='smart';
  const enactPol=(t)=>{if(t==='L')S.lib++;else S.fas++;};
  const win=()=>S.lib>=5?'L':S.fas>=6?'F':null;
  for(let round=0;round<200;round++){
    let P=special>=0?special:presI;
    if(!S.alive[P]){presI=(presI+1)%N;continue;}
    const savedNext=special>=0?presI:null;special=-1;
    S.pres=P;
    const el=(i)=>S.alive[i]&&i!==P&&i!==S.lastChan&&!(i===S.lastPres&&alive().length>5);
    const cand=alive().filter(el);
    let C=smart?Brain.nominate(S,P,cand,rnd):cand[Math.floor(R()*cand.length)];
    S.chan=C;
    const votes=Array(N).fill(-1);let ja=0,nv=0;
    for(const i of alive()){const v=smart?Brain.vote(S,i,P,C,rnd):rnd()<0.8;votes[i]=v?1:0;nv++;if(v)ja++;}
    const ok=ja>nv/2;S.hist.push({k:'gov',pres:P,chan:C,votes:votes.slice(),ok});
    let w;
    if(!ok){S.tracker++;if(S.tracker>=3){const t=draw(1)[0];enactPol(t);S.hist.push({k:'chaos',type:t});S.tracker=0;S.lastPres=S.lastChan=-1;if(w=win())return{w,why:'chaos',S};}}
    else{
      if(S.fas>=3&&roles[C]==='H')return{w:'F',why:'hitler',S};
      S.tracker=0;
      const hand=draw(3);const di=smart?Brain.discard(S,P,hand,C,rnd):hand.indexOf(roles[P]==='L'?'F':'L')>=0&&rnd()<.9?hand.indexOf(roles[P]==='L'?'F':'L'):0;
      const drawn=hand.slice();const dd=hand.splice(di,1)[0];disc.push(dd);
      const hc=hand.slice();
      let ei=smart?Brain.enact(S,C,hand,P,S.fas>=5&&!vetoUsed,rnd):(hand.indexOf(roles[C]==='L'?'L':'F')>=0&&rnd()<.9?hand.indexOf(roles[C]==='L'?'L':'F'):0);
      let veto=false;
      if(ei<0){vetoUsed=true;const ag=Brain.vetoAgree(S,P,hand,rnd);if(ag){disc.push(...hand);S.tracker++;veto=true;S.hist.push({k:'enact',pres:P,chan:C,type:null,veto:true});if(S.tracker>=3){const t=draw(1)[0];enactPol(t);S.hist.push({k:'chaos',type:t});S.tracker=0;S.lastPres=S.lastChan=-1;if(w=win())return{w,why:'chaos',S};}}else ei=Math.max(0,hand.indexOf('F')>=0&&roles[C]!=='L'?hand.indexOf('F'):hand.indexOf('L'));}
      if(!veto){
        const t=hand[ei];disc.push(hand[1-ei]);enactPol(t);
        S.hist.push({k:'enact',pres:P,chan:C,type:t,hd:drawn.slice().sort().join(''),hc,votes});
        if(smart){const cp=Brain.claimPres(S,P,drawn,hc,C,rnd),cc=Brain.claimChan(S,C,hc,t,P,rnd);S.hist.push({k:'claim',pres:P,chan:C,pr:cp.passed,cr:cc.recv,pd:cp.drawn});}
        S.lastPres=P;S.lastChan=C;
        if(w=win())return{w,why:'policies',S};
        if(t==='F'&&POW[S.fas-1]){
          const pw=POW[S.fas-1];
          const t2=(kind)=>{const c=alive().filter(i=>i!==P);return smart?Brain.target(S,P,kind,c,rnd):c[Math.floor(R()*c.length)];};
          if(pw==='peek'){if(deck.length<3){deck=sh(deck.concat(disc));disc=[];}const top=deck.slice(0,3),nx=(()=>{let j=presI;do{j=(j+1)%N;}while(!S.alive[j]);return j;})();const cl=smart?Brain.claimPeek(S,P,top,nx,rnd):'';S.hist.push({k:'peek',pres:P,claim:cl,real:top.slice().sort().join(''),next:nx});}
          else if(pw==='invest'){const tg=t2('inv');const cl=smart?Brain.claimInv(S,P,tg,rnd):(roles[tg]==='L'?'L':'F');S.hist.push({k:'inv',pres:P,target:tg,claim:cl,real:roles[tg]==='L'?'L':'F'});}
          else if(pw==='special'){special=t2('special');}
          else if(pw==='kill'){const tg=t2('kill');S.alive[tg]=false;S.hist.push({k:'kill',pres:P,target:tg});if(roles[tg]==='H')return{w:'L',why:'killed',S};}
        }
      }
    }
    if(savedNext!==null)presI=savedNext;
    do{presI=(presI+1)%N;}while(!S.alive[presI]);
    if(special>=0&&!S.alive[special])special=-1;
  }
  return{w:'?',why:'stall',S};
}
for(const N of [5,6,7,8,9,10]){
  const o={L:0,F:0,'?':0},why={};let tot=0;
  for(let g=0;g<GAMES;g++){const r=game(N);o[r.w]++;why[r.why]=(why[r.why]||0)+1;}
  console.log(MODE,'N='+N,'Lib '+(100*o.L/GAMES).toFixed(1)+'%','Fas '+(100*o.F/GAMES).toFixed(1)+'%',JSON.stringify(why));
}
