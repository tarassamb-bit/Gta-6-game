import * as T from 'three'
import {Batch,WOOD,FACADE,DISPLAY,LIT,GLOW,PAINT} from './geo.js'
import {PI,TAU,rng,sin,cos,tint} from './math.js'

const ink=0x182b32,orange=0xd65832,brass=0xc79552,white=0xffe6bc,steelColor=0x322d29
// Six original sleeves for the window. All large prints and the small
// sleeves in the bins share one atlas, one material and one draw call.
function sleeves(){
  const titles=['Horizonte','NOCHE','Sol','JAZZ','Río','Olas']
  const colors=['#dd5b29','#28465f','#e3ad3d','#ab3c37','#157674','#275c84']
  const paper='#ffedcd',dark='#122531'
  const c=document.createElement('canvas'),g=c.getContext('2d')
  c.width=768;c.height=512
  for(let i=0;i<6;i++){
    g.save()
    g.translate(i%3*256,Math.floor(i/3)*256)
    const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
    const disc=(x,y,r,color)=>{g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}
    rect(0,0,256,256,paper)
    rect(6,6,244,244,colors[i])
    g.beginPath();g.rect(6,6,244,244);g.clip()
    if(i===0||i===5){
      disc(i?84:153,125,62,i?'#ffcd58':paper)
      for(let j=0;j<8;j++){
        g.fillStyle=j%2===0?dark:(i?'#86c2ac':'#f6a15c')
        g.beginPath();g.moveTo(-2,144+j*12)
        g.bezierCurveTo(115,89+j*12,140,183+j*12,262,109+j*12)
        g.lineTo(262,256);g.lineTo(-2,256);g.fill()
      }
    }else if(i===1){
      disc(124,133,67,'#eb9959');disc(147,114,61,colors[i])
      const r=rng(3117)
      for(let j=0;j<25;j++){
        const w=r(16,43),x=r(-24,239),y=r(151,213)
        rect(x,y,w,98,dark)
        for(let a=1;a<5;a++)if(r()>.3)rect(x+5,y+7*a,5,3,paper)
      }
    }else if(i===2){
      for(let j=0;j<44;j++){
        const a=j*TAU/44
        g.save();g.translate(129,153);g.rotate(a)
        rect(-3,24,6,170,j%2?'#9a2c25':'#ffce67');g.restore()
      }
      disc(129,153,49,dark);disc(129,153,19,'#ffb541')
    }else if(i===3){
      for(let j=0;j<10;j++){
        g.save();g.translate(66+j*14,139);g.rotate(.128*j)
        rect(-11,-68,12,168,j%2?paper:dark);g.restore()
      }
      disc(178,162,43,dark);disc(178,162,14,'#eeb245')
    }else{
      for(let j=0;j<15;j++){
        g.save();g.translate(140,173);g.rotate(j*.38)
        g.beginPath();g.ellipse(0,-91,15,84,.05,0,TAU)
        g.fillStyle=j%2?'#7dbb77':'#123f39';g.fill();g.restore()
      }
      disc(141,167,42,'#e9853a')
    }
    g.fillStyle=paper;g.font=i===3||i===1?'900 47px Outfit':'59px Yellowtail'
    g.textAlign='center';g.fillText(titles[i],128,65,215)
    rect(31,225,194,16,dark)
    g.font='600 10px Outfit';g.fillText('V U E L T A    /    A Z U L    0'+(i+1),128,237)
    g.restore()
  }
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return new T.MeshStandardMaterial({map,roughness:.74,emissiveMap:map,emissive:0xffe1ad,emissiveIntensity:.42})
}

function vinyl(b,x,y,z,r,color){
  const disc=(depth,size,col,kind)=>b.rod([x,y,z+depth-.008],[x,y,z+depth],size,col,36,size,kind,true)
  disc(0,r,0x15181c,PAINT)
  disc(.006,r*.363,color,LIT)
  disc(.012,r*.046,0xd2c7af)
  for(const s of [-1,1]){
    const pt=(a,t)=>[x+sin(a)*s*r*t,y+cos(a)*s*r*t,z+.003]
    b.quad(pt(.55,.375),pt(.48,.96),pt(.743,.96),pt(.69,.375),0x4c4946)
  }
}

// The solid backing of this building stays in place. The lit cabinets,
// sliding glass and hanging sign project into the existing shop footprint.
export function recordShop(world,b,width){
  const x=b.x,z=b.z,y=b.y,a=PI/2
  const print=new Batch().at(x,y,z,a),glass=new Batch().at(x,y,z,a)
  const r=rng(8790),edge=width/2-.133,bay=(edge-1.312)/3
  const artwork=(x,y,z,w,id)=>{
    print.face(x,y,z,w,w,white,0,.331,.495,id%3/3+.001,id<3?.503:.003)
    b.box(x,y,z-.017,w+.02,w+.02,.028,0x25231d)
  }
  b.box(0,1.671,.089,width-.03,3.349,.148,ink)
  b.box(0,.047,.33,2.52,.083,.417,brass)
  b.box(0,1.476,.216,2.638,2.904,.152,brass)
  for(const s of [-1,1]){
    const length=width/2-1.312
    b.box(s*(length/2+1.312),.222,.33,length,.44,.402,0xa03926,FACADE)
    b.face(s*.629,1.406,.299,1.192,2.629,0x263e49,DISPLAY)
    b.box(s*.133,1.229,.379,.042,.716,.11,brass)
    b.box(s*1.287,1.541,.299,.129,3.06,.511,ink)
    b.box(s*(edge-.037),1.48,.292,.191,2.961,.41,brass)
    for(let i=0;i<3;i++){
      const u=s*(1.312+bay*(i+.5)),id=s>0?2-i:3+i
      const color=[orange,0x47afaf,0xe9aa3e,0xffd9ab,0xe26e52,0xc0ad67][id]
      b.box(u,1.346,.191,bay-.046,1.984,.027,0x52311f,WOOD)
      b.box(u,2.649,.336,bay,.143,.448,ink)
      b.box(u,2.558,.352,bay*.83,.029,.242,0xffbb60,GLOW)
      b.box(u,.946,.328,bay,.079,.344,0xb87e43,WOOD)
      b.box(u,.904,.478,bay,.026,.037,0xffb560,GLOW)
      b.box(u+s*bay/2,1.521,.388,.058,2.308,.284,brass)
      artwork(u-.312,1.746,.264,1.012,id)
      vinyl(b,u+.562,1.689,.364,.375,color)
      b.pole(u+.562,2.04,.362,.006,.602,steelColor,4)
      for(let j=0;j<6;j++){
        const m=u+(j-2.5)*.331
        b.box(m,.67,.316,.329,.347,.217,tint(0xb16c44,r(.673,1)),WOOD)
        artwork(m,.756,.447,.295,Math.floor(r(0,6)))
      }
      glass.face(u,1.551,.501,bay-.048,2.283,white)
    }
  }
  b.box(0,3.638,.529,width+.239,1.507,1.222,ink)
  for(const h of [2.905,4.396])b.box(0,h,.593,width+.3,.071,1.432,brass)
  world.label(b,-.118,3.721,1.168,4.274,1.481,'Vuelta',0xff9254,'hand')
  for(const s of [-1,1]){
    world.label(b,s*5.31,3.68,1.173,2.6,.416,s<0?'V I N I L O S':'R E C O R D S',white,'thin')
    for(const h of [3.39,3.675,3.96]){
      b.box(s*3.153,h,1.156,1.058,.046,.069,orange,LIT)
      b.box(s*7.42,h,1.156,.932,.048,.071,brass,LIT)
    }
  }
  // A scalloped cloth valance with a striped weave and edge piping.
  for(let i=0;i<48;i++){
    const l=width*(i/48-.5),h=l+width/48,col=i%2?white:orange
    b.quad([l,2.582,1.892],[h,2.582,1.892],[h,2.948,.411],[l,2.948,.411],col,26)
    for(let j=0;j<4;j++){
      const p=t=>[l+(h-l)*t/4,2.473-.077*sin(t*PI/4),1.893]
      const v=p(j),w=p(j+1)
      b.quad(v,w,[w[0],2.586,w[2]],[v[0],2.586,v[2]],col,26)
      b.rod(v,w,.007,white,4)
    }
  }
  // Blade sign visible along the pavement in both directions.
  const hinge=b.point(edge-1.163,3.948,1.74)
  b.box(edge-1.163,4.58,1.324,.063,.071,1.735,steelColor)
  for(const sign of [-1,1]){
    b.at(...hinge,a+sign*PI/2)
    vinyl(b,0,0,.054,.678,orange)
    world.label(b,0,0,.082,.438,.28,'Vuelta',white,'hand')
  }
  b.at(x,y,z,a)
  const artworkGeo=print.geometry()
  const uv=artworkGeo.getAttribute('surface')
  artworkGeo.setAttribute('uv',uv)
  const albums=new T.Mesh(artworkGeo,sleeves())
  albums.receiveShadow=true
  world.scene.add(albums)
  world.scene.add(glass.mesh(new T.MeshStandardMaterial({metalness:.63,transparent:true,
    opacity:.222,roughness:.087,envMapIntensity:1.75,color:0x9ca9aa,depthWrite:false}),false))
}
