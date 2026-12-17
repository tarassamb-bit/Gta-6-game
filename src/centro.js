import {Batch,GLASS,WINDOWS,DISPLAY,STONE,FACADE,LIT,LIGHT,WOOD,PANTILE} from './geo.js'
import {solid} from './world.js'
import {spray} from './city-trees.js'
import {PI,TAU,cos,sin,rng,round} from './math.js'

const ground=4.154,ivory=0xffeed2,limestone=0xe6c79c,brass=0xc58a44,bronze=0x66442d,verdigris=0x2d7770,ink=0x203645
const direction=j=>j*PI/2
function facade(b,x,z,w,d,j){
  const a=direction(j),r=(j%2?w:d)*.5
  return b.at(x+r*sin(a),ground,z+r*cos(a),a)
}

// Cut the fanlight, arch stones and shadowed reveal around the same curve.
function archedBay(b,near,u,bottom,r,h,door){
  const y=bottom+h
  b.face(u,bottom+h*.5,.064,r*2,h,door?0x28555a:0x376073,door?DISPLAY:WINDOWS,2,1)
  const arc=(i,R,v)=>[u+cos(i*PI/12)*R,y+sin(i*PI/12)*R,v]
  for(let i=0;i<12;i++){
    b.tri([u,y,.069],arc(i,r,.069),arc(i+1,r,.069),0x25505b,GLASS)
    b.quad(arc(i,r,.068),arc(i+1,r,.068),arc(i+1,r,.36),arc(i,r,.36),0x947358,STONE)
    b.quad(arc(i,r,.358),arc(i,r+.215,.358),arc(i+1,r+.215,.358),arc(i+1,r,.358),i%2?limestone:ivory,STONE)
    if(i>0&&i%2===0)near.rod([u,y,.104],arc(i,r,.104),.023,brass,4)
  }
  b.box(u,y,.157,r*2,.104,.11,brass)
  b.box(u,y+r+.112,.283,.259,.367,.27,ivory,STONE)
  for(const s of [-1,1]){
    b.box(u+s*(r+.099),bottom+h*.5,.185,.217,h,.372,limestone,STONE)
    near.box(u+s*(r+.091),y,.245,.37,.153,.456,ivory,STONE)
    if(door){
      b.box(u+s*r*.5,y*.5,.176,r-.039,y,.137,0x6a3922,WOOD)
      b.face(u+s*r*.5,y*.58,.251,r-.27,y*.59,0x2a4554,GLASS)
      near.box(u+s*.126,1.255,.312,.061,.61,.069,brass)
    }
  }
  if(door)b.box(u,.059,.265,r*2+.57,.118,.625,ivory,STONE)
  else b.box(u,bottom-.094,.217,r*2+.72,.19,.52,ivory,STONE)
}

// The four clock faces share two hand geometries. Rotate them from the game's
// clock so fast travel and dragging the time slider both stay in sync.
function clockTower(world,b,x,z){
  const center=22.61,hands=[]
  b.at(x,ground,z)
  b.box(0,20.13,0,8.48,10.64,8.48,0xe7a271,FACADE)
  for(const [y,w,h,c] of [[18.75,9.25,.43,ivory],[19.1,8.88,.18,brass],[25.62,8.96,.5,limestone],[26,9.49,.31,ivory],[26.33,9.11,.36,verdigris]])
    b.box(0,y,0,w,h,w,c,STONE)
  const hour=new Batch(),minute=new Batch()
  hour.box(0,.492,0,.175,1.29,.087,ink);minute.box(0,.701,0,.121,1.842,.076,ink)
  const prototypes=[hour.mesh(world.mat,false),minute.mesh(world.mat,false)]
  for(let j=0;j<4;j++){
    const a=direction(j)
    facade(b,x,z,8.48,8.48,j)
    for(const s of [-1,1]){
      b.box(s*3.84,22.352,.158,.643,6.18,.54,ivory,STONE)
      b.box(s*3.84,22.35,.443,.106,5.88,.058,brass)
    }
    for(const [r,v,c,k] of [[2.411,.159,ivory,STONE],[2.256,.246,ink,0],[2.17,.304,brass,0],[2.027,.371,0xffe6aa,LIT]])
      b.rod([0,center,v-.104],[0,center,v],r,c,40,r,k,true)
    for(let i=0;i<12;i++){
      const point=r=>[sin(i*PI/6)*r,center+cos(i*PI/6)*r,.407]
      b.rod(point(i%3?1.671:1.55),point(1.924),i%3?.046:.085,ink,5)
    }
    b.oval(0,center,.599,.187,.187,.102,brass,1,true)
    for(const [i,prototype] of prototypes.entries()){
      const m=prototype.clone()
      m.position.set(...b.point(0,center,.465+i*.08))
      world.scene.add(m)
      hands.push({m,a,period:i?1:12})
    }
  }
  b.at(x,ground,z)
  const rim=[[26.46,4.37],[26.86,4.67],[27.291,4.15],[28.75,3.98],[30.21,3.32],[31.26,2.38],[32.01,1.18]]
  b.rings(rim,verdigris,0,32)
  for(let j=0;j<16;j++){
    const p=([h,r])=>[sin(j*PI/8)*(r+.04),h,cos(j*PI/8)*(r+.04)]
    for(let i=1;i<rim.length;i++)b.rod(p(rim[i-1]),p(rim[i]),.056,0x99ac86,5)
  }
  b.pole(0,31.98,0,1.29,.26,brass,16)
  b.pole(0,32.24,0,.89,1.78,0xffd68b,12,.89,LIT)
  for(let i=0;i<8;i++)b.pole(.93*sin(i*PI/4),32.21,.93*cos(i*PI/4),.088,1.86,verdigris,6)
  b.pole(0,34,0,1.342,1.48,verdigris,16,.22)
  b.pole(0,35.42,0,.112,1.22,brass,8)
  b.oval(0,36.71,0,.2,.2,.2,0xffbf55,1,true,LIGHT)
  solid(x,z,9.5,9.5,ground+15.2,21.8)
  return time=>{for(const {m,a,period} of hands)m.rotation.set(0,a,-TAU*time/period,'YXZ')}
}

export function cityHall(world,b,near,x,z,w,d){
  solid(x,z,w,d,ground-.1,18.97,0,false,true).custom=true
  b.at(x,ground,z)
  b.box(0,7.867,0,w,15.734,d,0xf5b286,FACADE,0xbe6d47)
  b.box(0,2.891,0,w+.047,5.78,d+.047,0xe4c196,STONE)
  for(const [y,t,e,c] of [[.25,.48,.34,0xae8761],[5.49,.28,.84,ivory],[5.8,.22,.59,limestone],[10.78,.23,.63,ivory],[14.93,.16,.63,ivory],[15.35,.412,1.24,limestone],[15.72,.23,1.52,ivory]])
    b.box(0,y,0,w+e,t,d+e,c,STONE)
  for(let j=0;j<4;j++){
    const u=j%2?d:w,v=j%2?w:d,a=direction(j)
    facade(b,x,z,w,d,j);facade(near,x,z,w,d,j)
    for(let i=-2;i<=2;i++){
      const X=i*(u-1.42)/5
      archedBay(b,near,X,.458,1.562,2.58,!i&&j===0)
      archedBay(b,near,X,6.543,1.087,2.129,false)
      b.face(X,12.875,.079,2.303,2.964,0x396474,WINDOWS,2)
      b.box(X,11.38,.211,2.682,.169,.448,ivory,STONE)
      b.box(X,14.427,.194,2.712,.148,.373,ivory,STONE)
      for(const s of [-1,1]){
        near.box(X+s*1.29,12.892,.117,.259,2.87,.203,verdigris,WOOD)
        for(let l=0;l<5;l++)near.box(X+s*1.292,11.83+l*.51,.223,.238,.068,.074,0x24584f)
      }
      if(i!==0||j!==0){
        near.box(X,6.371,.577,3.031,.22,1.156,ivory,STONE)
        near.box(X,7.331,1.029,2.938,.076,.087,bronze)
        for(let k=-6;k<=6;k++)near.box(X+k*.236,6.894,1.029,.033,.85,.047,ink)
      }
    }
    for(const s of [-1,1])for(let i=0;i<12;i++)
      near.box(s*(u/2-.353),.982+i*1.178,.11,i%2?.818:1.037,1.143,.329,ivory,STONE)
    const [sx,,sz]=b.point(0,0,.192)
    solid(sx,sz,u,.39,ground,5.5,a)
    // A terracotta hip roof surrounds the raised clock drum.
    b.quad([-u/2-.678,15.861,.678],[u/2+.678,15.861,.678],[u/2-5,18.869,-5],[-u/2+5,18.869,-5],0xbe542e,PANTILE)
    b.rod([-u/2-.678,15.861,.678],[-u/2+5,18.869,-5],.121,0xd46639,7)
    if(j!==0)continue
    for(const s of [-1,1]){
      b.pole(s*2.235,0,1.634,.367,4.86,ivory,12,.252,STONE)
      b.pole(s*2.235,0,1.634,.46,.54,limestone,12)
      b.pole(s*2.235,4.58,1.634,.432,.421,ivory,12)
      near.box(s*2.235,2.683,1.962,.226,.648,.24,0xffc478,LIGHT)
      solid(x+s*2.235,z+v/2+1.634,.839,.839,ground,5,0,true)
    }
    b.box(0,5.283,1.113,6.471,.91,2.541,verdigris)
    b.box(0,5.814,1.143,6.807,.181,2.769,ivory,STONE)
    world.label(b,0,5.275,2.4,5.61,.71,'CASA CONSISTORIAL',ivory,'thin')
    b.tri([-3.38,5.91,2.498],[3.38,5.91,2.498],[0,6.987,2.498],limestone,STONE)
    for(const s of [-1,1])b.rod([s*3.445,5.927,2.5],[0,7.047,2.5],.119,ivory,6)
    b.oval(0,6.362,2.511,.342,.342,.094,brass,1,true,LIT)
  }
  b.at(x,ground,z)
  b.box(0,18.466,0,w-9.991,.797,d-9.991,0x93492b)
  return clockTower(world,b,x,z+d/2-6.1)
}

// A planted hotel with loggias. Projecting gardens swap sides at each
// setback, exposing sheltered terraces and breaking up the window grid.
export function gardenTower(world,b,near,x,z,w,d,floors,seed){
  const r=rng(seed),warm=x===-105||x===30
  const body=warm?0xffcc9a:0xebedde,trim=warm?0x9a4f36:0x255960,terrace=warm?0xefaa78:0x71a4a0
  const h=5+floors*3.33
  solid(x,z,w,d,ground-.12,h+.82,0,false,true).custom=true
  b.at(x,ground,z)
  b.box(0,2.46,0,w,4.92,d,trim,FACADE)
  for(let j=0;j<4;j++){
    const u=j%2?d:w
    facade(b,x,z,w,d,j);facade(near,x,z,w,d,j)
    b.face(0,2.184,.059,u-.54,4.12,0x356170,DISPLAY,round(u/2.36),1)
    for(let i=-3;i<=3;i++)if(i)b.box(i*(u-.69)/6,2.281,.165,.391,4.56,.441,body,STONE)
    b.box(0,4.482,.343,u+.52,.35,.868,ivory,STONE)
    if(j!==0&&j!==1)continue
    b.box(0,3.49,1.149,9.76,.876,2.66,trim)
    b.box(0,3.019,1.149,9.92,.1,2.74,0xffcc7f,LIT)
    world.label(b,0,3.498,2.494,warm?5.85:4.08,.961,warm?'Hotel Naranjo':'Alameda',ivory,'hand')
    near.face(0,1.51,.196,3.26,3.01,0x33605b,GLASS)
    for(const s of [-1,0,1])near.box(s*1.616,1.51,.232,.097,3.011,.133,brass)
    for(const s of [-1,1]){
      near.box(s*.171,1.371,.34,.058,.826,.07,ivory)
      near.box(s*3.12,2.53,1.563,.681,.09,.67,0xffdc9a,LIT)
      near.pole(s*3.12,2.541,1.563,.099,.49,brass,6)
    }
  }
  for(let f=0;f<floors;f++){
    const y=5+f*3.33,k=Math.floor(f/4),W=w-2.81-.93*k,D=d-2.88-1.27*k
    const garden=f%4===0
    b.at(x,ground,z)
    b.box(0,y+1.651,0,W,3.31,D,body,FACADE)
    b.box(0,y,0,W+3.26,.372,D+3.26,ivory,STONE)
    b.box(0,y-.22,0,W+3.02,.124,D+3.02,trim)
    for(let j=0;j<4;j++){
      const length=j%2?D:W,n=round(length/3.03)
      facade(b,x,z,W,D,j);facade(near,x,z,W,D,j)
      b.face(0,y+1.711,.041,length-.266,2.866,0x347284,WINDOWS,n*2)
      b.box(0,y+.668,1.407,length+2.886,.932,.072,garden?terrace:0x4e848d,garden?FACADE:GLASS)
      b.box(0,y+1.156,1.408,length+2.92,.083,.12,ivory)
      const fin=(k%2?1:-1)*length*.28
      b.box(fin,y+1.712,.78,1.34,3.25,1.728,trim,FACADE)
      for(let m=-1;m<=1;m++)near.box(fin+m*.34,y+1.714,1.692,.094,3.13,.124,body)
      for(let i=0;i<=n;i++)near.box(length*(i/n-.5),y+.651,1.412,.062,1.01,.087,ivory)
      if(!garden)continue
      const u=-fin*.67
      b.box(u,y+.836,1.296,length*.504,1.013,1.022,body,STONE)
      for(let i=-3;i<=3;i++){
        const X=u+i*length*.069
        const hue=r.pick([0x577935,0x698947,0x337044,0x3e7938])
        b.oval(X,y+1.493,1.149,.86,r(.346,.709),.577,hue,0,true)
        for(let m=0;m<3;m++)spray(near,X+r(-.48,.48),y+r(.963,1.824),1.759,1.35,1.86,r(-.72,.72),.16,hue,i+m)
      }
    }
  }
  b.at(x,ground,z)
  const wTop=w-Math.floor((floors-1)/4)*.93,dTop=d-Math.floor((floors-1)/4)*1.27
  b.box(0,h,0,wTop+.41,.51,dTop+.41,ivory)
  b.box(0,h+.367,0,wTop+.28,.226,dTop+.28,terrace)
  b.box(0,h+1.943,0,wTop*.61,3.151,dTop*.598,trim,FACADE)
  b.box(0,h+3.56,0,wTop*.78,.321,dTop*.704,ivory)
  for(let i=-4;i<=4;i++)b.box(i*wTop*.082,h+3.858,0,.215,.366,dTop*.751,bronze,WOOD)
  for(const s of [-1,1]){
    b.box(0,h+.631,s*dTop*.475,wTop-.4,.421,.217,ivory)
    b.box(s*wTop*.475,h+.631,0,.221,.418,dTop-.4,ivory)
    b.face(0,h+2.029,s*(dTop*.299+.02),wTop*.579,2.27,0x356475,WINDOWS,6)
  }
  solid(x,z,wTop*.78,dTop*.75,ground+h,4.15)
}
