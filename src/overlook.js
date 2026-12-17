import {breakable} from './damage.js'
import {salto} from './salto.js'
import {Batch,WOOD,LIGHT} from './geo.js'
import {roads,solid,platform} from './world.js'
import {atan2,abs,mix,smooth,rng,PI} from './math.js'

// The approach uses the same edge vertices as the asphalt mesh. Its outer
// end eases into a level deck, keeping the radio and the visitors on flat boards.
export function overlook(world){
  salto(world)
  const road=roads.find(r=>r.name==='Ridge Route')
  const distance=p=>abs(p.x+184)+abs(p.z+581)
  const a=road.path.reduce((p,q)=>distance(p)<distance(q)?p:q)
  const yaw=atan2(-a.rz,a.rx),b=new Batch().at(a.x,a.y,a.z,yaw)
  world.overlookLights=[]
  world.u?.uOverlook.value.set(a.x,a.z,a.rx,a.rz)
  const plank=31,steel=0x293d41,brass=0xb68049,cedar=0xab6a3b,edge=7.8
  const i=road.path.indexOf(a),r=rng(439)
  const lip=road.path.slice(i-2,i+3).map(p=>{
    const x=p.x+p.rx*road.width/2-a.x,z=p.z+p.rz*road.width/2-a.z
    return {u:x*a.rx+z*a.rz,v:-x*a.rz+z*a.rx,h:p.y-a.y+.003}
  }).reverse()
  function start(v){
    const j=lip.findIndex(p=>p.v>=v),l=lip[j-1],h=lip[j],t=(v-l.v)/(h.v-l.v)
    return {u:mix(l.u,h.u,t),h:mix(l.h,h.h,t)}
  }
  function rise(u,l){return mix(l.h,0,smooth(l.u,edge,u))}
  const [x,,z]=b.point(10,0,0)
  platform(x,z,11,10,a.y,yaw,(local,v)=>{
    const u=local+10
    if(u>=edge)return a.y
    const l=start(v)
    return u<l.u?null:a.y+rise(u,l)
  })
  // Each cross plank is split at the road joints, with a timber fascia
  // under the perimeter and a recessed, dark substrate visible in the seams.
  const cuts=[-5,...lip.slice(1,-1).map(p=>p.v),5]
  const point=(t,v,h=0)=>{
    const l=start(v),u=mix(l.u,edge,t)
    return [u,rise(u,l)+h,v]
  }
  for(let k=0;k<cuts.length-1;k++){
    const n=6
    for(let j=0;j<n;j++){
      const v=mix(cuts[k],cuts[k+1],j/n),w=mix(cuts[k],cuts[k+1],(j+1)/n)
      for(let m=0;m<18;m++){
        const t=m/18,q=(m+1)/18
        const strip=(t1,t2,h,color)=>b.quad(point(t1,w,h),point(t2,w,h),point(t2,v,h),point(t1,v,h),color,plank)
        strip(t,q,-.016,0x44332b)
        strip(t+.0007,q-.0007,0,[0xa96e47,0xb87d52,0xa66b48,0xb3764b][m%4])
        for(const y of [v,w])if(abs(y)===5)b.quad(point(t,y),point(q,y),point(q,y,-.374),point(t,y,-.374),steel)
      }
      for(const t of [.042,.071])stripMetal(t)
      function stripMetal(t){
        b.quad(point(t,w,.006),point(t+.011,w,.006),point(t+.011,v,.006),point(t,v,.006),brass)
      }
    }
  }
  b.box(11.65,-.224,0,7.7,.372,10,steel)
  for(let j=0;j<44;j++){
    const u=edge+(j+.5)*.175
    b.box(u,-.033,0,.170,.066,9.99,r.pick([0xbd8255,0xa86d43,0xb87747,0xaf754e,0xc38960]),plank)
    for(const v of [-4.6,-2.3,0,2.3,4.6])b.pole(u,0,v,.012,.003,steel,6)
  }
  // Recessed brass side strips outline the approach in the rain.
  for(const s of [-1,1]){
    for(let i=0;i<17;i++){
      const u=5.21+i*.591,v=s*4.52,h=rise(u,start(v))
      b.pole(u,h+.002,v,.057,.006,brass,14)
      b.pole(u,h+.008,v,.031,.003,0xffd697,14,.031,LIGHT)
    }
  }
  function post(u,v){
    const h=rise(u,start(v)),first=b.p.length
    b.box(u,h+.49,v,.116,1.12,.116,steel)
    b.box(u,h+.032,v,.216,.064,.216,steel)
    b.box(u,h+1.01,v,.162,.083,.162,brass)
    b.box(u,h+.929,v,.133,.066,.133,0xffc478,LIGHT)
    const light=b.point(u,h+.929,v)
    world.overlookLights.push(light)
    const base=b.point(u,h,v)
    breakable(b,first,solid(base[0],base[2],.14,.14,base[1],1.1,0,true),base,5,{onBreak(){light.off=true;world.lightsChanged=true}})
    if(u>=9){
      b.pole(u,-12,v,.162,11.93,steel,9)
      b.pole(u,-.73,v,.202,.18,brass,10)
    }
    return [u,h,v]
  }
  function span(p,q){
    const first=b.p.length
    const at=([u,h,v],y)=>[u,h+y,v]
    for(const h of [.22,.42,.62,.82])b.rod(at(p,h),at(q,h),.014,0x91a3a2,6)
    b.rod(at(p,1.086),at(q,1.086),.075,cedar,10,.075,WOOD)
    b.rod(at(p,.094),at(q,.094),.044,steel,6)
    const [x,,z]=b.point((p[0]+q[0])/2,0,(p[2]+q[2])/2)
    const rail=solid(x,z,abs(p[0]-q[0])+.15,abs(p[2]-q[2])+.15,a.y+Math.min(p[1],q[1])-.24,1.42+abs(p[1]-q[1]),yaw)
    breakable(b,first,rail,[x,a.y+(p[1]+q[1])/2,z],4)
  }
  const ends=[]
  for(const s of [-1,1]){
    let prev=post(5.18,s*4.86)
    for(const u of [6.45,7.8,9.66,11.55,13.43,15.32]){
      const next=post(u,s*4.86)
      span(prev,next);prev=next
    }
    ends.push(prev)
    b.rod([9.66,-3.86,s*4.86],[15.32,-.44,s*4.86],.106,steel,8)
    b.rod([15.32,-3.86,s*4.86],[9.66,-.44,s*4.86],.106,steel,8)
    b.box(11.62,-.13,s*4.986,7.75,.202,.07,cedar,WOOD)
  }
  let prev=ends[0]
  for(let j=1;j<=6;j++){
    const next=j===6?ends[1]:post(15.32,-4.86+j*1.62)
    span(prev,next);prev=next
  }
  // An enamel viewpoint marker beside the entrance, facing approaching hikers.
  const anchor=b.point(8.47,0,4.77)
  b.at(...anchor,yaw-PI)
  b.box(0,1.47,0,1.49,.674,.086,brass)
  b.face(0,1.47,.045,1.447,.633,0x114340)
  world.label(b,0,1.57,.051,1.267,.237,'Sierra Vista',0xffe6bc,'hand')
  world.label(b,0,1.321,.051,.906,.098,'MIRADOR   /   132 m',0xffdc95,'thin')
  for(const s of [-1,1])b.pole(.55*s,.012,0,.038,1.128,steel)
  solid(anchor[0],anchor[2],1.49,.126,a.y,1.81,yaw)
  world.add(b)
  return {a,point:(u,v)=>[a.x+a.rx*u-a.rz*v,a.z+a.rz*u+a.rx*v]}
}
