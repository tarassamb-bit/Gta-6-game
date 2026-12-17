import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,MeshBasicMaterial} from 'three'
import {initTerrain,terrain,roads,places,height,overlap,buildings,solid,STEP} from '../src/world.js'
import {simulation,fitsVehicle} from '../src/motion.js'
import {landmarks} from '../src/landmarks.js'
import {roadside} from '../src/scenery.js'
import {tiles} from '../src/tiles.js'
import {plazaY,cottages,lanes,coastWalk,capeCrossing} from '../src/cape-layout.js'
import {capeTown} from '../src/cape.js'

initTerrain()
const world=tiles({scene:new Scene(),mat:new MeshBasicMaterial(),label(){}})
landmarks(world)
const update=capeTown(world)
roadside(world)
world.flush()
world.update(500,-31)
// The telescope is normally installed by the browser's discovery system.
solid(535,26,.91,.91,height(535,26)-.17,1.81,0,true)
const place=places.find(p=>p.name==='Cape Lucía')
const road=roads.find(r=>r.name==='Estuary Drive')

function walk(game,route){
  const p=game.p
  for(const [x,z] of route){
    const distance=()=>Math.hypot(p.x-x,p.z-z)
    const limit=50+Math.ceil(distance()*28)
    let i=0
    while(distance()>.061){
      assert.ok(i++<limit,'blocked at '+[p.x,p.z]+' heading to '+[x,z])
      game.camera.yaw=Math.atan2(p.x-x,p.z-z)
      const before=p.y
      game.step(.012,{forward:1,left:0},0)
      assert.ok(p.grounded&&Math.abs(p.y-before)<.27,'drop at '+[p.x,p.z])
      assert.notEqual(p.y,terrain(p.x,p.z),'gap at '+[p.x,p.z])
    }
  }
}

test('Cape Lucía arrival, cottage approaches and roof geometry are usable',()=>{
  const game=simulation([])
  game.travel(place)
  assert.equal(game.p.x,place.x)
  assert.equal(game.p.z,place.z)
  assert.ok(Math.abs(game.p.y-plazaY)<.025)
  for(const [x,z,,d,,a] of cottages){
    assert.ok(buildings.some(b=>b.x===x&&b.z===z))
    const X=x+Math.sin(a)*(d/2+1.17),Z=z+Math.cos(a)*(d/2+1.17)
    assert.equal(height(X,Z),plazaY)
    assert.equal(overlap(X,plazaY+.004,Z,.32),null,'door blocked at '+[x,z])
  }
  for(const mesh of world.scene.children){
    assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite))
  }
})

test('all four lanes connect to the kerb, and both traffic lanes stay clear',()=>{
  for(const [[a,b],[c,d],[x,z]] of lanes){
    const dist=p=>Math.hypot(p.x-x,p.z-z)
    const p=road.path.reduce((a,b)=>dist(a)<dist(b)?a:b)
    const game=simulation([]),start=[(a+c)/2,(b+d)/2]
    game.travel({x:start[0],z:start[1],yaw:0})
    walk(game,[[p.x+p.rx*6,p.z+p.rz*6],start])
  }
  for(const p of road.path){
    if(p.z< -100||p.x<430)continue
    for(const d of [-2.4,2.4]){
      const x=p.x+p.rx*d,z=p.z+p.rz*d
      assert.ok(fitsVehicle(x,z,Math.atan2(-p.rz,p.rx),[],null),[x,z].join(','))
    }
  }
})

test('the chapel steps are walkable and the bells can be rung again after a pause',()=>{
  const game=simulation([])
  game.travel(place)
  assert.ok(!game.canRing())
  walk(game,[[496.5,-25],[496.5,-35.7],[500,-39],[500,-41.41],[501.33,-41.82]])
  assert.ok(Math.abs(game.p.y-plazaY-.381)<.01)
  assert.ok(game.canRing())
  game.interact()
  assert.equal(game.chime,'bells')
  assert.ok(!game.canRing())
  game.time+=.23
  update(game)
  assert.ok(world.scene.children.some(m=>Math.abs(m.rotation.x)>.1))
  game.time+=5
  assert.ok(game.canRing())
})

test('the crossing, boardwalk, lookout and lighthouse landing connect both ways',()=>{
  const game=simulation([])
  game.travel(place)
  const path=[[place.x,place.z],[501,-5.4],[501.99,1.02],[capeCrossing.x,capeCrossing.z],
    ...coastWalk,[533.5,28.4],[536.6,28.4],[537.7,25],[539.36,25]]
  walk(game,path)
  walk(game,path.reverse())
})

// Check the triangular land mesh itself. Its surface can sit above the
// bilinear terrain sample on the inside of a bend or a steep shoulder.
test('grass stays below the paths and the deck on the graded hillside',()=>{
  for(let x=452.13;x<548;x+=.34)for(let z=-97.8;z<32;z+=.34){
    const h=height(x,z)
    if(h===terrain(x,z))continue
    const a=STEP*Math.floor(x/STEP),b=STEP*Math.floor(z/STEP)
    const u=(x-a)/STEP,v=(z-b)/STEP
    const ground=terrain(a,b)*(1-Math.max(u,v))+terrain(a+STEP,b+STEP)*Math.min(u,v)+
      (u>v?terrain(a+STEP,b):terrain(a,b+STEP))*Math.abs(u-v)
    assert.ok(h>ground+.005,'terrain protrudes at '+[x,z])
  }
})
