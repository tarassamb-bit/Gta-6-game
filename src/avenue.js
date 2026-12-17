import {Batch,GLASS,WINDOWS,WOOD,LIT,CHROME,LIGHT,FACADE} from './geo.js'
import {buildings,solid,overlap} from './world.js'
import {rng,PI,TAU,sin,cos,max,min,tint,abs} from './math.js'
const white=0xffeed1,teal=0x187577,black=0x273c49,red=0xbe403f,brass=0xc99343

function entrance(world,b,key){
  const r=rng(key)
  const c=r.pick([teal,0x1d5366,0x815439,0x384456,0x99473d])
  b.box(0,3.54,1.12,8.7,.64,2.44,c)
  b.box(0,3.146,1.12,8.76,.17,2.53,brass)
  b.box(0,.107,.63,6.35,.2,1.26,0xb6b0a7)
  b.face(0,1.67,.196,3.28,3.34,0x31707b,GLASS)
  for(const s of [-1,1]){
    b.box(s*1.72,1.56,.331,.17,3.12,.51,brass)
    b.box(s*3.94,1.57,.96,.272,3.14,.287,c)
    for(const [u,v,w,d] of [[s*3.94,.96,.287,.287],[s*1.72,.34,.19,.56],[0,.19,3.35,.17]]){
      const [x,,z]=b.point(u,0,v)
      if(s>0||u!==0)solid(x,z,w,d,4.1,3.2,Math.atan2(b.s,b.co))
    }
    b.box(s*.17,1.34,.24,.047,.876,.068,white)
    b.pole(s*2.83,0,.64,.331,.62,0x928478,10,.482)
    b.oval(s*2.83,.974,.64,.533,.532,.53,0x4c8839,1,true)
    b.box(s*2.02,2.21,.244,.269,.471,.231,0xffdd90,LIT)
  }
  b.box(0,1.57,.209,.091,3.14,.044,brass)
  b.box(0,2.49,.21,3.37,.112,.059,brass)
  const label=r.pick(['C A S A   S O L','O C É A N O','L U Z','PACÍFICO','A Z U L','MIRADOR','ALTURA','O R O','CENTRAL'])
  world.label(b,0,3.54,2.354,min(label.length*.411,6),.61,label,white,'thin')
}
function cinema(world,x,z,a){
  const b=world.tile(x,z,240).at(x,4.16,z,a)
  b.box(0,4.02,1.3,14,2.13,3.31,0x983436)
  b.box(0,4.02,1.35,13.75,1.77,3.35,white,LIT)
  b.box(0,5.25,1.39,14.55,.381,3.72,black)
  b.box(0,2.906,1.39,14.55,.261,3.72,black)
  for(const y of [2.91,5.21])for(let i=0;i<35;i++)b.oval(-6.91+i*.405,y,3.259,.078,.078,.074,0xffce52,0,true,LIGHT)
  world.label(b,0,4.37,3.04,7.23,.735,'CINEMA RÍO',black)
  world.label(b,0,3.661,3.04,7.69,.526,'LAST TRAIN TO SOL',red)
  for(const s of [-1,1]){
    b.box(s*6.01,1.45,.36,.78,3.13,.97,red)
    const [u,,v]=b.point(s*6.01,0,.36)
    solid(u,v,.78,.97,4.1,3.2,a)
    b.box(s*3.74,1.54,.34,1.37,1.85,.21,brass)
    b.face(s*3.74,1.54,.456,1.202,1.72,teal)
    b.face(s*3.74,1.12,.469,1.21,.492,0xee8a5e)
    b.oval(s*3.74,1.64,.473,.386,.385,.012,0xf6c244,1,true)
  }
  b.face(0,1.34,.293,4.22,2.69,0x312431,GLASS)
  // Posters, pillars and doors project from the facade.
  solid(x+sin(a)*.45,z+cos(a)*.45,14,.9,4.16,3.2,a)
  for(let i=0;i<5;i++)b.box(-2.11+i*1.06,1.34,.345,.098,2.66,.134,brass)
}
export function frontage(world){
  let key=317
  for(const o of buildings){
    if(o.custom||o.top<30)continue
    for(const j of [0,1,2,3]){
      const a=PI*j/2,px=o.x+sin(a)*o.w,pz=o.z+cos(a)*o.d
      const gap=j%2?abs(px-Math.round(px/80)*80):abs(pz-Math.round((pz-40)/80)*80-40)
      if(o.x>0?j>1:gap>16)continue
      if(j===2&&abs(o.x+105)<1&&o.z< -74){
        cinema(world,px,pz,a);continue
      }
      const b=world.tile(px,pz,141).at(px,4.153,pz,a)
      entrance(world,b,key+=17637)
      for(const s of [-1,1]){
        const [x,,z]=b.point(s*2.83,0,.64)
        solid(x,z,.94,.94,4,1.66,0,true)
      }
    }
  }
}
