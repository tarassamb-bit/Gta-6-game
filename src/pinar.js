import {bouquet,red} from './cape-gardens.js'
import {Batch,PAVERS,STONE,WOOD,LIGHT,STRIP} from './geo.js'
import {roads,roadAt,solid,terrain,platform,height,overlap} from './world.js'
import {sin,cos,hypot,abs,min,max,mix,smooth,PI,rng} from './math.js'
import {floors} from './footways.js'
import {lamps,bench} from './streetlife.js'

const stone=0xe6cfaa,ochre=0xc38c57,green=0x1b625b,iron=0x273940,gold=0xd79842
const lerp=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))
const below=([x,y,z],h)=>[x,y-h,z]
const high=x=>84.82+3.1*smooth(-215,-224,x)-3.4*smooth(-178,-169,x)
const sx=-197.25,start=-490.6,end=-498.5

export function ridgeWalk(world){
  const b=new Batch(),trim=new Batch(),floor=floors(-195,-474,124,80)
  function pave(a,c,p,q,col=stone,kind=PAVERS){
    b.quad(a,c,p,q,col,kind)
    floor(a,c,p,q)
  }
  const edge=(a,c,h)=>b.quad(a,c,below(c,h),below(a,h),0xb69771,STONE)
  const road=roads.find(r=>r.name==='Ridge Route')
  const nodes=road.path.filter(p=>p.x>=-247&&p.x<=-141&&p.z< -470&&p.z> -495)
  const at=(p,d,h)=>[p.x+p.rx*d,p.y+h,p.z+p.rz*d]
  // Use the road's actual corners so the climbing kerb cannot cut across a bend.
  for(const s of [-1,1]){
    for(let i=1;i<nodes.length;i++){
      const section=(p,d)=>at(p,s*d,.035+.103*smooth(1.7,4.4,abs(p.x+196)))
      const a=nodes[i-1],c=nodes[i]
      for(const [d,e,col] of [[4.5,4.79,0xd1c2a8],[4.79,6.53,stone],[6.53,6.64,green],[6.64,6.9,0xc0ad8e]]){
        const l=section(a,d),r=section(c,d),v=section(c,e),u=section(a,e)
        pave(l,r,v,u,col,col===stone?PAVERS:STONE)
        if(d===4.5)edge(l,r,.27)
        if(e===6.9)edge(u,v,.69)
      }
    }
  }
  const r=roadAt(-196,-483)
  function crossing(u,v,h=.041){
    const x=r.x+cos(r.yaw)*u+sin(r.yaw)*v,z=r.z-sin(r.yaw)*u+cos(r.yaw)*v
    return [x,roadAt(x,z,10).y+h,z]
  }
  for(let i=0;i<10;i++){
    const u=(i-4.5)*.864
    for(const s of [-1,1])b.quad(crossing(u-.235,0),crossing(u+.235,0),crossing(u+.235,s*1.86),crossing(u-.235,s*1.86),0xfff9eb,STRIP)
  }
  for(const s of [-1,1]){
    b.quad(crossing(s*.28,s*2.52),crossing(s*4.05,s*2.52),crossing(s*4.05,s*2.81),crossing(s*.28,s*2.81),0xffffff,STRIP)
    const [x,y,z]=crossing(6.54*s,2.88*s,.11)
    trim.at(x,y,z,r.yaw+(s<0?PI:0))
    trim.pole(0,-.24,0,.053,3,iron)
    trim.box(0,2.43,0,.771,.771,.091,0x2362a6)
    trim.tri([-.334,2.15,.053],[.334,2.15,.053],[0,2.767,.053],0xffffff)
    trim.oval(0,2.555,.066,.048,.048,.012,iron,1,true)
    for(const t of [-1,1]){
      trim.rod([0,2.356,.067],[t*.112,2.192,.067],.024,iron,5)
      trim.rod([0,2.471,.067],[t*.109,2.372,.067],.02,iron,5)
    }
    trim.box(0,2.424,.077,.064,.175,.023,iron)
    solid(x,z,.15,.15,y,2.83,0,true)
  }
  // Fan the ends of the crossing into the square and the first landing.
  for(const s of [-1,1]){
    const point=(u,t)=>{
      const [x,h,z]=crossing(s*6.86,u*2.28,.074)
      const X=mix(x,(s>0?sx:-196)+u*(s>0?2.45:4.7),t),Z=mix(z,s>0?start:-470,t)
      return [X,mix(h,79.55,t)+.066*sin(PI*t),Z]
    }
    for(let j=0;j<10;j++)for(const [u,v,c] of [[-1,-.91,ochre],[-.91,-.874,green],[-.874,.874,stone],[.874,.91,green],[.91,1,ochre]]){
      const a=point(u,j/10),q=point(u,(j+1)/10),p=point(v,(j+1)/10),l=point(v,j/10)
      pave(a,l,p,q,c,c===stone?PAVERS:STONE)
      if(u===-1)edge(a,q,.64)
      if(v===1)edge(l,p,.64)
    }
  }
  // Side streets join the paving at both wings of the square. Use the
  // same diagonal as the two-metre ground mesh for the sloped sections.
  for(const [from,to,z0,z1] of [[-230,-211,-470,-468],[-179,-160,-474,-472]]){
    const east=from===-179
    const point=(x,z)=>{
      const join=east?min(1,(x-from)/3):min(1,(to-x)/2)
      const Z=east?mix(z+4,z,join):z
      return [x,max(terrain(x,Z)+.088,mix(79.55,terrain(x,Z)+.088,join)),Z]
    }
    for(let x=from;x<to;x+=.5){
      const a=point(x,z0),q=point(x,z1),c=point(x+.5,z0),p=point(x+.5,z1)
      pave(a,c,p,q)
      edge(a,c,.63);edge(q,p,.63)
    }
  }
  trim.at(0,0,0)
  // A continuous stone street links the five upper doorways. Its parapet
  // follows the change of grade at the two ends of the terrace.
  for(let i=0;i<166;i++){
    const x=-240.25+i*.5,X=x+.5
    const a=[x,high(x),end],c=[X,high(X),end]
    pave(a,c,[X,high(X),-504],[x,high(x),-504])
    edge(a,c,4.6)
    if(abs(x+.25-sx)<2.45)continue
    for(const [h,w,col] of [[.17,.23,0xb69b77],[.76,.054,green],[.91,.083,iron]]){
      trim.rod([x,high(x)+h,end],[X,high(X)+h,end],w,col,8)
    }
    if(i%2===0)trim.pole(x,high(x),end,.057,.96,iron,6)
    solid(x+.25,end,.502,.35,high(x)-.35,1.34)
  }
  for(const x of [-240.25,-157.25])edge([x,high(x),end],[x,high(x),-504],4.7)
  const n=26,d=(start-end)/n,rise=(high(sx)-79.55)/n
  for(let i=0;i<n;i++){
    const z=start-i*d,h=79.55+rise*(i+1)
    const a=[sx-2.45,h,z],c=[sx+2.45,h,z]
    pave(a,c,[sx+2.45,h,z-d],[sx-2.45,h,z-d],i%2?stone:0xdfc39d,STONE)
    edge(a,c,rise+.016)
    b.face(sx,h-.026,z+.006,4.54,.052,0xf5dfb5)
    for(const s of [-1,1]){
      const x=sx+s*1.854
      b.quad([x-.087,h-.109,z+.01],[x,h-.046,z+.01],[x+.087,h-.109,z+.01],[x,h-.173,z+.01],i%2?green:ochre)
    }
    for(const s of [-1,1]){
      const x=sx+s*2.34
      trim.box(x,h-.63,z-d/2,.306,1.52,d+.003,0xb69472,STONE)
      trim.box(x,h+.14,z-d/2,.39,.082,d+.014,stone)
      if(i%3===0)trim.pole(x,h+.17,z-d/2,.043,.911,iron,7)
      solid(x,z-d/2,.316,d+.004,h-.35,1.43)
      b.flat(x-s*.489,h+.006,z-d/2,.152,d,green)
    }
  }
  for(const s of [-1,1]){
    const x=sx+s*2.34
    trim.at(0,0,0)
    trim.rod([x,80.699,start],[x,high(sx)+1.149,end],.064,iron,8)
    for(const i of [0,12,25])lantern(trim,x,79.55+rise*(i+1),start-d*(i+.5))
  }
  for(const x of [-237,-224,-212,-185,-173,-160])lantern(trim,x,high(x),end-.39)
  overlook(trim)
  planting(trim)
  world.addDetail(b,-196,-481,332,false)
  world.addDetail(trim,-196,-474,293)
}

function lantern(b,x,y,z){
  b.at(x,y,z)
  b.box(0,.456,0,.507,1.061,.506,stone,STONE)
  b.box(0,.918,0,.568,.086,.565,green)
  b.pole(0,.976,0,.093,1.32,iron,8,.057)
  b.pole(0,2.23,0,.217,.092,gold)
  b.pole(0,2.322,0,.168,.433,0xffdb91,8,.223,LIGHT)
  b.pole(0,2.755,0,.289,.218,iron,8,.048)
  lamps.push([x,y+2.5,z])
  solid(x,z,.51,.51,y,2.96)
}

// A timber mirador projects over the olive terraces behind the clock tower.
function overlook(b){
  const x=-196,z=-443,y=79.55
  platform(x,z,10.01,10.01,y,0)
  b.at(x,y,z)
  b.box(0,-.229,0,10,.39,10,0x613e29,WOOD)
  for(let i=0;i<50;i++)b.box(0,-.035,i*.2-4.9,10,.07,.195,i%3?0xab7143:0xbd8654,WOOD)
  for(const s of [-1,1]){
    for(let i=0;i<6;i++){
      const u=s*4.89,v=-4.89+i*1.956
      b.pole(u,-9,v,.13,10.17,0x75472b,8,.099,WOOD)
      b.pole(u,1.15,v,.154,.104,gold)
      if(i<5)b.rod([u,-2.14,v+1.956],[u,-.28,v],.103,0x74492d,6)
    }
    for(const h of [.42,.78,1.12])b.box(s*4.89,h,0,.095,.086,9.79,h===1.12?ochre:iron)
    solid(x+s*4.89,z,.21,10,y-.35,1.61)
  }
  for(let i=-2;i<=2;i++)b.pole(i*1.63,-9,4.89,.114,10.17,0x75472b,8)
  for(const h of [.42,.78,1.12])b.box(0,h,4.89,9.79,.084,.093,h===1.12?ochre:iron)
  solid(x,z+4.89,10,.21,y-.35,1.61)
  for(const s of [-1,1]){
    lantern(b,x+s*4.89,y,z+4.89)
    bench(b,x+s*3.13,y,z+.92,-s*.55)
  }
}

// Short clusters of lavender and poppies follow the bank. Sample each
// root independently, including on the steep side of the stairway.
function planting(b){
  const r=rng(1993),purple=[0x8651b9,0xac7ade,0x603294,0x995bb9]
  for(const [x,z,radius,count] of [
    [-201.6,-493.45,2,14],[-193.11,-495.2,1.9,14],[-206.6,-490.5,2.4,11],
    [-191.8,-493.3,1.21,7],[-200.9,-496.92,1.64,9],[-192.4,-473.29,1.55,10],
    [-202.6,-472.12,1.65,11],[-189.33,-474.66,1.68,9],[-185,-494.6,2.14,13],
    [-215,-493,2.34,13],[-226,-495,2.46,12],[-176,-495.31,1.935,10],
    [-211,-444.3,2.9,11],[-185,-444.6,2.3,9],[-228,-442,2.1,9]
  ]){
    for(let i=0;i<count;i++){
      const a=i*2.4,d=radius*Math.sqrt(i/count),X=x+d*sin(a),Z=z+d*cos(a),h=terrain(X,Z)
      if(height(X,Z)!==h||roadAt(X,Z,7.61)||overlap(X,h,Z,.42))continue
      b.at(X,h-.044,Z)
      bouquet(b,0,0,0,r(.42,.78),r,i%4?purple:red)
    }
  }
}
