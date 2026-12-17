const panel=document.querySelector('#loading'),retry=panel.querySelector('#retry')
function failed(message){
  if(panel.classList.contains('failed'))return
  panel.classList.add('failed')
  panel.querySelector('span').textContent=message
  if(!panel.isConnected)document.body.appendChild(panel)
  retry.hidden=false
  retry.onclick=()=>location.reload()
}
const canvas=document.querySelector('#game')
canvas.addEventListener('webglcontextcreationerror',()=>{
  failed('Costa Azul needs WebGL 2. Enable hardware acceleration or open the game in a browser with WebGL 2 support.')
})
canvas.addEventListener('webglcontextlost',()=>{
  failed('The browser lost its graphics connection. Close other graphics-heavy tabs and reload the island.')
})
// Pick a save slot while the island loads; main.js waits for the choice
// before it reads any progress.
import {SLOTS,summary,lastSlot,eraseSlot,playtime} from './saves.js'
const menu=document.querySelector('#menu'),slots=menu.querySelector('#slots')
let choose
window.costaSlotChoice=new Promise(resolve=>{choose=resolve})
function renderSlots(){
  slots.replaceChildren()
  const last=lastSlot()
  for(const n of SLOTS){
    const {save,discoveries,total,empty}=summary(n)
    const card=document.createElement('div')
    card.className='slot'+(n===last?' last':'')
    const info=document.createElement('div');info.className='info'
    const title=document.createElement('b')
    const detail=document.createElement('small')
    title.textContent=`Slot ${n}`+(empty?' · Empty':save?.place?` · ${save.place}`:'')
    detail.textContent=empty?'Start a new game':
      [save?playtime(save.playtime||0):'Earlier progress',`${discoveries}/${total} secrets`,save?new Date(save.savedAt).toLocaleString():''].filter(Boolean).join('  ·  ')
    info.append(title,detail)
    const play=document.createElement('button')
    play.className='primary';play.textContent=empty?'New game':'Continue'
    play.onclick=()=>{
      window.costaSlot=n;menu.hidden=true
      try{localStorage.setItem('costa-azul.lastSlot',String(n))}catch{}
      choose(n)
    }
    card.append(info,play)
    if(!empty){
      const erase=document.createElement('button')
      erase.className='erase';erase.textContent='Delete'
      erase.onclick=()=>{
        if(confirm(`Delete Slot ${n}? This progress cannot be recovered.`)){eraseSlot(n);renderSlots()}
      }
      card.append(erase)
    }
    slots.append(card)
  }
}
renderSlots()
// Automated dev checks skip the menu unless they ask for it with ?menu.
if(import.meta.env.DEV&&navigator.webdriver&&!location.search.includes('menu')){window.costaSlot=1;choose(1)}
else menu.hidden=false
import('./main.js').catch(error=>{
  console.error(error)
  const resource=error?.target?.src||error?.url
  failed(resource?'A local game asset could not be loaded. Check the game server and retry.':'The island could not finish loading. Reload to try again.')
})
