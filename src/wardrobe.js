import * as T from 'three'
import {Batch,CHROME,GLASS} from './geo.js'
import {abs,PI,TAU,cos,sin,unit,clamp,tint,mix,smooth,rng,max,min} from './math.js'

// All garments share the avatar's bind pose and 65-joint skeleton. The head,
// hands and hair use the atlas from the source mesh. Fabric is shaded separately.
const atlas=19,cloth=20,graphic=21,denim=22,locks=23
const sole=0xe6e1d7,navy=0x182637,cream=0xffefcf,brass=0xeeb252
const palettes=[
  [0x17606a,0xd3be99,0xf5ebca],[0xd85235,0x263e58,0xffdb9c],[0xefdfcf,0x2d6793,0x115e61],
  [0x715698,0x29354a,0xf6ddbf],[0x295a4c,0xa38c65,0xebbb52],[0xe9a33e,0x434755,0xf8ebd3],
  [0x465e86,0x203348,0xe8c29a],[0x1a3247,0xa98b66,0xeec35c],[0x9f4b51,0xd6c6a9,0xfbefe3],
  [0xd98b75,0x4c728a,0x714939],[0x9fd2ce,0x3e5766,0xf4eece],[0x202534,0x3e4b59,0xff704a]
]
export function outfit(seed){
  const r=rng(seed*97321+83),female=seed!==0&&r()<.48
  const [shirt,trousers,accent]=seed?r.pick(palettes):palettes[0]
  const hair=female?r.pick(['Long','BuzzedFemale','Buns','Long','Buns']):r.pick(['Buzzed','SimpleParted','SimpleParted'])
  return {female,shirt,trousers,accent,hair:seed?hair:'SimpleParted',
    beard:!female&&(seed===0||r()<.4),shorts:seed!==0&&r()<.39,
    jacket:seed===0||r()<.27,style:seed===0?0:r.pick([1,2,3,4,5]),
    complexion:seed?r.pick([0xfff9f0,0xf7dfc9,0xeac09e,0xc49985,0xaa7c67,0x977363]):0xfbe0c5,
    hairColor:seed?r.pick([0x523025,0x2c2320,0x352624,0xab7545,0xe0b978,0x39211d,0xc4b9ad]):0x392322,
    watch:!seed||r()<.37,scale:seed?r(.917,1.055):1,build:seed?r(.898,1.059):.965,
    shades:seed>0&&r()<.31,pack:seed>0&&r()<.19,shoe:seed?r.pick([sole,navy,0x413b36,0xfaf8ef]):0xfaf8ef,
    cap:seed>0&&hair.startsWith('Buzz')&&r()<.66}
}

class Tailor extends Batch{
  constructor(){super();this.joints=[];this.weights=[];this.bind=()=>[1,1,0]}
  vertex(p,n,c,k=0,u=0,v=0){
    const [a,b,t]=this.bind(p)
    this.joints.push(a,b,0,0);this.weights.push(1-t,t,0,0)
    return super.vertex(p,n,c,k,u,v)
  }
  addSource(g,name,opts){
    const {position,normal,uv,skinIndex,skinWeight}=g.attributes,idx=g.index.array
    const skin=name==='skin',isHair=!skin&&name!=='eyes'
    const color=isHair?opts.hairColor:skin?opts.complexion:0xffffff
    const offset=this.p.length/3
    for(let i=0;i<position.count;i++){
      const p=[position.getX(i),position.getY(i),position.getZ(i)]
      const n=[normal.getX(i),normal.getY(i),normal.getZ(i)]
      // Tuck the bottom of the neck and the armpits into the cloth. Cropping
      // triangles at the seam alone exposes small slivers during arm swings.
      if(skin&&p[1]>1.2&&abs(p[0])<.19){
        const taper=mix(.555,1,smooth(opts.female?1.47:1.518,opts.female?1.525:1.59,p[1]))
        p[0]*=taper;p[2]=mix(-.04,p[2],taper)
      }
      super.vertex(p,n,color,isHair?locks:atlas,uv.getX(i),uv.getY(i))
      for(let j=0;j<4;j++){
        this.joints.push(skinIndex.getComponent(i,j))
        this.weights.push(skinWeight.getComponent(i,j))
      }
    }
    for(let i=0;i<idx.length;i+=3){
      const y=position.getY(idx[i])
      if(skin&&(y<1&&(!opts.shorts||y<.094)||y<1.65&&abs(position.getX(idx[i]))>.185&&abs(position.getX(idx[i]))<(opts.jacket?(opts.female?.552:.613):(opts.female?.263:.317))))continue
      this.i.push(idx[i]+offset,idx[i+1]+offset,idx[i+2]+offset)
    }
  }
  geometry(){
    const g=super.geometry()
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.joints,4))
    g.setAttribute('skinWeight',new T.Float32BufferAttribute(this.weights,4))
    return g
  }
}
function boots(b,s,female,accent,shoe){
  const x=s*(female?.111:.114),heel=female?-.074:-.083
  const j=s>0?57:62
  b.bind=([x,y,z])=>[j,j+1,smooth(.025,.107,z)]
  b.rings([[-.028,.06,.147,x,-.013],[-.019,.071,.165,x,-.014],[.014,.074,.166,x,-.014],[.027,.073,.161,x,-.014]],sole,0,18)
  b.rings([[.018,.073,.164,x,-.014],[.035,.073,.157,x,-.011],[.055,.071,.145,x,-.017],[.081,.069,.121,x,-.038],[.102,.065,.09,x,-.066],[.136,.064,.071,x,heel]],shoe,0,18)
  b.rings([[.119,.066,.074,x,heel],[.134,.064,.073,x,heel],[.138,.061,.071,x,heel]],navy,0,16)
  b.box(x,.082,heel-.081,.081,.055,.018,accent)
  for(const d of [-1,1]){
    for(let i=0;i<3;i++){
      const z=-.061+i*.026
      b.rod([x+d*.07,.038,z+.029],[x+d*.065,.078,z],.0075,i===1?accent:navy,4)
    }
  }
  for(let i=0;i<4;i++)b.rod([x-.039,.089+i*.006,.041-.018*i],[x+.039,.089+i*.006,.041-.018*i],.0055,0xe0ddd2,5)
  b.bind=()=>[j-1,j,.31]
  b.rings([[.095,.055,.063,x,heel],[.189,.048,.057,x,heel]],0xece7db,0,12)
  b.rings([[.164,.05,.058,x,heel],[.178,.05,.058,x,heel]],accent,0,12)
}

function legs(b,opts){
  const {female:f,trousers:c,shorts}=opts
  for(const s of [-1,1]){
    const x=(f?.109:.112)*s,j=s>0?55:60
    b.bind=([x,y])=>y>.736?[j,1,smooth(.76,1.052,y)]:[j,j+1,smooth(.655,.45,y)]
    const leg=[
      [.123,.069,.078,x,-.078,tint(c,.73)],[.153,.076,.083,x,-.08,c],
      [.167,.07,.08,x,-.08,tint(c,.84)],[.186,.079,.084,x,-.075,c],[.204,.072,.077,x,-.079,tint(c,.86)],
      [.246,.071,.081,x,-.076],[.337,.079,.091,x,-.082],[.417,.085,.097,x,-.076],
      [.479,.079,.089,x,-.055,tint(c,.86)],[.502,.084,.093,x,-.05],
      [.517,.081,.084,x,-.048,tint(c,.91)],[.548,.085,.097,x,-.035],[.59,.086,.102,x,-.031],
      [.637,.094,.108,x,-.031],[.736,.104,.121,x,-.031],[.811,.11,.129,x,-.031],[.899,.109,.138,x*.902,-.03],[.994,.087,.11,x*.854,-.024]
    ]
    if(shorts)leg.splice(0,13,[.597,.102,.127,x,-.037,tint(c,.84)],[.623,.105,.127,x,-.033])
    b.rings(leg,c,denim,16)
    if(!shorts){
      b.rod([x+s*.074,.196,-.08],[x+s*.085,.44,-.072],.0037,tint(c,.76),4)
      b.rod([x+s*.084,.45,-.072],[x+s*.098,.74,-.023],.0036,tint(c,.71),4)
    }
    boots(b,s,f,opts.style===0?0x188087:opts.shirt,opts.shoe)
  }
  b.bind=([x,y])=>[1,x>0?55:60,.36*smooth(1.02,.823,y)]
  b.rings([[.826,.167,.112,0,-.036],[.872,.201,.139,0,-.039],[.94,.204,.137,0,-.039],[1.028,.178,.128,0,-.027]],c,denim,18)
  for(const s of [-1,1]){
    const a=[s*.041,.936,-.181],q=[s*.153,.932,-.154],v=[s*.142,.862,-.158],d=[s*.059,.852,-.171]
    b.quad(a,q,v,d,tint(c,.92),denim)
    b.rod(d,v,.0029,tint(c,1.18),4)
  }
}
function sleeve(b,s,o){
  const {female:f,jacket,shirt:c,accent}=o
  const y=f?1.417:1.448,z=f?-.051:-.065,shoulder=f?.15:.21,elbow=f?.393:.471,wrist=f?.641:.706
  const j=s>0?8:32
  b.bind=([x])=>{
    const d=abs(x)
    return d<shoulder+.071?[j-1,j,smooth(shoulder-.071,shoulder+.071,d)]:[j,j+1,smooth(elbow-.086,elbow+.068,d)]
  }
  const rings=[
    [shoulder-.109,.076, .081,.005,tint(c,.89)],[shoulder-.054,.097,.097,.004,c],
    [shoulder,.102,.103,.003,c],[shoulder+.055,.097,.101,-.005,c],
    [shoulder+.11,.088,.096,-.012,c],[shoulder+.142,.092,.09,-.015,tint(c,.82)]
  ]
  if(jacket){
    rings.push([elbow-.047,.081,.086,-.013,c],[elbow-.005,.077,.081,-.009,tint(c,.88)],
      [elbow+.021,.085,.081,-.009,c],[elbow+.038,.073,.077,-.012,tint(c,.78)],[elbow+.06,.078,.079,-.009,c],
      [wrist-.105,.069,.067,-.01,c],[wrist-.083,.071,.066,-.01,tint(c,.83)],
      [wrist-.065,.062,.059,-.012,c],[wrist-.058,.058,.056,-.014,accent],
      [wrist-.049,.056,.056,-.014,accent],[wrist-.047,.057,.055,-.014,navy],
      [wrist-.024,.053,.054,-.014,navy])
  }else rings.push([shoulder+.145,.095,.092,-.015,accent],[shoulder+.162,.094,.091,-.015,accent])
  let prev
  for(let i=0;i<rings.length;i++){
    const [d,ry,rz,dy,col]=rings[i],size=f?.9:1
    const row=[]
    for(let k=0;k<=16;k++){
      const a=TAU*k/16,u=sin(a),v=cos(a)
      const stripe=jacket&&i>=2&&i<=12
      const shade=stripe&&k===4?accent:stripe&&(k===3||k===5)?tint(c,.87):col
      const id=b.vertex([s*d,y+dy+ry*u*size,z+rz*v*size],[0,u,v],shade,cloth,k/16,i/rings.length)
      row.push(id)
      if(i&&k){
        const q=[prev[k-1],prev[k],id,prev[k-1],id,row[k-1]]
        b.i.push(...(s>0?q.reverse():q))
      }
    }
    prev=row
  }
  if(o.watch&&s>0){
    b.bind=()=>[j+1,j+1,0]
    const x=wrist-.013
    b.rod([x-.012,y-.015,z],[x+.012,y-.015,z],.052,0x171c21,10,.052,0,true)
    b.rod([x,y+.027,z],[x,y+.043,z],.024,brass,12,.024,CHROME,true)
  }
}
function shirtBinding(sy){
  return ([x,y])=>{
    const m=y/sy
    if(m<1.127)return [1,2,smooth(.974,1.103,m)]
    if(m<1.243)return [2,3,smooth(1.127,1.24,m)]
    if(m<1.366)return [3,4,smooth(1.242,1.366,m)]
    return [4,x>0?7:31,smooth(.082,.214,abs(x))*smooth(1.36,1.46,m)]
  }
}
function upper(b,o){
  const {female:f,shirt:c,accent,style,jacket}=o
  const sy=f?.964:1,sw=f?.857:1
  b.bind=shirtBinding(sy)
  const rows=[
    [.947,.218,.153,-.029],[.959,.218,.156,-.029],[.986,.215,.157,-.027],[.999,.214,.154,-.027],
    [1.01,.219,.157,-.023],[1.042,.206,.149,-.021],[1.095,.187,.142,-.013],
    [1.145,.187,.139,-.016],[1.193,.183,.141,-.014],
    [1.254,.199,.151,-.012],[1.339,.227,.157,-.014],[1.41,.242,.151,-.019],
    [1.46,.24,.14,-.024],[1.497,.217,.132,-.029],[1.525,.177,.118,-.031],[1.544,.103,.095,-.038],[1.556,.082,.084,-.037]
  ]
  const col=(i,j)=>{
    if(jacket&&i<4)return i===2?accent:navy
    if(!jacket&&i<2)return tint(c,.82)
    if(!jacket&&(style===3&&i>=9&&i<=10||style===2&&i===5||style===4&&i<8))return accent
    return i===4||i===6?tint(c,.926):c
  }
  const n=32
  let prev
  for(let i=0;i<rows.length;i++){
    const [h,w,d,cz]=rows[i],row=[]
    for(let j=0;j<=n;j++){
      const a=j*TAU/n,u=sin(a),v=cos(a),seam=abs(u)>.989?.006:0
      const wrink=(.0028*sin(10*a+h*3)+.0023*sin(a*16-h*15))*(h<1.49?1:.13)
      const size=w*sw+(f&&h<1.11?.018:0)
      const x=u*(size+wrink+seam),y=sy*h+(!jacket&&f?.069*smooth(1.169,.937,h):0)
      const z=cz+v*(d+wrink)*(f?.941:1)
      const normal=unit([u,h>1.45?(h-1.45)*15:0,v])
      const id=b.vertex([x,y,z],normal,col(i,j),style===0?graphic:cloth,j/n,(h-.956)/.582)
      row.push(id)
      if(i&&j)b.i.push(prev[j-1],prev[j],id,prev[j-1],id,id-1)
    }
    prev=row
    // Duplicate the seam vertices to keep the printed stripes crisp.
    if(i>0&&i<rows.length-1&&!jacket&&col(i)!==col(i+1)){
      prev=row.map(id=>b.vertex(b.p.slice(id*3,id*3+3),b.n.slice(id*3,id*3+3).map(x=>x/127),col(i+1),cloth,b.uv[id*3],b.uv[id*3+1]))
    }
  }
  if(jacket){
    for(let i=3;i<15;i++){
      const [h,,d,cz]=rows[i]
      const [h0,,d0,z0]=rows[i-1]
      b.rod([0,h0*sy,d0*(f?.94:1)+z0+.007],[0,h*sy,d*(f?.94:1)+cz+.007],.0055,brass,5)
    }
  }
  if(jacket){
    for(const s of [-1,1]){
      const high=[s*.157*sw,1.208*sy,.077],low=[s*.094*sw,1.066*sy,.114]
      b.rod(low,high,.0092,navy,5)
      b.rod([s*.094*sw,1.066*sy,.119],[s*.158*sw,1.208*sy,.083],.0032,accent,4)
      b.rod([s*.154*sw,1.208*sy,.091],[s*.147*sw,1.178*sy,.105],.0042,brass,5)
    }
  }
  const c0=jacket?navy:accent
  b.rings([[1.525*sy,.119,.122,0,-.034],[1.553*sy,.109,.114,0,-.036],[1.579*sy,.097,.103,0,-.034]],c0,0,18,true,false)
  if(jacket)b.rings([[1.555*sy,.111,.117,0,-.035],[1.567*sy,.106,.112,0,-.035]],accent,0,18,true,false)
  if(jacket||style===1){
    b.oval(.104*sw,1.381*sy,.121*(f?.95:1),.036,.039,.012,accent,1,true)
    b.oval(.104*sw,1.381*sy,.127*(f?.95:1),.026,.03,.01,c0,1,true)
  }
  if(o.apron){
    // Fit a cloth bib to the shirt's cross sections with the very same
    // spine weights, so it bends with Dani's wave and conversation poses.
    let previous
    for(let i=6;i<=11;i++){
      const [h,w,d,cz]=rows[i],row=[]
      for(let j=0;j<=12;j++){
        const a=(j/6-1)*mix(1.34,.554,(i-6)/5),s=sin(a),v=cos(a)
        const p=[s*(w*sw+.014),sy*h,cz+v*(d*(f?.941:1)+.012)]
        const id=b.vertex(p,[s,0,v],i===11?tint(accent,1.23):accent,cloth,j/12,(i-6)/5)
        if(j&&previous)b.i.push(previous[j-1],previous[j],id,previous[j-1],id,row[j-1])
        row.push(id)
      }
      previous=row
    }
    for(const s of [-1,1]){
      const end=[s*.096,1.396*sy,.12]
      b.rod(end,[s*.115,1.489*sy,.094],.013,0x904d2a,7)
      b.rod([s*.115,1.489*sy,.094],[s*.121,1.55*sy,-.039],.013,0x904d2a,7)
      b.oval(...end,.009,.009,.006,brass,1,true)
    }
    b.oval(.049,1.336*sy,.144,.024,.024,.006,brass,2,true)
    b.oval(.049,1.336*sy,.148,.019,.019,.006,cream,2,true)
  }
  for(const s of [-1,1])sleeve(b,s,o)
}
function accessories(b,o){
  const dy=o.female?-.051:0
  b.bind=()=>[6,6,0]
  if(o.cap){
    const c=o.style===3?o.shirt:navy
    b.rings([[1.723+dy,.108,.13,0,-.013],[1.749+dy,.107,.128,0,-.013],[1.8+dy,.092,.109,0,-.018],[1.833+dy,.041,.046,0,-.016]],c,cloth,18)
    b.oval(0,1.731+dy,.117,.11,.008,.088,c,2,true)
    b.oval(0,1.835+dy,-.016,.016,.009,.016,o.accent,1,true)
    b.oval(0,1.763+dy,.113,.015,.017,.007,o.accent,1,true)
  }
  if(o.shades){
    const y=1.683+dy
    for(const s of [-1,1]){
      b.oval(s*.039,y,.095,.043,.027,.012,0x15191e,1,true)
      b.oval(s*.039,y,.098,.039,.023,.013,0x253743,1,true,GLASS)
      b.rod([s*.076,y+.008,.096],[s*.085,y+.004,-.027],.0042,navy,5)
    }
    b.rod([-.02,y+.009,.097],[.02,y+.009,.097],.0044,brass,5)
  }
  if(o.pack){
    const sy=o.female?.964:1,sw=o.female?.857:1
    b.bind=([x,y])=>[3,4,smooth(1.07,1.389,y/sy)]
    const c=o.style===4?o.accent:0x495361
    b.rings([[1.023*sy,.124,.058,0,-.211],[1.06*sy,.166,.089,0,-.217],[1.345*sy,.161,.094,0,-.219],[1.414*sy,.138,.072,0,-.215],[1.439*sy,.08,.05,0,-.206]],c,cloth,14)
    b.box(0,1.161*sy,-.313,.254,.142,.077,navy)
    b.box(0,1.213*sy,-.351,.224,.009,.012,brass)
    // Wide webbing follows the shoulder and borrows the shirt's weights.
    b.bind=shirtBinding(sy)
    for(const s of [-1,1]){
      const path=[[.112,1.38,-.238],[.123,1.478,-.169],[.133,1.525,-.122],
        [.132,1.551,-.043],[.131,1.534,.04],[.132,1.488,.093],[.135,1.427,.126],
        [.137,1.349,.134],[.15,1.278,.113],[.172,1.203,.071],[.208,1.142,-.014],
        [.18,1.093,-.14],[.141,1.062,-.211]]
      const point=(i,w)=>{
        const [x,y,z]=path[i]
        const a=smooth(8,10,i)*PI/2
        return [s*(x*sw+w*cos(a)),sy*y+w*sin(a),z*(o.female?.958:1)]
      }
      for(let i=1;i<path.length;i++){
        b.quad(point(i-1,-.027),point(i-1,.027),point(i,.027),point(i,-.027),navy,cloth)
        for(const edge of [-.024,.024])b.rod(point(i-1,edge),point(i,edge),.003,0x384353,4)
      }
      b.rod(point(8,-.028),point(8,.028),.008,0x838579,5)
    }
  }
}
export function clothe(scene,options){
  const b=new Tailor(),parts=['skin','eyes','brows',options.hair]
  if(options.beard)parts.push('Beard')
  for(const part of parts)b.addSource(scene.getObjectByName(part).geometry,part,options)
  legs(b,options)
  upper(b,options)
  accessories(b,options)
  return b.geometry()
}

// For distant pedestrians consolidate vertices within a few centimetres.
// Material boundaries stay separate. Each retained point keeps its original
// bone weights, so clothing follows the same pose through the transition.
export function crowdGeometry(full){
  const reduced=new T.BufferGeometry(),indices=[],vertices=[]
  const {position,surface}=full.attributes
  const cells=new Map(),table=new Int32Array(position.count)
  const id=i=>{
    if(table[i])return table[i]-1
    const x=Math.round(position.getX(i)*23)+32
    const y=Math.round(position.getY(i)*23)+16
    const z=Math.round(position.getZ(i)*23)+32
    const key=x+128*(y+128*(z+128*surface.getZ(i)))
    let current=cells.get(key)
    if(current===undefined){current=vertices.length;cells.set(key,current);vertices.push(i)}
    table[i]=current+1
    return current
  }
  const input=full.index.array
  for(let i=0;i<input.length;i+=3){
    const a=id(input[i]),b=id(input[i+1]),c=id(input[i+2])
    if(a!==b&&b!==c&&c!==a)indices.push(a,b,c)
  }
  for(const [name,attr] of Object.entries(full.attributes)){
    const {itemSize:n,array}=attr
    const packed=new array.constructor(vertices.length*n)
    for(let i=0;i<vertices.length;i++)for(let j=0;j<n;j++)
      packed[i*n+j]=array[vertices[i]*n+j]
    reduced.setAttribute(name,new T.BufferAttribute(packed,n,attr.normalized))
  }
  reduced.setIndex(indices)
  return reduced
}
