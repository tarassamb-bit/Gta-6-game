import {shopping,shopAt} from './shopping.js'
import {cartography} from './map.js'
import {district,places} from './world.js'
import {vehicleNames} from './motion.js'
import {min,max,clamp,hypot,round,PI,atan2} from './math.js'
const $=q=>document.querySelector(q),all=q=>document.querySelectorAll(q)
const paths={
  sun:'<circle cx="12" cy="12" r="4.3"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2.2 2.2m11.6 11.6L20 20M4 20l2.2-2.2M17.8 6.2 20 4"/>',
  moon:'<path d="M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z"/>',
  fog:'<path d="M3 6h13M6 10h15M3 14h16m-12 4h15"/>',
  rain:'<path d="M6 14H5a4 4 0 0 1 0-8A6 6 0 0 1 16 6a4 4 0 0 1 3 8h-1M9 14l-2 5m7-5-3 7m7-4-1 3"/>',
  sound:'<path d="M3 9h4l5-4v14l-5-4H3ZM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  mute:'<path d="M3 9h4l5-4v14l-5-4H3ZM16 9l6 6m0-6-6 6"/>',
  pause:'<path d="M8.5 5.5v13m7-13v13" stroke-width="4"/>',
  close:'<path d="M6 6l12 12M6 18 18 6"/>'
}
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[k]+'</svg>'
const controls=[['Move / drive','W A S D'],['Look around','Drag'],['Car / talk / interact','E'],['Bag / wallet','I'],['Sprint','Shift'],['Walk slowly','C'],['Jump / handbrake','Space'],['Zoom','Scroll'],['Call / repair car','R'],['Sierra Vista ramp','J'],['Lock camera','Click'],['Island map','M'],['Unlock mouse','Esc'],['Time & weather','T'],['Toggle sound','B'],['Pause / resume','H'],['Hide HUD','F'],['Heli up / down','Shift Space']]
function text(el,str){if(el.textContent!==str)el.textContent=str}
const time=h=>String(Math.floor(h)%24).padStart(2,'0')+':'+String(Math.floor(h*60+1e-5)%60).padStart(2,'0')
export function interfaceUI(game,state,clear,resize,audio,save){
  const shop=shopping(game,state,clear,save)
  const charts=cartography(game)
  const {weather}=state
  let opened='',lastRadar=-1,lastWeather='',hide=false
  $('#pause').innerHTML=icon('pause')
  $('#resume').innerHTML=icon('close')
  $('#keys').innerHTML=controls.map(([action,key])=>'<div>'+action+'<span>'+key.split(' ').map(k=>'<kbd>'+k+'</kbd>').join('')+'</span></div>').join('')
  function sound(){
    state.sound=!state.sound
    $('#sound').innerHTML=icon(state.sound?'sound':'mute')
    audio?.setEnabled(state.sound)
  }
  $('#sound').innerHTML=icon(state.sound?'sound':'mute')
  $('#sound').onclick=sound
  $('#action').onclick=shop.interact
  function resume(){
    opened='';clear();$('#overlay').hidden=true
    $('#hud').hidden=hide;state.paused=false
    document.activeElement?.blur()
  }
  function preset(){
    for(const b of all('[data-sky]'))b.classList.toggle('active',b.dataset.sky===state.sky)
    $('#time').value=Math.floor(state.hour*60)
    $('#timeOutput').value=time(state.hour)
    $('#wind').value=weather.wind;$('#windOutput').value=round(weather.wind/3*100)+'%'
    $('#cycle').checked=state.cycle
    $('#quality').value=state.quality
    $('#goldChoice').hidden=game.secrets.some(e=>!e.found)
    $('#gold').checked=game.gold()
  }
  function open(which){
    if(opened===which){resume();return}
    if(document.pointerLockElement)document.exitPointerLock()
    clear();opened=which;state.paused=true
    $('#hud').hidden=true;$('#overlay').hidden=false
    $('#panel').classList.toggle('map',which==='map')
    for(const tab of all('[data-tab]')){
      const active=tab.dataset.tab===which
      tab.classList.toggle('active',active)
      $('#'+tab.dataset.tab+'Tab').hidden=!active
    }
    if(which==='map'){
      const player=game.car||game.p
      $('#destinations').replaceChildren()
      for(const [i,p] of places.entries()){
        const b=document.createElement('button'),d=round(hypot(player.x-p.x,player.z-p.z))
        b.innerHTML='<b>'+String(i+1).padStart(2,'0')+'</b>'+p.name+'<small>'+d+' m</small>'
        b.onclick=()=>{game.travel(p);resume()}
        $('#destinations').appendChild(b)
      }
      $('#unpin').hidden=!game.waypoint
      const n=game.secrets.filter(e=>e.found).length
      text($('#secrets'),'✦   Island secrets   '+n+' / '+game.secrets.length)
      charts.overview()
    }else if(which==='world')preset()
    $('#panel').scrollTop=0
  }
  for(const b of all('[data-tab]'))b.onclick=()=>{if(opened!==b.dataset.tab)open(b.dataset.tab)}
  for(const b of all('[data-resume],#resume'))b.onclick=resume
  $('#pause').onclick=$('#controlsKey').onclick=()=>open('controls')
  $('#mapKey').onclick=$('#radar').onclick=()=>open('map')
  $('#climate').onclick=()=>open('world')
  $('#overlay').onclick=e=>{if(e.target===$('#overlay'))resume()}
  $('#unpin').onclick=()=>{game.waypoint=null;$('#unpin').hidden=true;charts.overview()}
  $('#time').oninput=e=>{state.hour=+e.target.value/60;$('#timeOutput').value=time(state.hour)}
  $('#cycle').onchange=e=>state.cycle=e.target.checked
  $('#wind').oninput=e=>{weather.wind=+e.target.value;$('#windOutput').value=round(weather.wind/3*100)+'%'}
  $('#gold').onchange=e=>game.paint(e.target.checked)
  $('#quality').onchange=e=>{state.quality=e.target.value;resize()}
  for(const b of all('[data-sky]')){
    b.insertAdjacentHTML('afterbegin',icon(b.dataset.sky==='clear'?'sun':b.dataset.sky))
    b.onclick=()=>{
      state.sky=b.dataset.sky
      weather.mist=+(state.sky==='fog')
      weather.rain=+(state.sky==='rain')
      preset()
    }
  }
  $('#defaults').onclick=()=>{
    Object.assign(state,{sky:'clear',cycle:true,quality:'auto',hour:16.223})
    Object.assign(weather,{mist:0,rain:0,wind:1})
    preset();resize()
  }
  function key(code){
    if(shop.active()){
      if(code==='KeyI'||code==='KeyE'||code==='Escape')shop.close()
      return true
    }
    if(!opened&&code==='KeyI'){shop.openBag();return true}
    if(code==='KeyH'||code==='KeyM'||code==='KeyT'){
      open({KeyH:'controls',KeyM:'map',KeyT:'world'}[code]);return true
    }
    if(code==='KeyB'){sound();return true}
    if(code==='Escape'&&opened){resume();return true}
    if(code==='KeyF'&&!opened){hide=!hide;$('#hud').hidden=hide;return true}
    return !!opened
  }
  function update(){
    if(opened||hide)return
    const c=game.car,p=c||game.p
    if(game.time-lastRadar>.032||game.time===0){charts.radar();lastRadar=game.time}
    text($('#district'),game.indoors?'Café Marea':district(p.x,p.z));text($('#clock'),time(state.hour))
    let w=state.sky==='clear'?(state.hour>18.6||state.hour<5.6?'moon':'sun'):state.sky
    if(lastWeather!==w){lastWeather=w;$('#weatherIcon').innerHTML=icon(w)}
    shop.update()
    const store=shopAt(game)
    const wheel=game.ferris,action=wheel?.riding()?'':!c&&wheel?.near(game.p)?'Ride the Noria · €3':store?'Shop · '+store.name:c?.flying?'Return to pier':game.flight?.ready()?'Pilot helicopter':c?Math.abs(c.speed)<3.1&&!c.airborne?'Exit vehicle':'':game.secret?game.secret.prompt:game.canRing()?'Ring the chapel bells':
      game.near?'Enter '+vehicleNames[game.near.type]:game.local&&!game.speech?'Talk to '+game.local.name:''
    $('#speech').hidden=!game.speech
    if(game.speech){
      text($('#speech b'),game.speech.q.name)
      text($('#speech span'),game.speech.line)
    }
    $('#action').hidden=!action
    if(action)text($('#action span'),action)
    $('#flightKeys').hidden=!c?.flying
    $('#speed').hidden=!c
    if(c){
      const kmh=round(Math.abs(c.speed)*3.6)
      text($('#speed strong'),String(kmh).padStart(3,'0'))
      text($('#gear'),c.flying?round(c.y)+' m':c.speed<-.1?'R':kmh<1?'N':String(min(6,1+Math.floor(kmh/26))))
      $('#speed i').style.width=clamp(kmh/(c.hyper?500:149)*100,1,100)+'%'
    }
    const damage=c&&!c.flying?clamp(c.damage??0,0,1):0
    $('#damage').hidden=damage<.02
    if(damage>=.02)$('#damage').style.setProperty('--hull',round((1-damage)*100)+'%')
    $('#impact').style.opacity=clamp((c?.shock??0)*.72,0,.46)
    $('#toast').hidden=game.toastTime<=0
    if(game.toastTime>0)text($('#toast'),game.toast)
    $('#pin').hidden=!game.waypoint
    if(game.waypoint){
      const dx=game.waypoint.x-p.x,dz=game.waypoint.z-p.z
      text($('#pin'),(game.waypoint.name||'Waypoint')+'   ·   '+round(hypot(dx,dz))+' m')
    }
  }
  return {key,update,open,interact:shop.interact}
}
