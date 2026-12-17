import {Batch,FACADE,STONE,WOOD,LIGHT,LIT,PANTILE,POOL,LEAF} from './geo.js'
import {height,solid,platform} from './world.js'
import {PI,TAU,sin,cos,mix,tint} from './math.js'
import {bench,lamps} from './streetlife.js'
import {plazaLamp} from './village.js'
import {capePaths} from './cape-paths.js'
import {capeHouses} from './cape-houses.js'
import {plazaY} from './cape-layout.js'
import {harbourMarket} from './cape-market.js'

const white=0xfff8e9,blue=0x165887,teal=0x16868c,ink=0x1d3946,clay=0xc15936
const wood=0x7a4f33,stone=0xe0c7a2,gold=0xe1a950,bronze=0x385d54

export function capeTown(world){
  const b=new Batch(),details=new Batch()
  world.capeLights=[]
  // Register the stair treads before the surrounding paving.
  const bells=chapel(b,details).map(({batch,position})=>{
    const mesh=world.add(batch)
    mesh.position.set(...position)
    return mesh
  })
  capePaths(world)
  capeHouses(world,b,details)
  entrance(world,b)
  square(world,b,details)
  harbourMarket(world,b,details)
  world.addDetail(b,500,-31,400)
  world.addDetail(details,500,-31,115)
  return game=>{
    const t=game.time-(game.bellTime??-100)
    for(const [i,bell] of bells.entries()){
      const delay=t-i*.46
      bell.rotation.x=delay>0?sin(delay*4.68)*.78*Math.exp(-delay*.67):0
    }
  }
}

function entrance(world,b){
  // Place the gate by the road, clear of the view of the chapel from the square.
  const x=501,z=-5.4,y=height(x,z)
  b.at(x,y,z)
  for(const s of [-1,1]){
    const u=s*3.48
    b.box(u,.56,0,.68,2,.68,white,FACADE,stone)
    for(const h of [.31,1.42,1.55])b.box(u,h,0,.76,.105,.76,h===1.42?blue:stone,STONE)
    for(const dir of [-1,1]){
      const p=(a,r)=>[u+sin(a)*r,.894+cos(a)*r,dir*.346]
      for(let j=0;j<8;j++){
        const a=j*PI/4
        b.quad(p(a,.034),p(a-.39,.113),p(a,.262),p(a+.39,.113),j%2?teal:blue)
      }
    }
    b.pole(u,1.6,0,.098,2.95,ink,10,.072)
    b.pole(u,4.4,0,.136,.133,gold,10)
    b.pole(u,4.53,0,.135,.355,0xffdb94,8,.21,LIGHT)
    b.pole(u,4.885,0,.244,.191,ink,8,.041)
    b.rod([u,3.38,0],[s*2.39,4.31,0],.042,ink,7)
    solid(x+u,z,.7,.7,y-.35,5.34)
    lamps.push(b.point(u,4.68,0))
  }
  const arc=(t,h)=>[t*3.48,h+1.04*(1-t*t),0]
  for(let j=-12;j<12;j++){
    for(const h of [3.83,4.19])b.rod(arc(j/12,h),arc((j+1)/12,h),.044,ink,6)
    b.rod(arc(j/12,3.83),arc(j/12,4.19),.022,gold,5)
  }
  b.box(0,4.94,0,4.75,1.13,.185,gold)
  for(const a of [0,PI]){
    b.at(x,y,z,a)
    b.face(0,4.94,.104,4.64,1.023,0x184965)
    world.label(b,0,4.96,.122,3.6,.898,'Cape Lucía',white,'hand')
    for(const s of [-1,1])b.oval(s*2.064,4.94,.109,.067,.067,.039,gold,1,true)
  }
  solid(x,z,6.96,.2,y+3.83,1.71)
}

// The flags are sewn along the wire. Their free corners move in the wind.
function garland(world,b,A,B,n,sag){
  const at=t=>[mix(A[0],B[0],t),mix(A[1],B[1],t)-4*sag*t*(1-t),mix(A[2],B[2],t)]
  for(let i=0;i<n;i++){
    const a=at(i/n),c=at((i+1)/n),p=at((i+.5)/n)
    b.rod(a,c,.013,ink,4)
    if(i%2===0){
      const col=[clay,teal,white,gold,blue][(i/2)%5],normal=[0,.368,.93]
      const j=b.vertex(at((i+.11)/n),normal,col,LEAF)
      b.vertex(at((i+.89)/n),normal,col,LEAF)
      b.vertex([p[0]+.12,p[1]-.59,p[2]+.12],normal,tint(col,.83),LEAF,.5,.89)
      b.i.push(j,j+1,j+2)
    }else{
      b.pole(p[0],p[1]-.119,p[2],.04,.121,ink,5)
      p[1]-=.185
      b.oval(...p,.077,.094,.077,0xffcf78,1,true,LIGHT)
      world.capeLights.push(b.point(...p))
    }
  }
}

function square(world,b,details){
  const y=plazaY
  const inlay=new Batch().at(500,y+.009,-31)
  // Two rows of blue and ochre inlays run from the entrance to the rose.
  for(const s of [-1,1]){
    for(const [d,w,c] of [[0,.078,blue],[.16,.19,stone],[.32,.048,teal]]){
      inlay.flat(s*(3.28+d),0,11.37,w,13.21,c,STONE)
      inlay.flat(s*(7.2+d),0,0,w,14.61,c,STONE)
      inlay.flat(0,0,-7.65-d,14.94,w,c,STONE)
    }
    for(let i=0;i<19;i++){
      const u=s*3.44,v=5.1+i*.69
      inlay.quad([u-.105,.005,v],[u,.005,v+.14],[u+.105,.005,v],[u,.005,v-.14],i%2?blue:clay)
    }
  }
  const polar=(a,r,h=.002)=>[r*sin(a),h,r*cos(a)]
  for(let i=0;i<96;i++){
    const a=TAU*i/96,c=TAU*(i+1)/96
    for(const [r,R,col] of [[2.34,2.54,teal],[4.32,4.39,gold],[4.39,4.47,blue],[4.47,4.82,white],[4.82,4.94,blue]]){
      inlay.quad(polar(a,r),polar(c,r),polar(c,R),polar(a,R),col,STONE)
    }
    inlay.tri(polar(a,4.47,.007),polar((a+c)/2,4.82,.007),polar(c,4.47,.007),i%2?teal:blue)
  }
  for(let i=0;i<16;i++){
    const a=i*PI/8,R=i%2?3.29:i%4?3.96:4.29
    for(const s of [-1,1])inlay.tri(polar(a,2.55),polar(a+s*.18,2.55),polar(a,R),s>0?blue:teal,STONE)
  }
  world.addDetail(inlay,500,-31,202,false)
  fountain(b)
  world.patches.push([500,-31,6.1,6.1,0,.48])
  for(const s of [-1,1])for(const t of [-1,1]){
    const x=500+s*5.22,z=-31+t*4.68
    bench(details,x,y,z,Math.atan2(-s,-t))
    world.patches.push([x,z,2.7,1.19,Math.atan2(-s,-t),.39])
  }
  for(const [x,z] of [[494.7,-21.65],[505.3,-21.65],[489.34,-37.76],[510.66,-37.76],
    [477.34,-40.98],[493.66,-52.44],[519.86,-22.1],[530.11,-21.11]])plazaLamp(b,x,z,height(x,z))
  b.at(500,y,-31)
  for(const s of [-1,1]){
    const a=[s*6.7,6.69,9.26],m=[s*12.01,5.32,.04],c=[s*7.11,5.72,-9.41]
    for(const p of [a,m,c]){
      b.pole(p[0],0,p[2],.079,p[1]+.08,wood,7,.055,WOOD)
      b.pole(p[0],0,p[2],.14,.24,ink)
      b.oval(...p,.102,.127,.102,gold,1,true)
      solid(500+p[0],-31+p[2],.27,.27,y,p[1],0,true)
    }
    garland(world,b,a,m,14,1.14)
    garland(world,b,m,c,14,1.03)
  }
  garland(world,b,[-6.7,6.69,9.26],[6.7,6.69,9.26],21,.71)
}

function fountain(b){
  const y=plazaY
  b.at(500,y,-31)
  solid(500,-31,4.76,4.76,y,.65,0,true)
  solid(500,-31,1.38,1.38,y,4.05,0,true)
  b.pole(0,0,0,2.42,.106,stone,64,2.4,STONE)
  b.pole(0,.106,0,2.34,.414,blue,64)
  for(let i=0;i<64;i++){
    const point=(k,r,h)=>[sin(TAU*k/64)*r,h,cos(TAU*k/64)*r]
    const q=(j,h)=>point(i+j,2.345,h)
    b.quad(q(0,.31),q(.5,.138),q(1,.31),q(.5,.486),i%2?white:teal)
    const p=(j,r,h)=>point(i+j,r,h)
    const c=i%4?0xf8eacf:stone
    b.quad(p(0,2.425,.51),p(1,2.425,.51),p(1,2.425,.65),p(0,2.425,.65),c,STONE)
    b.quad(p(0,2.425,.65),p(1,2.425,.65),p(1,2.07,.65),p(0,2.07,.65),c,STONE)
    b.quad(p(0,2.07,.65),p(1,2.07,.65),p(1,2.07,.51),p(0,2.07,.51),stone)
  }
  b.pole(0,.521,0,2.11,.019,0x1b8c9b,64,2.11,POOL)
  b.rings([[.54,.87],[.65,.88],[.74,.65],[1.41,.56],[1.44,.68],[1.54,.68],[1.61,.53]],stone,STONE,12,false)
  for(const h of [.675,1.386,1.546])b.pole(0,h,0,h<1?.75:.601,.049,gold,16)
  for(let i=0;i<8;i++){
    const a=i*PI/4
    const at=(d,h)=>[sin(a)*d,h,cos(a)*d]
    b.rod(at(.5,1.2),at(.763,1.2),.097,bronze,9,.069)
    const jet=t=>at(.758+1.01*t,1.2+.49*t-1.159*t*t)
    for(let j=0;j<13;j++)b.rod(jet(j/13),jet((j+1)/13),.022,0x81d7e3,5,.021,POOL)
    for(let j=-1;j<2;j++)b.oval(...at(1.76+j*.058,.557),.061,.026,.057,0xc0eff0,0,true,LIT)
  }
  // An old iron anchor with a real open eye and a length of hawser.
  b.pole(0,1.59,0,.111,2.098,bronze,12,.076)
  b.rod([-.88,3.37,0],[.88,3.37,0],.092,bronze,10)
  const eye=i=>[.201*sin(i*TAU/24),3.859+.201*cos(i*TAU/24),0]
  for(let i=0;i<24;i++)b.rod(eye(i),eye(i+1),.049,bronze,6)
  for(const s of [-1,1]){
    b.oval(s*.87,3.37,0,.113,.113,.113,bronze,1,true)
    const arm=t=>[s*1.04*t,1.79+.612*t*t,0]
    for(let j=0;j<12;j++)b.rod(arm(j/12),arm((j+1)/12),.098,bronze,8)
    for(const t of [-1,1])b.tri([s*1.24,2.845,0],[s*1.169,2.222,t*.078],[s*.749,2.456,t*.078],bronze)
    b.quad([s*1.169,2.222,-.078],[s*1.169,2.222,.078],[s*.749,2.456,.078],[s*.749,2.456,-.078],bronze)
  }
  const cord=t=>[.157*sin(t*4.3*PI),3.689-1.761*t,.157*cos(t*4.3*PI)]
  for(let i=0;i<54;i++)b.rod(cord(i/54),cord((i+1)/54),.031,0xbd884e,6)
}

// Masonry arch in the plane of the facade. The reveal has actual depth so
// the sky and moving bells show through from both sides of the chapel.
function arch(b,x,y,z,r,R,depth,col,n=16){
  const at=(i,d,k)=>[x+cos(i*PI/n)*d,y+sin(i*PI/n)*d,z+k]
  for(let i=0;i<n;i++){
    const c=tint(col,i%2?1:.95)
    for(const k of [0,-depth])b.quad(at(i,r,k),at(i,R,k),at(i+1,R,k),at(i+1,r,k),c,STONE)
    for(const d of [r,R])b.quad(at(i,d,0),at(i,d,-depth),at(i+1,d,-depth),at(i+1,d,0),col,STONE)
  }
}

function chapel(b,fine){
  const x=500,y=plazaY,z=-47.68,f=5.25,h=6.5,ridge=8.78
  b.at(x,y,z);fine.at(x,y,z)
  b.box(0,3.09,0,7.36,6.82,10.5,white,FACADE,0xeee3cd)
  b.box(0,.29,0,7.51,.85,10.67,0xd3c3a9,STONE)
  b.box(0,.77,0,7.61,.12,10.72,blue)
  solid(x,z,7.53,10.69,y-.42,ridge+.42,0,false,true)
  const seatZ=f+.245
  for(const s of [-1,1]){
    // Roof planes, sealed gable ends, projecting eaves and side buttresses.
    const u=s*4.06
    b.quad([u,h,-5.7],[u,h,5.48],[0,ridge,5.48],[0,ridge,-5.7],clay,PANTILE)
    b.box(u*.956,h-.073,0,.394,.156,11.3,stone)
    b.tri([-3.68,h,s*f],[3.68,h,s*f],[0,ridge,s*f],white,FACADE)
    for(const v of [-5.7,5.48])b.rod([u,h,v],[0,ridge,v],.128,clay,10)
    for(const k of [-1,0,1]){
      const pos=k*3.48
      b.box(s*3.77,2.1,pos,.47,4.23,.7,white,FACADE)
      b.box(s*3.77,4.24,pos,.52,.153,.8,stone,STONE)
      b.box(s*3.77,.36,pos,.58,.77,.81,stone,STONE)
      solid(x+s*3.77,z+pos,.47,.7,y,4.32)
    }
    const a=PI*s/2
    fine.at(x,y,z,a)
    for(const px of [-1.76,1.76]){
      fine.face(px,3.44,3.689,1.19,2.12,blue,LIT)
      fine.oval(px,4.48,3.692,.595,.612,.018,blue,2,true,LIT)
      arch(fine,px,4.48,3.821,.59,.79,.162,stone)
      for(const dir of [-1,1])fine.box(px+dir*.683,3.44,3.746,.174,2.15,.187,stone,STONE)
      fine.box(px,2.35,3.77,1.74,.19,.28,white)
      fine.box(px,3.71,3.725,.055,2.57,.05,ink)
      for(const v of [3.05,3.86,4.48])fine.box(px,v,3.725,1.2,.056,.05,ink)
    }
  }
  b.rod([0,ridge,-5.72],[0,ridge,5.49],.147,0xa94732,9)
  // Extend the front wall up to the bell stage with no gap under the sill.
  fine.at(x,y,z)
  b.box(0,7.218,f+.13,4.49,1.91,.54,white,FACADE)
  b.box(0,6.39,f+.226,7.91,.212,.43,stone,STONE)
  b.box(0,6.24,f+.212,7.93,.077,.383,blue)
  for(const s of [-1,1]){
    b.box(s*3.405,3.43,f+.154,.49,5.91,.386,white,FACADE)
    for(const v of [.51,6.073])b.box(s*3.405,v,f+.22,.644,.311,.488,stone,STONE)
    b.rod([s*3.96,6.526,f+.323],[s*2.045,8.17,f+.323],.124,white,8)
    b.tri([s*3.98,6.49,f+.301],[s*2.14,8.131,f+.301],[s*2.14,6.49,f+.301],white,FACADE)
    b.pole(s*3.71,6.5,f+.22,.195,.512,stone,8,.112)
    b.oval(s*3.71,7.092,f+.22,.143,.162,.143,blue,1,true)
  }
  const bells=[]
  b.box(0,8.261,seatZ,5.04,.245,.88,stone,STONE)
  b.box(0,8.091,seatZ,4.85,.108,.779,blue)
  for(const s of [-1,0,1]){
    const u=s*1.946
    b.box(u,9.186,seatZ,.573,1.626,.655,white,FACADE)
    for(const v of [8.52,9.927])b.box(u,v,seatZ,.68,.2,.726,stone,STONE)
    b.pole(u,10.36,seatZ,.139,1.1,white,8,.11)
    b.oval(u,11.526,seatZ,.185,.197,.185,gold,1,true)
  }
  for(const s of [-1,1]){
    const u=s*.973
    arch(b,u,9.97,seatZ+.341,.686,.976,.682,white,24)
    arch(b,u,9.97,seatZ+.37,.949,1.058,.746,clay,24)
    b.rod([u-.79,9.96,seatZ],[u+.79,9.96,seatZ],.057,wood,7)
    const bell=new Batch()
    bell.rings([[-1.16,.498],[-1.078,.498],[-1.015,.412],[-.699,.318],[-.424,.292],[-.307,.197],[-.276,.065]],0xc18739,0,20)
    bell.pole(0,-.303,0,.063,.362,ink)
    bell.pole(0,-1.276,0,.033,.212,ink)
    bell.oval(0,-1.282,0,.102,.127,.102,0x573e2d,1,true)
    bell.pole(0,-1.074,0,.475,.034,gold,20)
    bells.push({batch:bell,position:b.point(u,9.96,seatZ)})
  }
  b.pole(0,11.55,seatZ,.055,1.232,ink,8)
  b.box(0,12.343,seatZ,.756,.081,.087,ink)
  solid(x,z+seatZ,4.82,.81,y+8.08,4.69)
  // A cobalt panelled door, a fanlight with a brass sunburst, and a
  // twelve-petal rose in lapis, gold and sea green.
  const F=f+.21
  b.box(0,1.625,F,2.16,2.648,.15,blue)
  b.oval(0,2.903,F,1.092,1.078,.071,0x16466d,2,true)
  arch(b,0,2.923,F+.21,1.046,1.346,.365,stone,21)
  for(const s of [-1,1]){
    b.box(s*1.202,1.58,F+.045,.302,2.72,.34,stone,STONE)
    for(const v of [.514,2.91])b.box(s*1.205,v,F+.077,.448,.209,.41,white,STONE)
    for(const v of [1.01,2.22]){
      fine.face(s*.529,v,F+.089,.931,1.07,0x113854)
      fine.face(s*.529,v,F+.096,.82,.955,0x28669a)
      for(let j=0;j<4;j++)fine.face(s*.529+(j-1.5)*.167,v,F+.102,.014,.96,blue)
    }
    fine.oval(s*.178,1.467,F+.167,.072,.077,.084,gold,1,true)
    b.box(s*1.899,2.45,F+.03,.335,.483,.281,0xffcd7e,LIGHT)
    for(const v of [2.176,2.718])b.box(s*1.899,v,F+.038,.431,.091,.368,ink)
    lamps.push(b.point(s*1.899,2.45,F+.158))
  }
  b.box(0,2.918,F+.104,2.111,.087,.078,gold)
  for(let j=1;j<10;j++)fine.rod([0,2.923,F+.125],[cos(j*PI/10)*1.063,2.923+sin(j*PI/10)*1.063,F+.125],.018,gold,5)
  b.rod([0,5.133,F-.24],[0,5.133,F+.004],.995,stone,36,.995,STONE,true)
  b.rod([0,5.133,F+.004],[0,5.133,F+.04],.815,ink,36,.815,0,true)
  const petal=(a,r)=>[sin(a)*r,5.133+cos(a)*r,F+.052]
  for(let j=0;j<12;j++){
    const a=j*PI/6
    b.quad(petal(a,.152),petal(a+.218,.522),petal(a,.792),petal(a-.218,.522),[0x1b8ca6,0xe68c47,0x3973b8][j%3],LIT)
    b.rod(petal(a+.26,.65),petal(a+.26,.839),.021,gold,4)
  }
  b.oval(0,5.133,F+.059,.148,.148,.04,gold,1,true,LIT)
  // The door rope and its hammered ring sit just to the right of the steps.
  b.rod([1.62,6.22,F+.359],[1.62,1.456,F+.359],.024,0xcda169,6)
  const ring=j=>[1.62+.12*cos(j*PI/8),1.335+.12*sin(j*PI/8),F+.359]
  for(let j=0;j<16;j++)fine.rod(ring(j),ring(j+1),.023,gold,5)
  for(let i=0;i<3;i++){
    const w=3.62-.25*i,d=i?.416:.856,t=f+.849+i*.416-d/2,top=(3-i)*.127
    b.box(0,top*.5,t,w,top,d,stone,STONE)
    b.box(0,top-.072,t+d/2+.006,w-.113,.048,.015,blue)
    platform(x,z+t,w,d+.0001,y+top,0)
  }
  return bells
}
