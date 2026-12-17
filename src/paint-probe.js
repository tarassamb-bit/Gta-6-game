import * as T from 'three'

// Capture a small local environment for the convertible's clear coat. The
// distant street panorama still provides the broad indirect light. Updating a
// single face at a time avoids six additional scene passes on a driving frame.
export function paintProbe(renderer,scene,camera,sky,u){
  const cube=new T.WebGLCubeRenderTarget(192,{minFilter:T.LinearMipMapLinearFilter})
  const view=new T.CubeCamera(.23,83,cube)
  view.layers.set(1)
  view.coordinateSystem=renderer.coordinateSystem
  view.updateCoordinateSystem()
  const origin=new T.Vector3(5000,0,5000),previousSun=new T.Vector3()
  const uniforms={coatScene:{value:null},coatWeight:{value:0},probeOrigin:{value:new T.Vector3()}}
  Object.assign(u,uniforms)
  let car,face=0,last=-100,started=-100,ready=false
  let day=-1,dusk=-1,rain=-1,mist=-1
  function mount(node){car=node}
  function capture(time,enabled,busy){
    if(!enabled||!car?.visible||camera.position.distanceToSquared(car.position)>42**2){
      uniforms.coatWeight.value=0
      return
    }
    uniforms.probeOrigin.value.copy(car.position).y+=1.03
    if(busy)return
    const moved=origin.distanceToSquared(uniforms.probeOrigin.value)
    const changed=Math.abs(u.uDay.value-day)+Math.abs(u.uDusk.value-dusk)>.107||
      rain!==u.uRain.value||mist!==u.uMist.value||previousSun.distanceToSquared(u.uSun.value)>.015
    // Do not advance the capture origin on frames skipped for pacing.
    if(ready&&!changed&&time-last<.064&&time>last)return
    if(changed||moved>42**2)face=0
    if(!face){
      // A parked car needs another capture only after the sky changes,
      // the palms have moved, or the car has left its parking spot.
      if(!changed&&moved<5&&time-started<2.8){
        uniforms.coatWeight.value=ready?1:0
        return
      }
      day=u.uDay.value;dusk=u.uDusk.value;rain=u.uRain.value;mist=u.uMist.value
      previousSun.copy(u.uSun.value)
      origin.copy(uniforms.probeOrigin.value)
      started=time
      view.position.copy(origin)
      view.updateMatrixWorld(true)
    }
    last=time
    sky.position.copy(origin)
    sky.scale.setScalar(.04)
    cube.texture.generateMipmaps=face===5
    renderer.setRenderTarget(cube,face)
    renderer.render(scene,view.children[face])
    renderer.setRenderTarget(null)
    sky.position.copy(camera.position)
    sky.scale.setScalar(1)
    face=(face+1)%6
    if(!face){
      ready=true
      uniforms.coatScene.value=cube.texture
    }
    uniforms.coatWeight.value=ready?1:0
  }
  return {mount,capture}
}
