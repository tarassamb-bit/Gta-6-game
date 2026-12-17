import {overlap,footing} from './world.js'
import {touchesCar} from './motion.js'
import {cos,sin,abs,max,min,damp,clamp} from './math.js'

const arm=4.91,eye=1.698,offset=-.35

export function followCamera(camera,game,player){
  camera.rotation.order='YXZ'
  let shoulder=offset,distance=arm,focus=eye,y=4.15,limit=9,pan=0
  const vehicles=[]
  return function update(dt){
    const cam=game.camera,car=game.car,target=car||game.p
    const {x,z}=target
    if(game.snap){dt=2;limit=35;game.snap=false}
    const speed=car?abs(car.speed):0
    const talking=game.speech?.framing
    const onFoot=game.ferris?.riding()?.2:talking?(game.indoors?1.36:1.824):game.indoors?3.018:arm
    distance=damp(distance,(car?.flying?15.7+.054*speed:car?6.28+.038*speed:onFoot)*cam.zoom,6.1,dt)
    focus=damp(focus,car?.flying?2.16:car?1.57:game.p.swim?.81:eye,5.3,dt)
    y=damp(y,target.y,car?16:21,dt)
    const fov=damp(camera.fov,(car?min(86,59+speed*.22):talking?46:55)+clamp((1.5-camera.aspect)*19,0,18),7,dt)
    if(abs(fov-camera.fov)>.001){camera.fov=fov;camera.updateProjectionMatrix()}
    const shock=car?.landing||0
    const crash=car?.shock||0
    const verticalKick=shock*shock*.109*Math.sin(game.time*28)+crash*.132*sin(game.time*51)
    // Frame the barista over the shoulder independently of the aisle direction.
    pan=damp(pan,talking?game.speech.pan||0:0,7,dt)
    const yaw=cam.yaw+pan
    const dx=sin(yaw)*cos(cam.pitch),dz=cos(yaw)*cos(cam.pitch),dy=sin(cam.pitch)
    shoulder=damp(shoulder,car?0:talking?-.566:offset,7,dt)
    // Keep the lateral framing on the same collision-tested path as the boom.
    const sx=dx+cos(yaw)*shoulder/distance,sz=dz-sin(yaw)*shoulder/distance
    // Cars move independently of the static collision grid. Collect the few
    // close enough to intersect the camera path before sampling it.
    vehicles.length=0
    for(const c of game.cars){
      if(c!==car&&abs(c.x-x)<distance+3&&abs(c.z-z)<distance+3)vehicles.push(c)
    }
    let room=distance
    for(let i=.28;i<=distance+.16;i+=.17){
      const px=x+sx*i,pz=z+sz*i,py=y+focus+dy*i
      const blocked=vehicles.some(c=>py<c.y+(c.type===2?1.98:c.type===4?1.14:c.type?1.72:1.43)&&py>c.y-.15&&touchesCar(c,px,pz,.157))
      if(blocked||overlap(px,py-.135,pz,.138,.27)||footing(px,pz,py)>py-.183){
        room=max(.19,i-.25);break
      }
    }
    limit=room<limit?room:damp(limit,room,8,dt)
    const cx=x+sx*limit,cz=z+sz*limit
    camera.position.set(cx,max(.24,footing(cx,cz,y+focus+dy*limit)+.2,y+focus+dy*limit+verticalKick),cz)
    camera.rotation.set(-cam.pitch+crash*.021*cos(game.time*47),yaw,crash*.031*sin(game.time*41),'YXZ')
    if(!car&&limit<.76)player.root.visible=false
    // A passing walker should never drag the camera in and out of a crowd.
    // Cull just the body containing the lens, for this frame alone.
    for(const q of game.people){
      if(q.model?.root.visible&&(q.x-cx)**2+(q.z-cz)**2<.24&&camera.position.y>q.y-.08&&camera.position.y<q.y+1.98)
        q.model.root.visible=false
    }
  }
}
