import {capeArrival,gradeCape} from './cape-layout.js'
import {jump,ramp,rise} from './jump.js'
import {CatmullRomCurve3,Vector3} from 'three'
import {sin,cos,hypot,min,max,abs,clamp,smooth,mix,noise,floor,ceil,atan2,PI} from './math.js'

export const cityX=[-320,-240,-160,-80,0],cityZ=[-120,-40,40,120,200,280,360]
export const home={x:7.68,z:245,yaw:0}
export const beachPath={start:14.5,end:23.56,z:244.764,width:1.324}
export function deckHeight(x,z){
  // The last few boards settle into the sand, avoiding a lip on the way up.
  const slat=.008+.016*smooth(beachPath.end,beachPath.end-.81,x)
  return terrain(x,z)+slat+.201*smooth(15.91,beachPath.start,x)
}
// The photoreal plaza around the spawn point (see showcase.js).
export const showcase={x0:5.92,x1:14.02,z0:233.8,z1:248.6}
export const inShowcase=(x,z,m=0)=>x>showcase.x0-m&&x<showcase.x1+m&&z>showcase.z0-m&&z<showcase.z1+m
export const places=[
  {name:'Palm Beach',...home,icon:'palm'},
  {name:'Sol Pier',x:8,z:120,yaw:-1.57,icon:'wheel'},
  {name:'Plaza Central',x:-118,z:30,yaw:0,icon:'city'},
  {name:'Vermilion Bridge',x:97,z:-120,yaw:-1.57,icon:'bridge'},
  {name:'Cape Lucía',...capeArrival,icon:'light'},
  {name:'Sierra Vista',x:-180.1,z:-572.1,yaw:-2.97,pitch:.267,icon:'peak'},
  {name:'Río Verde',x:-618,z:-165,yaw:-1.48,pitch:.17,icon:'river'},
  {name:'Cala Rosa',x:-171,z:542,yaw:-2.65,icon:'sun'},
  {name:'Pinar Alto',x:-196,z:-472.8,yaw:3.018,pitch:-.138,icon:'village'},
  {name:'Pier Helipad',x:120.75,z:122.3,yaw:-1.17,pitch:.055,icon:'heli'}
]
export const river=x=>-204+13*sin((x+220)*.012)+24*sin(x*.006)+smooth(-300,-740,x)*72*sin((x+330)*.012)
const pinarZone=(x,z)=>abs(x+196)<53&&z<-424&&z>-515
// Keep wild trees, rocks and meadow tufts off the footpaths and the headland.
export const capeZone=(x,z)=>hypot((x-500)/50,(z+36)/47)<1||
  (x>490&&x<554&&z>5&&z<35)
export const villageZone=(x,z)=>pinarZone(x,z)||capeZone(x,z)
export function district(x,z){
  if(pinarZone(x,z))return 'Pinar Alto'
  if(x>323&&z<170)return 'Cape Lucía'
  if(x>88&&z<-65&&z>-172)return 'Vermilion Bridge'
  if(abs(z-river(x))<65&&x<160)return 'Río Verde'
  if(z<-210)return 'Sierra Vista'
  if(z>397)return 'Cala Rosa'
  if(x<-365)return 'Las Colinas'
  if(x>=112&&abs(z-120)<15)return 'Pier Helipad'
  if(x>16&&abs(z-120)<24)return 'Sol Pier'
  if(x>-52&&z>51)return 'Palm Beach'
  if(z<45&&x>-245)return 'Centro'
  if(x<-208)return 'Westwood'
  return 'Palma Alta'
}
function rawHeight(x,z){
  // Three overlapping landforms, cut by an estuary. The city occupies a flat shelf.
  const n=noise(x/145,z/145),q=noise(x/59,z/59),f=noise(x/22,z/22)
  const rough=(n-.5)*60+(q-.5)*23+(f-.5)*6
  const rim=750-hypot((x+187)*.99,(z+80)*.95)+rough
  const east=44+114*smooth(90,-126,z)-128*smooth(364,596,z)+sin(z*.041)*3
  const bay=east-x+smooth(0,-130,z)*rough*.42
  const cape=232-hypot((x-548)*1.15,(z+246)*.72)+rough*.53
  const north=min(725+x,628-x,-z-274+rough)
  const coast=min(rim,max(bay,north))
  const land=max(min(coast,abs(z-river(x))-30-11*n-max(0,x-45)*.38),cape)
  const peak=(cx,cz,w,h)=>h*max(0,1-hypot(x-cx,z-cz)/w)
  const alpine=max(peak(-246,-680,433,222),peak(97,-650,323,193),peak(-594,-521,330,160),peak(384,-524,285,151))
  const hills=max(peak(-694,94,314,117),peak(-590,374,284,103),peak(-359,586,201,58),peak(580,-283,195,77))
  const wild=max(smooth(372,490,z),smooth(-336,-490,x),smooth(-236,-372,z),smooth(385,532,x))
  const gullies=abs(noise(x/98+4,z/95)-.5)*2
  const ridge=alpine*(.76+n*.47)+smooth(-300,-740,z)*(gullies*49+12*sin(x*.04+z*.01))
  const h=3.925+wild*max(0,max(ridge,hills*.85)+rough*.68+3+(noise(x/9,z/9)-.5)*2)
  const beach=smooth(16,60,z)*smooth(490,357,z)*smooth(-30,20,x)
  return max(-30,min(h,land*mix(.32+1.45*smooth(-350,-680,z),.145,beach)+min(0,land)*.12+(f-.5)*.24))
}

export const roads=[]
function route(name,points,width=9,type='country'){
  const curve=new CatmullRomCurve3(points.map(([x,z,y=4])=>new Vector3(x,y,z)))
  curve.arcLengthDivisions=1200
  const len=curve.getLength(),n=ceil(len/3),path=curve.getSpacedPoints(n)
  const road={name,width,type,curve,path,len,n,id:roads.length}
  roads.push(road)
  for(let i=0;i<=n;i++){
    const p=path[i],a=path[max(0,i-1)],b=path[min(n,i+1)],d=hypot(b.x-a.x,b.z-a.z)
    p.rx=-(b.z-a.z)/d;p.rz=(b.x-a.x)/d;p.s=i*len/n
  }
  return road
}
for(const x of cityX)route('Boulevard '+x,[[x,366],[x,-126]],12,'city')
for(const z of cityZ)route('Avenue '+z,[[-326,z],[z===-120?86:6,z]],12,'city')
route('Estuary Drive',[[0,-120],[0,-148,5],[0,-201,8],[0,-255,6],[0,-298,7],[20,-329,9],[64,-341,12],[139,-347,18],[186,-363,24],[232,-403,32],[305,-411,28],[360,-386,22],[407,-334,14],[472,-290,9],[503,-225,6],[496,-166,5],[470,-120],[493,-77,5],[531,-55,8],[548,-17,9],[520,10,9],[476,-6,8],[454,-57,6],[470,-120]],10)
route('Vermilion Bridge',[[80,-120],[118,-120,5],[174,-120,13],[230,-120,19],[285,-120,21],[340,-120,19],[406,-120,11],[452,-120,5],[470,-120]],12,'suspension')
route('Ridge Route',[[-240,-120],[-240,-157,6],[-240,-248,7],[-247,-284,10],[-294,-320,17],[-323,-363,26],[-310,-403,37],[-258,-417,46],[-177,-410,56],[-127,-432,62],[-123,-463,68],[-162,-485,75],[-258,-474,87],[-321,-493,98],[-321,-526,105],[-284,-550,115],[-219,-555,125],[-184,-581,132],[-127,-599,130],[-46,-575,116],[25,-593,105],[78,-579,96],[99,-549,87],[67,-512,77],[29,-471,65],[64,-440,57],[139,-442,49],[209,-463,41],[232,-403,32]])
route('Orchard Pass',[[-320,40],[-377,40,5],[-433,22,10],[-458,-28,16],[-494,-58,22],[-561,-61,24],[-615,-107,17],[-619,-170,10],[-615,-208,8],[-604,-269,7],[-585,-327,14],[-540,-374,23],[-489,-372,30],[-451,-329,32],[-385,-319,28],[-323,-363,26]])
route('Sunset Road',[[0,360],[0,397],[-14,435,5],[-61,462,6],[-93,509,6],[-126,533,6],[-197,542,8],[-258,525,12],[-298,486,12],[-301,431,8],[-320,395,5],[-320,360]])
route('Las Colinas',[[-298,486,12],[-356,461,18],[-406,396,21],[-448,387,25],[-517,396,32],[-556,351,40],[-531,301,43],[-451,262,36],[-410,204,26],[-433,149,20],[-486,135,18],[-523,100,16],[-490,51,13],[-433,22,10]])
route('Valley Road',[[-325,200],[-370,200,15],[-410,204,26]])

// Flatten intersecting approaches before building any collision or render data.
for(const [x,z,y] of [[-410,204,26],[-433,22,10],[-323,-363,26],[232,-403,32],[470,-120,4],[-298,486,12],[-325,200,4],[0,-120,4],[-240,-120,4],[80,-120,4],[-320,40,4],[0,360,4],[-320,360,4]]){
  for(const road of roads)for(const p of road.path){
    const d=hypot(p.x-x,p.z-z)
    if(d<41)p.y=mix(y,p.y,smooth(5.2,41,d))
  }
}

export const STEP=2, SIZE=1056, COUNT=2*SIZE/STEP+1
const ground=new Float32Array(COUNT*COUNT)
const grid=new Map()
const cell=(x,z)=>floor(x/32)*1024+floor(z/32)
function register(map,x,z,r,data){
  for(let i=floor((x-r)/32);i<=floor((x+r)/32);i++)for(let j=floor((z-r)/32);j<=floor((z+r)/32);j++){
    const key=i*1024+j
    if(!map.has(key))map.set(key,[])
    map.get(key).push(data)
  }
}
function nearest(seg,x,z){
  return clamp(((x-seg.x)*seg.dx+(z-seg.z)*seg.dz)*seg.inv)
}
export function roadAt(x,z,range=18){
  const list=grid.get(cell(x,z))
  if(!list)return null
  let best=range*range,hit=null,u=0
  for(const a of list){
    const t=nearest(a,x,z),dx=x-a.x-a.dx*t,dz=z-a.z-a.dz*t,d2=dx*dx+dz*dz
    if(d2<best){best=d2;hit=a;u=t}
  }
  if(!hit)return null
  return {d:Math.sqrt(best),x:hit.x+u*hit.dx,z:hit.z+u*hit.dz,y:hit.y+u*hit.dy,road:hit.road,yaw:atan2(-hit.dx,-hit.dz),s:mix(hit.s,hit.end,u)}
}
export function initTerrain(){
  const weight=new Float32Array(ground.length),heights=new Float32Array(ground.length)
  for(let j=0;j<COUNT;j++)for(let i=0;i<COUNT;i++)ground[j*COUNT+i]=rawHeight(i*STEP-SIZE,j*STEP-SIZE)
  grid.clear()
  for(const road of roads)for(let i=0;i<road.n;i++){
    const a=road.path[i],b=road.path[i+1],dx=b.x-a.x,dz=b.z-a.z
    const seg={x:a.x,y:a.y,z:a.z,dx,dz,dy:b.y-a.y,inv:1/(dx*dx+dz*dz),road,s:a.s,end:b.s}
    register(grid,a.x,a.z,28,seg)
    if(road.type==='city')continue
    for(let x=floor(a.x/STEP)-13;x<=ceil(a.x/STEP)+13;x++)for(let z=floor(a.z/STEP)-13;z<=ceil(a.z/STEP)+13;z++){
      const index=(z+SIZE/STEP)*COUNT+x+SIZE/STEP
      const t=nearest(seg,x*STEP,z*STEP),d=hypot(x*STEP-a.x-dx*t,z*STEP-a.z-dz*t)
      const w=1-smooth(road.width*.5+2,24,d)-d*.0001
      if(w>weight[index]){
        const y=mix(a.y,b.y,t)
        if(ground[index]<1.4 || (x*STEP>=-326&&x*STEP<=6&&z*STEP>=-126&&z*STEP<=366))continue
        weight[index]=w;heights[index]=y-.18
      }
    }
  }
  // Extend the grading envelope out into the hills. This bounds the cut and fill
  // slopes while leaving the river channel under each bridge intact.
  const ceiling=new Float32Array(ground.length).fill(1000)
  const base=new Float32Array(ground.length).fill(-1000)
  for(let i=0;i<ground.length;i++)if(weight[i]>.994)ceiling[i]=base[i]=heights[i]
  for(const s of [1,-1]){
    for(let j=1;j<COUNT-1;j++)for(let k=1;k<COUNT-1;k++){
      const i=s===1?j*COUNT+k:ground.length-1-(j*COUNT+k)
      const a=i-s,b=i-COUNT*s
      ceiling[i]=min(ceiling[i],ceiling[a]+1.24,ceiling[b]+1.24,ceiling[b-s]+1.75,ceiling[b+s]+1.75)
      base[i]=max(base[i],base[a]-1.46,base[b]-1.46,base[b-s]-2.07,base[b+s]-2.07)
    }
  }
  for(let i=0;i<ground.length;i++){
    const h=ground[i],y=clamp(h,base[i],ceiling[i])
    let graded=mix(h,y,smooth(1.39,3.8,h))
    if(weight[i])graded=mix(graded,heights[i],weight[i])
    ground[i]=graded
  }
  // Soften the bevel along cuts, preserving the surface under the asphalt.
  const temp=ground.slice()
  for(let pass=0;pass<3;pass++){
    for(let i=COUNT+1;i<ground.length-COUNT-1;i++){
      if(weight[i]>.94||ground[i]<1.36||abs(ground[i]-3.925)<.0001)continue
      temp[i]=ground[i]*.32+.17*(ground[i-1]+ground[i+1]+ground[i-COUNT]+ground[i+COUNT])
    }
    ground.set(temp)
  }
  // Match the inside of Estuary Drive to the town. Leave the pavement
  // under the road and the outside of the bend at their original elevation.
  for(let z=-88;z<=10;z+=STEP)for(let x=450;x<=550;x+=STEP){
    if(hypot((x-500)/51,(z+36)/56)>1)continue
    const i=(z+SIZE)/STEP*COUNT+(x+SIZE)/STEP
    ground[i]=mix(ground[i],gradeCape(x,z,ground[i],roadAt(x,z,24)),smooth(-88,-64,z))
  }
  // Grade a series of small terraces for Pinar Alto. Preserve the existing
  // switchbacks and blend the entrances into both shoulders of Ridge Route.
  for(let z=-530;z<=-412;z+=STEP)for(let x=-270;x<=-124;x+=STEP){
    const i=(z+SIZE)/STEP*COUNT+(x+SIZE)/STEP
    const dist=roadAt(x,z,18)?.d??18
    const mask=smooth(63,47,abs(x+196))*smooth(-522,-509,z)*smooth(-417,-434,z)*smooth(6,13,dist)
    const center=79.5+3.1*smooth(-215,-224,x)-3.4*smooth(-178,-169,x)
    const h=center+5.25*smooth(-488,-500,z)-8.81*smooth(-447,-432,z)
    ground[i]=mix(ground[i],h,mask)
    // Small level plots under the three downhill homes. Leave grass
    // between them, with a soft transition back into the natural slope.
    if(z>=-448&&z<=-424){
      for(const [cx,cz,w,level] of [[-209,-437,6.5,72.9],[-179,-437,7.8,72.7],[-161,-435,5.9,68.6]]){
        const plot=smooth(w+4,w,abs(x-cx))*smooth(cz-10,cz-4,z)*smooth(cz+11,cz+6,z)
        ground[i]=mix(ground[i],level,plot*smooth(7,11,dist))
      }
    }
    // Keep the upper homes on a shelf, then cut the stair into the bank.
    if(z<=-498&&z>=-516){
      const blend=smooth(-516,-510,z)*smooth(49,44,abs(x+196))
      ground[i]=mix(ground[i],center+5.12,blend)
    }
    if(abs(x+197)<5&&z>=-498&&z<=-490){
      ground[i]=min(ground[i],79.21+max(0,-490.6-z)*.674)
    }
    if(x>=-202&&x<=-190&&z>=-476&&z<=-470&&dist>6.5)
      ground[i]=min(ground[i],79.285)
    if(dist>5&&dist<9&&z< -470&&x> -248&&x< -140){
      const road=roadAt(x,z,9)
      ground[i]=min(ground[i],road.y-.19+max(0,dist-7.5)*.49)
    }
  }
}
export function terrain(x,z){
  x=clamp((x+SIZE)/STEP,0,COUNT-1.001);z=clamp((z+SIZE)/STEP,0,COUNT-1.001)
  const i=floor(x)+floor(z)*COUNT
  return mix(mix(ground[i],ground[i+1],x%1),mix(ground[i+COUNT],ground[i+COUNT+1],x%1),z%1)
}
export function inBlock(x,z){
  return x>-314&&x<-6&&z>-114&&z<354&&abs(x-round80(x))>6&&abs(z-(round80(z-40)+40))>6
}
const round80=x=>80*Math.round(x/80)
export function pier(x,z){return (x>=112&&x<136&&abs(z-120)<(x<115?3:10.5))||(x>=12&&x<112&&abs(z-120)<6)||(x>62&&x<112&&abs(z-120)<21)}
const platforms=[]
export function platform(x,z,w,d,y,yaw,surface=null){
  const s=sin(yaw),a=cos(yaw),r=hypot(w,d)*.5+3
  platforms.push({x,z,w,d,y,s,a,surface})
  if(surface&&y==null)return // Graded paths fit the existing terrain.
  // Clip the ground under constructed surfaces before the high-detail
  // terrain tiles are made, so no grass comes up through the floor.
  for(let px=floor((x-r)/STEP);px<=ceil((x+r)/STEP);px++)for(let pz=floor((z-r)/STEP);pz<=ceil((z+r)/STEP);pz++){
    const u=px*STEP-x,v=pz*STEP-z
    if(abs(u*a-v*s)>w/2+1.6||abs(u*s+v*a)>d/2+1.6)continue
    const i=(pz+SIZE/STEP)*COUNT+px+SIZE/STEP
    ground[i]=min(ground[i],y-.081)
  }
}
export function height(x,z){
  const t=ramp(x,z)
  if(t)return jump.y+rise(t)
  for(const p of platforms){
    const u=x-p.x,v=z-p.z
    if(abs(u*p.a-v*p.s)<p.w/2&&abs(u*p.s+v*p.a)<p.d/2){
      if(!p.surface)return p.y
      const top=p.surface(u*p.a-v*p.s,u*p.s+v*p.a)
      if(top!=null)return top
    }
  }
  if(x>=-326&&x<=6&&z>=-126&&z<=366)return inBlock(x,z)?4.15:4
  if(x>6&&x<14.5&&z>=-126&&z<=366)return (z<-114)?4:4.15
  if(x>=beachPath.start&&x<=beachPath.end&&abs(z-beachPath.z)<beachPath.width/2)return deckHeight(x,z)
  if(pier(x,z))return 4.13
  const r=roadAt(x,z,9)
  if(r&&r.d<r.road.width/2+.24)return r.y
  return terrain(x,z)
}

const solidGrid=new Map()
export const buildings=[],obstacles=[]
export function solid(x,z,w,d,y=4,h=4,yaw=0,circle=false,building=false){
  const obj={x,z,w:w*.5,d:d*.5,bottom:y,top:y+h,a:cos(yaw),b:sin(yaw),circle}
  obstacles.push(obj)
  if(building)buildings.push(obj)
  register(solidGrid,x,z,hypot(w,d)*.5+5,obj)
  return obj
}
// A pedestrian capsule against either a cylinder or an oriented rectangle.
// A common test is also used for landing on top of a low prop after a jump.
function touches(o,x,z,r){
  const dx=x-o.x,dz=z-o.z
  if(o.circle)return dx*dx+dz*dz<(r+o.w)**2
  const lx=max(0,abs(dx*o.a-dz*o.b)-o.w),lz=max(0,abs(dx*o.b+dz*o.a)-o.d)
  return lx*lx+lz*lz<r*r
}
export function overlap(x,y,z,r,h=1.65){
  const list=solidGrid.get(cell(x,z))
  if(!list)return null
  for(const o of list)if(!o.disabled&&y<o.top-.001&&y+h>o.bottom&&touches(o,x,z,r))return o
  return null
}
export function footing(x,z,y){
  // Let a swimmer pass under raised crossings, while a walker uses the deck.
  let floor=height(x,z)
  if(floor>y+.42&&(pier(x,z)||terrain(x,z)<.6))floor=terrain(x,z)
  const list=solidGrid.get(cell(x,z))
  if(list)for(const o of list)if(!o.disabled&&o.top<=y+.024&&o.top>floor&&touches(o,x,z,.306))floor=o.top
  return floor
}
// The separating axes of both rectangles. Sampling round patches along a car
// misses poles and corners when the player approaches diagonally.
export function boxHits(x,z,a,b,w,d,X,Z,A,B,W,D){
  const u=X-x,v=Z-z,c=abs(a*A+b*B),s=abs(a*B-b*A)
  return abs(u*a-v*b)<w+W*c+D*s&&abs(u*b+v*a)<d+D*c+W*s&&
    abs(u*A-v*B)<W+w*c+d*s&&abs(u*B+v*A)<D+d*c+w*s
}
export function overlapBox(x,y,z,a,b,w,d,h){
  const list=solidGrid.get(cell(x,z))
  if(!list)return null
  for(const o of list){
    if(o.disabled||y>=o.top-.001||y+h<=o.bottom)continue
    if(o.circle){
      const dx=x-o.x,dz=z-o.z
      if(max(0,abs(dx*a-dz*b)-w)**2+max(0,abs(dx*b+dz*a)-d)**2<o.w*o.w)return o
    }else if(boxHits(x,z,a,b,w,d,o.x,o.z,o.a,o.b,o.w,o.d))return o
  }
  return null
}

// Conservative clearance envelope for the rotor and tail. The same spatial
// index serves the camera, vehicle collision, and low-altitude flight.
export function flightFloor(x,z){
  const list=solidGrid.get(cell(x,z))
  let h=max(height(x,z),0)
  if(abs(x-83)<26&&abs(z-113)<19)h=max(h,46)
  if(abs(x+207)<9&&abs(z+604)<9)h=max(h,terrain(-207,-604)+62)
  if(abs(z+120)<14&&x>=100&&x<=464){
    const t=clamp(x,104,460)
    const cable=t<198?12+57*((t-104)/94)**1.62:t>367?12+57*((460-t)/93)**1.62:28+41*((t-282.5)/84.5)**2
    h=max(h,cable+4)
  }
  for(const s of [-1,1])for(const v of [-1,1])h=max(h,height(x+3*s,z+3*v))
  if(list)for(const o of list)if(!o.disabled&&o.top>h&&touches(o,x,z,5.1))h=o.top
  return h
}
