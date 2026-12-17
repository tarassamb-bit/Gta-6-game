import {portico,brisaLobby,cascade} from './oceanfront.js'
import {Batch,GLASS,WINDOWS,DISPLAY,WOOD,LIT,CHROME,LIGHT,FACADE,BRICK,PAVE,TRUNK} from './geo.js'
import {solid} from './world.js'
import {PI,TAU,sin,cos,min,max,rng,tint,round,mix} from './math.js'
import {shrub} from './nature.js'

const ivory=0xffeed4,white=0xf5f2e7,cream=0xeccba3,iron=0x304353,brass=0xc79342
const teal=0x127c82,wood=0x9b5934,red=0xe0483c,aqua=0x87d9cd,glass=0x306679
const pavement=4.154
function footprint(x,z,w,d,h,round=false){
  const o=solid(x,z,w,d,3.8,h+.35,0,round,true)
  o.custom=true
}
function prop(b,x,z,w,d,h,y=0,cylinder=false){
  const [u,v,t]=b.point(x,y,z)
  solid(u,t,w,d,v,h,Math.atan2(b.s,b.co),cylinder)
}
function planter(b,x,z,seed){
  b.rings([[0,.32,.32,x,z],[.64,.49,.49,x,z],[.75,.48,.48,x,z]],ivory,0,10)
  b.pole(x,.724,z,.442,.048,0x684a39,10)
  shrub(b,x,.782,z,.617,.841,seed,true)
  prop(b,x,z,1,1,1.4,0,true)
}
function doors(b,x,z,w,c=brass){
  b.face(x,1.59,z,w,3.18,0x173a51,DISPLAY,2)
  for(const s of [-1,1]){
    b.box(x+s*w/2,1.62,z+.066,.14,3.24,.148,c)
    b.box(x+s*.164,1.26,z+.14,.042,.82,.055,ivory)
  }
  b.box(x,1.6,z+.051,.083,3.2,.085,c)
  b.box(x,2.66,z+.053,w,.106,.08,c)
  b.box(x,.076,z+.056,w,.154,.118,c)
}
// Ocean Drive's rounded corner hotel. Sweep the storefront, windows and
// brass balcony bands along the same radius so the bays line up vertically.
export function brisa(world,b,near,x,z,hue=0xffab90){
  const w=25.8,d=17.6,r=5.28,x0=x+w*.5-r,z0=z+d*.5-r
  const floors=6,h=floors*3.21+4.4
  b.at(x0,pavement,z0)
  b.box((r-w)*.5,h*.5,r-d*.5,w-r,h,d,hue,FACADE,tint(hue,.78))
  b.box(r*.5,(h+3.16)*.5,(r-d)*.5,r,h-3.16,d-r,hue,FACADE)
  footprint(x0+(r-w)*.5,z,w-r,d,h)
  footprint(x0+r*.5,z0+(r-d)*.5,r,d-r,h)
  footprint(x0,z0,r*2,r*2,h,true)
  const pt=(i,R,y)=>[sin(PI*i/24)*R,y,cos(PI*i/24)*R]
  function sweep(y,dy,R,c,k=0,end=true){
    for(let i=0;i<12;i++){
      b.quad(pt(i,R,y),pt(i+1,R,y),pt(i+1,R,y+dy),pt(i,R,y+dy),c,k)
      if(!end)continue
      b.tri([0,y+dy,0],pt(i,R,y+dy),pt(i+1,R,y+dy),c)
      b.tri([0,y,0],pt(i+1,R,y),pt(i,R,y),tint(c,.73))
    }
  }
  brisaLobby(world,near,x+w/2,z-r/2,r,pt)
  sweep(0,.331,r+.065,0x183a38)
  sweep(3.14,.55,r+.68,0x153d3c)
  sweep(3.31,.047,r+.712,0xffcf78,LIT)
  sweep(3.74,.56,r+.23,ivory)
  sweep(4.29,h-4.29,r,hue)
  for(let i=0;i<floors;i++){
    const y=4.4+i*3.21
    sweep(y,.236,r+.83,white)
    sweep(y+.25,.091,r+.72,teal,0,false)
    sweep(y+.562,2.09,r+.024,glass,GLASS,false)
    sweep(y+.89,.21,r+.724,ivory,0,false)
    sweep(y+1.23,.079,r+.724,ivory,0,false)
    for(let j=0;j<=12;j+=2){
      b.rod(pt(j,r+.05,y+.56),pt(j,r+.05,y+2.67),.067,ivory,5)
      b.rod(pt(j,r+.71,y+.21),pt(j,r+.71,y+1.25),.037,white,5)
    }
  }
  sweep(h,.47,r+.86,white)
  sweep(h+.47,.56,r+.36,teal)
  sweep(h+1.03,.22,r+.71,ivory)
  for(let i=0;i<=12;i+=2)b.rod(pt(i,r+.053,.1),pt(i,r+.053,3.14),.089,brass,6)
  for(const j of [0,1,2,3]){
    const a=PI*j/2,len=(j%2?d:w)-(j<2?r:0)
    const px=x+sin(a)*w/2-(j===0?r/2:0),pz=z+cos(a)*d/2-(j===1?r/2:0)
    b.at(px,pavement,pz,a);near.at(px,pavement,pz,a)
    if(j!==1)b.face(0,1.84,.041,len,3.64,glass,DISPLAY,round(len/2),1)
    b.box(0,.156,.09,len,.313,.18,0x193e39)
    b.box(0,3.38,.26,len,.47,.77,0x153d3c)
    b.box(0,3.38,.675,len,.098,.074,0xffcc79,LIT)
    b.box(0,3.99,.133,len,.56,.31,ivory)
    for(let i=0;i<floors;i++){
      const y=4.4+i*3.21,n=round(len/3.2)
      b.box(0,y+.116,.246,len,.236,1.14,white)
      b.face(0,y+1.611,.039,len-.3,2.091,glass,WINDOWS,n*2)
      b.box(0,y+1.004,.651,len,.211,.119,ivory)
      b.box(0,y+1.265,.651,len,.079,.119,ivory)
      for(let k=0;k<=n;k++){
        const X=(k/n-.5)*len
        b.box(X,y+1.68,.084,.395,2.918,.223,hue)
        near.box(X,y+.733,.652,.095,1.02,.101,white)
      }
    }
    for(let k=0;k<=round(len/2);k++)near.box(len*(k/round(len/2)-.5),1.661,.092,.091,3.27,.169,brass)
    b.box(0,h+.25,.25,len+.04,.46,1.17,white)
    b.box(0,h+.756,.085,len,.53,.515,teal)
    b.box(0,h+1.13,.205,len,.22,.92,ivory)
    if(j===0){
      b.box(-1.3,1.95,.229,9.7,3.87,.119,teal)
      world.label(b,-1.3,1.92,.309,7.87,2.21,'Brisa',ivory,'script')
    }
    if(j!==1)continue
    portico(world,near,px,pz)
    for(let i=0;i<5;i++){
      const y=4.4+i*3.21
      for(const s of [-1,1]){
        const X=s*(i%2===0?4.37:2.33)
        near.box(X,y+.846,.665,2.77,.441,.438,ivory,FACADE)
        cascade(near,X,y+1.123,.932,2.7,i*7654+s+8711,0xc93262)
      }
    }
    for(let t=0;t<3;t++){
      const u=-.27+t*.54
      b.box(u,14.01,.621,.33,19.24-1.6*t,1.19,ivory)
      b.box(u,14.01,1.241,.106,19.03-1.6*t,.089,teal)
    }
    const sign=b.point(.086,11.31,1.75)
    for(const s of [-1,1]){
      b.at(...sign,a+s*PI/2)
      b.box(0,0,0,1.918,11.6,.814,0x8c322a)
      for(const end of [-1,1])b.box(end*.954,0,.418,.109,11.72,.167,0xffd99d,LIT)
      for(let j=0;j<21;j++)for(const p of [-1,1])b.oval(p*.794,5.336-.535*j,.438,.039,.039,.039,0xffd987,0,true,LIGHT)
      for(let i=0;i<5;i++)world.label(b,0,4.24-i*2.104,.451,1.28,1.951,'HOTEL'[i],0xffedb6)
    }
  }
  b.at(x,pavement+h,z)
  b.box(-4,1.32,-1,10.43,2.54,8.87,hue)
  b.box(-4,2.64,-1,11.18,.24,9.51,ivory)
  for(let i=0;i<3;i++)b.pole(-6+i*2.17,2.66,1,.85,1.03,iron,10)
}

// A low, timber-fronted surf shop with hand-shaped boards on display.
export function surfShop(world,b,t,x,z,market=false){
  const width=market?18:14,depth=market?19:20,c=market?0xe7be77:0x5bc3ba
  const a=PI/2,X=x+depth/2
  b.at(X,pavement,z,a);t.at(X,pavement,z,a)
  footprint(x,z,depth,width,5.5)
  // Window sills along the sides and the display ledge at the front.
  for(const s of [-1,1])solid(x,z+s*(width/2+.22),depth,.44,pavement,1.1)
  solid(X+.2,z,.4,width-.7,pavement,1.1)
  b.box(0,2.64,-depth/2,width,5.28,depth,c,FACADE)
  for(const s of [-1,1]){
    const x0=s*(width*.5+.71)
    b.quad([x0,5.19,.67],[x0,5.19,-depth-.67],[0,7.77,-depth-.67],[0,7.77,.67],0xb44431)
    for(const v of [.082,-depth-.086])b.tri([0,5.1,v],[x0,5.1,v],[0,7.74,v],c)
    for(let j=0;j<20;j++){
      const k=(j+.5)/20
      t.rod([x0*k,7.77-k*2.58,.71],[x0*k,7.77-k*2.58,-depth-.68],.061,j%3?0xd85f3e:0xcb5a34,4)
    }
    b.rod([0,7.78,.71],[x0,5.2,.71],.152,ivory,6)
    b.box(s*width*.5,2.59,-depth/2,.27,5.19,depth+.44,ivory)
    for(let i=0;i<4;i++){
      b.at(x+8-i*4.84,pavement,z+s*width*.5,s>0?0:PI)
      b.face(0,2.23,.156,3.49,2.58,glass,WINDOWS,3,2)
      b.box(0,3.67,.218,3.86,.18,.911,ivory)
      b.box(0,.88,.18,3.92,.197,.49,wood)
    }
    b.at(X,pavement,z,a)
  }
  b.face(0,1.97,.148,width-.87,3.31,glass,DISPLAY,7)
  b.box(0,.39,.19,width-.71,.78,.32,wood,WOOD)
  b.box(0,3.927,1.484,width+1,.276,3.693,wood)
  b.box(0,3.63,3.176,width+1,.491,.24,ivory)
  b.box(0,4.93,.836,10.81,1.72,.49,market?0x924637:teal)
  world.label(b,0,4.93,1.093,9.36,1.372,market?'MERCADO':'SUNSET SURF',ivory)
  doors(t,0,.392,2.76)
  for(const s of [-1,1]){
    t.box(s*(width/2-.43),1.869,2.94,.229,3.79,.241,wood)
    prop(t,s*(width/2-.43),2.94,.24,.25,3.82)
    t.rod([s*(width/2-.43),2.68,2.94],[s*(width/2-1.59),3.83,2.94],.1,wood,5)
    planter(t,s*(width/2-.49),1.31,1301+s)
  }
  for(let i=0;i<6;i++)t.box(2.06+i*.692,1.96,.21,.103,3.68,.147,ivory)
  for(let i=0;i<4;i++){
    const u=i*.949-5.77
    if(market){
      t.box(u,.456,1.55,.91,.89,1.18,wood,WOOD)
      for(let j=0;j<10;j++)t.oval(u+(j%3-1)*.233,.97,1.12+Math.floor(j/3)*.255,.14,.15,.149,[red,0x9fc144,0xffa524,0xffcc50][i],0,true)
    }else{
      const h=1.38+.236*sin(i*1.67)
      t.oval(u,h,.95,.415,h,.105,[0xffd337,red,ivory,0x185b74][i],2,true)
      t.box(u,h,1.042,.051,h*1.79,.046,i===2?teal:ivory)
      for(let j=0;j<3;j++)t.box(u,h-.4+j*.117,1.043,.72,.061,.034,i===2?red:ivory)
    }
  }
  prop(t,-4.32,market?1.49:.939,3.923,market?1.21:.291,market?1.16:2.81)
  for(const s of [-1,1]){
    const X=s*2.86
    t.box(X,3.222,2.6,.27,.325,.28,0xffdc92,LIGHT)
    t.pole(X,3.37,2.6,.253,.3,iron,9,.059)
    t.pole(X,3.65,2.6,.03,.29,iron,6)
  }
}

// A glazed elliptical tower and a faceted sail with a diagonal crown.
// Each has its own street-level lobby built into a rectangular podium.
export function highrise(world,b,t,x,z,w,d,floors,sail=false){
  const h=floors*3.59+6.6,c=sail?0x3c7589:0x327f86
  const base=sail?iron:0xefe8d7,edge=sail?white:0x6bb4ae
  footprint(x,z,w,d,h+(sail?11.2:1.9))
  if(!sail)solid(x,z,12.58,12.58,pavement+h,10,0,true)
  b.at(x,pavement,z)
  b.box(0,3.3,0,w,6.6,d,base,FACADE)
  b.box(0,6.68,0,w+.8,.39,d+.8,edge)
  for(let i=0;i<4;i++){
    const a=PI*i/2,u=i%2?d:w,v=i%2?w:d
    const px=x+sin(a)*v*.5,pz=z+cos(a)*v*.5
    b.at(px,pavement,pz,a);t.at(px,pavement,pz,a)
    b.face(0,2.733,.058,u-.8,4.981,c,WINDOWS,round(u/2.5),2)
    for(let k=0;k<8;k++)b.box((k/7-.5)*(u-.49),2.71,.23,.33,5.3,.476,base)
    if(i===2||i===3)continue
    doors(t,0,.54,3.99,iron)
    b.box(0,3.926,.98,9.23,1.281,2.69,base)
    b.box(0,3.24,1,9.51,.163,2.78,edge,LIT)
    world.label(b,0,3.937,2.344,6.8,.911,sail?'VELA   FINANCE':'ÁGORA',sail?ivory:teal,'thin')
    for(const s of [-1,1])planter(t,s*4.92,1,2433+i+s)
  }
  b.at(x,pavement,z)
  if(!sail){
    const n=28,pt=(i,h,e=0)=>[sin(TAU*i/n)*(w/2-.55+e),h,cos(TAU*i/n)*(d/2-.55+e)]
    for(let i=0;i<n;i++){
      const p=pt(i,6.8),q=pt(i+1,6.8)
      b.quad(p,q,pt(i+1,h),pt(i,h),c,WINDOWS,2,floors)
      if(i%4===0)b.rod(p,pt(i,h+2.06),.174,white,5)
      for(let j=0;j<=floors;j++){
        const level=6.9+3.59*j
        b.quad(pt(i,level,.191),pt(i+1,level,.191),pt(i+1,level+.278,.191),pt(i,level+.278,.191),j%5===0?ivory:edge)
      }
      b.quad(pt(i,h,.17),pt(i+1,h,.17),pt(i+1,h+1.53,.17),pt(i,h+1.53,.17),white)
      b.quad(pt(i,h+1.52,.17),pt(i+1,h+1.52,.17),pt(i+1,h+1.935,.17),pt(i,h+1.935,.17),0x6effeb,LIGHT)
      b.tri([0,h+1.66,0],pt(i,h+1.66,.14),pt(i+1,h+1.66,.14),iron)
    }
    b.pole(0,h+1.7,0,6.13,3.83,c,20)
    b.pole(0,h+5.51,0,6.27,.47,white,20)
    for(const s of [-1,1])b.pole(4*s,h+5.99,0,.176,4,iron)
    return
  }
  const corner=(u,v,k,e=0)=>[u*(w*.5-.53-k*3.4+e),6.79+(h-6.79)*k+k*(u-v)*5.45,v*(d*.5-.51-k*1.83+e)]
  const ring=[[-1,1],[1,1],[1,-1],[-1,-1]]
  const cap=corner(-1,1,1)
  for(let i=0;i<4;i++){
    const A=ring[i],B=ring[(i+1)%4]
    const a=corner(...A,0),q=corner(...B,0),p=corner(...A,1),v=corner(...B,1)
    b.quad(a,q,v,p,c,WINDOWS,13,floors)
    b.tri(cap,p,v,iron)
    b.rod(a,p,.354,white,6)
    b.rod(p,v,.323,0xffd69a,6,.323,LIT)
    for(let j=0;j<6;j++){
      const u=corner(...A,j/6,.14),r=corner(...B,j/6,.14)
      const U=corner(...A,(j+1)/6,.14),R=corner(...B,(j+1)/6,.14)
      b.rod(j%2?u:r,j%2?R:U,.224,ivory,5)
      b.rod(U,R,.14,white,5)
    }
  }
  const peak=corner(1,-1,1)
  solid(x+peak[0],z+peak[2],.44,.44,pavement+peak[1],8.6,0,true)
  b.pole(...peak,.128,8,iron)
  b.pole(peak[0],peak[1]+8,peak[2],.247,.58,red,8,.192,LIGHT)
}

export function crown(world,b,t,x,z,w,d){
  const stone=0xe6c79c,trim=0x304355,windows=0x466678
  let y=0
  for(const [W,D,levels] of [[w,d,3],[w-3,d-3,11],[w-6,d-6,7],[w-11,d-11,4],[8,8,2]]){
    const h=levels*3.51
    b.at(x,pavement,z)
    b.box(0,y+h*.5,0,W,h,D,stone,FACADE,tint(stone,.71))
    b.box(0,y+h,0,W+.66,.62,D+.66,ivory)
    b.box(0,y+h-.7,0,W+.43,.19,D+.43,brass)
    for(let j=0;j<4;j++){
      const a=PI*j/2,u=j%2?D:W,v=j%2?W:D
      b.at(x+sin(a)*v*.5,pavement,z+cos(a)*v*.5,a)
      const n=round(u/2.36),span=(u-1.11)/n
      b.face(0,y+h/2,.05,u-1.46,h-1.63,windows,WINDOWS,n,levels)
      for(let i=0;i<=n;i++){
        const k=(i-n/2)*span
        b.box(k,y+h/2,.154,.593,h,.523,stone)
        b.box(k,y+h/2,.427,.207,h,.049,ivory)
        b.box(k,y+h+.35,.15,.4,.82,.22,brass)
      }
      if(y)continue
      t.at(b.x,pavement,b.z,a)
      b.box(0,3.127,.582,7.63,6.27,1.15,trim)
      doors(t,0,1.201,4.24)
      b.box(0,4.008,1.492,8.116,1.258,2.135,brass)
      world.label(b,0,4.006,2.57,6.11,.947,'GRAN   ORO',ivory,'thin')
      prop(b,0,.582,7.63,1.15,6.27)
      for(const s of [-1,1]){
        t.pole(s*3.54,.02,1.42,.27,3.66,stone,10)
        prop(t,s*3.54,1.42,.52,.52,3.71,0,true)
        t.box(s*3.54,2.43,1.69,.176,.96,.167,0xffd291,LIGHT)
      }
    }
    y+=h
  }
  footprint(x,z,w,d,y)
  solid(x,z,9.7,9.7,pavement+y,18,0,true)
  b.at(x,pavement+y,z)
  b.pole(0,0,0,4.84,5.81,brass,8,1.53,CHROME)
  b.pole(0,5.8,0,1.68,1.21,ivory,8)
  b.pole(0,7,0,.48,10.21,brass,10,.126)
  b.pole(0,17.2,0,.26,.75,0xff4232,8,.21,LIGHT)
}

export function terraces(world,b,t,x,z,w,d,n,seed){
  const r=rng(seed),warm=seed%2===0
  const c=warm?0xffdb9e:0xf5ebda,accent=warm?wood:0x558580
  footprint(x,z,w,d,n*3.5+5)
  b.at(x,pavement,z)
  b.box(0,2,0,w,4,d,c,FACADE)
  for(const s of [-1,1]){
    const a=PI/2*s
    b.at(x+w*.5*s,pavement,z,a);t.at(b.x,b.y,b.z,a)
    b.face(0,1.86,.048,d-.4,3.44,glass,DISPLAY,round(d/2))
    for(let i=-1;i<=1;i++)b.box(i*(d*.5-.5),1.96,.14,.399,4,.512,accent)
    doors(t,0,.49,3.38)
    b.box(0,3.49,.645,9.8,.466,1.55,accent)
    world.label(b,0,3.57,1.433,6.46,.473,warm?'JARDÍN':'CASA MAR',ivory,'thin')
    for(const i of [-1,1])planter(t,3.183*i,.764,seed+i)
  }
  for(let i=0;i<n;i++){
    const y=4+i*3.5,delta=Math.floor(i/2)*2.87
    const W=w-delta,D=d-1.4-(i%2)*2.34,X=x-delta/2
    b.at(X,pavement,z)
    b.box(0,y+1.75,0,W,3.49,D,c,FACADE)
    b.box(0,y,0,W+2.94,.39,D+2.83,white)
    for(let j=0;j<4;j++){
      const a=PI*j/2,u=j%2?D:W,v=j%2?W:D
      b.at(X+sin(a)*v/2,pavement,z+cos(a)*v/2,a)
      b.face(0,y+1.77,.066,u-.76,2.99,glass,WINDOWS,round(u/1.53),1)
      if(j===0||j===1){
        b.box(0,y+.668,1.383,u+2.633,.91,.086,0x458995,GLASS)
        b.box(0,y+1.171,1.388,u+2.746,.11,.14,white)
        b.box(-u*.317,y+1.83,.24,2.011,3.62,.76,accent)
        t.at(b.x,b.y,b.z,a)
        for(let l=0;l<7;l++)t.box(-u*.317-.89+l*.295,y+1.83,.646,.077,3.34,.138,wood)
        for(let l=0;l<=6;l++)t.box((u+2.58)*(l/6-.5),y+.689,1.383,.064,.973,.13,white)
        if(r()>.24){
          const X=r(-.2,.35)*u
          b.box(X,y+.484,1.048,3.62,.817,.76,cream)
          for(let m=-1;m<=1;m++)b.oval(X+m*1.09,y+1.11,.957,.784,r(.45,1.2),.612,r.pick([0x397d4a,0x618f38,0x5c873e]),0,true)
        }
      }
    }
    if(i===n-1){
      b.at(X,pavement,z)
      b.box(0,y+3.57,0,W+1.65,.537,D+1.22,white)
      for(let k=0;k<6;k++)b.box(-3.92+k*1.5,y+5.843,0,.213,.282,D*.78,wood)
      for(const s of [-1,1]){
        b.box(0,y+5.593,D*s*.351,8.717,.323,.32,wood)
        for(const v of [-1,1])b.box(v*3.828,y+4.681,D*s*.351,.231,1.88,.227,wood)
      }
    }
  }
}
