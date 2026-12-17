import * as T from 'three'
import {Batch,GLASS,PAINT,LIGHT,CHROME} from './geo.js'
import {bodywork} from './damage.js'
import {PI,TAU,sin,cos,min,max,abs,mix,clamp,damp,tint} from './math.js'

// A single café-racer parked along Ocean Drive. It uses the same vehicle
// simulation as the cars, with its own silhouette, lean, rider and stand.
const FRONT_R=.335,REAR_R=.325,FRONT_Z=-.79,REAR_Z=.74
const HEAD_Y=.90,HEAD_Z=-.50
const teal=0x1b716a,tealDark=0x124d49,cream=0xefe4cc,tan=0x9a6339,tanDark=0x6d4426
const frame=0x1b1d21,alloy=0x9aa2a7,chrome=0xd2d8dc,steel=0x5c646b
const rubber=0x17181c,tread=0x0f1014,whitewall=0xe7e0ce,glass=0x162530

function tyre(b,r,brake){
  const N=28, P=(a,x,rf)=>[x,rf*r*cos(a),rf*r*sin(a)]
  const sidewall=rubber
  // Tyre walls with a thin whitewall ring, then the rounded tread band.
  const bands=[
    [.036,.68,.056,.75,sidewall],
    [.056,.75,.069,.82,whitewall],
    [.069,.82,.075,.89,rubber],
    [.075,.89,.066,.965,rubber],
    [.066,.965,.062,.998,sidewall]
  ]
  for(let i=0;i<N;i++){
    const a=TAU*i/N,c=TAU*(i+1)/N
    for(const s of [-1,1])for(const [x0,f0,x1,f1,col] of bands)
      b.quad(P(a,s*x0,f0),P(c,s*x0,f0),P(c,s*x1,f1),P(a,s*x1,f1),col)
    b.quad(P(a,-.062,1),P(c,-.062,1),P(c,.062,1),P(a,.062,1),tread)
  }
  // Polished rim lip.
  for(let i=0;i<N;i++){
    const a=TAU*i/N,c=TAU*(i+1)/N
    b.quad(P(a,-.052,.69),P(c,-.052,.69),P(c,.052,.69),P(a,.052,.69),chrome,CHROME)
    for(const s of [-1,1]){
      const x=s*.05
      b.quad(P(a,x,.69),P(c,x,.69),P(c,x,.605),P(a,x,.605),chrome,CHROME)
    }
  }
  // Cross-laced spokes, hub and axle.
  for(const s of [-1,1]){
    for(let i=0;i<12;i++){
      const ah=TAU*i/12+s*.19, ar=ah+(i%2?.24:-.24)
      b.rod([s*.038,.115*r*cos(ah),.115*r*sin(ah)],[s*.018,.612*r*cos(ar),.612*r*sin(ar)],.0052,chrome,4,.0052,CHROME)
    }
    b.rod([s*.058,0,0],[s*.105,0,0],r*.062,steel,10,r*.062,CHROME,true)
  }
  b.rod([-.058,0,0],[.058,0,0],r*.15,0x707880,12,r*.15,CHROME,true)
  b.rod([-.11,0,0],[.11,0,0],r*.042,steel,8,r*.042,CHROME,true)
  if(brake){
    // Front brake disc and caliper.
    const x=-.086
    for(let i=0;i<N;i++){
      const a=TAU*i/N,c=TAU*(i+1)/N
      b.quad([x,.43*r*cos(a),.43*r*sin(a)],[x,.43*r*cos(c),.43*r*sin(c)],[x,.27*r*cos(c),.27*r*sin(c)],[x,.27*r*cos(a),.27*r*sin(a)],0xb7bfc5,CHROME)
    }
    b.box(-.105,.36*r,.10*r,.04,.12,.075,0x23262b)
  }else{
    // Rear sprocket behind the chain guard.
    const x=-.092
    for(let i=0;i<N;i++){
      const a=TAU*i/N,c=TAU*(i+1)/N
      b.quad([x,.40*r*cos(a),.40*r*sin(a)],[x,.40*r*cos(c),.40*r*sin(c)],[x,.21*r*cos(c),.21*r*sin(c)],[x,.21*r*cos(a),.21*r*sin(a)],0x4d545b)
    }
  }
}

function wheel(world,r,brake){
  const b=new Batch();tyre(b,r,brake)
  return b.mesh(world.mat)
}

// A crowned mudguard over part of the wheel.
function fender(b,cy,cz,R,halfW,t0,t1,color,stripe){
  const n=14
  const strip=(ta,tb,w,rad,col)=>{
    const pa=[-w,cy+sin(ta)*rad,cz+cos(ta)*rad],pb=[-w,cy+sin(tb)*rad,cz+cos(tb)*rad]
    const pc=[w,cy+sin(tb)*rad,cz+cos(tb)*rad],pd=[w,cy+sin(ta)*rad,cz+cos(ta)*rad]
    b.quad(pa,pb,pc,pd,col,PAINT)
  }
  for(let i=0;i<n;i++){
    const ta=mix(t0,t1,i/n),tb=mix(t0,t1,(i+1)/n)
    strip(ta,tb,halfW,R-.012,color)
    strip(ta,tb,halfW*.34,R-.004,stripe)
  }
}

function tank(b,label){
  const N=16
  const rows=[
    [-.36,.045,.80,.045],[-.30,.11,.785,.085],[-.20,.155,.785,.108],
    [-.04,.176,.79,.116],[.10,.158,.79,.104],[.20,.112,.775,.075],[.28,.066,.77,.04]
  ]
  let prev
  for(const [z,hw,cy,hh] of rows){
    const ring=[]
    for(let j=0;j<N;j++){
      const a=TAU*j/N
      ring.push([cos(a)*hw,cy+sin(a)*hh,z])
    }
    if(prev){
      for(let j=0;j<N;j++){
        const mid=((j+.5)/N)*TAU
        const col=sin(mid)>.9?cream:teal
        b.quad(prev[j],prev[(j+1)%N],ring[(j+1)%N],ring[j],col,PAINT)
      }
    }
    prev=ring
  }
  for(const [z,hw,cy,hh,dir] of [[rows[0][0],rows[0][1],rows[0][2],rows[0][3],-1],[rows.at(-1)[0],rows.at(-1)[1],rows.at(-1)[2],rows.at(-1)[3],1]]){
    const c=[0,cy,z]
    for(let j=0;j<N;j++){
      const a=TAU*j/N,c2=TAU*(j+1)/N
      const p=[cos(a)*hw,cy+sin(a)*hh,z],q=[cos(c2)*hw,cy+sin(c2)*hh,z]
      if(dir<0)b.tri(c,q,p,teal,PAINT);else b.tri(c,p,q,teal,PAINT)
    }
  }
  // Chrome filler cap, knee-pad badges and lettering.
  b.rod([0,.90,-.04],[0,.922,-.04],.038,chrome,12,.033,CHROME,true)
  for(const s of [-1,1]){
    b.oval(s*.177,.80,-.01,.014,.060,.100,cream,1,false,PAINT)
    if(label){
      b.at(s*.192,.80,-.01,s*PI/2)
      label(b,0,0,0,.155,.045,'COSTA',tealDark)
      b.at(0,0,0)
    }
  }
}

function engine(b){
  // Crankcase, primary cover and a finned V-twin.
  b.box(0,.465,.03,.30,.23,.42,0x2c3034)
  for(const s of [-1,1]){
    b.oval(s*.158,.45,.06,.032,.095,.165,alloy,1,true,0)
    b.oval(s*.173,.45,.04,.018,.058,.062,chrome,1,true,CHROME)
    for(let i=0;i<4;i++)b.rod([s*.172,.40+i*.033,-.075],[s*.18,.40+i*.033,-.075],.012,steel,8)
  }
  const cyl=(base,tip)=>{
    const d=[tip[0]-base[0],tip[1]-base[1],tip[2]-base[2]]
    const at=t=>[base[0]+d[0]*t,base[1]+d[1]*t,base[2]+d[2]*t]
    b.rod(base,tip,.074,alloy,12,.074,0,true)
    for(let i=0;i<6;i++){
      const t=.14+i*.125
      b.rod(at(t),at(t+.048),.091,0x2b2e33,12,.088)
    }
    b.box(tip[0],tip[1]+.012,tip[2],.13,.035,.10,0x3a3e43)
  }
  cyl([0,.52,-.02],[0,.73,-.18])
  cyl([0,.52,.08],[0,.74,.20])
  b.oval(0,.55,-.01,.075,.055,.11,steel,1,true,0)
  // Twin exhausts sweeping down both flanks into chrome megaphones.
  for(const s of [-1,1]){
    const pipe=[[s*.075,.61,s<0?-.16:.17],[s*.155,.50,s<0?-.17:.18],[s*.185,.34,s<0?-.10:.12],[s*.195,.245,.22],[s*.205,.235,.55]]
    for(let i=1;i<pipe.length;i++)b.rod(pipe[i-1],pipe[i],.036,chrome,10,.036,CHROME,true)
    b.rod([s*.205,.24,.55],[s*.215,.25,.99],.052,chrome,12,.062,CHROME,true)
    b.rod([s*.215,.25,.95],[s*.215,.252,1.025],.058,0x2a2d31,12,.052,0,true)
    b.rod([s*.208,.24,.60],[s*.212,.245,.80],.059,0x30353a,10,.063)
    b.oval(s*.215,.25,1.03,.046,.046,.012,0x0b0c0e,1,false,0)
  }
  // Footpegs, shifter and brake pedal.
  for(const s of [-1,1]){
    b.rod([s*.14,.33,.20],[s*.275,.33,.20],.016,frame,6,.016)
    b.rod([s*.22,.33,.20],[s*.285,.33,.20],.025,0x101113,8,.025,0,true)
  }
  b.rod([-.20,.36,.06],[-.27,.30,.15],.010,chrome,5)
  b.rod([.20,.36,.06],[.27,.28,.16],.011,chrome,5)
}

function frameAndBody(b,label){
  // Frame spine, downtubes and rear subframe.
  const tube=(pts,r=.028)=>{
    for(let i=1;i<pts.length;i++)b.rod(pts[i-1],pts[i],r,frame,7,r)
  }
  tube([[0,HEAD_Y,HEAD_Z],[0,.80,-.16],[0,.76,.22]],.034)
  tube([[0,.87,-.48],[0,.42,-.16],[0,.39,.19]],.027)
  for(const s of [-1,1]){
    tube([[s*.10,.77,.21],[s*.095,.80,.73]],.023)
    tube([[s*.115,.46,.23],[s*.12,REAR_R,REAR_Z]],.027)
    // Twin rear shocks with gold springs.
    const a=[s*.14,.72,.57],q=[s*.13,.335,REAR_Z]
    b.rod(a,q,.022,chrome,8,.022,CHROME,true)
    for(let i=0;i<7;i++){
      const t=.10+i*.12
      const p0=[mix(a[0],q[0],t),mix(a[1],q[1],t),mix(a[2],q[2],t)]
      const p1=[mix(a[0],q[0],t+.06),mix(a[1],q[1],t+.06),mix(a[2],q[2],t+.06)]
      b.rod(p0,p1,.036,0xd2a03c,8,.036)
    }
  }
  // Swingarm bracing and chain guard.
  b.box(-.115,.405,.40,.026,.065,.58,0x23262a)
  b.rod([-.12,.36,.15],[-.12,.36,.70],.010,steel,5)
  // Engine and exhausts.
  engine(b)
  // Fuel tank.
  tank(b,label)
  // Leather saddle and strap.
  b.box(0,.786,.48,.24,.038,.46,0x2c221c)
  b.oval(0,.815,.48,.148,.048,.265,tan,1,true,0)
  b.oval(0,.824,.36,.143,.041,.10,tan,1,true,0)
  b.oval(0,.821,.60,.141,.041,.105,tan,1,true,0)
  for(const s of [-1,1])b.rod([s*.143,.788,.26],[s*.143,.788,.71],.008,tanDark,4)
  b.box(0,.846,.47,.30,.012,.035,tanDark)
  b.box(0,.846,.47,.318,.014,.045,chrome,CHROME,chrome)
  // Rear mudguard and tail lamps.
  fender(b,REAR_R,REAR_Z,.373,.105,.52,2.08,cream,teal)
  b.rod([0,.70,.88],[0,.70,1.01],.018,chrome,6,.018,CHROME,true)
  b.oval(0,.68,1.02,.066,.05,.038,0xc21a16,1,false,LIGHT)
  b.oval(0,.68,1.055,.052,.038,.012,0xff3826,1,false,LIGHT)
  b.box(0,.44,1.06,.19,.105,.018,0xf1ebdc)
  b.box(0,.502,1.06,.025,.06,.02,steel)
  if(label){
    b.at(0,.44,1.071,PI)
    label(b,0,0,0,.17,.075,'CA 404',0x1d3043)
    b.at(0,0,0)
  }
  for(const s of [-1,1]){
    b.oval(s*.175,.50,1.01,.026,.04,.022,0xffa62f,1,false,LIGHT)
  }
}

function fork(world,label){
  const b=new Batch()
  const P=y=>[0,HEAD_Y+y,HEAD_Z+y*.48]
  // Triple clamps and steering stem.
  b.box(0,.06,-.01,.255,.034,.07,frame)
  b.box(0,-.155,-.095,.245,.038,.082,frame)
  b.rod([0,.11,.0],[0,-.18,-.105],.022,steel,8,.022,CHROME,true)
  for(const s of [-1,1]){
    const top=[s*.105,.09,0],mid=[s*.105,-.22,-.115],ax=[s*.105,FRONT_R-HEAD_Y,FRONT_Z-HEAD_Z]
    b.rod(top,mid,.023,chrome,10,.023,CHROME,true)
    b.rod(mid,ax,.034,frame,10,.03,0,true)
    b.rod([s*.105,-.20,-.105],[s*.105,-.235,-.125],.041,0x2c3036,10,.038)
    b.rod([s*.105,.06,0],[s*.105,.085,0],.034,0x2a2d32,10,.032,0,true)
  }
  // Round headlamp, chrome bezel and amber indicators.
  b.oval(0,-.06,-.13,.105,.105,.11,teal,1,true,PAINT)
  b.rod([0,-.06,-.20],[0,-.06,-.24],.108,chrome,18,.108,CHROME,false)
  b.oval(0,-.06,-.245,.098,.098,.022,0xfff1c6,1,false,LIGHT)
  for(const s of [-1,1]){
    b.rod([s*.105,-.12,-.05],[s*.085,-.06,-.16],.011,frame,5)
    b.rod([s*.16,-.12,-.13],[s*.235,-.11,-.135],.011,frame,5)
    b.oval(s*.25,-.11,-.135,.032,.03,.04,0xffa42c,1,false,LIGHT)
  }
  // Swept-back handlebar, grips, levers and mirrors.
  const bar=[[0,.185,-.005],[.18,.19,-.005],[.27,.185,.035],[.335,.17,.10]]
  for(const s of [-1,1]){
    for(let i=1;i<bar.length;i++){
      const a=[s*bar[i-1][0],bar[i-1][1],bar[i-1][2]],q=[s*bar[i][0],bar[i][1],bar[i][2]]
      b.rod(a,q,.016,chrome,8,.016,CHROME,true)
    }
    b.rod([s*.27,.183,.038],[s*.352,.169,.108],.023,0x141518,10,.022,0,true)
    b.rod([s*.25,.19,.03],[s*.34,.17,-.045],.008,chrome,5,.008,CHROME)
    b.rod([s*.21,.195,.0],[s*.355,.35,.025],.009,chrome,5,.009,CHROME,true)
    b.oval(s*.365,.365,.04,.058,.046,.016,glass,1,false,GLASS)
    b.oval(s*.365,.365,.032,.064,.051,.011,chrome,1,false,CHROME)
  }
  b.box(0,.163,-.005,.095,.05,.07,frame)
  // Front mudguard matches the rear one.
  fender(b,FRONT_R-HEAD_Y,FRONT_Z-HEAD_Z,.383,.09,.45,2.34,cream,teal)
  return b
}

function rider(){
  const b=new Batch()
  const jacket=0x3b2b22,jacketDark=0x2a1f19,jeans=0x2c4056,boot=0x181413,skin=0xc38f68,glove=0x211916
  // Pelvis, leaning torso, shoulders, scarf and neck.
  b.oval(0,.885,.47,.17,.09,.115,jeans,1,true)
  b.rod([0,.89,.45],[0,1.23,.12],.165,jacket,12,.19,0,true)
  b.oval(0,1.055,.275,.198,.215,.155,jacket,1,true)
  b.oval(0,1.225,.11,.235,.095,.125,jacket,1,true)
  b.rod([0,.94,.40],[0,1.20,.17],.008,0x17120f,4)
  b.rod([0,1.325,.025],[0,1.385,.005],.075,cream,12,.07,0,true)
  b.rod([0,1.33,.02],[0,1.42,-.005],.052,skin,10,.05,0,true)
  // Helmet with reflective visor and cream racing stripe.
  b.oval(0,1.49,-.02,.137,.152,.157,cream,2,true,PAINT)
  b.oval(0,1.50,-.02,.139,.152,.052,teal,2,true,PAINT)
  b.oval(0,1.515,-.115,.098,.052,.07,glass,2,true,GLASS)
  b.oval(0,1.47,-.085,.125,.055,.065,0x231b17,1,true)
  for(const s of [-1,1]){
    // Arms down to the grips with a cream sleeve stripe.
    const sh=[s*.20,1.23,.10],el=[s*.295,1.095,-.10],hd=[s*.325,1.075,-.385]
    b.oval(sh[0],sh[1],sh[2],.086,.086,.086,jacket,1,true)
    b.rod(sh,el,.063,jacket,9,.052,0,true)
    b.oval(el[0],el[1],el[2],.058,.058,.058,jacket,1,true)
    b.rod(el,hd,.052,jacket,9,.041,0,true)
    const mid=[mix(el[0],hd[0],.25),mix(el[1],hd[1],.25),mix(el[2],hd[2],.25)]
    b.rod(el,mid,.055,cream,9,.052)
    b.oval(hd[0],hd[1],hd[2],.048,.046,.06,glove,1,true)
    // Bent legs over the tank to the footpegs.
    const hip=[s*.11,.89,.47],knee=[s*.235,.585,.03],ank=[s*.215,.30,.205]
    b.rod(hip,knee,.086,jeans,9,.069,0,true)
    b.oval(knee[0],knee[1],knee[2],.073,.075,.075,jeans,1,true)
    b.rod(knee,ank,.064,jeans,9,.05,0,true)
    b.rod([ank[0],.30,.205],[ank[0],.235,.195],.055,boot,8,.052,0,true)
    b.oval(s*.215,.205,.17,.055,.056,.15,boot,1,true)
    b.oval(s*.215,.16,.17,.061,.022,.162,0x101010,1,true)
  }
  return b
}

function stand(){
  const b=new Batch()
  b.rod([-.15,.34,.24],[-.33,.075,.34],.017,frame,7,.014,0,true)
  b.oval(-.345,.07,.35,.034,.014,.056,frame,0)
  return b
}

export function motorcycle(world,game){
  const c=game.cars.find(o=>o.type===4)
  if(!c)return()=>{}
  const root=c.mesh
  world.scene.add(root)
  root.name='Costa Moto'
  const bodyBatch=new Batch()
  frameAndBody(bodyBatch,world.label)
  const bodyMesh=bodyBatch.mesh(world.mat)
  const riderMesh=rider().mesh(world.mat)
  const standMesh=stand().mesh(world.mat)
  const forkMesh=fork(world,world.label).mesh(world.mat)
  const forkGroup=new T.Group()
  forkGroup.position.set(0,HEAD_Y,HEAD_Z)
  forkGroup.add(forkMesh)
  const frontWheel=wheel(world,FRONT_R,true)
  frontWheel.position.set(0,FRONT_R-HEAD_Y,FRONT_Z-HEAD_Z)
  forkGroup.add(frontWheel)
  const rearWheel=wheel(world,REAR_R,false)
  rearWheel.position.set(0,REAR_R,REAR_Z)
  const leanGroup=new T.Group()
  leanGroup.add(bodyMesh,rearWheel,standMesh,riderMesh,forkGroup)
  root.add(leanGroup)
  const deform=bodywork(root,[bodyMesh])
  let lean=0,steer=0
  return dt=>{
    const live=game.car===c
    if(!root.visible)return
    deform(c)
    const target=live?clamp(c.turn*c.speed*.055,-.62,.62):.115
    lean=damp(lean,target,live?7:5,dt)
    steer=damp(steer,live?c.turn*.52:0,8,dt)
    leanGroup.rotation.z=lean
    forkGroup.rotation.y=steer
    frontWheel.rotation.x=-c.travel/FRONT_R
    rearWheel.rotation.x=-c.travel/REAR_R
    riderMesh.visible=live
    standMesh.visible=!live
  }
}
