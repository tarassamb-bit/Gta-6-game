import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Object3D} from 'three'
import {followCamera} from '../src/camera.js'
import {vehicle,simulation,touchesCar} from '../src/motion.js'
import {home,solid,initTerrain} from '../src/world.js'

initTerrain()

function rig(cars=[],people=[]){
  const game=simulation(cars,people)
  const camera=new PerspectiveCamera(58,16/9,.08,2400)
  const player={root:new Object3D()}
  const update=followCamera(camera,game,player)
  game.snap=true
  update(.01)
  return {game,camera,player,update}
}

test('the starting camera keeps the car and horizon in frame',()=>{
  const car=vehicle(4.861,242.16,.009)
  const {camera,game}=rig([car])
  assert.equal(game.near,car)
  assert.ok(Math.abs(camera.fov-55)<.01)
  assert.ok(camera.position.z>home.z+4.8)
  assert.ok(camera.position.y>6&&camera.position.y<6.3)
  camera.updateMatrixWorld()
  for(const [x,y,z] of [[3.91,4,244.4],[5.86,5.3,240],[home.x,4.15,home.z],[83,45,113]]){
    const sample=camera.position.clone().set(x,y,z).project(camera)
    assert.ok(Math.abs(sample.x)<1&&Math.abs(sample.y)<1&&sample.z<1)
  }
})

test('orbiting above a parked SUV retracts the camera and eases back into place',()=>{
  const c=vehicle(0,0,.33,2)
  const {game,camera,update}=rig([c])
  game.travel({x:0,z:-3.8,yaw:0,pitch:-.11})
  update(.01)
  const {position:p}=camera
  assert.ok(p.z< -2.37)
  assert.equal(touchesCar(c,p.x,p.z,.12),false)
  const before=p.z
  c.x=30
  update(.016)
  assert.ok(p.z>before&&p.z<before+1)
  for(let i=0;i<80;i++)update(.016)
  assert.ok(p.z>.9)
})

test('tight spaces hide the near body, passers-by do not jerk the camera',()=>{
  const q={x:home.x-.35,y:4.15,z:home.z+4.9,radius:.3,model:{root:new Object3D()}}
  const {game,camera,update,player}=rig([],[q])
  assert.equal(q.model.root.visible,true)
  game.camera.pitch=0
  update(.016)
  assert.equal(q.model.root.visible,false)
  assert.ok(camera.position.z>home.z+4.8)
  solid(-160,5.6,2,.25,4,4)
  game.travel({x:-160,z:5,yaw:0})
  update(.016)
  assert.equal(player.root.visible,false)
  assert.ok(camera.position.z<5.4)
})

test('conversation frames a seated local and releases on movement or a mouse turn',()=>{
  const {game,update,camera}=rig()
  const q={x:game.p.x-1.6,y:game.p.y,z:game.p.z,eyeHeight:1.28}
  const controls={forward:0,left:0,turn:0,space:false}
  game.speech={q,framing:true}
  for(let i=0;i<90;i++){game.step(.01,controls,0);update(.01)}
  camera.updateMatrixWorld()
  const eye=camera.position.clone().set(q.x,q.y+q.eyeHeight,q.z).project(camera)
  assert.ok(Math.abs(eye.x)<.4&&Math.abs(eye.y)<.5)
  assert.ok(game.camera.yaw>1.2&&game.camera.pitch>.21)
  game.step(.01,{...controls,forward:1},0)
  assert.equal(game.speech.framing,false)
  game.speech.framing=true
  game.camera.yaw=-.397
  game.camera.manual=1
  game.step(.01,controls,0)
  assert.equal(game.speech.framing,false)
  assert.equal(game.camera.yaw,-.397)
})
