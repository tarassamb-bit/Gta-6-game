import {roads} from './world.js'
import {min,max,abs,hypot,atan2,mix,sin,cos} from './math.js'

// Brake for people approaching the lane in front of the car. When the
// bumper has already passed the crossing, a person waiting next to the
// door needs the car to clear the crossing. fitsVehicle still enforces
// physical separation at every step, including during a turn.
export function crossingSpeed(c,q){
  if(abs(q.x-q.crossAt)>5.92||abs(q.z-c.z)>17||abs(q.x-c.x)>10)return Infinity
  const dx=q.x-c.x,dz=q.z-c.z,s=sin(c.yaw),a=cos(c.yaw)
  const along=-(dx*s+dz*a)
  if(along<=2.29+q.radius||abs(dx*a-dz*s)>4.5)return Infinity
  return max(0,(along-4.95)*1.66)
}

// Sample the actual road alignments, fillet their junctions, then offset
// each direction to its own lane. Arc-length sampling avoids faster corners.
function closeLoop(sections,reverse=false){
  let raw=[]
  function append(x,z){
    const from=raw.at(-1)
    if(from){
      const d=hypot(from.x-x,from.z-z)
      if(d<1.38)return
      const n=Math.ceil(d/3.2)
      for(let j=1;j<n;j++)raw.push({x:mix(from.x,x,j/n),z:mix(from.z,z,j/n)})
    }
    raw.push({x,z})
  }
  for(const path of sections)for(const p of path)append(p.x,p.z)
  const start=raw[0]
  append(start.x,start.z)
  const end=raw.at(-1)
  if(hypot(start.x-end.x,start.z-end.z)<1.4)raw.pop()
  if(reverse)raw.reverse()
  const n=raw.length
  for(let t=0;t<4;t++){
    raw=raw.map((p,i)=>{
      const a=raw[(i+n-1)%n],b=raw[(i+1)%n]
      return {x:.26*(a.x+b.x)+.48*p.x,z:.26*(a.z+b.z)+.48*p.z}
    })
  }
  const lane=raw.map((p,i)=>{
    const a=raw[(i+n-1)%n],b=raw[(i+1)%n],dx=b.x-a.x,dz=b.z-a.z
    const scale=1.845/hypot(dx,dz)
    return {x:p.x-dz*scale,z:p.z+dx*scale,yaw:atan2(-dx,-dz)}
  })
  let length=0
  for(let i=0;i<n;i++){
    const p=lane[i],b=lane[(i+1)%n]
    p.s=length
    p.d=hypot(p.x-b.x,p.z-b.z)
    length+=p.d
  }
  function at(s){
    s=(s+length)%length
    let lo=0,hi=n
    while(hi-lo>1){const j=(lo+hi)>>1;if(lane[j].s>s)hi=j;else lo=j}
    const a=lane[lo],b=lane[hi%n],t=(s-a.s)/a.d
    let turn=b.yaw-a.yaw
    if(abs(turn)>Math.PI)turn-=Math.sign(turn)*2*Math.PI
    return {x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),yaw:a.yaw+t*turn}
  }
  return {length,at,country:true}
}
export function scenicRoutes(){
  const path=name=>roads.find(r=>r.name===name).path
  const closest=(path,x,z)=>path.reduce((i,p,j)=>hypot(x-p.x,z-p.z)<hypot(x-path[i].x,z-path[i].z)?j:i,0)
  const coast=path('Estuary Drive'),ridge=path('Ridge Route')
  const bridge=path('Vermilion Bridge').slice().reverse()
  const cape=closest(coast.slice(0,coast.findIndex(p=>p.x>400&&p.z> -108)),470,-120)
  const hill=closest(coast,232,-403)
  const bay=[coast.slice(0,cape+1),bridge]
  const mountains=[ridge,coast.slice(0,hill+1).reverse()]
  const sunset=[path('Sunset Road')]
  const orchard=path('Orchard Pass'),valley=path('Valley Road'),hills=path('Las Colinas')
  const west=[orchard.slice(0,closest(orchard,-433,22)+1),hills.slice(closest(hills,-410,204)).reverse(),valley.slice().reverse(),[{x:-320,z:200}]]
  return [closeLoop(bay),closeLoop(bay,true),closeLoop(mountains,true),closeLoop(sunset),closeLoop(west)]
}
