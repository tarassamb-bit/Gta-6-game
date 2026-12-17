import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,MeshBasicMaterial} from 'three'
import {tiles} from '../src/tiles.js'
import {roads,places,initTerrain,height,terrain,overlap} from '../src/world.js'
import {roadside} from '../src/scenery.js'
import {simulation,fitsVehicle} from '../src/motion.js'
import {mountainVillage} from '../src/village.js'

initTerrain()
const world=tiles({scene:new Scene(),mat:new MeshBasicMaterial(),label(){}})
mountainVillage(world)
roadside(world)
world.flush()

test('walk from the Pinar Alto lookout to the upper homes and back without jumping',()=>{
  const game=simulation([]),p=game.p
  game.travel(places.find(place=>place.name==='Pinar Alto'))
  const lower=[[-196,-468],[-197.8,-465],[-197.8,-457],[-196,-448],[-196,-439.2]]
  const upper=[[-194.8,-476.2],[-196,-483],[-197.25,-490.6],[-197.25,-500.5]]
  for(const [x,z] of [...lower,...lower.reverse(),...upper,...upper.reverse(),[-196,-472.8]]){
    let frames=0
    while(Math.hypot(p.x-x,p.z-z)>.06){
      assert.ok(frames++<350,'blocked at '+[p.x,p.z])
      game.camera.yaw=Math.atan2(p.x-x,p.z-z)
      const before=p.y
      game.step(.012,{forward:1,left:0},0)
      assert.ok(p.grounded&&Math.abs(p.y-before)<.29,'step at '+[p.x,p.z])
      assert.notEqual(p.y,terrain(p.x,p.z),'paving gap at '+[p.x,p.z])
    }
  }
})

test('upper street and both travel lanes through Pinar Alto stay clear',()=>{
  for(let x=-239;x<-158;x+=.25){
    const y=height(x,-500.2)
    assert.ok(y>terrain(x,-500.2))
    assert.equal(overlap(x,y+.005,-500.2,.31),null,'upper street at '+x)
  }
  for(const p of roads.find(r=>r.name==='Ridge Route').path){
    if(p.x< -246||p.x> -142||p.z< -495||p.z> -470)continue
    for(const d of [-2.26,2.26]){
      assert.ok(fitsVehicle(p.x+p.rx*d,p.z+p.rz*d,Math.atan2(-p.rz,p.rx),[],null),'road at '+[p.x,p.z])
    }
  }
})
