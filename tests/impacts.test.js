import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Scene,MeshBasicMaterial,Group,Mesh,BoxGeometry} from 'three'
import {drive,vehicle,simulation,fitsVehicle} from '../src/motion.js'
import {initTerrain,height,solid,overlap,roads} from '../src/world.js'
import {bodywork,hinge,breakable,onCrash} from '../src/damage.js'
import {overlook} from '../src/overlook.js'
import {tiles} from '../src/tiles.js'

initTerrain()

function run(c,others=[]){
  for(let i=0;i<130&&!c.impact;i++)drive(c,.01,0,0,false,[c,...others])
  return c
}

test('wall impacts rebound with energy loss and crush the struck end',()=>{
  solid(-80,200,12,.4,4,4)
  for(const sign of [-1,1]){
    const c=vehicle(-80,200+sign*4,0)
    c.speed=sign*11
    run(c)
    assert.ok(c.speed*sign< -1.6&&Math.abs(c.speed)<6)
    assert.equal(c.dents.length,1)
    assert.ok(c.dents[0].end*sign<0)
    assert.ok(fitsVehicle(c.x,c.z,c.yaw,[],c))
    const g=simulation([c])
    g.car=c;c.speed=0
    g.interact()
    assert.equal(g.car,null)
    assert.equal(c.dents.length,1)
    g.interact();g.roads=roads;g.reset()
    assert.equal(c.dents,null)
  }
})

test('an angled impact retains tangential momentum without tunnelling',()=>{
  solid(-160,200,18,.5,4,4)
  const c=vehicle(-160,205,.57)
  c.speed=25
  run(c)
  assert.ok(c.impact>10)
  const vx=-Math.sin(c.yaw)*c.speed+Math.cos(c.yaw)*c.slip
  const vz=-Math.cos(c.yaw)*c.speed-Math.sin(c.yaw)*c.slip
  assert.ok(vx< -4&&vz>3)
  assert.ok(Math.abs(c.spin)>.1)
  assert.ok(Math.abs(c.pull)>.001)
  for(let i=0;i<100;i++){
    drive(c,.01,0,0,false,[c])
    assert.ok(fitsVehicle(c.x,c.z,c.yaw,[],c))
    assert.ok(c.z>200)
  }
})

test('bumper contact dents both vehicles and a slow tap leaves the paint alone',()=>{
  const front=vehicle(-240,200)
  const slow=vehicle(-240,204.58)
  slow.speed=1
  run(slow,[front])
  assert.equal(slow.dents,undefined)
  const fast=vehicle(-240,206)
  fast.speed=23
  run(fast,[front])
  assert.ok(fast.dents[0].end<0&&front.dents[0].end>0)
  assert.ok(fast.speed<0)
})

test('a lamp survives parking speed, releases under load and settles just once',()=>{
  const world={},o=solid(-320,200,.29,.29,4,6,0,true)
  let hits=0,tilt=0
  hinge(world,o,9,(x,z)=>{
    assert.ok(z<-.98)
    hits++
    return a=>tilt=a
  })
  const c=vehicle(-320,203)
  c.speed=4;run(c)
  assert.equal(hits,0)
  assert.ok(c.speed<0)
  const fast=vehicle(-320,205)
  fast.speed=20;run(fast)
  assert.equal(hits,1)
  assert.ok(fast.speed>5&&fast.speed<18)
  assert.equal(overlap(-320,4,200,.3),null)
  for(let i=0;i<250;i++)for(const step of world.falls)step(.01)
  assert.equal(world.falls.size,0)
  assert.equal(tilt,1.55)
})

test('car deformation is local to one car and repair restores shared geometry',()=>{
  const root=new Group(),g=new BoxGeometry(2,1,4.4,8,4,10)
  const panel=new Mesh(g),other=new Mesh(g)
  root.add(panel);root.position.set(44,131,-582);root.rotation.y=1.5
  const deform=bodywork(root,[panel]),c={dents:[{side:0,end:-2.19,u:0,v:1,depth:.48,radius:1.6}]}
  deform(c)
  assert.equal(other.geometry,g)
  const pos=panel.geometry.attributes.position
  let moved=0
  for(let i=0;i<pos.count;i++){
    const change=pos.getZ(i)-g.attributes.position.getZ(i)
    if(change>.1)moved++
    if(g.attributes.position.getZ(i)>0)assert.ok(Math.abs(change)<.00001)
  }
  assert.ok(moved>5)
  assert.ok(panel.geometry.attributes.normal.array.every(Number.isFinite))
  c.dents=null;deform(c)
  assert.equal(panel.geometry,g)
})

test('crash damage builds up and a bent car pulls and accelerates worse',()=>{
  solid(-80,200,12,.4,4,4)
  const hit=vehicle(-80,204)
  hit.speed=24
  run(hit)
  assert.ok(hit.damage>.25)
  assert.ok(hit.hits>=1)
  const clean=vehicle(0,150),bent=vehicle(0,150)
  bent.damage=1
  for(let i=0;i<120;i++){
    drive(clean,.01,1,0,false,[clean])
    drive(bent,.01,1,0,false,[bent])
  }
  assert.ok(clean.speed>8)
  assert.ok(clean.speed>bent.speed+1.5)
})

test('hitting a parked car shoves it and dents both bodies',()=>{
  const front=vehicle(-60,200),rear=vehicle(-60,206)
  rear.speed=23
  run(rear,[front])
  assert.ok(front.dents&&front.dents.length===1)
  assert.ok(rear.dents&&rear.dents.length===1)
  assert.ok(front.z<199.96)
  assert.ok(front.shock>0)
})

test('breaking scenery reports its material and position for debris',()=>{
  const hits=[]
  const stop=onCrash((x,y,z,kind,force)=>hits.push({x,y,z,kind,force}))
  const world=tiles({scene:new Scene(),mat:new MeshBasicMaterial(),label(){}})
  const b=world.tile(20,200),start=b.p.length
  b.box(0,0,0,1,1,1,0xffffff)
  const o=solid(20,200,.3,.3,0,2,0,true)
  breakable(b,start,o,[20,.5,200],2,{kind:'wood'})
  world.flush()
  o.topple(1,0,12)
  stop()
  assert.equal(hits.length,1)
  assert.equal(hits[0].kind,'wood')
  assert.deepEqual([hits[0].x,hits[0].z],[20,200])
  assert.ok(hits[0].force>5)
})

test('the summit approach stays flush with the road and rails enclose the drop',()=>{
  const world=tiles({scene:new Scene(),mat:new MeshBasicMaterial(),label(){}})
  const {a,point}=overlook(world)
  for(const v of [-4.3,-3,-1,0,1.5,3.8,4.3]){
    let last=height(...point(3.9,v))
    for(let i=0;i<=200;i++){
      const u=4+i*.05,[x,z]=point(u,v),h=height(x,z)
      assert.ok(Math.abs(last-h)<.04,'step at '+[u,v,last,h])
      if(u>8)assert.ok(Math.abs(h-a.y)<.001)
      last=h
    }
    const [x,z]=point(15.32,v)
    assert.ok(overlap(x,a.y+.01,z,.3))
  }
})
