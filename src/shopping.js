export const shops=[
  {name:'Mercado',items:[
    ['tomato','Tomatoes',2,35],['orange','Oranges',3,55],['apple','Green apple',1,15],
    ['lemon','Lemons',2,35],['grapes','Grapes',4,75]
  ]},
  {name:'Café Cumbre',items:[
    ['coffee','Café con leche',3,60],['toast','Tomato toast',5,105],['cake','Almond cake',7,150]
  ]}
]
const items=shops.flatMap(s=>s.items)
export function shopAt(game){
  const {p,car}=game
  if(car||!p.grounded||Math.abs(p.y-79.55)>.6)return null
  if(p.x>=-203&&p.x<=-200.45&&Math.abs(p.z+463)<2.65)return shops[0]
  if(p.x>=-191.9&&p.x<=-186&&p.z>=-468.9&&p.z<=-459.9)return shops[1]
  return null
}

export function wallet(saved){
  const valid=n=>Number.isSafeInteger(n)&&n>=0
  const data={euros:valid(saved?.euros)?saved.euros:50,bag:{},
    metres:saved?.metres>=0&&saved.metres<500?Number(saved.metres):0,
    boost:saved?.boost>0&&Number.isFinite(saved.boost)?saved.boost:0}
  for(const [id] of items)data.bag[id]=valid(saved?.bag?.[id])?saved.bag[id]:0
  function purchase(id){
    const item=items.find(i=>i[0]===id)
    if(!item||data.euros<item[2])return false
    data.euros-=item[2]
    data.bag[id]++
    return true
  }
  function consume(id){
    const item=items.find(i=>i[0]===id)
    if(!item||!data.bag[id])return false
    data.bag[id]--
    data.boost+=item[3]
    return true
  }
  function advance(metres,dt){
    data.boost=Math.max(0,data.boost-dt)
    data.metres+=metres
    const reward=Math.floor(data.metres/500)*5
    data.metres%=500
    data.euros+=reward
    return reward
  }
  return {data,purchase,consume,advance}
}

export function shopping(game,state,clear,save){
  const {data,purchase,consume}=game.wallet
  const dialog=document.querySelector('#shop'),button=document.querySelector('#wallet')
  const rows=dialog.querySelector('.goods'),note=dialog.querySelector('output')
  const seconds=n=>Math.ceil(n)+'s'
  let store=null
  function update(){
    const label='€'+data.euros+(data.boost>0?' · ↑ '+seconds(data.boost):'')
    if(button.textContent!==label)button.textContent=label
  }
  function draw(){
    update()
    dialog.querySelector('h2').textContent=store?.name??'My bag'
    dialog.querySelector('strong').textContent='€'+data.euros
    dialog.querySelector('small').textContent='Drive '+Math.ceil(500-data.metres)+' m for your next €5'
    dialog.querySelector('.switch').textContent=store?'Open my bag':shopAt(game)?'Back to shop':'Back to game'
    rows.replaceChildren()
    const list=store?.items??items.filter(([id])=>data.bag[id])
    if(!list.length)rows.textContent='Your bag is empty. Visit Mercado or Café Cumbre in Pinar Alto.'
    for(const [id,name,price,duration] of list){
      const row=document.createElement('button')
      row.innerHTML='<span>'+name+'<em>+20% sprint · '+seconds(duration)+' · '+data.bag[id]+' in bag</em></span><b>'+(store?'Buy €'+price:'Use')+'</b>'
      row.disabled=!!store&&data.euros<price
      row.onclick=()=>{
        if(!(store?purchase(id):consume(id)))return
        const msg=store?name+' added to your bag':'Faster sprint for '+seconds(data.boost)
        note.textContent=save()?msg:msg+' · Could not save'
        draw()
      }
      rows.append(row)
    }
  }
  function show(place){
    store=place
    clear()
    if(document.pointerLockElement)document.exitPointerLock()
    state.paused=true
    note.textContent=store?'Buy food here, then use it from your bag.':'Use food to run faster. Extra time stacks.'
    draw()
    if(!dialog.open)dialog.showModal()
  }
  dialog.onclose=()=>{clear();state.paused=false;button.blur()}
  dialog.querySelector('.close').onclick=()=>dialog.close()
  dialog.querySelector('.switch').onclick=()=>store?show(null):shopAt(game)?show(shopAt(game)):dialog.close()
  button.onclick=()=>show(null)
  update()
  return {update,openBag:()=>show(null),active:()=>dialog.open,close:()=>dialog.close(),
    interact(){
      const wheel=game.ferris
      if(wheel?.riding())return game.say('Enjoy the view · the ride ends back at the gate')
      if(wheel&&!game.car&&wheel.near(game.p)){
        if(data.euros<3)return game.say('The Noria costs €3 · you have €'+data.euros)
        data.euros-=3;save();update();wheel.board()
        return game.say('Paid €3 · enjoy the ride!')
      }
      const place=shopAt(game);if(place)show(place);else game.interact()
    }}
}
