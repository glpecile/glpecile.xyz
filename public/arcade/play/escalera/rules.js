(function(root){
  'use strict';
  const moves=['Piedra','Papel','Tijera'];
  const rules=[
    {id:'normal',name:'Las reglas de siempre',description:'Piedra rompe tijera. Tijera corta papel. Papel envuelve piedra.'},
    {id:'reverse',name:'Hoy gana el que perdía',description:'Al revés: tijera rompe piedra, papel corta tijera y piedra envuelve papel. Los empates siguen siendo empates.'},
    {id:'echo',name:'Los empates te pertenecen',description:'La rueda normal, pero empatar cuenta como una victoria tuya.'}
  ];
  function verdict(a,b,rule){
    if(a===b)return rule==='echo'?1:0;
    const normal=(a-b+3)%3===1?1:-1;
    return rule==='reverse'?-normal:normal;
  }
  function random(seed){let n=seed>>>0;return()=>{n+=0x6D2B79F5;let t=n;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
  function shuffle(list,rng){const out=[...list];for(let i=out.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;}
  function commit(rng){return{move:Math.floor(rng()*3)};}
  function destination(balance,drift){return balance+drift>=0?'sky':'below';}
  function walkStep(step,t){
    const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
    const a={x:step*.22,y:step*.28+.03,z:-1.5-step*.45};
    const b={x:(step+1)*.22,y:(step+1)*.28+.03,z:-1.5-(step+1)*.45};
    const yaw=Math.atan2(.22,-.45),p=smooth(t),rise=smooth((t-.3)/.7);
    const body={x:a.x+(b.x-a.x)*p,y:a.y+(b.y-a.y)*rise,z:a.z+(b.z-a.z)*p};
    const feet=[0,1].map(i=>{
      const lead=i===step%2,f=Math.max(0,Math.min(1,lead?t/.55:(t-.45)/.55)),progress=smooth((f-.18)/.60),side=i===0?-1:1;
      const lift=.34*(f<.18?smooth(f/.18):f>.78?1-smooth((f-.78)/.22):1);
      return{x:a.x+(b.x-a.x)*progress+Math.cos(yaw)*side*.10,
        y:a.y+(b.y-a.y)*progress+lift+.065,
        z:a.z+(b.z-a.z)*progress-Math.sin(yaw)*side*.10,
        planted:f===0||f===1};
    });
    return {body,feet,yaw};
  }
  root.StairRules={moves,rules,verdict,random,shuffle,commit,destination,walkStep};
})(globalThis);
