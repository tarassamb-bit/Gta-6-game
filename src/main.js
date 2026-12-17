import {wallet} from './shopping.js'

import {matchColorSpace} from './finish.js'
import {trafficFleet} from './fleet.js'
import {seafrontAssets,prefetch} from './seafront-assets.js'
import {grandTourer} from './grand-tourer.js'
import {motorcycle} from './moto.js'
import {resolutionController} from './quality.js'
import {loadPeople,preparePeople} from './person.js'
import {mountainVillage} from './village.js'
import {capeTown} from './cape.js'
import {islandSecrets} from './secrets.js'
import {activeSlot,readSlot,writeSlot} from './saves.js'
import {aircraft} from './aircraft.js'
import {frontage} from './avenue.js'
import {plaza,loadPromenade} from './showcase.js'
import {soundscape} from './audio.js'
import {trails} from './trails.js'
import {footprints} from './footprints.js'
import {effects} from './effects.js'
import {scenery} from './scenery.js'
import * as geography from './world.js'
import * as motion from './motion.js'
import {landmarks} from './landmarks.js'
import {contactShadows,bakeOcclusion} from './shadows.js'
import {interfaceUI} from './interface.js'
import {coast} from './coast.js'
import {initTerrain} from './world.js'
import {createRenderer,lettering} from './render.js'
import {tiles} from './tiles.js'
import {landscape,streets} from './land.js'
import {city} from './city.js'
import {marina} from './marina.js'
import {avenues} from './streetlife.js'
import {wilderness} from './nature.js'
import {wildlife} from './wildlife.js'
import {populate} from './population.js'
import {followCamera} from './camera.js'
import {clamp,min,max} from './math.js'

console.time('world')
const panel=document.querySelector('#loading')
function progress(amount,label){
  panel.style.setProperty('--progress',amount)
  if(label&&!panel.classList.contains('failed'))panel.querySelector('span').textContent=label
}
function nextStage(amount,label){
  progress(amount,label)
  // Give the browser time to present the loading state and decode images.
  return new Promise(resolve=>setTimeout(resolve,0))
}
const fonts=prefetch(Promise.all([document.fonts.load('110px Yellowtail'),document.fonts.load('600 20px Outfit')]))
const loaded=prefetch(loadPeople())
await nextStage(.09,'Mapping the coast…')
initTerrain()
const canvas=document.querySelector('#game'),letters=lettering()
const world=tiles({...createRenderer(canvas,letters),...letters})
const {camera,renderer}=world
const assets=seafrontAssets(world)
loadPromenade(assets)
assets.preload('coupe')
const state={quality:'auto',hour:16.223,sky:'clear',cycle:true,paused:false,sound:false,weather:{rain:0,mist:0,wind:1}}
const quality=resolutionController()
function resize(){
  const ratio=quality.ratio(state.quality,innerWidth,innerHeight,devicePixelRatio)
  renderer.setPixelRatio(ratio)
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth,innerHeight)
}
resize();window.addEventListener('resize',resize)
landscape(world)
streets(world)
await fonts
await nextStage(.26,'Building the city…')
const cityClock=city(world)
frontage(world)
avenues(world)
marina(world)
const animation=coast(world)
landmarks(world)
const clockTower=mountainVillage(world)
const updateCape=capeTown(world)
await nextStage(.44,'Planting the island…')
scenery(world)
wilderness(world)
world.flush()
await nextStage(.59,'Populating the streets…')
await loaded
preparePeople(world)
// Register the plaza's collision before residents are placed.
const updatePlaza=plaza(world,assets)
const actors=populate(world),{game}=actors
game.environment=state
world.ferris.game=game;game.ferris=world.ferris
const fly=aircraft(world,game)
// The main menu stays up until a slot is picked; only then read progress.
if(window.costaSlotChoice)await window.costaSlotChoice
const slot=activeSlot(),restore=readSlot(slot)
const secrets=islandSecrets(world,game)
const showCar=grandTourer(world,assets,game,actors.player)
const drawCars=trafficFleet(world,game)
const drawMoto=motorcycle(world,game)
const drawWildlife=wildlife(world)
await nextStage(.72,'Finishing Ocean Drive…')
await assets.ready(t=>progress(.72+.18*t))
await nextStage(.91,'Lighting Palm Beach…')
matchColorSpace(world)
bakeOcclusion(world)
const shadows=contactShadows(world,actors)
const updateEffects=effects(world,game,state)
const drawTrails=trails(world,game,state)
const steps=footprints(world,game,actors.player)
const follow=followCamera(camera,game,actors.player)
const {weather}=state
const keys=new Set(),down=(...a)=>a.some(k=>keys.has(k))
const clear=()=>keys.clear()
const audio=soundscape()
game.wallet=wallet(restore?.wallet)
const ui=interfaceUI(game,state,clear,resize,audio,saveGame)
let playtime=restore?.playtime??0
if(restore){
  const {p,car}=restore,hero=game.cars[0]
  if(car){
    Object.assign(hero,{x:car.x,z:car.z,yaw:car.yaw,damage:car.damage??0,speed:0})
    hero.axle=hero.y=geography.height(car.x,car.z)
  }
  if(p)Object.assign(game.p,{x:p.x,z:p.z,y:geography.height(p.x,p.z),yaw:p.yaw,vy:0,speed:0,grounded:true})
  if(restore.hour!=null)state.hour=restore.hour
  if(restore.cycle!=null)state.cycle=restore.cycle
  if(restore.weather)Object.assign(weather,restore.weather)
  if(restore.sky)state.sky=restore.sky
  if(restore.distance)game.distance=restore.distance
  // Every car keeps where the player left it: parked cars by pose, traffic
  // by its place along the route.
  if(restore.cars?.length===game.cars.length)game.cars.forEach((c,i)=>{
    const q=restore.cars[i]
    if(!q)return
    if(c.route&&q.s!=null){c.s=q.s;Object.assign(c,c.route.at(q.s))}
    else if(q.x!=null){Object.assign(c,{x:q.x,z:q.z,yaw:q.yaw,damage:q.damage??0,speed:0});c.axle=c.y=geography.height(q.x,q.z)}
  })
}
function saveGame(){
  // A player inside a car is saved standing beside it.
  const hero=game.cars[0],c=game.car,p=c?{x:c.x+Math.cos(c.yaw)*2.2,z:c.z-Math.sin(c.yaw)*2.2,yaw:c.yaw}:{x:game.p.x,z:game.p.z,yaw:game.p.yaw}
  return writeSlot(slot,{v:1,savedAt:Date.now(),playtime,place:document.querySelector('#district')?.textContent||'',
    wallet:game.wallet.data,p,car:{x:hero.x,z:hero.z,yaw:hero.yaw,damage:hero.damage??0},
    cars:game.cars.map(c=>c.route?{s:c.s}:{x:c.x,z:c.z,yaw:c.yaw,damage:c.damage??0}),
    hour:state.hour,cycle:state.cycle,sky:state.sky,weather:{...weather},distance:game.distance??0})
}
setInterval(saveGame,20000)
window.addEventListener('pagehide',saveGame)
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveGame()})
document.querySelector('#saveGame').onclick=()=>{game.toast=saveGame()?`Saved to Slot ${slot}`:'Could not save';game.toastTime=2.3}
document.querySelector('#mainMenu').onclick=()=>{saveGame();location.reload()}
window.addEventListener('blur',clear)
document.addEventListener('visibilitychange',()=>{
  clear()
  if(document.hidden&&state.sound)audio.setEnabled(false)
  if(!document.hidden){previous=performance.now();if(state.sound)audio.setEnabled(true)}
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return
  if(ui.key(e.code))return
  keys.add(e.code)
  if(e.code==='KeyE')ui.interact()
  if(e.code==='Space'){e.preventDefault();game.jump()}
  if(e.code==='KeyJ'&&!e.repeat)game.stageJump()
  if(e.code==='KeyR')game.reset()
})
let start,dragging=false
canvas.addEventListener('pointerdown',e=>{
  if(document.pointerLockElement||e.button!==0)return
  start=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)
})
canvas.addEventListener('pointerup',e=>{
  if(start&&!dragging&&!document.pointerLockElement)canvas.requestPointerLock?.()?.catch(()=>{})
  start=null;dragging=false
})
canvas.addEventListener('pointercancel',()=>{start=null;dragging=false})
window.addEventListener('pointermove',e=>{
  if(start&&Math.hypot(start[0]-e.clientX,start[1]-e.clientY)>3)dragging=true
  if(!dragging&&document.pointerLockElement!==canvas)return
  game.camera.yaw-=e.movementX*.0037
  game.camera.pitch=clamp(game.camera.pitch+e.movementY*.003,-.51,1.14)
  game.camera.manual=1.57
})
canvas.addEventListener('wheel',e=>{game.camera.zoom=clamp(game.camera.zoom+e.deltaY*.001,.64,1.53)},{passive:true})
function input(){
  return {
    forward:+down('KeyW','ArrowUp')-down('KeyS','ArrowDown'),
    left:+down('KeyA',...(game.car?['ArrowLeft']:[]))-down('KeyD',...(game.car?['ArrowRight']:[])),
    turn:game.car?0:+down('ArrowLeft')-down('ArrowRight'),
    slow:down('KeyC'),shift:down('ShiftLeft','ShiftRight'),space:down('Space')
  }
}
let previous=performance.now(),menuView='',settle=0
function frame(t){
  // Give the mirrors and the six faces of the paint probe time to settle
  // after a settings change, then leave the paused frame on the canvas.
  if(state.paused&&!(import.meta.env.DEV&&window.inspecting)){
    const view=[state.hour,state.sky,weather.wind,state.quality,game.gold(),canvas.width,canvas.height].join('/')
    if(view!==menuView){menuView=view;settle=8}
    if(!settle){
      previous=t
      requestAnimationFrame(frame)
      return
    }
    settle--
  }else menuView=''
  if(!state.paused&&state.quality==='auto'&&quality.sample(t-previous))resize()
  if(!state.paused)playtime+=min(1,(t-previous)/1000)
  const dt=state.paused?0:clamp((t-previous)/1000,0,.073)
  previous=t
  const control=input()
  const beforeDrive=game.distance
  for(let left=dt;left>0;left-=1/100)game.step(min(left,.01),control,weather.rain)
  const earned=game.wallet.advance(game.distance-beforeDrive,dt)
  if(earned)game.say('Driving reward  +€'+earned)
  game.indoors=!game.car&&world.cafe.contains(game.p)
  secrets();audio.update(game,state,control)
  if(game.car)game.car.impact=0
  if(state.cycle)state.hour=(state.hour+dt*.014)%24
  world.atmosphere(game.time,state.hour,weather)
  actors.update(dt);fly(dt);animation(game.time);cityClock(state.hour);clockTower(state.hour);updateCape(game);drawWildlife()
  shadows();steps();updateEffects(dt);drawTrails(dt)
  if(!import.meta.env.DEV||!window.inspecting)follow(dt)
  world.update(camera.position.x,camera.position.z)
  updatePlaza(camera);drawCars();showCar(dt);drawMoto(dt)
  const reflect=quality.reflect(state.quality)
  world.draw(reflect,reflect&&!world.noPost)
  ui.update()
  if(panel.isConnected&&!panel.classList.contains('failed'))panel.remove()
  requestAnimationFrame(frame)
}
if(import.meta.env.DEV){
  window.show=(x,y,z,angle=0,pitch=-.14)=>{
    state.paused=true;camera.position.set(x,y,z);camera.rotation.y=angle;camera.rotation.x=pitch;world.update(x,z)
    window.inspecting=true
  }
  Object.assign(window,{world,game,actors,weather,state,ui,geography,motion})
}
progress(1)
await new Promise((resolve,reject)=>requestAnimationFrame(t=>{
  try{frame(t);resolve()}catch(error){reject(error)}
}))
console.timeEnd('world')
