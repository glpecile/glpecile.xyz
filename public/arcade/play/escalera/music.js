/* Procedural lo-fi, celestial pads and dissonant finale swells. */
(function () {
  'use strict';
  const key='stair-lofi-enabled',sfxKey='stair-sfx-enabled',button=document.querySelector('#sound');
  let enabled=false,sfx=true,ctx=null,master=null,musicBus=null,timer=null,nextTime=0,step=0,noise=null,unavailable=false;
  try { enabled=localStorage.getItem(key)==='true';sfx=localStorage.getItem(sfxKey)!=='false'; } catch { /* Opaque IATON sandbox: preference lasts for this visit only. */ }
  const chords=[[48,55,59,62,67],[45,52,55,59,64],[41,48,52,55,60],[43,50,53,57,62]];
  const frequency=n=>440*Math.pow(2,(n-69)/12);
  const musicSources=new Set();
  function trackMusic(source,...nodes){
    musicSources.add(source);
    source.onended=()=>{musicSources.delete(source);source.disconnect();nodes.forEach(node=>node.disconnect());};
  }
  function stopMusic(fade=true){
    if(!ctx){musicSources.clear();return;}
    const at=ctx.currentTime;
    // Dip the music bus before cutting queued notes so mood changes never click.
    if(fade&&musicBus){try{musicBus.gain.cancelScheduledValues(at);musicBus.gain.setValueAtTime(0,at);}catch{}}
    for(const source of musicSources){try{source.stop(at);}catch{}try{source.disconnect();}catch{}}
    musicSources.clear();
  }
  function voice(note,time,duration,gain=.08,type='sine',output=musicBus) {
    const osc=ctx.createOscillator(),env=ctx.createGain(),filter=ctx.createBiquadFilter();
    osc.type=type;osc.frequency.value=frequency(note);filter.type='lowpass';filter.frequency.value=1300;
    env.gain.setValueAtTime(.0001,time);env.gain.exponentialRampToValueAtTime(gain,time+.02);
    env.gain.exponentialRampToValueAtTime(.0001,time+duration);
    osc.connect(filter);filter.connect(env);env.connect(output);
    if(output===musicBus)trackMusic(osc,filter,env);
    osc.start(time);osc.stop(time+duration+.04);
  }
  function brush(time,gain=.035,duration=.08,cut=6500) {
    const source=ctx.createBufferSource(),env=ctx.createGain(),filter=ctx.createBiquadFilter();
    source.buffer=noise;filter.type='highpass';filter.frequency.value=cut;
    env.gain.setValueAtTime(gain,time);env.gain.exponentialRampToValueAtTime(.0001,time+duration);
    source.connect(filter);filter.connect(env);env.connect(musicBus);trackMusic(source,filter,env);source.start(time);source.stop(time+duration);
  }
  function kick(time) {
    const osc=ctx.createOscillator(),env=ctx.createGain();osc.frequency.setValueAtTime(100,time);osc.frequency.exponentialRampToValueAtTime(38,time+.14);
    env.gain.setValueAtTime(.12,time);env.gain.exponentialRampToValueAtTime(.0001,time+.2);
    osc.connect(env);env.connect(musicBus);trackMusic(osc,env);osc.start(time);osc.stop(time+.22);
  }
  function swell(note,time,duration,gain,type,detune=0){
    const osc=ctx.createOscillator(),env=ctx.createGain(),filter=ctx.createBiquadFilter();
    osc.type=type;osc.frequency.value=frequency(note);
    osc.detune.setValueAtTime(detune,time);osc.detune.linearRampToValueAtTime(-detune,time+duration);
    filter.type='lowpass';filter.Q.value=.5;
    filter.frequency.setValueAtTime(type==='sawtooth'?550:2400,time);
    if(type==='sawtooth'){filter.frequency.linearRampToValueAtTime(1800,time+1.8);filter.frequency.linearRampToValueAtTime(700,time+duration);}
    env.gain.setValueAtTime(.0001,time);env.gain.exponentialRampToValueAtTime(gain,time+.65);
    env.gain.setValueAtTime(gain,time+duration*.55);env.gain.exponentialRampToValueAtTime(.0001,time+duration);
    osc.connect(filter);filter.connect(env);env.connect(musicBus);trackMusic(osc,filter,env);osc.start(time);osc.stop(time+duration+.04);
  }
  const moods={
    // Tritones plus semitones in the midrange: dissonance phones can still play,
    // with a quiet sub octave for bigger speakers.
    satan:{eighth:.52,clusters:[[57,63,64],[56,62,63],[55,61,62],[58,64,65]],motif:[81,80,75,79]},
    // Major-seventh lullaby, sine pads and no drums: kind, and nothing like the lo-fi swing.
    divine:{eighth:.78,chords:[[60,64,67,71],[65,69,72,76],[62,66,69,73],[67,71,74,78]],bells:[79,83,86,88,86,83]}
  };
  let mood=null;
  function setMood(next){stopMusic();mood=next;step=0;clearInterval(timer);timer=null;refresh();if(enabled)start();}
  const playing=()=>enabled&&!!ctx&&ctx.state==='running'&&timer!==null;
  function schedule() {
    if(!enabled||!ctx||ctx.state!=='running')return;
    // Background tabs may batch timers: queue enough audio to bridge a one-second tick.
    const horizon=ctx.currentTime+(document.hidden?1.25:.15);
    if(nextTime<ctx.currentTime)nextTime=ctx.currentTime+.02;
    if(mood==='satan'){
      const m=moods.satan;
      while(nextTime<horizon){
        const bar=Math.floor(step/8),beat=step%8,time=nextTime,cluster=m.clusters[bar%4];
        if(beat===0){
          // Beating sawtooths carry the menace where small speakers still respond.
          cluster.forEach((n,i)=>swell(n,time+i*.045,4.6,.08,'sawtooth',i%2?-9:9));
          swell(cluster[0]-12,time,4.6,.05,'triangle');
          swell(cluster[0]+12,time,4.6,.03,'triangle');
        }
        if(beat===2||beat===5){
          const note=m.motif[(bar*2+(beat===2?0:1))%4];
          voice(note,time,1.35,.06,'triangle');voice(note,time,1.35,.02,'sawtooth');
        }
        step++;nextTime+=m.eighth;
      }
      return;
    }
    if(mood==='divine'){
      const m=moods.divine;
      while(nextTime<horizon){
        const bar=Math.floor(step/8),beat=step%8,chord=m.chords[bar%4],time=nextTime;
        // Sine pads, soft low root, bell answers: no kick, no brushes, no swing.
        if(beat===0)chord.forEach((n,i)=>swell(n,time+i*.03,6.8,.035,'sine'));
        if(beat===4)voice(chord[0]-12,time,2.2,.045,'sine');
        if(beat===1||beat===5){
          const note=m.bells[(bar*2+(beat===1?0:1))%6];
          voice(note,time,1.7,.05);voice(note+19,time,.7,.012);
        }
        step++;nextTime+=m.eighth;
      }
      return;
    }
    const eighth=60/74/2;
    while(nextTime<horizon) {
      const bar=Math.floor(step/8),beat=step%8,chord=chords[bar%4],swing=beat%2?.045:0,time=nextTime+swing;
      if(beat===0)chord.slice(1).forEach((n,i)=>voice(n,time+i*.012,2.8,.06,'triangle'));
      if(beat===0||beat===4)voice(chord[0]-12,time,.7,.11);
      if(beat===0||beat===5)kick(time);
      if(beat===2||beat===6)brush(time,.055,.12,1800);
      brush(time,beat%2?.019:.028,.055,6000);
      if(beat===3||beat===7)voice(chord[2]+12,time,.4,.025);
      step++;nextTime+=eighth;
    }
  }
  function syncPlayback() {
    if(!ctx)return;
    master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setTargetAtTime((enabled||sfx)? .36:.0001,ctx.currentTime,.15);
    musicBus.gain.cancelScheduledValues(ctx.currentTime);
    if(enabled)musicBus.gain.setTargetAtTime(1,ctx.currentTime,.02);
    else{musicBus.gain.setValueAtTime(0,ctx.currentTime);stopMusic();}
    if(enabled&&ctx.state==='running'){
      if(timer===null){nextTime=ctx.currentTime+.06;timer=setInterval(schedule,50);schedule();}
    }else{clearInterval(timer);timer=null;}
    refresh();
  }
  async function start() {
    if(!enabled&&!sfx)return;
    try {
      if(!ctx) {
        ctx=new(window.AudioContext||window.webkitAudioContext)();master=ctx.createGain();master.gain.value=0;
        musicBus=ctx.createGain();musicBus.gain.value=enabled?1:0;musicBus.connect(master);
        const compressor=ctx.createDynamicsCompressor();master.connect(compressor);compressor.connect(ctx.destination);
        noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const data=noise.getChannelData(0);
        for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
        ctx.onstatechange=syncPlayback;
      }
      unavailable=false;
      await ctx.resume();syncPlayback();
    } catch(error) { unavailable=error.name!=='NotAllowedError';refresh(); }
  }
  function footstep(){
    if(!sfx||!ctx||ctx.state!=='running')return;
    const t=ctx.currentTime,base=70+Math.random()*25;
    const osc=ctx.createOscillator(),env=ctx.createGain();
    osc.type='sine';osc.frequency.setValueAtTime(base*2,t);osc.frequency.exponentialRampToValueAtTime(base,t+.09);
    env.gain.setValueAtTime(.10,t);env.gain.exponentialRampToValueAtTime(.0001,t+.13);
    osc.connect(env);env.connect(master);osc.start(t);osc.stop(t+.15);
    if(noise){
      const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),tap=ctx.createGain();
      src.buffer=noise;filter.type='bandpass';filter.frequency.value=900+Math.random()*600;filter.Q.value=1.2;
      tap.gain.setValueAtTime(.028,t);tap.gain.exponentialRampToValueAtTime(.0001,t+.06);
      src.connect(filter);filter.connect(tap);tap.connect(master);src.start(t,Math.random()*.5,.08);
    }
  }
  function quack(time,freq){
    const osc=ctx.createOscillator(),env=ctx.createGain(),filter=ctx.createBiquadFilter();
    osc.type='sawtooth';
    osc.frequency.setValueAtTime(freq*1.25,time);osc.frequency.exponentialRampToValueAtTime(freq*.8,time+.16);
    filter.type='bandpass';filter.Q.value=2.5;
    filter.frequency.setValueAtTime(1400,time);filter.frequency.exponentialRampToValueAtTime(650,time+.16);
    env.gain.setValueAtTime(.0001,time);env.gain.exponentialRampToValueAtTime(.13,time+.03);
    env.gain.exponentialRampToValueAtTime(.0001,time+.2);
    osc.connect(filter);filter.connect(env);env.connect(master);osc.start(time);osc.stop(time+.24);
  }
  function sadQuacks(){
    if(!sfx||!ctx||ctx.state!=='running')return;
    const t=ctx.currentTime;
    [392,330,262].forEach((freq,i)=>quack(t+i*.22,freq));
  }
  function tieChime(){
    const t=ctx.currentTime;
    for(const offset of [0,.12]){
      const at=t+offset,osc=ctx.createOscillator(),env=ctx.createGain();
      osc.type='triangle';osc.frequency.setValueAtTime(220,at);osc.frequency.exponentialRampToValueAtTime(180,at+.055);
      env.gain.setValueAtTime(.0001,at);env.gain.exponentialRampToValueAtTime(.065,at+.006);env.gain.exponentialRampToValueAtTime(.0001,at+.09);
      osc.connect(env);env.connect(master);osc.start(at);osc.stop(at+.10);
    }
  }
  function refresh() {
    const status=!enabled?'apagada':playing()?'encendida':unavailable?'no disponible en este navegador':'en pausa: pulsa una tecla o toca la pantalla para iniciar';
    button.setAttribute('aria-pressed',String(enabled));button.setAttribute('aria-label',`DJ: ${enabled?'apagar':'encender'} música lo-fi${enabled?` (${status})`:''}`);
    button.title=`Música ${status}`;
    document.querySelector('#dj-status').textContent=status;
    const menu=document.querySelector('#sound-menu');
    menu.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${enabled||sfx?'<path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18 6a8.5 8.5 0 0 1 0 12"/>':'<path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="m16 9.5 5 5m0-5-5 5"/>'}</svg>`;
    menu.setAttribute('aria-label',`Sonido: música ${status}, efectos ${sfx?'encendidos':'apagados'}`);menu.title=`Música ${status}`;
    const musicSwitch=document.querySelector('#toggle-music'),sfxSwitch=document.querySelector('#toggle-sfx');
    musicSwitch.setAttribute('aria-checked',String(enabled));sfxSwitch.setAttribute('aria-checked',String(sfx));
    musicSwitch.setAttribute('aria-description',`Música ${status}`);
    const description=musicSwitch.closest('.sound-row')?.querySelector('.sound-text small');
    if(description)description.textContent=enabled&&!playing()?`Música ${status}`:'El lo-fi del DJ';
    window.StairWorld?.music(playing());
  }
  function setEnabled(next){
    if(enabled===next){if(next)start();return;}
    enabled=next;try{localStorage.setItem(key,String(enabled));}catch{}
    if(ctx)syncPlayback();else refresh();if(enabled)start();
  }
  function toggle(){setEnabled(!enabled);}
  function press(){
    // The DJ (3D touch, M key, hidden button) unlocks blocked audio instead of
    // switching the saved preference off before it ever sounds. Only a truly
    // playing DJ or the modal switch turns the preference off.
    if(enabled&&!playing()){start();return;}
    toggle();
  }
  function toggleSfx() {
    sfx=!sfx;try{localStorage.setItem(sfxKey,String(sfx));}catch{}
    if(ctx)syncPlayback();else refresh();if(sfx)start();
  }
  button.onclick=press;
  const dialog=document.querySelector('#sound-dialog'),menuButton=document.querySelector('#sound-menu');
  menuButton.onclick=()=>{if(!dialog.open)dialog.showModal();document.querySelector('#toggle-music').focus({preventScroll:true});};
  document.querySelector('#close-sound').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>menuButton.focus({preventScroll:true}));
  document.querySelector('#toggle-music').onclick=toggle;
  document.querySelector('#toggle-sfx').onclick=toggleSfx;
  // Retry after genuine gestures, including after interruptions; autoplay is not guaranteed.
  const unlock=event=>{if(event.target.closest?.('#sound,#toggle-music,#toggle-sfx'))return;if((enabled||sfx)&&(!ctx||ctx.state!=='running'||(enabled&&timer===null)))start();};
  document.addEventListener('pointerdown',unlock);document.addEventListener('keydown',unlock);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){if(enabled)schedule();}
    else if((enabled||sfx)&&ctx&&ctx.state!=='running')start();
  });
  window.StairMusic={toggle:press,press,togglePreference:toggle,setEnabled,toggleSfx,enabled:()=>enabled,sfx:()=>sfx,mood:()=>mood,playing,finale(figure){setMood(figure==='Satanás'?'satan':'divine');},calm(){setMood(null);},contextState:()=>ctx?.state||'not-started',step:footstep,lose:sadQuacks,chime(outcome){if(!sfx||!ctx||ctx.state!=='running')return;if(outcome===0){tieChime();return;}const t=ctx.currentTime;[outcome>0?72:60,outcome>0?79:63].forEach((n,i)=>voice(n,t+i*.07,.4,.08,'sine',master));}};
  refresh();
  if(enabled)start();
})();
