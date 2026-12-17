import {storefront} from './storefronts.js'
import {spray} from './city-trees.js'
import {recordShop} from './records.js'
import {marea} from './oceanfront.js'
import {brisa,surfShop,highrise,crown,terraces} from './architecture.js'
import {Batch,GLASS,DISPLAY,WINDOWS,PRINT,LIT,STRIP,WOOD,CHROME,FACADE,LIGHT,PAVE,BRICK} from './geo.js'
import {cityX,cityZ,solid,terrain,platform} from './world.js'
import {rng,PI,sin,cos,max,min,tint,blend,abs,round,TAU,clamp} from './math.js'
import {park} from './gardens.js'
import {cityHall,gardenTower} from './centro.js'

const ivory=0xfff1d8,iron=0x323d45,glass=0x356075,white=0xf5f2e9
const plaster=[0xffbd9d,0xf5dbb6,0xf8dccd,0xffddb4,0xe8ecdd,0x93d7ce,0xeee4cd,0xfaeee3,0xe5a09a]
const accents=[0xd84337,0x148b8a,0xe17042,0x3c7883,0xe25b6f,0x427175,0xe9a334,0x4e738f]
const petals=[0xf05a6e,0xffc84a,0xfff0d6,0xe25a44]
const shops=['MAREA','EL SOL','C A F É','RIVIERA','PARADISO','SURF CLUB','AZÚCAR','C I E L O','DELI','COSTA','LAGUNA','OASIS','PALMA','MARINO','RECORDS','LIMÓN','TERRAZA','FLORA']
function tower(b,x,z,w,d,floors,c,seed,luxury=false){
  const r=rng(seed*2731),h=floors*3.23+4
  // The waterfront has pale horizontal sunshades. Inland, staggered
  // limestone piers and bronze fins frame longer stretches of glass.
  const style=luxury?2:r.pick([0,1,2,3])
  const levels=luxury?3:style===2||floors>=16&&style===1?2:1
  const trim=[blend(c,ivory,.52),0x935331,0xe6d9bb,0x296067][style]
  const edge=[0x265b63,0xe3aa68,0x90714c,0x87bbab][style]
  const window=[0x478698,0x3e6576,0x3f677f,0x327f80][style]
  let W=w,D=d
  b.at(x,4.14,z)
  b.box(0,2,0,w,4,d,tint(c,.87),FACADE,tint(c,.59))
  for(let i=0;i<levels;i++){
    const start=round(floors*i/levels),count=round(floors*(i+1)/levels)-start
    const fh=count*3.23,y=4+start*3.23
    W=w-i*3.25;D=d-i*3.25
    b.at(x,4.14,z)
    b.box(0,y+fh*.5,0,W,fh,D,c,FACADE,tint(c,.76))
    for(let j=0;j<4;j++){
      const u=j%2?D:W,v=(j%2?W:D)*.5,a=j*PI/2
      b.at(x,4.14,z,a)
      const bays=round((u-.48)/(style===1?2.45:3.38))
      b.face(0,y+fh*.5,v+.024,u-.48,fh-.16,window,WINDOWS,bays*2,count)
      if(!i){
        b.face(0,1.98,v+.046,u-.68,3.8,glass,DISPLAY,round(u/2.5),1)
        b.box(0,3.932,v+.12,u+.71,.27,.87,trim)
        for(const s of [-1,1])b.box(s*(u*.5-.24),1.96,v+.138,.55,3.92,.41,trim)
      }
      if(style===0||style===3){
        const every=style===3?3:1
        for(let f=every;f<count;f+=every){
          b.box(0,y+f*3.23,v+.233,u+.94,.23,.91,trim)
          if(style===3)b.box(0,y+f*3.23-.31,v+.097,u+.44,.39,.39,edge)
        }
        // A pair of vertical service cores breaks the horizontal rhythm.
        for(const s of [-1,1]){
          const X=(style===0?u*.401:u*.254)*s
          b.box(X,y+fh*.5,v+.29,style===0?.73:1.55,fh,.81,trim)
          b.face(X,y+fh*.5,v+.706,.16,fh-.14,edge)
        }
      }else{
        for(let l=0;l<=bays;l++){
          const X=(u-.48)*(l/bays-.5),raised=l===0||l===bays||l===Math.floor(bays*.5)
          const tip=style===2&&raised&&i===levels-1?1.41:0
          b.box(X,y+(fh+tip)*.5,v+.279,raised?.473:.234,fh+tip,.802,trim)
          b.face(X,y+(fh+tip)*.5,v+.69,raised?.159:.071,fh+tip-.52,edge)
        }
        for(let f=4;f<count;f+=4)b.box(0,y+f*3.23,v+.071,u+.23,.444,.348,edge)
      }
      b.face(0,y+fh-.298,v+.065,u-.62,.148,style===3?0xa4e3cd:0xffcb82,LIT)
    }
    b.at(x,4.14,z)
    b.box(0,y+fh,0,W+1.31,.326,D+1.31,style===1?edge:white)
    b.box(0,y+fh+.28,0,W+.63,.255,D+.63,trim)
    b.box(0,y+fh+.457,0,W-.56,.14,D-.56,0x858f90)
  }
  // The crown and mechanical equipment sit on the final setback.
  const cap=style===2?5.82:style===1?3.29:2.26,cw=W*.54,cd=D*.54
  b.box(0,h+.5+cap*.5,0,cw,cap,cd,trim,FACADE)
  b.box(0,h+cap+.53,0,cw+.7,.33,cd+.7,style===3?edge:white)
  for(let j=0;j<4;j++){
    const len=j%2?cd:cw,v=(j%2?cw:cd)*.5
    b.at(x,4.14,z,j*PI/2)
    b.face(0,h+.48+cap*.5,v+.022,len-.38,cap-.33,window,WINDOWS,round(len/1.49))
    for(let m=-2;m<=2;m++)b.box(m*len*.191,h+.48+cap*.5,v+.062,.161,cap,.279,trim)
    b.face(0,h+cap+.32,v+.223,len+.35,.122,0xffcb8d,LIT)
  }
  b.at(x,4.14,z)
  solid(x,z,w,d,3,h+1.665,0,false,true)
  solid(x,z,cw+.7,cd+.7,h+4.64,cap+.2)
  if(luxury){
    b.pole(0,h+cap+.64,0,.231,10,iron,8,.042)
    b.pole(0,h+cap+10.64,0,.123,.36,0xff4a22,8,.087,LIGHT)
    solid(x,z,.48,.48,4.78+h+cap,10.36,0,true)
  }
  roofClutter(b,x,z,W-.8,D-.8,4.14+h+.52,seed*17+5,true,cw*.5+.67,cd*.5+.67)
}
// Rooftop dressing: air handlers, solar arrays, water tanks, planted
// parapets, vents and masts break up the skyline silhouette.
function roofClutter(b,x,z,w,d,y,seed,rich=true,keepX=1.5,keepZ=1.5){
  const r=rng(seed),ex=w*.5-.55,ez=d*.5-.55
  const free=(u,v)=>Math.abs(u)>keepX||Math.abs(v)>keepZ
  const spot=(rad=1.2)=>{
    for(let t=0;t<16;t++){
      const u=r(-ex+rad,ex-rad),v=r(-ez+rad,ez-rad)
      if(free(u,v))return [u,v]
    }
    return [ex*.72,ez*.72]
  }
  b.at(x,y,z)
  const units=rich?round(r(2,4.2)):2
  for(let i=0;i<units;i++){
    const [u,v]=spot(1.6),uw=r(1.5,2.5),ud=r(1.1,1.8),uh=r(.72,1.2)
    b.box(u,uh*.5,v,uw,uh,ud,0x9aa0a0,FACADE,0x7c8384)
    b.box(u,uh+.03,v,uw-.16,.07,ud-.16,0x6c7373)
    b.oval(u+r(-.25,.25),uh+.075,v,r(.28,.4),.05,r(.24,.36),0x2e3639,0,true)
    for(let k=0;k<3;k++)b.box(u,uh*(.28+k*.24),v+ud*.5+.012,uw*.72,.05,.035,0x5e6667)
  }
  if(rich||r()<.55){
    const cols=round(r(2,4.2)),rows=round(r(1,2.2)),pw=1.15,pd=1.5,tilt=.32
    let px=r(-ex+cols*.7,ex-cols*.7),pz=ez-r(.9,Math.max(1,ez-rows*.95))
    px=clamp(px,-ex+cols*.7,ex-cols*.7);pz=clamp(pz,-ez+rows*1.,ez-rows*1.)
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const lx=px+(i-(cols-1)/2)*1.29,lz=pz-(j-(rows-1)/2)*1.78
      if(Math.abs(lx)+pw*.5>ex||Math.abs(lz)+pd*.5>ez||!free(lx,lz))continue
      b.quad([lx-pw*.5,.34,lz+pd*.5],[lx+pw*.5,.34,lz+pd*.5],[lx+pw*.5,.34+tilt,lz-pd*.5],[lx-pw*.5,.34+tilt,lz-pd*.5],0x17355a,GLASS,1,1,0,0,0x1f4874)
      for(const s of [-1,1]){
        b.box(lx+s*pw*.5,.25,lz+pd*.22,.055,.52,.055,0xb7bdc0)
        b.box(lx+s*pw*.5,.44,lz-pd*.22,.055,.7,.055,0xb7bdc0)
      }
    }
  }
  if(rich&&r()<.72){
    const s=r.pick([-1,1]),row=round(r(2.2,3.8)),span=row*1.7
    const lz=s*(ez-.55),lx0=r(-ex+span*.5,ex-span*.5)
    b.box(lx0,.36,lz,span,.72,1.02,0xcfc3ad,FACADE,0x9b9182)
    b.box(lx0,.75,lz,span-.16,.07,.88,0x3d3025)
    for(let i=0;i<row*2;i++){
      const lx=lx0+(i-(row*2-1)/2)*.8
      b.oval(lx,1.03,lz+r(-.16,.16),r(.4,.6),r(.34,.58),r(.4,.56),r.pick([0x4e822d,0x699234,0x2d6839,0x3d7a3c]),0,true)
      if(i%3===0)b.oval(lx,1.32,lz,.12,.11,.12,r.pick([0xf33864,0xffcec1,0xffa64d]),0,true)
    }
  }
  if((!rich&&r()<.78)||(rich&&r()<.32)){
    const [u,v]=spot(1.5)
    if(free(u,v)){
      const rad=r(.95,1.3),th=r(1.6,2.4)
      for(let a=0;a<4;a++)b.box(u+sin(a*PI/2)*rad*.6,th*.5+.3,v+cos(a*PI/2)*rad*.6,.15,th+.6,.15,0x4a5459)
      b.box(u,.32,v,rad*1.45,.14,rad*1.45,0x4a5459)
      b.pole(u,.62,v,rad,th,0x7c5d44,10,rad*.95)
      b.pole(u,.62+th,v,rad*1.04,.13,0x5b4534,10)
      b.pole(u,th+.75,v,rad*.34,.55,r.pick([0x6c757a,0x8a5a44]),8,rad*.12)
    }
  }
  for(let i=0;i<3;i++){
    const [u,v]=spot(.35)
    const hh=r(.45,.85)
    b.pole(u,.06,v,r(.11,.18),hh,0x9da3a3,6,.1)
    b.pole(u,.06+hh,v,r(.19,.25),.14,0x747c7d,6,.1)
  }
  if(rich){
    const [u,v]=spot(.3)
    const mh=r(3.8,6.8)
    b.pole(u,0,v,.075,mh,0x586266,5,.035)
    for(let k=0;k<3;k++)b.box(u,1.1+k*.95,v,.92-k*.19,.05,.05,0x586266)
    b.oval(u,mh+.08,v,.11,.12,.11,0xff3b2a,0,true,LIGHT)
  }
  b.at(x,4.14,z)
}

function hotelSign(b,label,x,y,z,accent){
  b.box(x,y,z,.89,8.35,1.64,accent)
  for(const s of [-1,1]){
    b.box(x+s*.403,y,z,.12,8.42,1.74,ivory,LIT)
    b.box(x+s*.47,y,z,.077,8.1,1.39,tint(accent,.77))
  }
  const pos=b.point(x,y,z),yaw=Math.atan2(b.s,b.co),{x:ox,y:oy,z:oz}=b
  for(const s of [-1,1]){
    b.at(...pos,yaw+s*PI/2)
    for(let i=0;i<5;i++)label(b,0,3.08-i*1.52,.526,1.07,1.69,'HOTEL'[i],0xffefa4)
  }
  b.at(ox,oy,oz,yaw)
}

function midrise(world,b,detail,x,z,w,d,floors,seed,beach){
  const {label}=world,r=rng(seed),c=beach?r.pick([0xffcec1,0xffdea6,0x81d0c3,0xf1dfbb]):r.pick(plaster)
  const accent=beach?r.pick([0x159695,0xe95549,0x099895,0xf06354]):r.pick(accents)
  const h=floors*3.21+4.57,style=r.pick([0,1,2]),balcony=beach||r()<.52,glazing=r.pick([0x377288,0x3c606f,0x38777e,0x3e718c])
  b.at(x,4.15,z)
  b.box(0,h/2,0,w,h,d,c,FACADE,tint(c,.78))
  b.box(0,h,0,w+.79,.44,d+.79,white)
  b.box(0,h+.47,0,w-.35,.65,d-.35,tint(c,.88))
  b.box(0,h+.83,0,w+.24,.2,d+.24,white)
  b.box(0,h+.96,0,w-1.3,.07,d-1.3,0x858784)
  b.box(0,h+1.47,0,w*.37,2.14,d*.31,tint(c,.8))
  roofClutter(b,x,z,w-1.5,d-1.5,4.15+h+1.0,seed*53+7,r()<.55,w*.19+.2,d*.16+.2)
  solid(x,z,w,d,3.7,h+1,0,false,true)
  for(let j=0;j<4;j++){
    const a=j*PI/2,u=j%2?d:w,v=j%2?w:d
    const px=x+sin(a)*v*.5,pz=z+cos(a)*v*.5
    b.at(px,4.15,pz,a);detail.at(px,4.15,pz,a)
    const n=max(2,round(u/3.5)),span=(u-1.1)/n
    const front=j%2?abs(px-round(px/80)*80)<17:abs(pz-round((pz-40)/80)*80-40)<17
    if(front){
      const stores=u>21?2:1,sw=(u-.8)/stores
      for(let k=0;k<stores;k++){
        const sx=sw*(k-(stores-1)*.5)
        detail.at(...b.point(sx,0,0),a)
        const color=k?r.pick(accents):accent,name=r.pick(shops),awning=r()>.24
        if(j===1&&beach&&z===260)recordShop(world,detail,sw)
        else storefront(detail,label,sw,color,name,seed+k+37*j,awning)
      }
      // The display windows, sills and door frame stand proud of the wall.
      solid(px+sin(a)*.27,pz+cos(a)*.27,u-.2,.54,4.15,3.3,a)
      detail.at(px,4.15,pz,a)
      if(j===1&&beach&&z>=220&&z<236)hotelSign(detail,label,u*.36,9.33,1.52,0xc43e36)
    }else{
      b.face(0,2.15,.05,u-1,3.53,glass,WINDOWS,n*2,1)
      for(let i=0;i<=n;i++)b.box(span*(i-n/2),2.14,.106,.23,4.32,.27,ivory)
    }
    b.box(0,4.57,.14,u+.48,.35,.72,white)
    for(let f=0;f<floors;f++){
      const y=4.75+f*3.21
      if(balcony||style===0)b.box(0,y+.045,.29,u+.56,.18,balcony?1.67:.72,white)
      for(let i=0;i<n;i++){
        const dx=span*(i-(n-1)/2),ww=span*(style===1?.67:.84),wh=balcony?2.54:1.88
        b.face(dx,y+1.43,.049,ww,wh,glazing,WINDOWS,2,1)
        if(front){
          detail.box(dx,y+1.46+wh*.5,.135,ww+.25,.13,.34,ivory)
          detail.box(dx,y+1.4-wh*.5,.158,ww+.26,.12,.43,white)
          for(const s of [-1,1])detail.box(dx+s*ww*.5,y+1.43,.078,.099,wh,.14,ivory)
        }
      }
      if(balcony){
        b.box(0,y+.63,.99,u-.48,.95,.056,style===1?0x62969a:tint(c,.86),style===1?GLASS:0)
        b.box(0,y+1.12,1,u-.36,.09,.13,white)
        for(let i=0;i<=n;i++)detail.box(span*(i-n/2),y+.63,.58,.11,1.15,.88,white)
      }
      // Change the planting by storey, independently of shop selection.
      if(front){
        for(let i=0;i<n;i++){
          const dx=span*(i-(n-1)/2)
          const hh=Math.abs(Math.sin(seed*12.9898+(dx+x)*7.31+4.1*j+f*22.87)*43758.5453)%1
          if(!balcony&&style===1){
            for(const s of [-1,1]){
              const x=dx+s*span*.414
              detail.box(x,y+1.43,.107,span*.133,1.976,.182,tint(accent,.68),WOOD)
              for(let k=0;k<5;k++)detail.face(x,y+.721+k*.346,.207,span*.111,.044,tint(accent,.41))
            }
          }
          if(hh<.32){
            const Y=y+(balcony?1.237:.553),Z=balcony?1.086:.336
            const flower=petals[(i+f+j+seed)%petals.length]
            detail.box(dx,Y,Z,span*.569,.274,.32,style===1?ivory:0xb36443,WOOD)
            detail.box(dx,Y+.115,Z,span*.59,.079,.369,style===1?white:0xe28353)
            for(let k=-1;k<=1;k++){
              const u=dx+k*span*.182
              spray(detail,u,Y+.236,Z+.079,.931,.838,k*.31,.171,k?0x527e32:0x699a34,f+i+k)
              detail.oval(u,Y+.38,Z+.153,.136,.099,.098,flower,0,true)
            }
          }
        }
      }
    }
    if(style===1||beach){
      for(const s of [-1,1])b.box(s*(u*.5-.28),(h+4.6)*.5,.4,.55,h-4.6,1.23,white)
      b.box(0,h-.51,.15,u+.52,.16,.63,accent)
    }
  }
}

export function city(world){
  let seed=501,clock
  for(let j=1;j<cityZ.length;j++)for(let i=1;i<cityX.length;i++){
    const x=cityX[i]-40,z=cityZ[j]-40,r=rng(++seed*43)
    if((i===3&&j===2)||(i===2&&j===5)||(i===1&&j===3)){park(world,x,z,seed);continue}
    const b=new Batch(),detail=new Batch()
    for(const s of [-1,1]){
      const beachfront=i===4&&s===1&&j>2
      const count=beachfront?3:2
      for(let f=0;f<count;f++){
        const space=60/count,px=x+s*15,pz=z+(f-(count-1)*.5)*space,w=beachfront?r(24.2,28.6):r(19.2,27.8),d=space-r(1.23,5.37)
        if(beachfront&&pz===240){r(1.35,5.4);marea(world,b,px,pz,w,d);continue}
        if(beachfront&&pz===220){brisa(world,b,detail,px,pz);continue}
        if(beachfront&&pz===180){surfShop(world,b,detail,px-1.6,pz);continue}
        if(i===2&&j===4&&f===1&&s===1){surfShop(world,b,detail,px,pz,true);continue}
        if(px===-135&&pz===-95){crown(world,b,detail,px,pz,w,d);continue}
        if(px===-25&&pz===-65||px===-185&&pz===-15||px===-55&&pz===65){
          highrise(world,b,detail,px,pz,w,d,px===-25?26:px===-55?18:22,px!==-55);continue
        }
        if(px===-215&&pz===-95||px===-105&&pz===65){
          highrise(world,b,detail,px,pz,w,d,px===-215?19:12);continue
        }
        if(beachfront&&[60,140,320].includes(pz)||j>2&&!beachfront&&(j*3+i*5+f*2+s)%7===2){
          terraces(world,b,detail,px,pz,w-1.6,d,beachfront?7:4+(i+j)%3,seed+f);continue
        }
        if((j<=2&&i>=2&&r()<.85)||(j===3&&i>=2&&s<0&&r()<.56)){
          const n=round(r(8,23)),col=r.pick(plaster),key=seed*3127+f*783+s*661
          if(px===-135&&pz===-65)clock=cityHall(world,b,detail,px,pz,w,d)
          else if(px===-105&&pz===-65||px===-215&&pz===15||px===-25&&pz===15)
            gardenTower(world,b,detail,px,pz,w,d,n,key)
          else tower(b,px,pz,w,d,n,col,key,i===4&&s===1&&f===1)
        }else midrise(world,b,detail,px,pz,w,d,beachfront?round(r(1.35,5.4)):round(r(.6,5.1)),seed*47831+f*7891+s*107,beachfront)
      }
    }
    world.add(b)
    world.addDetail(detail,x,z,160)
  }
  const b=new Batch()
  for(const [x,z,w,d,h,c] of [[30,-85,24,29,17,0xf0e3ca],[65,-85,26,26,10,0xebc19d],[96,-95,20,20,7,0xf9eadc],[32,-43,27,25,11,0xf6d8b7],[67,-47,22,20,9,0xcbdfdc],[32,-2,23,23,6,0xffd5ab]]){
    platform(x,z,w+6,d+6,4.14,0)
    b.at(x,3.91,z);b.box(0,.09,0,w+6,.28,d+6,0xddd4c6,PAVE)
    if(x===32&&z===-43)highrise(world,b,b,x,z,w,d,14)
    else if(x===30){
      const detail=new Batch()
      gardenTower(world,b,detail,x,z,w,d,h,x-z)
      world.addDetail(detail,x,z,145)
    }else tower(b,x,z,w,d,h,c,x-z)
  }
  world.add(b)
  return clock
}
