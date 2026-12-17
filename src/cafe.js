import * as T from 'three'
import {Batch,FACADE,WOOD,LIT,GLOW,PAINT} from './geo.js'
import {solid,platform} from './world.js'
import {rng,PI,sin,cos,tint} from './math.js'

// Local horizontal coordinates run parallel to the street. Negative depth
// goes into the building. Keep the floor, glass, door and collisions aligned.
export const cafeDepth=6.9
const inset=cafeDepth-4.2,door=.958,barFront=-2.003-inset
const lime=0xe6d6ba,teak=0x9a5831,bronze=0xad7e49,steel=0x312c29
const cream=0xffedd2,teal=0x203e39,leather=0x964727
const limestone=30

function counter(b,label){
  const r=rng(4113)
  for(const s of [-1,1])for(let i=0;i<3;i++){
    const y=1.19+i*.492,x=s*3.51
    b.box(x,y+.24,-4.088,4.12,.487,.067,0x6b391c,LIT)
    b.box(x,y,-3.89,4.26,.072,.428,0xb9773c,WOOD)
    b.box(x,y+.409,-3.82,4.092,.019,.082,0xfdb95d,GLOW)
    for(let j=0;j<18;j++){
      if(r()<.137)continue
      const u=x-1.91+j*.223+r(-.046,.048),h=r(.135,.247),z=r(-3.976,-3.837)
      const bottle=r.pick([0x4c351d,0x354027,0x773c1e,0x533a31,0xc08137,0x959572])
      const base=y+.038,w=r(.038,.054)
      b.rings([[base,w*.91,w*.91,u,z],[base+.009,w,w,u,z],[base+h*.77,w,w,u,z],
        [base+h,w*.47,w*.47,u,z],[base+h+.073,.019,.019,u,z]],bottle,PAINT,10)
      b.pole(u,base+h+.061,z,.021,.022,r.pick([bronze,teal,0x762619]),8)
      const paper=r.pick([0xe3c494,0xecdcb3,teal,0xb14826])
      b.pole(u,base+h*.19,z,w+.001,h*.441,paper,10)
      b.face(u,base+h*.45,z+w+.002,.049,.008,paper===teal?cream:steel)
      b.face(u,base+h*.34,z+w+.002,.034,.0028,bronze)
    }
  }
  b.box(0,1.85,-3.98,2.66,2.66,.25,0x243b35)
  label(b,0,2.613,-3.823,2.214,.767,'Marea',0xf3ac60,'hand')
  b.box(0,.577,-2.58,11.31,1.13,.77,0x7d4421,WOOD)
  for(let i=0;i<75;i++)b.box(i*.15-5.55,.61,-2.171,.082,.941,.103,r.pick([teak,0xb86f34,0xbf814e]),WOOD)
  b.box(0,1.145,-2.51,11.69,.122,1.014,lime,limestone)
  b.box(0,1.108,-2.002,11.691,.013,.008,0xb88541,PAINT)
  b.box(0,1.059,-2.069,11.49,.044,.048,0xffcb76,GLOW)
  for(const s of [-1,1]){
    b.box(s*6.79,.587,-2.61,1.9,1.163,.58,teak,WOOD)
    b.box(s*6.79,1.145,-2.589,1.91,.121,.767,lime,limestone)
    for(let i=0;i<4;i++){
      const x=s*(i+1)*1.336
      b.pole(x,.022,-1.593,.228,.043,steel,20)
      b.pole(x,.065,-1.593,.047,.674,bronze,12)
      b.pole(x,.725,-1.593,.241,.045,bronze,20)
      b.rings([[.768,.235,.235,x,-1.593],[.813,.26,.26,x,-1.593],
        [.864,.256,.256,x,-1.593],[.887,.223,.223,x,-1.593]],leather,0,22)
      for(let j=0;j<20;j++){
        const point=k=>[x+.184*sin(k*PI/10),.317,-1.593+.184*cos(k*PI/10)]
        b.rod(point(j),point(j+1),.012,bronze,6)
      }
      b.rod([x-.184,.317,-1.593],[x+.184,.317,-1.593],.013,bronze)
    }
  }
  label(b,0,2.137,-3.824,1.774,.144,'C A F É   D E L   M A R',0xffe6bf,'thin')
  for(const s of [-1,1])b.box(s*1.265,1.85,-3.837,.012,2.556,.046,bronze)
}

// An open pair of sliding doors between two runs of fixed glazing.
function arcade(world,b,half){
  const pane=new Batch().at(b.x,b.y,b.z,PI/2)
  const span=half-door
  for(const s of [-1,1]){
    const center=s*(door+span/2)
    pane.face(center,1.756,.038,span,3.257,0xffffff)
    for(let i=0;i<5;i++){
      const x=s*(door+i*span*.25)
      b.box(x,1.751,.062,.072,3.54,.15,steel)
      b.box(x,1.751,.145,.041,3.54,.031,bronze)
    }
    b.box(center,.114,.071,span,.186,.134,bronze)
    b.pole(s*1.034,.819,.192,.023,.94,0xe9ba7b)
    for(const y of [.93,1.622])b.rod([s*1.034,y,-.089],[s*1.034,y,.197],.021,bronze)
    solid(b.x+.063,b.z-center,.212,span+.073,b.y-.11,3.61)
  }
  pane.face(0,3.11,.038,door*2,.7,0xffffff)
  const glass=new T.MeshStandardMaterial({metalness:.61,roughness:.093,
    color:0x769294,transparent:true,opacity:.242,side:T.DoubleSide,
    depthWrite:false,envMapIntensity:1.591})
  glass.forceSinglePass=true
  world.scene.add(pane.mesh(glass,false))
  b.box(0,2.751,.092,half*2,.08,.134,steel)
  b.box(0,.012,.14,door*2,.025,.27,bronze)
  b.box(0,2.971,.149,1.384,.355,.101,teal)
  world.label(b,0,2.971,.207,1.088,.237,'A B I E R T O',0xffe6ae,'thin')
  b.pole(-.81,2.396,.01,.003,.316,steel,4)
  b.rings([[2.327,.057,.057,-.81,.01],[2.354,.04,.04,-.81,.01],
    [2.403,.031,.031,-.81,.01],[2.415,.011,.011,-.81,.01]],0xd49837,PAINT,16)
  b.oval(-.81,2.324,.01,.016,.018,.016,bronze,1,true)
  solid(b.x+.065,b.z,.19,2*door,b.y+2.71,.788)
}

function pendant(b,x,z,h,r){
  b.pole(x,h+.022,z,.009,3.427-h,steel,6)
  b.pole(x,3.379,z,.071,.071,bronze,12)
  b.pole(x,h+.015,z,.042,.119,bronze,9)
  b.oval(x,h-.087,z,.101,.139,.101,0xffd294,2,true,GLOW)
  b.rings([[h-.084,r,r,x,z],[h-.016,r*.792,r*.792,x,z],
    [h+.037,r*.35,r*.35,x,z],[h+.065,.039,.039,x,z]],teal,0,26,true,false)
  b.pole(x,h-.102,z,r,.021,bronze,26)
  b.pole(x,h-.107,z,r*.936,.005,0xffbf70,26,r*.936,GLOW)
}

function cup(b,x,y,z,c){
  b.pole(x,y,z,.082,.013,cream,22,.09)
  b.pole(x,y+.011,z,.09,.003,bronze,22)
  b.pole(x,y+.013,z,.085,.002,cream,22)
  b.rings([[y+.013,.031,.031,x,z],[y+.034,.047,.047,x,z],
    [y+.076,.051,.051,x,z],[y+.081,.05,.05,x,z]],c,PAINT,24)
  b.pole(x,y+.081,z,.05,.002,cream,22)
  b.pole(x,y+.083,z,.045,.002,0x8c4a26,24)
  for(let i=0;i<3;i++){
    const r=.024-.008*i
    for(const s of [-1,1])b.oval(x+s*r*.47,y+.086+i*.001,z-.014+i*.013,r*.69,.001,r*.423,cream,1,true)
  }
  b.rod([x,y+.089,z-.028],[x,y+.089,z+.025],.002,cream,4,.001)
  b.rod([x+.068,y+.02,z-.044],[x+.068,y+.02,z+.066],.0035,bronze,6,.006)
  b.oval(x+.068,y+.021,z-.044,.011,.005,.017,bronze,1,true,PAINT)
  for(let i=0;i<7;i++){
    const pt=t=>[x-.044-.026*sin(t*PI/7),y+.052+.017*cos(t*PI/7),z]
    b.rod(pt(i),pt(i+1),.005,c,5)
  }
}

function bouquet(b,x,y,z){
  b.rings([[y,.067,.067,x,z],[y+.016,.081,.081,x,z],
    [y+.171,.084,.084,x,z],[y+.218,.038,.038,x,z],
    [y+.266,.037,.037,x,z]],0x10726b,PAINT,24)
  for(const h of [.023,.154,.167,.259]){
    const r=h<.2?.085:.04
    b.pole(x,y+h,z,r,.005,0xe7bc6c,24)
  }
  for(let i=0;i<11;i++){
    const a=2.4*i,r=.066+.084*i/10,dx=sin(a)*r,dz=cos(a)*r
    const h=y+.512+.046*cos(i*2.013)-.014*i
    const end=[x+dx,h,z+dz]
    b.rod([x+.014*sin(a),y+.235,z+.014*cos(a)],end,.0037,0x456629,5)
    const base=[x+dx*.44,y+.308,z+dz*.44]
    const edge=[x+dx*1.52,y+.36+.052*cos(a*3),z+dz*1.52]
    for(const s of [-1,1]){
      b.tri(base,[x+dx+s*.024*cos(a),y+.37,z+dz-s*.024*sin(a)],edge,s<0?0x52763b:0x355d2c)
    }
    const petal=[0xf5492e,0xffd065,0xe76855,0xffebda][i%4]
    for(let j=0;j<7;j++){
      const t=a+j*PI*2/7
      b.oval(end[0]+sin(t)*.021,h+.013*cos(t),end[2]+cos(t)*.016,.015,.017,.013,petal,0,true)
    }
    b.oval(...end,.018,.018,.02,0xffb620,1,true)
  }
}

function counterService(b,label){
  const h=1.206
  // Coffee grinder, a two-group espresso machine and a stack of porcelain.
  b.box(-2.127,h+.078,-2.49,.914,.136,.533,steel)
  b.box(-2.127,h+.283,-2.342,.884,.34,.201,0x193e39)
  b.box(-2.127,h+.436,-2.486,.936,.168,.52,teal)
  for(const y of [.376,.521])b.box(-2.127,h+y,-2.223,.92,.012,.016,bronze)
  label(b,-2.127,h+.442,-2.214,.592,.126,'Marea',0xfed178,'hand')
  for(const s of [-1,1]){
    const x=-2.127+s*.227
    b.box(x,h+.33,-2.609,.094,.084,.093,steel)
    b.rod([x,h+.33,-2.607],[x+s*.094,h+.33,-2.831],.021,steel)
    for(let i=0;i<3;i++)b.pole(x+(i-1)*.134,h+.521,-2.399,.047,.082,cream,12,.033)
  }
  b.box(-2.829,h+.161,-2.55,.252,.32,.271,0x383531)
  b.pole(-2.829,h+.324,-2.55,.079,.208,0x5d331c,15,.137,WOOD)
  b.pole(-2.829,h+.53,-2.55,.142,.037,steel,15)
  for(const x of [.28,-1.317,4.104,-4.233])cup(b,x,h,-2.357,x<0?teal:cream)
  bouquet(b,-1.037,h,-2.732)
  // Two tiered trays of pastries, with curled ridges on each croissant.
  for(const x of [1.971,2.607]){
    b.pole(x,h,-2.419,.121,.027,teal,18)
    b.pole(x,h+.024,-2.419,.016,.41,bronze,10)
    for(const j of [0,1]){
      const y=h+.112+j*.217
      b.pole(x,y,-2.419,.237-j*.043,.019,cream,20)
      for(let k=0;k<4;k++){
        const a=k*PI*.5+j*.7
        for(let l=-3;l<=3;l++){
          const radius=.138-j*.023-.0048*l*l
          const X=x+radius*sin(a)+l*.027*cos(a),Z=-2.419+radius*cos(a)-l*.027*sin(a)
          b.oval(X,y+.049-.002*l*l,Z,.036-.002*l*l,.03-.002*l*l,.036-.002*l*l,
            l%2?0xc57427:0xf0a145,0,true)
        }
      }
    }
  }
  b.box(.861,h+.173,-2.38,.438,.346,.065,bronze)
  b.face(.861,h+.173,-2.345,.41,.319,0x202724)
  label(b,.861,h+.234,-2.339,.348,.079,'Cortado',0xffda93,'hand')
  label(b,.861,h+.118,-2.339,.27,.078,'2,50 €',cream,'thin')
}

function seating(b,s,half){
  const x=s*(half-.423)
  b.box(x,.237,-2.327,.756,.43,3.815,teak,WOOD)
  b.box(x+s*.311,.713,-2.327,.201,1.105,3.829,teal)
  for(let i=0;i<16;i++){
    const z=-4.093+i*.234
    b.oval(x+s*.242,.862,z,.117,.422,.134,0x21544b,1,true)
    b.box(x,.468,z,.729,.112,.228,0x28635d)
  }
  solid(b.x-2.327,b.z-x,3.83,.784,b.y,1.282)
  for(const i of [0,1]){
    const z=-1.342-i*1.949,u=s*(half-1.157)
    b.pole(u,.028,z,.281,.048,steel,20)
    b.pole(u,.071,z,.054,.678,bronze,10)
    b.pole(u,.716,z,.461,.066,teak,28,.477,WOOD)
    b.pole(u,.782,z,.475,.017,bronze,28)
    b.pole(u,.799,z,.471,.009,0xece0c7,28,.471,limestone)
    cup(b,u+s*.192,.808,z+.083,teal)
    b.box(u,.816,z-.219,.21,.012,.156,cream)
    b.pole(u,.808,z,.047,.172,0xa9512e,14,.034)
    for(let j=0;j<5;j++){
      const pt=[u+.087*sin(j*2.39),1.133+.078*sin(j),z+.083*cos(j*2.39)]
      b.rod([u,.962,z],pt,.0033,0x556729,4)
      b.oval(...pt,.029,.035,.029,j%2?0xdb5a39:0xffe5a1,0,true)
    }
    solid(b.x+z,b.z-u,.96,.96,b.y,.83,0,true)
    pendant(b,u,z,2.156,.289)
  }
}

export function cafe(world,b,x,y,z,width){
  const half=width/2-.398
  world.cafe={x,z,half,depth:cafeDepth,station:x-inset-3.407,
    contains:p=>p.x<x&&p.x>x-cafeDepth&&Math.abs(p.z-z)<half&&p.y<y+3.46}
  if(world.u)world.u.uCafe.value.set(x,z,cafeDepth,half)
  platform(x-cafeDepth/2,z,cafeDepth,2*half,y+.021,0)
  b.at(x,y,z,PI/2)
  arcade(world,b,half)
  // Recessed tile floor framed in brass, fluted walnut ceiling.
  b.box(0,-.021,-cafeDepth/2,2*half,.082,cafeDepth,0xa5917a)
  b.flat(0,.022,-cafeDepth/2,2*half,cafeDepth,0xded1b6,29)
  b.box(0,3.54,-cafeDepth/2,2*half,.18,cafeDepth+.03,0x694129,WOOD)
  const r=rng(4114)
  for(let i=-38;i<=38;i++)b.box(i*.199,3.42,-3.41,.148,.061,6.81,tint(teak,r(.69,1.108)),WOOD)
  for(const s of [-1,1]){
    b.flat(s*5.724,.024,-2.253,.034,4.173,bronze)
    b.flat(0,.024,-2.253+s*2.087,11.484,.034,bronze)
    b.box(s*half,1.76,-cafeDepth/2,.32,3.52,cafeDepth,lime,FACADE)
    for(const y of [.23,1.46,3.22]){
      b.box(s*(half-.17),y,-cafeDepth/2,.079,.065,cafeDepth,bronze)
    }
    solid(x-cafeDepth/2+.198,z-s*half,cafeDepth+.46,.818,y-.17,3.735)
    seating(b,s,half)
    for(let i=1;i<=4;i++){
      const cx=x-inset-1.593,cz=z-s*i*1.336
      solid(cx,cz,.516,.516,y,.887,0,true)
      world.patches.push([cx,cz,1.38,1.24,0,.49])
    }
  }
  for(let i=-4;i<=4;i++)if(i)pendant(b,i*1.296,-4.687,2.573+.174*(i%2),.309)
  // Only low furniture should catch the player's feet, so keep the overhead
  // structures in their own volume. A pedestrian can walk under the soffit.
  solid(x+1.015,z,2.493,width+.18,y+3.413,.86)
  solid(x+barFront-.5,z,1.013,width-.54,y,1.206)
  b.at(x-inset,y,z,PI/2)
  b.face(0,1.78,-4.145,width,3.54,0x623720,WOOD)
  for(const s of [-1,1]){
    b.box(s*6.79,1.68,-3.91,2.204,3.34,.5,0xa77b53,WOOD)
    b.box(s*6.79,1.925,-3.62,1.36,1.67,.11,0xf6d8a2)
    b.face(s*6.79,1.925,-3.546,1.12,1.38,s>0?0xc65839:0x186964)
    b.oval(s*6.79,2.142,-3.519,.286,.286,.012,0xfed275,2,true,LIT)
    for(let i=0;i<5;i++){
      const v=1.836-i*.076
      b.face(s*6.79,v,-3.481,1.12,.049,0xeca46a)
    }
    world.label(b,s*6.79,1.369,-3.466,.946,.188,s>0?'Sol Pier':'Palm Beach',cream,'hand')
  }
  counter(b,world.label)
  // Keep the espresso machine, pastries and crockery out of distant tiles.
  const tableware=new Batch().at(x-inset,y,z,PI/2)
  counterService(tableware,world.label)
  world.addDetail(tableware,x,z,39)
  b.at(x,y,z,PI/2)
}
