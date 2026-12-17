import {abs,clamp,sin,cos,hypot,min,max} from './math.js'
import {height,overlapBox,boxHits} from './world.js'

// Contact normal points out of the obstacle. Choose the shallowest of the
// four separating axes for boxes, or the nearest point for a round post.
const dims=c=>c?.type===4?[.52,1.12]:[1,2.285]
export function contact(x,z,yaw,o,hw=1,hd=2.285){
  const a=cos(yaw),b=sin(yaw),dx=x-o.x,dz=z-o.z
  const side=dx*a-dz*b,along=dx*b+dz*a
  let nx=0,nz=0,depth=Infinity
  if(o.circle){
    const u=side-clamp(side,-hw,hw),v=along-clamp(along,-hd,hd)
    const len=hypot(u,v)
    if(len>.00001)return {nx:(u*a+v*b)/len,nz:(v*a-u*b)/len}
  }
  for(const [u,v] of [[a,-b],[b,a],[o.a,-o.b],[o.b,o.a]]){
    const dist=u*dx+v*dz
    const penetration=hw*abs(u*a-v*b)+hd*abs(u*b+v*a)+
      o.w*abs(u*o.a-v*o.b)+o.d*abs(u*o.b+v*o.a)-abs(dist)
    if(penetration<depth){
      depth=penetration
      nx=dist<0?-u:u;nz=dist<0?-v:v
    }
  }
  return {nx,nz}
}

function dent(c,nx,nz,x,z,force,wide){
  if(force<4)return
  const a=cos(c.yaw),b=sin(c.yaw)
  const u=nx*a-nz*b,v=nx*b+nz*a
  const dx=x-c.x,dz=z-c.z
  let side=clamp(dx*a-dz*b,-.94,.94),end=clamp(dx*b+dz*a,-2.15,2.15)
  if(abs(v)>abs(u)){
    end=-Math.sign(v)*2.19
    if(wide)side=clamp(-u*3,-.89,.89)
  }else{
    side=-Math.sign(u)*.99
    if(wide)end=clamp(-v*5,-1.96,1.96)
  }
  const dents=c.dents??=[]
  // Harder strikes fold a wider patch and push further into the body.
  const power=clamp((force-3)/9,.32,1.52)
  if(dents.length<22)dents.push({
    side,end,u,v,depth:clamp((force-2.4)*.024,.03,.58),
    radius:(wide?1.62:.86)*(.88+.24*power),power
  })
  return side*v-end*u
}

// Parked cars absorb momentum instead of acting like walls. Traffic vehicles
// keep their route, so only free-standing cars can be shifted.
function shove(other,nx,nz,force,c){
  if(other.traffic||other.flying)return
  const push=clamp(force*.021,0,.46)
  const x=other.x-nx*push,z=other.z-nz*push
  if(height(x,z)-other.y>.34)return
  const a=cos(other.yaw),b=sin(other.yaw),[ow,od]=dims(other),[cw,cd]=dims(c)
  if(overlapBox(x,other.y+.103,z,a,b,ow,od,1.22))return
  if(boxHits(x,z,a,b,ow,od,c.x,c.z,cos(c.yaw),sin(c.yaw),cw,cd))return
  other.x=x;other.z=z
  other.shock=max(other.shock??0,clamp(force*.028,0,.5))
}

export function collide(c,o,x,z,vx,vz){
  const [cw,cd]=dims(c)
  const {nx,nz}=contact(x,z,c.yaw,o,cw,cd)
  const speed=max(0,-vx*nx-vz*nz)
  // Even a glancing strike can shear a flexible roadside marker.
  const strike=o.fragile?max(speed,hypot(vx,vz)*.55):speed
  const broken=o.topple&&strike>=o.threshold
  const force=broken?min(11,strike*(o.resistance??.45)):speed
  if(broken){
    o.disabled=true
    const length=hypot(vx,vz)
    o.topple(vx/length,vz/length,strike)
  }
  if(force>1.3){
    c.impact=max(c.impact,force)
    if(!c.cooldown){
      const wide=!o.circle&&max(o.w,o.d)>2.7
      const torque=dent(c,nx,nz,o.x,o.z,force,wide)||0
      if(o.car){
        dent(o.car,-nx,-nz,c.x,c.z,force*.82,false)
        shove(o.car,nx,nz,force,c)
        o.car.damage=clamp((o.car.damage??0)+min(force,22)*.0115,0,1)
      }
      c.spin=clamp(torque*force*.045,-1.8,1.8)
      c.shock=clamp(force/20)
      // Cumulative damage slows the engine and pulls the car toward the
      // damaged corner. Repairs happen with R.
      c.damage=clamp((c.damage??0)+min(force,22)*(o.car?.0138:.0115),0,1)
      c.hits=(c.hits??0)+1
      const lean=nx*cos(c.yaw)-nz*sin(c.yaw)
      c.pull=clamp((c.pull??0)+lean*force*.012,-.62,.62)
      if(force>6){
        const {side,end}=c.dents.at(-1),a=cos(c.yaw),b=sin(c.yaw)
        const kind=o.car?'metal':o.kind??(o.circle?'metal':'stone')
        c.strike={x:c.x+side*a+end*b,z:c.z-side*b+end*a,y:c.y+.43,nx,nz,force,kind,broken}
      }
      c.springV-=c.shock*1.35
      c.pitchV+=clamp((nx*sin(c.yaw)+nz*cos(c.yaw))*force*.094,-2,2)
      c.rollV+=clamp((nx*cos(c.yaw)-nz*sin(c.yaw))*force*.107,-2,2)
      c.cooldown=.17
    }
  }
  if(broken){
    const keep=1-(o.resistance??.33)
    return [vx*keep,vz*keep]
  }
  const bounce=speed<1.6?0:min(.46,.19+speed*.01)
  const grip=1-min(.35,speed*.018)
  return [(vx+speed*nx)*grip+speed*bounce*nx,(vz+speed*nz)*grip+speed*bounce*nz]
}
