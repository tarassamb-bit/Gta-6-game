import {lane,jump} from './jump.js'

import {breakable} from './damage.js'
import {Batch,LEAF,LIGHT,WOOD,STRIP,TRUNK,ROAD} from './geo.js'
import {villageZone,terrain,roadAt,solid,roads,overlap,river} from './world.js'
import {rng,noise,sin,cos,TAU,PI,tint,blend,smooth,mix,max,min,abs,hypot,atan2,unit} from './math.js'

// Land beyond the playable island: several broken coastal ridges across the strait.
function ridges(world){
  for(const [x,z,r,h,seed] of [[-740,-1200,439,304,4],[-246,-1362,510,436,9],[192,-1297,421,351,12],[687,-1100,501,326,23],[-1298,-454,389,303,83],[-1396,36,443,219,43],[1272,-342,380,168,95],[1170,126,204,62,7]]){
    const b=new Batch(),n=62,step=2*r/n
    b.at(x,-24,z)
    // Warp the footprint before sampling the ridgelines. Neighbouring
    // elevations give the folds coherent shading as the light moves.
    const grid=new Float32Array((n+3)**2)
    const at=(i,j)=>(j+1)*(n+3)+i+1
    for(let j=-1;j<=n+1;j++)for(let i=-1;i<=n+1;i++){
      const u=i/n*2-1,v=j/n*2-1
      const a=noise(u*2.7+seed,v*2.1)-.5,f=noise(u*5+seed,v*6)-.5
      const radius=hypot(u+.22*a,v+.16*f)
      const g=1-abs(noise((u+a*.098)*4,(v+f*.08)*5+seed)-.5)*2
      const crown=max(0,1-radius**1.25)**1.39
      grid[at(i,j)]=h*crown*(.76+.31*g+.22*a+.097*f+.066*(noise(u*14,v*15)-.5))
    }
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
      const u=i/n*2-1,v=j/n*2-1,y=grid[at(i,j)]
      const normal=unit([grid[at(i-1,j)]-grid[at(i+1,j)],2*step,grid[at(i,j-1)]-grid[at(i,j+1)]])
      const stone=max(smooth(.19,.83,y/h),smooth(.85,.51,normal[1]))
      let c=blend(0x35684d,0x897262,stone)
      c=blend(c,0xd3c0ae,smooth(255,348,y+normal[1]*36))
      const k=b.vertex([u*r,y,v*r],normal,tint(c,.87+.22*noise(u*28,v*27)))
      if(i&&j)b.i.push(k-n-2,k-1,k,k-n-2,k,k-n-1)
    }
    world.add(b,false)
  }
}
export function roadside(world){
  const ends=roads.filter(r=>r.type!=='city').flatMap(r=>[r.path[0],r.path.at(-1)])
  const r=rng(391)
  for(const route of roads){
    if(route.type!=='country')continue
    for(let i=1;i<route.n;i++){
      const a=route.path[i],c=route.path[i+1],w=route.width/2
      if(a.y-terrain(a.x,a.z)>1)continue
      const junction=hypot(a.x-jump.x,a.z-jump.z)<8||ends.some(p=>hypot(a.x-p.x,a.z-p.z)<13)||hypot(a.x+184,a.z+581)<10
      const b=world.tile(a.x,a.z,302,100).at(0,0,0)
      for(const s of [-1,1]){
        const pt=(p,d,h=0)=>[p.x+p.rx*d*s,p.y+h,p.z+p.rz*d*s]
        const [x,y,z]=pt(a,w+.69),[u,,v]=pt(a,w+14)
        const yaw=atan2(-a.rz,a.rx),drop=y-terrain(u,v)
        if(junction)continue
        // The inner kerb in Cape Lucía replaces the rural shoulder and its
        // reflectors. Leave the opposite landing clear of posts too.
        if(route.name==='Ridge Route'&&a.x>-247&&a.x< -141&&a.z< -470&&a.z> -495)continue
        if(route.name==='Estuary Drive'&&a.z>-98&&s>0)continue
        b.quad(pt(a,w,-.002),pt(c,w,-.002),pt(c,w+1.411,-.195),pt(a,w+1.411,-.195),0xa1977d,ROAD)
        if(hypot(x-498,z-13)<4.5)continue
        const start=b.p.length
        if(drop>3.1&&a.y>11&&!villageZone(x,z)){
          b.rod(pt(a,w+.69,-.32),pt(a,w+.69,.807),.082,0x6a5650,5)
          for(const j of [0,.101]){
            b.quad(pt(a,w+.57,.55+j),pt(c,w+.57,.55+j),pt(c,w+.64,.66+j),pt(a,w+.64,.66+j),0xa8acaa)
            b.quad(pt(a,w+.64,.66+j),pt(c,w+.64,.66+j),pt(c,w+.57,.712+j),pt(a,w+.57,.712+j),0xd2d4d0)
          }
          b.rod(pt(a,w+.58,.803),pt(c,w+.58,.803),.04,0xcccabb,4)
          if(i%4===0)b.box(x,.83+y,z,.138,.133,.16,0xff882e,LIGHT)
          const [X,Y,Z]=pt(c,w+.69)
          const mid=[(x+X)/2,(y+Y)/2,(z+Z)/2]
          const rail=solid(mid[0],mid[2],.27,hypot(X-x,Z-z)+.015,min(y,Y)-.48,1.39+abs(y-Y),atan2(X-x,Z-z))
          breakable(b,start,rail,mid,6.2,{travel:.62})
        }else if(i%7===0){
          const marker=solid(x,z,.153,.153,y-.45,1.31,0,true)
          b.box(x,y+.153,z,.135,1.047,.138,0xefdfbe)
          b.box(x,y+.647,z,.135,.214,.14,0x353639)
          b.box(x,y+.639,z,.14,.08,.157,s===1?0xffbd3d:0xf46145,LIGHT)
          breakable(b,start,marker,[x,y-.17,z],1.3)
        }
        const ahead=route.path[min(route.n,i+5)]
        const turn=(a.rx*ahead.rz-a.rz*ahead.rx)*s
        if(turn>.29&&i%4===0){
          const [sx,,sz]=pt(a,w+1.72),sy=terrain(sx,sz)
          const first=b.p.length,post=solid(sx,sz,.215,.215,sy-.2,2.5,0,true)
          b.at(sx,sy,sz,yaw+.25*s)
          b.pole(0,-.17,0,.048,2.1,0x4e5056)
          b.box(0,1.79,0,.79,1.017,.082,0xffb615)
          for(const sign of [-1,1]){
            for(const dy of [-1,1])b.rod([.222*s,1.793+.4*dy,.055*sign],[-.167*s,1.79,.055*sign],.087,0x28272a,4)
          }
          breakable(b,first,post,[sx,sy,sz],2.7)
          b.at(0,0,0)
        }
      }
    }
  }
}

function grassPatch(b,x,z,h,r,flower=false){
  const y=terrain(x,z)
  b.at(x,y,z)
  const dry=r()<.22,green=dry?r.pick([0xbd963a,0xd7b551,0xe4c884]):r.pick([0x78972f,0x72933b,0x5a8133,0x849f43,0x74892d])
  for(let i=0;i<8;i++){
    const a=TAU*i/8,d=r(.1,.41)*h,l=r(.46,1.32)*h,dx=d*sin(a),dz=d*cos(a),w=h*r(.068,.207)
    const col=tint(green,r(.82,1.21))
    const n=[sin(a)*.33,.81,cos(a)*.33]
    const j=b.vertex([dx-w*cos(a),-.073,dz+w*sin(a)],n,tint(col,.6),LEAF)
    b.vertex([dx+w*cos(a),-.073,dz-w*sin(a)],n,tint(col,.7),LEAF)
    b.vertex([dx*2.7,l,dz*2.7],n,tint(col,1.36),LEAF,.4,.42)
    b.i.push(j,j+1,j+2)
  }
  if(flower)for(let i=0;i<3;i++){
    const px=r(-.29,.29),pz=r(-.23,.23),py=r(.61,1.07)*h
    b.oval(px,py,pz,.074,.051,.07,r.pick([0xffbe1e,0xfff89e,0xff8024,0xffd25c]),0,true)
  }
}
function scatter(x0,z0){
  const b=new Batch(),r=rng((x0+4321)*99223+z0*83)
  for(let i=0;i<250;i++){
    const x=x0+r(0,64),z=z0+r(0,64)
    if(x>=-330&&x<14.5&&z>-126&&z<=369)continue
    const t=lane(x,z,5)
    if(t>-23&&t<18)continue
    if(villageZone(x,z)||hypot(x+180,z+572)<9.7)continue
    if(x>0&&x<166&&z>-128&&z<370)continue
    const y=terrain(x,z)
    if(y<.3||noise(x/17,z/17)<.33||overlap(x,y,z,1))continue
    const road=roadAt(x,z,10)
    if(road&&road.d<road.road.width/2+1.81)continue
    const h=r(.176,.487)
    if(r()<.13){
      b.at(x,y,z)
      for(let j=0;j<4;j++){
        const s=r(.36,1.08)
        b.oval(r(-.85,.85),s*.36,r(-.65,.65),s,s*r(.46,.79),s*.82,r.pick([0x47692d,0x61832d,0x56752a,0x89a238]),0,true)
      }
    }else if(r()<.14){
      b.at(x,y,z)
      for(let j=0;j<3;j++){
        const s=r(.13,.41)
        b.oval(r(-.4,.4),s*.21,r(-.37,.37),s,s*.65,s*.74,r.pick([0xb59c77,0x9b876b,0xa5987c]))
      }
    }
    for(let j=0;j<5;j++)grassPatch(b,x+r(-1.06,1.06),z+r(-1.02,1.02),h*r(.75,1.35),r,r()<.075)
  }
  return b
}
function banks(world){
  const r=rng(75436)
  for(let x=-816;x<86;x+=r(1.33,4.35))for(const s of [-1,1]){
    let z=river(x)
    for(let i=0;i<110&&terrain(x,z)<.69;i++)z+=s*.91
    if(terrain(x,z)<.2||roadAt(x,z,8))continue
    const b=world.tile(x,z,255,86)
    for(let j=0;j<4;j++){
      const u=x+r(-2,2),v=z+r(-1,3)*s,y=terrain(u,v),k=r(.37,1.53)
      b.at(u,y,v)
      // Two steps let the player clamber over larger shoreline rocks.
      if(k>.68&&y>-.55){
        solid(u,v,k*2.41,k*2.41,y-.92*k,k*1.272,0,true)
        solid(u,v,k*1.43,k*1.43,y+.35*k,k*.277,0,true)
      }
      b.oval(0,-k*.22,0,k*1.6,k*.91,k*1.19,r.pick([0x9c9982,0x8c8173,0xcbac83,0x7f796a]),0)
    }
    for(let j=0;j<7;j++)grassPatch(b,x+r(-2,2),z+s*r(1,4.21),r(.51,1.37),r)
  }
}
export function scenery(world){
  ridges(world);roadside(world);banks(world)
  for(let x=-960;x<832;x+=64)for(let z=-896;z<704;z+=64){
    if(x>=-320&&x<0&&z>=-64&&z<=256)continue
    if(terrain(x+32,z+32)<-17)continue
    world.lod(x+32,z+32,null,()=>scatter(x,z),113,false)
  }
}
