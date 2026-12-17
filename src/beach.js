import {breakable} from './damage.js'
import {parasol} from './promenade.js'
import {Batch,WOOD,TRUNK,CHROME} from './geo.js'
import {terrain,beachPath,deckHeight,solid} from './world.js'
import {cos,sin,PI,TAU,rng,abs,tint,blend,mix,unit} from './math.js'

const wood=0xb38962,rope=0xc4a77b

function boardwalk(b){
  const r=rng(7742),{start,end,width,z}=beachPath
  const n=48,stride=(end-start)/n
  for(let i=0;i<n;i++){
    const x=start+stride*(i+.5),w=width/2+r(-.016,.016),depth=stride/2-.006
    const point=(u,v,h=0)=>[x+u,deckHeight(x+u,z+v)+h,z+v]
    const c=tint(wood,r(.834,1.204))
    b.quad(point(-depth,w),point(depth,w),point(depth,-w),point(-depth,-w),c,WOOD)
    for(const s of [-1,1]){
      const e=depth*s
      b.quad(point(e,w),point(e,-w),point(e,-w,-.072),point(e,w,-.072),tint(c,.6),WOOD)
      b.quad(point(depth,s*w),point(-depth,s*w),point(-depth,s*w,-.076),point(depth,s*w,-.076),tint(c,.682),WOOD)
      const [px,y,pz]=point(0,s*(w-.094))
      b.pole(px,y-.002,pz,.013,.006,0x645141,6,.011,CHROME)
      const vein=r(-.067,.067),tip=r(.062,.548)
      b.quad(point(vein,w*s,.001),point(vein+.005,w*s,.001),
        point(vein+.003,s*(w-tip),.001),point(vein,s*(w-tip),.001),tint(c,.651))
    }
  }
  for(const s of [-1,1]){
    let last
    for(let i=0;i<4;i++){
      const x=15.23+i*2.503,pz=z+s*.873,y=terrain(x,pz),h=.77+r(-.03,.095)
      const start=b.p.length
      b.pole(x,y-.093,pz,.094,h+.093,0x986842,12,.082,TRUNK)
      b.pole(x,y+h,pz,.08,.008,0xbfa07a,12)
      const bodies=[solid(x,pz,.186,.186,y,h,0,true)]
      const yy=y+h-.152
      for(let j=0;j<4;j++)b.pole(x,yy+j*.024-.043,pz,.099,.022,j%2?rope:0xe6ca9e,12,.098)
      if(last){
        const curve=t=>[mix(last.x,x,t),mix(last.y,yy,t)-.706*t*(1-t),pz]
        for(let j=0;j<13;j++)b.rod(curve(j/13),curve((j+1)/13),.0226,j%2?rope:0xd9bf94,5)
        for(let j=0;j<4;j++){
          const [px,top]=curve((j+.5)/4)
          const base=terrain(px,pz)
          bodies.push(solid(px,pz,.628,.053,base,top-base+.035))
        }
      }
      breakable(b,start,bodies,[x,y,pz],2.7)
      last={x,y:yy}
    }
  }
}

function oats(b,x,z,scale,r){
  const root=terrain(x,z)
  b.at(x,root-.038,z,0,scale)
  const green=r.pick([0x72803a,0x899043,0x646e32,0xafb253,0x718433])
  for(let j=0;j<29;j++){
    const a=TAU*.3819*j+r(-.32,.32),u=sin(a),v=cos(a),length=r(.123,.483)
    const h=r(.31,.67)-length*.4,width=r(.009,.021)
    const normal=unit([.78*u,1,.78*v])
    const leaf=t=>[u*length*t*t+t*t*.079,h*t*(1.46-.61*t),v*length*t*t]
    const col=tint(green,r(.65,1.075)),tip=r()<.17?0xd4ac62:0xb6b963
    const k=b.p.length/3
    for(const t of [.0,.54,1]){
      const [px,py,pz]=leaf(t),w=width*(1.115-t*t)
      const pigment=blend(col,tip,t*.73)
      for(const s of [-1,1])b.vertex([px+w*v*s,py,pz-w*u*s],normal,pigment,25,.5+.48*s,.147*t*t)
    }
    b.i.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4,k+4,k+3,k+5)
  }
  for(let j=0;j<3;j++){
    const u=r(-.17,.23),v=r(-.21,.21),h=r(.54,.91)
    b.rod([0,0,0],[u,h,v],.0035,0xb6a857,3,.0021)
    for(let k=0;k<6;k++){
      const t=1-.017*k
      b.rod([u*t,h*t,v*t],[u*t+.023*(k%2?1:-1),h*t+.05,v*t+.022],.008,0xcea25a,3,.002)
    }
  }
}

export function beachAccess(world){
  const b=new Batch(),r=rng(11237)
  boardwalk(b)
  for(const s of [-1,1]){
    for(let i=0;i<54;i++){
      const z=beachPath.z+s*r(1.11,14.07)
      const x=r(14.86,16.9)
      oats(b,x,z,r(.58,1.29),r)
    }
    for(let i=0;i<24;i++){
      const x=r(16.39,22.94),z=beachPath.z+s*r(1.14,2.01)
      oats(b,x,z,r(.31,.85),r)
    }
  }
  // Bits of shell, smooth stones and short curves of wrack along the wet line.
  for(let i=0;i<495;i++){
    const z=r(210,266),x=r()<.46?r(36,41):r(16,39)
    if(x<24&&abs(z-beachPath.z)<.88)continue
    const h=terrain(x,z)
    if(h<.164)continue
    const w=r(.011,.071)
    b.at(x,h,z,r(0,TAU))
    if(i%8===0&&x>33){
      const f=t=>[t*.26,.023+.018*sin(PI*t),.091*sin(PI*t)]
      for(let j=0;j<5;j++)b.rod(f(j/5),f(j/5+.2),.009,0x684d29,3)
    }else{
      b.oval(0,.002,0,w,.23*w,w*.61,r.pick([0x81705c,0xcfad7d,0xf5ebca,0xd99061,0xaf8966]),0,true)
    }
  }
  world.addDetail(b,24,244,61)
  const deco=new Batch(),dr=rng(31877)
  // Surfboards planted in the sand by the boardwalk, each with a resin stripe.
  const boardCols=[[0xf05a3c,0xfff0d2],[0x1c9aa0,0xffe18a],[0xf7c53b,0x2f4e63],[0xfff0d6,0xd95a7a],[0x4c7fb8,0xfff3df]]
  for(const [i,[x,z,yaw,h]] of [[17.6,242.9,.42,1.82],[18.55,242.2,.18,1.92],[19.5,242.7,-.16,1.7],[20.4,241.9,.3,2.02],[21.15,242.5,-.32,1.78]].entries()){
    const y=terrain(x,z),[base,stripe]=boardCols[i%boardCols.length]
    deco.at(x,y-.18,z,yaw)
    const rows=[[0,.05,.045],[.22,.205,.05],[.62,.268,.058],[1.08,.28,.06],[1.46,.245,.056],[h*.94,.16,.05],[h,.018,.02]]
    deco.rings(rows.map(([t,rx,rz])=>[t,rx,rz]),base,0,12,true,true)
    deco.box(0,h*.52,.061,.082,h*.78,.018,stripe)
    deco.box(0,.06,0,.3,.045,.14,0xe9d9b8)
    solid(x,z,.42,.42,y,.9,0,true)
  }
  // A beach volleyball court with striped posts, sagging net and spare ball.
  const vx=29,vz=157,va=.24,half=4.35
  const ax=vx-sin(va)*half,az=vz-cos(va)*half,bx=vx+sin(va)*half,bz=vz+cos(va)*half
  const ya=terrain(ax,az),yb=terrain(bx,bz),top=2.34
  for(const [px,pz,py] of [[ax,az,ya],[bx,bz,yb]]){
    deco.at(px,py,pz)
    deco.pole(0,-.22,0,.085,top+.45,0xf2e4c8,8,.076,WOOD)
    for(let k=0;k<5;k++)deco.pole(0,.2+k*.44,0,.087,.18,k%2?0x1f858a:0xf2e4c8,8,.087)
    deco.oval(0,top+.3,0,.11,.12,.11,0x1f858a,1,true)
    solid(px,pz,.34,.34,py-1,top+.4,0,true)
  }
  deco.at(0,0,0)
  const A=[ax,ya+top,az],B=[bx,yb+top,bz]
  for(const [drop,rad,col] of [[0,.026,0xf7f1e0],[.27,.02,0x27363c],[.82,.022,0x27363c],[.9,.026,0xf7f1e0]]){
    let prev=A
    for(let i=1;i<=8;i++){
      const t=i/8,q=[mix(A[0],B[0],t),mix(A[1],B[1],t)-drop-.1*sin(t*PI),mix(A[2],B[2],t)]
      deco.rod(prev,q,rad,col,4);prev=q
    }
  }
  for(let i=1;i<16;i++){
    const t=i/16,px=mix(A[0],B[0],t),pz=mix(A[2],B[2],t),py=mix(A[1],B[1],t)-.09*sin(t*PI)
    deco.rod([px,py-.27,pz],[px,py-.9,pz],.011,0x4a5559,3)
  }
  for(const drop of [.3,.46,.62,.76]){
    let prev=null
    for(let i=0;i<=8;i++){
      const t=i/8,q=[mix(A[0],B[0],t),mix(A[1],B[1],t)-drop-.1*sin(t*PI)*drop/.9,mix(A[2],B[2],t)]
      if(prev)deco.rod(prev,q,.012,0x4a5559,3)
      prev=q
    }
  }
  const ballY=terrain(25.2,155.4)
  deco.at(25.2,ballY+.16,155.4)
  deco.oval(0,0,0,.16,.16,.16,0xfff1dc,1,true)
  deco.oval(0,0,0,.163,.06,.163,0x1f858a,1,true)
  // A small driftwood sandcastle and scattered shells beside the court.
  const scx=31.6,scz=152.2,scy=terrain(scx,scz)
  deco.at(scx,scy,scz,.4)
  deco.pole(0,0,0,.44,.36,0xd8b984,12,.3)
  for(const [ox,oz,hh,rr] of [[-.28,-.16,.62,.2],[.27,-.2,.54,.18],[.04,.3,.7,.21],[-.24,.26,.45,.15]]){
    deco.pole(ox,.16,oz,rr*.95,hh,0xd4b47c,9,rr*.7)
    deco.pole(ox,.16+hh,oz,rr*.86,.09,0xc9a56e,9,.025)
    deco.pole(ox,.16+hh+.13,oz,.012,.24,0xf05a3c,4)
    deco.tri([ox,.16+hh+.2,oz],[ox+.16,.16+hh+.25,oz],[ox,.16+hh+.34,oz],0xf05a3c)
  }
  deco.box(0,.2,0,.66,.05,.44,0xc79f68)
  for(let i=0;i<14;i++){
    const px=scx+dr(-1.3,1.3),pz=scz+dr(-1.1,1.1),py=terrain(px,pz),s=dr(.035,.085)
    deco.at(px,py,pz,dr(0,TAU))
    deco.oval(0,s*.26,0,s,s*.37,s*.72,dr.pick([0xf5ebca,0xcfad7d,0xe5b487]),0,true)
  }
  world.addDetail(deco,26,200,140)
  beachLife(world)
}

// ---- Beach life -----------------------------------------------------------
// Kiosks, showers, flags, bins and water toys along the strand. Everything is
// placed from the sand height so nothing floats or sinks as the tide of
// terrain rolls along the bay.
const cream=0xf4e6cb,coral=0xe9675b,sea=0x199d9d,navy=0x244257,sand=0xd9bf94

function beachKiosk(b,x,z,yaw,seed){
  const r=rng(seed),y=terrain(x,z),wood=0x9d6a41
  b.at(x,y,z,yaw)
  b.box(0,.1,0,3.7,.2,3.1,0xb0895f,WOOD)
  b.box(0,1.24,-1.02,3.24,2.28,.24,cream,17,0xd8c6a8)
  for(const s of [-1,1])b.box(s*1.5,1.24,.1,.24,2.28,2.1,cream,17,0xd8c6a8)
  b.box(0,2.31,-1.02,3.3,.14,.26,0x8d5a37,WOOD)
  // Flat roof deck with a cream fascia, so the stall reads solid from above.
  b.box(0,2.4,0,3.52,.12,3.26,0xf0e4cb)
  b.box(0,2.47,0,3.36,.04,3.1,0xdccdaa)
  for(const s of [-1,1]){
    b.box(0,2.44,s*1.58,3.56,.22,.08,0xf4e8cf)
    b.box(s*1.75,2.44,0,.08,.22,3.3,0xf4e8cf)
  }
  // A roof hatch and a battered service box beside the vent stack.
  b.box(-1.06,2.51,-.3,.86,.14,.72,0xd9caa9,26)
  b.box(-1.06,2.6,-.3,.78,.06,.64,0xcbb992,26)
  b.box(.42,2.56,.62,.8,.28,.62,0xb9c0bf,26)
  b.box(.42,2.72,.62,.84,.05,.66,0x9aa3a6,26)
  // Vent stack and a little weather vane on the roof.
  b.pole(.98,2.5,-.62,.11,1.06,0x9aa3a6,10,.09)
  b.pole(.98,3.54,-.62,.2,.09,0x7d878a,12,.18)
  b.pole(-1.08,2.5,.52,.035,1.36,0x2b3338,6)
  b.tri([-1.08,3.9,.52],[-1.08,3.62,.28],[-1.08,3.62,.76],0xe9675b)
  // Service door, shutter and posters on the back wall, which faces the
  // promenade and is the first thing you see coming down the steps.
  b.box(.92,1.06,-1.16,.78,2,.05,0x9a7b5a,WOOD)
  b.box(.92,2.13,-1.16,.84,.06,.06,0x7a5d40,WOOD)
  b.box(.92,1.06,-1.19,.6,1.7,.02,0xa8886a)
  b.oval(1.2,1.02,-1.21,.05,.05,.05,0xd8b26a,0,true,14)
  b.box(-.96,1.46,-1.16,.56,.72,.04,0x2d4348)
  b.box(-.96,1.46,-1.18,.48,.62,.02,0xf0e2c4)
  for(let i=0;i<3;i++)b.box(-.96,1.62-i*.16,-1.2,.38,.1,.01,[0x199d9d,0xe9675b,0xf2c53b][i])
  b.box(-1.18,2.02,-1.16,.34,.44,.03,0xf6ecdc)
  b.box(-1.18,2.02,-1.18,.26,.34,.02,0xd7a05a)
  b.pole(1.56,-.1,-1.2,.045,2.6,0x8e9494,8,.045)
  for(let i=0;i<3;i++)b.oval(1.56,.6+i*.72,-1.2,.055,.03,.055,0x767d7d,0,true)
  // Counter with a slatted front and a wine-red top.
  b.box(0,.99,.86,3.12,.14,.72,0x8a3d2c,WOOD)
  b.box(0,.9,.86,2.96,.1,.62,0xe9dcc2)
  for(let i=0;i<9;i++)b.box(-1.4+i*.35,.5,.52,.3,.86,.1,0x8a5a39,WOOD)
  // Striped awning over the counter, with tie-backs at the corners.
  for(let i=0;i<9;i++){
    const u=-1.56+i*.39,c=i%2?cream:sea
    b.quad([u,2.36,1.2],[u+.39,2.36,1.2],[u+.39,2.02,2.05],[u,2.02,2.05],c,8)
    b.quad([u,2.02,2.05],[u+.39,2.02,2.05],[u+.39,1.9,2.12],[u,1.9,2.12],c)
  }
  for(const s of [-1,1])b.rod([s*1.62,2.34,1.14],[s*1.72,2.06,2.06],.022,0x7d5a3c,5)
  // Bamboo edge pole along the front of the awning.
  b.rod([-1.74,2.05,2.07],[1.74,2.05,2.07],.042,0x8d5a37,6)
  // Cafe bulbs hang along the awning edge and glow after dark.
  for(let i=0;i<7;i++){
    const u=-1.5+i*.5
    b.rod([u,2.02,2.04],[u,1.87,2.04],.008,0x2b3338,3)
    b.oval(u,1.79,2.04,.058,.075,.058,0xffd89a,0,true,6)
  }
  // Menu board, ice box and a crate of fruit by the counter.
  b.at(x,y,z,yaw)
  {
    const [mx,,mz]=b.point(-2.15,0,.4),my=terrain(mx,mz)-y
    b.box(-2.15,my+.58,.4,.86,1.16,.08,0x3b2c23,WOOD)
    b.box(-2.15,my+.63,.44,.72,.9,.03,0x1d3b36)
    for(let i=0;i<3;i++)b.box(-2.15,my+.88-i*.24,.47,.58,.14,.01,0xe7d7b6)
    b.rod([-2.55,my,.34],[-2.55,my+.46,.4],.022,0x5a4330,5)
    b.rod([-1.75,my,.36],[-1.75,my+.46,.4],.022,0x5a4330,5)
  }
  {
    const [ix,,iz]=b.point(2.32,0,.9),iy=terrain(ix,iz)-y
    b.box(2.32,iy+.42,.9,.9,.84,.66,0xcdd8d9)
    b.box(2.32,iy+.86,.9,.94,.1,.7,0xaebabb)
    b.box(2.32,iy+1.02,.9,.6,.12,.4,0xffffff)
    for(let i=0;i<6;i++)b.oval(2.06+(i%3)*.26,iy+.34+(Math.floor(i/3))*.2,.72,.11,.11,.11,[0xf0762c,0xf3c53b][i%2],0,true)
  }
  solid(x,z,3.9,3.3,y-.4,2.4,yaw)
  // Standing stools on the sand side.
  for(const s of [-1,1]){
    const [px,,pz]=b.point(s*1.02,0,2.36),gy=terrain(px,pz)
    b.at(px,gy,pz,yaw)
    for(let k=0;k<3;k++){
      const a=k*TAU/3
      b.rod([sin(a)*.16,0,cos(a)*.16],[sin(a)*.2,.72,cos(a)*.2],.023,0x8d6338,5)
    }
    b.pole(0,.75,0,.216,.055,0x8a3d2c,12)
    b.pole(0,.8,0,.202,.026,0xe9dcc2,12)
    solid(px,pz,.5,.5,gy-.2,gy+.85,0,false,true)
  }
  b.at(0,0,0)
}

function beachShower(b,x,z){
  const y=terrain(x,z)
  b.at(x,y,z)
  b.flat(0,.02,0,1.5,1.5,0xb4a893)
  b.flat(0,.03,0,1.2,1.2,0xc0b4a0)
  b.pole(0,0,0,.085,2.42,0x8e8579,8,.062)
  b.rod([0,2.36,0],[.42,2.36,0],.042,0x8e8579,6)
  b.pole(.42,2.2,0,.14,.1,0xbfb9a8,10,.1)
  for(let i=0;i<5;i++)b.pole(.42,2.14-i*.02,0,.2-i*.008,.02,0x9aa3a6,10,.08)
  b.pole(0,1.1,0,.07,.16,0x2f4d5a,8,.07)
  solid(x,z,.3,.3,y-1,2.5,0,true)
}

function beachFlag(b,x,z,side){
  const y=terrain(x,z)
  b.at(x,y,z)
  b.pole(0,-.3,0,.055,3.1,0xd8d3c6,8,.04)
  b.oval(0,2.82,0,.055,.06,.055,0x2f4d5a,0,true)
  const c=side>0?0xd93b3b:0xf2c53b
  for(let i=0;i<3;i++){
    const t=i/3,u=(i+1)/3
    b.quad([.04,2.78-t*.62,0],[.04,2.78-u*.62,0],[.52,2.72-u*.66,0],[.52,2.72-t*.66,0],c)
  }
  solid(x,z,.2,.2,y-1,3.2,0,true)
}

function beachBin(b,x,z){
  const y=terrain(x,z)
  b.at(x,y,z)
  b.pole(0,-.1,0,.075,.42,0x6b7376,7,.075)
  b.pole(0,.3,0,.29,.72,0x2f6b63,12,.3)
  b.pole(0,1.04,0,.31,.08,0x24544e,12,.31)
  b.pole(0,1.12,0,.14,.05,0x1d4440,10)
  for(let i=0;i<5;i++){
    const a=i*TAU/5
    b.rod([sin(a)*.26,.85,cos(a)*.26],[sin(a)*.2,1.02,cos(a)*.2],.012,0x24544e,3)
  }
  solid(x,z,.6,.6,y-1,1.3,0,true)
}

function beachRope(b,x0,z0,x1,z1){
  const n=Math.max(2,Math.round(Math.abs(z1-z0)/3.1))
  let last=null
  for(let i=0;i<=n;i++){
    const t=i/n,z=mix(z0,z1,t),x=mix(x0,x1,t),y=terrain(x,z)
    b.at(x,y,z)
    b.pole(0,-.24,0,.065,.98,0x9a6f45,7,.055,WOOD)
    b.pole(0,.68,0,.058,.05,0x7a5636,7)
    if(last){
      for(let k=0;k<5;k++){
        const u=k/5,v=(k+1)/5
        const P=tt=>[mix(last.x,x,tt),mix(last.y,y,tt)-.19*Math.sin(PI*tt),mix(last.z,z,tt)]
        b.rod(P(u),P(v),.024,0xcbb489,4)
      }
    }
    last={x,y:y+.7,z}
  }
}

function jetski(b,x,z,yaw){
  const y=terrain(x,z)
  b.at(x,y,z,yaw)
  b.rings([[-.26,.52,1.28],[.06,.68,1.5],[.24,.72,1.56],[.36,.6,1.32]],0xf2f4f4,0,10)
  b.rings([[.24,.7,1.54],[.3,.66,1.42]],coral,0,10)
  b.box(0,.5,0,.86,.3,1.7,0x33383d)
  b.box(0,.66,-.1,.6,.18,1.05,0x24282c)
  b.rod([0,.62,.56],[0,.92,.46],.05,0x2b3034,6)
  b.rod([-.3,.92,.42],[.3,.92,.42],.035,0x2b3034,5)
  b.box(-.42,.42,-.34,.14,.3,.5,coral)
  b.box(.42,.42,-.34,.14,.3,.5,coral)
  solid(x,z,1.1,2.2,y-.4,.9,yaw)
}

function beachBoat(b,x,z,yaw){
  const y=terrain(x,z)
  b.at(x,y-.03,z,yaw)
  // Stations along the hull: [z, half width, keel, sheer].
  const st=[[-1.6,.5,.1,.64],[-1.06,.73,.05,.69],[-.36,.83,.02,.73],[.36,.77,.05,.77],[.98,.52,.16,.82],[1.58,.09,.4,.9]]
  const white=0xf1f2ec,inside=0xe4e2d6,teak=0xb9793f
  for(let i=0;i<st.length-1;i++){
    const [z0,w0,k0,s0]=st[i],[z1,w1,k1,s1]=st[i+1]
    for(const m of [-1,1]){
      b.quad([0,k0,z0],[0,k1,z1],[m*w1*.62,k1+.19,z1],[m*w0*.62,k0+.19,z0],white)
      b.quad([m*w0*.62,k0+.19,z0],[m*w1*.62,k1+.19,z1],[m*w1,s1,z1],[m*w0,s0,z0],white)
      // Painted sheer stripe, then the varnished gunwale cap on top.
      b.quad([m*w0*.9,s0-.1,z0],[m*w1*.9,s1-.1,z1],[m*w1,s1,z1],[m*w0,s0,z0],sea)
      b.quad([m*w0*.98,s0+ .015,z0],[m*w1*.98,s1+.015,z1],[m*w1,s1+.015,z1],[m*w0,s0+.015,z0],teak)
      b.quad([m*w0*.98,s0+.015,z0],[m*w0,s0+.015,z0],[m*w0,s0-.07,z0],[m*w0*.98,s0-.04,z0],teak)
    }
    b.quad([-w0*.52,k0+.04,z0],[w0*.52,k0+.04,z0],[w1*.52,k1+.04,z1],[-w1*.52,k1+.04,z1],0xe8e9e3)
    // Ribs across the inside of the hull, and the sole boards.
    if(i>0&&i<st.length-1)b.quad([-w0*.7,k0+.22,z0],[w0*.7,k0+.22,z0],[w0*.7,k0+.3,z0],[-w0*.7,k0+.3,z0],0xc9c3b0)
  }
  // Transom at the stern.
  b.quad([-.5,.62,-1.6],[.5,.62,-1.6],[.5,.64,-1.6],[-.5,.64,-1.6],teak)
  b.quad([-.5,.1,-1.6],[.5,.1,-1.6],[.5,.62,-1.6],[-.5,.62,-1.6],white)
  // Thwarts, a pair of oars and a coil of rope in the bow.
  for(const [tz,tw] of [[-.55,.66],[.42,.6]]){
    b.box(0,.5,tz,tw*2,.075,.24,teak,WOOD)
    b.box(0,.585,tz,tw*2,.05,.06,0x8a5a39,WOOD)
  }
  b.rod([-.22,.34,-.75],[.2,.36,.5],.036,0xd8c9a8,5)
  b.rod([.14,.36,-.8],[-.16,.38,.56],.036,0xe0d2b2,5)
  b.rod([-.16,.34,.66],[.08,.4,.42],.03,0xd8c9a8,5)
  for(let i=0;i<7;i++){
    const a=TAU*i/7
    b.oval(sin(a)*.16,.56,1.1+cos(a)*.16,.03,.05,.03,0xc9b48c,0,true)
  }
  // Canvas cover lashed over the bow half, which is how these dinghies sit
  // out the season on the sand.
  b.quad([-.7,.86,-.72],[.7,.86,-.72],[.5,.9,.35],[-.5,.9,.35],0x3f6f86,26)
  b.quad([-.5,.9,.35],[.5,.9,.35],[.06,.98,1.42],[-.06,.98,1.42],0x3f6f86,26)
  for(const [oz,ow] of [[-.72,.7],[.35,.5]]){
    for(const s of [-1,1])b.rod([s*ow,.86,oz],[s*ow,.62,oz],.014,0xd8c9a8,4)
  }
  b.oval(.02,.5,1.1,.14,.05,.14,0xc9b48c,0,true)
  b.oval(0,1.02,1.42,.055,.11,.055,0xe8e2cf,0,true)
  solid(x,z,1.2,3.4,y-.4,1,0,true)
  b.at(0,0,0)
}

function ringPost(b,x,z){
  const y=terrain(x,z)
  b.at(x,y,z)
  b.pole(0,-.2,0,.07,1.72,0x9a6f45,7,.06,WOOD)
  for(let i=0;i<16;i++){
    const a=i*TAU/16,f=(i+1)*TAU/16,c=i%2?0xf4f1e6:0xd93b3b
    b.quad([Math.sin(a)*.32,1.42,Math.cos(a)*.32],[Math.sin(a)*.2,1.42,Math.cos(a)*.2],[Math.sin(f)*.2,1.42,Math.cos(f)*.2],[Math.sin(f)*.32,1.42,Math.cos(f)*.32],c)
    b.quad([Math.sin(a)*.32,1.42,Math.cos(a)*.32],[Math.sin(f)*.32,1.42,Math.cos(f)*.32],[Math.sin(f)*.24,1.7,Math.cos(f)*.24],[Math.sin(a)*.24,1.7,Math.cos(a)*.24],c)
  }
  solid(x,z,.2,.2,y-1,1.8,0,true)
}

function beachPalapa(b,x,z,yaw,seed){
  const r=rng(seed),y=terrain(x,z),thatch=[0xdcbb7d,0xc9a463,0xb98f52],cloth=r.pick([0xf2c53b,0x199d9d,0xe9675b])
  b.at(x,y,z,yaw)
  // Four knuckled posts, leaning in to carry the roof.
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const [px,,pz]=b.point(sx*1.34,0,sz*1.08)
    const gy=terrain(px,pz)-y
    b.rod([sx*1.34,gy-.16,sz*1.08],[sx*1.12,2.32,sz*.88],.078,0x8a6238,6,.06,TRUNK)
    b.oval(sx*1.14,2.29,sz*.9,.1,.085,.1,0x6f4c2b,0,true,16)
  }
  // Head beams laced under the thatch.
  for(const s of [-1,1]){
    b.rod([-1.16,2.3,s*.93],[1.16,2.3,s*.93],.06,0x8a6238,6,.054,TRUNK)
    b.rod([s*1.18,2.3,-.93],[s*1.18,2.3,.93],.06,0x8a6238,6,.054,TRUNK)
  }
  // Thatch: steep wedges in three tans with a drooping fringe at the eave.
  const n=26
  for(let i=0;i<n;i++){
    const a=TAU*i/n,f=TAU*(i+1)/n,c=thatch[i%3]
    const P=(t,rad,h)=>[rad*sin(t),h,rad*cos(t)]
    b.tri([0,3.34,0],P(a,2.06,2.14),P(f,2.06,2.14),c,7)
    b.quad(P(a,2.06,2.14),P(f,2.06,2.14),P(f,2.14,1.96),P(a,2.14,1.96),c)
    // Ragged straw tips hang below the eave, longest at the front.
    if(i%2===0)b.quad(P(a,2.14,1.96),P(f,2.14,1.96),P(f,2.16,1.62),P(a,2.16,1.62),0xb1864e)
    else if(i%4===1)b.quad(P(a,2.14,1.96),P(f,2.14,1.96),P(f,2.15,1.78),P(a,2.15,1.78),0xc59a5d)
  }
  // A ring of straw eave bundles softens the silhouette.
  for(let i=0;i<13;i++){
    const a=TAU*(i+.5)/13
    b.rod([2.14*sin(a),2.12,2.14*cos(a)],[2.24*sin(a),1.94,2.24*cos(a)],.055,thatch[i%3],5)
  }
  b.oval(0,3.38,0,.2,.13,.2,0xd0b17a,0,true)
  b.pole(0,3.46,0,.02,.42,0x5f4a30,4)
  b.tri([.02,3.82,0],[.02,3.64,.18],[.02,3.64,-.06],cloth)
  // Two recliners in the shade plus a cooler and a low foot bench.
  for(const s of [-1,1]){
    b.at(x,y,z,yaw)
    lounger(b,s,y,cloth,r)
  }
  b.at(x,y,z,yaw)
  b.box(0,.34,-1.02,1.62,.07,.42,0x9c7245,WOOD)
  for(const s of [-1,1])for(const t of [-1,1])b.rod([s*.72,0,-1.02+t*.14],[s*.7,.31,-1.02+t*.14],.035,0x8a6238,4)
  b.box(.94,.3,-.86,.62,.52,.5,0xd9dde0)
  b.box(.94,.58,-.86,.66,.06,.54,0xaebabb)
  b.pole(-.86,.46,-.92,.055,.9,0x2f6b63,8)
  b.pole(-.86,.95,-.92,.075,.1,0x24544e,10)
  solid(x,z,3.2,2.6,y-.4,2.9,yaw)
  b.at(0,0,0)
}

// A bathing pontoon moored out in the swim zone: foam floats, teak deck,
// ladder, dive block and a little pennant.
function swimFloat(b,x,z,yaw){
  const deck=.44
  b.at(x,0,z,yaw)
  for(const [fx,fz] of [[-1.06,-1],[1.06,-1],[-1.06,1],[1.06,1]])
    b.oval(fx,deck-.2,fz,.66,.22,.82,0xf1f0e6,1,true)
  b.box(0,deck,0,3.42,.16,2.72,0xd8c7a4,WOOD)
  for(let i=0;i<10;i++)b.flat(-1.53+i*.34,deck+.081,0,.3,2.64,0xc9b391)
  for(const s of [-1,1]){
    b.box(0,deck+.02,s*1.45,3.42,.17,.12,0x9b7550,WOOD)
    b.box(s*1.66,deck+.02,0,.12,.17,2.72,0x9b7550,WOOD)
  }
  // Boarding ladder on the beach side, two rails and four rungs.
  for(const s of [-1,1])b.rod([s*.3,deck+.06,-1.34],[s*.3,-.58,-1.52],.036,0xc6cdcf,6)
  for(let i=0;i<4;i++)b.rod([-.3,deck-.14-i*.27,-1.39],[.3,deck-.14-i*.27,-1.43],.026,0xc6cdcf,5)
  // Dive block and pennant at the seaward corners.
  b.box(-1.02,deck+.28,.86,.62,.4,.52,0xe7dcc3,26)
  b.box(-1.02,deck+.49,.86,.62,.03,.52,0xf6efdd,26)
  for(const s of [-1,1])b.box(-1.02+s*.31,deck+.3,.86,.02,.36,.5,0xe9675b)
  b.pole(1.28,deck+.06,1.04,.045,2.16,0xf2efe4,8,.036)
  b.quad([1.3,deck+2.08,1.04],[1.3,deck+1.6,1.04],[1.3,deck+1.66,1.54],[1.3,deck+2.14,1.54],0xe9675b)
  // Rope rail on three sides, a sun mat and a slatted bench.
  for(const [px,pz] of [[-1.46,-1.26],[1.46,-1.26],[-1.46,1.26],[1.46,1.26]]){
    b.pole(px,deck+.38,pz,.034,.52,0xd8c7a4,6,.03,WOOD)
    b.oval(px,deck+.65,pz,.045,.04,.045,0x9b7550,0,true)
  }
  for(const [a,b2] of [[[-1.46,-1.26],[1.46,-1.26]],[[-1.46,-1.26],[-1.46,1.26]],[[1.46,-1.26],[1.46,1.26]]]){
    const seg=6
    for(let i=0;i<seg;i++){
      const u=i/seg,v=(i+1)/seg,P=t=>[mix(a[0],b2[0],t),deck+.63-.055*sin(PI*t),mix(a[1],b2[1],t)]
      b.rod(P(u),P(v),.018,0xe4d7ba,4)
    }
  }
  b.box(.28,deck+.14,-.42,1.44,.07,.92,0xf0e2c3,26)
  b.box(.28,deck+.19,-.42,.78,.09,.42,0xe9675b,26)
  b.box(.28,deck+.19,-.84,1.44,.09,.1,0xd9c9a6,26)
  for(const s of [-1,1])for(const t of [-1,1])b.pole(.28+s*.66,deck+.1,.18+t*.5,.05,.2,0x8a6238,5)
  // Fenders slung over the sides, and tethered corner buoys.
  for(const s of [-1,1]){
    b.rod([s*1.62,deck,-.5],[s*1.72,deck-.26,-.5],.014,0x9a6f45,4)
    b.oval(s*1.74,deck-.42,-.5,.14,.26,.14,0xf0762c,0,true)
    b.oval(s*1.86,.05,1.12,.13,.12,.13,0xf2603a,0,true)
  }
  b.at(0,0,0)
}

function beachLife(world){
  const b=new Batch(),r=rng(9053)
  // Two kiosks either side of the boardwalk landing.
  beachKiosk(b,23.4,229.2,1.9,11)
  beachKiosk(b,26.6,263.4,-1.35,23)
  // Showers at the top of the sand, bins where the boards meet the beach.
  for(const z of [196.4,222.6,269.4,296.2])beachShower(b,17.9,z)
  for(const [x,z] of [[18.6,236.4],[18.6,253.2],[30.4,214.6],[33.2,281.4]])beachBin(b,x,z)
  // Swim-area flags and the life-ring post.
  beachFlag(b,37.4,228.2,-1);beachFlag(b,37.2,258.4,1)
  ringPost(b,22.4,247.6)
  // Dune rope along the top of the beach, broken at the boardwalk.
  beachRope(b,18.1,212.4,18.1,241.6)
  beachRope(b,18.1,248.2,18.1,274.6)
  // Toys pulled up on the sand.
  jetski(b,31.4,233.2,.42)
  beachBoat(b,34.6,202.6,-.62)
  beachBoat(b,21.4,286.2,2.1)
  // Thatched shade huts with a pair of recliners under each.
  beachPalapa(b,24.6,291.8,.42,901)
  beachPalapa(b,24.2,219.4,-.55,907)
  // Bathing pontoon anchored inside the swim zone.
  swimFloat(b,51.8,246.8,.16)
  // Loose towels, balls and sandals near the water.
  for(const [x,z,yaw,c] of [[33.2,236.6,.4,0xf2c53b],[30.6,255.8,-.9,0xe9675b],[35.4,266.2,.2,0x3c7fbe],[27.2,238.4,1.1,0x62b98f],[31.8,222.4,-.3,0xf2efe4]]){
    const y=terrain(x,z)
    b.at(x,y+.01,z,yaw)
    b.flat(0,.012,0,.86,1.62,c,26)
    b.flat(0,.014,.78,.84,.12,0xfff6e2,26)
    b.oval(.62,.13,.5,.15,.13,.15,r.pick([0xf2c53b,0xe9675b,0x62b98f]),0,true)
  }
  // Buoy line marking the swim zone, plus a few mooring cans further out.
  const line=[]
  for(let i=0;i<9;i++){
    const z=214+i*6.6,x=45.4+sin(z*.2)*.9
    b.at(x,.06,z)
    b.oval(0,0,0,.19,.17,.19,0xf2603a,0,true)
    b.pole(0,-.5,0,.02,.5,0x2c3338,4)
    line.push([x,.05,z])
  }
  // Floating rope strung between the buoys, dipping between each one.
  b.at(0,0,0)
  for(let i=0;i<line.length-1;i++){
    const [x0,,z0]=line[i],[x1,,z1]=line[i+1]
    for(let k=0;k<3;k++){
      const P=t=>[mix(x0,x1,t),.125-.055*sin(PI*t),mix(z0,z1,t)]
      b.rod(P(k/3),P((k+1)/3),.022,0xe2d7bd,4)
    }
  }
  for(const [x,z] of [[58.6,236.4],[66.2,268.8],[61.4,206.2],[72.6,232.6]]){
    b.at(x,.08,z)
    b.oval(0,0,0,.42,.32,.42,0xe9ddc2,0,true)
    b.oval(0,.16,0,.2,.14,.2,0x3d4a53,0,true)
  }
  world.addDetail(b,26,244,105)
}

// A pair of recliners. The high (positive local Z) end is on the land side.
// All four feet are cut to the terrain while the frame stays level.
function lounger(b,s,y,cloth,r){
  const u=s*.61,cream=0xffeed4,teak=0xa9602d
  const [x,,z]=b.point(u,0,0),base=terrain(x,z)-y
  const point=(w,h,d)=>[u+w,base+h,d]
  const end=r(.821,.997)
  for(const j of [-1,1]){
    const a=j*.307
    for(const k of [-1,1]){
      const [x,,z]=b.point(u+a,0,k*.542)
      const ground=terrain(x,z)-y
      b.rod([u+a,ground-.061,k*.542],point(a,.331,-k*.078),.035,teak,6,.037,WOOD)
    }
    b.box(...point(a,.29,-.087),.064,.079,1.35,teak,WOOD)
    b.rod(point(a,.29,.447),point(a,end,.952),.036,teak,6,.036,WOOD)
    b.rod(point(a,.27,.54),point(a,.586,.764),.024,0x68422c,5)
    b.rod(point(a,.29,-.174),point(a,.504,-.174),.026,teak,5)
    b.box(...point(a,.519,.101),.061,.038,.608,teak,WOOD)
    b.rod(point(a,.298,.404),point(a,.519,.404),.026,teak,5)
  }
  for(const d of [-.698,.424])b.box(...point(0,.29,d),.643,.055,.061,teak,WOOD)
  b.box(...point(0,.351,-.113),.586,.095,1.283,cream,26)
  // Repeated narrow stitching, a piping cord, and slats beneath the back.
  for(let i=0;i<8;i++){
    const t=i/7
    b.box(...point(0,mix(.32,end,t),mix(.455,.941,t)),.584,.058,.068,teak,WOOD)
    b.flat(u,base+.399,-.673+t*1.058,.567,.005,0xe3c7ac)
  }
  for(const j of [-1,1]){
    const w=j*.289
    b.rod(point(w,.387,-.741),point(w,.387,.52),.009,cloth,4)
    b.rod(point(w,.376,.43),point(w,end+.048,.886),.012,cloth,5)
  }
  for(let i=0;i<9;i++){
    const a=-.289+i*.0642,d=a+.0642
    b.quad(point(a,.376,.432),point(d,.376,.432),point(d,end+.046,.888),point(a,end+.046,.888),i%2?cloth:cream,26)
  }
  // Towels hang over the wooden foot rail. One is rolled and one laid out.
  if(r()>.37){
    const c=tint(cloth,1.14)
    b.flat(u,base+.403,-.459,.493,.599,c,26)
    b.face(u,base+.304,-.764,.493,.205,c,26)
    for(const j of [0,1,2]){
      b.flat(u,base+.405,-.201-j*.028,.493,.013,cream)
      b.face(u,base+.242+j*.024,-.766,.493,.009,cream)
    }
    for(let i=0;i<15;i++)b.rod(point(-.227+i*.032,.21,-.764),point(-.227+i*.032,.166,-.776),.004,cream,3)
  }else{
    b.rod(point(-.215,.479,.302),point(.215,.479,.302),.082,cloth,12,.082,26,true)
    for(const side of [-1,1])b.rod(point(side*.156,.479,.302),point(side*.194,.479,.302),.083,cream,12)
  }
}

export function resortSet(x,z,cloth,a,seed){
  const b=new Batch(),y=terrain(x,z),r=rng(seed*713+327)
  parasol(b,x,z,2.106,1.667,cloth,a,y)
  b.pole(0,.328,0,.183,.092,0x814827,16,.211,WOOD)
  b.pole(0,.42,0,.249,.043,0xba7741,24,.249,WOOD)
  b.pole(0,.456,0,.253,.011,0xefe1c9,24)
  for(const s of [-1,1]){
    lounger(b,s,y,cloth,r)
    const u=s*.148,d=s*.065
    b.pole(u,.466,d,.045,.147,r.pick([0xe58432,0xc84828,0xffc346]),10,.049)
    b.pole(u,.609,d,.049,.008,0xffedc4,12)
    b.rod([u,.611,d],[u+.034,.731,d],.007,cloth,5)
    b.rod([u+.01,.622,d],[u+.021,.622,d],.031,0xffdc57,9,.03,0,true)
  }
  return b
}
