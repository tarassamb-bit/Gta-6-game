import {bodywork} from './damage.js'
import * as T from 'three'
import {clamp} from './math.js'

// The parked Vela and the car under player control share one simulation.
// Keep the original small mesh as a distant LOD and for the collectible.
export function grandTourer(world,assets,game,player){
  const c=game.cars[0],root=new T.Group()
  c.hyper=true
  root.name='Vela GT'
  const plate=registration()
  plate.position.set(0,.587,2.265)
  plate.rotation.x=.317
  root.add(plate)
  const rims=[],materials={},panels=[plate]
  const deform=bodywork(root,panels)
  let ready=false,driving=false
  const body=new T.MeshPhysicalMaterial({
    color:0xb8120a,metalness:.48,roughness:.228,clearcoat:1,clearcoatRoughness:.065,
    specularIntensity:1,envMapIntensity:1.04
  })
  const standard=(color,metalness,roughness,extras={})=>new T.MeshStandardMaterial({color,metalness,roughness,...extras})
  const glass=new T.MeshPhysicalMaterial({color:0x142632,metalness:.3,roughness:.075,transparent:true,opacity:.61,depthWrite:false,clearcoat:1,clearcoatRoughness:.038,envMapIntensity:1.51})
  body.defines.COAST_PAINT=1
  glass.defines.COAST_PAINT=2
  world.paint.mount(root)
  const stop=standard(0xb90a07,.32,.153,{emissive:0xff1606,emissiveIntensity:.32})
  const lamp=standard(0xb1bbcb,.8,.148,{emissive:0xfff2d8,emissiveIntensity:.06})
  Object.assign(materials,{
    Body_Color:body,Taillight_Glass:stop,Projector_Glass:lamp,
    Turn_Signal_LED:standard(0xfedfbd,.48,.21,{emissive:0xe9f7ff,emissiveIntensity:1.2}),
    Glass_Gray:glass,metal_chrome:standard(0xdee0e2,1,.173),
    metal_gray:standard(0x939597,.89,.26),Tires:standard(0x1d1b1b,.02,.72),
    Leather_red:standard(0x702915,.02,.61),Leather:standard(0x39211b,0,.72),
    plastic_gray:standard(0x292a2b,.29,.45),Interior_light:standard(0x47372d,0,.74),
    Interior_dark:standard(0x201e1c,0,.87),Carbon_Fiber:standard(0x16181d,.41,.37),
    Carpet:standard(0x221f1c,0,.97),Ferrari_Yellow:standard(0xffbb29,.51,.28)
  })
  assets.model('coupe',scene=>{
    scene.updateMatrixWorld(true)
    const wheelParts=new Map()
    scene.traverse(m=>{
      if(!m.isMesh)return
      m.castShadow=/^(Body_Color|Tires|Leather|plastic_gray|Interior_dark)$/.test(m.material.name)
      m.receiveShadow=true
      m.material=materials[m.material.name]||m.material
      let part=m.parent
      while(part&& !/^wheel_[fr][rl]$/.test(part.name))part=part.parent
      if(!part){panels.push(m);return}
      if(!wheelParts.has(part)){
        const hub=new T.Group(),spin=new T.Group()
        hub.position.setFromMatrixPosition(part.matrixWorld)
        const {x,y,z}=hub.position
        hub.add(spin);root.add(hub)
        const wheel={hub,spin,x,y,z,parts:[]}
        wheelParts.set(part,wheel);rims.push(wheel)
      }
      wheelParts.get(part).parts.push(m)
    })
    // glTF stores the axles in its modelling coordinates. Preserve each
    // mesh's bind transform while reparenting onto steering and spin pivots.
    for(const {parts,hub,spin} of rims)for(const m of parts){
      if(m.name.startsWith('brake')){hub.attach(m)}
      else spin.attach(m)
    }
    root.add(scene)
    world.scene.add(root)
    ready=true
  })
  const seat=new T.Vector3()
  return dt=>{
    if(!ready)return
    const dist=(world.camera.position.x-c.x)**2+(world.camera.position.z-c.z)**2
    root.visible=dist<86**2||game.car===c
    if(!root.visible){driving=false;return}
    c.mesh.visible=false
    root.position.copy(c.mesh.position)
    root.position.y-=.01
    root.rotation.copy(c.mesh.rotation)
    deform(c)
    const live=game.car===c
    if(live){
      player.pose(driving?dt:.43,0,game.time,0,false,'drive',c.turn*.44)
      seat.set(-.35,-.181,-.181).applyQuaternion(root.quaternion).add(root.position)
      player.root.position.copy(seat)
      player.root.quaternion.copy(root.quaternion)
      player.root.visible=true
    }
    driving=live
    for(const {hub,spin,x,y,z} of rims){
      hub.rotation.y=z<0?c.turn*.48:0
      spin.rotation.x=-c.travel/.354
      hub.position.y=y
      if(live){
        const lift=c.ground-c.y+(c.grade-c.pitch)*-z+(c.bank-c.roll)*x
        hub.position.y+=clamp(lift,-.103,.071)
      }
    }
    body.color.setHex(game.gold()?0xffab15:0xba1109)
    const night=1-world.u.uDay.value
    stop.emissiveIntensity=c.braking?3.5:live?.67+night:.103
    lamp.emissiveIntensity=live?.38+night*3:.017
  }
}

// A local registration sits in the recessed panel over the exhaust.
function registration(){
  const el=document.createElement('canvas')
  el.width=512;el.height=206
  const g=el.getContext('2d')
  g.fillStyle='#151924';g.fillRect(0,0,512,206)
  g.fillStyle='#ede8d1';g.fillRect(11,10,490,184)
  g.fillStyle='#e4843e';g.textAlign='center'
  g.font='42px Yellowtail';g.fillText('Costa Azul',256,52)
  g.fillStyle='#132034';g.font='900 111px Arial';g.fillText('AZUL 01',256,154,446)
  g.fillStyle='#286967';g.font='600 25px Outfit';g.fillText('P A L M   B E A C H',256,185)
  for(const x of [37,475])for(const y of [29,177]){g.beginPath();g.arc(x,y,6,0,6.284);g.fill()}
  const map=new T.CanvasTexture(el)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const material=new T.MeshStandardMaterial({map,metalness:.18,roughness:.43,emissive:0xffe6ce,emissiveMap:map,emissiveIntensity:.162})
  return new T.Mesh(new T.BoxGeometry(.371,.15,.014),material)
}
