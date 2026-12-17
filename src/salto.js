import {jump,jumpYaw,rise} from './jump.js'
import {Batch,LIT} from './geo.js'
import {terrain,solid} from './world.js'
import {breakable} from './damage.js'

export function salto(world){
  const b=new Batch().at(jump.x,jump.y,jump.z,jumpYaw)
  const steel=0x354351,amber=0xffac20,white=0xfff3cf
  const p=(u,t,h=0)=>[u,rise(t)+h,-t]
  for(let i=0;i<24;i++){
    const t=4.5+i*.5,e=t+.5
    b.quad(p(-3.55,t),p(3.55,t),p(3.55,e),p(-3.55,e),i%4?0x343b43:0x414953)
    for(const s of [-1,1]){
      const l=s*3.23-.31,r=l+.62
      b.quad(p(l,t,.012),p(r,t,.012),p(r,e,.012),p(l,e,.012),i%2?amber:0x1e2528)
      b.rod(p(s*3.48,t,-.1),p(s*3.48,e,-.1),.14,steel,6)
      if(i%4===3){
        b.rod(p(s*3.18,e-.32,.02),p(s*3.18,e,.02),.042,white,6,.042,LIT)
        const u=s*3.36,[x,,z]=b.point(u,0,-e),low=terrain(x,z)-jump.y-.4
        b.rod([u,low,-e],p(u,e),.116,steel,6)
        b.rod([u,low,-e],p(u,e-2),.079,amber,5)
        b.rod(p(-3.4,e,-.12),p(3.4,e,-.12),.11,steel,6)
      }
    }
  }
  for(const t of [5,8,11,14])for(const s of [-1,1])for(let i=0;i<6;i++){
    const v=j=>p(s*j*.43,t+1.35-j*.225,.029)
    const w=j=>p(s*j*.43,t+2-j*.225,.029)
    const points=[v(i),v(i+1),w(i+1),w(i)]
    b.quad(...(s>0?points:points.reverse()),t===14?white:amber)
  }
  for(const s of [-1,1]){
    const u=s*3.8,t=6.4,start=b.p.length,[x,,z]=b.point(u,0,-t)
    b.pole(u,-1,-t,.058,5.45,steel,7)
    b.box(u+s*.44,3.54,-t,.88,1.8,.044,amber)
    world.label(b,u+s*.44,3.6,-t+.028,.8,.24,'SALTO',steel)
    breakable(b,start,solid(x,z,.17,.17,jump.y-1,5.5,0,true),[x,jump.y,z],2)
  }
  world.addDetail(b,jump.x,jump.z,340)
}
