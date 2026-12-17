import * as T from 'three'
import {terrain,beachPath,pier} from './world.js'
import {abs,hypot,sin,cos,PI} from './math.js'

// Sample the actual animated toe joints, so there is no separate footfall
// timer to drift as the run, walk and landing animations blend.
export function footprints(world,game,player){
  const capacity=64
  const geo=new T.PlaneGeometry(.181,.35).rotateX(-PI/2)
  const data=new T.InstancedBufferAttribute(new Float32Array(capacity*2),2).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('stamp',data)
  const mat=new T.ShaderMaterial({
    uniforms:world.u,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    vertexShader:`
      attribute vec2 stamp;
      varying vec2 sole;
      varying float strength;
      uniform float uTime,uRain;
      void main(){
        float elapsed=uTime-stamp.x;
        strength=(1.-smoothstep(4.,37.,elapsed))*(1.-smoothstep(.0,7.,elapsed)*uRain);
        sole=vec2((uv.x-.5)*2.*stamp.y,uv.y*2.-1.);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 sole;
      varying float strength;
      uniform float uDay;
      void main(){
        float toe=length((sole-vec2(.047,.385))*vec2(1.525,1.926));
        float heel=length((sole-vec2(.0,-.469))*vec2(1.893,2.597));
        float instep=length((sole-vec2(.186,-.096))*vec2(2.74,2.731));
        float d=min(min(toe,heel),instep);
        float mask=1.-smoothstep(.91,1.109,d);
        float ridge=smoothstep(.92,1.04,d)*(1.-smoothstep(1.04,1.24,d));
        float tread=smoothstep(.316,.591,fract(sole.y*7.7+.61*abs(sole.x)));
        vec3 pigment=mix(vec3(.243,.147,.079),vec3(.761,.649,.464),ridge);
        gl_FragColor=vec4(pigment*(.28+.72*uDay),strength*(mask*(.257+.107*tread)+.123*ridge));
      }`
  })
  const prints=new T.InstancedMesh(geo,mat,capacity)
  prints.name='Footprints'
  prints.count=0;prints.frustumCulled=false;prints.renderOrder=1
  world.scene.add(prints)
  const temp=new T.Object3D()
  const raised=[false,false]
  let cursor=0,last=-100,lastX=Infinity,lastZ=Infinity
  return function update(){
    prints.visible=game.time-last<37
    const p=game.p
    if(game.car||!p.grounded||p.swim||!(p.gait>.235)||p.x<14.57||p.x>73||p.z<60||p.z>384||pier(p.x,p.z)){
      raised.fill(false)
      return
    }
    const bones=player.skin.skeleton.bones
    for(let i=0;i<2;i++){
      const s=i===0?-1:1,toe=bones[i===0?58:63].matrixWorld.elements
      const lift=toe[13]-p.y
      if(lift>.118)raised[i]=true
      if(!raised[i]||lift>.078)continue
      raised[i]=false
      const x=toe[12]+.064*sin(p.yaw),z=toe[14]+.064*cos(p.yaw),y=terrain(x,z)
      if(y<.075||y>4.06||abs(toe[13]-y)>.19||hypot(x-lastX,z-lastZ)<.317)continue
      if(x<beachPath.end+.13&&abs(z-beachPath.z)<beachPath.width/2+.055)continue
      const yaw=p.yaw-s*.086,dx=cos(yaw)*.158,dz=-sin(yaw)*.158
      const pitch=Math.atan2(terrain(x+dz,z-dx)-terrain(x-dz,z+dx),.316)
      const roll=Math.atan2(terrain(x+dx,z+dz)-terrain(x-dx,z-dz),.316)
      temp.position.set(x,y+.012,z)
      temp.rotation.set(pitch,yaw,roll,'YXZ')
      temp.updateMatrix()
      prints.setMatrixAt(cursor,temp.matrix)
      data.setXY(cursor,game.time,s)
      data.needsUpdate=prints.instanceMatrix.needsUpdate=true
      cursor=(cursor+1)%capacity
      if(prints.count<capacity)prints.count++
      prints.visible=true
      last=game.time;lastX=x;lastZ=z
      break
    }
  }
}
