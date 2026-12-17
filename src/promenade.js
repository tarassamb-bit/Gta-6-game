import {breakable} from './damage.js'
import * as T from 'three'
import {Batch,FACADE,WOOD,LIT,GLASS,CHROME,LIGHT} from './geo.js'
import {PI,TAU,sin,cos,rng,mix,tint} from './math.js'
import {solid,terrain} from './world.js'
import {garden} from './botanical.js'

const ground=4.163,brass=0xb08654,ivory=0xffefcf,teak=0x9a5c35,ink=0x302b29

function blackboard(){
  const el=document.createElement('canvas');el.width=460;el.height=700
  const g=el.getContext('2d')
  g.textAlign='center'
  function write(txt,y,style,color=ivory){
    g.font=style;g.fillStyle='#'+color.toString(16);g.fillText(txt,230,y,401)
  }
  write('Marea',126,'112px Yellowtail',0xffd98f)
  write('C A F É   D E L   M A R',180,'600 23px Outfit')
  g.strokeStyle='#e3bc76';g.lineWidth=3
  for(const y of [216,552]){
    g.beginPath();g.moveTo(47,y);g.lineTo(410,y);g.stroke()
  }
  write('COFFEE   ·   TOSTADAS',283,'600 31px Outfit')
  write('Fresh lemonade',388,'60px Yellowtail',0xb7e6bd)
  write('Orange juice',461,'66px Yellowtail',0xffce84)
  write('O P E N   D A I L Y',618,'600 23px Outfit')
  write('8 am    —    7 pm',665,'28px Outfit')
  const map=new T.CanvasTexture(el)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return new T.Mesh(new T.PlaneGeometry(.728,1.08),new T.MeshStandardMaterial({
    map,transparent:true,alphaTest:.16,depthWrite:false,roughness:.985,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2
  }))
}

function coffee(b,x,z,a){
  b.at(x,ground+.733,z,a)
  for(const s of [-1,1]){
    const x=s*.112,z=s*.169
    b.pole(x,.001,z,.094,.013,ivory,16,.103)
    b.pole(x,.014,z,.038,.071,s>0?0xd3844c:ivory,16,.051)
    b.pole(x,.085,z,.045,.002,0x542a16,16)
    b.oval(x+.061,.054,z,.021,.022,.009,ivory,1,true)
  }
  b.box(.017,.002,.001,.107,.002,.152,0xedc482)
  b.box(.017,.004,.001,.093,.003,.138,0xffefd7)
  for(let i=0;i<6;i++)b.flat(.017,.006,.02-i*.012,.065,.003,0x43332a)
}

// Sector seams, catenary fabric edge, overhanging valance and underside ribs.
export function parasol(b,x,z,h,r,cloth,rotation,y=ground){
  b.at(x,y,z,rotation)
  const n=12,ray=(a,l,y)=>[l*sin(a),h+y,l*cos(a)]
  b.pole(0,0,0,.308,.085,ink,18,.27)
  b.pole(0,.085,0,.041,h+.508,teak,10,.031,WOOD)
  b.pole(0,h-.309,0,.082,.132,brass,12)
  b.pole(0,h+.421,0,.081,.11,ivory,16,.055)
  b.oval(0,h+.561,0,.054,.072,.054,brass,1,true)
  for(let i=0;i<n;i++){
    const a=TAU*i/n
    b.rod(ray(a,.017,.427),ray(a,r*.991,-.034),.018,teak,6,.013)
    b.rod(ray(a,.027,-.224),ray(a,r*.51,.17),.014,brass,5)
    // A small opening at the top supports the vented crown.
    for(let j=0;j<6;j++){
      const point=(k,l,t)=>ray((i+k/6)*TAU/n,r*l*(1-.025*sin(PI*k/6)),t-.037*l*sin(PI*k/6))
      const face=(l1,l2,y1,y2,c)=>b.quad(point(j,l1,y1),point(j,l2,y2),point(j+1,l2,y2),point(j+1,l1,y1),c,26)
      const col=i%2?ivory:cloth
      face(.066,.298,.492,.368,col)
      face(.238,.624,.336,.137,col)
      face(.624,1,.137,0,col)
      face(.997,1,-.005,-.123,col)
      face(1,1,-.123,-.141,0xffdfa9)
      if(j%2===0)b.rod(point(j,.996,-.137),point(j,1,-.192),.0077,ivory,4,.011)
    }
  }
}

function strand(b,A,B,drop,n,offset,lights){
  let last=A
  for(let i=1;i<=n*2;i++){
    const t=i/(2*n),x=mix(A[0],B[0],t),z=mix(A[2],B[2],t)
    const y=mix(A[1],B[1],t)-4*drop*t*(1-t)
    const next=[x,y,z]
    b.rod(last,next,.009,ink,3)
    if(i%2){
      const size=.083+.043*sin(i*7.31+offset)
      b.pole(x,y-size,z,.022,size,ink,5,.013)
      b.oval(x,y-size-.037,z,.049,.063,.049,0xffc06d,1,true,LIGHT)
      lights.push(b.point(x,y-size-.037,z))
    }
    last=next
  }
}

function edge(world,b){
  // Low garden walls leave an opening between the tables and the bench
  // for the pedestrian route onto the sand.
  b.at(0,ground,0)
  const r=rng(2789)
  for(const [x,z,len] of [[13.97,241.99,4.104],[13.88,247.86,3.98],[13.83,230.45,3.7]]){
    b.at(x,ground,z)
    b.box(0,.224,0,.787,.455,len,0xb8a084,FACADE,0x776451)
    for(const s of [-1,1]){
      b.box(s*.36,.478,0,.153,.083,len+.053,0xeddfc9,FACADE)
      b.box(0,.478,s*(len*.5-.064),.646,.087,.148,ivory,FACADE)
    }
    for(let i=0;i<5;i++){
      b.box(-.417,.133+i*.067,0,.046,.054,len-.154,tint(teak,r(.78,1.3)),WOOD)
    }
    b.box(0,.444,0,.64,.04,len-.05,0x463523)
    solid(x,z,.843,len+.04,ground,.609)
    for(let i=-2;i<=2;i++){
      garden(b,x,ground+.482,z+i*.756,Math.floor(r(1,100000)),r(.369,.549),i%2===0)
      world.patches.push([x,z+i*.787,1.87,2.38])
    }
  }
  b.at(0,ground,0)
  const anchors=[[13.91,3.65,246.19],[13.92,4.27,239.897],[13.91,3.739,231.71],[13.94,3.87,224.36]]
  for(const [i,[x,h,z]] of anchors.entries()){
    const first=b.p.length,lightStart=world.festoons.length
    b.pole(x,0,z,.051,h,0x594335,9,.036)
    b.pole(x,h-.16,z,.051,.23,brass,9)
    b.oval(x,h+.092,z,.057,.058,.057,brass,1,true)
    const post=solid(x,z,.127,.127,ground,h,0,true)
    if(i)strand(b,anchors[i-1],anchors[i],.69,9,i,world.festoons)
    const lights=world.festoons.slice(lightStart)
    breakable(b,first,post,[x,ground,z],3,{onBreak(){
      for(const light of lights)light.off=true
      if(i===1)world.dropCable()
      world.lightsChanged=true
    }})
  }
  const cable=new Batch().at(0,ground,0)
  strand(cable,[6.45,3.308,236.2],anchors[1],.599,10,5,world.festoons)
  const span=world.add(cable)
  world.dropCable=()=>{span.visible=false;for(const light of world.festoons.slice(-10))light.off=true}
}

export function cafeMenus(pivots,props){
  const menu=blackboard()
  for(const [name,x,z,a,,,,,scale=1] of props){
    if(name==='standing_chalkboard_01'){
      const root=new T.Group()
      root.position.set(x,ground,z);root.rotation.y=a;root.scale.setScalar(scale)
      for(const s of [-1,1]){
        const face=menu.clone()
        face.position.set(0,.879,.186*s)
        face.rotation.set(-.209,s>0?0:PI,0,'YXZ')
        face.receiveShadow=true
        root.add(face)
      }
      const pivot=pivots.get(x+','+z)
      root.position.sub(pivot.position);pivot.add(root)
    }
  }
}

export function promenade(world,props){
  const b=new Batch()
  for(const [name,x,z,a] of props){
    if(name==='outdoor_table_chair_set_01'){
      const cups=new Batch()
      coffee(cups,x-.072,z+.035,a)
      const pivot=world.streetProps.get(x+','+z)
      const mesh=cups.mesh(world.mat)
      mesh.position.sub(pivot.position);pivot.add(mesh)
    }
  }
  for(const [x,z,h,r,c,a] of [[13.114,235.326,2.143,1.212,0xd58449,-.13],[13.139,237.891,2.106,1.231,0xd58449,.24]]){
    const first=b.p.length
    parasol(b,x,z,h,r,c,a)
    breakable(b,first,solid(x,z,.112,.112,ground,2.382,0,true),[x,ground,z],1.7)
  }
  edge(world,b)
  streetWear(b)
  world.addDetail(b,8,238,77)
}

// Narrow cast-iron inlets follow the kerb. Raised edges catch the sidelight.
function gutter(b,x,z){
  const iron=0x343137
  b.at(x,4.016,z)
  b.flat(0,0,0,.386,.912,0x18181b)
  for(const s of [-1,1]){
    b.box(s*.186,.006,0,.018,.016,.931,iron)
    b.box(0,.006,s*.461,.391,.016,.022,iron)
    b.box(s*.09,.005,0,.021,.01,.936,iron)
  }
  for(let i=0;i<16;i++){
    const a=i*.056-.421
    b.box(0,.006,a,.361,.013,.024,0x595049)
    b.flat(0,.014,a+.011,.354,.003,0xa69a89)
  }
  for(const x of [-.155,.155])for(const z of [-.429,.429])
    b.pole(x,.011,z,.013,.009,0x867a6b,6)
}
function streetWear(b){
  const r=rng(317)
  for(const s of [-1,1])for(const z of [213,226.14,238.61,246.89,262.35])gutter(b,5.789*s,z)
  // Vary the length of the edge stones as they meet a drain or a tree.
  for(const x of [-6.15,6.17]){
    let z=206
    b.at(x,x>0?4.175:4.152,z)
    while(z<270){
      z+=r(1.09,2.073)
      b.flat(0,0,z-206,.322,.012,0x665d54)
    }
  }
  const shade=[0x8e592d,0xc59843,0x9f7535,0xb59054,0x716035,0x796c36]
  for(let i=0;i<114;i++){
    const far=i%3===0,edge=i%2===0,road=i%4===0
    const x=road?r(5.665,5.961):edge?r(6.39,7.56):r(11,14)
    const z=(far?233:245)+r(-4.623,4.775)
    const h=road?4.014:4.169
    b.at(x,h,z,r(0,TAU),r(.51,1.281))
    const color=r.pick(shade),w=r(.018,.034),l=r(.046,.089)
    b.flat(0,.001,0,w*1.52,l*1.35,0x5d523a)
    b.tri([0,.007,-l],[0,.016,l],[-w,.004,.014],color)
    b.tri([0,.016,l],[0,.007,-l],[w,.005,.017],tint(color,.813))
    if(i%3===1)b.rod([0,.009,-l],[0,.012,-l-.03],.002,0x5e4d32,3)
  }
}
