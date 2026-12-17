import {test} from 'node:test'
import assert from 'node:assert/strict'
import {initTerrain,terrain,roadAt,roads,height,places,home,solid,overlap,footing} from '../src/world.js'
import {vehicle,drive,simulation,fitsVehicle,personAt} from '../src/motion.js'
import {navigation} from '../src/navigation.js'
import {resolutionController} from '../src/quality.js'
import {flying,pad} from '../src/flight.js'
import {crossingSpeed} from '../src/traffic.js'

initTerrain()
const forward={forward:1,left:0,turn:0,shift:true,space:false}
const stopped={...forward,forward:0,shift:false}
const tick=(game,n,input=forward)=>{for(let i=0;i<n;i++)game.step(.01,input,0)}

test('the terrain stays below the asphalt along every route',()=>{
  let samples=0
  for(const r of roads)for(const p of r.path.slice(2,-2))for(const u of [0,.45,-.45]){
    const x=p.x+p.rx*r.width*u,z=p.z+p.rz*r.width*u
    assert.ok(terrain(x,z)<p.y+.008,r.name+' near '+[x,z])
    assert.ok(Number.isFinite(height(x,z)))
    samples++
  }
  assert.ok(samples>9000)
})

test('the route planner connects every destination to the nearest road node',()=>{
  const path=navigation()
  for(const place of places){
    const steps=path(home,place)
    const end=steps.at(-1),d=p=>Math.hypot(p.x-place.x,p.z-place.z)
    const closest=Math.min(...roads.flatMap(r=>r.path.map(d)))
    assert.ok(Math.abs(closest-d(end))<.001,place.name)
    assert.ok(steps.length<1250)
    for(let i=1;i<steps.length;i++)assert.ok(steps[i].distanceTo(steps[i-1])<3.6)
  }
  assert.equal(roadAt(0,0).road.type,'city')
})

test('solid pedestrians block both sprinting and driving',()=>{
  const q={x:home.x,y:4.15,z:home.z-3,radius:.33}
  const game=simulation([], [q])
  tick(game,120)
  assert.ok(game.p.z>q.z+.63&&game.p.z<q.z+.72)
  assert.equal(personAt([q],game.p.x,game.p.y,game.p.z),null)
  assert.ok(game.p.gait<.05)
  const c=vehicle(0,150)
  Object.assign(q,{x:0,z:143,y:4})
  c.speed=41
  for(let i=0;i<60;i++){
    drive(c,.01,1,0,false,[c],0,[q])
    assert.ok(c.z>q.z+2.6)
  }
})

test('a driver yields before the crossing and clears a walker waiting beside the door',()=>{
  const c=vehicle(-78.12,33.55)
  const q={x:-79.68,y:4,z:32.16,radius:.333,crossAt:-80}
  assert.equal(crossingSpeed(c,q),Infinity)
  assert.ok(fitsVehicle(c.x,c.z-.1,0,[c],c,[q]))
  c.z=36.5
  assert.equal(crossingSpeed(c,q),0)
  q.x=c.x
  assert.equal(fitsVehicle(c.x,34.58,0,[c],c,[q]),false)
  c.z=39
  assert.ok(crossingSpeed(c,q)>0&&crossingSpeed(c,q)<5)
})

test('car collision includes rotated corners and protects exit space',()=>{
  const car=vehicle(-80,239,Math.PI*.25)
  const q={x:car.x+.96*Math.cos(car.yaw)+2.19*Math.sin(car.yaw),z:car.z-.96*Math.sin(car.yaw)+2.19*Math.cos(car.yaw)}
  solid(q.x,q.z,.11,.11,4,2,0,true)
  assert.equal(fitsVehicle(car.x,car.z,car.yaw,[car],car),false)
  const c=vehicle(4.64,241.71,.034)
  const g=simulation([c])
  g.interact()
  assert.equal(g.car,c)
  c.speed=13;g.interact()
  assert.equal(g.car,c)
  c.speed=0
  solid(c.x-1.6,c.z,1.3,1.3,4,3)
  g.interact()
  assert.equal(g.car,null)
  assert.ok(g.p.x>c.x)
})

test('a jump can land on a bench without sinking into it',()=>{
  const x=-156,z=148
  solid(x,z,2.4,.91,4.15,.82)
  const game=simulation([])
  game.travel({x,yaw:0,z:z+1.57})
  game.jump()
  tick(game,43,{...forward,shift:false});tick(game,83,stopped)
  assert.ok(game.p.grounded)
  assert.ok(Math.abs(game.p.y-4.97)<.001)
  assert.equal(footing(game.p.x,game.p.z,game.p.y),game.p.y)
  assert.ok(!overlap(game.p.x,game.p.y,game.p.z,.305))
})

test('crests distinguish a slow crossing from a fast flight and damped landing',()=>{
  function cross(speed){
    const c=vehicle(-349,199.63,Math.PI/2+.065)
    let clearance=0,landed=0,air=0
    for(let i=0;i<600&&c.x>=-382;i++){
      c.speed=speed
      drive(c,.01,1,0,false,[c])
      if(c.airborne)air++
      clearance=Math.max(clearance,c.clearance);landed=Math.max(landed,c.landing)
      assert.ok(c.y>=c.ground-.103)
    }
    return {clearance,landed,air}
  }
  assert.equal(cross(8).air,0)
  const fast=cross(40)
  assert.ok(fast.clearance>.31&&fast.air>15)
  assert.ok(fast.landed>.4)
})

test('uphill coasting loses more speed, braking transfers weight forward',()=>{
  const up=vehicle(-359,199.98,Math.PI*.5)
  const down=vehicle(-359,199.98,-Math.PI*.5)
  up.speed=down.speed=14
  for(let i=0;i<34;i++){
    drive(up,.01,0,0,false,[up])
    drive(down,.01,0,0,false,[down])
  }
  assert.ok(down.speed>up.speed+1.2)
  const flat=vehicle(-80,180);flat.speed=13
  for(let i=0;i<21;i++)drive(flat,.01,-1,0,false,[flat])
  assert.ok(flat.pitch<-.03&&flat.braking)
})

test('flight takes off, turns, respects the ceiling and returns to a safe spawn',()=>{
  const game=simulation([])
  game.flight=flying(game)
  game.travel(places.find(p=>p.icon==='heli'))
  assert.ok(game.flight.ready())
  game.interact()
  tick(game,300,{...forward,left:1})
  assert.ok(game.car.y>pad.y+10&&game.car.yaw!==pad.yaw)
  tick(game,2400,{...stopped,shift:true})
  assert.equal(game.car.y,324)
  game.interact()
  assert.equal(game.car,null)
  assert.equal(game.flight.ready(),true)
})

test('adaptive resolution steps down under load and recovers after headroom',()=>{
  const q=resolutionController(),ratio=()=>q.ratio('auto',1280,720,2)
  const peak=ratio()
  for(let i=0;i<200;i++)q.sample(44)
  assert.ok(ratio()<peak*.8)
  assert.equal(q.reflect('auto'),false)
  for(let i=0;i<2300;i++)q.sample(16.7)
  assert.equal(ratio(),peak)
  assert.equal(q.reflect('auto'),true)
  assert.equal(q.reflect('low'),false)
})

test('adaptive mode keeps a legible 1x image and restores detail after a temporary slowdown',()=>{
  const q=resolutionController(),ratio=()=>q.ratio('auto',1600,900,1)
  for(let i=0;i<180;i++)q.sample(43)
  const lowest=ratio()
  assert.ok(lowest>=.78&&lowest<.9)
  for(let i=0;i<500;i++)q.sample(22.2)
  assert.ok(ratio()>lowest+.1)
  assert.ok(q.reflect('auto'))
  for(let i=0;i<400;i++)q.sample(i%80===0?153:24)
  assert.equal(q.ratio('high',1600,900,1),1)
  assert.equal(q.ratio('low',1600,900,1),.78)
  assert.ok(q.reflect('auto'))
})
