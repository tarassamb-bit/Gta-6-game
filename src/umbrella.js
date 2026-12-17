import {Mesh,Vector3,Quaternion} from 'three'
import {Batch} from './geo.js'
import {sin,cos,TAU,tint,damp,smooth} from './math.js'

// The hand pose is layered over locomotion. Use the actual grip to place
// the shaft, so the umbrella follows the wrist even while talking.
const colours=[0x235b78,0xf36349,0x249e95,0xffbb29,0x504772,0xe7be96]
const canopies=new Map()
function umbrella(id){
  const c=colours[id%colours.length]
  if(canopies.has(c))return canopies.get(c)
  const b=new Batch(),n=10,metal=0x465059
  b.pole(0,-.076,0,.009,1.079,metal,6)
  b.pole(0,-.13,0,.019,.212,0x232b30,8)
  for(let i=0;i<n;i++){
    const col=tint(c,i%2?.942:1.034)
    const p=(j,r,y)=>[sin(TAU*j/n)*r,y,cos(TAU*j/n)*r]
    const point=[0,.972,0],a=p(i,.442,.874),d=p(i+1,.442,.874)
    const u=p(i,.766,.654),v=p(i+1,.766,.654),m=p(i+.5,.71,.698)
    b.tri(point,a,d,col)
    b.tri(a,u,m,col)
    b.tri(a,m,d,col)
    b.tri(d,m,v,col)
    b.rod(u,a,.005,metal,4);b.rod(a,point,.005,metal,4)
    b.rod(u,m,.008,0xffecd4,4);b.rod(m,v,.008,0xffecd4,4)
    b.rod([0,.647,0],a,.006,metal,4)
  }
  const geo=b.geometry()
  canopies.set(c,geo)
  return geo
}
export function carryUmbrella(root,skin,clip,id,material){
  const accessory=new Mesh(umbrella(id),material)
  accessory.visible=false;accessory.castShadow=accessory.receiveShadow=true
  root.add(accessory)
  const bones=skin.skeleton.bones
  const tracks=[]
  for(const track of clip.tracks){
    const bone=bones.find(b=>b.name===track.name.split('.')[0])
    if(!bone||!bone.name.endsWith('_l')||bones.indexOf(bone)>30)continue
    tracks.push({bone,read:track.createInterpolant(),base:bone.quaternion.clone()})
  }
  let weight=0
  const up=new Vector3(0,1,0),grip=new Vector3(),tip=new Vector3(),rot=new Quaternion()
  function reset(){
    for(const {bone,base} of tracks)bone.quaternion.copy(base)
  }
  function update(dt,time,rain){
    weight=damp(weight,rain?1:0,9.3,dt)
    for(const {bone,read,base} of tracks){
      base.copy(bone.quaternion)
      if(weight>.005)bone.quaternion.slerp(rot.fromArray(read.evaluate((time+id*.53)%clip.duration)),weight)
    }
    const open=smooth(.6,.944,weight)
    accessory.visible=open>.01
    if(!accessory.visible)return
    bones[16].getWorldPosition(grip)
    root.worldToLocal(grip)
    grip.x+=.016;grip.y-=.03;grip.z+=.039
    tip.set(-.087,grip.y+.934,-.103).sub(grip).normalize()
    accessory.position.copy(grip)
    accessory.quaternion.setFromUnitVectors(up,tip)
    accessory.scale.set(open,.87+open*.13,open)
  }
  return {reset,update}
}
