import {lane} from './jump.js'
import {breakable} from './damage.js'
import {Batch,LEAF,TRUNK} from './geo.js'
import {villageZone,terrain,roadAt,solid,river,overlap} from './world.js'
import {rng,noise,sin,cos,TAU,PI,tint,blend,smooth,mix,max,min,abs,hypot} from './math.js'

export function palm(b,x,y,z,h,seed,detail=true){
  const r=rng(seed),lean=r(-1.1,1.1),dz=r(-.74,.74),wood=r.pick([0x95684c,0x966d50,0x815b49])
  b.at(x,y,z)
  const rows=[]
  for(let i=0;i<=(detail?7:2);i++){
    const t=i/(detail?7:2),rad=.148+.085*(1-t)+.115*(1-t)**12+.065*t**18
    rows.push([h*t,rad,rad,lean*t*t,dz*t*t,tint(wood,i===0?.68:r(.9,1.15))])
  }
  b.rings(rows,wood,TRUNK,detail?9:5,true,false)
  const start=r(0,TAU)
  for(let i=0;i<(detail?16:12);i++){
    const t=i/(detail?16:12),a=start+i*2.39996,u=cos(a),v=sin(a)
    const len=(3+min(1.6,h*.104))*r(.81,1.13)*(1-t**4*.62)
    const rise=(t*4.5-2.27)*r(.86,1.15),sag=r(1.06,1.45)*(1-t*.58)
    const green=blend(r.pick([0x36662c,0x285e36,0x397936,0x335b27]),r.pick([0x93bd32,0x6da829,0x8aac3b]),t)
    const pos=(f,side=0,drop=0)=>[lean+u*len*f-v*side,h+sag*4*f*(1-f)+rise*f-drop,dz+v*len*f+u*side]
    const n=detail?13:4
    for(let j=0;j<n;j++){
      const l=j/n,q=(j+1)/n,w=.06+.52*sin(PI*l)**.65
      const color=tint(green,.75+.43*l+.11*sin(j*4))
      if(detail){
        const root=pos(l),tip=pos(q)
        for(const s of [-1,1]){
          const end=Math.min(1.05,q+.073),width=w*(1-.38*l)*r(.82,1.19)
          b.quad(root,tip,pos(end,s*width*.85,w*.72),pos(l+.08,s*width,w*.9),s>0?color:tint(color,.85),LEAF)
          if(j%3===0)b.tri(root,pos(q),pos(end+.04,s*width*1.14,w*1.31),tint(color,.82),LEAF)
        }
      }else b.quad(pos(l,-w),pos(l,w),pos(q,j===n-1?.01:w),pos(q,j===n-1?-.01:-w),color,LEAF)
    }
  }
  if(detail){
    for(let i=0;i<11;i++){
      const a=i*TAU/11
      b.rod([lean,h-.15,dz],[lean+.36*sin(a),h-r(.4,.83),dz+.36*cos(a)],.13,tint(wood,r(.6,.9)),5,.055)
    }
    for(let i=0;i<4;i++)b.oval(lean+.32*sin(i*1.6),h-.29,dz+.32*cos(i*1.6),.155,.205,.15,0x796020,0,true)
  }
}
export function shrub(b,x,y,z,w,h,seed=1,flowers=false){
  const r=rng(seed)
  for(let i=0;i<7;i++){
    const a=TAU*i/7,l=r(.26,.64)*w
    b.oval(x+sin(a)*l,y+h*.54,z+cos(a)*l,.53*w,h*r(.34,.62),.57*w,r.pick([0x4e822d,0x699234,0x2d6839,0x478039]),0,true)
  }
  if(flowers)for(let i=0;i<14;i++){
    const a=TAU*i/14
    b.oval(x+.68*w*sin(a),y+h*r(.79,1.05),z+.68*w*cos(a),.12,.09,.13,r.pick([0xf33864,0xf89787,0xffcec1]),0,true)
  }
}
export function broadTree(b,x,y,z,h,seed,detail=true){
  const r=rng(seed),c=r.pick([0x4a8738,0x6c9a3a,0x417f42,0x699139,0x3d7a46,0x5a8f3c])
  const trunk=0x6c4a35
  b.at(x,y,z)
  // Tapering trunk with a flared foot and a slight lean.
  const lean=r(-.1,.1),leanZ=r(-.1,.1),segs=detail?6:2,rows=[]
  for(let i=0;i<=segs;i++){
    const t=i/segs,rad=h*(.037-.013*t)*(1+.5*(1-t)**5)
    rows.push([-.34+h*.92*t,rad,rad,lean*t*t,leanZ*t*t,tint(trunk,.8+.24*t)])
  }
  b.rings(rows,trunk,TRUNK,detail?8:4,true,false)
  if(detail){
    for(let i=0;i<5;i++){
      const a=i*TAU/5+seed*.7
      b.rod([0,.4,0],[sin(a)*h*.115,-.26,cos(a)*h*.115],h*.024,tint(trunk,.72),5,h*.011,TRUNK)
    }
    // Spreading limbs show through gaps in the crown.
    const top=h*.66
    for(let i=0;i<6;i++){
      const a=i*TAU/6+seed*.31,d=h*r(.2,.3)
      b.rod([lean*.4,top-h*.14,leanZ*.4],[sin(a)*d,top+h*r(.06,.16),cos(a)*d],h*.024,trunk,5,h*.009)
    }
  }
  // Layered crown lobes. Each layer sits higher and catches more sun, while
  // the lowest ring stays deep green so the canopy has real volume.
  function ring(n,rad,cy,rx,ry,shade,phase,warm){
    for(let i=0;i<n;i++){
      const a=phase+i*TAU/n+r(-.2,.2),d=rad*r(.8,1.15)
      const px=lean+sin(a)*d,pz=leanZ+cos(a)*d,py=cy+r(-.07,.07)*h
      const col=blend(tint(c,shade*r(.88,1.12)),0xbcd862,warm)
      b.oval(px,py,pz,rx*r(.8,1.18),ry*r(.82,1.16),rx*r(.82,1.14),col,0,true)
      if(detail&&i%2===0){
        b.oval(px+sin(a+.7)*rx*.46,py+ry*.46,pz+cos(a+.7)*rx*.46,rx*.6,ry*.6,rx*.6,tint(col,1.13),0,true)
      }
    }
  }
  if(!detail){
    ring(5,h*.25,h*.63,h*.25,h*.19,1.0,.55,.04)
    ring(4,h*.19,h*.8,h*.23,h*.19,1.12,1.7,.1)
    b.oval(lean,h*.89,leanZ,h*.25,h*.2,h*.26,tint(c,1.14),0,true)
    return
  }
  ring(5,h*.29,h*.6,h*.24,h*.165,.72,1.2,.0)
  ring(8,h*.36,h*.71,h*.235,h*.185,.97,.35,.05)
  ring(6,h*.22,h*.845,h*.21,h*.175,1.13,2.0,.14)
  ring(3,h*.1,h*.94,h*.195,h*.165,1.22,.8,.24)
  b.oval(lean,h*.9,leanZ,h*.213,h*.185,h*.22,blend(tint(c,1.17),0xc4dc6a,.22),0,true)
}
function pine(b,x,y,z,h,seed,detail=false){
  const r=rng(seed),color=r.pick([0x2e5e44,0x275845,0x487343,0x38694a,0x557940])
  b.at(x,y,z)
  b.pole(0,-.6,0,h*.025,h*.69,0x664a33,4,.09)
  if(detail){
    for(let i=0;i<8;i++){
      const radius=h*(.23-.023*i),start=r(0,TAU),y0=(.23+.101*i)*h
      const peak=[0,y0+h*(.32-.022*i),0]
      const trunk=[0,y0-h*.02,0]
      const branches=[]
      for(let j=0;j<20;j++){
        const a=start+TAU*j/20,d=radius*(j%2?r(.57,.84):r(.89,1.22))
        branches.push([sin(a)*d,y0+(j%2?r(.012,.049):r(-.047,.012))*h,cos(a)*d])
      }
      for(let j=0;j<20;j++){
        const a=branches[j],b2=branches[(j+1)%20]
        b.tri(a,b2,peak,tint(color,r(.84,1.17)+i*.049))
        b.tri(b2,a,trunk,tint(color,.66))
      }
    }
    return
  }
  for(let i=0;i<3;i++){
    const rad=h*(.216-.035*i)
    b.rings([[h*(.2+i*.2),rad,rad,0,0,tint(color,.78)],[h*(.67+i*.19),.018,.018,0,0,tint(color,1.25)]],color,0,6,true,false)
  }
}
export function wilderness(world){
  const r=rng(923),cones=new Map()
  for(let i=0;i<17800;i++){
    const x=r(-902,777),z=r(-828,660)
    if(x>-352&&x<34&&z>-157&&z<388)continue
    const t=lane(x,z,8)
    if(villageZone(x,z)||t>-28&&t<145)continue
    if(x>0&&x<166&&z>-170&&z<380)continue
    const y=terrain(x,z)
    if(y<2||overlap(x,y,z,2.4)||roadAt(x,z,9.3)||noise(x/80,z/80)<.32)continue
    if((x-516)**2+(z-17)**2<2200)continue
    const alpine=y>51||z<-242,rock=r()<.17
    if(rock){
      const size=r(.62,3.8)
      const b=world.tile(x,z,285,96)
      const c=r.pick([0x958875,0xb7aa90,0xa29076,0x756953])
      b.oval(0,y-size*.29,0,size*1.52,size,size*1.25,c,1)
      b.oval(size*.91,y-size*.071,size*.46,size*.67,size*.62,size*.56,tint(c,.92),0)
      solid(x,z,size*2.22,size*2,y-size,size*1.72,0,true)
    }else if(alpine){
      const h=r(4,13),cx=Math.floor(x/96),cz=Math.floor(z/96),id=cx+cz*100
      if(!cones.has(id))cones.set(id,{cx,cz,items:[]})
      const tree=solid(x,z,.43,.43,y-1,h,0,true)
      if(h<7){
        const b=world.tile(x,z,320,96),start=b.p.length
        pine(b,x,y,z,h,i,true)
        breakable(b,start,tree,[x,y,z],10,{kind:'wood'})
      }else cones.get(id).items.push([x,y,z,h,i])
    }else if(r()<.49){
      const h=r(3.6,8.6)
      broadTree(world.tile(x,z,391,112),x,y,z,h,i,false)
      solid(x,z,.51,.51,y-1,h,0,true)
    }
  }
  // Extra groves wind up the northern hills seen from Sierra Vista and the
  // bridge, so the slopes read as proper pine forest instead of bare grass.
  for(let i=0;i<9500;i++){
    const x=r(-470,470),z=r(-840,-45)
    const y=terrain(x,z)
    if(y<11||y>172)continue
    const t=lane(x,z,8)
    if(villageZone(x,z)||t>-28&&t<145)continue
    if(x>0&&x<166&&z>-170&&z<380)continue
    if(x>-352&&x<34&&z>-157&&z<388)continue
    if(overlap(x,y,z,2.4)||roadAt(x,z,9.3))continue
    if(hypot(x+180,z+572)<14)continue
    if(noise(x/80,z/80)<.32||noise(x/23,z/23)<.36)continue
    const h=r(4.5,13.5),cx=Math.floor(x/96),cz=Math.floor(z/96),id=cx+cz*100
    if(!cones.has(id))cones.set(id,{cx,cz,items:[]})
    cones.get(id).items.push([x,y,z,h,i+40000])
  }
  for(const {cx,cz,items} of cones.values()){
    const make=detail=>{const b=new Batch();for(const args of items)pine(b,...args,detail);return b}
    world.lod((cx+.5)*96,(cz+.5)*96,make(false),()=>make(true),148)
  }
}
