import * as T from 'three'
import {Batch,GLASS,PAINT,CHROME,LIGHT,GLOW,WOOD,ROAD,LIT} from './geo.js'
import {PI,TAU,sin,cos,hypot,atan2,clamp,smooth,abs,max,min,mix,damp} from './math.js'
import {solid} from './world.js'
import {pad,flying} from './flight.js'
const milk=0xfff8e4,teal=0x187883,iron=0x252d36,rubber=0x181a23,glass=0x1b4052,yellow=0xffb629,red=0xe53e29

function landingPad(world){
  const b=new Batch(),{x,y,z}=pad
  b.box(113.5,3.876,z,3.1,.51,6,0xc18951,WOOD)
  b.at(x,y,z)
  b.box(0,-.476,0,21,.906,21,0x596573,ROAD)
  for(const s of [-1,1])for(const v of [-1,1]){
    b.pole(s*8,-13,v*8,.541,12.41,iron)
    solid(x+s*8,z+v*8,1.08,1.08,y-13,12.416,0,true)
    b.pole(s*9.85,0,v*9.85,.197,.191,iron)
    b.pole(s*9.85,.192,v*9.85,.14,.118,0xf5bd26,7,.096,GLOW)
  }
  for(const s of [-1,1]){
    b.flat(0,.015,s*9.79,19.5,.123,yellow)
    b.flat(s*9.79,.015,0,.123,19.5,yellow)
    b.flat(s*1.987,.021,0,.85,6.912,milk)
    b.box(0,-.13,s*10.43,21,.367,.136,iron)
    for(let i=0;i<17;i++)b.box(i*1.25-10,-.13,s*10.501,.61,.387,.058,yellow)
  }
  b.flat(0,.017,0,3.22,.911,milk)
  for(let i=0;i<64;i++){
    const p=(j,r)=>[sin(TAU*j/64)*r,.014,cos(TAU*j/64)*r]
    b.quad(p(i,7.44),p(i,7.92),p(i+1,7.92),p(i+1,7.44),yellow)
    if(i%4===0)b.pole(...p(i,8.52),.084,.062,0x72eeff,6,.073,GLOW)
  }
  b.at(112,4.14,124.15,-PI/2)
  b.pole(0,0,0,.094,3.16,iron)
  b.box(0,2.351,0,3.7,1.36,.282,teal)
  world.label(b,0,2.594,.149,2.955,.655,'SOL AIR',milk)
  world.label(b,0,2.042,.149,2.727,.391,'ISLAND FLIGHTS',yellow,'thin')
  solid(112,124.15,.282,.312,4.14,3.2,0,true)
  world.add(b)
}

// Cross sections run along local Z, from nose to tail.
function cabin(b,sections,n,c,paint){
  const point=([z,y,w,h],j)=>[w*sin(TAU*j/n),y+h*cos(TAU*j/n),z]
  for(let i=1;i<sections.length;i++)for(let j=0;j<n;j++){
    const A=sections[i-1],B=sections[i],s=paint?.(i,j,(j+.5)/n)
    b.quad(point(A,j),point(B,j),point(B,j+1),point(A,j+1),s||c,s===glass?GLASS:PAINT)
  }
}
// Smooth Catmull-Rom loft through the cabin sections with per-vertex normals.
function smoothHull(b,sections,n,paint,steps=4){
  const rows=[],at=(i)=>sections[clamp(i,0,sections.length-1)]
  for(let i=0;i+1<sections.length;i++)for(let k=0;k<(i+2<sections.length?steps:steps+1);k++){
    const t=k/steps,a=at(i-1),p=at(i),q=at(i+1),d=at(i+2)
    rows.push(p.map((_,m)=>.5*(2*p[m]+(q[m]-a[m])*t+(2*a[m]-5*p[m]+4*q[m]-d[m])*t*t+(3*p[m]-a[m]-3*q[m]+d[m])*t*t*t)))
  }
  const P=rows.map(([z,y,w,h])=>Array.from({length:n+1},(_,j)=>[max(w,.001)*sin(TAU*j/n),y+max(h,.001)*cos(TAU*j/n),z]))
  const N=P.map((row,i)=>row.map((_,j)=>{
    const u=P[min(i+1,P.length-1)][j],v=P[max(i-1,0)][j],l=row[(j+1)%n],r=row[(j+n-1)%n]
    const A=[u[0]-v[0],u[1]-v[1],u[2]-v[2]],B=[l[0]-r[0],l[1]-r[1],l[2]-r[2]]
    const x=A[1]*B[2]-A[2]*B[1],y=A[2]*B[0]-A[0]*B[2],z=A[0]*B[1]-A[1]*B[0],m=hypot(x,y,z)||1
    return [x/m,y/m,z/m]
  }))
  for(let i=0;i+1<P.length;i++)for(let j=0;j<n;j++){
    const zc=(rows[i][0]+rows[i+1][0])/2,yc=cos(TAU*(j+.5)/n),col=paint(zc,yc,j)
    const k=col===glass?GLASS:PAINT,ids=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([a,c])=>b.vertex(P[a][c],N[a][c%n],col,k))
    b.i.push(ids[0],ids[1],ids[2],ids[0],ids[2],ids[3])
  }
}
function helicopter(world,c,serial){
  const root=new T.Group(),b=new Batch(),rotor=new Batch(),tail=new Batch()
  const profile=[[-2.998,1.058,.031,.042],[-2.852,1.187,.659,.423],[-2.41,1.36,1.02,.811],[-1.589,1.477,1.21,1.034],[-.635,1.48,1.26,1.14],[.651,1.501,1.187,1.097],[1.61,1.679,.864,.853],[2.43,1.86,.43,.439],[6.396,2.433,.203,.201],[7.17,2.543,.083,.086]]
  smoothHull(b,profile,32,(z,y,j)=>{
    // Bubble canopy wraps the nose; doors carry a framed window band.
    if(z<-1.25&&(y>-.15||z<-2.3&&y>-.75))return glass
    if(z>-1.1&&z<.6&&y>-.05&&y<.72&&abs(z+.27)>.05)return glass
    if(abs(y+.5)<.05&&z<2.6)return teal
    if(y<-.56&&z<1.7)return milk
    return c
  })
  b.oval(0,2.507,.407,.74,.513,1.799,c,2,true,PAINT)
  b.oval(0,2.738,.797,.524,.428,1.338,milk,1,true)
  for(const s of [-1,1]){
    b.rod([s*.476,2.743,1.225],[s*.478,2.731,2.08],.235,iron,14,.179,CHROME,true)
    b.rod([s*.478,2.731,2.08],[s*.478,2.734,2.117],.136,rubber,12,.147,0,true)
    for(const z of [-1.601,-.638,.659]){
      b.rod([s*1.174,1.205,z],[s*.938,2.138,z],.05,c,5)
    }
    b.rod([s*1.224,1.26,-1.616],[s*1.273,1.227,-.637],.051,c,5)
    b.rod([s*1.259,1.224,-.58],[s*1.174,1.257,.65],.049,c,5)
    b.box(s*1.214,1.172,-.279,.103,.071,.282,iron)
    for(const z of [-1.482,.931])b.rod([s*.52,.866,z],[s*1.059,.103,z+.052],.071,iron,7)
    b.rod([s*1.059,.094,-1.92],[s*1.059,.094,1.818],.085,iron,9,.087,0,true)
    b.rod([s*1.059,.094,-1.92],[s*1.059,.284,-2.36],.083,iron,7,.087,0,true)
    b.rod([s*.107,2.114,4.554],[s*1.317,2.27,4.508],.186,c,6,.119,PAINT,true)
    b.oval(s*1.329,2.288,4.498,.061,.084,.085,s>0?0x25ff9c:red,0,true,GLOW)
    const u=s*.083
    b.quad([u,2.341,6.445],[u,2.437,7.16],[u,3.894,7.28],[u,3.94,6.826],c,PAINT)
    b.quad([u,2.467,6.706],[u,2.44,7.07],[u,1.241,7.349],[u,1.228,7.101],milk)
    b.rod([u,2.48,6.984],[u,3.93,7.092],.129,c,6)
    b.rod([s*.023,1.218,-2.873],[s*.024,2.389,-1.771],.036,iron,5)
    b.at(s*1.155,.976,-.441,s*PI/2)
    world.label(b,0,0,0,1.14,.224,serial,milk)
    b.at(0,0,0)
  }
  for(let i=0;i<3;i++){
    const k=4.939+i*.416,r=.327-i*.024,h=1.86+(k-2.43)*.145
    b.rod([0,h,k],[0,h+.029,k+.213],r,milk,15,r-.012)
  }
  b.rod([0,2.52,6.69],[0,2.59,7.218],.234,milk,10,.151)
  b.oval(0,.689,-2.176,.181,.147,.206,0xffedb5,1,true,LIGHT)
  b.pole(0,2.819,0,.159,.867,iron,10)
  b.pole(0,3.432,0,.384,.235,iron,10,.342,CHROME)
  b.pole(0,3.793,7.122,.094,.212,0xff3519,6,.067,GLOW)
  b.rod([-.326,2.627,6.881],[.33,2.627,6.881],.131,iron,9,.127,0,true)
  for(let i=0;i<4;i++){
    rotor.at(0,0,0,i*PI/2)
    // Tapered blades with a raised leading edge, a grip at the root and a yellow tip.
    for(const [z0,z1,w0,w1,col] of [[.45,5.85,.3,.22,rubber],[5.85,6.2,.22,.2,yellow]]){
      const f=(z,w,y)=>[[-w*.4,y+.012,z],[w*.6,y,z]]
      const [a,b2]=f(z0,w0,0),[d,c2]=f(z1,w1,.03)
      rotor.quad(a,d,c2,b2,col)
      rotor.quad([a[0],-.02,z0],[b2[0],-.02,z0],[c2[0],.01,z1],[d[0],.01,z1],col)
    }
    rotor.box(0,0,.42,.16,.09,.55,iron,CHROME)
    tail.box(0,0,0,.042,i%2?1.896:.105,i%2?.105:1.896,iron)
  }
  rotor.pole(0,-.05,0,.22,.16,iron,10,.18,CHROME)
  const main=rotor.mesh(world.mat,false),back=tail.mesh(world.mat,false)
  main.position.y=3.63;back.position.set(-.295,2.627,6.881)
  root.add(b.mesh(world.mat),main,back)
  const blur=new T.Mesh(new T.RingGeometry(.5,6.21,44).rotateX(-PI/2),new T.MeshBasicMaterial({toneMapped:false,side:T.DoubleSide,color:0x27323b,transparent:true,opacity:.085,depthWrite:false}))
  blur.position.y=3.639
  root.add(blur)
  world.scene.add(root)
  return {root,spin(t,rpm){
    main.rotation.y=t*27.3;back.rotation.x=t*53.24;blur.visible=rpm>.24
  }}
}

function plane(world,accent){
  const root=new T.Group(),b=new Batch(),rotors=[]
  cabin(b,[[-7.4,0,.045,.14],[-7.08,.04,.647,.532],[-6.43,.148,1.121,.953],[-5.21,.294,1.316,1.39],[-4,.36,1.396,1.456],[2.65,.36,1.396,1.456],[5,.49,.966,1.153],[7.76,.866,.24,.341],[8,.896,.02,.02]],20,milk,(i,j,t)=>{
    if(i===3&&cos(t*TAU)>.04&&cos(t*TAU)<.92)return glass
    if(j===5||j===14||i>=7)return accent
  })
  for(const s of [-1,1]){
    for(let i=0;i<8;i++)b.oval(s*1.364,.647,-4.41+i*.958,.139,.318,.24,glass,1,true,GLASS)
    for(const dy of [-.076,.076]){
      b.quad([s*.62,dy,-2.14],[s*10.215,dy+.76,-.295],[s*10.421,dy+.76,.839],[s*.78,dy,1.16],milk)
      b.quad([s*.379,1.153+dy,5.151],[s*4.178,1.545+dy,6.894],[s*4.28,1.543+dy,7.828],[s*.293,1.154+dy,7.529],accent)
    }
    b.rod([s*.62,0,-2.14],[s*10.21,.76,-.295],.153,milk,7,.098)
    b.rod([s*.62,0,1.15],[s*10.394,.76,.84],.097,iron,5,.078)
    b.quad([s*10.215,.76,-.295],[s*10.419,.76,.88],[s*10.591,1.416,.933],[s*10.44,1.359,.261],accent)
    b.oval(s*10.466,1.334,.32,.1,.132,.163,s>0?0x57ff63:red,0,true,GLOW)
    b.oval(s*3.911,.091,-1.054,.655,.685,2.035,accent,2,true,PAINT)
    b.rod([s*3.911,.091,-2.58],[s*3.911,.091,-3.305],.427,milk,14,.167,0,true)
    const fan=new Batch()
    for(let i=0;i<3;i++){
      const a=i*TAU/3
      fan.rod([0,0,0],[1.405*cos(a),1.405*sin(a),0],.109,rubber,5,.066)
    }
    const m=fan.mesh(world.mat,false)
    m.position.set(s*3.911,.091,-3.235);root.add(m);rotors.push(m)
    const x=s*.127
    b.quad([x,1.316,3.719],[x,4.781,6.555],[x,4.781,7.484],[x,1.126,7.432],accent)
    b.rod([x,1.358,3.703],[x,4.785,6.583],.109,milk,6)
    b.oval(x,4.846,6.64,.073,.063,.151,0xff5d35,0,true,GLOW)
    b.at(s*1.381,.018,-1,s*PI/2)
    world.label(b,0,0,0,3.12,.427,'SOL AIR',milk)
    b.at(0,0,0)
  }
  root.add(b.mesh(world.mat))
  world.scene.add(root)
  return {root,spin(t){for(const m of rotors)m.rotation.z=41*t}}
}

function cruise(model,points,period,start=0){
  const path=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)),true)
  path.arcLengthDivisions=1024
  const p=new T.Vector3(),v=new T.Vector3(),q=new T.Vector3()
  return time=>{
    const f=(time/period+start)%1
    path.getPointAt(f,p)
    path.getTangentAt(f,v)
    path.getTangentAt((f+.008)%1,q)
    const yaw=atan2(-v.x,-v.z),roll=clamp((v.z*q.x-v.x*q.z)*4,-.342,.342)
    model.root.position.copy(p)
    model.root.rotation.set(Math.asin(v.y),yaw,roll,'YXZ')
    model.spin(time,1)
  }
}
export function aircraft(world,game){
  landingPad(world)
  const flight=flying(game),{c}=flight
  game.flight=flight
  const heli=helicopter(world,0xf98219,'SOL  01')
  const blockers=[
    solid(c.x,c.z,2.6,4.864,c.y,3.035,c.yaw),
    solid(c.x+sin(c.yaw)*4.41,c.z+cos(c.yaw)*4.41,.701,5.571,c.y+1.482,1.356,c.yaw),
    solid(c.x+sin(c.yaw)*6.89,c.z+cos(c.yaw)*6.89,.667,1.074,c.y+1.001,2.898,c.yaw)
  ]
  for(const o of blockers)o.staticTop=o.top
  const travel=[
    cruise(helicopter(world,0x088888,'SOL  02'),[[68,39,160],[118,46,242],[239,59,285],[382,68,132],[428,90,-70],[299,98,-141],[149,78,-16],[77,48,73]],57,.01),
    cruise(plane(world,red),[[148,132,-21],[34,129,296],[-103,142,517],[-512,176,348],[-716,199,-132],[-303,276,-674],[253,235,-497],[447,153,-289]],91,.933),
    cruise(plane(world,teal),[[635,91,46],[548,93,-287],[149,137,-251],[-323,127,-214],[-613,189,39],[-432,137,603],[82,86,604],[483,74,409]],79,.368)
  ]
  let spin=0
  return dt=>{
    for(const f of travel)f(game.time)
    for(const o of blockers)o.top=game.car===c?-20:o.staticTop
    heli.root.position.set(c.x,c.y+.03,c.z)
    heli.root.rotation.set(c.pitch,c.yaw,c.roll,'YXZ')
    spin+=dt*flight.rpm
    heli.spin(spin,flight.rpm)
  }
}
