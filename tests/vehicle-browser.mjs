import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {createServer} from 'vite'

// Use development-only scene access to check the actual rig and GPU meshes.
// The public build never exposes these objects.
const server=await createServer({server:{host:'localhost',port:0,open:false,hmr:false}})
let browser
try{
  await server.listen()
  browser=await chromium.launch({executablePath:chromium.executablePath(),args:['--enable-gpu']})
  const page=await browser.newPage({viewport:{width:1080,height:608}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(()=>window.world&&!document.getElementById('loading'),null,{timeout:45000})
  const heights=await page.evaluate(async()=>{
    const {game,actors,motion,geography,world}=window
    const rider=actors.player,car=game.cars[0]
    const wait=async n=>{while(n-->0)await new Promise(requestAnimationFrame)}
    const feet=[]
    for(let i=0;i<5;i++){
      game.interact()
      await wait(i+2)
      if(game.car!==car||rider.actions.drive.getEffectiveWeight()<.99)throw Error('Failed to take driver seat')
      game.interact()
      await wait(2)
      if(game.car||rider.actions.drive.getEffectiveWeight()!==0)throw Error('Stale driving animation')
      rider.root.updateMatrixWorld(true)
      for(const name of ['foot_l','foot_r']){
        const bone=rider.model.getObjectByName(name)
        feet.push(bone.matrixWorld.elements[13]-game.p.y)
      }
    }
    const lamp=geography.obstacles.find(o=>o.topple&&o.x===-7.26&&o.z===230)
    const suv=game.cars.find(c=>c.type===2&&!c.traffic)
    Object.assign(suv,motion.vehicle(-1,230,Math.PI/2,2),{speed:21})
    game.car=suv
    for(let i=0;i<50&&!lamp.disabled;i++)motion.drive(suv,.01,0,0,false,[suv])
    if(!lamp.disabled||!suv.dents?.length)throw Error('Lamp failed to release')
    await wait(8)
    game.reset()
    await wait(4)
    if(suv.dents)throw Error('Recovery did not repair bodywork')
    game.travel(geography.places.find(p=>p.name==='Sierra Vista'))
    await wait(4)
    if(!rider.root.visible||!world.overlookLights.length)throw Error('Summit failed to load')
    game.stageJump()
    const jumper=game.car
    if(!jumper)throw Error('Ramp staging failed')
    let peak=0,landed=false
    for(let i=0;i<850;i++){
      game.step(.01,{forward:1,left:0,turn:0,space:false},0)
      actors.step(.01)
      peak=Math.max(peak,jumper.clearance)
      if(peak>12&&!jumper.airborne){landed=true;break}
    }
    if(!landed)throw Error('Missed jump: '+[peak,jumper.x,jumper.z,jumper.speed])
    return feet
  })
  // Ankle pivots sit just above the soles, about 10 cm above the road.
  assert.ok(heights.every(h=>h>.035&&h<.17),heights.join(', '))
  assert.deepEqual(errors,[])
  console.log('Passed five driver exits, lamp collision, SUV repair and Sierra Vista jump in traffic')
}finally{
  await browser?.close()
  await server.close()
}
