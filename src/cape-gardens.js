import {FACADE,STONE,WOOD,LIGHT,LEAF,TRUNK} from './geo.js'
import {PI,TAU,sin,cos,hypot,atan2,abs,min,max,mix,rng,tint,unit} from './math.js'
import {terrain,height,solid,overlap,roadAt} from './world.js'
import {bench,lamps} from './streetlife.js'
import {plazaY} from './cape-layout.js'

const iron=0x203b43,cream=0xffefcf,blue=0x1b6481,clay=0xc06440,wood=0x915732
const greens=[0x236439,0x53802c,0x3e7732,0x697f2f,0x36592d]
export const pink=[0xde286a,0xf34a85,0xf76395,0xb31653]
export const red=[0xef4e3a,0xeb332d,0xc83028,0xff945d]

// Folded, tapered leaves with a centre rib. The stem stays fixed while
// the tips and bracts catch a little of the same wind as the palms.
function leaf(b,x,y,z,a,w,length,rise,col){
  const u=sin(a),v=cos(a),n=[u*.34,.93,v*.34]
  const at=(d,t,h)=>[x+u*d*length+v*t*w,y+rise*d+h*w,z+v*d*length-u*t*w]
  const i=b.vertex(at(0,0,0),n,tint(col,.62),LEAF)
  b.vertex(at(.47,-1,.21),n,col,LEAF,0,.065)
  b.vertex(at(.48,0,.68),n,tint(col,1.16),LEAF,0,.065)
  b.vertex(at(.47,1,.21),n,col,LEAF,0,.065)
  b.vertex(at(1,0,0),n,tint(col,1.23),LEAF,0,.12)
  b.i.push(i,i+1,i+2,i+2,i+1,i+4,i,i+2,i+3,i+3,i+2,i+4)
}
// A single folded fan gives each blossom its petals and coloured centre.
function blossom(b,[x,y,z],a,r,col){
  const u=sin(a),v=cos(a),n=[.68*u,.73,.68*v]
  const j=b.vertex([x,y,z],n,0xffd06a,LEAF,0,.1)
  for(let k=0;k<12;k++){
    const t=k*PI/6,d=r*(k%3?.99:.34)
    const s=cos(t)*d,h=sin(t)*d
    b.vertex([x+s*v-h*u*.73,y+.68*h+.14*d,z-s*u-h*v*.73],n,col,LEAF,0,.12)
    b.i.push(j,j+k+1,j+1+(k+1)%12)
  }
}
export function bouquet(b,x,y,z,size,r,palette){
  for(let i=0;i<22;i++){
    const a=2.4*i,rise=(i/22-.33)*size
    const px=x+sin(a)*size*.16,pz=z+cos(a)*size*.16
    leaf(b,px,y,pz,a,size*r(.13,.25),size*r(.49,.94),rise,r.pick(greens))
    if(i<14||!palette)continue
    const reach=r(.26,.69)*size,h=r(.48,1.17)*size
    const q=[x+sin(a)*reach,y+h,z+cos(a)*reach]
    const u=.006*cos(a),v=.006*sin(a)
    b.quad([px-u,y,pz+v],[px+u,y,pz-v],[q[0]+u,q[1],q[2]-v],[q[0]-u,q[1],q[2]+v],0x447329)
    blossom(b,q,a,size*r(.186,.278),r.pick(palette))
  }
}
export function vines(b,x,z,h,side,r){
  let last=[x,0,z]
  const length=r(1.7,3.8)
  for(let j=1;j<=23;j++){
    const t=j/23,u=x-side*length*Math.max(0,(t-.63)/.37)+sin(t*12)*.12
    const v=Math.min(h-.31,h*t*1.52)+cos(t*14)*.09
    const p=[u,v,z+.09*r()]
    b.rod(last,p,.027,0x715235,4,.023);last=p
    if(j>2)bouquet(b,...p,r(.23,.48),r,j>5?pink:null)
  }
}
export function bed(b,x,z,y,w,d,a,seed,withPalm=false){
  const r=rng(seed)
  b.at(x,y,z,a)
  b.box(0,.17,0,w,.49,d,0xf6e4c7,FACADE,0xcbad8b)
  b.box(0,.394,0,w+.021,.095,d+.021,blue)
  b.box(0,.477,0,w+.082,.092,d+.082,0xf6e6cd,STONE)
  b.box(0,.524,0,w-.26,.036,d-.26,0x55452f)
  solid(x,z,w+.08,d+.08,y-.17,.7,a)
  for(let j=0;j<w*3;j++){
    const u=r(.32,w-.32)-w/2,v=r(.26,d-.26)-d/2
    if(withPalm&&Math.abs(u)<.32)continue
    const h=r(.29,.49)
    bouquet(b,u,.55,v,h,r,j%2?pink:red)
    if(j%3===0)for(let k=0;k<16;k++){
      const angle=k*2.39
      leaf(b,u,.528,v,angle,.059,r(.13,.54),r(.39,.92),r.pick([0x467c64,0x3a6962,0x81a072]))
    }
  }
}


// A broken silhouette of individual branches around a darker leaf mass.
// Keep the detail leaves and fruit in the same near batch as the shutters.
function citrus(b,fine,x,z,h,seed){
  const y=height(x,z),r=rng(seed),lemon=seed%3===0,green=lemon?0x52842d:0x31743d
  b.at(x,y,z);fine.at(x,y,z)
  const fork=[r(-.19,.19),h*.324,r(-.21,.21)]
  b.rod([0,-.38,0],fork,.143,0x76513a,8,.112,TRUNK)
  solid(x,z,.41,.41,y-.34,h*.72,0,true)
  for(let i=0;i<8;i++){
    const a=TAU*i/7+r(-.26,.26)
    const d=i===7?0:r(.177,.286)*h,R=h*r(.186,.247)
    const X=d*sin(a),Z=d*cos(a),Y=h*(i===7?.864:r(.581,.741))
    const elbow=[X*.68,Y*.783,Z*.68],col=tint(green,r(.83,1.22))
    b.rod(fork,elbow,.089,0x805733,6,.053,TRUNK)
    b.rod(elbow,[X,Y,Z],.058,0x76513a,5,.029)
    const point=(u,t,s)=>{
      const v=sin(t),l=cos(t)*s*R
      return [X+sin(u)*l,Y+.88*v*s*R,Z+cos(u)*l]
    }
    const root=b.p.length/3
    for(let k=0;k<=5;k++){
      const t=PI*(k/5-.5)
      for(let j=0;j<10;j++){
        const u=(j+k*.37)*TAU/10
        const n=[sin(u)*cos(t),sin(t),cos(u)*cos(t)]
        const p=point(u,t,k===0||k===5?1:r(.78,1.12))
        b.vertex(p,n,tint(col,(.49+k*.157)*r(.87,1.13)),LEAF,0,.094)
        if(k===0)continue
        const v=root+k*10,w=(j+1)%10
        if(k!==1)b.i.push(v-10+j,v-10+w,v+w)
        if(k!==5)b.i.push(v-10+j,v+w,v+j)
      }
    }
    for(let j=0;j<38;j++){
      const u=j*2.39,t=r(-.87,1.24),p=point(u,t,.85)
      const size=r(.21,.42)*R
      for(const s of [-1,1])leaf(fine,...p,u+s*.466,.105*R,size,r(-.238,.28),tint(col,r(.87,1.57)))
    }
    for(let j=0;j<4;j++){
      const u=a+r(-1.69,1.69),t=r(-1.17,.184)
      const [px,py,pz]=point(u,t,1.03),s=r(.087,.132)
      const c=lemon?0xffdc41:r.pick([0xff9324,0xed7615,0xfba721])
      fine.rod(point(u,t+.27,.83),[px,py,pz],.01,0x6f6329,4)
      fine.rings([[-.95,.27],[-.55,.88],[.29,1],[.84,.56],[1,.09]].map(([v,d])=>
        [py+v*s*(lemon?1.19:1),d*s,d*s,px,pz,tint(c,.93+.19*v)]),c,0,7,true,false)
    }
  }
}

function pot(b,x,z,h,seed){
  const r=rng(seed),col=seed%2?clay:blue,y=height(x,z)
  b.at(x,y,z,0,h)
  b.rings([[-.12,.32],[.1,.38],[.68,.514],[.75,.567],[.845,.567],[.87,.54]],col,STONE,14)
  for(const k of [.611,.77])b.pole(0,k,0,k<.7?.51:.575,.032,cream,14)
  b.pole(0,.866,0,.487,.012,0x59462f,14)
  for(let j=0;j<3;j++)bouquet(b,.237*sin(j*2.09),.902,.237*cos(j*2.09),r(.45,.68),r,j%2?red:pink)
  solid(x,z,h,h,y-.21,1.19*h,0,true)
}

// A low limewashed boundary with a tiled cap. Each course samples the
// ground along its length so even the uphill end is bedded into the slope.
function wall(b,x,z,X,Z,cap=blue){
  const length=hypot(X-x,Z-z),a=atan2(X-x,Z-z),n=Math.ceil(length/1.26)
  const at=t=>[mix(x,X,t),mix(z,Z,t)]
  const base=t=>terrain(...at(t))
  b.at(x,0,z,a)
  for(let i=0;i<n;i++){
    const t=i/n,v=(i+1)/n,y=base(t),Y=base(v)
    for(const [w,lo,hi,col] of [[.155,-.451,.5,cream],[.177,.5,.568,cap],[.186,.568,.627,0xeed6aa]]){
      for(const s of [-1,1])b.quad([s*w,y+lo,t*length],[s*w,Y+lo,v*length],[s*w,Y+hi,v*length],[s*w,y+hi,t*length],col,FACADE)
      if(hi>.6)b.quad([-w,y+hi,t*length],[w,y+hi,t*length],[w,Y+hi,v*length],[-w,Y+hi,v*length],col,STONE)
    }
    const [u,w]=at((t+v)/2)
    solid(u,w,.354,length/n+.006,min(y,Y)-.21,.84+abs(y-Y),a)
  }
  for(const t of [0,1]){
    const h=base(t)
    b.box(0,h+.277,t*length,.469,1.074,.47,cream,FACADE)
    b.box(0,h+.741,t*length,.514,.074,.509,cap)
    b.box(0,h+.851,t*length,.562,.123,.561,0xe1cca4,STONE)
    const [u,w]=at(t)
    solid(u,w,.48,.48,h-.21,1.114,a)
  }
}

function pergola(b,fine){
  const x=470.95,y=plazaY,z=-62.09,r=rng(760)
  b.at(x,y,z);fine.at(x,y,z)
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      const u=s*2.83,v=t*1.979
      b.box(u,1.518,v,.193,3.073,.193,wood,WOOD)
      b.box(u,.238,v,.388,.497,.381,cream,STONE)
      b.box(u,.519,v,.407,.072,.414,blue)
      b.rod([u,2.079,v],[u-s*.777,2.911,v],.072,wood,6)
      b.rod([u,2.079,v],[u,2.911,v-t*.694],.072,wood,6)
      solid(x+u,z+v,.38,.38,y,3.15)
    }
    b.box(0,2.982,s*1.98,6.604,.227,.162,wood,WOOD)
    b.box(s*2.831,2.935,0,.157,.194,4.876,wood,WOOD)
    b.pole(s*2.192,2.32,1.98,.034,.669,iron,6)
    b.pole(s*2.192,2.23,1.98,.127,.266,0xffd686,8,.17,LIGHT)
    b.pole(s*2.192,2.49,1.98,.224,.117,iron,8,.068)
    lamps.push(b.point(s*2.192,2.347,1.98))
  }
  for(let j=-7;j<=7;j++)b.box(j*.438,3.148,0,.134,.178,4.98,wood,WOOD)
  solid(x,z,6.49,4.84,y+2.812,.434)
  // Trailing sprays of bougainvillea over the slats.
  for(const s of [-1,1]){
    vines(fine,2.81*s,2.112,3.43,s,r)
    for(let j=0;j<15;j++){
      const u=2.878*s-j*.306*s,v=1.896*s+.398*sin(j*.46)
      bouquet(fine,u,3.224,v,r(.52,.777),r,j%3?pink:null)
      if(j%4===0)for(let k=0;k<4;k++)bouquet(fine,u,3.217-k*.214,s*2.089,.33-k*.038,r,pink)
    }
  }
  bench(b,x,y,z+1.276,PI)
  pot(b,x-1.855,z+1.28,.783,83)
  pot(b,x+1.855,z+1.28,.86,84)
}

function scrub(b,x,z,s,r){
  const y=terrain(x,z)
  if(roadAt(x,z,7.36)||height(x,z)!==y||overlap(x,y,z,s*.62))return
  b.at(x,y-.053,z,r(0,TAU),s)
  // Sword-like aloe leaves and dry sea grass around small limestone rocks.
  for(let j=0;j<22;j++){
    const t=j/22
    leaf(b,0,0,0,j*2.4,r(.057,.118),r(.56,.93)*(1-t*.76),.14+t*.97,r.pick([0x557c67,0x639978,0x94a868,0x528673]))
  }
  for(let i=0;i<4;i++){
    const a=2.4*i,u=.819*sin(a),v=.819*cos(a)
    const [X,,Z]=b.point(u,0,v),h=(terrain(X,Z)-y)/s
    if(i===2){
      b.oval(u,h+.063,v,.485,.32,.382,0xb7aa91,0)
      continue
    }
    for(let j=0;j<13;j++)leaf(b,u,h,v,j*2.4,.034,r(.12,.382),r(.175,.597),r.pick([0x87953b,0x749235,0xbdb559,0x9d9b40]))
  }
}

export function gardens(world,b,fine){
  pergola(b,fine)
  for(const [x,z,X,Z,c] of [
    [495.05,-12.88,496.41,-5.725],[505.06,-12.8,505.86,-5.62],
    [494.94,-5.864,488.6,-8.664,clay],[506.47,-4.24,517.27,-3.6,clay],
    [520.8,-3.718,528.52,-6.211,clay],[530.33,-7.859,535.96,-14.53],
    [464.553,-42.257,463.95,-50.85],[469.85,-31.79,475.96,-21.04,clay],
    [477.71,-19.073,483.792,-13.331,clay],[467.43,-65.507,476.87,-65.507],
    [467.425,-64.706,467.425,-58.067],[487.76,-65.447,494.83,-61.94,clay],
    [508.59,-54.39,519.01,-50.749],[521.49,-48.677,526.68,-43.264,clay],
    [529.51,-38.927,534.852,-29.326,clay]
  ])wall(b,x,z,X,Z,c)
  for(const [i,[x,z,h]] of [
    [493.08,-9.61,3.61],[508.16,-7.98,4.37],[518.7,-8.3,4.35],[527.9,-9.47,3.92],
    [477.54,-23.59,3.96],[467.7,-45.49,4.32],[467.1,-54.68,3.81],
    [468.88,-69.076,4.11],[474.99,-70.21,4.42],[481.71,-68.07,4.24],
    [469.16,-76.63,3.98],[475.63,-77.39,3.82],[470.63,-84.4,3.564],
    [511.91,-52.25,4.452],[517.69,-49.67,3.774],[529.47,-34.68,3.913],
    [534.94,-27.78,3.95],[534.39,-16.71,3.56]
  ].entries())citrus(b,fine,x,z,h,9063+i*53)
  for(const [i,[x,z,h]] of [
    [493.63,-13.84,.817],[506.06,-13.84,.878],[493.91,-23.43,.88],[506.2,-23.31,.751],
    [484.27,-36.15,.84],[515.543,-35.789,.72],[519.163,-25.843,.852],
    [523.544,-20.47,.764],[478.33,-50.895,.786],[492.109,-43.03,.718],
    [505.009,-44.469,.819],[493.107,-54.274,.75],[475.746,-58.935,.721]
  ].entries())pot(b,x,z,h,976+i)
  const r=rng(94704)
  for(const [x,z,n,s] of [
    [490,-11,5,.8],[510,-5,7,.82],[520,-6,9,.664],[530,-11,6,.84],[480,-19.43,6,.89],
    [470.97,-47.81,5,.84],[466,-61,5,.8],[482.98,-72.19,7,.9],[472,-81,7,1],
    [517.6,-51.32,4,.86],[526.4,-40.86,5,.888],[532.52,-32.846,4,.852],
    [493.44,15.87,6,1],[503.98,18.176,4,.74],[509.42,21.087,8,1.1],
    [515.28,23.36,5,.971],[521.22,19.65,7,1.06],[526.66,23.047,6,.934],
    [536.24,19.84,7,1.024],[503.13,29.56,6,.82],[516.75,33.261,5,1.05],
    [527.53,33.641,6,.974],[542.15,33.65,4,.913]
  ])for(let i=0;i<n;i++)scrub(fine,x+r(-2.39,2.39),z+r(-1.514,1.514),s*r(.61,1.31),r)
}
