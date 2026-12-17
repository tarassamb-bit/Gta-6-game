import {STONE,WOOD,LIGHT,LEAF} from './geo.js'
import {solid} from './world.js'
import {PI,TAU,sin,cos,rng,mix,tint} from './math.js'
import {parasol} from './promenade.js'
import {lamps} from './streetlife.js'
import {plazaY as y} from './cape-layout.js'

const white=0xfff5dc,blue=0x185987,teal=0x137b7b,ink=0x213d48,red=0xc84a35,wood=0x905837,gold=0xe6b155,stone=0xcdbb9a

export function harbourMarket(world,b,fine){
  fishStall(world,b,fine)
  terrace(world,b,fine)
  launch(world,b,fine)
}

// The striped canvas dips between its battens and ends in a scalloped skirt.
function awning(b,w,z0,z1,h,drop,col){
  const count=2*Math.round(w/.85),width=w/count
  for(let i=0;i<count;i++){
    const u=i*width-w/2,c=i%2?white:col
    for(let j=0;j<4;j++){
      const point=(k,t,dy=0)=>[u+width*k,mix(h,h-drop,t)-.044*sin(PI*k)+dy,mix(z0,z1,t)]
      const a=j/4,d=(j+1)/4
      b.quad(point(a,0),point(a,1),point(d,1),point(d,0),c,26)
      b.quad(point(a,1),point(a,1,-.161-.095*sin(PI*a)),point(d,1,-.161-.095*sin(PI*d)),point(d,1),c)
    }
  }
  b.rod([-w/2,h-drop-.061,z1-.06],[w/2,h-drop-.061,z1-.06],.043,wood,6)
}

function fishStall(world,b,fine){
  const x=487.7,z=-33.12
  b.at(x,y,z,PI/2);fine.at(x,y,z,PI/2)
  for(const s of [-1,1])for(const t of [-1,1]){
    b.box(s*2.35,1.32,t*.99,.129,2.64,.129,wood,WOOD)
    b.box(s*2.35,.116,t*.99,.172,.23,.172,ink)
    b.rod([s*2.35,2.23,t*.99],[s*1.84,2.71,t*.99],.058,wood,6)
    const [X,,Z]=b.point(s*2.35,0,t*.99)
    solid(X,Z,.154,.154,y,2.74)
  }
  for(const a of [PI/2,-PI/2]){
    b.at(x,y,z,a)
    awning(b,5.55,0,1.49,3.45,.746,teal)
  }
  b.at(x,y,z,PI/2)
  b.box(0,3.419,0,5.67,.106,.183,wood)
  b.box(0,3.05,1.51,3.06,.665,.125,ink)
  b.face(0,3.05,1.585,2.97,.585,teal)
  world.label(b,0,3.087,1.595,2.44,.532,'La Lonja',white,'hand')
  for(const s of [-1,1]){
    b.rod([s*1.234,3.08,.424],[s*1.234,3.08,1.489],.044,wood,5)
    b.pole(s*1.995,2.259,1.011,.023,.437,ink,6)
    b.oval(s*1.995,2.221,1.011,.112,.129,.112,0xffcb76,1,true,LIGHT)
    lamps.push(b.point(s*1.995,2.22,1.011))
  }
  // Crushed ice and three shallow, tilted cedar trays. Each fish has a
  // dark back, silver belly, tail fin, and a small black eye.
  b.box(0,.438,.68,4.59,.861,.994,0x71412b,WOOD)
  b.box(0,.887,.68,4.735,.095,1.095,white,STONE)
  for(let j=0;j<6;j++)b.box(0,.083+.139*j,1.19,4.533,.116,.039,tint(wood,j%2?1.12:1),WOOD)
  const r=rng(8812)
  for(let k=-1;k<=1;k++){
    const u=k*1.506
    b.box(u,.973,.681,1.434,.097,.996,0xd5e2e2)
    for(const s of [-1,1]){
      b.box(u+s*.707,1.042,.681,.043,.206,1,0xc58249,WOOD)
      b.box(u,1.042,.681+s*.49,1.45,.206,.047,0xbc7544,WOOD)
    }
    for(let i=0;i<32;i++)fine.oval(u+r(-.6,.6),1.032,r(.255,1.11),.063,.041,.067,r.pick([0xedf7fa,0xb0cbdf,0xe3f4fd]),0,true)
    const count=k===1?4:6
    for(let j=0;j<count;j++){
      const px=u+1.289*((j+.5)/count-.5),pz=.698+r(-.057,.05)
      const col=[0x3e7087,0xb95639,0x327e80][k+1],scale=k===1?1.17:.96
      fine.oval(px,1.097,pz,.094*scale,.087,.266*scale,0xd4e1dc,1,true)
      fine.oval(px,1.136,pz,.088*scale,.061,.235*scale,col,1,true)
      for(const s of [-1,1]){
        fine.tri([px,1.102,pz-.18],[px+s*.094,1.13,pz-.376],[px,1.107,pz-.331],col)
        fine.oval(px+s*.049,1.139,pz+.183*scale,.017,.017,.015,ink,0,true)
      }
    }
    b.box(u,.639,1.24,.963,.297,.048,0x193737)
    world.label(fine,u,.648,1.275,.834,.203,['Sardina','Salmonete','Caballa'][k+1],white,'thin')
  }
  solid(x+.68,z,4.7,1.095,y,1.159,PI/2)
  world.patches.push([x+.7,z,5.29,1.8,PI/2,.44])
}

function terrace(world,b,fine){
  const x=516.5,z=-31
  b.at(x,y,z,-PI/2)
  awning(b,8.17,.09,3.4,3.29,.657,blue)
  for(const s of [-1,1]){
    b.rod([s*3.93,2.073,.1],[s*3.93,2.662,3.39],.044,ink,6)
    b.pole(s*3.45,0,3.19,.054,2.69,ink)
    b.pole(s*3.45,0,3.19,.111,.152,gold)
    solid(x-3.19,z+s*3.45,.193,.193,y,2.75,0,true)
    b.rod([s*1.54,2.621,3.336],[s*1.54,3.18,3.336],.016,ink,6)
  }
  b.box(0,3.136,3.375,4.482,.819,.119,gold)
  b.face(0,3.136,3.449,4.389,.73,0x174664)
  world.label(b,0,3.16,3.466,3.766,.673,'Café Salina',white,'hand')
  for(const u of [-2.64,0,2.64]){
    b.pole(u,2.321,2.083,.022,.591,wood)
    b.pole(u,2.258,2.083,.229,.211,0xc78042,12,.092)
    b.oval(u,2.222,2.083,.116,.105,.116,0xffdc91,1,true,LIGHT)
    lamps.push(b.point(u,2.209,2.083))
  }
  for(const [i,[tx,tz,angle]] of [[509.39,-35.28,.34],[509.54,-30.83,-.35],[509.24,-26.44,.22]].entries()){
    parasol(b,tx,tz,2.56,1.891,i===1?teal:blue,angle,y)
    fine.at(tx,y,tz,angle)
    fine.pole(0,.116,0,.08,.718,ink,9)
    fine.pole(0,.792,0,.594,.061,wood,32,.594,WOOD)
    fine.pole(0,.851,0,.575,.012,white,32,.575,STONE)
    for(const s of [-1,1]){
      const u=s*.982
      for(const t of [-1,1])for(const v of [-1,1])fine.rod([u+.204*t,0,v*.206],[u+.18*t,.464,v*.179],.025,ink,6)
      fine.box(u,.459,0,.499,.061,.47,0xcf8947,WOOD)
      for(const t of [-1,1])fine.rod([u+s*.177,.448,.191*t],[u+s*.275,.937,t*.204],.028,ink,6)
      for(let j=0;j<3;j++)fine.box(u+s*(.241+j*.021),.732+j*.092,0,.045,.072,.479,wood,WOOD)
      fine.pole(s*.349,.862,-.142,.123,.02,white,12)
      fine.pole(s*.349,.881,-.142,.064,.096,i===2?teal:blue,12,.078)
      fine.pole(s*.349,.977,-.142,.063,.003,0x4e2f1e,12)
      fine.box(s*.274,.871,.167,.174,.017,.202,0x78b5c5)
    }
    solid(tx,tz,2.471,1.08,y,.97,angle)
    world.patches.push([tx,tz,2.875,1.92,angle,.44])
  }
  // A chalkboard sits on the end of the terrace, facing the entrance.
  const mx=512.52,mz=-26.68
  fine.at(mx,y,mz,-.84)
  fine.box(0,.796,0,.957,1.38,.123,wood,WOOD)
  fine.face(0,.796,.066,.813,1.238,0x203735)
  for(const s of [-1,1])fine.rod([s*.448,1.458,0],[s*.448,.006,-.46],.042,wood,6)
  for(const [title,h,w,d] of [['Menú',1.214,.643,.283],['Café con leche',.897,.682,.129],['Tostada',.659,.506,.128],['Limonada',.423,.541,.134]]){
    world.label(fine,0,h,.077,w,d,title,h>1?gold:white,h>1?'hand':'thin')
  }
  solid(mx,mz,.97,.381,y,1.5,-.84)
}


// A clinker-built fishing launch on two trestles. Each strake and both
// gunwales follow the narrowing sections all the way to the stem.
function launch(world,b,fine){
  const x=490.36,z=-27.39,a=-.42
  b.at(x,y,z,a);fine.at(x,y,z,a)
  const section=(j,side,t)=>{
    const u=j/18,w=.033+Math.pow(sin(u*PI),.64)*.964
    const h=.448+.292*(2*u-1)**2+.049*u
    return [side*w*Math.sqrt(t),h+.847*t,(u-.5)*4.82]
  }
  for(const s of [-1,1]){
    for(let i=0;i<18;i++){
      const point=(j,t)=>section(j,s,t)
      for(let k=0;k<6;k++){
        const t=k/6,v=(k+1)/6
        const c=[0x9a3930,red,0xeee3cc,white,white,blue][k]
        b.quad(point(i,t),point(i+1,t),point(i+1,v),point(i,v),c)
        if(k>1)fine.rod(point(i,t),point(i+1,t),.011,tint(c,.73),5)
      }
      b.rod(point(i,1),point(i+1,1),.061,0x9f582f,7,.061,WOOD)
      if(i%3===0)fine.rod(point(i,.1),point(i,.99),.042,wood,5)
    }
    const v=s*1.41
    b.box(0,.451,v,1.64,.134,.198,wood,WOOD)
    for(const dir of [-1,1]){
      b.box(dir*.68,.219,v,.122,.441,.16,wood,WOOD)
      b.rod([dir*.611,.441,v],[dir*.397,.863,v],.064,wood,5)
    }
  }
  for(const i of [4,9,14]){
    const [u,h,v]=section(i,1,.846)
    b.box(0,h,v,2*u,.078,.316,i===9?blue:wood,WOOD)
  }
  for(const j of [0,18]){
    const [,h,v]=section(j,1,1)
    b.box(0,h-.409,v,.095,1.032,.137,wood,WOOD)
  }
  b.pole(0,.668,.611,.045,3.051,wood,7,.037,WOOD)
  for(const s of [-1,1])fine.rod([0,3.6,.611],[0,1.63,s*2.39],.011,0xb68b60,4)
  fine.quad([0,3.648,.611],[0,3.139,.611],[.11,3.267,1.489],[.12,3.465,1.489],red,LEAF)
  for(const s of [-1,1]){
    fine.rod([s*.314,1.323,-1.55],[s*.158,1.371,1.72],.032,wood,6)
    fine.box(s*.321,1.324,-1.32,.138,.047,.641,0xcc8741,WOOD)
  }
  // Life ring lashed to the outer gunwale.
  const at=t=>[1.012,1.035+.31*cos(t),.075+.31*sin(t)]
  for(let i=0;i<32;i++)fine.rod(at(TAU*i/32),at(TAU*(i+1)/32),.077,i%8<3?white:red,8)
  solid(x,z,2.067,4.96,y,1.65,a)
  world.patches.push([x,z,2.98,5.75,a,.53])
  // A net suspended between posts to the rear of the trestles.
  b.at(485.59,y,-27.35,PI/2);fine.at(485.59,y,-27.35,PI/2)
  const mesh=(u,v)=>[u,2.192-.14*(1-u*u/3.24)-1.746*v,.171*sin(v*PI)]
  for(const s of [-1,1]){
    b.pole(s*1.8,0,0,.071,2.389,wood,8)
    b.pole(s*1.8,0,0,.163,.199,stone,8)
  }
  for(let i=0;i<18;i++){
    const u=-1.8+i*.2
    fine.rod(mesh(u,0),mesh(u+.2,0),.023,gold,5)
    if(i%2===0)fine.oval(...mesh(u+.1,0),.103,.073,.064,i%4?red:white,1,true)
    for(let j=0;j<9;j++){
      const v=j/9,w=(j+1)/9
      fine.rod(mesh(u,v),mesh(u+.2,w),.009,ink,3)
      fine.rod(mesh(u,w),mesh(u+.2,v),.009,ink,3)
    }
  }
  solid(485.59,-27.35,3.71,.32,y,2.4,PI/2)
  for(const [tx,tz,n] of [[487.44,-29.7,2],[487.91,-28.68,1],[487.13,-27.84,1]]){
    fine.at(tx,y,tz,.34)
    for(let i=0;i<n;i++){
      const h=i*.522
      for(const s of [-1,1])for(const t of [-1,1])fine.box(s*.386,h+.259,t*.308,.064,.516,.064,wood)
      for(let j=0;j<4;j++)for(const s of [-1,1]){
        fine.box(0,h+.075+j*.121,s*.353,.862,.102,.049,0xb67945,WOOD)
        fine.box(s*.435,h+.075+j*.121,0,.048,.102,.676,0xb2794d,WOOD)
      }
      fine.box(0,h+.062,0,.815,.064,.692,wood)
    }
    solid(tx,tz,.917,.75,y,n*.522,.34)
  }
  for(let i=0;i<3;i++){
    const u=-.249+i*.247
    fine.oval(u,.523,0,.12,.166,.11,[teal,white,red][i],1,true)
  }
  fine.at(487.88,y,-26.91)
  const rope=t=>[(.38-.105*t)*sin(t*16*PI),.034+.282*t,(.38-.105*t)*cos(t*16*PI)]
  for(let j=0;j<144;j++)fine.rod(rope(j/144),rope((j+1)/144),.022,0xd7b37a,5)
}
