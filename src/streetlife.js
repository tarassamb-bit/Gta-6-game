import {lampHinge,breakable} from './damage.js'
import {coco,garden} from './botanical.js'
import {Batch,GLASS,LIT,WOOD,CHROME,FACADE,LIGHT,PAVE,BRICK,TRUNK} from './geo.js'
import {cityX,cityZ,solid,terrain,inShowcase} from './world.js'
import {rng,PI,sin,cos,max,min,tint,blend,abs,round,TAU} from './math.js'
import {shadeTree} from './city-trees.js'
import {palm,shrub} from './nature.js'
const cream=0xf5ebce,iron=0x30414d,timber=0xb46a3c

export const seats=[]
export function bench(b,x,y,z,yaw){
  const start=b.p.length,seat={x,y,z,yaw:yaw+PI}
  seats.push(seat)
  b.at(x,y,z,yaw)
  for(const s of [-1,1]){
    for(const f of [-1,1])b.box(s*.84,.225,f*.21,.086,.45,.075,iron)
    b.box(s*.84,.405,0,.099,.098,.63,iron)
    b.rod([s*.84,.39,-.22],[s*.84,1.08,-.32],.045,iron,6)
    b.rod([s*.84,.68,-.25],[s*.84,.68,.21],.036,iron)
    b.rod([s*.84,.68,.21],[s*.84,.41,.21],.036,iron)
  }
  for(let i=0;i<4;i++)b.box(0,.486,-.216+i*.144,2.1,.066,.132,timber,WOOD)
  for(let i=0;i<3;i++)b.box(0,.682+i*.146,-.22-i*.024,2.1,.122,.057,timber,WOOD)
  seat.body=solid(x,z,2.1,.66,y,1,yaw)
  breakable(b,start,seat.body,[x,y,z],5,{kind:'wood'})
}
function bin(b,x,z){
  const start=b.p.length
  b.at(x,4.15,z)
  b.pole(0,0,0,.28,.84,0x366167,12,.322)
  b.pole(0,.79,0,.343,.066,iron,12)
  b.pole(0,.856,0,.28,.16,0x162636,12)
  b.pole(0,1.016,0,.341,.11,0x557c7e,12,.24)
  for(let i=0;i<8;i++)b.pole(.298*sin(i*PI/4),.15,.298*cos(i*PI/4),.017,.65,iron,4)
  breakable(b,start,solid(x,z,.62,.62,4,1.1,0,true),[x,4.14,z],2)
}
export const lamps=[]
function lamp(world,b,x,z,yaw,traffic){
  const start=b.p.length
  b.at(x,4.14,z,yaw)
  const light=b.point(0,6.484,2.37)
  lamps.push(light)
  b.pole(0,0,0,.18,.4,iron,8,.134)
  b.pole(0,.4,0,.101,6.12,iron,8,.055)
  b.rod([0,5.75,0],[0,6.52,.62],.046,iron)
  b.rod([0,6.52,0],[0,6.73,2.29],.063,iron)
  b.box(0,6.69,2.37,.38,.16,1.01,iron)
  b.box(0,6.592,2.37,.31,.06,.92,0xffe6a5,LIGHT)
  if(traffic){
    b.rod([0,5.38,0],[0,5.38,5.69],.067,iron)
    b.rod([0,4.8,0],[0,5.38,2.32],.041,iron)
    b.at(x,4.14,z,yaw+PI/2)
    for(const l of [1.01,5.19]){
      b.box(-l,4.95,0,.49,1.18,.34,0xe29d32)
      b.box(-l,4.95,.18,.423,1.13,.089,0x252731)
      for(let i=0;i<3;i++){
        b.oval(-l,5.3-i*.34,.238,.137,.137,.048,i===2?0x43f392:i===0?0x932c23:0x80522a,1,true,i===2?LIT:0)
        b.box(-l,5.46-i*.34,.32,.32,.026,.26,iron)
      }
    }
  }
  const post=solid(x,z,.29,.29,4,6.85,0,true)
  lampHinge(world,b,start,post,light)
}
function treeBed(b,x,z,beach){
  b.at(x,4.16,z)
  if(beach){
    b.pole(0,-.01,0,1.13,.37,0xf0dec0,14,1.21)
    b.pole(0,.35,0,1.23,.083,cream,14)
    b.pole(0,.426,0,1.105,.016,0x654a36,14)
    b.pole(0,.27,0,1.198,.054,0x8e7555,30)
    b.pole(0,.34,0,1.213,.014,0xaa916b,30)
    if(z<140||z>300)shrub(b,0,.42,0,.99,.67,Math.floor(z),true)
    solid(x,z,2.47,2.47,4,.79,0,true)
    solid(x,z,.63,.63,4,6.42,0,true)
  }else{
    b.flat(0,.009,0,1.61,1.61,0x635845)
    for(let i=0;i<6;i++)b.flat(0,.018,i*.26-.65,1.61,.14,0x46534c)
    solid(x,z,.48,.48,4,6,0,true)
  }
}
function hydrant(b,x,z){
  const start=b.p.length
  b.at(x,4.15,z)
  b.pole(0,0,0,.162,.065,iron)
  b.pole(0,.065,0,.116,.52,0xda3227)
  b.pole(0,.58,0,.149,.065,0xb1261c)
  b.pole(0,.645,0,.138,.114,0xe34629,8,.058)
  b.rod([-.216,.395,0],[.216,.395,0],.086,0xd63121,8,.086,0,true)
  b.pole(0,.75,0,.037,.06,iron,6)
  breakable(b,start,solid(x,z,.32,.32,4,.87,0,true),[x,4.14,z],7)
}
export function avenues(world){
  const r=rng(754)
  let seed=886
  function plant(x,z,h,beach=false,isPalm=true){
    const b=world.tile(x,z,192),key=seed++
    treeBed(b,x,z,beach)
    if(isPalm){
      const low=new Batch()
      if((beach||x===-7.26||x>6)&&z>45&&z<360){
        coco(low,x,4.13,z,h,key,false)
        world.lod(x,z,low,()=>{
          const high=new Batch();coco(high,x,4.13,z,h,key)
          if(beach)garden(high,x,4.587,z,key,1)
          return high
        },57)
        return
      }
      palm(low,x,4.13,z,h,key,false)
      world.lod(x,z,low,()=>{const high=new Batch();palm(high,x,4.13,z,h,key);return high},75)
    }else shadeTree(world.tile(x,z,321,64),x,4.15,z,Math.max(h,5.75),key,key%11===2)
  }
  for(let i=0;i<6;i++){
    const z=cityZ[i]+40
    for(const [j,offset] of [-26,-7,14,27].entries()){
      const p=z+offset
      if(i===4&&offset===14)continue
      plant(12.59,p,(i===4&&j===1)?6.82:r(6.7,11.8),true)
    }
    for(const p of [z-17,z+1,z+21]){
      // The plaza's scanned seating replaces this bench; keep its seat so a resident still sits here.
      if(inShowcase(12.71,p))seats.push({x:12.891,y:4.16,z:p-.62,yaw:PI/2+PI})
      else bench(world.tile(12,p),12.71,4.16,p,PI/2)
    }
    if(!inShowcase(12.79,z+3))bin(world.tile(12,z+3),12.79,z+3)

    if(z<=0)continue
    const b=world.tile(14,z)
    for(const offset of [-21,20]){
      const gap=z===240&&offset===20?.84:0
      const center=z+offset+gap*.5
      b.at(14.25,4.12,center)
      b.box(0,.186,0,.46,.43,29-gap,0xdebea0)
      b.box(0,.429,0,.57,.11,29.3-gap,cream)
      solid(14.25,center,.52,29-gap,4.1,.48)
    }
  }
  for(const x of cityX)for(let j=1;j<cityZ.length;j++){
    const z=cityZ[j]-40
    for(const s of [-1,1]){
      if((x===0&&s===1)||(x===-320&&s===-1))continue
      const px=x+s*7.26
      for(const offset of [-22,1,22])plant(px,z+offset,r(5.2,9.3),false,x===0||r()>.57)
      lamp(world,world.tile(px,z-10,258),px,z-10,-PI*s/2,false)
      lamp(world,world.tile(px,z+31,210),px,z+31,-PI*s/2,true)
      hydrant(world.tile(px,z-29),px,z-29)
      if(r()>.55)bench(world.tile(px,z+13),px,4.16,z+13,-PI*s/2)
    }
    const p=z-31
    if(x===0){
      const b=world.tile(x,p,210)
      const first=b.p.length
      b.at(6.55,4.15,p)
      // Mount the street name above the lane so it reads between palms.
      // Keep the entire curb path clear and the sign above traffic.
      b.pole(0,0,0,.158,.39,iron,10,.136)
      b.pole(0,.39,0,.091,5.51,iron,10,.073)
      b.pole(0,5.9,0,.11,.08,iron,12)
      b.rod([0,5.72,0],[-5.79,5.72,0],.073,iron,9,.052,true)
      b.rod([0,4.52,0],[-2.63,5.72,0],.043,iron,8)
      for(const x of [-2.84,-5.45])b.pole(x,5.3,0,.039,.517,iron)
      for(const a of [0,PI]){
        b.at(2.405,4.15,p,a)
        if(!a)b.box(0,4.967,0,3.469,.786,.126,cream)
        b.box(0,4.967,.066,3.414,.731,.022,0x12675b)
        world.label(b,0,4.967,.081,2.91,.488,'Ocean Drive')
        for(const x of [-1.592,1.592])b.oval(x,4.967,.089,.028,.028,.012,cream,0)
      }
      const sign=[solid(6.55,p,.31,.31,4,6,0,true),solid(2.405,p,3.469,.126,8.724,.786)]
      breakable(b,first,sign,[6.55,4.15,p],7)
    }
  }
  for(const z of cityZ)for(let i=1;i<cityX.length;i++){
    const x=cityX[i]-40
    for(const s of [-1,1]){
      if((z===360&&s===1)||(z===-120&&s===-1))continue
      const p=z+s*7.42
      lamp(world,world.tile(x,p,230),x,p,s>0?PI:0,false)
      for(const offset of [-19,19])plant(x+offset,p,r(4.5,8),false,r()>.72)
    }
  }
  plant(6.78,223.18,7.63,false)
  plant(6.76,253.29,8.13,false)
}
