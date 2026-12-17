import {breakable} from './damage.js'
import {Batch,PAVE,BRICK,LIGHT,CHROME,GLASS,WOOD,LIT} from './geo.js'
import {solid,platform,terrain,overlap} from './world.js'
import {bench,lamps} from './streetlife.js'
import {palm,broadTree,shrub} from './nature.js'
import {PI,TAU,sin,cos,hypot,atan2,rng} from './math.js'

// The pedestrian quarter occupies the triangular shelf south of the bridge.
// The ends of the ramps meet both the boulevard and the six tower podiums.
const ivory=0xffeed3,steel=0x284858,teal=0x0e837e,wood=0xb86941
const promenade=[[14.42,-22,69,-22,7],[49.9,-107,49.9,-21,6],
  [14.42,-64.4,94,-64.4,7.3],[14.42,-109,126,-109,5.8],
  [16.4,-109,16.4,17,3.8],[82.4,-109,82.4,-60,5.3],
  [49.9,-22,49.9,17,5],[14.42,16,43.7,16,5.8],
  [41,16,69,-22,8.6],[67.6,-20,125.6,-95,8.6],[124.6,-93,124.6,-108,6]]
function path(b,[x,z,u,v,width],id){
  const yaw=atan2(u-x,v-z),length=hypot(u-x,v-z)
  const h=4.088+id*.0029,coast=id===8||id===9
  const w=(x+u)/2,d=(z+v)/2
  b.at(w,h,d,yaw)
  b.box(0,-.157,0,width,.314,length+.47,coast?0xd4b795:0xd9cdb5,coast?BRICK:PAVE)
  platform(w,d,width,length+.47,h,yaw)
  for(const s of [-1,1]){
    b.flat((width/2-.224)*s,.007,0,.448,length+.47,coast?0xffefcd:0xa0765d,PAVE)
    b.flat((width/2-.581)*s,.009,0,.143,length+.47,teal)
  }
}
function lantern(world,b,x,z){
  const start=b.p.length
  b.at(x,3.91,z)
  b.pole(0,0,0,.128,.524,steel,8)
  b.pole(0,.52,0,.082,3.14,steel,8,.058)
  b.pole(0,3.57,0,.157,.613,0xffdda1,10,.218,LIGHT)
  b.pole(0,4.18,0,.3,.113,steel,10,.136)
  const light=[x,7.84,z]
  lamps.push(light)
  breakable(b,start,solid(x,z,.264,.264,3.8,4.4,0,true),[x,3.91,z],5,{onBreak(){light.off=true;world.lightsChanged=true}})
}
function sculpture(world,b,x,z){
  b.at(x,3.916,z,.93)
  b.pole(0,0,0,7.29,.21,0xcab493,42)
  b.pole(0,.21,0,5.6,.295,steel,42)
  b.pole(0,.505,0,5.7,.11,ivory,42)
  b.pole(0,.616,0,5.28,.062,0x269da7,42,5.28,GLASS)
  b.pole(0,.678,0,1.52,1,steel,12,1.1)
  b.pole(0,1.678,0,1.22,.184,0xffc780,20,1.22,LIT)
  // Two interlocking copper sails, visible down the full length of the walk.
  const pt=(i,s,v)=>[s*(sin(i*PI)*3.18+i*1.72+v),1.81+i*11.77,s*1.22*cos(i*PI)+v*.41]
  for(const s of [-1,1])for(let i=0;i<20;i++){
    const a=i/20,d=a+.05
    const width=t=>.17+.54*sin(t*PI)
    const p=pt(a,s,-width(a)),q=pt(a,s,width(a)),u=pt(d,s,width(d)),v=pt(d,s,-width(d))
    b.quad(p,q,u,v,s>0?0xeb7035:0x148b8e,CHROME)
    b.rod(q,u,.067,0xffc055,6,.067,LIT)
    b.rod(p,v,.079,ivory,6)
  }
  b.oval(0,9.94,0,1.34,1.34,1.34,0xff8a30,2,true,CHROME)
  for(let i=0;i<14;i++){
    const a=i*TAU/14
    b.pole(4.85*sin(a),.684,4.85*cos(a),.162,.06,0x84f6ff,10,.162,LIGHT)
  }
  b.box(0,.502,5.75,4.9,.45,.16,steel)
  world.label(b,0,.486,5.844,4.23,.38,'M A R E A',ivory,'thin')
  solid(x,z,11.44,11.44,3.9,.69,0,true)
  solid(x,z,3.02,3.02,4.52,1.24,0,true)
  solid(x,z,8.9,8.9,5.72,12,0,true)
}
function terrace(world,b,x,z){
  const a=.87,y=4.11
  b.at(x,y,z,a)
  b.box(0,-.19,1.77,14.7,.38,12.6,0xc79462,WOOD)
  platform(x+sin(a)*1.77,z+cos(a)*1.77,14.7,12.6,y,a)
  b.box(0,1.69,-1.47,10.62,3.38,4.11,teal)
  b.box(0,1.99,.613,9.61,1.763,.109,0x274152,GLASS)
  b.box(0,1.086,.81,10.16,.124,.818,ivory)
  b.box(0,.514,.754,10.01,1.028,.24,wood,WOOD)
  b.box(0,3.39,-.96,12.09,.27,6.17,ivory)
  b.box(0,3.818,-.89,11.37,.717,5.46,teal)
  b.box(0,4.209,-.89,11.53,.1,5.68,ivory)
  world.label(b,0,3.836,1.853,6.12,.698,'CAFÉ DEL MAR',ivory)
  for(let i=0;i<27;i++){
    const c=i%2?ivory:0xd95839
    b.box((i-13)*.44,3.21,2.081,.44,.145,2.1,c)
    b.box((i-13)*.44,3.029,3.134,.44,.39,.069,c)
  }
  for(const s of [-1,1]){
    b.box(s*4.667,1.935,.746,.223,1.54,.21,ivory)
    for(let i=0;i<5;i++){
      const c=[0xff6721,0x60b1ad,0xe74142,0xffb345,0xfbdb8d][i]
      const u=s*(2.583+i*.296)
      b.pole(u,1.14,.907,.089,.37,c,8,.104)
      b.pole(u,1.51,.907,.073,.085,ivory,8,.06)
    }
  }
  const obstruction=(u,v,w,d,h)=>{
    const [px,,pz]=b.point(u,0,v)
    solid(px,pz,w,d,y,h,a)
  }
  obstruction(0,-1.17,10.66,4.77,4.3)
  for(const u of [-4.6,0,4.6]){
    const v=4.52
    b.pole(u,0,v,.104,.741,steel,8)
    b.pole(u,.741,v,.774,.083,ivory,18)
    b.pole(u,.824,v,.059,2.13,steel,8)
    for(let i=0;i<14;i++){
      const point=j=>[u+1.91*sin(TAU*j/14),2.29,v+1.91*cos(TAU*j/14)]
      b.tri([u,2.95,v],point(i),point(i+1),i%2?0xd35438:ivory)
    }
    for(const s of [-1,1]){
      const dx=u+1.08*s
      b.box(dx,.47,v,.592,.121,.616,wood)
      b.box(dx+s*.25,.73,v,.106,.61,.613,wood)
      for(const f of [-1,1])b.box(dx+.222*f,.228,v,.066,.451,.56,steel)
    }
    obstruction(u,v,2.762,1.37,1.12)
    obstruction(u,v,.132,.132,2.92)
  }
}
export function marina(world){
  const surface=new Batch(),details=new Batch(),r=rng(8834)
  promenade.forEach((v,i)=>path(surface,v,i))
  world.add(surface,false)
  sculpture(world,details,69.7,-5.7)
  terrace(world,details,100.3,-77.6)
  for(const [x,z] of [[22,-60],[38,-68],[53.77,-51],[78,-61],[53.8,-33],[29,-26.44],[37,-17.91],[45,3],
    [53.8,-95],[47.1,-74],[87.1,-80],[25,-104.7],[68,-104.7],[112.7,-105],[93.5,-93],[25,20.2]]){
    if(overlap(x,4,z,1.3))continue
    for(const s of [-1,1]){
      details.at(x+s*.747,3.935,z)
      shrub(details,0,0,0,.856,.808,Math.floor(113*x+s*z),true)
    }
    details.at(x,3.925,z)
    details.box(0,.19,0,3.32,.37,1.51,ivory)
    solid(x,z,3.34,1.53,3.84,.858)
    broadTree(details,x,4.113,z,r(5.41,7.79),x*17+z)
    solid(x,z,.452,.452,4.12,6.63,0,true)
  }
  for(const [i,[x,z,u,v]] of promenade.slice(8,10).entries()){
    const n=i?8:4,angle=atan2(u-x,v-z)
    for(let j=0;j<n;j++){
      const t=(j+.37)/n
      const px=x+(u-x)*t,pz=z+(v-z)*t
      const point=k=>[px-k*cos(angle),pz+k*sin(angle)]
      const [tx,tz]=point(4.98)
      if(hypot(tx-69.7,tz+5.7)<9)continue
      const h=terrain(tx,tz)
      palm(details,tx,h,tz,r(6.7,11.85),234+i*21+j)
      solid(tx,tz,.49,.49,h-.2,8.03,0,true)
      const [sx,sz]=point(3.43)
      if(j%2===0)bench(details,sx,4.115,sz,angle+PI/2)
      else lantern(world,details,sx,sz)
      if(j%3!==1){
        const [qx,qz]=point(7.7)
        details.at(qx,terrain(qx,qz),qz)
        shrub(details,0,0,0,1.31,1.23,j+1,true)
        solid(qx,qz,2.3,2.3,terrain(qx,qz),1.25,0,true)
      }
    }
  }
  for(const [x,z,a] of [[54.1,-13.1,PI/2],[58.36,-18.95,PI],[62,-18.95,PI],[81.3,-53,PI/2],[36,-61.36,PI],[21,-25.15,0],[20.9,18.3,PI],[70,-67.43,0]]){
    bench(details,x,4.1,z,a)
  }
  for(const p of [[54.1,-10],[64.1,-18.95],[25,-25.1],[47.3,-37],[46.9,-60],[39,-61.6],[82.3,-59.1],[78.9,-44],[114.4,-95.24],[60,-67.41],[25.7,18.54],[47.4,-91.3]])lantern(world,details,...p)
  world.addDetail(details,64,-45,468)
}
