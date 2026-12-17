import {courts,coastWalk,lanes,lookout} from './cape-layout.js'
import {navigation} from './navigation.js'
import {roads,terrain,buildings,places} from './world.js'
import {sin,cos,PI,TAU,hypot,clamp,smooth,mix,abs,max,min,atan2,round} from './math.js'
const span=1900,cx=-87,cz=-80,scale=1
const dark='#102438',yellow='#ffdb58',aqua='#62eddf'
function circle(g,x,y,r,color){
  g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()
}
function baseMap(){
  const el=document.createElement('canvas'),size=span*scale
  el.width=el.height=size
  const g=el.getContext('2d',{alpha:false}),img=g.createImageData(size,size),data=img.data
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const x=(i-size/2)/scale+cx,z=(j-size/2)/scale+cz,h=terrain(x,z),offset=(i+j*size)*4
    let r,g,b
    if(h<0){
      const f=smooth(-22,0,h)
      r=20+f*10;g=94+f*65;b=133+f*47
    }else if(h<1.38||(x>14&&x<50&&z>42&&z<395)){
      r=229;g=204;b=153
    }else{
      const k=clamp((terrain(x+4,z+4)-h)*.087,-.37,.52)+h/454
      const line=(h>20&&h%20<1)?12:0
      r=72+k*86+line;g=132+k*74+line;b=105+k*70+line
    }
    data[offset]=r;data[offset+1]=g;data[offset+2]=b;data[offset+3]=255
  }
  g.putImageData(img,0,0)
  g.translate(size/2,size/2);g.scale(scale,scale);g.translate(-cx,-cz)
  g.fillStyle='#758597';g.fillRect(-326,-126,332,492)
  g.fillRect(6,-114,8,480)
  g.fillStyle='#c59972';g.fillRect(14,114,48,12);g.fillRect(62,99,50,42);g.fillRect(112,117,6,6);g.fillRect(115,109.5,21,21)
  for(const [x,z] of [[-120,0],[-200,240],[-280,80]]){
    g.fillStyle='#438465';g.fillRect(x-30,z-30,60,60)
    g.fillStyle=g.strokeStyle='#cbbfa3';g.lineWidth=4
    g.beginPath();g.roundRect(x-22,z-22,44,44,8);g.stroke()
    g.fillRect(x-30,z-3,60,6);g.fillRect(x-3,z-30,6,60)
    circle(g,x,z,10.75,'#cbbfa3');circle(g,x,z,7,'#29839b')
  }
  // The stair, market square and viewing deck at Pinar Alto.
  g.fillStyle='#cbbfa3'
  g.fillRect(-240,-504,83,5.5)
  g.fillRect(-200,-499,5,29)
  g.fillRect(-211,-470,32,22)
  circle(g,-194.25,-461.7,2.85,'#29839b')
  g.fillStyle='#b78454'
  g.fillRect(-201,-448,10,10)
  // Paved approaches and the timber path to the Cape Lucía lookout.
  g.fillStyle=g.strokeStyle='#cbbfa3'
  for(const [x,z,X,Z] of courts)g.fillRect(x,z,X-x,Z-z)
  for(const [[a,b],[c,d],[x,z]] of lanes){
    g.beginPath();g.moveTo((a+c)/2,(b+d)/2);g.lineTo(x,z)
    g.lineWidth=hypot(a-c,b-d);g.stroke()
  }
  circle(g,500,-31,3,'#29839b')
  const [x,z,X,Z]=lookout
  g.fillStyle=g.strokeStyle='#ca986a'
  g.fillRect(x,z,X-x,Z-z)
  g.beginPath()
  for(const [x,z] of coastWalk)g.lineTo(x,z)
  g.lineWidth=3.6;g.stroke()
  g.fillStyle='#415468'
  for(const o of buildings){
    g.save();g.translate(o.x,o.z);g.rotate(-Math.atan2(o.b,o.a))
    if(o.circle)circle(g,0,0,o.w,'#415468')
    else g.fillRect(-o.w,-o.d,o.w*2,o.d*2)
    g.restore()
  }
  g.lineJoin='round';g.lineCap='round'
  for(const edge of [true,false])for(const road of roads){
    g.beginPath()
    for(const p of road.path)g.lineTo(p.x,p.z)
    g.lineWidth=road.width*(edge?.97:.7)
    g.strokeStyle=edge?'#324d5d':road.type==='suspension'?'#ffb566':'#f1f0df'
    g.stroke()
  }
  return el
}
function pointer(g,x,y,a,size){
  g.save();g.translate(x,y);g.rotate(a);g.scale(size,size)
  g.lineJoin='round';g.beginPath();g.moveTo(0,-1.15);g.lineTo(.79,.91);g.lineTo(0,.61);g.lineTo(-.79,.91);g.closePath()
  g.strokeStyle=dark;g.lineWidth=.42;g.stroke();g.strokeStyle='white';g.lineWidth=.155;g.stroke()
  g.fillStyle=yellow;g.fill();g.restore()
}
function label(g,x,y,str,size,color){
  g.fillStyle=color;g.font='600 '+size+'px Outfit, Arial';g.textAlign='center';g.textBaseline='middle'
  g.fillText(str,x,y+1)
}
export function cartography(game){
  const base=baseMap(),mini=document.querySelector('#mini'),island=document.querySelector('#island')
  const g=mini.getContext('2d'),m=island.getContext('2d'),R=mini.width/2,S=island.width
  const px=x=>S*.5+(x-cx)*S/span,pz=z=>S*.5+(z-cz)*S/span
  const target=()=>game.car||game.p,route=navigation()
  function drawRoute(ctx,convertX,convertZ,width){
    const pin=game.waypoint
    if(!pin)return
    const path=game.car?.flying?[target(),pin]:route(target(),pin)
    ctx.save()
    ctx.lineJoin='round';ctx.lineCap='round'
    ctx.beginPath()
    for(const p of path)ctx.lineTo(convertX(p.x),convertZ(p.z))
    for(const [w,color] of [[width*1.6,dark],[width,yellow]]){
      ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke()
    }
    ctx.lineWidth=width*.66;ctx.setLineDash([width*1.1,width*1.42])
    for(const [a,b] of [[target(),path[0]],[path.at(-1),pin]]){
      ctx.beginPath();ctx.moveTo(convertX(a.x),convertZ(a.z));ctx.lineTo(convertX(b.x),convertZ(b.z));ctx.stroke()
    }
    ctx.restore()
  }
  function overview(){
    m.drawImage(base,0,0,S,S)
    m.fillStyle='#0f223326';m.fillRect(0,0,S,S)
    for(const [x,z,name] of [[-299,-689,'SIERRA VISTA'],[-543,268,'LAS COLINAS'],[-130,124,'CENTRO'],[289,242,'AZUL BAY'],[-462,-217,'RÍO VERDE']]){
      m.shadowColor=dark;m.shadowBlur=6
      label(m,px(x),pz(z),name,27,'#f5f6efdb')
      m.shadowBlur=0
    }
    drawRoute(m,px,pz,10)
    for(const [i,p] of places.entries()){
      const x=px(p.x),z=pz(p.z)
      circle(m,x,z,28,dark);circle(m,x,z,24,aqua)
      label(m,x,z,String(i+1).padStart(2,'0'),21,dark)
    }
    for(const e of game.secrets)if(e.found){
      const x=px(e.x),z=pz(e.z)
      circle(m,x,z,15,dark);label(m,x,z,'✦',22,yellow)
    }
    const p=target()
    pointer(m,px(p.x),pz(p.z),-p.yaw,21)
    if(game.waypoint){
      const x=px(game.waypoint.x),z=pz(game.waypoint.z)
      circle(m,x,z,19,dark);circle(m,x,z,14,yellow);circle(m,x,z,6,dark)
    }
    circle(m,S-66,63,33,dark);label(m,S-66,63,'N',31,'white')
    m.fillStyle='white';m.fillRect(41,S-51,200*S/span,5)
    label(m,41+100*S/span,S-79,'200 m',24,'white')
  }
  island.onclick=e=>{
    const rect=island.getBoundingClientRect()
    game.waypoint={x:cx+((e.clientX-rect.left)/rect.width-.5)*span,z:cz+((e.clientY-rect.top)/rect.height-.5)*span}
    const snapped=places.find(p=>hypot(p.x-game.waypoint.x,p.z-game.waypoint.z)<span*27/S)
    if(snapped)game.waypoint={...snapped}
    document.querySelector('#unpin').hidden=false
    overview()
  }
  function radar(){
    const p=target(),yaw=game.camera.yaw,k=R/(game.car?.flying?265:game.car?128:86)
    g.save();g.fillStyle='#185d81';g.fillRect(0,0,R*2,R*2)
    g.translate(R,R);g.rotate(yaw);g.scale(k,k)
    g.drawImage(base,cx-span/2-p.x,cz-span/2-p.z,span,span)
    drawRoute(g,x=>x-p.x,z=>z-p.z,8/k)
    g.restore()
    const shade=g.createRadialGradient(R,R,80,R,R,R)
    shade.addColorStop(0,'#00142900');shade.addColorStop(1,'#00142966')
    g.fillStyle=shade;g.fillRect(0,0,R*2,R*2)
    const at=(obj,limit=R-23)=>{
      const x=(obj.x-p.x)*k,z=(obj.z-p.z)*k,d=hypot(x,z),t=min(1,limit/(d||1))
      return [R+(x*cos(yaw)-z*sin(yaw))*t,R+(x*sin(yaw)+z*cos(yaw))*t,d]
    }
    for(const o of game.cars){
      if(o.traffic||o===game.car)continue
      const [x,y,d]=at(o)
      if(d<48||d>R-25)continue
      circle(g,x,y,15,dark)
      g.fillStyle=aqua;g.fillRect(x-9,y-4,18,8);g.fillRect(x-6,y-8,12,4)
      g.fillRect(x-8,y+3,4,4);g.fillRect(x+4,y+3,4,4)
    }
    for(const o of places){
      const [x,y,d]=at(o)
      if(d<45||d>R-24)continue
      circle(g,x,y,17,dark);circle(g,x,y,9,aqua)
    }
    const nx=R+(R-26)*sin(yaw),ny=R-(R-26)*cos(yaw)
    circle(g,nx,ny,23,dark);label(g,nx,ny,'N',27,'white')
    if(game.waypoint){
      const [x,y]=at(game.waypoint)
      circle(g,x,y,21,dark);circle(g,x,y,15,yellow);circle(g,x,y,6,dark)
    }
    pointer(g,R,R,yaw-p.yaw,25)
  }
  return {overview,radar}
}
