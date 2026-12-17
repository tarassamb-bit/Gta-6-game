import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Scene,MeshBasicMaterial} from 'three'
import {initTerrain,height,terrain,overlap,beachPath,home,cityZ} from '../src/world.js'
import {vehicle,simulation,fitsVehicle} from '../src/motion.js'
import {avenues} from '../src/streetlife.js'
import {buildPromenade} from '../src/showcase.js'
import {coast} from '../src/coast.js'
import {tiles} from '../src/tiles.js'
import {Batch} from '../src/geo.js'
import {marea} from '../src/oceanfront.js'

initTerrain()
const world=tiles({scene:new Scene(),mat:new MeshBasicMaterial(),label(){}})
avenues(world)
coast(world)
buildPromenade(world)
marea(world,new Batch(),-25,240,25.32,16.28)
world.update(home.x,home.z)
function walk(g,left,sprint=false){
  g.step(.01,{forward:0,left,turn:0,shift:sprint},0)
}

test('Ocean Drive keeps both lanes clear below its signs and protects the posts',()=>{
  const suv=vehicle(1.88,240,0,2)
  for(let z=cityZ[0];z<=cityZ.at(-1);z+=.5){
    for(const lane of [-1.88,1.88]){
      assert.ok(fitsVehicle(lane,z,0,[],suv),'lane blocked at '+[lane,z])
    }
  }
  for(const corner of cityZ.slice(0,-1)){
    const z=corner+9
    assert.ok(overlap(6.55,4.2,z,.305),'missing post')
    assert.equal(overlap(2.4,4.2,z,.305,4),null)
    assert.ok(overlap(2.4,8.81,z,.1,.24),'missing overhead sign')
  }
})

test('the beach crossing is continuous from the plaza into swimming depth and back',()=>{
  const g=simulation([vehicle(4.861,242.16,.009)])
  for(const left of [-1,1]){
    let arrived=false
    for(let i=0;i<1600;i++){
      const before=g.p.y
      walk(g,left)
      const {x,y,z,swim}=g.p
      assert.equal(overlap(x,y+.003,z,.305),null)
      if(x>=beachPath.start&&x<=beachPath.end){
        assert.ok(Math.abs(y-before)<.024)
        assert.ok(y>=terrain(x,z))
      }
      if(left<0?x>=50:x<=home.x+.02){
        arrived=true
        assert.equal(swim,left<0)
        break
      }
    }
    assert.ok(arrived,'blocked at '+[g.p.x,g.p.z])
  }
})

test('the furniture, rope and planter collisions match their positions on the beach',()=>{
  const g=simulation([])
  for(const [name,x,z,target,tolerance] of [
    ['hydrant',8.4,241.4,6.5,.57],['utility box',8.4,238.6,6.55,.65],
    ['street lamp',8.4,236.2,6.45,.56],['bench',10.3,241.4,12.85,.79],
    ['bench end',10.3,243.2,12.85,.79],['café chairs',10.3,237.78,12.46,.82],
    ['menu',10.2,239.33,11.52,.88],['plant',10.3,243.78,13.223,.72],
    ['bin',10.3,246.469,12.9,.85],['flowers',11.1,248,13.88,.84]
  ]){
    const left=Math.sign(x-target)
    g.travel({x,z,yaw:0})
    for(let i=0;i<85;i++)walk(g,left,true)
    const gap=(g.p.x-target)*left
    assert.ok(gap>=.305&&gap<tolerance,name+' gap '+gap)
    assert.equal(overlap(g.p.x,g.p.y+.003,g.p.z,.305),null)
  }
  for(const side of [-1,1]){
    const x=16.48,z=beachPath.z+side*.873
    assert.ok(overlap(x,height(x,z)+.13,z,.305))
    assert.equal(overlap(x,height(x,z)+1.2,z,.305),null)
  }
})

test('the café admits walkers through the open doorway, with solid glass and furnishings',()=>{
  const {x,z,half,station,contains}=world.cafe
  const g=simulation([])
  g.travel({x:x+1,z,yaw:0})
  for(let i=0;i<190;i++)walk(g,1)
  assert.ok(contains(g.p))
  assert.ok(g.p.x<x-4.3&&g.p.x>=x-4.42)
  assert.equal(overlap(g.p.x,g.p.y+.003,g.p.z,.305),null)
  assert.ok(g.p.x-station<2.58)
  assert.equal(overlap(station,height(station,z)+.003,z,.393),null)
  for(let i=0;i<160;i++)walk(g,-1)
  assert.equal(contains(g.p),false)
  assert.ok(g.p.x>x+.3)
  for(const s of [-1,1]){
    const pane=z+2*s
    g.travel({x:x+.87,z:pane,yaw:0})
    for(let i=0;i<85;i++)walk(g,1,true)
    assert.ok(g.p.x>=x+.45)
    assert.ok(overlap(x-4.293,4.23,z+s*1.336,.305),'stool')
    assert.ok(overlap(x-1.342,4.23,z+s*(half-1.157),.305),'table')
  }
})

test('backing away after speaking to Dani takes the player through the door',()=>{
  const {x,z,station,contains}=world.cafe
  for(const side of [-.38,0,.38]){
    const g=simulation([])
    g.travel({x:x-4.34,z:z+side,yaw:1.28})
    g.indoors=true
    const q={x:station,z,y:g.p.y,eyeHeight:1.59,barista:true}
    g.speech={q,framing:true}
    for(let i=0;i<100;i++)walk(g,0)
    for(let i=0;i<150;i++)g.step(.01,{forward:-1,left:0,turn:0},0)
    assert.equal(g.speech.framing,false)
    assert.equal(contains(g.p),false)
    assert.ok(g.p.x>x+.6)
    assert.ok(Math.abs(g.p.z-z-side)<.05)
  }
})

test('the close beach and plaza models have finite surfaces and valid triangles',()=>{
  let detailed=0
  for(const mesh of world.scene.children){
    const g=mesh.geometry
    if(!g||!mesh.visible||g.index.count<5000)continue
    for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite))
    assert.ok(g.index.array.every(i=>i<g.attributes.position.count))
    assert.equal(g.index.count%3,0)
    detailed++
  }
  assert.ok(detailed>=4)
  assert.equal(world.festoons.length,37)
})
