import {height} from './world.js'
import {Batch,GLASS,LIT,PAINT,LIGHT,CHROME,GLOW} from './geo.js'
import {PI,TAU,sin,cos,min,max,abs,mix,tint,blend,clamp} from './math.js'
const black=0x191b21,trim=0x24262c,rubber=0x16161b,chrome=0xbbc5c6,darkGlass=0x152531
const hero=0xe72216
export const colors=[hero,0xffb025,0xe9ebe5,0x217579,0x254972,0xb5c4c6,0xc23730,0x414653,0x559bba]

// Cross sections along the wheelbase. The lower edge follows the wheel openings.
function body(b,sections,color){
  let last
  for(const [z,w,low,belt,top] of sections){
    const row=[[-w*.91,low,z],[-w,low+.058,z],[-w,belt-.085,z],[-w*.95,belt,z],[-w*.79,top,z],[0,top+.018,z],[w*.79,top,z],[w*.95,belt,z],[w,belt-.085,z],[w,low+.058,z],[w*.91,low,z]]
    if(last)for(let i=0;i<row.length-1;i++){
      const c=i===0||i===9?tint(color,.63):color
      b.quad(last[i],row[i],row[i+1],last[i+1],c,PAINT)
    }
    last=row
  }
  for(const [z,w,low,belt,top] of [sections[0],sections.at(-1)]){
    b.face(0,(low+belt)*.5,z,w*1.88,belt-low,color,PAINT)
    b.face(0,(belt+top)*.5,z,w*1.61,top-belt+.022,color,PAINT)
  }
}
function wheel(b,x,y,z,s,r,detail){
  // Separate axles allow the tyre contact patches to track the ground
  // independently of the suspension movement of the chassis.
  if(b.wheels){
    const part=new Batch()
    wheel(part,0,0,0,s,r,detail)
    b.wheels.push({part,x,y,z,r})
    return
  }
  const n=detail?28:10,p=(a,R,d)=>[x+s*d,y+R*cos(a),z+R*sin(a)]
  for(let i=0;i<n;i++){
    const a=TAU*i/n,c=TAU*(i+1)/n
    const bands=detail?[[r,-.15,r,.086,0x19181d],[r,.086,r*.93,.128,0x292831],[r*.93,.128,r*.739,.131,0x222227],[r*.739,.131,r*.695,.148,0xd3dadb],[r*.695,.148,r*.642,.133,0x788087],[r*.642,.133,r*.641,.092,0x383c44]]:[[r,-.12,r,.103,rubber],[r,.103,r*.69,.111,trim]]
    for(const [R,l,Q,m,col] of bands)b.quad(p(a,R,l),p(c,R,l),p(c,Q,m),p(a,Q,m),col,col===0xd3dadb?CHROME:0)
    b.tri(p(a,r*.692,.094),p(c,r*.692,.094),p(0,0,.094),detail?0x2b2e31:0xbec5c8)
    if(detail)b.tri(p(a,r*.52,.107),p(c,r*.52,.107),p(0,0,.107),0x6a696c)
  }
  if(!detail){
    for(let i=0;i<5;i++){
      const a=i*TAU/5
      b.tri(p(a-.39,r*.528,.102),p(a+.39,r*.528,.102),p(a,r*.13,.103),0x29323d)
    }
    return
  }
  b.box(x+s*.115,y+.02,z+.146,.026,.186,.062,0xda2313)
  for(let i=0;i<5;i++){
    const a=i*TAU/5
    for(const q of [-1,1]){
      const root=p(a+q*.4,.043,.15),mid=p(a+q*.055,.037,.157),outer=p(a+q*.19,r*.692,.137),tip=p(a+q*.34,r*.692,.141)
      b.quad(root,mid,outer,tip,0xe6e1d5,CHROME)
    }
  }
  b.rod(p(0,0,.124),p(0,0,.166),.055,0x24242a,12,.05,0,true)
  b.rod(p(0,0,.166),p(0,0,.17),.025,0xffb82b,8,.025,0,true)
}

function coupe(b,color,label){
  const c=color
  body(b,[[-2.29,.854,.178,.478,.53],[-2.18,.974,.14,.545,.59],[-1.88,.989,.13,.635,.675],[-1.77,.997,.195,.673,.694],[-1.72,1.008,.39,.69,.703],[-1.62,1.01,.551,.72,.731],[-1.46,1.018,.652,.745,.762],[-1.256,1.02,.656,.756,.779],[-1.095,1.008,.573,.75,.765],[-.994,1.003,.39,.739,.76],[-.968,.985,.16,.733,.753],[-.81,.982,.148,.734,.766],[.62,.983,.15,.753,.782],[.935,1.019,.151,.796,.83],[.959,1.031,.422,.808,.844],[1.058,1.04,.59,.831,.855],[1.21,1.053,.675,.841,.862],[1.43,1.055,.687,.84,.859],[1.59,1.047,.61,.834,.852],[1.71,1.036,.442,.826,.843],[1.74,1.03,.168,.817,.84],[1.97,1.022,.177,.802,.823],[2.22,.978,.21,.763,.78],[2.25,.931,.23,.743,.769]],c)
  b.box(0,.29,0,1.727,.29,4.388,black)
  b.box(0,.496,0,1.69,.314,3.8,black)
  for(const s of [-1,1]){
    wheel(b,s*.889,.333,-1.354,s,.333,true);wheel(b,s*.917,.347,1.35,s,.347,true)
    b.box(s*.946,.163,0,.117,.086,1.952,c,PAINT)
    b.box(s*.968,.108,0,.113,.044,2.025,trim)
    b.quad([s*.994,.29,.26],[s*1.034,.32,.937],[s*1.034,.63,.94],[s*.994,.55,.416],black)
    for(let i=0;i<4;i++){
      const y=.32+.068*i
      b.rod([s*1.006,y,.30+i*.043],[s*1.046,y+.037,.946],.018,c,5,.018,PAINT)
    }
    b.box(s*.985,.631,.218,.019,.036,.179,trim)
    b.rod([s*.891,.705,-.55],[s*1.044,.819,-.532],.029,trim)
    b.oval(s*1.083,.836,-.539,.135,.062,.105,c,1,true,PAINT)
    b.oval(s*1.092,.837,-.459,.099,.043,.025,0x8797a0,1,true,CHROME)
    // Tinted side glass, window seals and raked roof pillars.
    b.quad([s*.887,.755,-.947],[s*.89,.789,.901],[s*.687,1.217,.601],[s*.672,1.215,-.218],darkGlass,GLASS)
    b.rod([s*.89,.755,-.934],[s*.677,1.213,-.206],.036,c,6,.041,PAINT)
    b.rod([s*.891,.783,.386],[s*.674,1.205,.283],.024,black,5)
    b.rod([s*.893,.749,-.934],[s*.902,.798,.925],.023,trim)
    b.quad([s*.895,.79,.79],[s*.9,.84,1.614],[s*.718,1.199,.654],[s*.674,1.212,.536],c,PAINT)
    b.quad([s*.894,.833,1.62],[s*.615,.87,1.62],[s*.589,1.22,.606],[s*.702,1.209,.613],c,PAINT)
    b.quad([s*.918,.573,-2.14],[s*.57,.608,-2.09],[s*.529,.719,-1.638],[s*.91,.711,-1.656],tint(c,.86),PAINT)
    b.face(s*.678,.433,-2.298,.353,.128,0xffedc5,LIGHT)
    b.face(s*.892,.372,-2.292,.136,.083,0xff952d,LIGHT)
    b.box(s*.81,.162,-2.168,.282,.112,.237,black)
  }
  b.quad([-.878,.753,-.976],[.878,.753,-.976],[.673,1.211,-.214],[-.673,1.211,-.214],darkGlass,GLASS)
  b.quad([-.68,1.208,-.244],[.68,1.208,-.244],[.708,1.211,.634],[-.708,1.211,.634],c,PAINT)
  b.box(0,1.211,.18,1.37,.043,.875,c,PAINT)
  b.quad([-.624,.842,1.69],[.624,.842,1.69],[.613,1.21,.615],[-.613,1.21,.615],black,GLASS)
  for(let i=0;i<9;i++)b.box(0,1.199-i*.04,.701+i*.115,1.257,.024,.096,0x242b31)
  b.box(0,.245,-2.289,1.63,.163,.024,black)
  b.box(0,.110,-2.179,1.93,.069,.29,trim)
  // Tail: inset panel, running lights, vents, exhausts, registration and wing.
  b.box(0,.614,2.239,1.816,.209,.081,0x291e23)
  b.box(0,.47,2.244,1.882,.06,.073,c,PAINT)
  b.box(0,.228,2.211,1.847,.16,.112,trim)
  b.box(0,.365,2.267,.571,.214,.052,black)
  b.face(0,.369,2.296,.503,.163,0xffe6a3,LIT)
  label(b,0,.373,2.3,.423,.127,'AZUL 01',0x1d3043)
  label(b,0,.609,2.286,.355,.107,'V E L A',0xe8e4d7)
  for(const s of [-1,1]){
    for(let j=0;j<3;j++){
      b.box(s*(.381+.191*j),.612,2.284,.175,.151,.036,j===2?0xff431d:0xef1010,LIT)
      b.face(s*(.381+.191*j),.612,2.306,.137,.088,0x9a1016)
      b.face(s*(.381+.191*j),.62,2.309,.149,.024,0xff6139,GLOW)
    }
    b.box(s*.569,.364,2.253,.436,.115,.039,0x272326)
    for(let i=0;i<2;i++){
      const x=s*(.534+i*.154)
      b.rod([x,.196,2.179],[x,.196,2.349],.072,chrome,12,.07,CHROME,true)
      b.rod([x,.196,2.35],[x,.196,2.358],.057,black,12,.057,0,true)
    }
    b.box(s*.693,.891,2.034,.072,.256,.142,black)
    b.box(s*.944,1.018,2.021,.052,.109,.268,c,PAINT)
  }
  b.box(0,1.011,2.047,1.928,.055,.214,c,PAINT)
  b.box(0,.976,2.044,1.869,.023,.18,trim)
}

function traffic(b,c,type,detail,label){
  const suv=type===2,taxi=type===3,top=suv?1.735:1.425,rear=suv?1.79:1.42
  body(b,[[-2.28,.825,.172,.661,.719],[-2.04,.956,.15,.776,.82],[-1.041,.962,.154,.82,.872],[1.89,.969,.155,.852,.91],[2.208,.91,.204,.784,.85]],c)
  b.box(0,.247,0,1.884,.123,4.52,trim)
  b.box(0,.348,2.185,1.838,.116,.147,tint(c,.87),PAINT)
  b.box(0,.501,2.202,.662,.201,.079,trim)
  b.box(0,.702,2.208,1.782,.045,.039,chrome,CHROME)
  b.box(0,.577,-2.277,.898,.216,.063,trim)
  for(const s of [-1,1]){
    b.box(s*.723,.695,-2.241,.369,.05,.22,chrome,CHROME)
    b.box(s*.593,.651,2.237,.51,.193,.047,0x651419)
    b.face(s*.593,.684,2.267,.445,.087,0xfb2522,LIT)
    b.face(s*.507,.606,2.267,.249,.044,0xffd7b3,LIGHT)
    b.face(s*.73,.606,2.267,.161,.044,0xff9238)
    b.box(s*.722,.335,2.258,.21,.03,.016,0xe73924)
    b.box(s*.724,.218,2.24,.19,.076,.099,black)
    b.box(s*.966,.715,-.118,.029,.035,.157,chrome,CHROME)
    b.box(s*.966,.733,.976,.029,.035,.15,chrome,CHROME)
    if(suv){
      b.rod([s*.64,top+.067,-.49],[s*.64,top+.067,1.428],.042,trim,5)
      b.rod([s*.923,.857,1.08],[s*.798,top-.041,1.07],.033,trim,5)
    }
  }
  if(suv)b.box(0,top-.024,rear-.056,1.67,.086,.28,c,PAINT)
  b.face(0,.491,2.253,.51,.151,cream)
  label(b,0,.5,2.26,.438,.137,type===2?'SL 703':'CO 892',0x1a3246)
  label(b,0,.777,2.232,.361,.061,suv?'S I E R R A':'O R I O N',chrome)
  for(const s of [-1,1]){
    for(const z of [-1.416,1.395]){
      wheel(b,s*.922,.342,z,s,.342,detail)
    }
    b.quad([s*.92,.792,-1.3],[s*.92,.835,rear+.219],[s*.793,top-.044,rear-.141],[s*.77,top-.041,-.532],darkGlass,GLASS)
    for(const [z,t] of [[-1.31,-.534],[.19,.18],[rear+.22,rear-.13]])b.rod([s*.922,.806,z],[s*.781,top-.025,t],.047,c,4,.056,PAINT)
    b.box(s*.986,.946,-.907,.225,.083,.128,c,PAINT)
    b.box(s*.637,.607,-2.278,.392,.173,.046,0xfff6d5,LIGHT)
    b.box(s*.474,.61,-2.288,.085,.157,.081,0xffc258,LIGHT)
    b.box(s*.97,.48,0,.022,.052,2.0,trim)
  }
  b.quad([-.921,.821,-1.31],[.921,.821,-1.31],[.77,top,-.52],[-.77,top,-.52],darkGlass,GLASS)
  b.quad([-.921,.861,rear+.245],[.921,.861,rear+.245],[.784,top,rear-.121],[-.784,top,rear-.121],darkGlass,GLASS)
  b.box(0,top-.011,(rear-.653)*.5,1.583,.079,rear+.394,c,PAINT)
  b.box(0,.444,-2.291,1.27,.17,.027,black)
  for(let i=0;i<3;i++)b.box(0,.508+i*.069,-2.314,.777,.022,.021,0x879399,CHROME)
  if(taxi){
    b.box(0,top+.136,.24,.647,.203,.26,0xffc42c,LIT)
    label(b,0,top+.142,.38,.469,.189,'TAXI',black)
    for(const s of [-1,1])for(let i=0;i<13;i++)b.box(s*.975,.59,-.76+i*.123,.014,.101,.109,i%2?cream:black)
  }
}
const cream=0xf6ebd0
export function carMesh(world,color=hero,type=0,detail=true){
  const b=new Batch()
  b.wheels=[]
  if(!type)coupe(b,color,world.label);else traffic(b,color,type,detail,world.label)
  const mesh=b.mesh(world.mat)
  for(const {part,x,y,z,r} of b.wheels){
    const tyre=part.mesh(world.mat,false)
    tyre.position.set(x,y,z)
    tyre.userData={x,y,z,r}
    mesh.add(tyre)
  }
  world.scene.add(mesh)
  return mesh
}

export function wheels(car,live){
  const a=cos(car.yaw),b=sin(car.yaw)
  for(const tyre of car.mesh.children){
    const {x,y,z,r}=tyre.userData
    if(live){
      const road=height(car.x+x*a+z*b,car.z+z*a-x*b)
      const lift=road-car.y-x*sin(car.roll)*cos(car.pitch)+z*sin(car.pitch)
      tyre.position.y=y+clamp(lift,-.10,.074)
    }else tyre.position.y=y
    tyre.rotation.set(-car.travel/r,z<0?car.turn*.485:0,0,'YXZ')
  }
}
