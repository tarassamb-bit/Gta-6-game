import {ridgeWalk} from './pinar.js'
import {breakable} from './damage.js'
import {Batch,PAVERS,PANTILE,FACADE,WOOD,LIGHT,LIT,WINDOWS,TRUNK} from './geo.js'
import {terrain,platform,height,solid,overlap,roadAt,villageZone} from './world.js'
import {PI,TAU,sin,cos,max,min,tint,rng,hypot,mix,blend} from './math.js'
import {villa} from './landmarks.js'
import {bench,lamps} from './streetlife.js'
import {parasol} from './promenade.js'
import {bouquet,pink,red as scarlet} from './cape-gardens.js'
import {shrub} from './nature.js'

const stone=0xc6ab88,ivory=0xffefcf,red=0xaa4128,wood=0x71412b,ink=0x293d45,teal=0x267572,gold=0xf6be5e
const STONE=30
const clay=0xb4623c
const bellX=-204,bellZ=-451.6,y=79.55
function belfry(world,b){
  const hands=[],x=bellX,z=bellZ
  b.at(x,y,z)
  b.box(0,6.45,0,5.75,13.9,5.75,0xe3b473,FACADE,0xb58054)
  solid(x,z,5.95,5.95,y-.6,22.72,0,false,true)
  b.box(0,.39,0,6.04,.83,6.04,stone)
  for(const [h,w] of [[6.37,6.12],[12.32,6.07],[13.17,6.66],[17.71,6.64]]){
    b.box(0,h,0,w,.411,w,ivory)
    b.box(0,h-.3,0,w-.146,.176,w-.146,red)
  }
  for(const s of [-1,1])for(const v of [-1,1]){
    b.box(s*2.52,6.143,v*2.52,.826,12.41,.826,ivory)
    b.box(s*2.29,15.46,v*2.29,1.036,4.189,1.036,0xe5b479)
    b.box(s*2.29,16.996,v*2.29,1.21,.36,1.21,ivory)
    b.box(s*2.29,13.81,v*2.29,1.21,.76,1.21,ivory)
  }
  b.rod([-2.36,16.96,0],[2.36,16.96,0],.218,wood)
  b.rings([[14.338,1.17],[14.53,1.12],[14.98,.821],[15.918,.74],[16.29,.49],[16.35,.253],[16.93,.164]],0xba772f,0,16)
  b.oval(0,14.18,0,.183,.239,.183,ink,1,true)
  for(let i=0;i<4;i++){
    const a=PI/2*i
    b.at(x,y,z,a)
    b.tri([-3.45,17.92,3.45],[3.45,17.92,3.45],[0,21.955,0],red,PANTILE)
    b.rod([-3.45,17.91,3.45],[0,21.965,0],.115,ivory,6)
    b.rod([0,9.457,2.88],[0,9.457,3.098],2.103,ink,36,2.103,0,true)
    b.rod([0,9.457,3.103],[0,9.457,3.132],1.921,ivory,36,1.921,LIT,true)
    for(let k=0;k<12;k++){
      const u=sin(k*PI/6),v=cos(k*PI/6)
      b.rod([u*1.52,9.457+v*1.52,3.146],[u*1.794,9.457+v*1.794,3.146],k%3?.044:.082,ink,5)
    }
    for(const minute of [false,true]){
      const arm=new Batch()
      const len=minute?1.524:1.04
      arm.box(0,len*.476,0,minute?.085:.143,len,.086,ink)
      arm.oval(0,0,0,.129,.129,.092,minute?red:ink,1,true)
      const m=world.add(arm,false);m.position.set(...b.point(0,9.457,minute?3.29:3.191))
      hands.push([m,a,minute])
    }
    if(i===2){
      b.box(0,1.831,2.926,2.571,3.797,.21,ivory)
      b.box(0,1.681,3.071,2.148,3.42,.091,teal)
      for(let j=0;j<7;j++)b.box(j*.31-.93,1.702,3.13,.027,3.4,.046,0x195963)
      for(const s of [-1,1])b.oval(s*.179,1.247,3.19,.069,.069,.069,gold,1,true)
      b.box(0,4.259,3.032,4.573,.969,.251,ink)
      world.label(b,0,4.285,3.182,4.133,.756,'PINAR ALTO',gold)
      b.box(0,4.902,3.228,4.855,.223,1.13,red)
    }else{
      b.face(0,3.451,2.906,1.348,2.133,ink,WINDOWS,2,2)
      b.box(0,2.38,2.959,1.58,.18,.36,ivory)
    }
  }
  // Four corner pinnacles crown the tiled pyramid.
  b.at(x,y,z)
  for(const s of [-1,1])for(const v of [-1,1]){
    b.pole(s*3.05,17.25,v*3.05,.19,1.5,0xe8c791,10,.12)
    b.oval(s*3.05,18.83,v*3.05,.2,.24,.2,gold,1,true)
  }
  b.pole(0,21.946,0,.054,1.84,ink)
  b.oval(0,22.245,0,.258,.321,.258,gold,1,true)
  b.face(.486,23.401,0,.937,.563,teal)
  return hour=>{
    for(const [m,a,minute] of hands)m.rotation.set(0,a,-hour*TAU/(minute?1:12),'YXZ')
  }
}
export function cypress(b,x,z,h,seed){
  const base=terrain(x,z)
  if(!offRoad(x,z,2.9))return
  if(overlap(x,base+.1,z,.59))return
  const first=b.p.length,r=rng(seed*7919+11),c=[0x2f6140,0x336944,0x2d553f,0x3a6a3c][seed%4]
  b.at(x,base,z)
  b.pole(0,-.394,0,.21,h*.3,wood,7,.139,TRUNK)
  // A tapering flame of dense foliage, slightly bent, then studded with small
  // lobes so the outline breaks up instead of reading as four big eggs.
  const rows=[],bend=r(-.12,.12)
  for(let i=0;i<=10;i++){
    const t=i/10,w=(t<.18?mix(.18,1,Math.sqrt(t/.18)):Math.pow(max(0,1-(t-.18)/.82),.8))*(.95+.04*h/10)
    rows.push([h*(.14+.86*t),max(.05,w),max(.05,w*.92),bend*t*t,0,tint(c,.78+.36*t)])
  }
  b.rings(rows,c,0,14,true,true)
  for(let i=0;i<34;i++){
    const t=r(.12,.9),w=(t<.18?mix(.55,1,t/.18):Math.pow(max(0,1-(t-.18)/.82),.8)),a=r(0,TAU),s=r(.1,.16)*(.6+.4*w)
    b.oval(sin(a)*w*.8+bend*t*t,h*(.14+.86*t),cos(a)*w*.74,s,s*1.6,s,tint(c,r(.82,1.22)+t*.15),1,true)
  }
  breakable(b,first,solid(x,z,.51,.51,base-.5,h,0,true),[x,base,z],9)
}
function cafe(world,b,x,z,a){
  b.at(x,y,z,a)
  b.box(0,3.01,1.61,7.44,.237,3.22,red)
  for(let i=0;i<16;i++){
    const c=i%2?ivory:red
    b.box(-3.48+i*.463,3.15,1.614,.463,.051,3.23,c)
    b.box(-3.48+i*.463,2.901,3.211,.463,.456,.067,c)
  }
  b.box(0,3.896,.31,5.85,1.064,.186,teal)
  world.label(b,0,3.891,.414,5.213,.876,'Café Cumbre',ivory,'script')
  for(const s of [-1,1]){
    const first=b.p.length,u=s*2.092
    b.pole(u,0,1.728,.073,.81,ink,8)
    b.pole(u,.797,1.728,.611,.084,ivory,18)
    b.pole(u,.874,1.728,.123,.229,red,8,.164)
    b.oval(u,1.164,1.728,.176,.189,.176,0x518137,0,true)
    for(const v of [-1,1]){
      const X=u+v*.897
      b.box(X,.453,1.671,.533,.095,.531,wood)
      b.box(X+.246*v,.718,1.671,.076,.621,.526,wood)
      for(const k of [-1,1])b.box(X+.19*k,.227,1.671,.045,.477,.452,ink)
    }
    const [px,,pz]=b.point(u,0,1.721)
    breakable(b,first,solid(px,pz,2.336,1.112,y,1.21,a),[px,y,pz],2.7,{kind:'wood'})
  }
}
// A dressed village house: the shared villa shell plus its stone plinth,
// quoins, bougainvillea, balcony, window boxes, lantern and door pots.
export function house(world,b,details,x,z,a,w,d,h,seed,rand=rng(seed)){
  // Stand on the highest corner so no wall is buried on the uphill side;
  // the stone plinth fills the gap downhill.
  let base=terrain(x,z)
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const u=sx*w/2,v=sz*d/2
    base=max(base,terrain(x+u*cos(a)+v*sin(a),z-u*sin(a)+v*cos(a)))
  }
  if(z< -500)base=height(x,-500)
  if(z> -442){
    // Give each downhill entrance its own stone landing at sill height.
    base=terrain(x,z)+.08
    const X=x+sin(a)*(d/2+.92),Z=z+cos(a)*(d/2+.92)
    platform(X,Z,w+.22,2.38,base,a)
    b.at(X,base,Z,a)
    b.box(0,-1.53,0,w+.22,3.04,2.38,stone,STONE)
    b.flat(0,0,0,w+.22,2.38,ivory,PAVERS)
  }
  villa(world,x,z,a,w,d,h,seed,base,null,true)
  b.at(x,base,z,a)
  // Keep the terraces anchored even on the downhill side of the ridge.
  b.box(0,-3.81,0,w+.12,7.66,d+.12,stone,FACADE,0x907453)
  solid(x,z,w,d,base-7.66,4.91,a)
  // Village masonry over the shared villa shell: a rendered socle, dressed
  // limestone quoins on every corner and, on most houses, a bougainvillea
  // climbing beside the door and spilling along the eaves.
  const H=h*3.35,qc=[0xeadfc6,0xe0d2b4,0xd8c8a6][seed%3]
  b.box(0,.36,0,w+.1,.72,d+.1,0xb79f80,STONE,0x9c8566)
  b.box(0,.74,0,w+.16,.07,d+.16,0xd9cbad,STONE)
  for(const sx of [-1,1])for(const sz of [-1,1]){
    for(let k=0;k*.46<H-.5;k++){
      const long=k%2===0,lx=long?.62:.36,lz=long?.36:.62
      b.box(sx*(w/2+.02-lx/2+.06),1.02+k*.46,sz*(d/2+.02-lz/2+.06),lx,.4,lz,tint(qc,.94+.12*((k*7+seed)%3)/2),STONE)
    }
  }
  if(seed%4!==3){
    const s=seed%2?1:-1,cx=s*(w/2-.45),fz=d/2+.12,pr=rng(seed)
    b.rod([cx,0,fz],[cx+s*.1,H*.55,fz],.07,0x6a4a33,5,.04)
    b.rod([cx+s*.1,H*.55,fz],[cx-s*.6,H-.3,fz],.045,0x6a4a33,5,.03)
    for(let i=0;i<150;i++){
      // Dense up the trunk, then a looser cascade under the eaves.
      const top=i>70,u=top?cx-s*pr(-.2,2.6):cx+pr(-.35,.35),v=top?H-pr(.2,.55):pr(.6,H-.3)
      const sz=pr(.08,.15),col=pr(0,1)<.3?pr.pick([0x3f6f2e,0x4f7d33]):pr.pick([0xc2187a,0xd6338f,0xe0509e,0xb3156b])
      b.oval(u,v,fz+pr(.03,.16),sz,sz*.85,sz*.7,col,0,true)
    }
  }
  if(h===2){
    const f=d/2+.58
    b.box(0,3.587,f,w*.81,.266,1.27,wood)
    b.box(0,4.568,f+.58,w*.81,.117,.127,ink)
    for(let j=0;j<21;j++)details.at(x,base,z,a).box((j/20-.5)*w*.8,4.074,f+.58,.044,1.011,.052,ink)
    for(const s of [-1,1]){
      b.box(s*w*.254,3.898,f+.4,1.925,.401,.411,red)
      bloom(b,s*w*.254,4.062,f+.38,.95,.36,rand(0,9999)|0,true)
    }
  }
  // Windowsills of the two long faces carry geraniums; the street-facing
  // upper floor gets a Juliet balcony with a line of washing.
  for(const side of [0,2]){
    const ang=a+side*PI/2
    details.at(x,base,z,ang)
    for(let j=0;j<h;j++)for(let f=0;f<3;f++){
      if(side===0&&j===0&&f===1)continue
      const px=w*((f+.5)/3-.5),py=1.766+j*3.35,pz=d*.5
      details.box(px,py-.98,pz+.2,1.42,.25,.32,0x7c5238,WOOD)
      details.box(px,py-.83,pz+.21,1.35,.07,.27,0x5b3c27,WOOD)
      for(let k=-1;k<=1;k++){
        details.oval(px+k*.42,py-.66,pz+.21,.25,.21,.23,[0x4e822d,0x699234,0x2d6839][(k+2)%3],0,true)
        if((k+f+j)%2===0)details.oval(px+k*.42,py-.52,pz+.26,.1,.09,.1,[0xf05a6e,0xffc84a,0xfff0d6][(k+2)%3],0,true)
      }
    }
    if(h===2&&side===0){
      const py=1.766+3.35,pz=d*.5
      details.box(0,py-1.04,pz+.34,3.06,.15,.82,0xdcd0b8,FACADE,0xb9ad99)
      for(let k=0;k<8;k++)details.box(-1.42+k*.405,py-.55,pz+.73,.055,.92,.055,0x49544f)
      details.box(0,py-.1,pz+.73,2.94,.08,.09,0x49544f)
      details.box(0,py-1,pz+.73,2.96,.07,.11,0x49544f)
      for(let k=0;k<4;k++){
        const lx=-1.08+k*.72,c=[0xfff3df,0xd95a7a,0x6fa8c8,0xffe08a][k%4]
        details.box(lx,py-.47,pz+.77,.46,.54,.025,c)
        details.oval(lx,py-.2,pz+.77,.014,.09,.014,0x5b4b3a,0)
      }
    }
  }
  // Door lantern, enamel number and a pair of potted olives.
  details.at(x,base,z,a)
  const pz=d*.5
  details.box(-1.35,2.36,pz+.16,.24,.35,.17,0xffe6a5,LIGHT)
  details.box(-1.35,2.55,pz+.2,.28,.08,.22,ink)
  lamps.push(details.point(-1.35,2.36,pz+.16))
  details.box(1.4,1.92,pz+.16,.36,.3,.05,0x2f4a4a)
  world.label(details,1.4,1.92,pz+.2,.31,.23,String(seed%9+1),0xfff0d0)
  for(const s of [-1,1]){
    const [wx,,wz]=b.point(s*1.62,0,pz+.78)
    pot(details,wx,wz,.44,.98,seed+s*31,height(wx,wz))
  }
  details.at(x,base,z,a)
}
export function mountainVillage(world){
  const b=new Batch(),details=new Batch(),rand=rng(6437)
  const update=belfry(world,b)
  ridgeWalk(world)
  for(const [x,z,a,w,d,h] of [
    [-211.3,-452,PI,8.48,8.3,2],[-211,-463,PI*.5,9.3,8.6,2],
    [-181.8,-464,-PI*.5,8.1,8.3,2],[-181.75,-454,-PI*.5,8.93,8.33,1],
    [-229,-461,.351,9.4,8.1,2],[-229,-450,.21,11.4,7.9,1],[-241,-456,1.36,8.6,7.36,2],
    [-164,-466,PI-.25,9.5,8.68,1],[-158,-452,PI*.46,9.77,9.54,2],[-167,-450,.16,7.2,6.1,1],
    [-233,-507.4,.12,12.41,8.412,2],[-211,-507.4,.1,10.744,8.369,2],
    [-199,-507.4,.07,9.441,7.42,1],[-184,-507.4,-.04,12.84,8.72,2],[-165,-507.4,-.04,11.6,8.43,1],
    [-209,-437,.21,9.82,7.11,2],[-179,-437,-.12,12.47,7.82,2],[-161,-435,-.11,8.55,7.422,1]
  ]){
    house(world,b,details,x,z,a,w,d,h,rand(1,1e9)|0,rand)
  }

  const paving=new Batch()
  paving.flat(-195,y,-459,32,22,0xe2c69e,PAVERS)
  platform(-195,-459,32.001,22.001,y,0)
  for(const s of [-1,1]){
    for(const [d,w,c] of [[0,.09,teal],[.17,.202,ivory],[.33,.07,red]]){
      paving.flat(-195+s*(8.1+d),y+.008,-459,w,21.96,c)
      paving.flat(-195,y+.008,-459+s*(9.25+d),31.96,w,c)
    }
    for(let i=0;i<32;i++){
      const u=-205.85+i*.7,v=-459+s*9.42
      paving.quad([u-.132,y+.012,v],[u,y+.012,v+.094],[u+.132,y+.012,v],[u,y+.012,v-.094],i%2?teal:red)
    }
  }
  world.addDetail(paving,-195,-459,315,false)
  b.at(0,0,0)
  cafe(world,details,-185.91,-464,-PI/2)
  market(world,details)
  fountain(b)
  solid(-194.25,-461.7,4.5,4.5,y,1,0,true)
  solid(-194.25,-461.7,1.22,1.22,y,3.12,0,true)
  for(const [x,z,a] of [[-201.27,-467,.33],[-190.88,-450,PI],[-205.35,-459,PI*.5],[-188.3,-452.4,-1.57]]){
    bench(details,x,height(x,z)+.01,z,a)
  }
  bed(details,-201.06,-449.06,2.1,1.18,61)
  bed(details,-187.85,-449.16,2.72,1.32,62)
  // Corner pots, lamps and the parasol tables of the café spill onto the square.
  for(const [x,z] of [[-205.3,-469.2],[-183.7,-469.2],[-205,-448.5],[-184.3,-448.5]])pot(details,x,z,.6,1.18,rand(0,9e6)|0,y)
  for(const [x,z] of [[-208.3,-469.9],[-181.7,-469.9],[-205.9,-448.3],[-183.4,-448.3]]){
    if(!overlap(x,y+.1,z,.5))plazaLamp(b,x,z)
  }
  for(const [x,z,a,cloth] of [[-190.2,-463.6,.4,0xe9675b],[-190.6,-466.5,1.1,0x2f8c88],[-187.5,-467.6,2.3,0xe9b45a]]){
    parasol(b,x,z,2.62,1.75,cloth,a,y)
    tableSet(details,x,z,cloth===0xe9675b?0x2f8c88:0xe9675b,rand(0,9e6)|0)
  }
  // Café dressing: barrels, lemon crates, a menu board and a hanging sign.
  {
    const bx=-187.17,bz=-459.97
    b.at(bx,y,bz)
    for(const y0 of [0,.44])b.pole(0,y0,0,.34,.4,0x7a5334,14,.355,WOOD)
    for(const y0 of [.075,.375,.675])b.pole(0,y0,0,.365,.045,0x3d3d3f,16)
    details.at(bx,y+.8,bz)
    details.box(0,.1,0,.62,.55,.62,0xb98a52,WOOD)
    for(let k=0;k<6;k++)details.oval(-.2+(k%3)*.2,.16+Math.floor(k/3)*.2,0,.085,.09,.085,k%2?0xf2c53b:0xf07a2a,0,true)
    const mx=-188.73,mz=-460.23
    details.at(mx,y,mz,.24)
    details.box(0,.82,0,.82,1.64,.1,0x3b2c23,WOOD)
    details.box(0,.88,.056,.72,1.4,.015,0x273b36)
    world.label(details,0,1,0.066,.625,.289,'MENÚ',0xffe6b0,'script')
    b.at(-185.9,y,-460.9)
    b.rod([0,4.4,0],[0,4.4,-1.25],.055,ironPost,7)
    b.rod([0,4.03,-1.2],[0,4.74,-1.2],.04,ironPost,5)
    b.oval(-.02,4.2,-1.25,.44,.5,.045,0x1d4f4b,2)
    details.at(0,0,0)
    world.label(details,-185.9,y+4.2,-462.15,.78,.44,'Café',0xffe9bb,'script')
  }
  // Bunting hangs high enough to walk under, from the belfry to the lane
  // posts, plus a long line across the square.
  b.at(0,0,0)
  bunting(b,[-206.4,y+7.4,-448.6],[-206.65,y+5.68,-468.9],1.1,1)
  bunting(b,[-201.6,y+7.4,-448.6],[-185.35,y+5.68,-468.9],1.55,2)
  bunting(b,[-209.6,y+7.2,-459.4],[-179.4,y+7.2,-459.4],1.15,0)
  // The lane gate into the square: an iron arch carrying the village name,
  // sprung from the two lamp standards.
  b.at(0,0,0)
  for(const s of [-1,1])b.rod([-196+s*6,y+4.55,-470],[-196+s*2.7,y+5.02,-470],.075,ironPost,8)
  for(const s of [-1,1])b.rod([-196+s*2.7,y+5.02,-470],[-196+s*1.52,y+5.49,-470],.071,ironPost,7)
  b.rod([-202,y+4.72,-470],[-190,y+4.72,-470],.05,ironPost,8)
  b.rod([-196,y+4.88,-470],[-196,y+5.32,-470],.045,ironPost,7)
  b.box(-196,y+5.5,-470,3.5,.76,.13,0x1d4f4b)
  b.box(-196,y+5.5,-469.92,3.62,.88,.05,0xc9994f)
  b.box(-196,y+5.5,-469.88,3.36,.66,.04,0x1d4f4b)
  world.label(b,-196,y+5.5,-469.79,3.14,.55,'PINAR ALTO',0xffe4ab)
  b.at(-196,y,-470,PI)
  b.box(0,5.5,.075,3.62,.88,.05,0xc9994f)
  b.face(0,5.5,.109,3.36,.66,0x1d4f4b)
  world.label(b,0,5.5,.124,3.14,.55,'PINAR ALTO',0xffe4ab)
  b.at(0,0,0)
  b.pole(-196,y+4.72,-470,.07,.16,gold,8,.12)
  b.oval(-196,y+4.51,-470,.19,.24,.19,0xffd08a,0,true,LIGHT)
  // Cast-iron lamps and clay pots line the lanes out of the square.
  for(const [x,z] of [[-206,-483],[-172,-486],[-202,-443],[-226,-470],[-170,-477]]){
    const base=terrain(x,z)
    if(offRoad(x,z,.85)&&!overlap(x,base+.1,z,.6))plazaLamp(details,x,z,base)
  }
  for(const [x,z] of [[-218,-470],[-216,-477],[-208,-487],[-188,-483],[-174,-479],[-163,-470],[-221,-463],[-233,-480],[-186,-440],[-215,-440],[-229,-460]]){
    if(offRoad(x,z,3)&&!overlap(x,terrain(x,z)+.1,z,.7))pot(details,x,z,.55,1.25,rand(0,9e6)|0)
  }
  // Olives soften the gaps between houses and the terraced slope below.
  for(const [x,z,h] of [[-224,-471,5.6],[-218,-479,4.6],[-206,-481,5.2],[-192,-486,4.2],[-177,-481,5.8],[-165,-475,4.9],[-159,-466,5.4],[-166,-457,4.4],[-175,-449,5.1],[-224,-449,4.7],[-238,-470,5.9],[-232,-483,4.8],[-222,-494,5.3],[-168,-488,4.1],[-231,-442,5.1]]){
    olive(b,x,z,h,rand(0,9e6)|0)
  }
  // Loose clusters leave the hillside open between the lower cottages.
  const grove=rng(4137),planted=[]
  for(const [cx,cz,n] of [[-239,-443,5],[-215,-446,4],[-227,-432,4],[-189,-433,3],
    [-173,-444,4],[-151,-438,5],[-214,-409,3],[-176,-402,5],[-238,-400,4]]){
    const target=planted.length+n
    for(let i=0;i<24&&planted.length<target;i++){
      const x=cx+grove(-7,7),z=cz+grove(-5,5)
      if(Math.abs(x+196)<7||!offRoad(x,z,4)||overlap(x,terrain(x,z),z,2.1))continue
      if(planted.some(([u,v])=>hypot(u-x,v-z)<3.8))continue
      olive(b,x,z,grove(3.9,6.1),grove(0,9e6)|0,false,0)
      planted.push([x,z])
    }
  }
  // Wild verges: grass tufts and flowers gather along the lanes and walls.
  for(let i=0;i<90;i++){
    const x=-195+rand(-56,56),z=-461+rand(-52,52)
    if(!villageZone(x,z)||(Math.abs(x+195)<17&&Math.abs(z+459)<12))continue
    const gy=terrain(x,z)
    if(z< -490||Math.abs(x+196)<7||roadAt(x,z,7.5)||overlap(x,gy+.25,z,.85))continue
    details.at(x,gy,z)
    shrub(details,0,0,0,rand(.26,.5),rand(.22,.44),rand(0,9e6)|0,i%3===0)
    if(i%5===0){
      for(let k=0;k<3;k++){
        const fx=rand(-.4,.4),fz=rand(-.4,.4),fh=rand(.18,.34)
        details.rod([fx,.02,fz],[fx,fh,fz],.01,0x4d7a34,3)
        details.oval(fx,fh,fz,.055,.07,.055,[0xf04f6a,0xffc63a,0xc47ae6][k%3],0,true)
      }
    }
  }
  // The scarp between the terraces and the road gets its own scrub and
  // flowers so the bare rock band reads as tended hillside.
  for(let i=0;i<130;i++){
    const x=-250+rand(0,112),z=-428+rand(0,20),gy=terrain(x,z)
    if(roadAt(x,z,6.5)||overlap(x,gy+.25,z,.8))continue
    details.at(x,gy,z)
    shrub(details,0,0,0,rand(.22,.46),rand(.2,.4),rand(0,9e6)|0,i%4===0)
    if(i%6===0){
      for(let k=0;k<2;k++){
        const fx=rand(-.35,.35),fz=rand(-.35,.35),fh=rand(.16,.3)
        details.rod([fx,.02,fz],[fx,fh,fz],.01,0x4d7a34,3)
        details.oval(fx,fh,fz,.05,.065,.05,[0xf0c33a,0xe2695f,0xb98fd8][k%3],0,true)
      }
    }
  }
  details.at(0,0,0)
  for(const [x,z] of [[-217,-465],[-216,-451],[-188,-449],[-174,-462],[-206,-495],[-188,-496],[-223,-489],[-214,-494],[-168,-496],[-170,-465],[-161,-459],[-220,-438],[-186,-435],[-236,-452],[-226,-443],[-210,-472],[-201.5,-484],[-190.5,-484],[-222,-456],[-168,-469],[-242,-466],[-157,-474],[-226,-486],[-204,-444]]){
    cypress(b,x,z,rand(6.7,11.9),rand(0,9)|0)
  }
  for(const [x,z,h] of [[-214,-472,6.4],[-176,-476,5.6],[-230,-460,7.9],[-160,-462,6.3]])olive(b,x,z,h,rand(0,9e6)|0)
  for(const x of [-202,-190]){
    const first=b.p.length
    b.at(x,y,-470)
    b.pole(0,-.279,0,.168,4.37,ironPost,8,.096)
    b.pole(0,3.978,0,.339,.58,0xffd798,8,.403,LIGHT)
    b.pole(0,4.561,0,.521,.375,ironPost,8,.138)
    breakable(b,first,solid(x,-470,.312,.312,y-.383,4.79,0,true),[x,y,-470],6)
  }
  for(const z of [-468.9,-457.92]){
    const first=b.p.length,posts=[]
    b.at(-196,y,z)
    const p=(j,h=0)=>[j-10.65,4.26+1.26*((j-10.65)/10.65)**2+h,0]
    for(let i=0;i<21;i++){
      b.rod(p(i),p(i+1),.023,wood,4)
      b.tri(p(i+.102),p(i+.91),p(i+.5,-.759),[red,ivory,teal,gold][i%4])
      b.oval(...p(i+.042,-.13),.082,.114,.082,gold,0,true,LIGHT)
    }
    for(const s of [-1,1]){
      const u=s<0?-10.65:10.35
      b.pole(u,0,0,.075,5.66,wood,6)
      posts.push(solid(-196+u,z,.158,.158,y-.15,5.85,0,true))
    }
    breakable(b,first,posts,[-196,y,z],3)
  }
  world.add(b)
  world.addDetail(details,-196,-461,205)
  return update
}
const ironPost=0x31464b
// True when (x,z) sits at least m metres beyond the asphalt edge.
export function offRoad(x,z,m){const r=roadAt(x,z,14);return !r||r.d>r.road.width/2+m}

// A dense mound of small leaves studded with clusters of geranium flowers -
// swapping the big smooth leaves of a generic shrub for something that reads
// as a bedding plant from close up.
export function bloom(b,x,y,z,w,h,seed,flowers=true){
  const r=rng(seed)
  for(let i=0;i<5;i++){
    const a=TAU*i/5
    bouquet(b,x+sin(a)*w*.245,y,z+cos(a)*w*.245,min(w*.48,h*.78),r,flowers?(i%2?pink:scarlet):null)
  }
}
// A terracotta pot with a flowering bush. Placed straight into world space so
// it can dress a doorway, a lane corner or the rim of the plaza.
export function pot(b,x,z,r,h,seed,base=terrain(x,z)){
  if(!offRoad(x,z,2.6))return
  b.at(x,base,z)
  b.pole(0,0,0,r,h*.66,clay,14,r*.9)
  b.pole(0,h*.64,0,r*1.12,h*.15,tint(clay,.87),14)
  b.pole(0,h*.78,0,r*.97,.04,0x4c3627,14)
  bloom(b,0,h*.74,0,r*2.45,h*1.02,seed)
}
// Silvery olive with a twisted trunk, used along the terraces and in pots.
export function olive(b,x,z,h,seed,still=false,detail=1){
  const base=terrain(x,z),r=rng(seed)
  if(!still&&!offRoad(x,z,max(2.9,h*.32)))return
  if(!still&&overlap(x,base+.1,z,.58))return
  b.at(x,base,z)
  const lx=r(-.3,.3),lz=r(-.3,.3)
  b.rod([0,-.3,0],[lx*.5,h*.44,lz*.5],h*.03,0x6d5a46,5,h*.013,TRUNK)
  b.rod([lx*.5,h*.42,lz*.5],[lx,h*.64,lz],h*.022,0x6d5a46,5,h*.009)
  // A wide, open crown: a few forked limbs each carrying a cluster of small,
  // finely tessellated silvery-green lobes, so the olive keeps a soft outline
  // and the sky shows through between clusters.
  b.rod([lx*.5,h*.4,lz*.5],[lx*.5-lz*.8,h*.6,lz*.5+lx*.8+.4],h*.014,0x6d5a46,5,h*.006)
  const n=5+(seed%2)
  for(let c=0;c<n;c++){
    const a=c*TAU/n+r(-.3,.3)+seed*.37,d=h*r(.16,.27),cy=h*r(.62,.8)
    const cx=lx+sin(a)*d,cz=lz+cos(a)*d
    b.rod([lx*.8,h*.56,lz*.8],[cx*.85,cy-h*.06,cz*.85],h*.008,0x736049,4,h*.004)
    for(let i=0;i<4;i++){
      const s=h*r(.06,.095)
      const col=blend(r.pick([0x5f7649,0x6d8352,0x778c5d,0x526b46,0x6f8554]),0xc2d492,r(.08,.42)+(i===3?.12:0))
      b.oval(cx+r(-.5,.5)*s*1.8,cy+r(-.2,.6)*s*1.4,cz+r(-.5,.5)*s*1.8,s*r(1,1.35),s*r(.7,.95),s*r(1,1.3),col,detail,true)
    }
  }
  b.oval(lx,h*.84,lz,h*.12,h*.08,h*.12,blend(0x6d8352,0xc2d492,.3),detail,true)
  if(!still)solid(x,z,.42,.42,base-.5,h,0,true)
}
export function plazaLamp(b,x,z,base=y){
  b.at(x,base,z)
  b.pole(0,0,0,.27,.42,ironPost,10,.2)
  b.pole(0,.42,0,.092,2.68,ironPost,8,.05)
  b.pole(0,3.08,0,.21,.13,ironPost,10)
  b.pole(0,3.18,0,.175,.44,0xffe0a2,10,.29,LIGHT)
  b.pole(0,3.6,0,.24,.09,ironPost,10)
  b.oval(0,3.72,0,.055,.12,.055,gold,0,true)
  lamps.push(b.point(0,3.3,0))
  solid(x,z,.32,.32,base,3.7,0,true)
}
export function tableSet(b,x,z,cloth,seed,base=y){
  const r=rng(seed)
  b.at(x,base,z,r(0,TAU))
  b.pole(0,0,0,.25,.06,ironPost,14)
  b.pole(0,.06,0,.058,.66,ironPost,10)
  b.pole(0,.72,0,.45,.05,0xf0e4c8,22)
  b.pole(0,.77,0,.07,.07,cloth,10)
  for(const s of [-1,1]){
    const sx=s*.84
    b.box(sx,.44,0,.44,.055,.44,0xc9a877,WOOD)
    for(const t of [-1,1])for(const q of [-1,1])b.box(sx+t*.16,.22,q*.16,.045,.44,.045,ironPost)
    b.box(sx+s*.205,.66,0,.05,.4,.44,0xc9a877,WOOD)
    b.box(sx+s*.205,.44,0,.05,.045,.44,0xc9a877,WOOD)
  }
  solid(x,z,1.6,1.0,base,.6)
}
// A catenary of triangular flags. The drop is measured in metres at mid-span.
export function bunting(b,A,B,drop,seed){
  let last=A
  const nx=-(B[2]-A[2]),nz=B[0]-A[0],nl=hypot(nx,nz)||1
  for(let i=1;i<=20;i++){
    const t=i/20
    const x=mix(A[0],B[0],t),z=mix(A[2],B[2],t),yy=mix(A[1],B[1],t)-4*drop*t*(1-t)
    b.rod(last,[x,yy,z],.011,ink,3)
    if(i%2===0){
      const c=[red,ivory,teal,gold][((i>>1)+seed)%4],ox=nx/nl*.16,oz=nz/nl*.16
      b.tri([x+ox,yy,z+oz],[x-ox,yy,z-oz],[x,yy-.34,z],c)
    }
    last=[x,yy,z]
  }
}
// Raised stone planter used along the plaza and the lanes.
function bed(b,x,z,w,d,seed){
  const r=rng(seed)
  b.at(x,y,z)
  b.box(0,.23,0,w,.46,d,0x8a7a63,FACADE,0x6a5c49)
  b.box(0,.48,0,w-.14,.08,d-.14,0xe4d7bd,FACADE)
  b.box(0,.53,0,w-.4,.035,d-.4,0x4b3a2b)
  const n=max(2,Math.round(w/1.1))
  for(let i=0;i<n;i++)bloom(b,(i/(n-1)-.5)*(w-.95),.55,r(-.16,.16)*(d-.85),r(.34,.44),r(.34,.52),seed+i*7,i%2===0)
  for(let i=0;i<7;i++){
    const fx=r(-w*.36,w*.36),fz=r(-d*.3,d*.3),fh=r(.3,.55)
    b.rod([fx,.54,fz],[fx+r(-.06,.06),.54+fh,fz+r(-.06,.06)],.012,0x4d7a34,3)
    b.oval(fx,.56+fh,fz,.085,.16,.085,r.pick([0xf04f6a,0xffc63a,0xff8748,0xc47ae6]),0,true)
  }
  solid(x,z,w,d,y,.62)
}
function fountain(b){
  b.at(-194.25,y,-461.7)
  const tile=0x187577
  for(let i=0;i<64;i++){
    const p=(j,r)=>[sin(j*TAU/64)*r,.014,cos(j*TAU/64)*r]
    for(const [a,d,c] of [[2.24,2.55,ivory],[2.55,2.93,i%2?tile:red],[2.93,3.04,ivory],[3.04,3.12,tile]]){
      b.quad(p(i,a),p(i,d),p(i+1,d),p(i+1,a),c)
    }
    b.tri(...[p(i,2.55),p(i+.5,2.94),p(i+1,2.55)].map(([x,h,z])=>[x,h+.004,z]),ivory)
  }
  for(const [h,r,H,R,c] of [[0,2.26,.15,2.26,stone],[.15,2.21,.09,2.13,ivory],[.24,2.11,.29,2.11,tile],[.53,2.11,.065,2.2,gold],[.595,2.22,.13,2.22,ivory],[.725,2,.012,2,0x208e92],[.74,.61,.18,.51,ivory],[.92,.45,.68,.26,stone],[1.6,.33,.13,.43,gold],[1.73,.45,.41,1.09,ivory],[2.14,1.1,.07,1.1,tile],[2.21,1.14,.08,1.14,ivory],[2.29,1,.01,1,0x238b96],[2.3,.24,.46,.14,stone]]){
    b.pole(0,h,0,r,H,c,40,R,h===.725||h===2.29?32:0)
  }
  b.oval(0,2.83,0,.196,.24,.196,gold,1,true)
  for(let i=0;i<32;i++){
    const a=i*TAU/32,p=(r,h)=>[r*sin(a),h,r*cos(a)]
    b.oval(...p(2.11,.385),.073,.093,.073,ivory,0)
    if(i%4)continue
    const jet=t=>p(1.09+.59*t,2.28+.46*t-2.0*t*t)
    for(let j=0;j<12;j++)b.rod(jet(j/12),jet((j+1)/12),.026,0x97e3e3,5,.026,32)
    b.oval(...p(1.68,.754),.135,.059,.13,0xeaffff,0)
  }
}

function market(world,b){
  const first=b.p.length,r=rng(507),x=-204,z=-463
  b.at(x,y,z,PI/2)
  for(const s of [-1,1])for(const d of [-1,1]){
    b.pole(2.18*s,0,d*.92,.062,2.79,wood,7)
    b.pole(2.18*s,0,d*.92,.107,.18,ink,8)
  }
  for(let i=0;i<16;i++){
    const u=(i-8)*.31,c=i%2?ivory:teal
    for(const d of [-1,1])b.quad([u,2.69,1.32*d],[u+.31,2.69,1.32*d],[u+.31,3.3,0],[u,3.3,0],c)
    b.box(u+.155,2.594,1.32,.31,.2,.05,c)
    b.oval(u+.155,2.51,1.32,.16,.126,.032,c,1,true)
    if(i%2)b.oval(u,2.36,1.32,.055,.083,.05,gold,1,true,LIGHT)
  }
  b.box(0,2.96,1.37,2.96,.55,.084,ink)
  world.label(b,0,2.96,1.42,2.76,.46,'Mercado',ivory,'script')
  for(let j=0;j<5;j++){
    const u=(j-2)*.845
    b.box(u,.415,.51,.824,.83,1.05,wood,WOOD)
    for(let i=0;i<6;i++)b.box(u,.11+.14*i,1.05,.803,.116,.05,0xbb7842,WOOD)
    for(let i=0;i<5;i++)for(let k=0;k<6;k++){
      const v=u+(i-2)*.15+r(-.016,.016),h=.89+k*.054,w=.94-k*.15
      b.oval(v,h,w,.081,.083,.081,r.pick([[0xd0341d,0xff5022],[0xff9521,0xec6a10],[0x9dae36,0xbec94c],[0xfcc232,0xffe256],[0x8e2647,0x652846]][j]),1,true)
      if(i%2)b.oval(v+.031,h+.075,w,.049,.022,.035,0x406721,0)
    }
    b.box(u,.716,1.092,.39,.22,.025,ink)
    world.label(b,u,.716,1.108,.334,.14,['2 €','3 €','1 €','2 €','4 €'][j],ivory)
  }
  const counter=solid(x+.52,z,4.55,1.12,y,1.17,PI/2)
  const posts=[]
  for(const s of [-1,1])for(const d of [-1,1])posts.push(solid(x+d*.92,z+s*2.18,.15,.15,y,2.79))
  breakable(b,first,[counter,...posts],[x,y,z],5)
  for(const [X,Z] of [[-204,-465.8],[-204,-460.3],[-189,-468.7],[-189.9,-459.78],[-201,-454.1]]){
    const start=b.p.length
    b.at(X,y,Z)
    b.pole(0,0,0,.29,.63,0xb35131,12,.426)
    b.pole(0,.57,0,.45,.116,0xe58c58,12)
    for(let i=0;i<36;i++){
      const a=i*2.4,h=r(.69,1.22),d=r(.13,.5)
      b.oval(d*sin(a),h,d*cos(a),.15,.13,.13,r.pick([0x387038,0x54812f,0x789836,0x2f6a33]),1,true)
      if(i%2)continue
      const fc=r.pick([0xe93f68,0xffb3bc,0xc22354])
      for(let k=0;k<3;k++)b.oval(d*sin(a)+r(-.05,.05),h+.13+r(-.02,.03),d*cos(a)+r(-.05,.05),.045,.04,.045,fc,0,true)
    }
    breakable(b,start,solid(X,Z,.85,.85,y,1,0,true),[X,y,Z],1.9)
  }
  // Produce crates, flour sacks and a stack of baskets spill out beside the
  // stalls, with hanging lanterns along the canopy edge.
  for(const [X,Z,a,tone] of [[-202.4,-465.7,.28,0x9c6a3e],[-202.1,-460.64,-.14,0x8a5c36],[-186.8,-460.8,.2,0x9c6a3e]]){
    b.at(X,y,Z,a)
    for(let i=0;i<2;i++){
      b.box(0,.19+i*.39,0,.74,.38,.54,tone,WOOD)
      for(let k=0;k<5;k++)b.box(0,.06+i*.39,-.24+k*.12,.76,.3,.02,tint(tone,.72),WOOD)
      for(let k=0;k<6;k++)b.oval(-.15+(k%4)*.1,.36+i*.39,-.12+Math.floor(k/4)*.14,.072,.07,.072,[0xd0341d,0xff9521,0x9dae36][(k+i)%3],0,true)
    }
    b.box(.62,.22,0,.42,.44,.42,0xd9c9a4)
    b.oval(.62,.49,0,.24,.09,.24,0xcdbb92,0,true)
  }
  for(const X of [-205.1,-202.9]){
    b.at(X,y,-461.9,PI/2)
    b.pole(0,2.52,0,.055,.62,ironPost,8)
    b.oval(0,2.4,0,.15,.19,.15,0xffd797,0,true,LIGHT)
    lamps.push(b.point(0,2.4,0))
  }
}
