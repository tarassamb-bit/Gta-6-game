import {Batch,TRUNK} from './geo.js'
import {rng,cos,sin,PI,TAU,tint,blend,unit,mix,clamp,max,min} from './math.js'

// Material 25 is a thin, backlit blade. The last attribute is how far the
// blade bends in a gust. Both edges share an anchor so the ribs stay intact.
const blade=25
function leaflet(b,base,middle,end,across,normal,color,width,flex){
  const n=unit(normal)
  const spread=(p,w)=>[p[0]+across[0]*w,p[1]+across[1]*w,p[2]+across[2]*w]
  const j=b.vertex(spread(base,-width*.7),n,tint(color,.67),blade,0,flex*.75)
  b.vertex(spread(base,width*.7),n,tint(color,.79),blade,1,flex*.75)
  b.vertex(spread(middle,-width),n,tint(color,.94),blade,0,flex*.876)
  b.vertex(spread(middle,width),n,tint(color,1.05),blade,1,flex*.876)
  b.vertex(end,n,tint(color,1.21),blade,.5,flex)
  b.i.push(j,j+1,j+2,j+2,j+1,j+3,j+2,j+3,j+4)
}
export function coco(b,x,y,z,h,seed,detailed=true){
  const r=rng(seed*39413+83)
  const beach=x>10,scale=r(.87,1.11),lean=beach?r(-1.91,.73):r(-1,1.43),leanZ=r(-1.55,1.17)
  const wood=r.pick([0x795b46,0x816855,0x695343,0x654534]),rows=[]
  const center=t=>[lean*t**1.59+.097*sin(t*5.2),h*t,leanZ*t*t+.052*sin(t*9.5)]
  const radius=t=>scale*(.149+.087*(1-t)+.115*(1-t)**13+.095*t**16+.019*sin(PI*t*4))
  const n=detailed?35:7
  b.at(x,y,z)
  for(let i=0;i<=n;i++){
    const t=i/n,[px,py,pz]=center(t),rad=radius(t)
    rows.push([py-.15,rad,rad,px,pz,tint(wood,1-.34*t**4)])
  }
  b.rings(rows,wood,TRUNK,detailed?13:7,true,false)
  const [X,,Z]=center(1)
  // Both levels use the same crown angle before spending any random values
  // on the stalks and fruit that exist only in the close model.
  const start=r(-PI,PI)
  if(detailed){
    b.oval(X,h-.175,Z,.421,.474,.38,0x4c3a21,1)
    for(let i=0;i<36;i++){
      const a=i*2.399963,dy=r(-.67,-.13),u=sin(a),v=cos(a)
      b.rod([X+.15*u,h-.39,Z+.15*v],[X+r(.24,.59)*u,h+dy,Z+r(.25,.58)*v],
        r(.062,.13),r.pick([0x6a4830,0x73502d,0x4a4020,0x755732]),5,.034)
    }
    for(let i=0;i<12;i++){
      const a=2.4*i
      b.oval(X+.387*sin(a),h+r(-.55,-.15),Z+.39*cos(a),.145,.192,.15,r.pick([0x916532,0x696323,0x6e712b]),0,true)
    }
  }
  // The youngest fronds point up from the centre. Old fronds hang back
  // toward the stem. A separate seed per frond keeps both LODs in register.
  for(let j=0;j<(detailed?26:21);j++){
    const f=rng(seed*2171+j*97831),t=j/26,a=j*2.399963+start+f(-.19,.19)
    const length=f(3.92,5.45)*scale*(1-.426*t**3-.28*(1-t)**9)
    const rise=(t*6.53-3.63)*f(.813,1.052)
    const arch=f(1.37,2.1)*(1-.83*t)
    const turn=f(-.931,.961),u=sin(a),v=cos(a),twist=f(-.52,.52)
    const green=t<.09?f.pick([0x776032,0x5d5428,0x3f4a24]):blend(f.pick([0x234525,0x2b4924,0x31541c,0x4b581f]),f.pick([0x668237,0x698d2b,0x4e7126,0x85932f]),t)
    const point=(k,side,drop)=>[
      X+u*length*k+v*(turn*k*k+side),
      h-.28+.53*t+rise*k+arch*4*k*(1-k)+twist*side-drop,
      Z+v*length*k-u*(turn*k*k+side)
    ]
    const m=detailed?12:5
    for(let i=0;i<m;i++){
      const l=i/m,q=(i+1)/m,w=k=>.061-.052*k
      b.rod(point(l,0,0),point(q,0,0),w(l),tint(0x807335,1-.417*l),detailed?4:3,w(q),28,false,(l+.12)*.75,(q+.12)*.75)
    }
    const count=detailed?Math.round(length*9.7):10
    for(const s of [-1,1]){
      let angle=f(-.1,.11)
      for(let i=0;i<count;i++){
        const k=.077+.921*(i+f(-.24,.24))/count
        if(detailed&&f()<.041)continue
        angle=angle*.66+f(-.14,.14)
        const width=(.068+.55*sin(k*PI)**.63)*(1.13-.29*k)*f(.871,1.09)
        const side=s*width*(1+angle*.6)
        const drop=width*(.69-t*.264+angle+f(-.13,.19))
        const reach=(.227+k*.65+angle)*width/length
        const base=point(k,0,0),mid=point(k+reach*.44,side*.638,drop*.39)
        const tip=point(k+reach,side,drop)
        const col=tint(green,f(.794,1.211)*(.71+.36*k))
        const tilt=clamp((rise+arch*4*(1-2*k))/length,-1.7,1.7)
        const normal=[-u*tilt+v*s*.64,.922,-v*tilt-u*s*.64]
        const along=unit([u,tilt,v])
        if(detailed)leaflet(b,base,mid,tip,along,normal,col,length/count*f(.41,.786),k+.12)
        else{
          const pts=[point(k,0,0),point(k+.142,0,0),point(k+reach+.131,side*.792,drop),tip]
          const h=b.vertex(pts[0],unit(normal),tint(col,.73),blade,0,k)
          for(let l=1;l<4;l++)b.vertex(pts[l],unit(normal),col,blade,l===2?1:0,k)
          b.i.push(h,h+1,h+2,h,h+2,h+3)
        }
      }
    }
  }
}
// Layered, arching leaves, emerging from several off-centre rosettes.
export function garden(b,x,y,z,seed,size=1,flowers=true){
  const r=rng(seed),palette=[0x235634,0x305e26,0x3e722a,0x688530,0x1e5031,0x586428,0x6e8b44]
  b.at(x,y,z,0,size)
  for(let i=0;i<26;i++){
    const a=2.4*i,offset=r(.36,.956),cx=cos(a)*offset,cz=sin(a)*offset
    const base=palette[i%7],h=r(.23,.71)
    const red=flowers&&i%5===1
    for(let k=0;k<15;k++){
      const d=k*2.4+r(-.36,.294),u=sin(d),v=cos(d),t=k/14
      const w=r(.025,.079)*(1.18-.54*t),L=(1.03-t*.8)*r(.36,.82)
      const normal=[u*.61,.822,v*.61]
      const col=tint(red?blend(0x551d2a,0xcc3b30,t):base,r(.71,1.34))
      const pos=(k,y)=>[cx+L*k*u,y,cz+L*k*v]
      leaflet(b,pos(0,-.071),pos(.43,h*(.42+.42*t)),pos(1,h*(.33+t*.9)-L*.17),[v,.02,-u],normal,col,w,.155)
    }
    if(!flowers||i%4)continue
    for(let j=0;j<3;j++){
      const u=cx+r(-.17,.17),v=cz+r(-.18,.18),H=h+r(.084,.28)
      b.rod([cx,0,cz],[u,H,v],.009,0x4a7029,3)
      for(let k=0;k<5;k++){
        const a=k*TAU/5
        b.oval(u+.057*sin(a),H+r(-.02,.024),v+.057*cos(a),.049,.052,.045,r.pick([0xf1704c,0xf5474f,0xfca48b,0xe73944]),0,true)
      }
    }
  }
}
