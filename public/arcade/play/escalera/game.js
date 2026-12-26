'use strict';
const R=StairRules,app=document.querySelector('#app');
let selected=0,state=null,revealTimer=null,fastMode=false,pendingDrop=null;
try{fastMode=localStorage.getItem('stair-fast-enabled')==='true';}catch{}
const BAG_LIMIT=5;
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
function md(s){return esc(s).replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/\*([^*]+)\*/g,'<em>$1</em>');}
function validCardLists(saved){
  return Array.isArray(saved)&&saved.length===people.length&&saved.every(list=>Array.isArray(list)&&list.every(id=>Number.isInteger(id)&&id>=0&&id<monsters.length));
}
function loadCarried(){
  try{
    const saved=JSON.parse(localStorage.getItem('stair-carried-cards'));
    if(validCardLists(saved))return saved.map(list=>list.slice(0,BAG_LIMIT));
  }catch{}
  try{
    const legacy=JSON.parse(localStorage.getItem('stair-phrase-bag'));
    if(validCardLists(legacy)){
      try{localStorage.removeItem('stair-phrase-bag');}catch{}
      return legacy.map(list=>[...new Set(list)].slice(-BAG_LIMIT));
    }
  }catch{}
  return people.map(()=>[]);
}
const carriedCards=loadCarried();
function saveCarried(){try{localStorage.setItem('stair-carried-cards',JSON.stringify(carriedCards));}catch{}}
function loadCompleted(){
  const out={};
  try{const saved=JSON.parse(localStorage.getItem('stair-completed'));for(let i=0;i<people.length;i++)if(saved&&['sky','below'].includes(saved[i]))out[i]=saved[i];}catch{}
  return out;
}
const completed=loadCompleted();
function saveCompleted(){try{localStorage.setItem('stair-completed',JSON.stringify(completed));}catch{}}
function recordCompletion(kind){completed[selected]=kind;saveCompleted();}
let finale=null;
const handPaths=[
  '<path d="M11 34V19q0-5 5-5h15q7 0 7 7v12q0 6-7 6H18q-7 0-7-5Z"/><path d="M17 15v10m7-10v10m7-10v10"/>',
  '<path d="M15 39 8 27q-2-4 2-5 3-1 7 6V10q0-5 4-5t4 5v14-16q0-4 4-4t4 4v17-13q0-4 4-4t4 4v19q0 9-10 10Z"/>',
  '<path d="M14 38V26q0-5 6-5l-5-11q-2-5 2-6t6 4l5 13 6-13q2-5 6-3t1 7l-6 15q4 0 4 5v5q0 5-9 5H21q-7 0-7-4Z"/>'
];
const icons={
  arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',
  back:'<path d="M19 12H5m6-6-6 6 6 6"/>',
  stairs:'<path d="M3 20h6v-6h6V8h6"/>',
  stairsDown:'<path d="M3 4h6v6h6v6h6"/>',
  cloud:'<path d="M6 18a4 4 0 0 1-.5-8A6.5 6.5 0 0 1 18 9a4.5 4.5 0 0 1 0 9Z"/>',
  flame:'<path d="M12 3c1 4 6 5 6 10a6 6 0 0 1-12 0c0-2 1-4 3-5 0 3 2 3 2 1 0-2 0-4 1-6Z"/>',
  eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  shield:'<path d="m12 3 8 3v6q0 6-8 9-8-3-8-9V6Z"/>',
  tie:'<path d="M5 9h14M5 15h14"/>',
  loop:'<path d="M4 10a8 8 0 0 1 14-5l2 2m-1-5 1 5-5-1M20 14A8 8 0 0 1 6 19l-2-2m1 5-1-5 5 1"/>',
  reverse:'<path d="m2 9 3-3 3 3"/><path d="M13 18H7a2 2 0 0 1-2-2V6"/><path d="m22 15-3 3-3-3"/><path d="M11 6h6a2 2 0 0 1 2 2v10"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  warning:'<path d="m12 3 10 18H2Z"/><path d="M12 9.5v5"/><path d="M12 17.5v.01"/>',
  trash:'<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',
  pocket:'<path d="M5 4h14v10a7 7 0 0 1-14 0Z"/><path d="M5 9h14"/>',
  bag:'<path d="M5 9h14l1 10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z"/><path d="M8 9V6a4 4 0 0 1 8 0v3M8 14h8m-6 3h4"/>',
  heart:'<path d="M12 21 3.5 12.5a5.5 5.5 0 0 1 8.5-7 5.5 5.5 0 0 1 8.5 7Z"/>'
};
function icon(name){return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;}
function hand(i){return `<svg viewBox="0 0 48 48" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${handPaths[i]}</g></svg>`;}
function announce(text){document.querySelector('#announcer').textContent=text;}
function focus(selector){app.querySelector(selector)?.focus({preventScroll:true});}
function cardsWord(n){return n===1?'carta':'cartas';}
function bagCapacity(){return state?.bagLimit??BAG_LIMIT;}
function updateBag(){
  const button=document.querySelector('#bag'),count=carriedCards[selected].length;
  button.hidden=count===0&&(!state||state.phase==='ended');
  if(state){
    const limit=bagCapacity();
    button.innerHTML=`${icon('bag')}<span class="bag-count">${Math.min(count,limit)}/${limit}</span>`;
    button.setAttribute('aria-label',`Bolsa de ${people[selected].name}: ${Math.min(count,limit)} de ${limit} ${cardsWord(limit)} en esta subida. Abrir bolsa.`);
  }else{
    button.innerHTML=`${icon('bag')}<span class="bag-count">${count}</span>`;
    button.setAttribute('aria-label',`Bolsa de ${people[selected].name}: ${count} ${cardsWord(count)} guardadas. La capacidad depende de cada subida. Abrir bolsa.`);
  }
}
function dropCard(index){
  const cards=carriedCards[selected];
  if(!Number.isInteger(index)||index<0||index>=cards.length)return false;
  cards.splice(index,1);saveCarried();updateBag();openBag();
  announce('Carta soltada para siempre.');
  return true;
}
function requestDropCard(index){
  const id=carriedCards[selected][index];
  if(!Number.isInteger(index)||id===undefined)return false;
  pendingDrop={person:selected,index,id};
  document.querySelector('#drop-object').textContent=keepsakes[selected][id][0];
  document.querySelector('#drop-title').innerHTML=`${icon('warning')}¿Soltar esta carta?`;
  const dialog=document.querySelector('#drop-dialog');if(!dialog.open)dialog.showModal();
  document.querySelector('#cancel-drop').focus({preventScroll:true});return true;
}
function confirmDropCard(){
  const pending=pendingDrop;pendingDrop=null;
  document.querySelector('#drop-dialog').close();
  if(!pending||pending.person!==selected||carriedCards[selected][pending.index]!==pending.id)return false;
  return dropCard(pending.index);
}
function openBag(){
  const dialog=document.querySelector('#bag-dialog'),replacing=state?.phase==='replace',ids=carriedCards[selected];
  document.querySelector('#bag-title').textContent=replacing?'¿Qué carta dejás?':`La bolsa de ${people[selected].name}`;
  document.querySelector('#bag-capacity').textContent=state?`${Math.min(ids.length,bagCapacity())} de ${bagCapacity()} ${cardsWord(bagCapacity())} en esta subida`:`${ids.length} ${cardsWord(ids.length)} guardadas`;
  const incoming=document.querySelector('#bag-incoming');incoming.hidden=!replacing;
  if(replacing)incoming.innerHTML=`<p>Querés llevar ${state.queue[state.floor].object}.</p><blockquote>${state.queue[state.floor].quote}</blockquote><p>La bolsa está llena. La carta que dejes se pierde para siempre.</p>`;
  document.querySelector('#bag-footer').hidden=!replacing;
  document.querySelector('#bag-list').innerHTML=ids.length?ids.map((id,index)=>{
    const phrase=lives[selected].encounters[id][1],[object,memory]=keepsakes[selected][id];
    return `<article class="phrase-card"><h3>${monsters[id].name}</h3><blockquote>${phrase}</blockquote>${replacing?'':`<p class="card-memory">${memory}</p>`}<span class="card-object">${object}</span>${replacing?`<button class="secondary replace-card" data-replace="${index}" aria-label="Dejar ${object} y llevar ${state.queue[state.floor].object}">Dejar esta y llevar la nueva ${icon('loop')}</button>`:`<button class="secondary drop-card" data-drop="${index}" aria-label="Soltar ${object} para siempre" aria-haspopup="dialog" aria-controls="drop-dialog">${icon('trash')}Soltar</button>`}</article>`;
  }).join(''):`<div class="bag-empty"><span class="bag-empty-art" aria-hidden="true">${icon('bag')}</span><p>La bolsa está vacía.${state?` Tiene lugar para ${bagCapacity()} ${cardsWord(bagCapacity())}: elegí «Guardarlo» cuando venzás a un guardián.`:' Cada subida admite unas pocas cartas: elegí «Guardarlo» cuando venzás a un guardián.'}</p></div>`;
  dialog.querySelectorAll('[data-replace]').forEach(button=>button.onclick=()=>choose(-1,Number(button.dataset.replace)));
  dialog.querySelectorAll('[data-drop]').forEach(button=>button.onclick=()=>requestDropCard(Number(button.dataset.drop)));
  if(!dialog.open)dialog.showModal();
  if(replacing)dialog.querySelector('[data-replace]')?.focus({preventScroll:true});
}
function selectedHidden(){return Object.keys(completed).map(Number);}
function visiblePeople(){return people.map((_,i)=>i).filter(i=>!completed[i]);}
function moveSelection(direction){
  if(state)return;
  const visible=visiblePeople();if(!visible.length)return;
  const current=visible.indexOf(selected);
  selectPerson(visible[(current+direction+visible.length)%visible.length]);
}
function selectPerson(index){
  if(state)return;
  const next=(index+people.length)%people.length;
  if(completed[next])return;
  selected=next;StairWorld.lounge(selected,selectedHidden());
  app.querySelectorAll('[data-person]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.person)===selected)));
  document.querySelector('#start').innerHTML=`Subir con ${people[selected].name} ${icon('arrow')}`;
  updateBag();
}
function lobby(){
  clearTimeout(revealTimer);state=null;document.body.dataset.view='lobby';syncHeader();
  if(Object.keys(completed).length>=people.length){renderFinaleIntro();return;}
  finale=null;
  if(completed[selected])selected=people.findIndex((_,i)=>!completed[i]);
  StairWorld.lounge(selected,selectedHidden());
  updateBag();
  const gone=people.filter((_,i)=>completed[i]).map(p=>`<strong>${esc(p.name)}</strong>`);
  app.innerHTML=`<section class="lobby-title"><h1>Escalera</h1><p>No recordás cómo llegaste.<br>Elegí quién va a subir.</p></section><section class="lobby-bottom"><div class="characters">${people.map((p,i)=>completed[i]?'':`<button class="character" data-person="${i}" aria-pressed="${i===selected}">${p.name}</button>`).join('')}</div><button class="primary" id="start">Subir con ${people[selected].name} ${icon('arrow')}</button>${gone.length?`<p class="completed-note">${gone.length>1?`${gone.join(' y ')} ya subieron: la sala los deja ir.`:`${gone[0]} ya subió: la sala lo deja ir.`}</p><button class="secondary" id="reset">${icon('warning')}Reiniciar progreso</button>`:''}</section>`;
  app.querySelectorAll('[data-person]').forEach(b=>b.onclick=()=>selectPerson(Number(b.dataset.person)));
  document.querySelector('#start').onclick=start;
  const resetButton=document.querySelector('#reset');if(resetButton)resetButton.onclick=openReset;
}
function openReset(){
  const dialog=document.querySelector('#reset-dialog'),input=document.querySelector('#reset-word');
  input.value='';document.querySelector('#reset-go').disabled=true;
  input.oninput=()=>{document.querySelector('#reset-go').disabled=input.value.trim().toLowerCase()!=='subir';};
  if(!dialog.open)dialog.showModal();
  input.focus({preventScroll:true});
}
function closeReset(){document.querySelector('#reset-dialog').close();}
function confirmReset(word){
  if(String(word||'').trim().toLowerCase()!=='subir'){announce('Escribí subir para confirmar.');return false;}
  for(let i=0;i<people.length;i++)delete completed[i];
  saveCompleted();carriedCards.forEach(cards=>cards.length=0);saveCarried();updateBag();
  document.querySelector('#reset-dialog').close();lobby();focus('#start');
  announce('Progreso reiniciado. Los tres vuelven a la sala, sin cartas.');
  return true;
}
const finales={
  'Dios':{
    intro:['«Subiste con los tres. Tres vidas, una misma escalera. Tomá asiento: yo también espero mi turno.»','«¿Esperabas un premio? ¿Un castigo? Acá solo hay mantenimiento: barro los escalones y anoto quién pasa.»','«Un último punto. Nada de trampas: yo tampoco sé cómo termina.»'],
    win:'«Ganaste. El premio es otra escalera, recién barrida.»',
    lose:'«Perdiste. El consuelo es otra escalera, recién barrida.»'
  },
  'Satanás':{
    intro:['«Tres vidas completas. Qué prolijidad. Yo colecciono finales, ¿sabías? Los tuyos me los perdí todos.»','«Abajo tampoco hay fuego. Hay repetición: la misma escalera, los mismos gestos. Como acá.»','«Un último punto. Firmá acá. O no. Después me contás.»'],
    win:'«Me ganaste. Igual te quedás: la salida era otra subida.»',
    lose:'«Perdiste. Igual te quedás: la salida era otra subida.»'
  }
};
const SISYPHUS='Como Sísifo: la piedra vuelve a bajar y vos volvés a subir. *La felicidad no estaba arriba. Estaba en los escalones.*';
function finaleFigure(){let sky=0;for(const k in completed)if(completed[k]==='sky')sky++;return sky>=2?'Dios':'Satanás';}
function renderFinaleIntro(){
  const figure=finaleFigure();finale={figure,line:0,awaitingMove:false,done:false,won:false};
  document.body.dataset.view='finale';
  StairWorld.ending(figure==='Dios'?'divine':'satan',selected,true);
  updateBag();StairMusic.finale(figure);renderFinaleLine();
}
function renderFinaleLine(){
  const first=finale.line===0;
  app.innerHTML=`<section class="memory-screen${finale.figure==='Satanás'?' finale-satan':''}">${first?'<p>La sala quedó vacía. Los tres subieron. El DJ cambió de tema.</p>':''}<blockquote>${finales[finale.figure].intro[finale.line]}</blockquote><p class="memory-author">— ${finale.figure}</p><div class="actions">${first?'':`<button class="secondary" id="finale-back">Atrás ${icon('back')}</button>`}<button class="secondary" id="finale-next">Seguir escuchando ${icon('arrow')}</button></div></section>`;
  document.querySelector('#finale-next').onclick=advanceFinale;
  const back=document.querySelector('#finale-back');if(back)back.onclick=retreatFinale;
  focus('#finale-next');
  announce(finales[finale.figure].intro[finale.line]);
}
function advanceFinale(){
  if(!finale||finale.done)return;
  finale.line++;
  if(finale.line<finales[finale.figure].intro.length){renderFinaleLine();return;}
  renderSupreme();
}
function retreatFinale(){
  if(!finale||finale.done||finale.line<1)return;
  finale.line--;renderFinaleLine();
}
function renderSupreme(note=''){
  finale.awaitingMove=true;
  app.innerHTML=`<section class="supreme ${finale.figure==='Satanás'?'satan':'dios'}" aria-label="Último punto contra ${finale.figure}"><h1>${finale.figure}</h1><div class="supreme-moves">${R.moves.map((s,i)=>`<button class="move" data-fmove="${i}" aria-label="Jugar ${s}">${hand(i)}<span>${s}</span></button>`).join('')}</div>${note?`<p class="supreme-note">${note}</p>`:''}</section>`;
  app.querySelectorAll('[data-fmove]').forEach(b=>{
    b.onclick=()=>supremePlay(Number(b.dataset.fmove));
    b.onpointerenter=()=>{if(matchMedia('(hover: hover) and (pointer: fine)').matches)b.focus({preventScroll:true});};
  });
  focus('[data-fmove="0"]');announce(`Último punto contra ${finale.figure}. Elegí piedra, papel o tijera.`);
}
const SISYPHUS_COLORS={
  'Dios-true':{stair:'#c9d9f2',hi:'#eef3fc',arrow:'#2f5fa3',rock:'#a9bedd',rockHi:'#cfddf2'},
  'Satanás-true':{stair:'#eccdaa',hi:'#faf0e0',arrow:'#a34a1f',rock:'#c99a82',rockHi:'#e2bc9f'},
  'Dios-false':{stair:'#bcc4e2',hi:'#e2e6f5',arrow:'#a31f1f',rock:'#b07070',rockHi:'#d29a9a'},
  'Satanás-false':{stair:'#d9ab9e',hi:'#f2d9cd',arrow:'#7f1a1a',rock:'#a5503f',rockHi:'#cc8471'}
};
function sisyphus(figure='Dios',won=true){
  const c=SISYPHUS_COLORS[`${figure}-${won===true}`]||SISYPHUS_COLORS['Dios-true'];
  const variant=`${figure==='Satanás'?'satan':'dios'}-${won?'win':'loss'}`;
  return `<figure id="sisyphus-push" class="sisyphus" data-variant="${variant}" data-arrow="${c.arrow}" role="img" aria-label="Sísifo empuja la piedra escalones arriba (${figure}, ${won?'victoria':'derrota'})."><svg viewBox="0 0 220 175" aria-hidden="true" focusable="false"><defs><marker id="sisyphus-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 10 5 0 10Z" fill="${c.arrow}"/></marker></defs><g><rect x="20" y="116" width="44" height="22" rx="4" fill="${c.stair}"/><rect x="20" y="116" width="44" height="7" rx="3.5" fill="${c.hi}"/><rect x="64" y="94" width="44" height="22" rx="4" fill="${c.stair}"/><rect x="64" y="94" width="44" height="7" rx="3.5" fill="${c.hi}"/><rect x="108" y="72" width="44" height="22" rx="4" fill="${c.stair}"/><rect x="108" y="72" width="44" height="7" rx="3.5" fill="${c.hi}"/><rect x="152" y="50" width="44" height="22" rx="4" fill="${c.stair}"/><rect x="152" y="50" width="44" height="7" rx="3.5" fill="${c.hi}"/></g><path d="M180 62C210 90 190 140 140 150 90 160 40 150 28 132" fill="none" stroke="${c.arrow}" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 8" marker-end="url(#sisyphus-arrow)"/><ellipse cx="96" cy="95" rx="20" ry="4" fill="#6b5f7a" opacity=".25"/><ellipse cx="132" cy="73" rx="16" ry="3" fill="#6b5f7a" opacity=".25"/><g stroke-linecap="round" fill="none"><path d="M84 94 93 76" stroke="#42404d" stroke-width="7"/><path d="M108 93 99 75" stroke="#42404d" stroke-width="7"/><path d="M95 76 107 60" stroke="#69ac97" stroke-width="12"/><path d="M107 60 114 56" stroke="#eec9a8" stroke-width="6"/><path d="M106 63 113 59" stroke="#eec9a8" stroke-width="6"/></g><circle cx="96" cy="46" r="13.5" fill="#eec9a8"/><circle cx="101" cy="44" r="1.8" fill="#443656"/><circle cx="132" cy="52" r="20" fill="${c.rock}"/><ellipse cx="125" cy="45" rx="6" ry="4" fill="${c.rockHi}" transform="rotate(-20 125 45)"/></svg></figure>`;
}
function nudgeSisyphus(button){
  if(!button||button.classList.contains('nudge'))return;
  button.classList.add('nudge');
  const clear=()=>button.classList.remove('nudge');
  button.addEventListener('animationend',clear,{once:true});
  setTimeout(clear,400);
}
function supremePlay(i){
  if(!finale||!finale.awaitingMove||finale.done)return;
  const other=crypto.getRandomValues(new Uint32Array(1))[0]%3,outcome=R.verdict(i,other,'normal');
  if(outcome===0){renderSupreme('Empate. Otra vez.');announce('Empate. Otra vez.');return;}
  finale.awaitingMove=false;finale.done=true;finale.won=outcome>0;
  const closing=finale.won?finales[finale.figure].win:finales[finale.figure].lose;
  app.innerHTML=`<section class="battle ${finale.won?'':'loss'}" aria-label="Último punto"><div class="battle-hands"><div class="battle-side ${finale.won?'winner':''}"><span>Vos</span><div class="giant-hand">${hand(i)}</div><strong>${R.moves[i]}</strong></div><span class="versus">vs.</span><div class="battle-side ${finale.won?'':'winner'}"><span>${finale.figure}</span><div class="giant-hand">${hand(other)}</div><strong>${R.moves[other]}</strong></div></div><h2>${finale.won?'Ganaste el último punto.':'El último punto fue suyo.'}</h2><p class="battle-note">${closing}</p><p class="battle-note"><span>${md(SISYPHUS)}</span></p>${sisyphus(finale.figure,finale.won)}<button id="finale-restart" class="primary">Volver a empezar ${icon('stairs')}</button></section>`;
  document.querySelector('#finale-restart').onclick=finaleRestart;
  const push=document.querySelector('#sisyphus-push');if(push)push.onclick=()=>nudgeSisyphus(push);
  focus('#finale-restart');
  announce(`${finale.won?'Ganaste':'Perdiste'} el último punto. ${closing} ${SISYPHUS}`);
}
function finaleRestart(){
  for(let i=0;i<people.length;i++)delete completed[i];
  saveCompleted();StairMusic.calm();finale=null;lobby();focus('#start');
  announce('La escalera vuelve a empezar. Los tres están en la sala.');
}
async function start(){
  document.body.dataset.view='duel';
  const seed=crypto.getRandomValues(new Uint32Array(1))[0],rng=R.random(seed),life=lives[selected];
  const total=life.min+Math.floor(rng()*(life.max-life.min+1));
  const bagLimit=Math.max(1,total-1-Math.floor(rng()*2));
  const queue=R.shuffle(monsters.map((m,i)=>({...m,relation:life.encounters[i][0],quote:life.encounters[i][1],meaning:life.encounters[i][2],object:keepsakes[selected][i][0],memory:keepsakes[selected][i][1]})),rng).slice(0,total);
  state={seed,rng,total,bagLimit,queue,floor:0,hp:5,charges:2,balance:0,drift:Math.floor(rng()*7)-3,journal:[],rounds:0,power:null,pendingCard:null,phase:'arriving'};
  updateBag();
  newFloor();state.phase='arriving';
  StairWorld.duel(selected,state.queue[0],0,total,state.rule.id==='reverse');
  syncHeader();
  app.innerHTML=`<p class="climbing-message">${people[selected].name} sube a la escalera.</p>`;announce(`${people[selected].name} sube a la escalera.`);
  const current=state;await StairWorld.arrive(fastMode,()=>StairMusic.step());if(state!==current||state.phase!=='arriving')return;
  state.phase='play';renderGame();focus('[data-move="0"]');
}
function memory(){return state.queue[state.floor].memory;}
function newFloor(){
  state.enemyHp=2;state.draws=0;state.ruleOpen=false;state.rule=state.floor===0?R.rules[0]:R.rules[Math.floor(state.rng()*R.rules.length)];
  state.turn=R.commit(state.rng);state.phase='play';
}
function syncHeader(){
  const inRun=!!state&&state.phase!=='ended';
  document.querySelector('#exit').hidden=!inRun;
  document.querySelector('#life').hidden=!inRun;
  document.querySelector('#floor-count').hidden=!inRun;
  if(!inRun)return;
  document.querySelector('#life-name').textContent=people[selected].name;
  document.querySelector('#life-name').setAttribute('data-person-name',selected);
  const hearts=document.querySelector('#life-hearts');
  hearts.setAttribute('aria-label',`${state.hp} de 5 latidos`);
  hearts.innerHTML=Array.from({length:5},(_,i)=>icon('heart').replace('<svg ',`<svg class="${i<state.hp?'':'empty'}" `)).join('');
  document.querySelector('#floor-count').innerHTML=`${icon('stairs')} Piso ${state.floor+1}`;
}
function ruleLabel(){
  return state.rule.id==='reverse'?'Rueda invertida: hoy gana el que perdía':'Empatar también gana';
}
function ruleBadge(){
  if(state.rule.id==='normal')return '';
  return `<button class="rule-badge" id="rule-badge" popovertarget="rule-detail" popovertargetaction="show" aria-expanded="false" aria-describedby="rule-detail">${icon(state.rule.id==='reverse'?'reverse':'tie')}${ruleLabel()}</button><div id="rule-detail" class="rule-detail rule-tooltip" popover role="tooltip">${state.rule.description}</div>`;
}
function hintMarkup(){
  const t=state.turn;
  return state.power==='read'?`<span id="hint" class="hint" role="status" aria-label="Va a jugar: ${R.moves[t.move]}">${icon('eye')}<span>Va a jugar: <strong class="hint-move">${R.moves[t.move]}</strong></span>${hand(t.move)}</span>`:'';
}
function renderGame(){
  const p=people[selected],m=state.queue[state.floor];
  app.innerHTML=`<section class="encounter"><h1>${m.name}</h1><p class="speech">${m.quote}</p><span class="enemy-score">${2-state.enemyHp} de 2 puntos</span></section><section class="play-dock" aria-label="Elegí tu jugada">${ruleBadge()}${hintMarkup()}<div class="moves">${R.moves.map((s,i)=>`<button class="move" data-move="${i}" aria-label="Jugar ${s}, tecla ${i+1}">${hand(i)}<span>${s}</span></button>`).join('')}<button id="power" class="power ${state.power?'active':''}" ${!state.charges||state.power?'disabled':''} aria-label="${p.power}. ${p.powerText} ${state.charges} usos disponibles" title="${p.power}: ${p.powerText} · P">${icon(p.kind==='read'?'eye':p.kind==='shield'?'shield':'tie')}<span class="charges">${state.power?'✓':state.charges}</span></button></div><span class="power-tip" id="power-tip">${state.power?p.powerText:''}</span></section>`;
  app.querySelectorAll('[data-move]').forEach(b=>{
    b.onclick=event=>play(Number(b.dataset.move),event.detail===0);
    b.onpointerenter=()=>{if(matchMedia('(hover: hover) and (pointer: fine)').matches)b.focus({preventScroll:true});};
  });
  const power=app.querySelector('#power');power.onclick=usePower;
  const badge=app.querySelector('#rule-badge'),tip=app.querySelector('#rule-detail');
  if(badge&&tip){
    let hideTimer;
    const show=()=>{clearTimeout(hideTimer);if(!tip.matches(':popover-open'))tip.showPopover({source:badge});};
    const hide=()=>{if(tip.matches(':popover-open'))tip.hidePopover();};
    const leave=()=>{if(document.activeElement===badge)return;clearTimeout(hideTimer);hideTimer=setTimeout(()=>{if(!badge.matches(':hover')&&!tip.matches(':hover'))hide();},120);};
    badge.onclick=badge.onfocus=show;
    badge.onpointerenter=()=>{if(matchMedia('(hover: hover) and (pointer: fine)').matches)show();};
    badge.onpointerleave=badge.onblur=tip.onpointerleave=leave;
    tip.onpointerenter=()=>clearTimeout(hideTimer);
    tip.addEventListener('toggle',()=>badge.setAttribute('aria-expanded',String(tip.matches(':popover-open'))));
  }
  power.onfocus=power.onpointerenter=()=>{app.querySelector('#power-tip').textContent=p.powerText;};
  power.onblur=power.onpointerleave=()=>{if(!state.power)app.querySelector('#power-tip').textContent='';};
}
function usePower(){
  if(!state||state.phase!=='play'||!state.charges||state.power)return;
  state.charges--;state.power=people[selected].kind;renderGame();focus('[data-move="0"]');announce(state.power==='read'?`Va a jugar: ${R.moves[state.turn.move]}.`:people[selected].powerText);
}
function play(move,keyboard=false){
  if(!state||state.phase!=='play')return;
  let outcome=R.verdict(move,state.turn.move,state.rule.id),note='',noteIcon='',consume=state.power==='read';
  state.rounds++;
  if(outcome===0&&state.power==='tie'){outcome=1;consume=true;note='Tu poder convirtió el empate en victoria.';noteIcon='tie';}
  if(outcome===0&&++state.draws===3){outcome=1;state.draws=0;note='Tres empates. El guardián cede un punto.';noteIcon='tie';}
  if(outcome>0)state.enemyHp--;
  if(outcome<0){if(state.power==='shield'){consume=true;note='Tu poder protegió el latido.';noteIcon='shield';}else state.hp--;}
  if(consume)state.power=null;
  state.result={move,other:state.turn.move,outcome,note,noteIcon,keyboard};state.phase='reveal';
  StairWorld.gesture(outcome);StairMusic.chime(outcome);syncHeader();renderBattle(false);
  clearTimeout(revealTimer);if(fastMode)finishReveal();else revealTimer=setTimeout(finishReveal,360);
}
function renderBattle(ready){
  const {move,other,outcome,note,noteIcon,keyboard}=state.result;
  const title=outcome>0?(state.enemyHp===0?'Juego para vos.':'Punto para vos.'):outcome<0?'Punto para el rival.':'Empate.';
  state.result.title=title;
  const ruleNote=state.rule.id==='normal'?'':`<p class="battle-note">${icon(state.rule.id==='reverse'?'reverse':'tie')}<span><strong>${state.rule.id==='reverse'?'Rueda invertida':'Regla del piso'}:</strong> <em>${state.rule.id==='reverse'?'hoy gana el que perdía':'empatar también gana'}</em></span></p>`;
  const resultNote=`<p class="battle-note">${icon(noteIcon||(state.hp===0||outcome<0?'heart':outcome===0?'tie':'check'))}<span>${note?`<strong>${note}</strong>`:(state.hp===0?'No quedan latidos.':outcome<0?`${state.hp} latidos restantes.`:outcome===0?`${state.draws} / 3 empates`:`${2-state.enemyHp} / 2 puntos`)}</span></p>`;
  app.innerHTML=`<section class="battle result-reveal ${keyboard?'keyboard-play':''} ${outcome<0?'loss':''}" aria-label="Resultado del duelo"><div class="battle-hands"><div class="battle-side ${outcome>0?'winner':''}"><span data-person-name="${selected}">${people[selected].name}</span><div class="giant-hand">${hand(move)}</div><strong>${R.moves[move]}</strong></div><span class="versus">vs.</span><div class="battle-side ${outcome<0?'winner':''}"><span>${state.queue[state.floor].name}</span><div class="giant-hand">${hand(other)}</div><strong>${R.moves[other]}</strong></div></div><h2>${title}</h2><div class="battle-summary">${ruleNote}${resultNote}</div><button id="continue" class="primary" ${ready?'':'disabled'}>${state.hp===0?'Volver a respirar':state.enemyHp===0?'Seguir subiendo':'Siguiente punto'} ${icon('arrow')}</button></section>`;
  if(ready){document.querySelector('#continue').onclick=next;focus('#continue');announce(`${people[selected].name}: ${R.moves[move]}. Rival: ${R.moves[other]}. ${title} ${note}`);}
}
function finishReveal(){
  if(!state||state.phase!=='reveal')return;clearTimeout(revealTimer);state.phase='result';
  const button=document.querySelector('#continue'),result=state.result;
  button.disabled=false;button.onclick=next;focus('#continue');
  announce(`${people[selected].name}: ${R.moves[result.move]}. Rival: ${R.moves[result.other]}. ${result.title} ${result.note}`);
}
function next(){
  if(!state||state.phase!=='result')return;
  if(!state.hp){ending('lost');return;}
  if(!state.enemyHp){state.phase='choice';state.journal.push(state.queue[state.floor].quote);renderMemory();return;}
  state.turn=R.commit(state.rng);state.phase='play';renderGame();focus('[data-move="0"]');
}
function renderMemory(){
  const id=monsters.findIndex(m=>m.name===state.queue[state.floor].name),cards=carriedCards[selected];
  const note=cards.includes(id)?'Esta carta ya está en tu bolsa.':cards.length>=state.bagLimit?`Bolsa llena (${state.bagLimit}/${state.bagLimit}): para guardarlo, elegís qué carta dejar. La que dejes se pierde para siempre.`:`Guardarlo añade su carta a la bolsa (${cards.length}/${state.bagLimit}).`;
  app.innerHTML=`<section class="memory-screen"><p class="object-intro"><span>Queda ${state.queue[state.floor].object}.</span><span>Te resulta conocido.</span></p><blockquote>«${memory()}»</blockquote><div class="actions"><button class="secondary" data-choice="1">Dejarlo acá ${icon('arrow')}</button><button class="secondary" data-choice="-1">Guardarlo ${icon('pocket')}</button></div><p class="bag-choice-note">${note}</p></section>`;
  app.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>choose(Number(b.dataset.choice)));
  focus('[data-choice="1"]');announce(memory());
}
async function choose(direction,replaceIndex=null){
  if(!state||(state.phase!=='choice'&&state.phase!=='replace'))return;
  if(state.phase==='replace'){
    if(direction!==-1||!Number.isInteger(replaceIndex)||replaceIndex<0||replaceIndex>=carriedCards[selected].length||state.pendingCard===null)return;
    carriedCards[selected][replaceIndex]=state.pendingCard;
    saveCarried();updateBag();
  }else if(direction===-1){
    const id=monsters.findIndex(m=>m.name===state.queue[state.floor].name),cards=carriedCards[selected];
    if(id>=0&&!cards.includes(id)){
      if(cards.length<state.bagLimit){cards.push(id);saveCarried();updateBag();}
      else{state.pendingCard=id;state.phase='replace';openBag();announce('La bolsa está llena. Elegí qué carta reemplazar: la que dejes se pierde para siempre.');return;}
    }
  }
  state.pendingCard=null;
  state.balance+=direction;state.journal.push(`${memory()} ${direction>0?'Lo dejaste ahí.':'Lo guardaste.'}`);
  state.phase='climbing';app.innerHTML=`<p class="climbing-message">${people[selected].name}</p>`;announce('Subiendo al siguiente piso.');
  if(bagDialog.open)bagDialog.close();
  const current=state;await StairWorld.climb(fastMode,()=>StairMusic.step());if(state!==current)return;
  state.floor++;
  state.hp=Math.min(5,state.hp+1);
  syncHeader();
  if(state.floor===state.total){ending(R.destination(state.balance,state.drift));return;}
  if(state.floor%2===0)state.charges=Math.min(2,state.charges+1);
  newFloor();StairWorld.duel(selected,state.queue[state.floor],state.floor,state.total,state.rule.id==='reverse');renderGame();focus('[data-move="0"]');StairMusic.chime(1);
}
function ending(kind){
  state.phase='ended';if(kind!=='lost')recordCompletion(kind);carriedCards[selected]=[];saveCarried();updateBag();
  syncHeader();
  StairWorld.ending(kind,selected);
  const p=people[selected],lost=kind==='lost',sky=kind==='sky';
  if(lost)StairMusic.lose();
  app.innerHTML=`<section class="ending" data-destination="${kind}">${lost?'':`<div class="ending-destination">${icon(sky?'cloud':'flame')}<strong>${sky?'Cielo':'Infierno'}</strong></div>`}<h1>${lost?'Otra oportunidad.':sky?'No estabas subiendo.<br>Estabas soltando.':`Subiste ${state.total} pisos.<br>La puerta daba abajo.`}</h1><p>${lost?`El guardián te alcanza una silla. Su gesto te resulta conocido. ${p.object[0].toUpperCase()+p.object.slice(1)} sigue con vos. Todavía no recordás por qué.`:md(p.reveal)}</p>${lost?'':`<p>${md((sky?'Del otro lado hay un **cielo sin relojes**.':'Del otro lado está el **infierno**: **tus recuerdos repitiéndose sin descanso**.')+' Las figuras eran personas de tu vida. *Lo que parecía absurdo era memoria.*')}</p><div class="revelations"><h2>Ahora entendés lo que dijeron.</h2>${state.queue.map(m=>`<details name="revelations"><summary>${m.name}</summary><blockquote>${m.quote}</blockquote><p><strong>${m.relation}.</strong> ${m.meaning}</p></details>`).join('')}</div>`}<button id="restart" class="primary">Elegir otra vida ${icon(kind==='below'?'stairsDown':'stairs')}</button><p class="ending-meta">${state.rounds} jugada${state.rounds===1?'':'s'} · ${state.floor} piso${state.floor===1?'':'s'} · ${state.seed.toString(36).toUpperCase()}</p></section>`;
  document.querySelector('#restart').onclick=()=>{lobby();focus('#start');};focus('#restart');announce(lost?'Volviste a la sala de espera. Perdiste las cartas de la bolsa.':sky?'La puerta abre al cielo.':'La puerta abre al infierno.');
}
function openLeave(){
  if(!state||state.phase==='ended'||bagDialog.open)return;
  const dialog=document.querySelector('#leave-dialog');if(!dialog.open)dialog.showModal();
  document.querySelector('#stay').focus({preventScroll:true});
}
document.querySelector('#stay').onclick=()=>document.querySelector('#leave-dialog').close();
document.querySelector('#close-leave').onclick=()=>document.querySelector('#leave-dialog').close();
document.querySelector('#leave-confirm').onclick=()=>{document.querySelector('#leave-dialog').close();lobby();focus('#start');};
document.querySelector('#reset-form').onsubmit=e=>{e.preventDefault();confirmReset(document.querySelector('#reset-word').value);};
document.querySelector('#reset-back').onclick=closeReset;
document.querySelector('#exit').onclick=openLeave;
function refreshFast(){document.body.dataset.fast=String(fastMode);const button=document.querySelector('#fast');button.setAttribute('aria-pressed',String(fastMode));button.setAttribute('aria-label',`${fastMode?'Desactivar':'Activar'} modo rápido`);}
function toggleFast(){fastMode=!fastMode;try{localStorage.setItem('stair-fast-enabled',String(fastMode));}catch{}refreshFast();if(fastMode&&state?.phase==='reveal')finishReveal();if(fastMode&&state?.phase==='climbing')StairWorld.skipClimb?.();if(fastMode&&state?.phase==='arriving')StairWorld.skipArrival?.();announce(fastMode?'Modo rápido activado.':'Modo rápido desactivado.');}
refreshFast();
document.querySelector('#fast').onclick=toggleFast;
document.querySelector('#bag').onclick=openBag;
document.querySelector('#close-bag').onclick=()=>document.querySelector('#bag-dialog').close();
document.querySelector('#cancel-replace').onclick=()=>document.querySelector('#bag-dialog').close();
document.querySelector('#cancel-drop').onclick=()=>document.querySelector('#drop-dialog').close();
document.querySelector('#confirm-drop').onclick=confirmDropCard;
document.querySelector('#drop-dialog').addEventListener('close',()=>{
  const index=pendingDrop?.index;pendingDrop=null;
  (document.querySelector(`#bag-dialog [data-drop="${index??0}"]`)||document.querySelector('#close-bag')).focus({preventScroll:true});
});
const bagDialog=document.querySelector('#bag-dialog');
if(!('closedBy' in bagDialog)){
  // Safari/older browsers: dismiss only when the gesture starts and ends outside.
  let startedOutside=false;
  const outside=event=>{const r=bagDialog.getBoundingClientRect();return event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom;};
  bagDialog.addEventListener('pointerdown',event=>{startedOutside=event.target===bagDialog&&outside(event);});
  bagDialog.addEventListener('click',event=>{if(startedOutside&&event.target===bagDialog&&outside(event))bagDialog.close();startedOutside=false;});
}
bagDialog.addEventListener('close',()=>{
  if(state?.phase==='replace'){state.pendingCard=null;state.phase='choice';focus('[data-choice="-1"]');announce('No reemplazaste ninguna carta.');}
});
globalThis.StairBag={open:openBag};
document.addEventListener('keydown',e=>{
  const earlyKey=e.key.toLowerCase();
  const leaveDialog=document.querySelector('#leave-dialog');
  if(leaveDialog.open&&['arrowleft','arrowright','arrowup','arrowdown'].includes(earlyKey)){
    e.preventDefault();
    const options=[document.querySelector('#stay'),document.querySelector('#leave-confirm')],current=options.indexOf(document.activeElement),direction=earlyKey==='arrowleft'||earlyKey==='arrowup'?-1:1;
    options[(current<0?(direction<0?options.length-1:0):current+direction+options.length)%options.length].focus({preventScroll:true});return;
  }
  if(bagDialog.open&&state?.phase==='replace'&&['arrowleft','arrowright','arrowup','arrowdown'].includes(earlyKey)){
    e.preventDefault();
    const replaceOptions=[...bagDialog.querySelectorAll('[data-replace],#cancel-replace')],replaceCurrent=replaceOptions.indexOf(document.activeElement),replaceDirection=earlyKey==='arrowleft'||earlyKey==='arrowup'?-1:1;
    const replaceNext=replaceCurrent<0?(replaceDirection<0?replaceOptions.length-1:0):(replaceCurrent+replaceDirection+replaceOptions.length)%replaceOptions.length;
    replaceOptions[replaceNext]?.focus();return;
  }
  if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]'))return;
  if(e.target.closest?.('input,textarea,select,[contenteditable]'))return;
  const key=e.key.toLowerCase();
  if(key==='c'){e.preventDefault();StairWorld.center?.();return;}
  if(document.querySelector('[popover]:popover-open:not([role="tooltip"])'))return;
  if(key==='escape'&&state&&state.phase!=='ended'&&!document.querySelector('[popover]:popover-open')){e.preventDefault();openLeave();return;}
  if(key==='f'){e.preventDefault();toggleFast();return;}
  if(key==='m'){e.preventDefault();StairMusic.toggle();return;}
  if(key==='b'){e.preventDefault();openBag();return;}
  if(['enter',' '].includes(key)&&e.target.closest?.('#help,#fast,#sound,#sound-menu,#bag,#exit,#rule-badge'))return;
  if(finale){
    if(finale.done){
      if(['arrowleft','arrowright','arrowup','arrowdown'].includes(key)){e.preventDefault();focus('#finale-restart');return;}
      if((key==='enter'||key===' ')&&document.activeElement?.id!=='finale-restart'){e.preventDefault();document.querySelector('#finale-restart')?.click();}
      return;
    }
    if(finale.awaitingMove){
      if(['1','2','3'].includes(key)){e.preventDefault();supremePlay(Number(key)-1);return;}
      if(['arrowleft','arrowright','arrowup','arrowdown'].includes(key)){
        e.preventDefault();
        const options=[...app.querySelectorAll('[data-fmove]')],current=options.indexOf(document.activeElement),direction=key==='arrowleft'||key==='arrowup'?-1:1;
        const next=current<0?(direction<0?options.length-1:0):(current+direction+options.length)%options.length;
        options[next]?.focus({preventScroll:true});return;
      }
      if(key===' '&&document.activeElement?.matches('[data-fmove]')){e.preventDefault();supremePlay(Number(document.activeElement.dataset.fmove));return;}
      return;
    }
    if(key==='enter'||key===' '||key==='arrowright'){e.preventDefault();advanceFinale();return;}
    if(key==='arrowleft'){e.preventDefault();retreatFinale();return;}
    return;
  }
  if(!state){
    if(key===' '&&!e.target.closest?.('#help,#fast,#sound,#bag')){e.preventDefault();document.querySelector('#start')?.click();}
    else if(['arrowleft','arrowright','arrowup','arrowdown'].includes(key)){
      e.preventDefault();moveSelection(key==='arrowleft'||key==='arrowup'?-1:1);focus(`[data-person="${selected}"]`);
    }
    return;
  }
  if(state.phase==='play'&&['1','2','3'].includes(key)){e.preventDefault();play(Number(key)-1,true);}
  else if((state.phase==='play'||state.phase==='choice')&&['arrowleft','arrowright','arrowup','arrowdown'].includes(key)){
    e.preventDefault();
    const options=[...app.querySelectorAll(state.phase==='play'?'[data-move]':'[data-choice]')],current=options.indexOf(document.activeElement),direction=key==='arrowleft'||key==='arrowup'?-1:1;
    const next=current<0?(direction<0?options.length-1:0):(current+direction+options.length)%options.length;
    options[next]?.focus({preventScroll:true});
  }
  else if(state.phase==='play'&&key===' '&&document.activeElement?.matches('[data-move]')){
    e.preventDefault();play(Number(document.activeElement.dataset.move),true);
  }
  else if(state.phase==='choice'&&key===' '&&document.activeElement?.matches('[data-choice]')){
    e.preventDefault();choose(Number(document.activeElement.dataset.choice));
  }
  else if(state.phase==='play'&&key==='p'){e.preventDefault();usePower();}
  else if(state.phase==='result'&&key==='enter'){e.preventDefault();next();}
  else if(state.phase==='ended'&&(key==='enter'||key===' ')){
    const target=document.activeElement;
    if(target&&(target.id==='restart'||target.closest?.('summary,button')))return;
    e.preventDefault();document.querySelector('#restart')?.click();
  }
  else if(state.phase==='ended'&&['arrowleft','arrowright','arrowup','arrowdown'].includes(key)){
    e.preventDefault();
    const items=[...app.querySelectorAll('.revelations summary, #restart')];
    if(!items.length)return;
    const current=items.indexOf(document.activeElement),direction=key==='arrowleft'||key==='arrowup'?-1:1;
    const next=items[(current<0?(direction<0?items.length-1:0):current+direction+items.length)%items.length];
    next.focus();
  }
});
lobby();
