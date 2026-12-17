import * as T from 'three'

// Find the lamp positions on each body once in model space. The housing depth
// differs appreciably between the short SUV, the saloon and the cab.
export function lampsFor(car,type){
  const lamps=[]
  const ray=new T.Raycaster()
  const [front,rear]=[[.679,.845],[.598,.772],[.77,.99],[.636,.861]][type]
  const shell=car.getObjectByName('Body')
  car.updateMatrixWorld(true)
  for(const s of [-1,1])for(const end of [-1,1]){
    ray.set(new T.Vector3(s*.667,end<0?front:rear,end*3.1),new T.Vector3(0,0,-end))
    const local=ray.intersectObject(shell,false)[0]?.point
    if(!local)continue
    local.z+=end*.027
    lamps.push({local,end})
  }
  return lamps
}

// One additive pass for the lamp faces and one for the low beams. Reuse
// position buffers when the cars turn and pitch on the mountain roads.
export function runningLights(world,game,models){
  const count=game.cars.length*4
  const geometry=new T.BufferGeometry()
  const points=new T.Float32BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
  const energy=new T.Float32BufferAttribute(new Float32Array(count),1).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position',points)
  geometry.setAttribute('energy',energy)
  const size={value:530}
  const glow={depthWrite:false,transparent:true,blending:T.AdditiveBlending}
  const lights=new T.Points(geometry,new T.ShaderMaterial({
    ...glow,uniforms:{size},
    vertexShader:`
      attribute float energy;
      uniform float size;
      varying float intensity;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(size/max(.1,-mv.z),3.,83.);
        intensity=energy;
      }`,
    fragmentShader:`
      varying float intensity;
      void main(){
        vec2 st=gl_PointCoord*2.-1.;
        float halo=pow(max(0.,1.-length(st)),3.);
        float bulb=1.-smoothstep(.102,.206,length(st*vec2(.773,1.52)));
        vec3 col=intensity<0.?vec3(.94,.052,.014):vec3(.931,.962,1.);
        gl_FragColor=vec4(col*abs(intensity)*(halo*.464+bulb),1.);
      }`
  }))
  const beams=new T.InstancedMesh(new T.PlaneGeometry(3.92,9.7).rotateX(-Math.PI/2),new T.ShaderMaterial({
    ...glow,uniforms:world.u,side:T.DoubleSide,
    vertexShader:`
      varying vec2 coord;
      void main(){
        coord=uv;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 coord;
      uniform float uDay,uRain;
      void main(){
        float x=abs(coord.x-.5)*2.;
        float t=coord.y;
        float falloff=(1.-smoothstep(.0,1.,t))*smoothstep(.0,.113,t);
        float beam=1.-smoothstep(.034,.32+.327*t,abs(x-.338));
        float energy=(.358*(1.-uDay)+.11*uRain)*beam*falloff;
        gl_FragColor=vec4(vec3(.903,.888,.789)*energy,1.);
      }`
  }),game.cars.length)
  lights.frustumCulled=beams.frustumCulled=false
  lights.renderOrder=5;beams.renderOrder=3
  world.scene.add(lights,beams)
  const point=new T.Vector3(),forward=new T.Vector3(),eye=new T.Vector3(),spot=new T.Object3D()
  return ()=>{
    const rain=world.u.uRain.value,night=1-world.u.uDay.value
    const light=Math.min(1,night*1.25+rain*.704)
    size.value=world.renderer.domElement.height*.907
    let j=0,k=0
    for(const {root,c,lamps} of models){
      if(!root.visible||!c.traffic&&game.car!==c)continue
      eye.copy(world.camera.position).sub(root.position)
      if(eye.lengthSq()>126*126)continue
      forward.set(0,0,-1).applyQuaternion(root.quaternion)
      const facing=forward.dot(eye.normalize())
      if(light>.061&&c.clearance<.21&&game.car!==c){
        spot.position.set(c.x,c.ground+.057,c.z)
        spot.rotation.set(c.grade,c.yaw,c.bank,'YXZ')
        spot.translateZ(-6.977)
        spot.updateMatrix()
        beams.setMatrixAt(k++,spot.matrix)
      }
      for(const {local,end} of lamps){
        const angle=Math.max(0,-facing*end)
        const e=(end<0?light*1.35:-(c.braking?1.54:light))*Math.sqrt(angle)
        if(Math.abs(e)<.055)continue
        point.copy(local).applyQuaternion(root.quaternion).add(root.position)
        points.setXYZ(j,point.x,point.y,point.z);energy.setX(j++,e)
      }
    }
    geometry.setDrawRange(0,j)
    lights.visible=j>0
    beams.visible=k>0
    beams.count=k
    if(k)beams.instanceMatrix.needsUpdate=true
    if(j)points.needsUpdate=energy.needsUpdate=true
  }
}
