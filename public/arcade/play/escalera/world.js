/* Local Three.js, shared geometry/materials, on-demand rendering. No asset requests. */
(function () {
  'use strict';
  const host = document.querySelector('#world');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({antialias:true, alpha:true, powerPreference:'low-power'});
  } catch {
    host.innerHTML = '<p class="world-error">La vista 3D necesita WebGL. Podés seguir jugando con los controles.</p>';
    window.StairWorld = {lounge(){},duel(){},gesture(){},ending(){},music(){},climb:()=>Promise.resolve()};
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  host.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-7,7,7,-7,.1,160);
  scene.add(new THREE.HemisphereLight(0xfff3e4,0x8d81a2,2.3));
  const key = new THREE.DirectionalLight(0xffead1,3.1);
  key.position.set(-5,10,7); scene.add(key);
  const fill = new THREE.DirectionalLight(0xc5ceff,1.2);
  fill.position.set(6,4,-5); scene.add(fill);
  function hairGeometry(length,style='parted'){
    const positions=[],indices=[],segments=40,rows=20;
    for(let row=0;row<=rows;row++)for(let i=0;i<=segments;i++){
      const phi=i/segments*Math.PI*2,front=Math.max(0,Math.sin(phi)),blend=Math.sqrt(front);
      // A single fitted shell, with a swept hairline in front and a longer nape.
      const fringe=.09*Math.exp(-(((phi-1.05)/.38)**2));
      const hairline=style==='short'?1.30:style==='bob'?1.32+.025*Math.cos(phi*6):1.25+fringe;
      const edge=length*(1-blend)+hairline*blend,theta=row/rows*edge;
      const volume=1+.006*Math.cos(phi*16+theta*3)*Math.sin(theta)+(style==='bob'?.04*(1-front)*Math.sin(theta)**2:0);
      // Bury the open rim inside the skull instead of leaving a floating shell edge.
      const seal=row===rows?.96:1;
      positions.push(-Math.cos(phi)*Math.sin(theta)*volume*seal,Math.cos(theta)*seal,Math.sin(phi)*Math.sin(theta)*volume*seal);
      if(row<rows&&i<segments){const a=row*(segments+1)+i,b=a+segments+1;indices.push(a,b,a+1,b,b+1,a+1);}
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
  }
  function faceLine(points,width=.60,radius=.009){
    const curve=new THREE.CatmullRomCurve3(points.map(([x,y])=>new THREE.Vector3(x,y,faceSurface(x,y,width)+.002)));
    return new THREE.TubeGeometry(curve,32,radius,8,false);
  }
  function faceSurface(x,y,width=.60){return .52*Math.sqrt(1-(x/width)**2-(y/.64)**2);}
  function mouthGeometry(sad,width){
    return faceLine(Array.from({length:25},(_,i)=>{
      const a=i/24*Math.PI;
      return [Math.cos(a)*(sad?.17:.145),(sad?-.30:-.22)+Math.sin(a)*(sad?.10:-.055)];
    }),width);
  }
  function beardGeometry(){
    const positions=[],indices=[],segments=32,rows=16;
    for(let row=0;row<=rows;row++)for(let i=0;i<=segments;i++){
      const phi=i/segments*Math.PI,front=Math.sin(phi),top=1.88+.20*front;
      const bottom=top+(2.78-top)*Math.sqrt(front),theta=top+(bottom-top)*row/rows;
      const seal=row===0||row===rows||i===0||i===segments?.96:1;
      positions.push(-Math.cos(phi)*Math.sin(theta)*seal,Math.cos(theta)*seal,Math.sin(phi)*Math.sin(theta)*seal);
      if(row<rows&&i<segments){const a=row*(segments+1)+i,b=a+segments+1;indices.push(a,b,a+1,b,b+1,a+1);}
    }
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
  }
  function bagGeometry(width,height,depth,radius){
    const x=-width/2,y=-height/2,s=new THREE.Shape();
    s.moveTo(x+radius,y);s.lineTo(-x-radius,y);s.quadraticCurveTo(-x,y,-x,y+radius);
    s.lineTo(-x,-y-radius);s.quadraticCurveTo(-x,-y,-x-radius,-y);
    s.lineTo(x+radius,-y);s.quadraticCurveTo(x,-y,x,-y-radius);
    s.lineTo(x,y+radius);s.quadraticCurveTo(x,y,x+radius,y);
    const geometry=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelThickness:.006,bevelSize:.006,bevelSegments:3,curveSegments:8,steps:1});
    geometry.translate(0,0,-depth/2);return geometry;
  }
  function strapGeometry(){
    const section=new THREE.Shape([[-.013,-.006],[.013,-.006],[.013,.006],[-.013,.006]].map(p=>new THREE.Vector2(...p)));
    const path=new THREE.CatmullRomCurve3([
      [.35,1.22,.21],[.12,1.45,.175],[-.13,1.72,.13],[-.13,1.79,0],
      [-.13,1.72,-.13],[.01,1.53,-.175],[.18,1.28,-.20],
      [.27,1.08,-.15],[.34,1.09,-.015],[.35,1.22,.075]
    ].map(p=>new THREE.Vector3(...p)),false,'centripetal');
    return new THREE.ExtrudeGeometry(section,{steps:80,bevelEnabled:false,extrudePath:path});
  }
  const starShape=new THREE.Shape([[0,.18],[.035,.035],[.13,0],[.035,-.035],[0,-.18],[-.035,-.035],[-.13,0],[-.035,.035]].map(p=>new THREE.Vector2(...p)));
  const geometries = {
    sphere:new THREE.SphereGeometry(1,24,16),
    head:new THREE.SphereGeometry(1,64,40),
    box:new THREE.BoxGeometry(1,1,1),
    capsule:new THREE.CapsuleGeometry(.5,1,6,12),
    cylinder:new THREE.CylinderGeometry(1,1,1,24),
    ring:new THREE.TorusGeometry(1,.10,8,32),
    headband:new THREE.TorusGeometry(1,.055,8,32,Math.PI),
    smile:mouthGeometry(false,.60),sadMouth:mouthGeometry(true,.60),wideSmile:mouthGeometry(false,.66),wideSadMouth:mouthGeometry(true,.66),
    browLeft:faceLine([[-.28,.105],[-.20,.11],[-.12,.105]]),browRight:faceLine([[.12,.105],[.20,.11],[.28,.105]]),
    sadBrowLeft:faceLine([[-.28,.095],[-.20,.115],[-.12,.135]]),sadBrowRight:faceLine([[.12,.135],[.20,.115],[.28,.095]]),
    mustache:faceLine([[-.15,-.175],[-.08,-.165],[0,-.18],[.08,-.165],[.15,-.175]],.60,.020),
    wideMustache:faceLine([[-.15,-.175],[-.08,-.165],[0,-.18],[.08,-.165],[.15,-.175]],.66,.020),
    torso:new THREE.CylinderGeometry(.16,.28,.86,24),
    dress:new THREE.CylinderGeometry(.20,.44,1.02,24),
    sleeve:new THREE.CylinderGeometry(.055,.073,.78,12),
    cone:new THREE.ConeGeometry(1,1,12),
    disc:new THREE.CircleGeometry(1,32),
    hairParted:hairGeometry(1.86),hairShort:hairGeometry(1.72,'short'),hairBob:hairGeometry(2.25,'bob'),
    beard:beardGeometry(),
    beanie:new THREE.LatheGeometry([[.59,.22],[.62,.24],[.62,.31],[.595,.34],[.51,.50],[.35,.67],[.13,.76],[0,.78]].map(([x,y])=>new THREE.Vector2(x,y)),40),
    cap:new THREE.LatheGeometry([[.59,.22],[.59,.27],[.54,.40],[.44,.55],[.28,.66],[0,.71]].map(([x,y])=>new THREE.Vector2(x,y)),40),
    beret:new THREE.LatheGeometry([[.565,.30],[.57,.36],[.66,.42],[.69,.51],[.58,.61],[.32,.70],[0,.72]].map(([x,y])=>new THREE.Vector2(x,y)),40),
    satchel:bagGeometry(.34,.38,.14,.065),bagFlap:bagGeometry(.32,.15,.016,.035),
    strap:strapGeometry(),sparkle:new THREE.ShapeGeometry(starShape)
  };
  const materials = new Map();
  function material(color) {
    if(!materials.has(color)) materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.78,metalness:0}));
    return materials.get(color);
  }
  const shadowMat = new THREE.MeshBasicMaterial({color:0x574969,transparent:true,opacity:.09,depthWrite:false});
  const glassMat = new THREE.MeshStandardMaterial({color:0xb6cbbf,transparent:true,opacity:.2,roughness:.2});
  const sparkleMat=new THREE.MeshBasicMaterial({color:0xfff5c0,transparent:true,depthWrite:false,depthTest:false});
  const railSparkle=new THREE.Mesh(geometries.sparkle,sparkleMat);railSparkle.visible=false;scene.add(railSparkle);
  function mesh(parent,shape,color,x,y,z,sx=1,sy=sx,sz=sx) {
    const obj = new THREE.Mesh(geometries[shape],typeof color==='string'||typeof color==='number'?material(color):color);
    obj.position.set(x,y,z);obj.scale.set(sx,sy,sz);parent.add(obj);return obj;
  }
  function shadow(parent,x,z,r=.65) {
    const s=mesh(parent,'disc',shadowMat,x,.034,z,r,.32*r,1);s.rotation.x=-Math.PI/2;return s;
  }
  function mii(config,variant=0) {
    const g=new THREE.Group(),skin=config.skin||'#e2b993',hair=config.hair||'#49424b',shirt=config.shirt;
    const eyes=[];
    const style=config.style||['parted','short','bob'][variant],iris=config.iris||['#4b6952','#517c9e','#5d4b73'][variant];
    const torso=mesh(g,'torso',shirt,0,1.3,0,1,1,.72);
    if(config.dress){
      // Midi hem (~0.50): top overlaps the torso so no floating seam, hem clears shoes and ankles.
      // Top radius stays close to the torso so the shared bag strap keeps running outside.
      mesh(g,'dress',config.dressColor||shirt,0,1.01,0,1,1,.72);
    }
    mesh(g,'cylinder',skin,0,1.77,0,.075,.13,.075);
    const head=new THREE.Group();head.position.y=2.22;g.add(head);
    mesh(head,'head',skin,0,0,0,config.wide?.66:.60,.64,.52);
    for(const side of [-1,1]) {
      mesh(head,'sphere',skin,side*.59,-.055,0,.07,.12,.07);
      eyes.push(mesh(head,'sphere','#34313a',side*.20,.015,.497,.029,.039,.014));
    }
    const sad=config.mood==='sad';
    mesh(head,config.wide?(sad?'wideSadMouth':'wideSmile'):(sad?'sadMouth':'smile'),'#674944',0,0,0);
    if(sad)head.rotation.x=.12;
    mesh(head,sad?'sadBrowLeft':'browLeft',config.browColor||hair,0,0,0);
    mesh(head,sad?'sadBrowRight':'browRight',config.browColor||hair,0,0,0);
    // Concentric shells follow the skull: no exposed crown or floating hairline.
    const headWidth=config.wide?.66:.60;
    if(style!=='bald'){
      mesh(head,style==='bob'?'hairBob':style==='short'||style==='spike'?'hairShort':'hairParted',hair,0,.012,0,headWidth+.018,.658,.538);
    }
    if(style==='bun')mesh(head,'sphere',hair,0,.24,-.55,.23,.23,.20);
    else if(style==='spike') {
      for(let i=0;i<5;i++)mesh(head,'cone',hair,(i-2)*.16,.63-Math.abs(i-2)*.035,0,.13,.23,.18);
    } else if(style==='curls') {
      for(let row=0;row<3;row++)for(let i=0;i<10;i++){
        const a=i*Math.PI/5+row*.22,r=.56*Math.sin(.48+row*.38);
        mesh(head,'sphere',hair,Math.cos(a)*r,.65*Math.cos(.48+row*.38),Math.sin(a)*r*.86,.15,.14,.15);
      }
    }
    if(config.glasses||config.sunglasses||variant===1) {
      for(const x of [-.22,.22]){
        const lens=mesh(head,'cylinder',config.sunglasses?'#292b38':glassMat,x,-.015,.536,.151,.026,.123);
        lens.rotation.x=Math.PI/2;
      }
      for(const x of [-.22,.22])mesh(head,'ring',config.glassesColor||'#5b555e',x,-.015,.536,.16,.13,.10);
      mesh(head,'box',config.glassesColor||'#5b555e',0,.012,.54,.14,.025,.022);
      for(const side of [-1,1]){
        // Follow the cheek/temple contour; a straight chord disappears inside the skull.
        const path=style==='bald'?[[.375,-.015,.537],[.49,-.005,.36],[.605,.015,.17],[.615,.025,-.015]]:[[.375,-.015,.537],[.47,0,.33],[.585,.015,.12],[.605,.025,-.015]];
        for(let i=1;i<path.length;i++){
          const temple=mesh(head,'cylinder',config.glassesColor||'#5b555e',0,0,0);
          bone(temple,new THREE.Vector3(side*path[i-1][0],path[i-1][1],path[i-1][2]),new THREE.Vector3(side*path[i][0],path[i][1],path[i][2]),.013);
        }
      }
    }
    if(config.beard){
      mesh(head,'beard',config.beardColor||hair,0,0,0,config.wide?.674:.614,.654,.534);
    }
    if(config.mustache||config.beard)mesh(head,config.wide?'wideMustache':'mustache',config.beardColor||hair,0,0,0);
    if(config.freckles)for(const side of [-1,1])for(let i=0;i<3;i++){
      const x=side*(.28+i*.038),y=-.13+(i%2)*.035;
      mesh(head,'sphere','#aa7963',x,y,faceSurface(x,y,headWidth)+.001,.012,.012,.006);
    }
    if(config.mole){
      const [x,y,radius=.018]=config.mole;
      mesh(head,'sphere','#68483e',x,y,faceSurface(x,y,headWidth)+.001,radius,radius,.007);
    }
    if(config.hat==='beanie') {
      const color=config.hatColor||'#776585';
      mesh(head,'beanie',color,0,0,0,1,1,.88);
      mesh(head,'sphere',color,0,.81,0,.08);
    } else if(config.hat==='beret') {
      const color=config.hatColor||'#8d5d79';
      const beret=mesh(head,'beret',color,0,0,0,1,1,.85);beret.rotation.z=-.08;
      mesh(head,'capsule',color,.055,.735,0,.022,.035,.022);
    } else if(config.hat==='cap') {
      const color=config.hatColor||'#567599';
      mesh(head,'cap',color,0,0,0,1,1,.89);
      mesh(head,'sphere',color,0,.23,.52,.43,.032,.29);
      mesh(head,'sphere',color,0,.745,0,.045,.025,.045);
    } else if(config.hat==='bowler') {
      mesh(head,'cylinder','#49404a',0,.44,0,.66,.045,.53);mesh(head,'sphere','#49404a',0,.61,0,.49,.33,.40);
      mesh(head,'cylinder','#6b5968',0,.49,0,.49,.07,.40);
    }
    if(config.earrings)for(const side of [-1,1]){
      if(config.earrings==='hoops')mesh(head,'ring','#ceb565',side*.61,-.16,.045,.037,.05,.10);
      else mesh(head,'sphere','#ceb565',side*.61,-.14,.04,.04,.07,.04);
    }
    if(config.tie) {
      mesh(g,'box','#f4ecdc',0,1.63,.13,.15,.08,.025);
      mesh(g,'cone','#62475e',0,1.42,.16,.058,.3,.015).rotation.z=Math.PI;
    }
    const arms=[],legs=[];
    for(const side of [-1,1]) {
      const arm=new THREE.Group();arm.position.set(side*.16,1.65,0);g.add(arm);
      mesh(arm,'sleeve',shirt,0,-.39,0);mesh(arm,'sphere',shirt,0,-.79,0,.085);
      arm.rotation.z=side*.17;arms.push(arm);
      const upper=mesh(g,'cylinder','#394447',side*.10,.65,0,.058,.4,.064);
      const lower=mesh(g,'cylinder','#394447',side*.10,.25,0,.051,.4,.055);
      const foot=mesh(g,'sphere','#323b3e',side*.10,.065,.035,.077,.065,.12);
      legs.push({upper,lower,foot,side});
    }
    if(config.accessory==='key') {
      mesh(g,'ring','#d2b263',.12,1.17,.205,.065,.065,.065);mesh(g,'box','#d2b263',.12,1.06,.205,.024,.12,.024);
    }
    const bagSide=config.bagSide??1;
    let bag=null;
    if(config.bag){
      const strapMesh=mesh(g,'strap','#987954',0,0,0);strapMesh.scale.x=bagSide;
      bag=new THREE.Group();bag.position.set(.37*bagSide,1.08,.15);bag.userData.action='bag';g.add(bag);
      mesh(bag,'satchel','#c6a577',0,0,0);
      mesh(bag,'headband','#987954',0,.18,0,.095,.07,.08);
      const card=mesh(bag,'box','#faf1df',-.025,.18,.02,.16,.16,.014);card.rotation.z=-.10;
      mesh(bag,'bagFlap','#ad8b60',0,.10,.082);
      mesh(bag,'box','#dfc994',0,.025,.101,.040,.050,.012);
    }
    g.userData={head,torso,arms,legs,eyes,bag,bagSide:config.bagSide??null,hasBag:!!config.bag,restHeadX:sad?.12:0};return g;
  }
  const looks=people.map((p,i)=>({...p,accessory:i===0?'key':null,bagSide:[1,-1,1][i],style:['parted','short','bob'][i],hat:['beanie','cap','beret'][i],hatColor:['#786287','#b9884a','#916a95'][i],glasses:i===1,freckles:i===1,mustache:i===1,earrings:i===2?'hoops':false,mole:i===0?[-.32,-.12,.017]:null,dress:i===2}));
  const rivalLooks=[
    {style:'bald',hair:'#adacaa',skin:'#d6b090',glasses:true,mustache:true,heavy:true,stern:true,tie:true},
    {style:'short',hair:'#242d32',skin:'#986544',wide:true,bigNose:true,beard:true},
    {style:'bun',hair:'#a25532',skin:'#eac6a2',earrings:true,iris:'#577765',mole:[.31,-.10,.017],dress:true},
    {style:'short',hair:'#463b30',skin:'#bb9166',hat:'cap',hatColor:'#486f78',freckles:true,sunglasses:true,glassesColor:'#343440'},
    {style:'spike',hair:'#544061',skin:'#e2cab7',heavy:true,stern:true},
    {style:'bob',hair:'#b5b3ad',skin:'#dfb7a0',glasses:true,glassesColor:'#784863',earrings:true,dress:true},
    {style:'short',hair:'#3b3030',skin:'#ae7c5a',hat:'bowler',mustache:true,tie:true,mole:[-.33,-.17,.018]},
    {style:'curls',hair:'#ae7449',skin:'#e8cfac',freckles:true,iris:'#739476'},
    {style:'bald',hair:'#544c50',skin:'#caa587',heavy:true,bigNose:true,glasses:true,mole:[.28,-.18,.016]},
    {style:'short',hair:'#dfd9c8',skin:'#b58065',stern:true,iris:'#7e9ba3',beard:true,beardColor:'#c8bdad',browColor:'#8c8174'}
  ];
  let root=new THREE.Group(),traveler=null,rival=null,dj=null,djGroup=null,mode='lobby',dirty=true,musicOn=false,cast=[],arrival=null;
  let floor=0,total=6,selected=0,motion=null,gesture=null,reaction=null,cloudNudge=null,doorNudge=null,sparkleStart=null,sparkleVariant=0,frame=0;
  let sparkleFromScale=.7,sparkleFromAngle=0,sparkleFromOpacity=1,sparkleAngle=0;
  let target=new THREE.Vector3(),view=10;
  let yaw=.59,pitch=.42;
  const skies=['oklch(92% .035 300)','oklch(92% .04 235)','oklch(93% .045 65)','oklch(91% .035 165)','oklch(92% .04 345)'];
  function setSky(n){const color=skies[(n+selected)%skies.length];host.style.backgroundColor=color;document.documentElement.style.setProperty('--bg',color);}
  const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
  const up=new THREE.Vector3(0,1,0),direction=new THREE.Vector3(),midpoint=new THREE.Vector3();
  function bone(object,a,b,radius){
    object.position.copy(a).add(b).multiplyScalar(.5);direction.copy(b).sub(a);
    object.scale.set(radius,direction.length(),radius);object.quaternion.setFromUnitVectors(up,direction.normalize());
  }
  function poseLeg(model,leg,foot){
    const hip=new THREE.Vector3(leg.side*.10,.89,0),knee=midpoint.copy(hip).add(foot).multiplyScalar(.5).clone();
    const bend=Math.min(.18,Math.max(0,foot.y-.09)*.6);
    knee.z+=bend;bone(leg.upper,hip,knee,.058);bone(leg.lower,knee,foot,.051);leg.foot.position.copy(foot);
  }
  function stand(model){model.userData.legs.forEach(leg=>poseLeg(model,leg,new THREE.Vector3(leg.side*.10,.065,0)));}
  function restPose(model){
    const u=model.userData;stand(model);model.rotation.z=0;
    u.head.position.y=2.22;u.head.rotation.set(u.restHeadX,0,0);u.torso.scale.y=1;
    u.arms.forEach(arm=>{arm.rotation.x=0;});u.eyes.forEach(eye=>{eye.scale.y=.039;});
  }
  function updateCamera(){
    camera.position.copy(target).add(new THREE.Vector3(Math.sin(yaw)*Math.cos(pitch)*15.2,Math.sin(pitch)*15.2,Math.cos(yaw)*Math.cos(pitch)*15.2));
    camera.lookAt(target);dirty=true;
  }
  scene.add(root);
  function base(n){return new THREE.Vector3(n*1.76,n*2.24,-n*7.10);}
  function clear() {
    const pendingMotion=motion,pendingArrival=arrival;motion=null;arrival=null;
    pendingMotion?.resolve();pendingArrival?.resolve();
    scene.remove(root);root=new THREE.Group();scene.add(root);dirty=true;gesture=null;reaction=null;cloudNudge=null;doorNudge=null;sparkleStart=null;railSparkle.visible=false;cast.length=0;dj=null;djGroup=null;traveler=null;rival=null;
  }
  function setCamera(center,size) {
    target.copy(center);view=size;
    updateCamera();resize();
  }
  function resize() {
    const w=host.clientWidth||innerWidth,h=host.clientHeight||innerHeight,aspect=w/h;
    renderer.setSize(w,h,false);
    // Portrait framing follows the characters rather than shrinking the whole diorama.
    const size=aspect<.75?(mode==='lobby'?11.5:11.2):view;
    camera.left=-size*aspect/2;camera.right=size*aspect/2;camera.top=size/2;camera.bottom=-size/2;
    camera.updateProjectionMatrix();dirty=true;
  }
  new ResizeObserver(resize).observe(host);
  function cloud(parent,x,y,z,s=1,movable=true) {
    const g=new THREE.Group();g.position.set(x,y,z);g.scale.setScalar(s);parent.add(g);
    if(movable)g.userData.action='cloud';
    g.userData.cloud=true;
    for(const [px,py,pz,r] of [[0,0,0,1],[-.7,-.1,0,.65],[.65,-.08,.1,.7],[.2,-.18,.45,.7]])
      mesh(g,'sphere','#f2edf1',px,py,pz,r,.4*r,.7*r);
  }
  function platform(parent,x=0,y=0,z=0) {
    mesh(parent,'box','#c5b6d4',x,y-.19,z,6,.36,3.7);
    mesh(parent,'box','#f0e9e5',x,y-.005,z,6.03,.07,3.73);
  }
  function environment(n=0) {
    root.position.copy(base(n));platform(root);
    for(let i=1;i<=8;i++) {
      const x=i*.22,y=i*.28,z=-1.50-i*.45;
      mesh(root,'box',i%2?'#b5a2c3':'#c0afcb',x,y-.20,z,2.8,.4,.52);
      mesh(root,'box','#eee5e0',x,y+.0025,z,2.83,.055,.54);
    }
    platform(root,1.76,2.24,-7.10);
    cloud(root,-3,-.7,1,1.8,innerWidth<640);cloud(root,3,-1.1,2,1.5,innerWidth>=640);cloud(root,-1,-.6,-4,1.4);cloud(root,5,1.8,-5,1.5);
    // A restrained brass rail: no signs or text in the 3D artwork.
    for(let i=1;i<=8;i++) {
      const x=i*.22-1.44,y=i*.28,z=-1.50-i*.45;
      mesh(root,'cylinder','#b8a98d',x,y+.36,z,.018,.74,.018).userData.action='rail';
    }
    const rail=mesh(root,'cylinder','#b8a98d',-.53,1.96,-3.53,.026,4.19,.026);
    const direction=new THREE.Vector3(1.54,1.96,-3.15).normalize();
    rail.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction);
    rail.userData.action='rail';
    // The last doorway is an object, not a speaking character.
    const door=new THREE.Group();door.position.set(1.76,2.24,-7.7);root.add(door);
    mesh(door,'box','#b6a0bf',0,1.10,0,1.36,2.2,.18);
    mesh(door,'sphere','#b6a0bf',0,2.17,0,.68,.68,.09);
    mesh(door,'box','#f8e6b2',0,1.12,.11,1.05,2.2,.04);
    mesh(door,'sphere','#f8e6b2',0,2.17,.11,.525,.53,.02);
    const leaf=new THREE.Group();leaf.position.set(-.49,0,.16);door.add(leaf);
    mesh(leaf,'box','#c9b5c9',.24,1.18,0,.48,2.3,.045);
    mesh(leaf,'sphere','#c9b5c9',.24,2.17,0,.25,.5,.02);
    mesh(leaf,'sphere','#8b7392',.40,1.18,.04,.035);
    door.userData={action:'door',leaf};
  }
  function addDJ() {
    const group=new THREE.Group();group.position.set(innerWidth<640?1.6:-3.4,.03,innerWidth<640?1.7:1.05);group.scale.setScalar(.53);root.add(group);djGroup=group;
    group.userData.action='dj';
    dj=mii({skin:'#bb896b',hair:'#38323c',shirt:'#646177',style:'short',glasses:true},1);group.add(dj);stand(dj);
    mesh(dj.userData.head,'headband','#514659',0,0,0,.65,.71,.65);
    mesh(dj.userData.head,'sphere','#817293',-.62,-.02,0,.10,.18,.16);
    mesh(dj.userData.head,'sphere','#817293',.62,-.02,0,.10,.18,.16);
    mesh(group,'box','#8e7e9c',0,.99,.70,1.45,.22,.6);
    for(const x of [-.37,.37]) {
      const record=mesh(group,'cylinder','#38303f',x,1.117,.7,.235,.015,.235);
      mesh(group,'cylinder','#b7a4c1',x,1.129,.7,.07,.008,.07);
      record.userData.record=true;
    }
    mesh(group,'box','#8e7e9c',0,.43,.70,1.1,.85,.10);
    shadow(root,group.position.x,group.position.z,.5);
  }
  function lounge(index,hidden=[]) {
    clear();mode='lobby';floor=0;environment();setSky(0);
    const visible=people.map((_,i)=>i).filter(i=>!hidden.includes(i));
    if(!visible.includes(index))index=visible[0]??index;
    selected=index;
    visible.forEach((i,k)=>{
      const model=mii({...looks[i],bag:i===index},i);model.position.set((k-(visible.length-1)/2)*1.85,.03,.35);model.rotation.y=.15;root.add(model);stand(model);cast.push(model);
      model.userData.action='person';model.userData.index=i;
      if(i!==index)model.scale.setScalar(.87);
      model.userData.shadow=shadow(root,model.position.x,.35,.62);
      if(i===index) {
        const marker=mesh(root,'ring',people[i].color,model.position.x,.04,.35,.64,.64,.64);marker.rotation.x=-Math.PI/2;
        traveler=model;
      }
    });
    addDJ();setCamera(new THREE.Vector3(innerWidth<640?0:.35,1.3,innerWidth<640?.35:-1.2),10.8);
  }
  function duel(index,enemy,n,count,mirrored) {
    clear();mode='duel';floor=n;total=count;selected=index;environment(n);setSky(n);
    root.scale.x=mirrored?-1:1;
    traveler=mii({...looks[index],bag:true},index);traveler.position.set(-1.25,.03,.65);traveler.rotation.y=.30;root.add(traveler);stand(traveler);cast.push(traveler);traveler.userData.index=index;traveler.userData.shadow=shadow(root,-1.25,.65);
    traveler.userData.action='bag';
    const variant=monsters.findIndex(m=>m.name===enemy.name);
    rival=mii({...rivalLooks[variant],shirt:enemy.color},0);
    rival.position.set(1.3,.03,-.3);rival.rotation.y=-.4;root.add(rival);stand(rival);cast.push(rival);rival.userData.profile=variant;shadow(root,1.3,-.3);
    rival.userData.action='react';
    addDJ();setCamera(base(n).add(new THREE.Vector3(.025,1.3,.175)),9.3);
  }
  function playGesture(outcome) {
    if(!traveler||!rival||reduced.matches)return;
    gesture={start:performance.now(),outcome};dirty=true;
  }
  function arrive(fast=false,onStep=null){
    if(!traveler)return Promise.resolve();
    const to=traveler.position.clone(),from=to.clone().add(new THREE.Vector3(-.4,0,2.4));
    traveler.position.copy(from);traveler.rotation.y=2.98;dirty=true;
    if(reduced.matches||fast){traveler.position.copy(to);traveler.rotation.y=.30;dirty=true;return Promise.resolve();}
    gesture=null;
    return new Promise(resolve=>{arrival={start:performance.now(),duration:1100,from,to,lastStep:0,onStep,resolve};});
  }
  function skipArrival(){if(!arrival||!traveler)return;const pending=arrival;arrival=null;traveler.position.copy(pending.to);restPose(traveler);traveler.rotation.y=.30;dirty=true;pending.resolve();}
  function climb(fast=false,onStep=null) {
    if(!traveler)return Promise.resolve();
    if(traveler.userData.shadow)traveler.userData.shadow.visible=false;
    const start=traveler.position.clone(),end=new THREE.Vector3(.51,2.27,-6.45);
    const cameraStart=camera.position.clone(),centerStart=target.clone();
    const delta=base(floor+1).sub(base(floor));
    if(reduced.matches||fast) {
      traveler.position.copy(end);camera.position.add(delta);target.add(delta);camera.lookAt(target);setSky(floor+1);dirty=true;return Promise.resolve();
    }
    // Feet are placed on each tread; the pelvis follows, never the other way around.
    return new Promise(resolve=>{motion={start:performance.now(),duration:3000,from:start,to:end,entry:new THREE.Vector3(0,.03,-1.5),landing:new THREE.Vector3(1.76,2.27,-5.1),cameraStart,centerStart,delta,lastStep:-1,onStep,resolve};gesture=null;});
  }
  function ending(kind,index,bare=false) {
    clear();mode='ending';
    // Losing means never climbing: sad, on the floor platform, facing the stairs.
    // `floor` still holds the last duel's floor, which is where the loss happened.
    const atFloor=kind==='lost'?floor:0;
    if(!bare){environment(atFloor);setSky(atFloor);}
    traveler=null;
    if(!bare){
      traveler=mii({...looks[index],bag:true,mood:kind==='lost'?'sad':'glad'},index);
      if(kind==='lost'){traveler.position.set(-2.9,.03,.9);traveler.rotation.y=.15;}
      else traveler.position.set(1.1,2.27,-6.6);
      root.add(traveler);stand(traveler);cast.push(traveler);
    }
    if(bare)setCamera(new THREE.Vector3(0,1.4,-.5),8.5);
    else if(kind==='lost')setCamera(base(atFloor).add(new THREE.Vector3(1.25,1.3,.175)),9.3);
    else setCamera(new THREE.Vector3(.4,1.5,-1.2),10.8);
    host.style.background=kind==='below'?'radial-gradient(ellipse at 70% 20%,#efd8bb,#e4c5c5)':kind==='satan'?'radial-gradient(ellipse at 65% 25%,oklch(63% .19 25),oklch(30% .11 20))':kind==='divine'?'radial-gradient(ellipse at 50% 35%,oklch(99% .03 90),oklch(90% .06 70))':'';
  }
  function skipClimb(){if(!motion)return;const current=motion;motion=null;traveler.position.copy(current.to);traveler.rotation.y=.30;restPose(traveler);target.copy(current.centerStart).add(current.delta);updateCamera();setSky(floor+1);current.resolve();}
  function tick(now) {
    if(document.hidden)return;
    let active=false;
    if(motion) {
      const t=Math.min(1,(now-motion.start)/motion.duration),e=t*t*(3-2*t),steps=Math.max(0,Math.min(8,(t-.18)/.70*8));
      if(t>.4&&!motion.themeChanged){motion.themeChanged=true;setSky(floor+1);}
      if(t<.18) {
        traveler.position.lerpVectors(motion.from,motion.entry,t/.18);
      } else if(t<.88) {
        const step=Math.min(7,Math.floor(steps)),sample=StairRules.walkStep(step,steps===8?1:steps%1);
        if(step>motion.lastStep){motion.lastStep=step;if(motion.onStep)motion.onStep();}
        traveler.position.set(sample.body.x,sample.body.y,sample.body.z);traveler.rotation.y=sample.yaw;
        const inverse=new THREE.Quaternion().setFromAxisAngle(up,-sample.yaw);
        sample.feet.forEach((foot,i)=>{
          const local=new THREE.Vector3(foot.x,foot.y,foot.z).sub(traveler.position).applyQuaternion(inverse);
          poseLeg(traveler,traveler.userData.legs[i],local);
        });
      } else {
        traveler.position.lerpVectors(motion.landing,motion.to,(t-.88)/.12);
      }
      const heading=Math.atan2(.22,-.45);
      if(t<.18)traveler.rotation.y=.30+(heading-.30)*t/.18;
      else if(t>.88)traveler.rotation.y=heading-(heading-.30)*(t-.88)/.12;
      const stride=t<.18?t/.18*2:t>.88?10+(t-.88)/.12:steps+2;
      const settle=1-Math.max(0,(t-.94)/.06);
      if(t<.18||t>.88)traveler.userData.legs.forEach(leg=>{
        const phase=stride*Math.PI*2+(leg.side<0?0:Math.PI);
        poseLeg(traveler,leg,new THREE.Vector3(leg.side*.10,.065+Math.max(0,Math.sin(phase))*.065*settle,Math.cos(phase)*.10*settle));
      });
      traveler.userData.arms.forEach((arm,i)=>arm.rotation.x=Math.sin(stride*Math.PI*2+i*Math.PI)*.16*settle);
      target.copy(motion.centerStart).addScaledVector(motion.delta,e);updateCamera();active=true;
      if(t===1){const resolve=motion.resolve;motion=null;resolve();}
    }
    if(gesture) {
      const t=Math.min(1,(now-gesture.start)/450),lift=Math.sin(t*Math.PI)*.5;
      traveler.userData.arms[1].rotation.x=-lift;rival.userData.arms[0].rotation.x=-lift;
      active=true;if(t===1)gesture=null;
    }
    if(musicOn&&dj&&!reduced.matches) {
      const beat=now*.0039;
      dj.userData.head.rotation.z=Math.sin(beat)*.10;dj.userData.head.rotation.x=Math.sin(beat*2)*.06;
      dj.userData.head.rotation.y=0;
      dj.rotation.z=Math.sin(beat)*.025;
      dj.userData.arms[0].rotation.x=-1.10+Math.sin(beat)*.10;
      dj.userData.arms[1].rotation.x=-1.08+Math.cos(beat)*.08;
      active=true;
    }
    if(arrival&&traveler) {
      const t=Math.min(1,(now-arrival.start)/arrival.duration),e=t*t*(3-2*t);
      traveler.position.lerpVectors(arrival.from,arrival.to,e);
      traveler.rotation.y=2.98+(.30-2.98)*e;
      const stride=e*2;
      const beat=Math.floor(stride);if(beat>arrival.lastStep){arrival.lastStep=beat;if(arrival.onStep)arrival.onStep();}
      traveler.userData.legs.forEach(leg=>{
        const phase=stride*Math.PI*2+(leg.side<0?0:Math.PI);
        poseLeg(traveler,leg,new THREE.Vector3(leg.side*.10,.065+Math.max(0,Math.sin(phase))*.09,.035+Math.cos(phase)*.16));
      });
      traveler.userData.arms.forEach((arm,i)=>{arm.rotation.x=Math.sin(stride*Math.PI*2+i*Math.PI)*.12;});
      active=true;
      if(t===1){stand(traveler);traveler.rotation.y=.30;const resolve=arrival.resolve;arrival=null;resolve();}
    }
    if(!reduced.matches&&cast.length&&!motion&&!gesture&&!arrival) {
      // Idle micro-interactions: breathing, sway and blinking. Transform-only,
      // like everything else here. The DJ keeps its own dance while playing.
      const t=now*.001;
      cast.forEach((model,i)=>{
        const u=model.userData,s=t+i*1.7;
        u.torso.scale.y=1+Math.sin(s*2.1)*.018;
        u.head.position.y=2.22+Math.sin(s*2.1)*.02;
        u.head.rotation.x=u.restHeadX;u.head.rotation.y=0;
        u.head.rotation.z=Math.sin(s*.9)*.035;
        u.arms.forEach((arm,k)=>{arm.rotation.x=Math.sin(s*2.1+k*Math.PI)*.05;});
        const shut=(s%4.3)<.12;
        u.eyes.forEach(eye=>{eye.scale.y=shut?.006:.039;});
      });
      active=true;
    }
    if(reaction){
      const t=Math.min(1,(now-reaction.start)/280),wave=Math.sin(t*Math.PI),u=reaction.model.userData,pose=reaction.pose;
      const baseX=reaction.model===dj&&musicOn?u.head.rotation.x:u.restHeadX,baseZ=reaction.model===dj&&!musicOn?0:u.head.rotation.z;
      u.head.rotation.set(reaction.fromHead.x*(1-t)+baseX*t+pose.head[0]*wave,reaction.fromHead.y*(1-t)+pose.head[1]*wave,reaction.fromHead.z*(1-t)+baseZ*t+pose.head[2]*wave);
      u.arms.forEach((arm,i)=>{const base=reaction.model===dj&&!musicOn?0:arm.rotation.x;arm.rotation.x=reaction.fromArms[i]*(1-t)+base*t+pose.arms[i]*wave;});
      active=true;if(t===1)reaction=null;
    }
    if(cloudNudge){
      const t=Math.min(1,(now-cloudNudge.start)/280),offset=Math.sin(t*Math.PI);
      cloudNudge.model.position.lerpVectors(cloudNudge.from,cloudNudge.origin,t).addScaledVector(cloudNudge.direction,offset);
      active=true;if(t===1)cloudNudge=null;
    }
    if(doorNudge){
      const t=Math.min(1,(now-doorNudge.start)/280);
      doorNudge.leaf.rotation.y=doorNudge.from*(1-t)+Math.sin(t*Math.PI)*doorNudge.angle;
      active=true;if(t===1){doorNudge.leaf.rotation.y=0;doorNudge=null;}
    }
    if(sparkleStart!==null){
      const t=Math.min(1,(now-sparkleStart)/280);
      sparkleAngle=reduced.matches?sparkleVariant*Math.PI/8:sparkleFromAngle*(1-t)+sparkleVariant*Math.PI/8*t;
      railSparkle.quaternion.copy(camera.quaternion);railSparkle.rotateZ(sparkleAngle);
      railSparkle.scale.setScalar(reduced.matches?1:sparkleFromScale*(1-t)+(.7+Math.sin(t*Math.PI)*.5)*[1,.8,1.2][sparkleVariant]*t);
      sparkleMat.opacity=reduced.matches?1:(sparkleFromOpacity+(1-sparkleFromOpacity)*Math.sin(t*Math.PI))*(1-t);active=true;
      if(t===1){sparkleStart=null;railSparkle.visible=false;}
    }
    if(traveler?.userData.shadow&&!motion)traveler.userData.shadow.position.set(traveler.position.x,traveler.position.y+.004,traveler.position.z);
    // No per-frame DOM writes or layout reads. Idle scenes don't redraw.
    if(dirty||active) {renderer.render(scene,camera);dirty=false;frame++;}
  }
  renderer.setAnimationLoop(tick);
  const canvas=renderer.domElement;
  let drag=null,tapped=null;
  const poses=[{head:[-.12,0,0],arms:[0,-.65]},{head:[.04,.10,.10],arms:[-.70,0]},{head:[-.04,-.10,-.07],arms:[-.35,-.35]}];
  const headPoses=[[-.12,0,0],[.04,.10,.10],[-.04,-.10,-.07]],armWaves=[-.65,-.5,-.38];
  const cloudDirections=[new THREE.Vector3(.18,.08,0),new THREE.Vector3(-.16,.10,.05),new THREE.Vector3(.08,.05,-.14)];
  function tapVariant(object){object.userData.taps=(object.userData.taps||0)+1;return(object.userData.taps-1)%3;}
  function react(model){if(model&&!reduced.matches&&!motion&&!arrival){if(reaction?.model===dj&&model!==dj&&!musicOn)restPose(dj);const variant=tapVariant(model);let pose=poses[variant];if(model!==dj){let free=model.userData.bagSide!=null?(model.userData.bagSide>0?0:1):model.userData.index!=null?[0,1,0][model.userData.index%3]:variant%2;const wave=armWaves[variant];pose={head:headPoses[variant],arms:free===0?[wave,0]:[0,wave],free};}reaction={model,variant,pose,fromHead:model.userData.head.rotation.clone(),fromArms:model.userData.arms.map(arm=>arm.rotation.x),start:performance.now()};dirty=true;}}
  function pick(event){
    const bounds=canvas.getBoundingClientRect();
    pointer.set((event.clientX-bounds.left)/bounds.width*2-1,1-(event.clientY-bounds.top)/bounds.height*2);
    scene.updateMatrixWorld(true);raycaster.setFromCamera(pointer,camera);
    const hit=raycaster.intersectObjects(root.children,true)[0];
    let object=hit?.object;
    while(object&&!object.userData.action)object=object.parent;
    if(object?.userData.action==='rail'){
      object.userData.hitPoint??=new THREE.Vector3();object.userData.hitPoint.copy(hit.point);
    }
    return object;
  }
  canvas.addEventListener('pointerdown',event=>{
    if(event.button!==0||motion)return;
    tapped=null;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,lastX:event.clientX,lastY:event.clientY,moved:false};
    canvas.setPointerCapture(event.pointerId);canvas.style.cursor='grabbing';
  });
  canvas.addEventListener('pointermove',event=>{
    if(drag&&event.pointerId===drag.id){
      if(Math.hypot(event.clientX-drag.x,event.clientY-drag.y)>6)drag.moved=true;
      if(drag.moved){yaw-=(event.clientX-drag.lastX)*.006;pitch=Math.max(.18,Math.min(1.12,pitch+(event.clientY-drag.lastY)*.004));updateCamera();}
      drag.lastX=event.clientX;drag.lastY=event.clientY;
    }else canvas.style.cursor=pick(event)?'pointer':'grab';
  });
  canvas.addEventListener('pointerup',event=>{
    if(!drag||event.pointerId!==drag.id)return;
    const clicked=!drag.moved;drag=null;canvas.style.cursor='grab';
    if(canvas.hasPointerCapture(event.pointerId))canvas.releasePointerCapture(event.pointerId);
    if(!clicked)return;
    tapped=pick(event);
  });
  // Open dialogs on click, not pointerup: otherwise that same click light-dismisses them.
  canvas.addEventListener('click',()=>{
    const object=tapped;tapped=null;
    if(object?.userData.action==='dj'){react(dj);window.StairMusic?.toggle();}
    else if(object?.userData.action==='cloud'&&!reduced.matches){
      const from=object.position.clone(),origin=cloudNudge?.model===object?cloudNudge.origin:from.clone(),variant=tapVariant(object);
      if(cloudNudge&&cloudNudge.model!==object)cloudNudge.model.position.copy(cloudNudge.origin);
      cloudNudge={model:object,variant,from,origin,direction:cloudDirections[variant],start:performance.now()};dirty=true;
    }
    else if(object?.userData.action==='door'&&!reduced.matches){const variant=tapVariant(object);doorNudge={leaf:object.userData.leaf,variant,from:object.userData.leaf.rotation.y,angle:[-.14,.19,-.10][variant],start:performance.now()};dirty=true;}
    else if(object?.userData.action==='rail'){
      sparkleVariant=tapVariant(object);sparkleMat.color.set([0xfff5c0,0xffe4aa,0xfffaf0][sparkleVariant]);
      sparkleFromScale=railSparkle.visible?railSparkle.scale.x:.7*[1,.8,1.2][sparkleVariant];
      sparkleFromAngle=railSparkle.visible?sparkleAngle:sparkleVariant*Math.PI/8;
      sparkleFromOpacity=railSparkle.visible?sparkleMat.opacity:1;
      const offset=new THREE.Vector3(0,(camera.top-camera.bottom)*24/(host.clientHeight||innerHeight),0).applyQuaternion(camera.quaternion);
      railSparkle.position.copy(object.userData.hitPoint).add(offset);railSparkle.visible=true;sparkleStart=performance.now();sparkleMat.opacity=reduced.matches?1:sparkleFromOpacity;dirty=true;
    }
    else if(object?.userData.action==='bag'){react(traveler);window.StairBag?.open();}
    else if(object?.userData.action==='react')react(object);
    else if(object?.userData.action==='person'&&mode==='lobby'){
      const alreadySelected=object.userData.index===selected;
      if(!alreadySelected)document.querySelector(`[data-person="${object.userData.index}"]`)?.click();
      react(traveler);if(alreadySelected)window.StairBag?.open();
    }
  });
  canvas.addEventListener('pointercancel',()=>{drag=null;tapped=null;canvas.style.cursor='grab';});
  document.addEventListener('visibilitychange',()=>{dirty=true;});
  reduced.addEventListener('change',()=>{
    if(reduced.matches){
      skipClimb();skipArrival();gesture=null;reaction=null;
      cast.forEach(restPose);if(dj)restPose(dj);
      if(cloudNudge){cloudNudge.model.position.copy(cloudNudge.origin);cloudNudge=null;}
      if(doorNudge){doorNudge.leaf.rotation.y=0;doorNudge=null;}
      if(sparkleStart!==null){railSparkle.scale.setScalar(1);sparkleMat.opacity=1;}
    }
    dirty=true;
  });
  function project(object,y=1.4){const p=object.localToWorld(new THREE.Vector3(0,y,0)).project(camera);return{x:(p.x+1)*innerWidth/2,y:(1-p.y)*innerHeight/2};}
  function modelPose(model){return model?[...model.userData.head.rotation.toArray().slice(0,3),...model.userData.arms.map(arm=>arm.rotation.x)]:null;}
  window.StairWorld={lounge:(i,h)=>{host.style.background='';lounge(i,h||[]);},duel,gesture:playGesture,climb,skipClimb,arrive,skipArrival,ending,center(){yaw=.59;pitch=.42;updateCamera();},music(on){
    musicOn=on;dirty=true;
    if(!on&&dj){dj.rotation.set(0,0,0);if(reaction?.model!==dj){dj.userData.head.rotation.set(0,0,0);dj.userData.arms.forEach(arm=>arm.rotation.x=0);}}
  },stats:()=>({drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,frames:frame,mirrored:root.scale.x<0,scenery:root.children.length,yaw,pitch,
    dj:djGroup?project(djGroup):null,djPose:dj?[dj.rotation.z,dj.userData.head.rotation.z,dj.userData.arms[0].rotation.x]:null,djReactionPose:modelPose(dj),
    bag:traveler?.userData.bag?project(traveler.userData.bag,0):null,traveler:traveler?project(traveler):null,rival:rival?project(rival):null,reaction:!!reaction,reactionVariant:reaction?.variant??null,travelerPose:modelPose(traveler),rivalPose:modelPose(rival),
    travelerPosition:traveler?.position.toArray()??null,shadowPosition:traveler?.userData.shadow?.position.toArray()??null,shadowVisible:!!traveler?.userData.shadow?.visible,climbing:!!motion,arriving:!!arrival,
    clouds:root.children.filter(o=>o.userData.action==='cloud').map(o=>({...project(o,0),position:o.position.toArray()})),cloudReaction:!!cloudNudge,
    fixedClouds:root.children.filter(o=>o.userData.cloud&&!o.userData.action).map(o=>({...project(o,0),position:o.position.toArray()})),door:root.children.find(o=>o.userData.action==='door')?project(root.children.find(o=>o.userData.action==='door'),1.5):null,doorReaction:!!doorNudge,
    doorLeafYaw:root.children.find(o=>o.userData.action==='door')?.userData.leaf.rotation.y??null,doorFrameYaw:root.children.find(o=>o.userData.action==='door')?.rotation.y??null,
    rails:root.children.filter(o=>o.userData.action==='rail').map(o=>project(o,0)),sparkle:railSparkle.visible,sparklePosition:railSparkle.visible?project(railSparkle,0):null,sparkleScale:railSparkle.scale.x,sparkleAngle,sparkleColor:sparkleMat.color.getHex(),sparkleOpacity:sparkleMat.opacity,sparkleVariant,cloudVariant:cloudNudge?.variant??null,doorVariant:doorNudge?.variant??null,
    characters:root.children.filter(o=>o.userData.action==='person').map(o=>({index:o.userData.index,...project(o)})),rivalProfile:rival?.userData.profile})};
})();
