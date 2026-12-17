import {CanvasTexture} from 'three'
import {Batch,CANOPY,TRUNK} from './geo.js'
import {rng,cos,sin,TAU,tint,blend,unit} from './math.js'

// Four cutouts share a texture. Each spray grows from a real fork in the
// crown, with a different roll, elevation and colour on every bough.
export function canopyTexture(){
  const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
  canvas.width=canvas.height=1024
  const r=rng(50872)
  for(let k=0;k<4;k++){
    g.save()
    g.translate(k%2*512+256,Math.floor(k/2)*512+256)
    const buds=[]
    function branch(x,y,a,len,depth){
      const X=x+cos(a)*len,Y=y+sin(a)*len
      g.lineWidth=depth*1.35+.8;g.strokeStyle='#59452d'
      g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()
      if(depth===0){buds.push([X,Y,a]);return}
      for(const s of [-1,1])branch(X,Y,a+s*r(.23,.82),len*r(.51,.87),depth-1)
    }
    for(let i=0;i<9;i++)branch(0,22,TAU*i/9+r(-.17,.17),r(40,66),3)
    // Paint the shadowed interior first. Leave small gaps in the outline.
    for(let layer=0;layer<2;layer++)for(const [x,y,a] of buds){
      for(let j=0;j<6;j++){
        const d=r(0,48),t=r(0,TAU),u=x+cos(t)*d,v=y+sin(t)*d
        if(Math.hypot(u,v)>227)continue
        const l=r(8,19),w=l*r(.34,.67),tone=Math.round(r(72,174)+layer*37-v*.16)
        g.save();g.translate(u,v);g.rotate(a+r(-1.6,1.6))
        g.fillStyle='rgb('+tone+','+tone+','+tone+')'
        g.beginPath();g.moveTo(-l,0);g.quadraticCurveTo(-l*.2,-w*2,l,0);g.quadraticCurveTo(0,w*1.75,-l,0);g.fill()
        g.fillStyle='rgba(255,255,255,.17)'
        g.beginPath();g.moveTo(-l,0);g.quadraticCurveTo(-l*.2,-w*2,l,0);g.fill()
        g.restore()
      }
    }
    g.restore()
  }
  const map=new CanvasTexture(canvas)
  map.anisotropy=2
  return map
}

// An inclined spray with softly varying normals. These stay fixed in world
// space when the player walks underneath or approaches by helicopter.
export function spray(parent,x,y,z,w,h,angle,tilt,col,id){
  const b=parent.canopy??=new Batch()
  b.at(parent.x,parent.y,parent.z,Math.atan2(parent.s,parent.co),parent.sc)
  const u=cos(angle),v=sin(angle),rise=cos(tilt),reach=sin(tilt)
  const base=b.p.length/3,ox=(id&1)*.5,oy=(id&2)*.25
  for(const [a,d] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    const across=a*w*.5,out=d*h*.5*reach
    const n=unit([v*.54+u*a*.49,.67+d*.38,-u*.54+v*a*.49])
    b.vertex([x+u*across+v*out,y+d*h*.5*rise,z+v*across-u*out],
      n,tint(col,d>0?1.12:.72),CANOPY,ox+.25+a*.248,oy+.25+d*.248)
  }
  b.vertex([x+v*h*.12,y+h*.09,z-u*h*.12],unit([v*.3,.85,-u*.3]),col,CANOPY,ox+.25,oy+.25)
  for(let i=0;i<4;i++)b.i.push(base+i,base+(i+1)%4,base+4)
}

export function shadeTree(b,x,y,z,h,seed,bloom=false){
  const r=rng(seed*39413+913),bark=r.pick([0x775441,0x645148,0x856249])
  const foliage=r.pick([0x679540,0x719b43,0x4d843e,0x518550,0x627d32,0x5a8b48])
  const dx=r(-.065,.065),dz=r(-.067,.067),width=r(.84,1.03)
  const stem=t=>[dx*t*t*h,t*h,dz*t*t*h]
  const point=(a,d,t)=>[h*(dx*t*t+sin(a)*d*width),h*t,h*(dz*t*t+cos(a)*d*width)]
  b.at(x,y,z)
  b.rings([[-.06,h*.053],[.17,h*.039],[h*.26,h*.031,h*.031,dx*.068*h,dz*.068*h],
    [h*.52,h*.023,h*.023,dx*.27*h,dz*.27*h],[h*.82,h*.009,h*.009,dx*.67*h,dz*.67*h]],bark,TRUNK,8,true,false)
  for(let j=0;j<5;j++){
    const a=TAU*j/5
    b.rod([0,.45,0],[sin(a)*h*.079,-.04,cos(a)*h*.079],h*.019,bark,5,h*.011,TRUNK)
  }
  for(let j=0;j<12;j++){
    const t=j/12,a=j*2.39996+r(-.24,.24),base=.34+.32*t
    const d=(.32-.19*t*t)*r(.83,1.12),top=.615+.32*t+r(-.04,.04)
    const joint=point(a,d*.47,base+.126)
    b.rod(stem(base),joint,h*(.018-.006*t),bark,5,h*.011,TRUNK)
    for(const s of [-1,1]){
      const angle=a+s*r(.18,.49),p=point(angle,d*r(.83,1.15),top+r(-.046,.058))
      b.rod(joint,p,h*.011,bark,4,h*.003,TRUNK)
      const color=blend(foliage,0xa9bb48,t*.24)
      const l=h*r(.31,.422)
      for(let k=0;k<3;k++){
        const rot=angle+k*2.094+r(-.42,.42),tilt=k===2?r(1.05,1.57):r(-.78,.65)
        const flowers=bloom&&k!==2&&r()<.45
        const c=flowers?r.pick([0xa285bc,0xab8bce,0xb394bf]):color
        spray(b,p[0]+sin(rot)*l*.13,p[1]+r(-.06,.15)*l,p[2]+cos(rot)*l*.13,
          l,l*r(.78,1.1),rot,tilt,tint(c,r(.81,1.12)*(.86+.24*t)),r(0,4)|0)
      }
    }
  }
}
