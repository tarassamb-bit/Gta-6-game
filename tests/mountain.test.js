import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,MeshBasicMaterial} from 'three'
import {initTerrain,obstacles,overlap} from '../src/world.js'
import {advanceDebris} from '../src/damage.js'
import {tiles} from '../src/tiles.js'
import {roadside} from '../src/scenery.js'
import {collide} from '../src/impacts.js'
import {vehicle,drive} from '../src/motion.js'
import {jumpPoint,jumpYaw,lane} from '../src/jump.js'

initTerrain()
const scene=new Scene(),world=tiles({scene,mat:new MeshBasicMaterial()})
roadside(world)
world.flush()

test('markers shear away and individual guardrail spans yield only at speed',()=>{
  const marker=obstacles.find(o=>o.threshold===1.3&&o.bottom>55)
  const rails=obstacles.filter(o=>o.threshold===6.2&&o.bottom>55)
  const hit=(o,s)=>collide(vehicle(o.x,o.z+2.3),o,o.x,o.z+2.3,0,-s)
  assert.ok(marker&&rails.length>2)
  assert.ok(overlap(marker.x,marker.bottom+.52,marker.z,.01))
  assert.ok(hit(marker,10)[1]<-8)
  assert.ok(!overlap(marker.x,marker.bottom+.52,marker.z,.01))
  hit(rails[0],3)
  assert.ok(!rails[0].disabled)
  hit(rails[0],14)
  assert.ok(rails[0].disabled&&!rails[1].disabled)
  for(let i=0;i<70;i++)advanceDebris(.016)
  assert.ok(scene.children.some(m=>m.geometry.attributes.position.version>0))
  for(const m of scene.children)assert.ok(m.geometry.attributes.position.array.every(Number.isFinite))
})

test('the Sierra jump launches uphill and lands under gravity',()=>{
  const {x,z}=jumpPoint(-10.4),c=vehicle(x,z,jumpYaw)
  let peak=0
  for(let i=0;i<800;i++){
    drive(c,.01,1,0,false,[c])
    const t=lane(c.x,c.z)
    if(t>17&&t<18)assert.ok(c.airborne&&c.vy>5)
    peak=Math.max(peak,c.clearance)
    if(peak>12&&!c.airborne){
      assert.ok(t>60&&t<90&&c.landing>.5)
      return
    }
  }
  assert.fail('jump failed to land')
})
