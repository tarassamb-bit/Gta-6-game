import {discoveryKey,activeSlot} from './saves.js'
import * as T from 'three'
import {Batch,STONE,GLASS,PAINT,WOOD,CHROME,FACADE,LIGHT,LIT,GLOW} from './geo.js'
import {solid,height} from './world.js'
import {PI,TAU,sin,cos,max,min,hypot,smooth,clamp,tint,abs,rng} from './math.js'

const gold=0xffc72b,orange=0xfd7122,teal=0x218687,black=0x141d2a,red=0xe03c36,milk=0xffedcd
const colors=[0xff5d68,0x68fffa,0xffd747,0x5d9bff,0xe472ff]
const key='costa-azul.discoveries.v1'

function crate(world,egg,h){
  const b=new Batch().at(egg.x,egg.y,egg.z,egg.a)
  if(egg.key==='toy'){
    // A low display plinth leaves the central walk clear.
    b.pole(0,0,0,.604,.12,0xd1b38c,16,.581,STONE)
    b.pole(0,.119,0,.497,h-.235,0xf6e0bf,16,.411,STONE)
    b.pole(0,h-.121,0,.567,.083,0x236266,20)
    b.pole(0,h-.04,0,.59,.041,0xe8b266,20)
    b.box(0,.421,.439,.602,.22,.07,0x224849)
    world.label(b,0,.421,.479,.505,.127,'V E L A',milk,'thin')
    world.addDetail(b,egg.x,egg.z,112)
    solid(egg.x,egg.z,1.21,1.21,egg.y-.32,h+.32,0,true)
    return
  }
  b.box(0,h/2-.117,0,1.14,h+.236,.84,0xa4673f,WOOD)
  for(const s of [-1,1]){
    b.box(s*.447,h*.5,0,.074,h,.926,0x594334)
    b.box(s*.447,h,0,.079,.041,.904,0x655343)
    b.box(0,h-.038,s*.44,1.15,.082,.062,0xd78f55)
    b.box(0,h*.131,s*.44,1.15,.082,.062,0xd78f55)
  }
  world.addDetail(b,egg.x,egg.z,112)
  solid(egg.x,egg.z,1.167,.927,egg.y-.32,h+.32,egg.a)
}
function duck(b){
  b.oval(0,.239,-.062,.336,.289,.471,gold,2,true,PAINT)
  b.oval(0,.582,.19,.276,.261,.271,gold,2,true,PAINT)
  b.oval(0,.487,.449,.163,.052,.149,orange,1,true,PAINT)
  b.oval(0,.464,.463,.137,.039,.127,red,1,true)
  b.oval(0,.408,-.418,.149,.152,.184,gold,1,true)
  for(const s of [-1,1]){
    b.oval(s*.279,.281,-.06,.105,.156,.321,0xffad27,1,true,PAINT)
    b.oval(s*.132,.62,.416,.125,.09,.053,black,1,true,GLASS)
    b.rod([s*.079,.6,.474],[s*.121,.67,.469],.011,milk,4)
  }
  b.box(0,.669,.431,.543,.043,.039,black)
  b.pole(0,.774,.18,.226,.069,black,16)
  b.pole(0,.837,.18,.229,.092,milk,16,.241)
  b.oval(0,.799,.379,.223,.026,.148,black,1,true)
  b.oval(0,.868,.427,.042,.053,.021,gold,1,true)
}
function radio(b,stereo){
  const c=stereo?teal:0x995033
  b.box(0,.294,0,1.019,.564,.369,c)
  b.box(0,.297,.183,.96,.512,.045,black)
  b.box(0,.688,0,.579,.039,.066,black)
  for(const s of [-1,1]){
    b.box(.27*s,.621,0,.038,.151,.067,black)
    b.rod([s*.319,.274,.208],[s*.319,.274,.23],.147,milk,14,.147,0,true)
    b.rod([s*.319,.274,.232],[s*.319,.274,.242],.124,black,14,.124,0,true)
    b.oval(s*.319,.274,.246,.042,.042,.022,teal,1,true)
    b.oval(s*.093,.156,.223,.05,.05,.029,milk,1,true)
    b.rod([s*.387,.566,-.07],[s*.71,.965,-.084],.012,black,5)
  }
  b.box(0,.368,.22,.266,.128,.019,stereo?0x4abde9:0x59ff92,LIGHT)
  for(let i=0;i<6;i++)b.box(.04*i-.1,.371,.235,.011,.081,.017,black)
}
function nightScope(b){
  for(let i=0;i<3;i++){
    const u=sin(TAU*i/3),v=cos(TAU*i/3)
    b.rod([u*.444,0,v*.444],[0,1.166,0],.047,black,6)
  }
  b.rod([0,1.27,.383],[0,1.569,-.476],.164,teal,14,.203,0,true)
  b.rod([0,1.57,-.476],[0,1.613,-.576],.223,gold,14,.223,0,true)
  b.rod([0,1.27,.386],[0,1.218,.573],.113,black,14,.09,0,true)
  b.oval(0,1.628,-.582,.187,.167,.089,0x438eb3,1,true,GLASS)
}
function saucer(world){
  const b=new Batch()
  b.rings([[-.611,1.07],[-.186,2.411],[0,2.57],[.21,2.218],[.334,1.509]],0x787589,CHROME,32)
  b.rings([[0,2.61],[.085,2.61]],0x4cfde8,GLOW,32)
  b.oval(0,.364,0,1.473,.941,1.461,0x50cdec,2,true,GLASS)
  b.oval(0,-.55,0,.916,.349,.916,0x63ffe1,1,true,GLOW)
  for(let i=0;i<16;i++)b.oval(2.34*sin(i*TAU/16),-.163,2.34*cos(i*TAU/16),.093,.101,.093,colors[i%5],0,true,GLOW)
  const m=world.add(b,false)
  const beam=new T.Mesh(new T.ConeGeometry(1.86,7,24,1,true),new T.MeshBasicMaterial({toneMapped:false,color:0x3cfff6,transparent:true,opacity:.145,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}))
  beam.position.y=-3.9;m.add(beam)
  return m
}
function fireworks(world){
  const pos=[],tints=[],r=rng(814),bursts=13,count=112
  for(let i=0;i<bursts;i++)for(let j=0;j<count;j++){
    const t=j/count,v=t*2-1,w=Math.sqrt(1-v*v),a=2.4*j,m=r(.37,1.34)
    pos.push(w*sin(a)*m,v*m,w*cos(a)*m)
    const col=j%6===0?milk:colors[i%5]
    tints.push((col>>16)/255,(col>>8&255)/255,(col&255)/255)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('pigment',new T.Float32BufferAttribute(tints,3))
  const u={life:{value:0}}
  const stars=new T.Points(geo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:u,blending:T.AdditiveBlending,
    vertexShader:`attribute vec3 pigment;varying vec3 col;varying float alpha;uniform float life;
    void main(){
      float i=floor(float(gl_VertexID)/112.);
      float age=life-i*1.04;
      float t=clamp(age,0.,2.46);
      vec3 center=vec3(sin(i*6.92)*27.,12.+sin(i*5.31)*8.,-41.-cos(i*3.4)*14.);
      center.y+=min(age,0.)*25.;
      center+=position*9.67*(1.-exp(-t*1.91));
      center.y-=t*t*2.7;
      vec4 mv=modelViewMatrix*vec4(center,1.);
      gl_Position=projectionMatrix*mv;
      gl_PointSize=clamp(215./max(2.,-mv.z),2.,11.);
      col=pigment;
      alpha=step(-.8,age)*(1.-smoothstep(.76,2.455,t))*(.87+.13*sin(age*12.+position.x*5.));
    }`,
    fragmentShader:`varying vec3 col;varying float alpha;void main(){
      float d=length(gl_PointCoord-.5)*2.;
      gl_FragColor=vec4(col+vec3(.77)*(1.-smoothstep(0.,.31,d)),alpha*(1.-smoothstep(.09,1.,d)));
    }`
  }))
  stars.frustumCulled=false;world.scene.add(stars)
  return {stars,u}
}

export function islandSecrets(world,game){
  // Each save slot keeps its own discoveries.
  const key=discoveryKey(activeSlot())
  let saved={}
  try{saved=JSON.parse(localStorage.getItem(key))||{}}catch{}
  const entries=[
    ['skipper','Captain Quack','Squeeze the duck',108.55,138,-2.62,'A tiny captain has his own corner at the far end of Sol Pier.'],
    ['signal','Visitors from above','Tune the radio',-179.23,-574.31,2.65,'The radio on the summit deck sometimes picks up a very strange station.'],
    ['tape','La Fiesta','Play the cassette',-204,-447.42,0,'If the bells in Pinar Alto go quiet, try the other side of the tower.'],
    ['stars','A sky full of color','Watch the sky',535,26,2.43,'There’s a funny old telescope west of the lighthouse. It works even in daylight.'],
    ['toy','Sunday drive','Wind up the Vela',-122.14,9.21,0,'Someone left a very small sports car by the fountain in Plaza Central.']
  ].map(([key,title,prompt,x,z,a,hint])=>({key,title,prompt,x,z,a,hint,y:height(x,z),found:saved[key]===true,trigger:-100}))
  const hero=game.cars[0].mesh
  const paint=hero.geometry.attributes.pigment,original=paint.array.slice(),k=hero.geometry.attributes.surface
  const ufo=saucer(world),{stars,u}=fireworks(world)
  const completed=()=>entries.every(e=>e.found)
  function applyPaint(){
    const useGold=saved.gold&&completed()
    for(let i=0;i<paint.count;i++){
      const n=i*3,R=original[n]
      if(k.getZ(i)!==PAINT||R<103||R<original[n+1]*3)continue
      paint.array[n]=useGold?min(255,R*1.092):R
      paint.array[n+1]=useGold?R*.726:original[n+1]
      paint.array[n+2]=useGold?R*.172:original[n+2]
    }
    paint.needsUpdate=true
  }
  function persist(){
    try{localStorage.setItem(key,JSON.stringify(saved))}catch{}
  }
  if(completed())applyPaint()
  for(const egg of entries){
    const b=new Batch()
    const offset=egg.key==='stars'?0:.86
    if(offset)crate(world,egg,offset)
    if(egg.key==='skipper')duck(b)
    else if(egg.key==='stars'){
      nightScope(b)
      solid(egg.x,egg.z,.91,.91,egg.y-.17,1.81,0,true)
    }else if(egg.key==='toy'){
      // An independent paint buffer keeps the miniature red after unlocking gold.
      const toy=hero.clone()
      toy.geometry=hero.geometry.clone()
      toy.scale.setScalar(.212);world.scene.add(toy)
      egg.model=toy
    }else radio(b,egg.key==='tape')
    if(!egg.model)egg.model=world.add(b,false)
    const m=egg.model
    egg.baseline=egg.y+offset+.031
    m.position.set(egg.x,egg.baseline,egg.z);m.rotation.y=egg.a
    const gem=new Batch()
    for(let i=0;i<4;i++){
      const point=j=>[.105*sin(j*PI/2),0,.105*cos(j*PI/2)]
      gem.tri(point(i),point(i+1),[0,.175,0],gold,GLOW)
      gem.tri(point(i+1),point(i),[0,-.175,0],milk,LIT)
    }
    egg.star=world.add(gem,false)
  }
  game.secrets=entries
  game.gold=()=>saved.gold===true&&completed()
  game.paint=on=>{if(completed()){saved.gold=on;applyPaint();persist()}}
  game.hint=q=>{
    const missed=entries.filter(e=>!e.found)
    if(!missed.length||q.visits%2||q.id%5===0)return null
    const nearest=missed.sort((a,b)=>hypot(q.x-a.x,q.z-a.z)-hypot(q.x-b.x,q.z-b.z))[0]
    return nearest.hint
  }
  game.discover=egg=>{
    const p=game.p
    egg.trigger=game.time
    egg.angle=game.camera.yaw
    egg.center={x:p.x,y:p.y,z:p.z}
    game.speech=null
    if(egg.key==='tape')game.festival={x:egg.x,z:egg.z,end:game.time+11.5}
    if(!egg.found){
      egg.found=true;saved[egg.key]=true
      game.say(egg.title+'   ·   '+entries.filter(e=>e.found).length+' / '+entries.length+' secrets')
      if(completed()){
        saved.gold=true;applyPaint()
        game.say('All five found   ·   Golden Vela unlocked')
      }
      persist()
    }else game.say(egg.title)
    game.chime=egg.key
    game.toastTime=3.35
  }
  return ()=>{
    game.secret=null
    const p=game.car||game.p
    for(const egg of entries){
      const d=hypot(p.x-egg.x,p.z-egg.z),t=game.time-egg.trigger,a=egg.angle||0
      const m=egg.model
      if(!game.car&&d<2.78&&abs(egg.y-p.y)<1.9&&p.grounded&&t>1.65)game.secret=egg
      m.visible=d<86
      egg.star.visible=d<16&&!egg.found
      egg.star.position.set(egg.x,egg.y+2.01+sin(game.time*2.7)*.127,egg.z)
      egg.star.rotation.y=game.time*1.93
      if(egg.key==='skipper'){
        m.position.y=egg.baseline+.038*sin(game.time*3.1)+max(0,sin(t*7.9))*.73*(1-smooth(1.7,3.8,t))
        m.rotation.y=egg.a+.23*sin(game.time*1.24)+TAU*smooth(0,1.78,t)
      }else if(egg.key==='toy'){
        m.rotation.y=PI/2+game.time*.4+6*TAU*smooth(0,7,t)
        m.position.y=egg.baseline+.826*smooth(0,1,t)*(1-smooth(6,7,t))
        m.rotation.z=.25*sin(3*t)*(1-smooth(5,7,t))
      }else if(egg.key==='signal'){
        ufo.visible=t<16
        const departure=1-smooth(0,2.8,t)+smooth(12,16,t)
        const side=sin(t*.72)*5+departure*29
        ufo.position.set(egg.x-16*sin(a)+side*cos(a),egg.y+4.77+departure*14+sin(t*2)*.43,egg.z-16*cos(a)-side*sin(a))
        ufo.rotation.set(.103*sin(t),t*1.1,.14*cos(1.6*t))
      }else if(egg.key==='stars'){
        stars.visible=t<16
        u.life.value=t-.8
        stars.position.set(egg.x,egg.y,egg.z);stars.rotation.y=a
      }
    }
    if(game.festival?.end<game.time)game.festival=null
  }
}
