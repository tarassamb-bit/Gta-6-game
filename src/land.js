import {breakable} from './damage.js'
import {Batch,ROAD,PAVE,LAND,STRIP,WOOD,LIGHT} from './geo.js'
import {terrain,roads,cityX,cityZ,solid} from './world.js'
import {abs,min,max,sin,cos,PI,TAU,smooth,mix,clamp,unit,noise,blend,rng,tint,hypot} from './math.js'
const asphalt=0x505664,white=0xf2eee1,gold=0xffc14b,stone=0xc4bcb0

export function groundColor(x,z,y){
  const n=noise(x*.015,z*.015),lush=noise(x*.04,z*.04)
  let c=blend(0x97ae50,0x538755,n)
  c=blend(c,0xd3b970,smooth(.52,.96,lush)*.76)
  c=blend(c,0x947d6c,smooth(64,156,y)*.72)
  c=blend(c,0xf6d996,smooth(3.8,1.9,y))
  if(x>8&&z>42&&z<396)c=blend(c,0xffe2a8,smooth(11,18,x))
  return c
}

function landTile(x0,z0,step){
  const b=new Batch(),n=96/step
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
    const x=x0+i*step,z=z0+j*step,y=terrain(x,z)
    const normal=unit([terrain(x-2,z)-terrain(x+2,z),4,terrain(x,z-2)-terrain(x,z+2)])
    const v=b.vertex([x,y,z],normal,groundColor(x,z,y),LAND)
    if(i&&j)b.i.push(v-n-2,v-1,v,v-n-2,v,v-n-1)
  }
  for(let i=0;i<n;i++)for(const [x,z,dx,dz] of [[x0+i*step,z0,step,0],[x0+i*step,z0+96,step,0],[x0,z0+i*step,0,step],[x0+96,z0+i*step,0,step]]){
    const y=terrain(x,z),h=terrain(x+dx,z+dz)
    b.quad([x,y-8,z],[x+dx,h-8,z+dz],[x+dx,h,z+dz],[x,y,z],groundColor(x,z,y),LAND)
  }
  return b
}
export function landscape(world){
  for(let x=-960;x<864;x+=96)for(let z=-960;z<768;z+=96){
    let high=-99
    for(let i=0;i<=96;i+=24)for(let j=0;j<=96;j+=24)high=max(high,terrain(x+i,z+j))
    if(high<-4)continue
    world.lod(x+48,z+48,landTile(x,z,8),()=>landTile(x,z,2),243,false)
  }
}
function cityRoads(b){
  b.flat(-160,4,120,332,492,asphalt,ROAD)
  for(const x of cityX.slice(1))for(const z of cityZ.slice(1)){
    b.box(x-40,4.003,z-40,68,.294,68,0xb6b1a8,PAVE,0x85848a,false)
    b.flat(x-40,4.155,z-40,67.26,67.26,0xdbd1be,PAVE)
  }
  b.box(10.27,4.003,126,8.54,.294,480,0xcac1b2,PAVE,0x9f978c,false)
  b.flat(10.33,4.155,126,7.89,480,0xe2d6c3,PAVE)
  b.flat(45.98,4,-120,80,12,asphalt,ROAD)
  for(const vertical of [true,false]){
    for(const a of vertical?cityX:cityZ)for(const d of (vertical?cityZ:cityX).slice(1)){
      b.at(vertical?a:d-40,4,vertical?d-40:a,vertical?0:PI/2)
      for(const s of [-1,1]){
        b.flat(s*.119,.013,0,.098,59,gold,STRIP)
        b.flat(s*3.79,.013,0,.095,53,white,STRIP)
        b.flat(s*5.79,.008,0,.4,68,0x8e8d8c,ROAD)
        for(let i=-24;i<=24;i+=8){
          b.flat(s*4.06,.012,i,.58,.087,white,STRIP)
          b.flat(s*5.45,.012,i,.48,.087,white,STRIP)
        }
        b.flat(s*1.94,.014,-s*28.88,3.8,.34,white,STRIP)
        if((vertical&&a===0)&&s>0)continue
        for(let i=0;i<11;i++)b.flat((i-5)*.88,.014,s*32,.46,2.54,white,STRIP)
      }
    }
  }
  b.at(0,0,0)
}
export function streets(world){
  let b=new Batch()
  cityRoads(b)
  world.add(b,false)
  for(const r of roads){
    if(r.type==='city')continue
    const w=r.width/2,red=0xc83f2b,bridge=r.type==='suspension'
    for(let i=0;i<r.n;i++){
      if(i%36===0)b=new Batch()
      const a=r.path[i],c=r.path[i+1],pt=(p,d,h=0)=>[p.x+p.rx*d,p.y+h,p.z+p.rz*d]
      const strip=(left,right,h,col,k=0)=>b.quad(pt(a,left,h),pt(a,right,h),pt(c,right,h),pt(c,left,h),col,k)
      const above=bridge||a.y>terrain(a.x,a.z)+1
      strip(-w,w,.003,asphalt,ROAD)
      const junction=roads.some(j=>j!==r&&j.type!=='city'&&[j.path[0],j.path[j.n]].some(p=>hypot(a.x-p.x,a.z-p.z)<7))
      for(const s of [-1,1]){
        if(!junction){
          strip(s*.07,s*.19,.027,gold,STRIP)
          strip(s*(w-.47),s*(w-.33),.028,white,STRIP)
        }
        const edge=w*s
        b.quad(pt(a,edge,-1.2),pt(c,edge,-1.2),pt(c,edge,.003),pt(a,edge,.003),0x897e70)
        if(above&&!junction&&i>2&&i<r.n-3){
          const first=b.p.length
          strip(edge,edge-.28*s,.3,stone)
          for(const d of [edge,edge-.28*s])b.quad(pt(a,d),pt(c,d),pt(c,d,.3),pt(a,d,.3),stone)
          b.rod(pt(a,edge,.27),pt(a,edge,1.1),.072,bridge?red:stone,5)
          for(const h of [.65,1.05])b.rod(pt(a,edge,h),pt(c,edge,h),.062,bridge?red:0x646a6b,5)
          const [x,y,z]=pt(a,edge)
          const [X,Y,Z]=pt(c,edge),mid=[(x+X)/2,(y+Y)/2,(z+Z)/2]
          const rail=solid(mid[0],mid[2],.35,hypot(X-x,Z-z)+.03,min(y,Y),1.11+abs(y-Y),Math.atan2(X-x,Z-z))
          breakable(b,first,rail,mid,8.5,{travel:.5})
        }
      }
      if(above){
        strip(-w,w,-1.2,0x8f8475)
        if(i%9===0&&!bridge)for(const s of [-1,1]){
          b.pole(a.x+s*3,-12,a.z,.75,11+a.y,stone)
          solid(a.x+s*3,a.z,1.51,1.51,-12,11+a.y,0,true)
        }
      }
      if(i%36===35||i===r.n-1)world.add(b)
    }
    if(!bridge)continue
    b=new Batch()
    for(const x of [198,367]){
      const p=r.path.reduce((a,b)=>abs(a.x-x)<abs(b.x-x)?a:b)
      b.box(x,1,-120,7,6,22,0xaaa19b)
      solid(x,-120,7,22,-2,6)
      for(const s of [-1,1]){
        b.box(x,36,-120+s*7.7,4.2,68,2.75,red)
        solid(x,-120+s*7.7,4.2,2.75,2,68)
        b.box(x,69.8,-120+s*7.7,4.5,.76,3.1,0xfe7441)
        b.pole(x,70.15,-120+s*7.7,.25,.58,0xff4b24,8,.27,LIGHT)
      }
      for(const y of [p.y-2,39,52,65])b.box(x,y,-120,3,2.4,14,red)
      for(const y of [42,55])for(const s of [-1,1])b.rod([x,y,-120+s*7],[x,y+8,-120-s*7],.52,red,5)
    }
    function cable(x){return x<198?12+57*((x-104)/94)**1.62:x>367?12+57*((460-x)/93)**1.62:28+41*((x-282.5)/84.5)**2}
    for(const s of [-1,1])for(let x=104;x<460;x+=4){
      const z=-120+s*7.7
      b.rod([x,cable(x),z],[x+4,cable(x+4),z],.34,red)
      const p=r.path[Math.round((x-80)/390*r.n)]
      b.rod([x,cable(x),z],[x,p.y-1,-120+s*5.85],.097,red,5)
    }
    world.add(b)
  }
}
