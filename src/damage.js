import {height} from './world.js'
import * as T from 'three'
import {clamp,smooth,sin} from './math.js'

// Scenery and bodywork report breaks and strikes here. The effects layer owns
// the particles, so the simulation can run without a renderer in tests.
const crashListeners=new Set()
export function onCrash(fn){crashListeners.add(fn);return()=>crashListeners.delete(fn)}
export function burst(x,y,z,kind='metal',force=4,nx=0,nz=0){
  for(const fn of crashListeners)fn(x,y,z,kind,force,nx,nz)
}

// Work in vehicle coordinates so quantised glTF meshes, trim and paint fold
// together. Only damaged vehicles allocate private geometry.
export function bodywork(root,parts){
  let applied=null,count=0
  const rest=new Map(),point=new T.Vector3()
  return c=>{
    if(!c.dents&&!applied)return
    if(applied===c.dents&&count===applied.length)return
    if(applied!==c.dents){
      for(const [mesh,base] of rest){mesh.geometry.dispose();mesh.geometry=base}
      rest.clear();applied=c.dents;count=0
      if(!applied)return
    }
    root.updateWorldMatrix(true,true)
    const inverse=root.matrixWorld.clone().invert()
    for(const mesh of parts){
      if(!rest.has(mesh)){
        const original=mesh.geometry
        rest.set(mesh,original)
        const g=original.clone(),source=original.attributes.position
        const positions=new T.Float32BufferAttribute(new Float32Array(source.count*3),3)
        for(let i=0;i<source.count;i++)positions.setXYZ(i,source.getX(i),source.getY(i),source.getZ(i))
        g.setAttribute('position',positions)
        // The GLBs pack normals into signed bytes. Face normal accumulation
        // needs floating point precision before the final normalization.
        g.deleteAttribute('normal')
        mesh.geometry=g
      }
      const g=mesh.geometry,pos=g.attributes.position
      const local=inverse.clone().multiply(mesh.matrixWorld),back=local.clone().invert()
      for(let i=0;i<pos.count;i++){
        point.fromBufferAttribute(pos,i).applyMatrix4(local)
        const ox=point.x,oy=point.y,oz=point.z
        let px=0,py=0,pz=0
        for(let j=count;j<applied.length;j++){
          const {side,end,u,v,radius,depth,power=1}=applied[j]
          const x=ox,y=oy,z=oz
          const d=Math.hypot(x-side,z-end,(y-.57)*.86)
          if(d>=radius)continue
          const core=1-smooth(.03,radius,d)
          // A hard strike folds the panel further and leaves the skin
          // stretched. Keep the displacement inside the dent footprint so
          // panels on the far side of the car are never touched.
          const fold=depth*power*core*(1-smooth(.92,1.42,y))
          const across=(x-side)*v-(z-end)*u
          const inward=(x-side)*u+(z-end)*v
          const ridge=clamp(1-Math.abs(inward-.39-across*.19)*4.1)
          const kink=clamp(1-Math.abs(across+.18-inward*.27)*3.5)
          const hood=smooth(.32,.68,y)
          // Uneven facets along the crease read as crumpled steel rather
          // than a soft dimple. The pattern is deterministic for a mesh.
          const grain=(sin(x*19.3+y*11.7+z*23.1)+sin(x*7.9-z*17.3))*.5
          const tear=fold*grain*core
          px+=u*(fold+tear*.09)
          pz+=v*(fold+tear*.09)
          py+=fold*(hood*(.18+.59*ridge-.23*kink)+(.11*kink-.06)*(1-hood))+tear*hood*.13
        }
        // Several strikes in the same corner add up. Cap the total so a
        // battered nose still reads as a car instead of folding itself in.
        const reach=Math.hypot(px,pz)
        if(reach>.32){px*=.32/reach;pz*=.32/reach;py*=.74}
        point.set(ox+px,oy+Math.min(.24,Math.max(-.2,py)),oz+pz)
        point.applyMatrix4(back)
        pos.setXYZ(i,point.x,point.y,point.z)
      }
      pos.needsUpdate=true
      g.computeVertexNormals()
      g.computeBoundingSphere()
    }
    count=applied.length
  }
}

// A socket releases under a hard strike. Rotate around its foot, accelerate
// under gravity and let the pole rebound against the pavement before resting.
export function hinge(world,collider,threshold,onFall){
  collider.threshold=threshold
  collider.topple=(dx,dz,speed)=>{
    const rotate=onFall(dx,dz)
    burst(collider.x,collider.bottom??0,collider.z,collider.kind??'metal',speed,dx,dz)
    let angle=0,rate=Math.min(5.2,.69+speed*.116)
    const falls=world.falls??=new Set()
    function advance(dt){
      rate+=dt*3.2*Math.sin(angle)
      angle+=rate*dt
      if(angle>=1.55){
        angle=1.55
        rate*=-.19
        if(Math.abs(rate)<.29)falls.delete(advance)
      }
      rotate(angle)
    }
    falls.add(advance)
  }
}

// Keep intact lamps in the existing tile draw call. Update only the affected
// vertex range for the short time between impact and rest.
export function lampHinge(world,b,start,post,light){
  const end=b.p.length
  b.onGeometry??=[]
  b.onGeometry.push(g=>hinge(world,post,9,(dx,dz)=>{
    light.off=true
    world.lightsChanged=true
    const {position,normal,surface}=g.attributes
    const source=position.array.slice(start,end),normals=normal.array.slice(start,end)
    for(let i=start/3;i<end/3;i++)surface.setZ(i,0)
    surface.needsUpdate=true
    const axis=new T.Vector3(dz,0,-dx),v=new T.Vector3(),base=new T.Vector3(post.x,4.14,post.z)
    return angle=>{
      for(let j=0;j<source.length;j+=3){
        v.fromArray(source,j).sub(base).applyAxisAngle(axis,angle).add(base)
        v.y=Math.max(4.02,v.y+.105*Math.sin(angle))
        v.toArray(position.array,start+j)
        v.fromArray(normals,j).applyAxisAngle(axis,angle).toArray(normal.array,start+j)
      }
      for(const attr of [position,normal]){
        attr.addUpdateRange(start,end-start);attr.needsUpdate=true
      }
    }
  }))
}

// Frangible scenery shares the original tile buffer until the first impact.
// Multiple colliders can release a single object, such as a two-legged sign.
const debris=new Set()
export function advanceDebris(dt){
  if(dt>0)for(const step of debris)step(dt)
}
export function breakable(b,start,colliders,base,threshold=3,options={}){
  const objects=Array.isArray(colliders)?colliders:[colliders]
  const end=b.p.length
  if(end===start)return
  b.onGeometry??=[]
  b.onGeometry.push(g=>{
    const {position,normal,surface}=g.attributes
    function release(dx,dz,speed){
      for(const o of objects)o.disabled=true
      options.onBreak?.()
      burst(base[0],base[1],base[2],options.kind??'metal',speed,dx,dz)
      const origin=new T.Vector3(...base),v=new T.Vector3(),q=new T.Quaternion()
      const points=position.array.slice(start,end),normals=normal.array.slice(start,end)
      const axis=new T.Vector3(dz,0,-dx)
      const strength=clamp(speed/21,.25,1.35)*(options.travel??1)
      const duration=.48+.22*strength
      const x=origin.x+dx*strength*3.1,z=origin.z+dz*strength*3.1
      const ground=height(x,z)
      const landing=Math.abs(ground-origin.y)<12?ground:origin.y
      let age=0
      for(let j=start/3;j<end/3;j++)surface.setZ(j,0)
      surface.needsUpdate=true
      function step(dt){
        age+=dt
        const t=Math.min(1,age/duration),slide=1-(1-t)**2
        const bounce=Math.max(0,age-duration)
        const lift=4*t*(1-t)*strength*.76+Math.max(0,1-bounce*4)*Math.sin(Math.min(1,bounce*4)*Math.PI)*.17
        q.setFromAxisAngle(axis,1.54*slide-.12*Math.sin(Math.min(1,bounce*4)*Math.PI))
        const px=origin.x+(x-origin.x)*slide,pz=origin.z+(z-origin.z)*slide
        const py=origin.y+(landing-origin.y)*slide+lift+.083*slide
        for(let j=0;j<points.length;j+=3){
          v.fromArray(points,j).sub(origin).applyQuaternion(q)
          v.x+=px;v.y+=py;v.z+=pz
          if(t===1)v.y=Math.max(v.y,height(v.x,v.z)+.018)
          v.toArray(position.array,start+j)
          v.fromArray(normals,j).applyQuaternion(q).toArray(normal.array,start+j)
        }
        for(const a of [position,normal]){
          a.addUpdateRange(start,end-start);a.needsUpdate=true
        }
        if(bounce>=.25)debris.delete(step)
      }
      debris.add(step)
    }
    for(const o of objects){
      o.threshold=threshold;o.topple=release;o.fragile=true
      o.kind=options.kind??'metal'
      o.resistance=options.resistance??clamp(threshold*.036,.045,.36)
    }
  })
}
