import {Batch,FACADE,STONE,WOOD,LIGHT,PANTILE} from './geo.js'
import {PI,sin,cos,rng,tint} from './math.js'
import {height,solid} from './world.js'
import {villa} from './landmarks.js'
import {lamps} from './streetlife.js'
import {coco} from './botanical.js'
import {gardens,bouquet,vines,bed,pink,red} from './cape-gardens.js'
import {cottages,plazaY} from './cape-layout.js'

const iron=0x203b43,cream=0xffefcf,blue=0x1b6481,clay=0xc06440,wood=0x915732
function shutters(b,x,y,z,c){
  for(const s of [-1,1]){
    const u=x+s*.918
    b.face(u,y,z+.145,.368,1.62,tint(c,.6))
    for(let k=0;k<13;k++){
      const v=y-.76+k*.126
      b.quad([u-.174,v,z+.19],[u+.174,v,z+.19],[u+.174,v+.092,z+.148],[u-.174,v+.092,z+.148],tint(c,1.14))
    }
    for(const dy of [-.68,.68])b.face(u+s*.152,y+dy,z+.194,.126,.052,iron)
  }
}
function balcony(b,w,d,color,r){
  const span=w*.375,z=d/2
  b.box(0,3.48,z+.55,2*span+.3,.2,1.39,cream,STONE,0xb99377)
  b.box(0,3.63,z+.55,2*span+.38,.1,1.46,0xca6845)
  for(const s of [-1,1]){
    b.rod([s*span,3.67,z+.08],[s*span,3.67,z+1.23],.038,iron,6)
    b.rod([s*span,4.59,z+.08],[s*span,4.59,z+1.23],.042,iron,6)
    for(let j=0;j<=5;j++)b.pole(s*span,3.69,z+.13+.22*j,.018,.9,iron,5)
    b.rod([s*(span-.32),2.88,z],[s*(span-.32),3.42,z+1.06],.054,wood,6)
    const cx=s*(span-.7)
    b.box(cx,3.98,z+1.28,1.32,.27,.325,clay)
    b.box(cx,4.115,z+1.28,1.39,.075,.36,0xd58455)
    for(let i=-1;i<=1;i++)bouquet(b,cx+i*.41,4.18,z+1.3,.286,r,i===0?pink:red)
  }
  for(const y of [3.77,4.43,4.6])b.box(0,y,z+1.23,span*2+.05,.045,.045,iron)
  for(let j=0;j<=24;j++){
    const x=(j/12-1)*span
    b.box(x,4.12,z+1.23,.032,.91,.032,iron)
    if(j%3===0)b.pole(x,4.039,z+1.23,.055,.17,color,5)
  }
}
function cottage(world,b,fine,[x,z,w,d,n,a,c],i){
  const r=rng(8430+i*883),y=plazaY,h=n*3.35,f=d/2
  villa(world,x,z,a,w,d,n,671+i*79,y,c)
  b.at(x,y,z,a);fine.at(x,y,z,a)
  b.box(0,.18,0,w+.088,1.04,d+.088,0xd4c0a1,STONE,0x947d65)
  b.box(0,.71,0,w+.123,.081,d+.123,0xf6e6c6,STONE)
  b.box(0,.63,0,w+.096,.097,d+.096,c)
  for(const s of [-1,1])for(const t of [-1,1]){
    for(let j=0;j<2*n+2;j++){
      const v=.77+j*.39
      b.box(s*(w/2-.155),v+.18,t*(d/2-.155),.45,.356,.45,0xf2e5ca,STONE)
    }
  }
  // Door panels, brass fittings, raised number tile and a projecting lamp.
  const tone=tint(c,.71)
  for(const u of [-.31,.31])for(const v of [.695,1.87]){
    fine.face(u,v,f+.356,.529,1.044,tone)
    fine.face(u,v,f+.364,.449,.965,tint(c,1.08))
  }
  fine.box(.511,1.22,f+.377,.094,.28,.044,iron)
  fine.oval(.51,1.24,f+.436,.061,.061,.07,0xe5b25e,1,true)
  const lamp=-1.053
  b.box(lamp,2.369,f+.237,.25,.365,.238,0xffdc92,LIGHT)
  for(const v of [2.161,2.572])b.box(lamp,v,f+.236,.301,.073,.279,iron)
  for(const s of [-1,1])fine.box(lamp+.11*s,2.369,f+.36,.022,.399,.025,iron)
  lamps.push(b.point(lamp,2.369,f+.32))
  // Tuck the enamel plaque onto the lintel, clear of the shutters.
  fine.box(0,2.66,f+.25,.478,.263,.083,cream)
  fine.face(0,2.66,f+.301,.436,.229,blue)
  world.label(fine,0,2.66,f+.318,.119+(i>8?.1:0),.206,String(i+1),cream)
  for(const s of [-1,1]){
    b.box(s*.79,2.796,f+.614,.104,.121,1.273,wood,WOOD)
    b.rod([s*.79,2.432,f+.105],[s*.79,2.797,f+1.045],.051,wood,6)
  }
  b.box(0,2.86,f+.676,2.35,.098,1.39,wood,WOOD)
  b.quad([-1.26,3.126,f],[1.26,3.126,f],[1.26,2.91,f+1.441],[-1.26,2.91,f+1.441],clay,PANTILE)
  for(let k=-6;k<=6;k++){
    const u=k*.194
    b.rod([u,3.111,f],[u,2.904,f+1.446],.062,tint(clay,k%2?.94:1.04),6,.072,0,true)
  }
  if(n===2)balcony(b,w,d,c,r)
  if(i%4!==1)vines(fine,(i%2?1:-1)*(w/2-.24),f+.245,h,i%2?1:-1,r)
  for(let side=0;side<4;side++){
    fine.at(x,y,z,a+side*PI/2)
    const count=side%2?2:3,span=side%2?d:w,F=side%2?w/2:f
    for(let j=0;j<count;j++)for(let level=0;level<n;level++){
      if(side===0&&j===1&&level===0)continue
      const u=span*((j+.5)/count-.5),v=1.766+level*3.35
      shutters(fine,u,v,F,c)
      if(!level&&(side===0||(j+i+side)%3===0)){
        fine.box(u,.841,F+.265,1.32,.224,.32,0xad6244,WOOD)
        fine.box(u,.946,F+.265,1.37,.054,.364,0xdd8c60)
        for(let k=-1;k<=1;k++)bouquet(fine,u+.402*k,.982,F+.28,r(.182,.254),r,i%2?pink:red)
      }
    }
  }
}

export function capeHouses(world,b,fine){
  cottages.forEach((site,i)=>cottage(world,b,fine,site,i))
  const palms=[
    [495.05,-17.07,8.94],[504.95,-17.07,8.15],
    [492.19,-39.4,8.83],[507.81,-39.4,9.12],
    [474.1,-33.5,8.36],[531.85,-17.09,7.44],[504.03,-56.91,8.34],
    [514.15,-7.2,8.01],[488.8,-10.24,7.29],[525.7,-38.7,9.2]
  ]
  for(const [i,[x,z,h]] of palms.entries()){
    if(i<4)bed(b,x,z,plazaY,i<2?5.33:3.98,1.62,i<2?PI/2:0,708+i,true)
    solid(x,z,.56,.56,height(x,z),h,0,true)
  }
  function crowns(near){
    const leaves=new Batch()
    for(const [i,[x,z,h]] of palms.entries())coco(leaves,x,height(x,z)-.06,z,h,611+i*71,near)
    return leaves
  }
  world.lod(500,-30,crowns(false),()=>crowns(true),94)
  for(const [i,[x,z,w,d,a]] of [
    [488.7,-24.06,4.2,1.27,-.11],[511.23,-23.57,4.67,1.25,0],
    [486.68,-38.95,3.88,1.17,.08],[513.2,-39.17,2.48,1.2,-.12],
    [497.17,-40.85,1.85,1.26,0],[502.83,-40.85,1.85,1.26,0],
    [478.2,-36.79,3.57,1.17,0],[525.69,-24.93,2.92,1.14,0],
    [481.9,-51.87,4.33,1.04,0]
  ].entries())bed(b,x,z,plazaY,w,d,a,409+i*63)
  gardens(world,b,fine)
}
