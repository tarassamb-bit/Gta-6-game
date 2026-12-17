import {carryUmbrella} from './umbrella.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {clothe,outfit,crowdGeometry} from './wardrobe.js'
import {clamp,max,min,abs,smooth,damp,PI,mix,sin} from './math.js'

const people=[]
export const WAVE={lift:-1.4,forward:0,fold:1.55,swing:.32}
if(import.meta.env.DEV)window.WAVE=WAVE
export async function loadPeople(){
  const loader=new GLTFLoader()
  const assets=await Promise.all(['sol','luna'].map(name=>loader.loadAsync('/people/'+name+'.glb')))
  for(const [i,asset] of assets.entries()){
    const skin=asset.scene.getObjectByName('skin')
    skin.material.map.colorSpace=T.NoColorSpace
    // Relax the fingers in the neutral pose. Preserve the authored finger
    // articulation for swimming, conversation and the other action clips.
    for(const rest of asset.animations.filter(c=>['idle','walk','stroll','talk','sit','chat','cower'].includes(c.name)))for(const track of rest.tracks){
      if(!/^(index|middle|pinky|ring|thumb)_/.test(track.name))continue
      const q=new T.Quaternion(),bind=asset.scene.getObjectByName(track.name.split('.')[0]).quaternion
      for(let j=0;j<track.values.length;j+=4)q.fromArray(track.values,j).slerp(bind,.59).toArray(track.values,j)
    }
    const source=clone(asset.scene)
    for(const node of [...skin.parent.children])if(node.isMesh&&node!==skin)node.removeFromParent()
    people[i]={asset,source,tex:skin.material.map}
  }
}
function jacketPrint(){
  const c=document.createElement('canvas');c.width=c.height=512
  const g=c.getContext('2d')
  g.translate(256,210)
  const gradient=g.createLinearGradient(0,-153,0,105)
  gradient.addColorStop(0,'#ffec91');gradient.addColorStop(1,'#ff7848')
  g.fillStyle=gradient;g.beginPath();g.arc(0,0,154,0,PI*2);g.fill()
  for(let i=0;i<8;i++)g.clearRect(-180,-41+i*24,360,3+i*1.7)
  g.fillStyle='#153646'
  for(const [x,y,t] of [[-60,-41,-.24],[70,2,.17]]){
    g.save();g.translate(x,y);g.rotate(t)
    g.beginPath();g.moveTo(-4,-1);g.quadraticCurveTo(-1,43,-17,147);g.lineTo(3,146);g.quadraticCurveTo(9,53,4,0);g.fill()
    for(let i=0;i<7;i++){
      g.save();g.rotate(i*.669-.51)
      g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(43,-48,98,-2);g.quadraticCurveTo(61,-16,0,5);g.fill()
      g.restore()
    }
    g.restore()
  }
  g.fillStyle='#fff4cf';g.textAlign='center';g.strokeStyle='#123547';g.lineJoin='round';g.lineWidth=16
  g.font='110px Yellowtail, cursive'
  g.strokeText('Costa Azul',-9,179,467);g.fillText('Costa Azul',-9,179,467)
  g.font='600 25px Outfit, sans-serif';g.fillStyle='#ffdc8c'
  g.fillText('M O T O R   C L U B',0,225)
  return new T.CanvasTexture(c)
}
export function preparePeople(world){
  const print=jacketPrint()
  for(const data of people){
    const uniforms={...T.UniformsUtils.clone(T.UniformsLib.lights),...world.u,uPerson:{value:data.tex},uJacket:{value:print}}
    data.mat=new T.ShaderMaterial({uniforms,vertexShader:world.mat.vertexShader,fragmentShader:world.mat.fragmentShader,lights:true,side:T.DoubleSide})
    data.mat.shadowSide=T.DoubleSide
  }
}
export function character(world,seed=0,seated=false,barista=false){
  const opts=outfit(seed),{asset,source,mat}=people[+opts.female]
  const root=new T.Group(),model=clone(asset.scene),skin=model.getObjectByName('skin')
  const head=model.getObjectByName('Head')
  if(seated)opts.pack=false
  if(barista)Object.assign(opts,{apron:true,cap:false,shades:false,pack:false,shorts:false,jacket:false,
    shirt:0xffe6ba,accent:0x155143,trousers:0x202426,style:4})
  const full=clothe(source,opts)
  let distant=null
  skin.geometry=full
  skin.boundingSphere=new T.Sphere(new T.Vector3(0,.91,0),1.72)
  function detail(distanceSquared){
    if(distanceSquared>25*25){
      distant??=crowdGeometry(full)
      skin.geometry=distant
    }else if(distanceSquared<22*22)skin.geometry=full
    skin.castShadow=distanceSquared<43*43
  }
  skin.material=mat;skin.castShadow=true;skin.receiveShadow=true;skin.frustumCulled=true
  model.rotation.y=PI
  root.scale.set(opts.scale*opts.build,opts.scale,opts.scale)
  root.add(model);world.scene.add(root)
  const mixer=new T.AnimationMixer(model),actions={}
  let active='',look=0,chin=0,landed=0,wasAir=false,raise=0
  const movement=new Set(['walk','jog','sprint','stroll'])
  const baseHead=head.quaternion.clone()
  const parentRotation=new T.Quaternion(),offset=new T.Quaternion(),axis=new T.Vector3()
  const adjusted=['lowerarm_l','lowerarm_r','thigh_l','thigh_r','foot_l','foot_r','upperarm_r','hand_r','calf_l','calf_r','spine_02','spine_03'].map(name=>{
    const bone=model.getObjectByName(name)
    return {bone,base:bone.quaternion.clone()}
  })
  // Apply the small joint corrections in model space after clip blending.
  function adjust(index,x,z,amount,y=0){
    const bone=adjusted[index].bone
    parentRotation.identity()
    for(let n=bone.parent;n&&n!==model;n=n.parent)parentRotation.premultiply(n.quaternion)
    axis.set(x,y,z).normalize().applyQuaternion(parentRotation.invert())
    offset.setFromAxisAngle(axis,amount)
    bone.quaternion.premultiply(offset)
  }
  let elapsed=0,transition=.2,stride=0
  // Keep the total blend weight at one even if the player changes direction
  // or starts a jump midway through a transition.

  function blend(name,duration,rate,dt){
    if(!actions[name]){
      const clip=T.AnimationClip.findByName(asset.animations,name)
      actions[name]=mixer.clipAction(clip)
    }
    const a=actions[name]
    if(active!==name){
      const old=actions[active]
      if(!a.isRunning()){
        a.reset().play()
        a.weight=old?0:1
        if(!active)a.time=seed*.377%a.getClip().duration
        if(old&&movement.has(active)&&movement.has(name))a.time=a.getClip().duration*old.time/old.getClip().duration
      }
      active=name;elapsed=0;transition=duration
      stride=2*a.time/a.getClip().duration
      for(const q of Object.values(actions))q.fromWeight=q.weight
    }
    // Both running clips have a long airborne phase. Shorten the recovery
    // without speeding the planted foot backwards against the pavement.
    if(dt>0&&(name==='jog'||name==='sprint')){
      const jogging=name==='jog',period=a.getClip().duration*.5
      const tempo=jogging?clamp(rate*1.59,1.012,1.429):clamp(rate*1.29,.95,1.381)
      const swing=jogging?.485:.331
      const warp=t=>t-swing*(sin((t-.25)*2*PI)+1)/(2*PI)
      const next=stride+dt*tempo/period
      rate=(warp(next)-warp(stride))*period/dt
      stride=next%2
    }
    a.timeScale=rate
  }
  let canopy
  function pose(dt,speed,time,air=0,swim=false,activity='',gaze=0,rain=false,wave=0,eyeLine=null){
    const pace=speed/opts.scale
    let name='idle',rate=1,fade=.196
    if(swim){name=pace>.41?'swim':'tread';fade=.22;wasAir=false}
    else if(air>.12){name='jump';fade=.144;wasAir=true}
    else if(activity){name=activity;fade=.29}
    else if(pace>5.33){name='sprint';rate=pace/8.47;fade=.14}
    else if(pace>2.42){name='jog';rate=clamp(pace/5.44,.744,1.26);fade=.156}
    else if(pace>.13){name=seed&&seed%5===0?'stroll':'walk';rate=clamp(pace/1.065,.58,1.68)}
    if(air<=.12&&wasAir&&!swim){landed=1;wasAir=false}
    landed=max(0,landed-dt*4.44)
    blend(name,fade,rate,dt)
    elapsed+=dt
    const t=smooth(0,transition,elapsed)
    for(const [key,a] of Object.entries(actions)){
      if(!a.isRunning())continue
      a.weight=mix(a.fromWeight,+(name===key),t)
      // stop() leaves Three's cached effective weight at its previous value.
      // Clear it before applying procedural knee, ankle and shoulder offsets.
      if(!a.weight&&t===1)a.setEffectiveWeight(0).stop()
    }
    canopy?.reset()
    head.quaternion.copy(baseHead)
    for(const {bone,base} of adjusted)bone.quaternion.copy(base)
    mixer.update(dt)
    for(const {bone,base} of adjusted)base.copy(bone.quaternion)
    const sit=actions.sit?.getEffectiveWeight()||0
    const rest=(actions.idle?.getEffectiveWeight()||0)+(actions.talk?.getEffectiveWeight()||0)
    if(sit>.01){
      adjust(0,-1,0,sit*.115)
      adjust(1,-1,0,sit*.172)
    }
    const drive=actions.drive?.getEffectiveWeight()||0
    if(drive>.01){
      for(const i of [0,1]){
        // In the low seat the knees extend forward into the footwell.
        adjust(i+2,-1,0,.133*drive)
        adjust(i+8,-1,0,1.162*drive)
        adjust(i+4,1,0,.592*drive)
      }
    }
    if(rest>.01){
      for(const i of [0,1]){
        const move=(i===0?-.086:.086)*rest
        adjust(i+2,0,1,move)
        adjust(i+4,0,1,-move)
      }
    }
    raise=damp(raise,wave&&!swim&&air<=.12?1:0,7,dt)
    if(raise>.01){
      // A friendly wave layered over any clip: lift the upper arm, fold the
      // forearm up and swing the hand from the elbow.
      adjust(6,0,1,WAVE.lift*raise,0)
      adjust(6,1,0,WAVE.forward*raise)
      adjust(1,0,1,WAVE.fold*raise)
      adjust(1,0,1,WAVE.swing*Math.sin(time*11)*raise)
    }
    baseHead.copy(head.quaternion)
    look=damp(look,gaze,5.6,dt)
    if(seated){
      // Share a large glance with the upper torso while keeping the hips
      // planted on the seat, including when approached from the side.
      adjust(10,0,0,look*.196,1)
      adjust(11,0,0,look*.238,1)
    }
    head.rotateY(seated?look*.566:look)
    // The clips lean the head forward by about 12 degrees, a little more
    // in the seated conversation. Keep their nods around a raised eye line.
    const chat=actions.chat?.getEffectiveWeight()||0
    const tilt=.202+.084*chat-.028*sit
    const neutral=.113*(rest+sit)+.166*chat
    chin=damp(chin,eyeLine==null?neutral:tilt+eyeLine,6,dt)
    head.rotateX(-chin)
    const lift=name==='swim'?.169:name==='tread'?.025:name==='sit'||name==='chat'?-.004:name==='jog'||name==='sprint'?.002:.019
    model.position.y=damp(model.position.y,lift,17,dt)-Math.sin(landed*PI)*.012
    if(rain&&!canopy)canopy=carryUmbrella(root,skin,T.AnimationClip.findByName(asset.animations,'carry'),seed,mat)
    canopy?.update(dt,time,rain)
  }
  pose(0,0,0)
  model.position.y=.019
  function dispose(){
    root.removeFromParent()
    full.dispose()
    distant?.dispose()
    skin.skeleton.dispose()
    mixer.stopAllAction()
    mixer.uncacheRoot(model)
  }
  return {root,pose,model,skin,detail,opts,mixer,actions,dispose,get activity(){return active}}
}
