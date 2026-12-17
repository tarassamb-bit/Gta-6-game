import * as T from 'three'
import {Batch,FACADE,WOOD,WINDOWS,GLASS,LIGHT,LIT,GLOW} from './geo.js'
import {solid} from './world.js'
import {cafe,cafeDepth} from './cafe.js'
import {rng,PI,sin,cos,tint} from './math.js'
import {garden} from './botanical.js'

const lime=0xe6d6ba,ivory=0xffefd7,teak=0x9a5831,bronze=0xad7e49,steel=0x312c29
const pavement=4.154
const leaves=[0x30471f,0x596f2b,0x364e22,0x536322,0x5c8032,0x3d5724]

// Bougainvillea cascades over the balcony. The small clusters change in
// length, hue, and exposure to light as they trail out of their pots.
export function cascade(b,x,y,z,width,seed,flower=0xc93353){
  const r=rng(seed)
  for(let i=0;i<width*7;i++){
    const dx=x+(i/(width*7)-.5)*width,length=r(.21,1.26),angle=r(0,6.28)
    const col=r.pick(leaves)
    for(let j=0;j<length*11;j++){
      const v=y+.16-j*.102,u=dx+.063*sin(angle+j*.72),w=z+.069*cos(angle+j*.55)
      for(let f=0;f<3;f++){
        const a=angle+j*2.41+f*2.07
        const hue=j<5&&r()<.32?flower:col
        const a0=[u,v,w],a1=[u+sin(a)*.172,v+r(-.18,.08),w+cos(a)*.123]
        b.quad(a0,[u+sin(a)*.064+.073*cos(a),v+.021,w+cos(a)*.043],a1,
          [u+sin(a)*.071-.063*cos(a),v-.069,w+cos(a)*.091],tint(hue,r(.74,1.36)),25,1,.065)
      }
    }
  }
}

// A small apartment hotel above a glazed café on the ocean side of the block.
export function marea(world,b,x,z,w,d){
  const r=rng(12754),a=PI/2,px=x+w/2,end=d/2,floors=4,h=4.46+floors*3.23
  const near=new Batch(),plants=new Batch()
  b.at(px,pavement,z,a);near.at(px,pavement,z,a);plants.at(px,pavement,z,a)
  b.box(0,1.9,-(w+cafeDepth)/2,d,3.8,w-cafeDepth,lime,FACADE)
  b.box(0,(h+3.62)/2,-w/2,d,h-3.62,w,0xeedbc1,FACADE,0xb89c7f)
  b.box(0,h+.25,-w/2,d+.44,.5,w+.44,ivory,FACADE)
  b.box(0,h+.53,-w/2,d-.35,.12,w-.46,0x948977)
  b.box(-1.22,h+1.6,-14,8,2.1,10,lime,FACADE)
  // Keep the full roof footprint for the map and helicopter. At street
  // level only the rear of the building is solid across its entire width.
  solid(x,z,w,d,pavement+3.45,h-2.81,0,false,true).custom=true
  solid(x-cafeDepth/2,z,w-cafeDepth,d,pavement-.36,3.82)
  // Set a deep window bay into each apartment, with a timber privacy
  // screen, slim metal balustrade and sun-warmed limestone deck.
  for(let f=0;f<floors;f++){
    const y=4.44+f*3.23
    b.box(0,y,-.021,d+.32,.322,3.338,ivory,FACADE,0xc0ad91)
    b.box(0,y-.178,.848,d-.2,.068,1.424,0x8e552b,WOOD)
    for(let i=0;i<4;i++){
      const X=(i-1.5)*(d-.4)/4
      b.box(X,y+1.536,.063,3.773,2.78,.154,0x53463b)
      b.face(X,y+1.541,.156,3.616,2.58,0x45646c,WINDOWS,2,1)
      for(const s of [-1,1])near.box(X+s*1.873,y+1.6,.618,.151,2.916,1.322,0xe9d5b8,FACADE,0xa48464)
      const louvre=((i+f)%3===0?1:-1)
      for(let j=0;j<(f===3?4:6);j++){
        near.box(X+louvre*(1.696-.17*j),y+1.594,.427,.094,2.87,.275,tint(teak,r(.83,1.12)),WOOD)
      }
      if((i+f)%3===0||i===0&&f<2){
        near.box(X,y+.389,1.234,2.95,.494,.526,0xe1ceae,FACADE,0x998675)
        cascade(plants,X,y+.644,1.548,2.806,9733+f*34+i,i===0?0xc22546:0xce5793)
      }
    }
    for(const s of [-1,1])b.box(s*(end-.193),y+1.612,.45,.422,3.22,2.035,lime,FACADE)
    for(const Y of [.284,1.196]){
      near.rod([-end+.156,y+Y,1.506],[end-.156,y+Y,1.506],.031,steel,6)
    }
    for(let i=0;i<=74;i++)near.box((d-.59)*(i/74-.5),y+.698,1.507,.029,1.012,.03,steel)
    for(let i=-3;i<4;i++)near.pole(i*2.35,y+2.993,.86,.077,.045,0xffcf81,8,.084,LIGHT)
  }
  for(const s of [-1,1]){
    b.box(s*(end-.26),1.977,-1.881,.53,4.234,4.597,lime,FACADE)
    b.box(s*(end-.26),2.101,.511,.338,.541,.249,bronze)
    b.box(s*(end-.26),2.101,.65,.202,.493,.093,0xffcd6e,GLOW)
  }
  b.box(0,h+.164,.52,d+.58,.42,2.48,ivory,FACADE)
  b.box(0,h-.107,.52,d+.38,.122,2.376,teak,WOOD)
  b.box(0,h+.716,.35,d,.832,.42,lime,FACADE)
  b.box(0,h+1.143,.35,d+.281,.121,.71,ivory)
  for(const j of [0,2,3]){
    const yaw=j*PI/2,len=j===3?d:w
    b.at(x+sin(yaw)*w/2,pavement,z+cos(yaw)*d/2,yaw)
    for(let f=0;f<floors;f++){
      const y=4.44+f*3.23
      b.box(0,y,.251,len,.329,1.12,ivory,FACADE)
      for(let k=1;k<=5;k++)b.face((k-3)*len/5,y+1.562,.028,len*.127,2.127,0x426471,WINDOWS,2,1)
    }
  }
  b.at(px,pavement,z,a)
  cafe(world,near,px,pavement,z,d)
  // Timber soffit, bronze fascia, lit edge and a double-sided blade sign.
  b.box(0,3.61,.886,d+.075,.272,2.546,teak,WOOD)
  b.box(0,3.945,1.996,d+.127,.709,.328,0x22302c)
  for(const y of [3.51,4.283])b.box(0,y,1.87,d+.261,.077,.724,bronze)
  near.box(0,3.564,2.179,d-.063,.037,.026,0xffbf69,LIT)
  world.label(near,0,3.984,2.198,3.512,1.268,'Marea',0xffda94,'hand')
  for(const s of [-1,1]){
    world.label(near,5.27*s,3.94,2.17,2.046,.39,s<0?'C A F É':'B I S T R O',0xffe6c1,'thin')
    for(let j=0;j<20;j++)near.box(s*(2.052+j*.094),3.939,2.184,.028,.569,.041,0xc58b4b)
    for(let j=0;j<4;j++)near.pole(s*(.966+j*1.893),3.431,1.582,.106,.066,0xffdd85,12,.113,LIGHT)
  }
  const pos=b.point(-6.19,2.621,1.216)
  for(const s of [-1,1]){
    near.at(...pos,s*PI/2+a)
    if(s>0)near.rod([0,0,-.098],[0,0,.098],.649,bronze,32,.649,0,true)
    near.rod([0,0,.102],[0,0,.119],.594,0x203e39,32,.594,0,true)
    world.label(near,0,.049,.128,1.02,.58,'Marea',0xffda8b,'hand')
  }
  near.at(...pos,a);near.pole(0,.551,0,.042,.364,steel)
  for(const side of [-1,1]){
    garden(plants,px+.58,pavement+.577,z+side*7.37,8856+side,.547)
    near.at(px+.58,pavement,z+side*7.37)
    near.pole(0,0,0,.364,.59,0x89503c,14,.48)
    near.pole(0,.521,0,.492,.086,0xd78f66,14)
    solid(px+.58,z+side*7.37,.948,.948,pavement,.973,0,true)
  }
  world.addDetail(near,px,z,109)
  world.addDetail(plants,px,z,78)
}

// Hotel lobby follows the original rounded slab. Local +Z points into the
// street on the straight section, with a swept window at the corner.
export function brisaLobby(world,b,px,z,r,pt){
  const [x0,z0]=[px-r,z+6.16],windows=new Batch()
  const a=PI/2
  windows.at(x0,pavement,z0)
  b.at(x0,pavement,z0)
  for(let i=0;i<12;i++){
    windows.quad(pt(i,r,.21),pt(i+1,r,.21),pt(i+1,r,3.21),pt(i,r,3.21),0xffffff)
    const X=pt(i,r-1.247,0)
    if(i%3===0){
      b.pole(X[0],.021,X[2],.247,3.34,lime,14)
      for(const y of [.196,2.822])b.pole(X[0],y,X[2],.258,.106,bronze,14)
    }
    for(const y of [.274,2.712])b.rod(pt(i,r+.026,y),pt(i+1,r+.026,y),.027,bronze)
  }
  b.pole(0,0,0,r-.016,.041,0xc3ac8f,32)
  b.pole(0,.044,0,1.953,3.217,0x714124,24,1.953,WOOD)
  b.pole(0,1.61,0,2.04,.061,0xffd988,24,2.04,GLOW)
  for(let i=0;i<3;i++){
    const c=pt(1.7+i*4,4.27,0)
    b.pole(c[0],2.42,c[2],.012,.78,bronze)
    b.oval(c[0],2.29,c[2],.222,.222,.222,0xffce81,2,true,GLOW)
    const u=pt(2+i*4,3.11,0)
    b.pole(u[0],.048,u[2],.426,.334,0x824227,12)
    b.pole(u[0],.382,u[2],.459,.094,0xecc392,12)
  }
  b.at(px,pavement,z,a)
  windows.at(px,pavement,z,a);windows.face(0,1.651,.034,12.32,3.171,0xffffff)
  const pane=windows.mesh(new T.MeshStandardMaterial({metalness:.71,roughness:.138,
    transparent:true,opacity:.293,color:0x9caab2,depthWrite:false,envMapIntensity:1.482}),false)
  world.scene.add(pane)
  b.box(0,.038,-2.576,12.667,.062,5.48,0xb7a58d,FACADE)
  b.box(6.036,1.672,-2.519,.223,3.341,5.55,lime,FACADE)
  b.box(0,1.589,-5.128,12.547,3.195,.35,0x532f23,WOOD)
  b.box(0,3.241,-2.323,12.58,.247,5.387,0x604633,WOOD)
  for(let i=-23;i<=23;i++)b.box(i*.249,1.619,-4.917,.118,3.18,.118,0xaa6c42,WOOD)
  b.box(0,1.667,-4.7,4.28,2.61,.376,0x23403c)
  world.label(b,0,2.122,-4.492,3.23,1.21,'Brisa',0xffda8c,'hand')
  b.box(0,.63,-2.862,6.51,1.127,.916,0x836049,WOOD)
  b.box(0,1.162,-2.851,6.763,.137,1.102,ivory,FACADE)
  b.box(0,.925,-2.388,6.491,.051,.041,0xffac55,GLOW)
  for(const s of [-1,1]){
    b.box(s*1.72,1.56,.082,.122,3.106,.151,bronze)
    b.pole(s*.168,.761,.164,.035,.92,bronze,7)
    for(const y of [.788,1.66])b.rod([s*.168,y,.069],[s*.168,y,.195],.026,bronze)
    for(let i=0;i<4;i++){
      const X=s*(i*1.563+.738)
      b.pole(X,2.539,-1.052,.011,.653,bronze,5)
      b.oval(X,2.38,-1.052,.142,.142,.142,0xffc15e,1,true,GLOW)
    }
    b.box(s*4.635,.39,-2.175,1.632,.571,1.27,0xb36443)
    b.box(s*4.635,.887,-2.57,1.658,.53,.321,0xd78e58)
  }
  b.box(0,1.63,.092,.084,3.12,.088,bronze)
  b.box(0,2.72,.094,12.374,.066,.094,bronze)
}

export function portico(world,b,px,z){
  const a=PI/2,green=0x143635
  b.at(px,pavement,z,a)
  // Recessed gold pinstripes, a fluted copper edge and warm downlights.
  b.box(0,3.747,1.54,8.527,1.101,3.566,green)
  b.box(0,3.14,1.469,8.883,.193,3.841,0x7d4924,WOOD)
  b.box(0,3.248,1.471,8.823,.061,3.823,0xfcc06d,LIT)
  b.box(0,4.32,1.423,8.98,.158,3.932,ivory,FACADE)
  b.box(0,4.201,1.481,8.846,.071,3.818,bronze)
  world.label(b,0,3.756,3.341,3.594,1.218,'Brisa',0xffd286,'hand')
  for(const s of [-1,1]){
    b.at(px,pavement,z,a)
    for(let j=0;j<20;j++)b.box(s*(2.069+j*.107),3.727,3.351,.036,.742,.106,bronze)
    for(let j=0;j<6;j++)b.pole(s*(.381+j*.673),3.026,3.018,.081,.047,0xffbd6f,12,.081,GLOW)
    b.pole(s*3.79,0,2.44,.145,3.132,0x735138,14)
    for(const y of [0,.284,2.776,2.936])b.pole(s*3.79,y,2.44,.193,.111,bronze,14,.187)
    solid(px+2.44,z-s*3.79,.356,.356,pavement,3.19,0,true)
    b.pole(s*2.761,0,.733,.34,.742,0x393631,16,.47)
    b.pole(s*2.761,.673,.733,.486,.074,bronze,16)
    solid(px+.733,z-s*2.761,.96,.96,pavement,1.27,0,true)
    const flowers=new Batch()
    garden(flowers,px+.733,pavement+.748,z-s*2.761,111566+s,.559)
    world.addDetail(flowers,px,z,61)
    b.at(px+1.57,pavement,z-4.287*s,a+s*PI/2)
    world.label(b,0,3.744,.019,2.711,.549,'H O T E L',0xffdc9f,'thin')
  }
  b.at(px,pavement,z,a)
}
