import {breakable} from './damage.js'
import * as T from 'three'
import {Batch,GLASS,WOOD,LIT,PAINT,CHROME,LIGHT,GLOW,LEAF,FAIR_LIGHT,STONE,FACADE} from './geo.js'
import {rng,PI,TAU,sin,cos,hypot,min,max,abs,atan2,clamp,tint,blend} from './math.js'
import {terrain,roadAt,solid,height} from './world.js'
import {bench} from './streetlife.js'
import {beachAccess,resortSet} from './beach.js'
import {palm,shrub} from './nature.js'
const milk=0xffefcd,teal=0x199d9d,tomato=0xe83e2b,navy=0x244257,wood=0xb88559,iron=0x45535d,yellow=0xffbc2b
function umbrella(b,x,z,c,yaw){
  const start=b.p.length
  const y=terrain(x,z)
  b.at(x,y,z,yaw)
  b.pole(0,-.09,0,.038,2.52,0xa77b4a)
  for(let i=0;i<12;i++){
    const a=TAU*i/12,f=TAU*(i+1)/12,col=i%2?milk:c
    const p=(a,r,h)=>[r*cos(a),h,r*sin(a)]
    b.tri([0,2.58,0],p(a,1,2.27),p(f,1,2.27),col)
    b.quad(p(a,1,2.27),p(a,1.66,1.96),p(f,1.66,1.96),p(f,1,2.27),col)
    b.quad(p(a,1.66,1.96),p(a,1.66,1.84),p(f,1.66,1.84),p(f,1.66,1.96),col)
  }
  b.pole(0,2.55,0,.064,.148,milk)
  breakable(b,start,[solid(x,z,.136,.136,y,2.4,0,true),solid(x,z,.501,.501,y,.467,0,true)],[x,y,z],1.6)
  for(const s of [-1,1]){
    const [px,,pz]=b.point(s*.61,0,0)
    const a=terrain(px,pz)-y
    const first=b.p.length,seat=solid(px,pz,.688,1.48,y+a-.08,.586,yaw)
    const [u,,v]=b.point(s*.61,0,.756)
    const back=solid(u,v,.68,.424,y+a+.21,.72,yaw)
    b.box(s*.61,a+.282,0,.67,.092,1.38,milk)
    b.box(s*.61,a+.342,0,.588,.043,1.279,c)
    for(const i of [-1,1])b.box(s*.61,a+.116,i*.54,.588,.348,.066,milk)
    b.quad([s*.61-.332,a+.286,.586],[s*.61+.332,a+.286,.586],[s*.61+.332,a+.799,.919],[s*.61-.332,a+.799,.919],c)
    breakable(b,first,[seat,back],[px,y+a,pz],1.5,{kind:'wood'})
  }
}
function lifeguard(world,x,z,hue){
  const y=terrain(x,z),b=world.tile(x,z,351)
  b.at(x,y,z,PI*.44)
  for(const u of [-1,1])for(const v of [-1,1])b.box(u*1.6,.75,v*1.33,.18,2.88,.18,milk)
  b.box(0,2.09,0,4.87,.21,4.2,milk)
  b.box(0,2.771,-.48,3.54,1.13,2.69,hue)
  b.box(0,3.71,-.48,3.46,.86,2.61,0x35687c,GLASS)
  for(const u of [-1,1])for(const v of [-1,1])b.box(u*1.731,3.728,-.48+v*1.323,.103,.97,.103,milk)
  b.box(0,4.279,-.48,4.09,.29,3.16,hue)
  b.box(0,4.469,-.48,4.15,.095,3.19,milk)
  for(let i=0;i<5;i++)b.box(i*1.16-2.32,2.587,1.99,.084,.813,.084,milk)
  b.box(0,3.012,1.99,4.74,.087,.113,milk)
  b.pole(-2,2.19,1.936,.041,4.27,milk)
  b.face(-1.39,6.03,1.936,1.16,.671,0xff4332)
  b.face(0,2.704,2.06,2.072,.62,hue)
  world.label(b,0,2.704,2.077,1.72,.526,'RESCUE')
  for(let i=0;i<9;i++)b.box(2.07,.23*i+.12,5.87-i*.462,.86,.16,.47,wood)
  solid(x,z,4.874,4.2,y-.91,5.51,PI*.44)
  for(let i=0;i<9;i++){
    const [u,,v]=b.point(2.07,0,5.87-i*.462)
    solid(u,v,.86,.468,y-1.42,1.62+.23*i,PI*.44)
  }
}
// A round gondola hung from its axle pin. Local Y points down from the pin.
function gondola(world,c){
  const pod=new Batch(),ring=(rows,k=PAINT,col=c,ends=false)=>pod.rings(rows,col,k,20,true,ends)
  // Open windows: riders look out between the posts.
  for(const s of [-1,1])pod.rod([0,0,s*1.18],[0,-.22,s*.62],.07,iron,6)
  pod.rod([0,0,-1.25],[0,0,1.25],.095,iron,8,.095,CHROME,true)
  ring([[-2.62,.82,.96],[-2.56,1.04,1.22],[-2.3,1.16,1.36],[-1.72,1.16,1.36]],PAINT,c,true)
  ring([[-1.72,1.18,1.38],[-1.6,1.18,1.38]],FAIR_LIGHT,0xffd796)
  ring([[-.45,1.22,1.42],[-.37,1.22,1.42],[-.27,.97,1.13],[-.17,.58,.68],[-.1,.12,.14]],PAINT,c,true)
  ring([[-.5,1.16,1.36],[-.45,1.16,1.36]],PAINT,milk)
  for(let j=0;j<10;j++){
    const t=TAU*j/10
    pod.rod([1.13*sin(t),-1.6,1.33*cos(t)],[1.13*sin(t),-.45,1.33*cos(t)],.04,milk,5)
  }
  for(const s of [-1,1]){
    pod.box(0,-2.17,s*.74,1.2,.42,.5,0x8b5a3c,WOOD)
    pod.box(0,-1.86,s*.98,1.2,.6,.1,0x8b5a3c,WOOD)
  }
  pod.box(0,-2.5,0,1.5,.04,1.8,0x5a4a3d,WOOD)
  pod.oval(0,-.33,0,.12,.12,.12,yellow,1,true,LIGHT)
  return pod.mesh(world.mat)
}
function ferris(world){
  const b=new Batch(),rim=new Batch(),g=new T.Group(),pods=[],angles=[]
  const x=83,z=113,a=-.49,R=18.35,H=22.36,n=18,stone=0xd8cbb4
  b.at(x,4.14,z,a)
  const leg=(f,s,t)=>[f*8.15*(1-t),H*t,s*(5.2-2.1*t)]
  for(const s of [-1,1]){
    for(const f of [-1,1]){
      const foot=leg(f,s,0)
      b.rod(foot,[0,H,s*3.1],.615,milk,12,.44)
      b.box(foot[0],.36,foot[2],2.3,.72,2.3,stone,STONE)
      b.box(foot[0],.86,foot[2],1.86,.3,1.86,teal)
      b.box(foot[0],1.03,foot[2],1.9,.05,1.9,yellow,LIT)
      const [px,,pz]=b.point(...foot)
      solid(px,pz,2.3,2.3,4,4,a)
      // Lateral braces tie the two A-frames together.
      for(const t of [.32,.62])b.rod(leg(f,-1,t),leg(f,1,t),.17,milk,7)
    }
    b.rod([-6.72,4.56,s*4.77],[6.72,4.56,s*4.77],.225,teal)
    for(const [t,u] of [[.12,.42],[.42,.12],[.42,.7],[.7,.42]])b.rod(leg(-1,s,t),leg(1,s,u),.13,milk,7)
    b.rod([0,H,s*2],[0,H,s*3.74],2.42,teal,24,2.25,0,true)
    b.rod([0,H,s*3.71],[0,H,s*3.86],1.93,yellow,24,1.93,LIT,true)
    b.rod([0,H,s*3.86],[0,H,s*4.06],.9,milk,16,.6,CHROME,true)
  }
  // Boarding gate, queue rails and the ticket booth on the town side.
  b.box(0,.1,4.6,4.4,.2,3.6,0xc89a68,WOOD)
  for(const s of [-1,1]){
    b.pole(s*1.6,0,6.3,.11,3.3,teal,8)
    b.pole(s*1.6,3.3,6.3,.2,.2,yellow,8,.12,LIGHT)
    for(let i=0;i<4;i++){
      const u=s*(1.6+i*1.1)
      b.pole(u,0,7.6,.05,.95,iron,6)
      if(i)b.rod([u,.88,7.6],[s*(1.6+(i-1)*1.1),.88,7.6],.035,tomato,5)
    }
  }
  b.box(0,3.12,6.3,3.6,.62,.24,navy)
  for(const s of [-1,1]){
    b.at(x,4.14,z,a+(s>0?0:PI))
    world.label(b,0,3.12,s>0?6.43:-6.16,2.9,.5,'NORIA  ·  €3',0xffdc79)
  }
  b.at(x,4.14,z,a)
  const kx=-3.9,kz=7.4
  b.box(kx,1.2,kz,2.4,2.4,1.8,0xfff1d6,FACADE)
  b.face(kx,1.5,kz+.91,1.7,.9,0x37484e,GLASS)
  b.box(kx,.98,kz+1.05,2.2,.08,.36,milk)
  b.box(kx,2.5,kz,2.9,.2,2.3,tomato)
  for(let i=0;i<6;i++)b.box(kx-1.2+i*.48,2.32,kz+1.16,.48,.22,.05,i%2?milk:tomato)
  b.box(kx,2.98,kz+.6,2.2,.6,.12,teal)
  world.label(b,kx,2.98,kz+.67,1.9,.5,'TICKETS €3',milk)
  const [bx,,bz]=b.point(kx,0,kz)
  solid(bx,bz,2.5,2,4.1,2.6,a)
  const gate={x:b.point(0,0,6)[0],z:b.point(0,0,6)[2]}
  for(let i=0;i<n;i++){
    const l=TAU*i/n,q=TAU*(i+1)/n,p=(t,r,d)=>[r*cos(t),r*sin(t),d]
    for(const s of [-1,1]){
      const u=s*1.84
      rim.rod([0,0,u],p(l,R,u),.109,milk,5)
      rim.rod([0,0,u*.4],p(l+PI/n,R-2.1,u),.06,milk,4)
      rim.rod(p(l,R,u),p(q,R,u),.208,teal,8)
      rim.rod(p(l,R-2.1,u),p(q,R-2.1,u),.143,milk,6)
      rim.rod(p(l,R,u),p(q,R-2.1,u),.081,milk,4)
      rim.rod(p(l,R-2.1,u),p(q,R,u),.081,milk,4)
      // Narrow strips on the outside of the steel truss. Their full width
      // is visible at the pier, while the lit rim reads from Ocean Drive.
      const led=u+s*.203
      rim.rod(p(l,R,led),p(q,R,led),.101,0xffbb5c,5,.101,FAIR_LIGHT)
      rim.rod(p(l,R-2.1,led),p(q,R-2.1,led),.084,0x44c6db,5,.084,FAIR_LIGHT)
      if(i%2===0)rim.rod(p(l,2.1,led),p(l,R-2.1,led),.058,0x71b0d1,5,.062,FAIR_LIGHT)
      for(let j=0;j<5;j++)rim.oval(...p(l+(q-l)*j/5,R,led+s*.113),.157,.157,.157,j%2?yellow:milk,0,true,LIGHT)
    }
    rim.rod(p(l,R,-2),p(l,R,2),.12,iron)
    const m=gondola(world,[tomato,yellow,teal,0xe36f7a,0x228cc0,0xfa7f22][i%6])
    m.position.set(...p(l,R,0));g.add(m);pods.push(m);angles.push(l)
  }
  world.add(b);g.add(rim.mesh(world.mat))
  const frame=new T.Group();frame.position.set(x,H+4.14,z);frame.rotation.y=a
  frame.add(g);world.scene.add(frame)
  frame.traverse(o=>o.layers.enable(1))
  // One paid revolution, from the bottom gondola back to the gate.
  const seat=new T.Vector3(),turn=t=>t*.061
  let ride=null
  world.ferris={gate,near:p=>hypot(p.x-gate.x,p.z-gate.z)<3.2,riding:()=>!!ride,
    board(){
      let best=0,gap=9
      for(let i=0;i<n;i++){
        const d=abs(Math.atan2(sin(angles[i]+g.rotation.z+PI/2),cos(angles[i]+g.rotation.z+PI/2)))
        if(d<gap){gap=d;best=i}
      }
      ride={pod:pods[best],start:g.rotation.z}
      Object.assign(world.ferris.game.camera,{yaw:a+PI/2,pitch:-.14,manual:0})
    }}
  return t=>{
    g.rotation.z=turn(t)
    for(const m of pods)m.rotation.z=-g.rotation.z
    if(!ride)return
    const game=world.ferris.game,p=game.p
    if(g.rotation.z-ride.start>=TAU-.02){
      ride=null
      Object.assign(p,{x:gate.x,z:gate.z,y:height(gate.x,gate.z),vy:0,grounded:true,speed:0})
      game.say('Thanks for riding the Noria!')
      return
    }
    frame.updateMatrixWorld(true)
    ride.pod.localToWorld(seat.set(0,-2.52,0))
    Object.assign(p,{x:seat.x,y:seat.y,z:seat.z,vy:0,grounded:true,speed:0,gait:0,swim:false})
  }
}
function pier(world){
  const b=new Batch()
  b.box(38,3.877,120,48,.505,12,0xd3a06f,WOOD)
  b.box(87,3.877,120,50,.505,42,0xd3a06f,WOOD)
  // Plank seams and a few darker boards break up the deck.
  for(let z=114.3;z<126;z+=.62)b.flat(38,4.132,z,48,.035,0x8f6747)
  for(let x=62.6;x<112;x+=.62)b.flat(x,4.132,120,.035,42,0x8f6747)
  for(let i=0;i<40;i++){const x=63+((i*37)%48),z=100+((i*53)%40);b.flat(x+.31,4.131,z,.58,3+(i%3),0xbd8c5e)}
  for(let x=17;x<112;x+=6)for(const s of [-1,1]){
    const z=120+s*(x<62?5.59:20.55)
    b.pole(x,-12,z,.271,15.77,0x83533a)
    b.pole(x,4.12,z,.118,1.181,milk)
    b.pole(x,5.28,z,.152,.19,navy)
    solid(x,z,.51,.51,-12,17.33,0,true)
    if(x===59||x===107)continue
    for(const y of [4.67,5.16])b.box(x+3,y,z,6,.092,.13,milk)
    solid(x+3,z,6,.21,4.1,1.13)
  }
  for(const s of [-1,1]){
    b.box(23,7.12,120+s*4.73,.46,6.23,.46,teal)
    b.pole(23,10.26,120+s*4.73,.38,.55,yellow,8,.27,LIT)
    solid(23,120+s*4.73,.51,.51,4,6)
  }
  b.at(23,4.13,120,-PI/2)
  b.box(0,5.346,0,10.62,1.76,.46,tomato)
  b.box(0,5.346,.244,10.26,1.436,.12,navy)
  world.label(b,0,5.346,.317,8.9,1.34,'S O L   P I E R',0xffdc79)
  for(let i=0;i<19;i++)for(const s of [-1,1])b.oval(i*.549-4.94,5.346+s*.792,.276,.068,.068,.051,milk,0,true,LIT)
  for(const [x,z,c,text] of [[74,135,0xff785a,'GELATO'],[90,135,0x27aca8,'SODA'],[105,106,0xffad29,'TACOS']]){
    b.at(x,4.13,z,z===135?PI:0)
    b.box(0,1.51,0,6.3,3.02,4.5,c)
    b.face(0,1.768,2.26,5.59,1.52,0x37484e,GLASS)
    b.box(0,.944,2.48,5.96,.14,.81,milk)
    b.box(0,2.64,2.85,6.5,.146,1.7,milk)
    b.box(0,3.055,0,6.7,.215,4.953,milk)
    b.box(0,3.612,1.84,4.672,1.17,.23,c)
    world.label(b,0,3.612,1.961,3.8,1.16,text)
    b.at(x,4.13,z,z===135?PI:0)
    // Striped valance and serving shelf give each kiosk a finished front.
    for(let i=0;i<7;i++){
      const u=(i-3)*.88
      b.box(u,2.86,3.72,.44,.24,.06,i%2?milk:c)
      b.box(u,2.79,3.69,.44,.05,.14,i%2?milk:c)
    }
    b.box(0,1.08,2.34,5.6,.09,.5,0xc9b394,WOOD)
    // Board-and-batten siding, a dark plinth and corner posts.
    const dark=tint(c,.75)
    for(let u=-2;u<=2;u+=.5)for(const sx of [-1,1])b.box(sx*3.17,1.5,u,.05,2.9,.08,dark)
    for(let u=-2.9;u<=2.9;u+=.58)b.box(u,1.5,-2.27,.08,2.9,.05,dark)
    b.box(0,.14,0,6.42,.28,4.62,0x3e3f42)
    for(const sx of [-1,1])for(const sz of [-1,1])b.box(sx*3.16,1.5,sz*2.25,.16,3.02,.16,milk)
    solid(x,z,6.4,4.62,4,3.6)
    solid(x,z+(z===135?-2.56:2.56),6.01,.67,4.1,1.04)
  }
  // Deck edging, skirting and weathered trim give the pier a built structure.
  b.at(0,0,0)
  for(const s of [-1,1]){
    b.box(38,4.145,120+s*6.06,48,.1,.36,0x8a5f40,WOOD)
    b.box(38,3.69,120+s*6.14,48,.42,.22,0x6c4a34)
    b.box(87,4.145,120+s*21.06,50,.1,.36,0x8a5f40,WOOD)
    b.box(87,3.69,120+s*21.14,50,.42,.22,0x6c4a34)
  }
  b.box(112.04,4.145,120,.36,.1,42,0x8a5f40,WOOD)
  b.box(61.96,4.145,120,.36,.1,42,0x8a5f40,WOOD)
  // Planted timber boxes with palms frame the corners of the platform.
  for(const [i,[px,pz]] of [[64.9,102.6],[64.9,137.4],[109.9,102.0],[109.9,137.9]].entries()){
    b.at(0,0,0)
    b.box(px,4.55,pz,2.05,.86,2.05,0xb07a4f,WOOD,0x7d5638)
    b.box(px,5.0,pz,1.84,.08,1.84,0x3b2d22)
    b.box(px,4.74,pz,2.13,.09,2.13,0x3f5d62)
    shrub(b,px,4.98,pz,.82,.82,880+i,true)
    palm(b,px,5.02,pz,3.15+i*.12,900+i,true)
    solid(px,pz,2.1,2.1,4.1,1.15,0,true)
  }
  // Cast-iron lamps around the deck, with warm globes after dark.
  const lampsAt=[[32,115.1],[44,124.9],[56,115.1],[66,112],[66,128],[96,102.2],[100,138.1],[110,119.9]]
  for(const [lx,lz] of lampsAt){
    b.at(0,0,0)
    b.pole(lx,4.12,lz,.2,.34,0x2c434d,10,.13)
    b.pole(lx,4.4,lz,.1,3.15,0x2c434d,10,.062)
    b.pole(lx,7.5,lz,.16,.2,0x2c434d,10,.08)
    b.oval(lx,7.92,lz,.32,.38,.32,0xfff0c0,1,true,LIGHT)
    b.pole(lx,8.28,lz,.21,.1,0x2c434d,10,.05)
    solid(lx,lz,.44,.44,4.1,4.2,0,true)
  }
  // Festoon lights swag over the walkway between the lamp posts.
  for(const [A,B,n] of [[[32,7.55,115.1],[44,7.55,124.9],11],[[44,7.55,124.9],[56,7.55,115.1],11],[[66,7.55,112],[96,7.55,102.2],22],[[66,7.55,128],[100,7.55,138.1],24],[[100,7.55,138.1],[110,7.55,119.9],15]]){
    let prev=A
    for(let i=1;i<=n;i++){
      const t=i/n,q=[A[0]+(B[0]-A[0])*t,A[1]-min(1.3,hypot(B[0]-A[0],B[2]-A[2])*.06)*sin(t*PI),A[2]+(B[2]-A[2])*t]
      b.rod(prev,q,.022,0x27353c,4)
      if(i<n)b.oval(q[0],q[1]-.13,q[2],.115,.16,.115,i%3===0?0xffe0a0:0xffd080,0,true,LIGHT)
      prev=q
    }
  }
  // Flower tubs in teal and terracotta line the stalls and the ride queue.
  for(const [i,[fx,fz]] of [[82,134.5],[82,131.5],[67.5,133],[97.5,133],[100.8,109],[109.2,109],[71,106],[96,124]].entries()){
    b.at(0,0,0)
    b.pole(fx,4.13,fz,.42,.55,i%2?teal:0xc8673f,10,.34)
    b.pole(fx,4.66,fz,.4,.06,0x3b2d22,10,.4)
    shrub(b,fx,4.68,fz,.5,.42,960+i,true)
    for(let k=0;k<6;k++)b.oval(fx+.28*sin(k*1.7+i),5.05+.08*(k%2),fz+.28*cos(k*1.7+i),.09,.08,.09,[0xff5f7e,0xffd23f,0xffffff][k%3],0,true)
    solid(fx,fz,.84,.84,4.1,.9,0,true)
  }
  // Benches face the water along the railings, including two on the walkway.
  for(const [bx,bz,ya] of [[30,124.55,PI],[50,115.45,0],[72,139.15,PI],[84,139.15,PI],[96,139.15,PI],[76,100.85,0],[89,100.85,0]])bench(b,bx,4.13,bz,ya)
  // Stacks of crates and barrels beside the stalls.
  const crates=[[69.7,137.6,.78,.78,.84,0xa9794e],[70.3,137.25,.62,.6,.66,0xbc8a5a],[69.7,137.6,.6,.5,.58,0x9b6e46,1.08],[94.6,137.6,.84,.74,.8,0xa9794e],[94.2,137.1,.56,.64,.6,0xb78657],[94.6,137.6,.6,.5,.56,0xc19462,1.06]]
  for(const [cx,cz,w,h,d,c,up=0] of crates){
    b.at(cx,4.13+up,cz,.24)
    b.box(0,h*.5,0,w,h,d,c,WOOD,0x8a603f)
    for(const yy of [.12,h-.12])b.box(0,yy,0,w+.04,.09,d+.04,0x6f4b33)
    for(const sx of [-1,1])b.box(sx*w*.5,h*.5,0,.06,h,d+.03,0x7a5539)
  }
  b.at(94.9,4.13,136.2)
  b.pole(0,0,0,.34,.86,0x8a5c3c,10,.4)
  for(const yy of [.18,.72])b.pole(0,yy,0,.365,.07,0x49555b,10,.365)
  // Life rings hung on the rails.
  b.at(0,0,0)
  for(const [rx,ry,rz] of [[37,4.86,125.76],[55,4.86,114.24],[77,4.86,140.74],[93,4.86,99.26],[103,4.86,140.74]]){
    const R=.31
    for(let i=0;i<14;i++){
      const a=TAU*i/14,f=TAU*(i+1)/14
      const p=t=>[rx+cos(t)*R,ry+sin(t)*R,rz]
      b.rod(p(a-.04),p(f+.04),.074,i%4===0?milk:0xf04a38,5)
    }
  }
  world.add(b)
}
function boat(world,x,z,a,scale,color){
  const b=new Batch()
  b.rings([[-.62,.76,2.6],[.26,1.24,3.5],[.55,1.31,3.62]],milk,0,16)
  b.rings([[.24,1.26,3.54],[.38,1.304,3.612]],color,0,16)
  b.box(0,.72,.24,1.73,.5,3.47,navy,GLASS)
  b.box(0,1,.29,1.9,.16,3.54,milk)
  b.pole(0,1,0,.061,9.82,milk,7,.035)
  b.tri([.071,10.54,0],[.071,1.65,0],[.46,1.65,3.76],milk)
  b.tri([.012,9.13,-.31],[.015,.82,-3.39],[.071,1.45,-.242],color)
  for(const dz of [-2.26,0,2.26]){
    const width=dz?1.83:2.535
    solid(x+sin(a)*dz*scale,z+cos(a)*dz*scale,width*scale,2.27*scale,-.67*scale,1.65*scale,a)
  }
  const m=world.add(b,false);m.scale.setScalar(scale)
  return t=>{m.position.set(x,.141*sin(t*1.31+x),z);m.rotation.set(.035*sin(t+x),a,.081*cos(t*.85+z),'YXZ')}
}
export function coast(world){
  const r=rng(8685),updates=[]
  beachAccess(world)
  const palettes=[0x14787c,0xcc5839,0xc38932,0x35668a],umbrellas=[]
  for(let i=0;i<36;i++){
    const x=r(20,36),z=r(34,370)
    if(abs(z-120)<14||abs(z-208)<9||abs(z-311)<8||abs(z-80)<8||terrain(x,z)<.62)continue
    const hue=(i+Math.floor(r(0,4)))%4,a=r(1.16,1.99)+PI
    if(umbrellas.some(o=>hypot(o.x-x,o.z-z)<3.85))continue
    const neighbor=umbrellas.find(o=>hypot(o.x-x,o.z-z)<19&&o.hue===hue)
    const color=neighbor?(hue+1)%4:hue
    umbrellas.push({x,z,hue:color})
    const cloth=palettes[color],b=new Batch()
    umbrella(b,x,z,cloth,a)
    for(const s of [-1,1]){
      const [u,,v]=b.point(s*.61,0,0)
      world.patches.push([u,v,1.31,2.77,a,.412])
      for(const end of [-1,1]){
        const [px,,pz]=b.point(s*.61,0,end*.535)
        world.patches.push([px,pz,1.12,.668,a,.317])
      }
    }
    world.lod(x,z,b,()=>resortSet(x,z,cloth,a,i),52)
  }
  lifeguard(world,27,208,0xe94c39);lifeguard(world,30,311,teal);lifeguard(world,38,80,0xffab37)
  pier(world)
  updates.push(ferris(world))
  for(const [x,z,a,s,c] of [[126,175,1.15,1.6,milk],[91,198,-.81,.94,tomato],[207,147,1.39,2.2,milk],[201,310,2.27,1.3,teal],[189,13,-1.27,1.62,yellow],[285,76,1.22,1.26,milk],[357,-34,.84,1.67,tomato],[106,399,2.5,1.78,milk],[-140,633,2.7,1.5,milk]]){
    updates.push(boat(world,x,z,a,s,c))
  }
  return time=>{for(const update of updates)update(time)}
}
