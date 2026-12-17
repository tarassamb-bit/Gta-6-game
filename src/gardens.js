import {Batch,STONE,WOOD,LIT,LIGHT,PAVERS,GARDEN,JET,BASIN} from './geo.js'
import {PI,TAU,sin,cos,rng,tint} from './math.js'
import {solid} from './world.js'
import {bench} from './streetlife.js'
import {shadeTree,spray} from './city-trees.js'
import {breakable} from './damage.js'

const ground=4.16,cream=0xffedcb,stone=0xd6b991,gold=0xd69b45,teal=0x197e7e,iron=0x233d40,wood=0x91512e
const petals=[0xf94968,0xff884a,0xffc859,0xd990e5]
const polar=(a,r,y)=>[sin(a)*r,y,cos(a)*r]

function annulus(b,r0,r1,y,col,k=STONE,n=64){
  for(let i=0;i<n;i++){
    const a=TAU*i/n,d=TAU*(i+1)/n
    b.quad(polar(a,r0,y),polar(a,r1,y),polar(d,r1,y),polar(d,r0,y),col,k)
  }
}
function pool(b,r,y,n){
  const pt=a=>{
    const p=polar(a,r,y)
    return b.vertex(p,[0,1,0],0x41bdbd,BASIN,p[0],p[2])
  }
  const center=b.vertex([0,y,0],[0,1,0],0x2a949c,BASIN)
  let last=pt(0)
  for(let i=1;i<=n;i++){
    const next=pt(i*TAU/n)
    b.i.push(center,last,next);last=next
  }
}

// Hammered bronze meridians turn the tip of the fountain into a sun dial
// silhouette. The small gardens use a single glazed finial instead.
function armillary(b,y){
  b.oval(0,y,0,.47,.47,.47,0xffb344,2,true,LIT)
  for(const [a,tilt,r] of [[0,.22,1.22],[PI/2,-.33,1.086],[1.04,1.36,1.31]]){
    const pt=t=>{
      const u=r*cos(t),v=r*sin(t)*sin(tilt)
      return [cos(a)*u+sin(a)*v,y+r*sin(t)*cos(tilt),-sin(a)*u+cos(a)*v]
    }
    for(let i=0;i<36;i++){
      const p=pt(i*TAU/36)
      b.rod(p,pt((i+1)*TAU/36),.054,gold,6,.054,LIT)
      if(i%9===0)b.oval(...p,.095,.095,.095,cream,0,true)
    }
  }
  b.rod([-.45,y-1.42,.09],[.45,y+1.42,-.09],.055,gold,7)
  b.oval(.45,y+1.43,-.09,.113,.113,.113,cream,1,true,LIGHT)
}
function fountain(b,fine,x,z,main){
  b.at(x,ground,z);fine.at(x,ground,z)
  solid(x,z,14,14,ground-.16,.86,0,true)
  solid(x,z,3.54,3.54,ground+.61,main?7.38:4.7,0,true)
  // Recess the water below the limestone lip. The skirt is a continuous
  // band of two-tone ceramic diamonds with a brass reveal at either edge.
  b.pole(0,0,0,7.04,.168,stone,64,6.98,STONE)
  b.pole(0,.154,0,6.861,.376,teal,64)
  for(const y of [.178,.479])b.pole(0,y,0,6.892,.042,gold,64)
  for(let i=0;i<96;i++){
    const t=i*TAU/96
    fine.at(x,ground,z,t)
    fine.quad([-.19,.34,6.862],[0,.205,6.862],[.19,.34,6.862],[0,.475,6.862],i%2?0x80d3c7:cream)
    if(i%2===0)fine.face(0,.34,6.866,.084,.085,gold)
  }
  b.pole(0,.505,0,7,.108,cream,64,7.04,STONE)
  b.rings([[.612,7.04],[.666,7.02],[.69,6.971]],cream,STONE,64,true,false)
  annulus(b,6.47,6.972,.69,cream)
  annulus(b,6.592,6.629,.693,gold,0)
  b.rings([[.613,6.47],[.69,6.47]],stone,STONE,64,true,false)
  pool(b,6.476,.629,64)
  b.rings([[.61,1.91],[.75,1.83],[.86,1.66],[.89,1.47],[1.11,1.29],[1.64,.91],[2.43,.68],[2.56,.91]],cream,STONE,32)
  for(let i=0;i<16;i++){
    const a=i*TAU/16
    b.rod(polar(a,1.22,1.13),polar(a,.745,2.44),.089,stone,6,.053)
  }
  function bowl(y,r){
    b.rings([[y-.91,r*.23],[y-.68,r*.34],[y-.38,r*.74],[y-.27,r*.922],[y-.19,r],[y,r]],cream,STONE,40)
    b.pole(0,y-.213,0,r+.01,.149,teal,40)
    b.pole(0,y-.081,0,r+.047,.058,gold,40)
    pool(b,r*.945,y+.008,40)
  }
  bowl(3.21,2.754)
  b.rings([[3.2,.9],[3.38,.94],[3.59,.66],[4.28,.431],[4.46,.63]],stone,STONE,24)
  b.pole(0,3.39,0,.871,.078,gold,24)
  if(main){
    bowl(5.061,1.54)
    b.pole(0,5.06,0,.54,.31,teal,24,.387)
    b.pole(0,5.36,0,.45,.17,gold,24)
    armillary(b,6.641)
  }else b.oval(0,4.76,0,.602,.626,.602,gold,2,true,LIT)
  const jet=(point,n,thickness)=>{
    for(let i=0;i<n;i++){
      const a=i/n,d=(i+1)/n
      b.rod(point(a),point(d),thickness*(1-a*.22),0x8be4f3,5,thickness*(1-d*.22),JET,false,a,d)
    }
  }
  for(let i=0;i<16;i++){
    const a=TAU*i/16
    b.at(x,ground,z,a)
    b.pole(0,.593,5.846,.104,.172,gold,8,.079)
    b.pole(0,.736,5.846,.062,.047,0xbbfcfe,8,.048,LIGHT)
    jet(t=>[0,.756+(i%2?8.21:11.03)*t*(1-t)-.141*t,5.84-3.56*t],12,.044)
    jet(t=>[0,3.22+.24*t-2.85*t*t,2.57+1.126*t],9,.047)
    if(main&&i%2===0)jet(t=>[0,5.09+.21*t-2.111*t*t,1.39+.682*t],8,.05)
    fine.at(x,ground,z,a)
    for(let j=0;j<4;j++)fine.oval(.15*sin(j*2.4),.668+j*.027,2.266+.133*cos(j*2.4),.089,.079,.081,0xbdeff6,0,true,JET)
  }
}

function lantern(world,b,x,z){
  const start=b.p.length
  b.at(x,ground,z)
  b.rings([[0,.242],[.125,.242],[.17,.179],[.66,.127],[.74,.146],[.8,.082],[3.09,.058],[3.147,.165]],iron,0,8)
  for(const y of [.67,2.94,3.17])b.pole(0,y,0,y<2?.152:.123,.044,gold,8)
  b.pole(0,3.155,0,.196,.087,iron,8,.245)
  b.pole(0,3.243,0,.179,.482,0xffdc92,8,.261,LIGHT)
  for(let i=0;i<4;i++)b.rod(polar(PI*i/2,.196,3.222),polar(PI*i/2,.281,3.749),.024,iron,4)
  b.pole(0,3.719,0,.336,.081,iron,8,.351)
  b.pole(0,3.8,0,.337,.235,iron,8,.058)
  b.oval(0,4.077,0,.079,.111,.079,gold,0,true)
  const light=b.point(0,3.49,0)
  world.gardenLights.push(light)
  const post=solid(x,z,.354,.354,ground,4.13,0,true)
  breakable(b,start,post,[x,ground,z],5,{onBreak(){light.off=true;world.lightsChanged=true}})
}

// Low ground cover, some blossom clusters and trailing branches share the
// street-tree texture. Colour changes across a bed instead of by whole plant.
export function flowers(b,x,y,z,size,color,seed){
  const r=rng(seed*7117+113)
  for(let i=0;i<7;i++){
    const a=i*2.4,d=r(.12,.45)*size,h=r(.28,.5)*size
    const px=x+d*sin(a),pz=z+d*cos(a)
    for(let j=0;j<2;j++)spray(b,px,y+h*.54,pz,size*.751,h*1.7,a+j*1.5,r(-.77,.82),r.pick([0x42743b,0x346440,0x648f38]),i+j)
    if(!color||i%3===2)continue
    spray(b,px,y+h*1.09,pz,size*.416,h*.78,a,.32,tint(color,r(.931,1.21)),i)
    b.oval(px,y+h*1.12,pz,.085*size,.081*size,.083*size,tint(color,1.11),0,true)
  }
}

function arbor(world,b,x,z,a,seed){
  const r=rng(seed)
  b.at(x,ground,z,a)
  b.flat(0,.009,0,12.33,4.0,0xe6cbaa,PAVERS)
  for(const s of [-1,1]){
    for(const u of [-5.4,0,5.4]){
      const v=s*1.375
      b.box(u,.266,v,.616,.53,.616,stone,STONE)
      b.box(u,.55,v,.665,.103,.665,cream,STONE)
      b.pole(u,.591,v,.215,2.453,cream,10,.155,STONE)
      b.pole(u,2.98,v,.214,.15,gold,10)
      b.box(u,3.201,v,.54,.216,.56,cream,STONE)
      const [px,,pz]=b.point(u,0,v)
      solid(px,pz,.63,.63,ground,3.32,a)
      for(const side of [-1,1])if(Math.abs(u+side)<5.4)b.rod([u,2.648,v],[u+side*.86,3.37,v],.082,wood,5)
    }
    b.box(0,3.44,s*1.375,12.41,.295,.221,wood,WOOD)
    if(s>0){
      b.box(0,3.155,1.598,4.681,.649,.163,iron)
      for(const h of [2.858,3.443])b.box(0,h,1.685,4.646,.033,.036,gold)
      world.label(b,0,3.157,1.69,3.96,.437,'PLAZA CENTRAL',cream,'thin')
    }
  }
  for(let j=-10;j<=10;j++){
    const u=j*.59
    b.box(u,3.674,0,.151,.231,3.938,wood,WOOD)
    for(const side of [-1,1]){
      const v=r(.782,1.551)*side
      for(let k=0;k<4;k++){
        const hue=k%2?r.pick([0x4c7d2f,0x316238,0x689143]):r.pick([0xc33367,0xed477c,0xfe86a2])
        spray(b,u+r(-.31,.31),r(3.53,3.91),v+r(-.337,.337),r(.98,1.92),r(.76,1.351),r(-1,1),k%2?1.38:.58,hue,j+k)
      }
      if(r()<.6){
        const len=r(.26,.86)
        for(let k=0;k<3;k++)spray(b,u,3.677-len*.278*k,side*1.805,.87-k*.174,.653,r(-.77,.77),.16,k===1?0x497e39:0xe2417a,k)
      }
    }
  }
  for(const s of [-1,1]){
    const point=t=>[s*t*5.4,3.341-1.61*t*(1-t),-.334]
    for(let i=1;i<=9;i++){
      const p=point(i/9)
      b.rod(point((i-1)/9),p,.015,iron,3)
      b.pole(p[0],p[1]-.111,p[2],.039,.109,iron,5)
      b.oval(p[0],p[1]-.128,p[2],.067,.088,.067,0xffcf79,0,true,LIGHT)
    }
    const [px,,pz]=b.point(2.71*s,0,.86)
    bench(b,px,ground,pz,a+PI)
    b.at(x,ground,z,a)
  }
  solid(x,z,12.29,3.94,ground+3.298,.67,a)
}

export function park(world,x,z,seed){
  world.gardenLights??=[]
  const main=x===-120,r=rng(seed),b=new Batch(),fine=new Batch()
  const lawn=new Batch().at(x,ground,z)
  lawn.flat(0,0,0,60,60,0xe9d5b9,GARDEN)
  const groundMesh=world.add(lawn,false)
  if(world.gardenMat)groundMesh.material=world.gardenMat
  fountain(b,fine,x,z,main)
  for(let j=0;j<4;j++){
    const a=j*PI/2,px=x+sin(a+PI/4)*9.44,pz=z+cos(a+PI/4)*9.44
    bench(fine,px,ground,pz,a+PI*1.25)
    b.at(x,ground,z,a)
    for(const s of [-1,1]){
      const [lx,,lz]=b.point(s*3.54,0,10.391)
      lantern(world,fine,lx,lz)
      const [bx,,bz]=b.point(s*11.4,0,19.36)
      bench(fine,bx,ground,bz,a)
      if(main&&j%2===0){
        const [u,,v]=b.point(s*12.01,0,26.747)
        arbor(world,fine,u,v,a,seed*71+j*5+s)
      }
    }
    // Each quadrant has a planted island and two trees framing the path.
    const [bx,,bz]=b.point(11.25,0,11.25)
    b.at(bx,ground,bz)
    b.pole(0,0,0,3.272,.281,stone,32,3.3,STONE)
    b.pole(0,.274,0,3.374,.107,cream,32,3.374,STONE)
    b.pole(0,.361,0,3.098,.041,0x543b24,32)
    solid(bx,bz,6.73,6.73,ground,.391,0,true)
    fine.at(bx,ground,bz)
    for(let i=0;i<18;i++)flowers(fine,...polar(i*TAU/18,2.475,.388),1.01,petals[(j+(i%4===0?1:0))%4],seed*79+j*18+i)
    shadeTree(b,bx,ground+.37,bz,r(7.8,9.3),seed*47+j,main&&j%2===0)
    solid(bx,bz,.63,.63,ground,5.1,0,true)
    for(const [u,v] of [[5.47,15.77],[16.77,6.21],[24.78,24.78],[27.36,7.62],[27.26,16.81]]){
      if(main&&j%2===1&&u>26)continue // Keep the pergolas and seats clear.
      const [tx,,tz]=b.at(x,ground,z,a).point(u,0,v)
      shadeTree(b,tx,ground,tz,r(6.23,9.38),seed*37+j*17+Math.floor(u+v),v===24.78)
      solid(tx,tz,.54,.54,ground,5.4,0,true)
    }
    b.at(x,ground,z,a)
    for(const s of [-1,1]){
      const [u,,v]=b.point(s*4.29,0,25.9)
      lantern(world,fine,u,v)
      fine.at(x,ground,z,a)
      for(let i=0;i<7;i++){
        const px=s*(3.92+.19*cos(i)),pz=12.02+i*1.028
        flowers(fine,px,0,pz,1.19,i%3===0?cream:petals[(j+1)%4],seed*531+j*36+i+s)
      }
    }
  }
  world.addDetail(b,x,z,530)
  world.addDetail(fine,x,z,133)
}
