import {floors} from './footways.js'
import {CatmullRomCurve3,Vector3} from 'three'
import {Batch,PAVERS,STONE,WOOD,LIGHT,STRIP} from './geo.js'
import {roads,terrain,platform,solid} from './world.js'
import {sin,cos,hypot,min,max,mix,smooth,abs,rng,PI,atan2} from './math.js'
import {courts,plazaY,lanes,coastWalk,lookout,capeCrossing} from './cape-layout.js'
import {bench,lamps} from './streetlife.js'

const limestone=0xe5d5b9,kerb=0xd6c6ab,sand=0xc1ac92,blue=0x2a6478,ink=0x233d48,brass=0xc6904e
const along=(a,b,t)=>a.map((v,k)=>mix(v,b[k],t))
const drop=([x,y,z],h)=>[x,y-h,z]
const at=(p,d,h=0)=>[p.x+p.rx*d,p.y+h,p.z+p.rz*d]

export function capePaths(world){
  const b=new Batch(),floorQuad=floors(500,-33,112,136)
  const road=roads.find(r=>r.name==='Estuary Drive'),path=road.path,edge=road.width/2
  const closest=(x,z)=>path.reduce((n,p,i)=>hypot(x-p.x,z-p.z)<hypot(x-path[n].x,z-path[n].z)?i:n,0)
  const crossing=closest(capeCrossing.x,capeCrossing.z)
  const pavement=(i,d=edge+2)=>at(path[i],d,.025+.1*smooth(.85,1.8,abs(i-crossing)))
  const lip=(p,q,depth=.46,col=sand)=>b.quad(p,q,drop(q,depth),drop(p,depth),col,STONE)
  for(const [x,z,X,Z] of courts){
    const l=[x,plazaY,z],r=[X,plazaY,z],p=[X,plazaY,Z],q=[x,plazaY,Z]
    b.quad(l,q,p,r,limestone,PAVERS)
    floorQuad(l,q,p,r)
    lip(l,r);lip(r,p);lip(p,q);lip(q,l)
  }
  // The inside pavement follows the actual road mesh. Lower the kerb at
  // the crossing. Kerbstones and a blue band define its two edges.
  function footway(from,to){
    const heights=[edge,edge+.28,edge+1.67,edge+1.76,edge+2]
    for(let k=0;k<4;k++){
      const d=heights[k],e=heights[k+1]
      const a=from(d),c=from(e),p=to(e),q=to(d)
      b.quad(a,c,p,q,[kerb,0xd4bea1,blue,kerb][k],k===1?PAVERS:STONE)
      floorQuad(a,c,p,q)
      if(k===0)lip(a,q)
      if(k===3)lip(c,p)
    }
  }
  const first=closest(477.53,-97.06),last=closest(461.62,-94.42)
  for(let i=first;i<last;i++)footway(d=>pavement(i,d),d=>pavement(i+1,d))
  // Round the inside of the fork so the pavement makes a complete loop.
  const tip=t=>d=>{
    const a=pavement(last,d),q=pavement(first,d),length=3.63-.93*(d-edge)
    const control=(p,i,k)=>[p[0]+k*path[i].rz*length,p[1],p[2]-k*path[i].rx*length]
    const c=control(a,last,1),p=control(q,first,-1)
    return a.map((v,i)=>v*(1-t)**3+3*c[i]*(1-t)**2*t+3*p[i]*(1-t)*t*t+q[i]*t**3)
  }
  for(let j=0;j<12;j++)footway(tip(j/12),tip((j+1)/12))
  // Fan each lane out to three matching vertices at the footway. The
  // intermediate courses follow the graded terrain without missing tiles.
  for(const [A,B,center,dir] of lanes){
    const idx=closest(...center)
    const point=(u,t)=>{
      const target=u<.5?along(pavement(idx-dir),pavement(idx),2*u):
        along(pavement(idx),pavement(idx+dir),2*u-1)
      const [x,z]=along(A,B,u),X=mix(x,target[0],t),Z=mix(z,target[2],t)
      const y=mix(terrain(X,Z)+.073+.061*sin(PI*t),target[1],smooth(.72,1,t))
      return [X,mix(plazaY,y,smooth(0,.15,t)),Z]
    }
    const bands=idx===crossing?[0,.101,.118,.5,.882,.899,1]:[0,.05,.068,.5,.932,.95,1]
    for(let j=0;j<32;j++)for(let k=0;k<bands.length-1;k++){
      const u=bands[k],v=bands[k+1],t=j/32,w=(j+1)/32
      const a=point(u,t),c=point(v,t),p=point(v,w),q=point(u,w)
      const col=[sand,blue,limestone,limestone,blue,sand][k]
      b.quad(a,c,p,q,col,col===limestone?PAVERS:STONE)
      floorQuad(a,c,p,q)
      if(k===0)lip(a,q)
      if(k===5)lip(c,p)
    }
  }
  // Stripes stop short of the painted road edges. Split at the bend to
  // avoid a floating flat rectangle on the uphill carriageway.
  for(const step of [-1,1]){
    const stripe=(d,t)=>along(at(path[crossing],d,.044),at(path[crossing+step],d,.044),t)
    for(let j=0;j<10;j++){
      const d=(j-4.5)*.88
      b.quad(stripe(d-.234,0),stripe(d+.234,0),stripe(d+.234,.62),stripe(d-.234,.62),0xfff9e9,STRIP)
    }
    const side=step*edge
    b.quad(stripe(side*.08,.82),stripe(side*.84,.82),stripe(side*.84,.912),stripe(side*.08,.912),0xfff9e9,STRIP)
  }
  // Receive the village shadows without casting the flat paving back onto itself.
  world.addDetail(b,500,-26,360,false)
  const deck=new Batch()
  boardwalk(world,deck,floorQuad,path[crossing],edge)
  world.addDetail(deck,518,23,284)
}

function boardwalk(world,b,floorQuad,road,edge){
  const r=rng(4951),timber=0xac7449,rope=0xd5b57a,width=1.8
  const points=coastWalk.map(([x,z,y])=>new Vector3(x,y,z))
  points[0].set(...at(road,-edge,.036))
  const curve=new CatmullRomCurve3(points)
  const count=168
  const sections=curve.getSpacedPoints(count).map((p,i)=>{
    const t=curve.getTangentAt(i/count)
    const a=atan2(t.x,t.z)
    const yaw=mix(atan2(-road.rx,-road.rz),a,smooth(0,7,i))
    return (offset,dy=0)=>[p.x+cos(yaw)*offset,p.y+dy,p.z-sin(yaw)*offset]
  })
  for(let i=0;i<count;i++){
    const l=sections[i],n=sections[i+1],a=l(-width),c=l(width),p=n(width),q=n(-width)
    floorQuad(a,c,p,q)
    b.quad(a,c,p,q,0x4c3c31)
    b.quad(drop(a,-.009),drop(c,-.009),drop(along(c,p,.96),-.009),drop(along(a,q,.96),-.009),
      r.pick([timber,0xbe8757,0xb47c50,0x9f6b49]),WOOD)
    for(const s of [-1,1]){
      const u=s*width
      b.quad(l(u),n(u),n(u,-.28),l(u,-.28),0x6d4933,WOOD)
      b.quad(l(u,.013),n(u,.013),n(u-s*.14,.013),l(u-s*.14,.013),0x845537,WOOD)
      if(i%2===0)b.pole(...l(u-s*.25,.008),.018,.006,ink,6)
    }
  }
  b.quad(sections[0](-width),sections[0](width),sections[0](width,-.44),sections[0](-width,-.44),ink)
  // The rope droops between timber piles, with a warm inset light on
  // every other cap. Keep rail collisions out of the walking lane.
  function rail(points){
    let prev
    for(const [i,p] of points.entries()){
      const [x,y,z]=p
      b.pole(x,y-2.7,z,.091,3.72,0x785034,9,.096,WOOD)
      for(const lift of [.34,.87,.96])b.pole(x,y+lift,z,.105,.047,brass,9)
      b.pole(x,y+1,z,.116,.08,ink,10)
      if(i%2===0){
        b.pole(x,y+1.08,z,.08,.105,0xffd49a,10,.08,LIGHT)
        b.pole(x,y+1.185,z,.11,.08,ink,10,.033)
        world.capeLights.push([x,y+1.125,z])
      }
      if(prev){
        const [X,Y,Z]=prev
        const base=min(y,Y)
        solid((x+X)/2,(z+Z)/2,.18,hypot(x-X,z-Z)+.15,base-.29,1.42+abs(y-Y),atan2(x-X,z-Z))
        for(const h of [.38,.905]){
          const cord=t=>drop(along(prev,p,t),-h+.41*t*(1-t))
          for(let k=0;k<6;k++)b.rod(cord(k/6),cord((k+1)/6),.027,rope,6)
        }
      }
      prev=p
    }
  }
  for(const s of [-1,1]){
    const posts=[]
    for(let i=4;i<count;i+=10)posts.push(sections[i](s*1.704))
    posts.push(sections[count](s*1.704))
    rail(posts)
  }
  const [x,z,X,Z]=lookout,y=coastWalk.at(-1)[2],cx=(x+X)/2,cz=(z+Z)/2
  platform(cx,cz,X-x,Z-z,y,0)
  b.box(cx,y-.28,cz,X-x,.51,Z-z,0x594634,WOOD)
  for(let i=0;i<38;i++)b.box(x+.1+i*.2,y-.027,cz,.194,.054,Z-z,r.pick([timber,0xbd8452,0xa5714c]),WOOD)
  rail([[531.08,y,26.67],[531.08,y,24.85],[531.08,y,23.1],[533.6,y,23.1],[536,y,23.1]])
  rail([[531.08,y,30.11],[531.08,y,31.7],[533.45,y,31.7],[535.9,y,31.7],[538.5,y,31.7],[538.5,y,29.3],[538.5,y,27.1]])
  bench(b,536.7,y,30.92,PI)
  // Align the boards on the east edge to the lantern door.
  b.at(0,0,0)
  b.box(539.62,y-.162,25,2.08,.27,2.88,0x654730,WOOD)
  for(let i=0;i<10;i++)b.box(538.704+i*.208,y-.028,25,.201,.056,2.88,r.pick([timber,0xbd8452,0xa5714c]),WOOD)
  floorQuad([538.59,y,23.56],[540.66,y,23.56],[540.66,y,26.44],[538.59,y,26.44])
  for(const t of [23.65,26.35])rail([[538.5,y,t],[540.35,y,t]])
  lamps.push([535.9,y+1.12,31.7])
}
