import {advanceDebris,onCrash} from './damage.js'
import * as T from 'three'
import {rng,PI,TAU,sin,cos,min,max,clamp,smooth,abs,hypot} from './math.js'
import {lamps} from './streetlife.js'
import {cityX,cityZ,height,roads} from './world.js'
import {Batch} from './geo.js'

function nightLights(world){
  const c=document.createElement('canvas'),n=2048,scale=n/1280,levels=new Uint8Array(n*n)
  c.width=c.height=n
  const g=c.getContext('2d',{alpha:false})
  g.scale(scale,scale);g.translate(656,640);g.globalCompositeOperation='lighter'
  const list=lamps.slice()
  function pool(x,z,r,col){
    g.globalAlpha=z< -400?.54:1
    const glow=g.createRadialGradient(x,z,0,x,z,r)
    glow.addColorStop(0,col+'bd');glow.addColorStop(.33,col+'70');glow.addColorStop(1,col+'00')
    g.fillStyle=glow;g.fillRect(x-r,z-r,2*r,2*r)
    const a=Math.round((x+656)*scale),b=Math.round((z+640)*scale),radius=Math.ceil(r*scale),alt=Math.round(height(x,z))
    for(let i=-radius;i<=radius;i++){
      const d=Math.round(Math.sqrt(radius*radius-i*i))
      levels.fill(alt,(b+i)*n+a-d,(b+i)*n+a+d+1)
    }
  }
  for(const [x,y,z] of lamps)pool(x,z,x>450?7.4:15.2,'#ffb765')
  for(const [x,,z] of world.capeLights)pool(x,z,3.8,'#ffac57')
  for(const [x,,z] of world.gardenLights)pool(x,z,7.9,'#ffb96e')
  pool(500,-31,9.3,'#54c7ed')
  for(const [x,z] of [[6.45,236.2],[11.7,238.4],[13.17,241.7],
    [-9.12,216.86],[-10.37,240],[-9.17,221.14]]){
    pool(x,z,9.3,'#ffba75')
  }
  pool(5.1,244.51,8.2,'#6cacdf')
  for(const x of cityX)for(const z of cityZ.slice(1))for(const s of [-1,1]){
    if(x===0&&s===1||x===-320&&s===-1)continue
    for(let i=0;i<3;i++)pool(x+s*9.4,z-60+i*20,11,i===2?'#ff7765':'#59c7df')
  }
  for(let i=0;i<8;i++)pool(21+i*12,120,14,i%2?'#ffaa4a':'#ef6252')
  for(let z=32;z<361;z+=23)pool(12,z,14,'#ffc091')
  for(let i=0;i<8;i++){
    const a=i*TAU/8
    pool(83+sin(a)*10,113+cos(a)*8,13,i%2?'#ff8b76':'#5cb9ee')
  }
  for(const [x,z,r,col] of [
    [-202,-470,14,'#ffd289'],[-190,-470,14,'#ffb855'],[-195,-462,12,'#8bdff5'],
    [-204,-456,13,'#ffb450'],[-188,-463,13,'#ff8a44'],[-197,-456,9,'#fe9266'],
    [-194,-450,13,'#ffbc55'],[-209,-465,10,'#ff9955'],[-196,-478,12,'#ffc877'],
    [-179,-574,11,'#fea96c'],[538,24,17,'#ffcd8b'],[125,120,21,'#84d7ff'],
    [106,109,14,'#ffac69'],[87,131,12,'#ff9837'],[76,132,13,'#ff6329'],
    [-120,0,20,'#59d9f9'],[-200,240,20,'#59d9f9'],[-280,80,20,'#59d9f9']
  ])pool(x,z,r,col)
  // The railing lights wash the deck and nearby visitors in warm light.
  for(const [x,,z] of world.overlookLights)pool(x,z,5.6,'#edac68')
  for(const x of [-202,-190])list.push([x,83.8,-470])
  for(const z of [-468.9,-457.92])for(let i=0;i<21;i+=2){
    list.push([-206.607+i,83.681+1.26*((i-10.65)/10.65)**2,z])
  }
  const span=roads.find(r=>r.type==='suspension')
  for(let i=5;i<span.n-1;i+=5){
    const p=span.path[i]
    for(const s of [-1,1]){
      list.push([p.x,p.y+1.25,p.z+s*5.87])
      pool(p.x,p.z+s*5,12,'#ff9469')
    }
  }
  const pixels=g.getImageData(0,0,n,n).data
  // Store the local ground elevation in alpha so plaza light reaches the
  // actors, while the top floors and planes stay dark.
  for(let i=0;i<levels.length;i++)pixels[i*4+3]=levels[i]
  const map=new T.DataTexture(new Uint8Array(pixels.buffer),n,n)
  map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true
  world.mat.uniforms.uLighting.value=map
  // Screen-facing halos share a single draw call and obey depth testing.

  list.push(world.beacon,world.lantern.toArray())
  const big=list.length
  list.push(...world.festoons)
  const strandEnd=list.length
  list.push(...world.overlookLights,...world.capeLights,...world.gardenLights)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(list.flat(),3))
  geo.setAttribute('halo',new T.Float32BufferAttribute(list.map((_,i)=>i<big?1:.27),1))
  const size={value:1}
  const points=new T.Points(geo,new T.ShaderMaterial({
    uniforms:{uDay:world.u.uDay,size},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`varying float strength;uniform float uDay,size;attribute float halo;void main(){
      vec4 view=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*view;
      gl_PointSize=clamp(size*halo/max(1.,-view.z),3.,321.);
      strength=(1.-uDay)*(1.-smoothstep(halo*93.+39.,halo*293.+76.,-view.z))*(.36+.64*halo);
    }`,
    fragmentShader:`varying float strength;void main(){
      float t=clamp(1.-length(gl_PointCoord-.5)*2.,0.,1.);
      gl_FragColor=vec4(vec3(1.,.69,.34),strength*(pow(t,4.)*.42+pow(t,23.)));
    }`
  }))
  points.onBeforeRender=()=>{size.value=world.renderer.domElement.height*3.4}
  world.scene.add(points)
  world.dimLamps=()=>{
    const halo=geo.attributes.halo
    for(const [i,lamp] of list.entries())if(lamp.off)halo.setX(i,0)
    if(world.plazaLamp?.disabled){
      halo.setX(big-1,0)
      for(let j=strandEnd-10;j<strandEnd;j++)halo.setX(j,0)
    }
    halo.needsUpdate=true
  }
}
// A soft sweep through sea spray. Expand the strip across the line of sight
// so it remains visible from the path below and from an aircraft above it.
function beacon(world){
  const geometry=new T.PlaneGeometry(2,2,1,16)
  geometry.boundingSphere=new T.Sphere(new T.Vector3(),156)
  const beam=new T.Mesh(geometry,new T.ShaderMaterial({
    uniforms:world.u,transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`uniform float uTime,uDay,uRain,uMist;
    varying float energy,offset;
    void main(){
      vec4 lens=modelViewMatrix*vec4(0.,0.,0.,1.);
      float angle=uTime*.49;
      vec3 axis=mat3(viewMatrix)*vec3(sin(angle),-.023,cos(angle));
      vec3 side=normalize(cross(axis,lens.xyz)+vec3(.00001));
      float t=uv.y;
      vec3 ray=axis*(t*154.)+side*position.x*(1.38+10.2*t);
      gl_Position=projectionMatrix*vec4(lens.xyz+ray,1.);
      float haze=max(uMist,uRain*.52);
      float strength=max(1.-uDay,haze*.72);
      energy=strength*(.35+.19*haze)*pow(1.-t,1.58)/(1.+t*4.);
      energy*=1.-smoothstep(230.,540.,length(lens.xyz));
      offset=position.x;
    }`,
    fragmentShader:`varying float energy,offset;
    void main(){
      float d=abs(offset);
      float mist=1.-smoothstep(.05,1.,d);
      float core=1.-smoothstep(.0,.32,d);
      gl_FragColor=vec4(vec3(1.,.876,.616),energy*(mist+.35*core));
    }`
  }))
  beam.position.set(...world.beacon)
  world.scene.add(beam)
}

function rain(world){
  const r=rng(7141),vertices=[]
  for(let i=0;i<4056;i++){
    const x=r(-19,19),y=r(-13,13),z=r(-19,19)
    vertices.push(x,y,z,x,y,z)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  const m=new T.LineSegments(geo,new T.ShaderMaterial({
    uniforms:world.u,transparent:true,depthWrite:false,
    vertexShader:`uniform float uTime,uWind;uniform vec4 uCafe;varying float opacity;
    void main(){
      vec3 vel=vec3(2.4*uWind,-20.,.71);
      vec3 box=vec3(38.,26.,38.);
      vec3 p=mod(position+uTime*vel-cameraPosition,box)-box*.5;
      opacity=(1.-smoothstep(10.,19.,length(p)))*.32;
      vec3 drop=cameraPosition+p;
      vec2 wall=drop.xz-uCafe.xy;
      if(wall.x<2.043&&wall.x>-uCafe.z&&abs(wall.y)<uCafe.w&&drop.y<8.)opacity=0.;
      p+=vel*mod(float(gl_VertexID),2.)*.026;
      gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+p,1.);
    }`,
    fragmentShader:`varying float opacity;uniform float uDay;void main(){gl_FragColor=vec4(.71,.84,.93,opacity*(.44+.56*uDay));}`
  }))
  m.frustumCulled=false;world.scene.add(m)
  return m
}
function birds(world){
  const flock=[],r=rng(719)
  const b=new Batch()
  b.oval(0,0,0,.089,.092,.271,0xfffcf1,0,true)
  b.rod([0,.021,-.207],[0,-.013,-.373],.056,0xe89d24,5,.008)
  for(const s of [-1,1]){
    b.tri([0,.026,-.197],[s*.576,.172,-.139],[s*.542,.163,.121],0xf1ede4)
    b.tri([0,.026,-.197],[s*.542,.163,.121],[0,.04,.143],0xf4f5f2)
    b.tri([s*.552,.171,-.139],[s*.929,.077,.135],[s*.513,.158,.121],0x62707a)
  }
  const bird=b.mesh(world.mat,false)
  for(let i=0;i<39;i++){
    const mesh=bird.clone()
    world.scene.add(mesh)
    const [x,z]=[[44,199],[68,83],[451,-42],[-515,-205],[8,327]][i%5]
    flock.push({mesh,x,z,y:r(9,24),a:r(0,TAU),speed:r(.095,.33),radius:r(19,54)})
  }
  return time=>{
    for(const f of flock){
      const a=f.a+time*f.speed
      f.mesh.position.set(f.x+f.radius*sin(a),f.y+sin(a*2.7)*1.81,f.z+f.radius*cos(a))
      f.mesh.rotation.set(.044*sin(a*7),a-PI/2,-.33+.2*cos(a*3),'YXZ')
    }
  }
}
export function effects(world,game,state){
  nightLights(world)
  beacon(world)
  const storm=rain(world),fly=birds(world),sparks=impactSparks(world),crash=crashBits(world)
  const unlisten=onCrash((x,y,z,kind,force,nx,nz)=>crash.burst(x,y,z,kind,force,nx,nz))
  if(typeof window!=='undefined')window.addEventListener('pagehide',unlisten,{once:true})
  return dt=>{
    advanceDebris(dt)
    for(const advance of world.falls||[])advance(dt)
    if(world.lightsChanged){world.dimLamps();world.lightsChanged=false}
    storm.visible=state.weather.rain>.01
    fly(game.time)
    const c=game.car
    sparks(dt,c?.strike)
    if(c?.strike){
      if(!c.strike.broken)crash.burst(c.strike.x,c.strike.y,c.strike.z,c.strike.kind??'metal',c.strike.force,c.strike.nx,c.strike.nz)
      c.strike=null
    }
    crash.update(dt,c)
    const u=world.mat.uniforms
    if(c&&!c.flying){
      u.uCar.value.set(c.x,c.z,sin(c.yaw),cos(c.yaw))
      u.uBrake.value=c.braking?1:0
    }else u.uCar.value.set(5000,5000,0,1)
  }
}

// Scraps of metal, wood and stone thrown from a strike, plus the dust and
// steam that hang in the air afterwards. Shards are instanced; the soft
// puffs are a small custom point shader so each puff fades on its own.
function crashBits(world){
  const max=56,r=rng(977)
  const geo=new T.TetrahedronGeometry(1,0)
  geo.scale(.045,.028,.064)
  const mat=new T.MeshStandardMaterial({metalness:.52,roughness:.48})
  const shards=new T.InstancedMesh(geo,mat,max)
  shards.instanceMatrix.setUsage(T.DynamicDrawUsage)
  shards.frustumCulled=false
  world.scene.add(shards)
  const dummy=new T.Object3D(),tint=new T.Color(),alive=Array.from({length:max},()=>({life:0}))
  const palette={
    metal:[0x8b929a,0x5f666d,0xa6acb1],
    wood:[0x8a5a34,0x6b3f22,0xa9743f],
    stone:[0xa79d8c,0x7c7467,0xc0b6a5],
    glass:[0xa8d7e3,0x78aebd,0xd8f1f6]
  }
  for(let i=0;i<max;i++)shards.setColorAt(i,tint.setHex(0x9aa1a8))
  if(shards.instanceColor)shards.instanceColor.needsUpdate=true

  const dust=puffs(world,84,0xc0b7a8),smoke=puffs(world,56,0x4a4744)
  let cursor=0,smokeClock=0

  function burst(x,y,z,kind='metal',force=4,nx=0,nz=0){
    const n=clamp(Math.round(force*1.25),3,16)
    const colors=palette[kind]??palette.metal
    for(let i=0;i<n;i++){
      const p=alive[cursor];cursor=(cursor+1)%max
      const a=r(0,TAU),spread=r(.4,2.6)+force*.055
      Object.assign(p,{life:r(.5,1.35)*clamp(force/8,.5,1.35),max:1,
        x,y:y+r(-.16,.2),z,
        vx:nx*r(.3,1.7)+cos(a)*spread,vz:nz*r(.3,1.7)+sin(a)*spread,vy:r(1.1,4.4),
        rx:r(0,TAU),ry:r(0,TAU),rz:r(0,TAU),
        wx:r(-9,9),wy:r(-9,9),wz:r(-9,9),size:r(.6,1.25),ground:height(x,z)+.03,
        color:colors[Math.floor(r(0,colors.length))%colors.length]})
    }
    // Dust hangs about even when the fallen object is small.
    const puffsN=clamp(Math.round(force*.55),2,9)
    for(let i=0;i<puffsN;i++){
      dust.emit(x+r(-.4,.4),y+r(-.1,.6),z+r(-.4,.4),r(.7,1.5),r(.5,1.05),
        r(-1.1,1.1)+nx*.7,r(.5,1.7),r(-1.1,1.1)+nz*.7)
    }
    if(kind==='metal')for(let i=0;i<3;i++)
      smoke.emit(x+r(-.3,.3),y+r(.1,.5),z+r(-.3,.3),r(.5,.9),r(.4,.8),nx*.4,r(.7,1.4),nz*.4)
  }

  function update(dt,car){
    let any=false,fx=0,fz=0
    for(let i=0;i<max;i++){
      const p=alive[i],slot=i
      if(p.life>0){
        p.life-=dt
        p.vy-=13*dt
        p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt
        if(p.y<p.ground){p.y=p.ground;p.vy*=-.32;p.vx*=.58;p.vz*=.58}
        p.rx+=p.wx*dt;p.ry+=p.wy*dt;p.rz+=p.wz*dt
        any=true
      }
      const fade=p.life>0?Math.min(1,p.life*5):0
      dummy.position.set(p.x||0,p.y||0,p.z||0)
      dummy.rotation.set(p.rx||0,p.ry||0,p.rz||0)
      dummy.scale.setScalar((p.size||1)*fade)
      dummy.updateMatrix()
      shards.setMatrixAt(slot,dummy.matrix)
      if(p.life>0)tint.setHex(p.color??0x9aa1a8)
      shards.setColorAt(slot,tint)
    }
    shards.visible=any
    shards.instanceMatrix.needsUpdate=true
    if(shards.instanceColor)shards.instanceColor.needsUpdate=true
    dust.update(dt);smoke.update(dt)

    // A damaged engine breathes steam from under the hood, heavier with damage.
    const damage=car?.damage??0
    if(car&&!car.flying&&damage>.24){
      smokeClock-=dt
      if(smokeClock<=0){
        smokeClock=.13-damage*.06
        fx=-sin(car.yaw);fz=-cos(car.yaw)
        const x=car.x+fx*1.45+r(-.22,.22),z=car.z+fz*1.45+r(-.22,.22)
        smoke.emit(x,car.y+.82+r(0,.14),z,r(.9,1.4)+damage*.7,1.1+damage*1.1,
          fx*.35+r(-.3,.3),r(1,1.8),fz*.35+r(-.3,.3))
        if(damage>.62&&r(0,1)>.4)dust.emit(x,car.y+.5,z,.6,.65,r(-.4,.4),r(.2,.7),r(-.4,.4))
      }
    }
  }
  return {burst,update}
}

// Soft round puffs on their own point sprites. Keeping colour and alpha out
// of the shared material lets each puff fade independently without a texture.
function puffs(world,count,tint){
  const pos=new Float32Array(count*3),alpha=new Float32Array(count),size=new Float32Array(count)
  const geo=new T.BufferGeometry()
  for(const [name,array,item] of [['position',pos,3],['alpha',alpha,1],['size',size,1]]){
    const attr=new T.BufferAttribute(array,item)
    attr.setUsage(T.DynamicDrawUsage)
    geo.setAttribute(name,attr)
  }
  const mat=new T.ShaderMaterial({
    uniforms:{tint:{value:new T.Color(tint)},uScale:{value:450}},
    vertexShader:`attribute float alpha;attribute float size;varying float vA;
      uniform float uScale;
      void main(){vA=alpha;vec4 mv=modelViewMatrix*vec4(position,1.0);
      gl_PointSize=min(170.0,size*(uScale/max(1.0,-mv.z)));gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`uniform vec3 tint;varying float vA;
      void main(){vec2 d=gl_PointCoord-vec2(.5);float r=length(d)*2.0;
      if(r>1.0)discard;float a=1.0-r;gl_FragColor=vec4(tint,a*a*vA);}`,
    transparent:true,depthWrite:false
  })
  const points=new T.Points(geo,mat)
  points.frustumCulled=false;points.visible=false
  world.scene.add(points)
  const data=Array.from({length:count},()=>({life:0}))
  let cursor=0
  function emit(x,y,z,size,life,vx,vy,vz){
    const p=data[cursor];cursor=(cursor+1)%count
    Object.assign(p,{x,y,z,life,max:life,size,vx,vy,vz})
  }
  function update(dt){
    const view=world.renderer?.domElement
    if(view)mat.uniforms.uScale.value=view.height*.55
    let any=false
    for(let i=0;i<count;i++){
      const p=data[i],k=i*3
      if(p.life<=0){alpha[i]=0;continue}
      p.life-=dt
      if(p.life<=0){alpha[i]=0;continue}
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt
      p.vx*=.988;p.vz*=.988;p.vy+=.17*dt
      pos[k]=p.x;pos[k+1]=p.y;pos[k+2]=p.z
      const t=clamp(p.life/p.max,0,1)
      const grow=Math.min(1,(1-t)*6),fade=Math.min(1,t*2)
      alpha[i]=(.4+.6*grow)*fade*.86
      size[i]=p.size*(2.1-t*1.1)
      any=true
    }
    points.visible=any
    for(const name of ['position','alpha','size'])geo.attributes[name].needsUpdate=true
  }
  return {emit,update}
}

// Short ballistic streaks from the actual point of metal contact. Keep one
// small pool and skip its draw entirely between impacts.
function impactSparks(world){
  const n=54,geo=new T.BufferGeometry(),r=rng(411)
  const pos=new T.BufferAttribute(new Float32Array(6*n),3)
  const colors=new T.BufferAttribute(new Float32Array(6*n),3)
  geo.setAttribute('position',pos);geo.setAttribute('color',colors)
  const mat=new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
  const lines=new T.LineSegments(geo,mat)
  lines.visible=false;lines.frustumCulled=false;world.scene.add(lines)
  const particles=Array.from({length:n},()=>({life:0}))
  return (dt,hit)=>{
    if(!hit&&!lines.visible)return
    if(hit&&hit.kind!=='wood'){
      const size=min(n,Math.floor(hit.force*1.9))
      for(let j=0;j<size;j++){
        const side=r(-6,6),out=r(.3,4)
        Object.assign(particles[j],{x:hit.x,y:hit.y,z:hit.z,ground:hit.y-.398,
          vx:hit.nx*out-hit.nz*side,vz:hit.nz*out+hit.nx*side,vy:r(-1.5,4.2),life:r(.128,.48)})
      }
    }
    let count=0
    for(const p of particles){
      if(p.life<=0)continue
      p.life-=dt;p.x+=p.vx*dt;p.z+=p.vz*dt;p.vy-=15*dt;p.y+=p.vy*dt
      if(p.y<p.ground){p.vy*=-.33;p.y=p.ground}
      const i=count*2,k=clamp(p.life*6)
      pos.setXYZ(i,p.x,p.y,p.z)
      pos.setXYZ(i+1,p.x-p.vx*.028,p.y-p.vy*.028,p.z-p.vz*.028)
      colors.setXYZ(i,k,.76*k,.31*k)
      colors.setXYZ(i+1,.49*k,.13*k,.02*k)
      count++
    }
    lines.visible=count>0
    geo.setDrawRange(0,2*count)
    pos.needsUpdate=colors.needsUpdate=true
  }
}
