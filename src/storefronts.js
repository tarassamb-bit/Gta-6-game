import {DISPLAY,FABRIC,LIT,WOOD,STONE} from './geo.js'
import {showcase} from './showcases.js'
import {PI,cos,sin,round,min,max,rng,tint,blend} from './math.js'

const ivory=0xffefcb,brass=0xc28b46,iron=0x292f31
const stores={
  'AZÚCAR':0,'C A F É':0,'TERRAZA':0,'DELI':2,'EL SOL':2,'MARINO':2,
  'C I E L O':4,'COSTA':4,'RIVIERA':4,'RECORDS':6,'SURF CLUB':8,'MAREA':8,
  'FLORA':10,'PALMA':10,'OASIS':10,'LAGUNA':12,'PARADISO':14,'LIMÓN':14
}
const paints=[0x944931,0x51633e,0x265455,0x8e372d,0x246072,0x286348,0x3c4656,0xc35450]

function shade(b,width,color,striped){
  const n=striped?round(width*.89)*2+1:1
  for(let i=0;i<n;i++){
    const l=(i/n-.5)*width,r=l+width/n,c=i%2?ivory:color
    b.quad([l,2.896,1.941],[r,2.896,1.941],[r,3.456,.291],[l,3.456,.291],c,FABRIC,.6,1.7)
    b.face((l+r)*.5,2.818,1.941,r-l,.162,c,FABRIC)
    if(striped){
      const scallop=k=>[(l+r)*.5+.5*(r-l)*cos(PI*k/6),2.741-.107*sin(PI*k/6),1.941]
      for(let k=1;k<6;k++)b.tri(scallop(0),scallop(k),scallop(k+1),c,FABRIC)
    }
  }
  if(!striped)b.box(0,2.741,1.938,width,.048,.036,ivory)
  for(const s of [-1,1]){
    const x=s*(width*.5-.096)
    b.rod([x,2.472,.332],[x,2.864,1.884],.031,brass,5)
    b.rod([x,3.389,.33],[x,2.858,1.918],.035,iron,5)
  }
}

// A blade reads down the street even when the fascia is edge-on.
function medallion(b,label,x,name,paint){
  const [u,y,v]=b.point(x,3.473,1.222),a=Math.atan2(b.s,b.co)
  const origin=[b.x,b.y,b.z,a]
  b.box(x,4.165,.969,.094,.084,1.699,iron)
  b.rod([x,3.762,.279],[x,4.156,.91],.042,iron,6)
  for(const s of [-1,1])b.box(x,4.015,1.222+s*.225,.043,.31,.043,brass)
  b.at(u,y,v,a+PI/2);b.rod([0,0,-.076],[0,0,.076],.532,brass,24,.532,0,true)
  for(const s of [-1,1]){
    b.at(u,y,v,a+s*PI/2)
    b.rod([0,0,.076],[0,0,.091],.474,paint,24,.474,0,true)
    label(b,0,.005,.103,.461,.721,name[0],ivory,'script')
  }
  b.at(...origin)
}

export function storefront(b,label,width,accent,text,seed,awning=true){
  const r=rng(seed*701),id=stores[text],paint=blend(paints[id/2],accent,.23),trim=tint(paint,.62)
  const wood=id===0||id===12?0x864329:trim,span=width*.5-.39,door=1.148
  const bays=max(1,round((span-door)/4.21)),bay=(span-door)/bays
  b.box(0,1.88,.085,width-.144,3.76,.326,wood,WOOD)
  b.face(0,1.711,.255,width-.573,3.345,0x214158,DISPLAY,round(width/2.5))
  for(const s of [-1,1]){
    const x=s*(width*.5-.221)
    b.box(x,1.789,.304,.316,3.57,.347,paint,WOOD)
    b.box(x,.349,.34,.411,.699,.404,trim)
    b.box(x,3.337,.342,.419,.257,.397,brass)
    const mid=s*(span+door)*.5
    b.box(mid,.242,.336,span-door,.484,.293,paint,WOOD)
    b.box(mid,.476,.384,span-door,.072,.301,brass)
    for(let i=0;i<bays;i++){
      const u=s*(door+bay*(i+.5))
      showcase(b,u,1.627,.288,bay-.036,2.237,id+((i+(s>0?1:0))%2))
      b.face(u,.24,.487,bay-.25,.249,trim)
      b.face(u,.24,.496,bay-.328,.178,paint)
      if(i)b.box(s*(door+bay*i),1.82,.359,.099,2.693,.192,wood,WOOD)
    }
    b.box(s*door,1.689,.36,.15,3.38,.29,wood,WOOD)
    b.box(s*door*.5,.181,.339,door,.354,.161,wood,WOOD)
    b.box(s*.061,1.374,.327,.122,2.748,.151,wood,WOOD)
    b.box(s*.174,1.292,.492,.048,.719,.061,brass)
    for(const y of [.991,1.58])b.box(s*.174,y,.382,.058,.048,.217,brass)
  }
  b.box(0,2.729,.351,width-.394,.124,.223,wood,WOOD)
  b.box(0,.057,.355,door*2,.115,.459,0xdfc9a4,STONE)
  b.box(0,3.932,.356,width-.136,1.043,.569,paint)
  for(const y of [3.475,4.348])b.box(0,y,.628,width-.224,.049,.097,brass)
  b.box(0,4.436,.47,width-.053,.107,.722,trim)
  const hand=id===0||id===10||id===14
  const len=min(width*.656,text.length*(hand?.713:.632))
  label(b,0,3.919,.663,len,hand?.935:.803,text,ivory,hand?'hand':id===4?'thin':'bold')
  for(const s of [-1,1]){
    const length=(width-len)*.5-1.42
    if(length>.1)b.face(s*(len*.5+.398+length*.5),3.896,.655,length,.022,brass,LIT)
  }
  if(awning)shade(b,width-1.079,paint,id!==4&&id!==12)
  else{
    b.box(0,3.203,.958,width-.9,.2,1.811,wood,WOOD)
    b.box(0,3.113,1.852,width-.911,.078,.073,0xffd18a,LIT)
    for(const s of [-1,1])b.rod([s*(span-.31),3.844,.63],[s*(span-.31),3.239,1.768],.036,brass,5)
  }
  if(r()<.48)medallion(b,label,span+.11,text,paint)
}
