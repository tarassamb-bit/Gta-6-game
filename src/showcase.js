import {hinge} from './damage.js'
import * as T from 'three'
import {solid} from './world.js'
import {promenade,cafeMenus} from './promenade.js'
const props=[
  // [model, x, z, yaw, local collision width, depth, height, lift, scale, circular]
  ['street_lamp_01',6.45,236.2,Math.PI/2,.32,.32,3.871,0,1,true],
  ['fire_hydrant',6.5,241.4,.4,.298,.324,.799],
  ['utility_box_01',6.55,238.6,Math.PI/2,.522,.434,1.12],
  ['modular_street_seating',12.85,241.4,Math.PI/2,3.842,.684,.867],
  ['outdoor_table_chair_set_01',12.46,237.78,-.32,.746,1.72,.86],
  ['standing_chalkboard_01',11.52,239.33,-.77,.676,.56,1.105,0,.732],
  ['standing_chalkboard_01',-10.15,242.63,1.146,.75,.623,1.227,0,.813],
  ['outdoor_table_chair_set_01',-11.18,235.65,.32,.746,1.72,.86],
  ['outdoor_table_chair_set_01',-11.18,237.65,-.288,.746,1.72,.86],
  ['outdoor_table_chair_set_01',-11.18,244.37,-.139,.746,1.72,.86],
  ['planter_box_01',-10.52,234.32,0,.92,.42,.432],
  ['potted_plant_04',-10.84,234.32,.3,0,0,0,.288],
  ['potted_plant_04',-10.52,234.32,2.1,0,0,0,.288],
  ['potted_plant_04',-10.2,234.32,4,0,0,0,.288],
  ['potted_plant_02',13.223,243.78,1.1,.609,.609,.84,0,1,true],
  ['metal_trash_can',12.9,246.469,.3,.78,.562,.91],
  ['outdoor_table_chair_set_01',12.5,235.55,.35,.746,1.72,.86],
  ['water_manhole_cover',9.5,239.2,.2],
]

export function loadPromenade(assets){
  for(const [name] of props)assets.preload(name)
  for(const id of ['stone','walk'])for(const kind of ['color','normal','ao','rough'])
    assets.texture(id+'-'+kind,kind==='color')
}

const y=4.163
function paving(assets,group,stone){
  const mats=new Map()
  function material(id,color){
    const key=id+color
    if(!mats.has(key)){
      const mat=assets.surface(id,{
        roughnessMap:assets.texture(id+'-rough'),aoMap:assets.texture(id+'-ao'),
        color,normalScale:new T.Vector2(1.13,1.13),envMapIntensity:.91,aoMapIntensity:1.55,
        polygonOffset:true,polygonOffsetFactor:-.61,polygonOffsetUnits:-1.6
      })
      mat.defines.COAST_PAVING=1
      mats.set(key,mat)
      stone.push({mat,base:mat.color.clone()})
    }
    return mats.get(key)
  }
  // Continuous paving with the joints and kerb in world units. The same
  // grain scale carries past the pier in both directions along Ocean Drive.
  function strip(x0,x1,id,color,repeat,top=y,z=126,depth=480){
    const w=x1-x0
    const g=new T.PlaneGeometry(w,depth).rotateX(-Math.PI/2)
    const {position,uv}=g.attributes
    for(let i=0;i<uv.count;i++){
      uv.setXY(i,(position.getX(i)+w/2)/repeat,-(position.getZ(i)+depth/2)/repeat)
    }
    const mesh=new T.Mesh(g,material(id,color))
    mesh.position.set(x0+w/2,top,z);mesh.receiveShadow=true
    group.add(mesh)
  }
  strip(6,6.34,'stone',0xd1cdc3,2.1,4.173)
  strip(6.34,6.99,'walk',0x978673,3.8)
  strip(6.99,7.079,'stone',0x56514b,1.33)
  strip(7.079,11.86,'walk',0xf3ebdb,4.78)
  strip(11.86,11.949,'stone',0x56514b,1.33)
  strip(11.949,14.53,'stone',0xbfad9d,2.766)
  // Carry the hotel arcade finish up to each crosswalk. Leave the street
  // and the cast iron tree grates exposed.
  for(const z of [160,240,320]){
    strip(-6.34,-6,'stone',0xd1cdc3,2.1,4.163,z,68)
    strip(-8.14,-6.34,'stone',0xb7aa9a,2.71,4.16,z,68)
    strip(-8.226,-8.14,'stone',0x63554a,1.33,4.16,z,68)
    strip(-13.1,-8.226,'walk',0xe8ddca,4.82,4.16,z,68)
  }
}
export function buildPromenade(world){
  world.festoons=[]
  world.streetProps=new Map()
  for(const [name,x,z,a,w,d,h,,,round] of props)if(w){
    const collider=solid(x,z,w,d,y,h,a,round)
    if(name==='street_lamp_01')world.plazaLamp=collider
    else{
      const pivot=new T.Group()
      pivot.position.set(x,y,z)
      world.streetProps.set(x+','+z,pivot)
      const strength=({fire_hydrant:7,utility_box_01:8,modular_street_seating:6,standing_chalkboard_01:1.2})[name]??2.3
      collider.fragile=true
      collider.resistance=strength*.04
      hinge(world,collider,strength,(dx,dz)=>{
        const axis=new T.Vector3(dz,0,-dx)
        return angle=>{
          pivot.quaternion.setFromAxisAngle(axis,angle)
          const shift=Math.sin(angle)
          pivot.position.set(x+dx*shift,y+Math.min(.4,d*.42)*shift,z+dz*shift)
        }
      })
    }
    world.patches.push([x,z,w*2.08,d*1.83,a],[x,z,w*1.11,d*1.23,a])
  }
  for(const z of [239.54,241.36,243.26])world.patches.push([12.86,z,.92,.44])
  for(const z of [214,233,267,294,313]){
    world.patches.push([12.59,z,4.41,4.41],[12.59,z,3.3,3.3])
  }
  promenade(world,props)
}

export function plaza(world,assets){
  const {scene,renderer,u}=world
  const group=new T.Group();scene.add(group)
  group.name='Ocean Drive'
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.02
  const sun=world.light
  const stone=[]
  paving(assets,group,stone)
  buildPromenade(world)
  const bulbs=[],lamp=new T.PointLight(0xffb469,0,14,1.6)
  lamp.position.set(6.45,7.6,236.2);scene.add(lamp)
  world.lantern=lamp.position
  const fog=new T.FogExp2(0xffffff,.0011)
  scene.fog=fog
  const near=new T.Group();group.add(near)
  for(const pivot of world.streetProps.values())near.add(pivot)
  const centre=new T.Vector3(10,4.163,241)
  for(const [name,x,z,yaw,,,,lift=0,scale=1] of props){
    assets.model(name,o=>{
      if(name==='modular_street_seating'){
        // The source is a kit of alternative seats and corner connectors.
        // Build two aligned bays from the backed module, each with its feet.
        const frames=['seat','seat_back','back_support_l','back_support_r','suspended_support_01','crossbar','legs_single']
        const bay=new T.Group()
        o.updateMatrixWorld(true)
        for(const name of frames)bay.attach(o.getObjectByName(name))
        const center=bay.getObjectByName('seat').position.x
        const base=bay.getObjectByName('legs_single')
        base.position.x=center-.873
        const foot=base.clone()
        foot.position.x=center+.828
        bay.getObjectByName('back_support_l').position.x=center+.814
        bay.getObjectByName('back_support_r').position.x=center-.814
        bay.add(foot)
        o=new T.Group()
        o.add(bay,bay.clone().translateX(1.967))
      }
      assets.centre(o,x,y+lift-(name==='water_manhole_cover'?.063:0),z,yaw,scale)
      if(name==='street_lamp_01')o.traverse(m=>{
        if(!m.isMesh||!/bulb|glass/.test(m.material.name))return
        m.material=m.material.clone();m.material.emissive=new T.Color(0xffc477);bulbs.push(m.material)
        if(/bulb/.test(m.material.name)){
          o.updateMatrixWorld(true)
          const p=new T.Box3().setFromObject(m).getCenter(new T.Vector3())
          lamp.position.copy(p).y-=.15
        }
      })
      if(name==='street_lamp_01'){
        const pivot=new T.Group()
        pivot.position.set(x,y,z)
        o.position.sub(pivot.position);pivot.add(o);near.add(pivot)
        hinge(world,world.plazaLamp,7.5,(dx,dz)=>{
          world.lightsChanged=true
          world.dropCable()
          const axis=new T.Vector3(dz,0,-dx)
          return angle=>{
            pivot.quaternion.setFromAxisAngle(axis,angle)
            pivot.position.y=y+.117*Math.sin(angle)
          }
        })
      }else{
        const pivot=world.streetProps.get(name==='potted_plant_04'?'-10.52,234.32':x+','+z)
        if(pivot){o.position.sub(pivot.position);pivot.add(o)}
        else near.add(o)
      }
    })
  }
  cafeMenus(world.streetProps,props)
  const warm=new T.Color(),c=new T.Color()
  return function update(camera){
    const d2=camera.position.distanceToSquared(centre)
    near.visible=d2<120**2
    const day=u.uDay.value,dusk=u.uDusk.value,night=1-day,rain=u.uRain.value,mist=u.uMist.value
    warm.setRGB(1,.817,.61).lerp(c.setRGB(1,.422,.163),dusk)
    sun.color.copy(warm)
    sun.intensity=6.25*day*(1-.82*rain)*(1-.59*mist)
    scene.environmentIntensity=(.214+.576*day)*(1-.34*rain)
    lamp.intensity=world.plazaLamp.disabled?0:night*18.6
    for(const m of bulbs)m.emissiveIntensity=world.plazaLamp.disabled?0:night*4.6
    for(const {mat,base} of stone){
      mat.roughness=1-.58*rain
      mat.color.copy(base).multiplyScalar(1-.27*rain)
    }
    fog.color.setRGB(u.uHorizon.value.x,u.uHorizon.value.y,u.uHorizon.value.z,T.SRGBColorSpace)
    fog.density=.0022+.028*mist+.005*rain
  }
}
