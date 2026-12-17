import {lighthouse as tower,coastWalk} from './cape-layout.js'
import {breakable} from './damage.js'
import {overlook} from './overlook.js'
import {Batch,FACADE,GLASS,WINDOWS,WOOD,LIGHT,LIT,STONE,PANTILE,GLOW,CHROME,BRICK,ROAD,TRUNK} from './geo.js'
import {rng,cos,sin,PI,TAU,max,min,abs,round,clamp,tint,hypot} from './math.js'
import {terrain,roadAt,solid,height,overlap} from './world.js'
import {palm,shrub,broadTree} from './nature.js'
import {bench} from './streetlife.js'
const white=0xffefcf,red=0xca3d2c,iron=0x293f4a,teal=0x267677,wood=0x885735,stone=0xb6a189,amber=0xfebf32

function lighthouse(world){
  const {x,z}=tower,y=terrain(x,z),a=-PI/2-.2
  const b=new Batch().at(x,y,z,a),fine=new Batch().at(x,y,z,a)
  const blue=0x1e5772,brass=0xd7a34e
  b.pole(0,-2.7,0,6.6,3.3,stone,36,6.3,STONE)
  b.pole(0,.52,0,5.1,.86,white,36,5.1,FACADE)
  b.pole(0,1.31,0,5.16,.128,iron,36)
  for(let i=0;i<5;i++){
    const r=4.75-.32*i
    b.pole(0,1.37+5*i,0,r,5,i%2?red:white,36,r-.32,FACADE)
    if(i===0)continue
    for(const dir of [0,PI]){
      const h=3.8+5*i
      b.at(x,y,z,a+i*PI*.5+dir)
      b.box(0,h,r-.168,1.026,1.94,.253,iron)
      b.face(0,h,r-.029,.774,1.65,0x829eaa,GLASS)
      b.box(0,h-.973,r-.115,1.262,.147,.396,white,STONE)
      b.box(0,h,r-.007,.054,1.692,.051,white)
      for(const s of [-1,1])b.box(0,h+s*.285,r-.007,.839,.051,.041,white)
    }
    b.at(x,y,z,a)
  }
  // The door faces along the short landing, level with its last plank.
  const h=coastWalk.at(-1)[2]-y
  b.box(0,h+1.29,4.676,2.053,2.854,.497,stone,STONE)
  b.box(0,h+1.269,4.949,1.712,2.611,.182,iron)
  for(let j=0;j<9;j++)b.box((j-4)*.164,h+1.21,5.037,.153,2.42,.054,blue,WOOD)
  b.box(0,h+.033,5.021,1.847,.092,.402,stone,STONE)
  for(const v of [.367,1.354,2.243]){
    fine.box(-.311,h+v,5.08,.942,.074,.037,iron)
    for(const u of [-.655,-.31,.044])fine.oval(u,h+v,5.101,.022,.022,.012,brass,0,true)
  }
  for(const [d,r,col,k] of [[5.101,.329,brass,0],[5.131,.258,iron,0],[5.137,.212,0x497c96,GLASS]]){
    b.rod([0,h+1.799,d-.066],[0,h+1.799,d],r,col,24,r,k,true)
  }
  for(let i=0;i<8;i++)fine.oval(.291*sin(i*PI/4),h+1.799+.291*cos(i*PI/4),5.113,.016,.016,.016,iron,0,true)
  b.box(.551,h+1.15,5.079,.121,.398,.041,iron)
  b.oval(.553,h+1.171,5.153,.076,.076,.091,brass,1,true)
  b.box(0,h+2.905,4.791,2.792,.681,.362,brass)
  b.face(0,h+2.905,4.98,2.686,.578,blue)
  world.label(b,0,h+2.921,4.997,2.438,.409,'FARO DE LUCÍA',white,'thin')
  for(const s of [-1,1]){
    const u=s*1.52
    b.box(u,h+1.925,4.362,.22,.71,.181,iron)
    b.rod([u,h+2.293,4.38],[u,h+2.293,4.86],.045,iron,6)
    b.pole(u,h+1.815,4.8,.167,.387,0xffcf83,8,.167,LIGHT)
    b.pole(u,h+2.2,4.8,.227,.122,iron,8,.087)
    b.pole(u,h+1.743,4.8,.216,.081,iron)
    for(let i=0;i<4;i++)fine.pole(u+sin(i*PI/2)*.157,h+1.8,4.8+cos(i*PI/2)*.157,.015,.42,iron,5)
  }
  // Cast iron gallery with cantilever brackets and a ribbed lantern roof.
  b.pole(0,25.935,0,3.242,.337,white,36,3.36,STONE)
  b.pole(0,26.259,0,3.363,1.29,iron,36,4.419)
  b.pole(0,27.52,0,4.56,.36,white,36)
  b.pole(0,27.88,0,2.63,1.31,red,36)
  b.pole(0,29.13,0,2.46,3.37,0xffdf8d,36,2.46,LIGHT)
  for(const lift of [29.12,29.53,31.99,32.36])b.pole(0,lift,0,2.534,.078,iron,36)
  for(let i=0;i<24;i++){
    const point=(k,r,h)=>[sin(TAU*k/24)*r,h,cos(TAU*k/24)*r]
    b.pole(...point(i,4.37,27.88),.052,1.308,iron,5)
    for(const h of [28.476,29.12])b.rod(point(i,4.37,h),point(i+1,4.37,h),.055,iron,5)
    if(i%2===0){
      b.rod(point(i,3.061,25.124),point(i,4.468,27.55),.102,iron,6)
      b.pole(...point(i,2.5,29.15),.104,3.352,iron,6)
      b.rod(point(i,3.087,32.876),point(i,.45,35.39),.057,0x9c3d2c,5)
    }
  }
  b.pole(0,32.45,0,3.16,.41,iron,36)
  b.pole(0,32.85,0,3.15,2.52,red,36,.48)
  b.pole(0,35.333,0,.515,.165,iron,14)
  b.pole(0,35.35,0,.112,2.64,iron)
  b.oval(0,38.01,0,.238,.238,.238,amber,1,true,LIGHT)
  world.beacon=[x,y+30.81,z]
  solid(x,z,10.22,10.22,y-2.7,40.31,0,true,true)
  solid(x,z,13,13,y-2.7,3.27,0,true)
  world.add(b)
  world.addDetail(fine,x,z,85)
}

// Tiled roofs, shuttered windows and low stucco garden walls along the coast.
export function villa(world,x,z,yaw,w,d,stories,seed,y=terrain(x,z),shutters=null,tiled=!!shutters){
  const r=rng(seed),h=stories*3.35
  const c=shutters?r.pick([0xfff6e8,0xfff2d8,0xffebcc,0xfffaf0,0xffe2b9]):r.pick([0xffdbac,0xffe6c1,0xf5ebd7,0xecc5a8,0xf4dfa3])
  const accent=shutters??r.pick([0x25817b,0x28657a,0x8c4d34,0x46715d])
  const b=new Batch().at(x,y,z,yaw),roof=r.pick([0xb94f31,0xc76336,0xc95637,0xaa4929])
  b.box(0,h/2-1.6,0,w,h+3.2,d,c,FACADE,tint(c,.73))
  b.box(0,h,0,w+.74,.27,d+.8,white)
  for(const s of [-1,1]){
    const ridge=[-w*.31,h+2.17,0],right=[w*.31,h+2.17,0]
    const p=[-w*.5-.55,h+.12,s*(d*.5+.52)],q=[w*.5+.55,h+.12,p[2]]
    b.quad(p,q,right,ridge,roof,tiled?PANTILE:0)
    b.tri([s*w*.31,h+2.17,0],[s*(w*.5+.55),h+.12,-p[2]],[s*(w*.5+.55),h+.12,p[2]],tint(roof,.87),tiled?PANTILE:0)
    if(tiled){
      if(s>0)b.rod(ridge,right,.119,tint(roof,1.08),9)
      b.rod(p,ridge,.092,tint(roof,1.07),7)
      b.rod(q,right,.092,tint(roof,1.07),7)
    }else for(let i=1;i<12;i++){
      const t=i/12
      b.rod([p[0]+t*(ridge[0]-p[0]),p[1]+2.05*t,p[2]*(1-t)],[q[0]+t*(right[0]-q[0]),p[1]+2.05*t,p[2]*(1-t)],.048,tint(roof,.89),4)
    }
  }
  b.box(-w*.26,h+1.81,0,.892,2.88,.844,c)
  b.box(-w*.26,h+3.21,0,1.08,.29,1.04,roof)
  for(let i=0;i<4;i++){
    const n=i%2?2:3,v=i%2?d:w,u=i%2?w:d
    b.at(x,y,z,yaw+i*PI*.5)
    for(let j=0;j<stories;j++)for(let f=0;f<n;f++){
      const px=v*((f+.5)/n-.5),pz=u*.5
      if(i===0&&f===1&&j===0){
        b.box(px,1.33,pz+.07,1.71,2.71,.31,white)
        b.box(px,1.244,pz+.27,1.39,2.55,.158,accent)
        const [u,,v]=b.point(px,0,pz+.16)
        solid(u,v,1.72,.38,y-.27,2.93,yaw)
        b.box(px,shutters?-.052:.04,pz+.56,2.002,.21,1.161,stone)
        if(!shutters)b.box(px,2.92,pz+.693,2.43,.21,1.52,roof)
        continue
      }
      const py=1.766+j*3.35
      b.face(px,py,pz+.025,1.346,1.65,0x416579,WINDOWS,2,1)
      for(const s of [-1,1]){
        b.box(px+s*.918,py,pz+.073,.451,1.76,.139,accent)
        b.box(px,py+s*.865,pz+.065,1.57,.159,.3,white)
      }
    }
  }
  world.addDetail(b,x,z,435)
  solid(x,z,w,d,y-3.1,h+4.77,yaw,false,true)
}

function capeVillage(world){
  const r=rng(1234)
  for(const [x,z,a,w,d,h] of [[-142,581,PI,13,10,2],[-121,570,PI+.38,11,9,1],[-175,589,PI-.26,16,10,1],[-154,607,1.6,10,8,2],[-106,546,PI+.8,9,8,1],[-117,602,PI,11,9,1],[-362,83,-1.7,13,10,2],[-365,104,-1.9,17,11,1],[-381,126,PI,14,9,2],[-358,145,-1.1,13,8,1],[-373,245,0,12,8,1]]){
    villa(world,x,z,a,w,d,h,Math.floor(r(0,10000)))
    for(const s of [-1,1]){
      const px=x+s*(w*.5+2.86)*cos(a)+d*.59*sin(a),pz=z-s*(w*.5+2.86)*sin(a)+d*.59*cos(a)
      if(roadAt(px,pz,7)||overlap(px,terrain(px,pz),pz,.7))continue
      const b=world.tile(px,pz,278)
      palm(b,px,terrain(px,pz)-.14,pz,r(5.8,9.1),Math.floor(r(1,9982)))
      solid(px,pz,.47,.47,terrain(px,pz),6,0,true)
    }
  }
  for(const [x,z] of [[-158,554],[-139,544],[525,-7],[-366,69]]){
    const y=terrain(x,z)
    const b=world.tile(x,z,191).at(x,y,z)
    for(const j of [-1,1])b.box(j*1.387,1.136,0,.116,2.75,.121,wood)
    b.box(0,2.05,0,3.74,1.28,.21,teal)
    b.box(0,2.712,0,3.94,.104,.342,white)
    for(const a of [0,PI]){
      b.at(x,y,z,a)
      world.label(b,0,2.05,.112,3.31,.88,z>400?'Cala Rosa':x>0?'Cape Lucía':'Las Colinas',white,'script')
    }
    solid(x,z,3.51,.252,y,2.67)
  }
}

function mountain(world){
  const b=new Batch(),x=-207,z=-604,y=terrain(x,z)
  b.at(x,y,z)
  b.box(0,-1.92,0,10,5.85,10,0xa2947e)
  solid(x,z,10,10,y-4,66)
  for(let j=0;j<8;j++){
    const r=4-.428*j,col=j%2?red:white
    for(let i=0;i<4;i++){
      b.at(x,y,z,PI*i*.5)
      b.rod([r,j*6.4,r],[r-.428,(j+1)*6.4,r-.428],.21,col)
      for(const s of [-1,1])b.rod([s*r,j*6.4,r],[-s*(r-.428),(j+1)*6.4,r-.428],.119,col,5)
      b.rod([r,j*6.4,r],[-r,j*6.4,r],.16,col,6)
    }
  }
  b.pole(0,51.2,0,.57,9.8,white)
  for(let i=0;i<3;i++)b.pole(0,52+i*3,0,.64,1.5,red)
  b.oval(0,61.34,0,.57,.63,.57,0xff301e,1,true,GLOW)
  world.add(b)
  overlook(world)
}
function guide(world,x,z,yaw,name,arrow){
  const y=terrain(x,z),b=world.tile(x,z,230).at(x,y,z,yaw)
  const first=b.p.length,legs=[]
  for(const s of [-1,1]){
    b.pole(s*1.08,-.63,0,.047,3.83,iron,6)
    const [u,,v]=b.point(s*1.08,0,0)
    legs.push(solid(u,v,.117,.117,y-.4,3.21,0,true))
  }
  b.box(0,2.744,0,3.94,1.17,.142,white)
  b.face(0,2.744,.078,3.858,1.073,0x166c63)
  world.label(b,arrow*-.392,2.756,.086,2.57,.582,name,white)
  b.face(arrow*1.529,2.744,.086,.626,.08,white)
  for(const dy of [-1,1])b.rod([arrow*1.806,2.744,.09],[arrow*1.582,2.744+dy*.247,.09],.041,white,5)
  breakable(b,first,legs,[x,y,z],4)
}
export function landmarks(world){
  lighthouse(world)
  capeVillage(world)
  mountain(world)
  for(const args of [[-7.4,-93,0,'Cape Lucía',1],[-232.91,-92,0,'Sierra Vista',-1],[-8.5,387,PI,'Cala Rosa',1],[-348,31,PI/2,'Río Verde',1],[445,-131,-PI/2,'Cape Lucía',1],[-406,185,0,'Centro',1],[17,-316,-.42,'Sierra Vista',-1],[-345,-328,-.9,'Sierra Vista',1]])guide(world,...args)
}
