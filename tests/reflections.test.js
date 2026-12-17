import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Object3D,Vector3,WebGLCoordinateSystem} from 'three'
import {paintProbe} from '../src/paint-probe.js'

function setup(){
  const car=new Object3D(),camera=new Object3D(),sky=new Object3D(),faces=[]
  camera.position.set(1,2,6)
  const renderer={
    coordinateSystem:WebGLCoordinateSystem,
    setRenderTarget(target,face){if(target)faces.push(face)},
    render(){}
  }
  const u={uDay:{value:1},uDusk:{value:0},uRain:{value:0},uMist:{value:0},uSun:{value:new Vector3(1,0,0)}}
  const probe=paintProbe(renderer,{},camera,sky,u)
  probe.mount(car)
  const draw=(time,busy=false)=>probe.capture(time,true,busy)
  for(let i=0;i<6;i++)draw(0)
  assert.deepEqual(faces,[0,1,2,3,4,5])
  faces.length=0
  return {camera,sky,u,car,faces,draw}
}

test('skipping a reflection frame does not lose the start of the next capture',()=>{
  const {car,faces,draw,camera,sky,u}=setup()
  car.position.x+=4
  draw(.02)
  draw(.07,true)
  assert.equal(faces.length,0)
  for(let i=1;i<=6;i++)draw(i*.08)
  assert.deepEqual(faces,[0,1,2,3,4,5])
  assert.equal(u.coatWeight.value,1)
  assert.deepEqual(sky.position,camera.position)
  assert.equal(sky.scale.x,1)
})

test('changing sun or rain while paused refreshes the parked car and respects distance',()=>{
  const {u,faces,draw,camera}=setup()
  draw(0)
  assert.equal(faces.length,0)
  u.uSun.value.set(0,1,0)
  draw(0)
  draw(0)
  u.uRain.value=1
  for(let i=0;i<6;i++)draw(0)
  assert.deepEqual(faces,[0,1,0,1,2,3,4,5])
  camera.position.z=80
  draw(1)
  assert.equal(u.coatWeight.value,0)
})
