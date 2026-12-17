import * as T from 'three'
import {roadAt,height} from './world.js'
import {sin,cos,hypot,min,max,clamp,smooth,PI,rng} from './math.js'

// Two fixed-size pools. A hard turn never grows the scene graph, even if
// the player keeps the handbrake down for the entire length of the island.
export function trails(world,game,state){
  const r=rng(4395),count=216,maxMarks=220
  const puffs=new T.BufferGeometry()
  const origin=new T.BufferAttribute(new Float32Array(count*3),3)
  const velocity=new T.BufferAttribute(new Float32Array(count*3),3)
  const emission=new T.BufferAttribute(new Float32Array(count*3),3)
  puffs.setAttribute('position',origin)
  puffs.setAttribute('velocity',velocity)
  puffs.setAttribute('emission',emission)
  const particles=new T.Points(puffs,new T.ShaderMaterial({
    uniforms:world.u,transparent:true,depthWrite:false,
    vertexShader:`
    uniform float uTime,uDay;
    attribute vec3 velocity,emission;
    varying float alpha;
    varying vec3 pigment;
    void main(){
      float t=uTime-emission.x,kind=emission.z;
      float life=kind>1.5?.52:1.04;
      alpha=emission.y*(1.-smoothstep(.0,life,t));
      vec3 p=position+velocity*t;
      if(kind>1.5)p.y-=5.81*t*t;
      if(kind>2.5&&p.y<0.)alpha=0.;
      pigment=(kind<.5?vec3(.69,.52,.312):vec3(.88,.923,1.))*(.31+.692*uDay);
      vec4 view=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*view;
      float size=kind>2.5?.046+max(0.,t)*.063:kind>1.5?.21+t*.59:.38+t*1.6;
      gl_PointSize=clamp(736.*size/max(1.,-view.z),1.,232.);
    }`,
    fragmentShader:`varying vec3 pigment;varying float alpha;void main(){
      float f=1.-smoothstep(.028,.5,length(gl_PointCoord-.5));
      gl_FragColor=vec4(pigment,f*alpha);
    }`
  }))
  particles.frustumCulled=false;world.scene.add(particles)
  const stamps=new T.PlaneGeometry(1,1).rotateX(-PI/2)
  const marks=new T.InstancedMesh(stamps,new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    uniforms:world.u,side:T.DoubleSide,
    vertexShader:`attribute float born;uniform float uTime;varying float alpha;varying vec2 vUV;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        vUV=uv;alpha=.44*(1.-smoothstep(4.,12.,uTime-born));
      }`,
    fragmentShader:`varying vec2 vUV;varying float alpha;void main(){
      float line=abs(vUV.x-.5);
      float rim=1.-smoothstep(.38,.5,line);
      gl_FragColor=vec4(.057,.048,.066,rim*alpha*(.8+.2*sin(vUV.x*39.)));
    }`
  }),maxMarks)
  const born=new T.InstancedBufferAttribute(new Float32Array(maxMarks),1)
  stamps.setAttribute('born',born)
  marks.frustumCulled=false;marks.renderOrder=1;marks.count=0
  world.scene.add(marks)
  let index=0,stamp=0,previous=null,delay=0,last=-100,lastMark=-100
  const temp=new T.Object3D()
  function emit(x,y,z,dx,dy,dz,opacity,type){
    origin.setXYZ(index,x,y,z)
    velocity.setXYZ(index,dx,dy,dz)
    emission.setXYZ(index,game.time,opacity,type)
    index=(index+1)%count;last=game.time
  }
  function mark(a,b,c){
    const dx=b.x-a.x,dz=b.z-a.z,len=hypot(dx,dz)
    if(len<.01||len>2.65)return
    temp.position.set((a.x+b.x)*.5,(a.y+b.y)*.5+.026,(a.z+b.z)*.5)
    temp.rotation.set(c.grade,Math.atan2(-dx,-dz),c.bank,'YXZ')
    temp.scale.set(.268,1,len+.072);temp.updateMatrix()
    marks.setMatrixAt(stamp,temp.matrix)
    born.setX(stamp,game.time)
    marks.count=min(marks.count+1,maxMarks)
    stamp=(stamp+1)%maxMarks
    lastMark=game.time
  }
  return dt=>{
    const c=game.car,p=game.p
    delay-=dt
    const swimmer=world.u.uSwimmer.value
    if(!c&&p.swim){
      swimmer.set(p.x,p.z,p.yaw,clamp((p.gait||0)/2.3)*2.3)
      if(delay<=0&&p.gait>.5){
        const s=sin(p.yaw),a=cos(p.yaw),side=sin(game.time*4.7)>.0?1:-1
        for(let i=0;i<5;i++){
          emit(p.x+side*.37*a-s*.212,.042,p.z-side*.37*s-a*.212,
            a*r(-.34,.34)+s*.51,r(.51,1.41),s*r(-.34,.34)+a*.51,.77,3)
        }
        delay=.047
      }
    }else swimmer.set(5000,5000,0,0)
    const active=c&&!c.flying&&!c.airborne&&Math.abs(c.speed)>4.65
    if(!active)previous=null
    if(active&&dt){
      const road=roadAt(c.x,c.z,9)
      const dirt=(!road||road.d>road.road.width/2+.63)&&!(c.x>=-326&&c.x<14.5&&c.z>-127&&c.z<366)
      const slide=Math.abs(c.slip)>1.77||c.braking&&Math.abs(c.speed)>9.86
      const wet=state.weather.rain>.01
      if(slide||dirt||wet){
        const s=sin(c.yaw),a=cos(c.yaw)
        const points=[]
        for(const [j,v] of [-.926,.926].entries()){
          const x=c.x+s*1.362+a*v,z=c.z+a*1.362-s*v,y=height(x,z)
          const point={x,y,z};points.push(point)
          if(slide&&previous&&!wet)mark(previous[j],point,c)
          if(delay<=0){
            const f=r(.84,1.77),type=wet?2:dirt?0:1
            emit(x,y+.122,z,s*f+v*a*r(.28,1.034),wet?r(1.37,2.4):r(.44,1.138),a*f-s*v*r(.28,1.024),wet?.27:dirt?.302:.33,type)
          }
        }
        if(delay<=0)delay=.029
        previous=slide?points:null
      }else previous=null
    }
    particles.visible=game.time-last<1.09
    marks.visible=game.time-lastMark<12
    if(last===game.time&&dt)origin.needsUpdate=velocity.needsUpdate=emission.needsUpdate=true
    if(lastMark===game.time&&dt)marks.instanceMatrix.needsUpdate=born.needsUpdate=true
  }
}
