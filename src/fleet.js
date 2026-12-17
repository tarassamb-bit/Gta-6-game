import * as T from 'three'
import {Batch,GLASS,PAINT,LIGHT,LIT,CHROME,GLOW} from './geo.js'
import {bodywork} from './damage.js'
import {runningLights} from './running-lights.js'
import {TAU,PI,sin,cos,min,max,abs,mix,clamp,rng,tint,unit,cross,sub,sqrt} from './math.js'

// Parametric bodies for the city traffic. The front of every car is at -Z,
// the wheels touch y=0 and the footprint stays inside the 2 x 4.58 m box
// the physics and the camera already assume.
const styles={
  sedan:{L:[-2.28,2.26],W:.91,sill:.168,wr:.35,axles:[-1.42,1.42],nose:.812,belt:1.0,tail:.99,roof:1.45,gh:[-1.16,-.16,.65,1.79],cp:true,doors:4},
  hatch:{L:[-2.06,2.0],W:.89,sill:.168,wr:.34,axles:[-1.31,1.33],nose:.816,belt:1.0,tail:1.02,roof:1.5,gh:[-1.004,-.163,1.29,1.899],doors:4},
  wagon:{L:[-2.28,2.26],W:.91,sill:.168,wr:.35,axles:[-1.42,1.42],nose:.812,belt:1.01,tail:1.03,roof:1.47,gh:[-.92,-.06,1.84,2.16],doors:4,rails:true},
  coupe:{L:[-2.22,2.2],W:.92,sill:.142,wr:.35,axles:[-1.38,1.38],nose:.751,belt:.95,tail:.96,roof:1.33,gh:[-.954,.05,.472,1.884],cp:true,doors:2},
  suv:{L:[-2.26,2.22],W:.96,sill:.262,wr:.4,axles:[-1.42,1.44],nose:1.034,belt:1.2,tail:1.18,roof:1.82,gh:[-.92,-.26,1.84,2.12],doors:4,rails:true,clad:true},
  crossover:{L:[-2.2,2.14],W:.94,sill:.219,wr:.38,axles:[-1.37,1.37],nose:.88,belt:1.12,tail:1.1,roof:1.66,gh:[-1.09,-.218,1.27,2.023],doors:4,clad:true},
  pickup:{L:[-2.28,2.28],W:.96,sill:.262,wr:.4,axles:[-1.47,1.5],nose:1.0,belt:1.18,tail:1.16,roof:1.86,gh:[-.9,-.34,.32,.46],cp:true,doors:4,bed:true,clad:true},
  van:{L:[-2.26,2.27],W:.96,sill:.209,wr:.36,axles:[-1.48,1.52],nose:.88,belt:1.08,tail:1.06,roof:1.96,gh:[-1.48,-.88,2.14,2.22],doors:2,cargo:.2}
}
const kinds=[[],['sedan','hatch','wagon','coupe','sedan','hatch'],['suv','crossover','pickup','van','suv','crossover'],['sedan','hatch']]
const paints=[0xf1f1ec,0xb7bcc2,0x4a4f57,0x1d1f23,0xbf2a2c,0x1f4f8f,0x5ba5d4,0x1d8584,0x2f6c49,0xefc02e,0xe7722b,0xd6c5a1,0x6d1f30,0x9fd6c2]
const rims=['spoke5','multi','steel','black']
const plates=['CA 214','AZ 708','LU 331','PA 562','SV 097']
const glass=0x1a2731,trim=0x1b1d21,under=0x1f2124,chrome=0xc7cdd2

function shape(s){
  const [zf,zr]=s.L,[zA,zW,zR,zB]=s.gh
  const ends=z=>[clamp((z-zf)/.5),clamp((zr-z)/.42)]
  const round=e=>sqrt(1-(1-e)**2)
  const plan=z=>{const [f,r]=ends(z);return s.W*(.905+.095*round(min(f,r)))}
  const top=z=>{
    const [f,r]=ends(z)
    let T
    if(z<zA){const t=(z-zf)/(zA-zf);T=mix(s.nose,s.belt-.01,1-(1-t)**2.4)}
    else if(z<=zB)T=s.belt
    else{const t=(z-zB)/(zr-zB);T=mix(s.belt,s.tail,sqrt(t))}
    // Round the bumper edges over the last few centimetres.
    return T-.07*(1-round(clamp(f*3.2)))-.06*(1-round(clamp(r*3.5)))
  }
  const bottom=z=>{
    const [f,r]=ends(z)
    let B=s.sill+.043*(1-f)**2+.066*(1-r)**2
    for(const a of s.axles){
      const ra=s.wr+.065,dz=z-a
      if(abs(dz)<ra)B=max(B,s.wr+sqrt(ra*ra-dz*dz))
    }
    return min(B,top(z)-.086)
  }
  const roof=z=>{
    if(z<=zA||z>=zB)return s.belt
    if(z<zW)return mix(s.belt,s.roof-.033,1-(1-(z-zA)/(zW-zA))**1.41)
    if(z<=zR){const u=(z-(zW+zR)/2)/((zR-zW)/2);return s.roof-.033*u*u}
    return mix(s.roof-.033,s.belt,((z-zR)/(zB-zR))**1.39)
  }
  // Right half of the hull section, from the keel up to the centre line.
  // Index 5 is the shoulder crease, where the smoothing group changes.
  const hull=z=>{
    const W=plan(z),B=bottom(z),Tp=top(z),H=Tp-B
    return [[0,B],[W*.84,B],[W*.93,B+.05],[W*.957,B+H*.34],[W*.992,Tp-min(.2,H*.4)],[W,Tp-min(.11,H*.25)],[W*.965,Tp-.04],[W*.86,Tp+.003],[W*.55,Tp-.006],[0,Tp+.026]]
  }
  const cabin=z=>{
    const b=s.belt,R=roof(z),h=R-b,g0=plan(z)*.885,g1=plan(z)*.7,x=t=>mix(g0,g1,t**1.25)
    return [[x(0),b-.005],[x(.07),b+.07*h],[x(.55),b+.55*h],[x(.88),b+.88*h],[g1*.96,R-.012],[g1*.6,R+.01],[0,R+.016]]
  }
  const sideX=(z,y)=>{
    const p=hull(z)
    for(let i=2;i<7;i++)if(y<=p[i+1][1])return mix(p[i][0],p[i+1][0],clamp((y-p[i][1])/(p[i+1][1]-p[i][1]||1)))
    return p[7][0]
  }
  return {plan,top,bottom,roof,hull,cabin,sideX}
}

// A loft over rows of sections. Each face keeps its own colour, while the
// normals are averaged per position inside a smoothing group: panels shade
// smoothly and the shoulder and rocker keep a crisp crease.
function loft(b,rows,colour,centre){
  const grid=rows.map(([z,half])=>[...half.map(([x,y])=>[x,y,z]),...half.slice(0,-1).reverse().map(([x,y])=>[-x,y,z])])
  const normals=new Map(),key=(p,g)=>p.map(v=>Math.round(v*1e4)).join()+'|'+g
  const faces=[]
  for(let i=0;i+1<grid.length;i++)for(let j=0;j+1<grid[i].length;j++){
    const q=[grid[i][j],grid[i+1][j],grid[i+1][j+1],grid[i][j+1]]
    const zm=(rows[i][0]+rows[i+1][0])/2,half=rows[i][1].length-1,seg=j<half?j:2*half-1-j
    const out=sub(mid(q),centre(zm))
    let n=cross(sub(q[2],q[0]),sub(q[3],q[1]))
    if(n[0]*out[0]+n[1]*out[1]+n[2]*out[2]<0){q.reverse();n=n.map(v=>-v)}
    const [col,k,g=0]=colour(zm,seg)
    faces.push([q,col,k,g])
    for(const p of q){
      const id=key(p,g),a=normals.get(id)||[0,0,0]
      normals.set(id,[a[0]+n[0],a[1]+n[1],a[2]+n[2]])
    }
  }
  for(const [q,col,k,g] of faces){
    const at=q.map(p=>b.vertex(p,unit(normals.get(key(p,g))),col,k))
    b.i.push(at[0],at[1],at[2],at[0],at[2],at[3])
  }
}
const mid=q=>[0,1,2].map(i=>(q[0][i]+q[1][i]+q[2][i]+q[3][i])/4)
function samples(a,b,step,keys){
  const z=[]
  for(let v=a;v<b;v+=step)z.push(v)
  z.push(b,...keys.filter(v=>v>a&&v<b))
  return [...new Set(z.map(v=>Math.round(v*1e4)/1e4))].sort((p,q)=>p-q)
}

function body(b,s,f,o,detail,label){
  const [zf,zr]=s.L,[zA,zW,zR,zB]=s.gh,paint=o.paint,W=s.W
  const pillar=s.bed?-.214:zA+(zB-zA)*.486,cargo=s.cargo?zW+1.05:9
  const keys=[zA,zB,...s.axles.flatMap(a=>[a-s.wr-.065,a+s.wr+.065])]
  const z1=zr-.012
  loft(b,samples(zf,zr,detail?.04:.14,keys).map(z=>[z,f.hull(z)]),(z,seg)=>{
    if(seg<2)return [under,0,2]
    if(seg===2)return [s.clad?0x222428:paint,s.clad?0:PAINT,s.clad?3:0]
    if(s.bed&&seg>=7&&z>zB+.06&&z<zr-.1)return [0x2a2c30,0,4]
    return [paint,PAINT,seg<5?0:1]
  },z=>[0,(f.bottom(z)+f.top(z))/2,z])
  const roofCol=o.roof??paint
  loft(b,samples(zA,zB,detail?.05:.12,[zW-.032,zW,zW+.032,zR-.034,zR,zR+.034,pillar-.045,pillar+.045,cargo]).map(z=>[z,f.cabin(z)]),(z,seg)=>{
    const zone=z<zW?'ws':z>zR?'rw':'roof'
    if(seg===0)return [o.chrome?chrome:trim,o.chrome?CHROME:0,1]
    if(seg<=2){
      if(zone==='roof'&&s.doors===4&&abs(z-pillar)<.045)return [0x111315,0]
      if(z>cargo||z>zB-(s.cp?.52:.17))return [paint,PAINT]
      if(abs(z-zW)<.032||abs(z-zR)<.034)return [trim,0]
      return [glass,GLASS]
    }
    if(seg===3)return [zone==='roof'?roofCol:paint,PAINT]
    return zone==='roof'?[roofCol,PAINT]:[glass,GLASS]
  },z=>[0,s.belt,z])
  // Flat caps close the nose and tail sections.
  for(const [z,dir] of [[zf,-1],[zr,1]]){
    const p=f.hull(z),c=[0,(p[0][1]+p.at(-1)[1])/2,z]
    const ring=[...p.map(([x,y])=>[x,y,z]),...p.slice(0,-1).reverse().map(([x,y])=>[-x,y,z])]
    for(let i=0;i+1<ring.length;i++){
      const tri=dir<0?[c,ring[i],ring[i+1]]:[c,ring[i+1],ring[i]]
      const at=tri.map(q=>b.vertex(q,[0,0,dir],paint,PAINT))
      b.i.push(...at)
    }
  }
  // Lamps follow the shoulder around the corners, with a different signature
  // for the sport, touring and utility bodies. Keep the outlines at both LODs.
  const nose=f.top(zf),tail=f.top(zr),B0=f.bottom(zf),B1=f.bottom(zr),tw=f.plan(zr)
  const sport=o.style==='coupe'||o.style==='sedan',utility=s.bed||s.cargo
  const hy=nose-.073,ty=tail-.102,ice=0xd2f6ff,smoke=0x141d29
  const panel=(dir,z,x,y,w,h,taper,c,k=0)=>{
    const a=w*.5,t=a-taper
    b.quad([x-dir*a,y-h/2,z],[x+dir*a,y-h/2,z],[x+dir*t,y+h/2,z],[x-dir*t,y+h/2,z],c,k)
  }
  const width=f.plan(zf)
  panel(-1,zf-.008,0,B0+.112,width*1.72,.186,.096,under)
  panel(-1,zf-.014,0,B0+.117,width*1.28,.136,.074,0x080e14)
  panel(-1,zf-.01,0,hy-.023,width*(utility?1.32:.93),utility?.178:.087,.018,smoke)
  panel(1,zr+.011,0,B1+.105,tw*1.8,.181,.126,trim)
  panel(1,zr+.017,0,B1+.072,tw*1.33,.115,.07,0x090f16)
  if(o.bar||sport||s.clad){
    panel(1,zr+.009,0,ty,tw*1.61,.086,.013,0x480d18)
    panel(1,zr+.014,0,ty+.023,tw*1.55,.021,0,0xff2533,LIT)
  }
  for(const x of [-1,1]){
    const strip=(z,x0,x1,y0,y1,h,col,k=0)=>{
      const p=[x*x0,y0,z],q=[x*x1,y1,z]
      b.quad(p,q,[q[0],y1+h,z],[p[0],y0+h,z],col,k)
    }
    strip(zf-.018,width*.36,width*.94,hy-.063,hy-.042,.103,smoke)
    strip(zf-.023,width*.379,width*.931,hy+.014,hy+.038,.021,ice,LIGHT)
    strip(zf-.024,width*.89,width*.935,hy-(s.clad?.137:.034),hy+.038,.021,ice,LIGHT)
    if(!utility)strip(zf-.021,0,width*.38,hy+.014,hy+.014,.013,o.bar?ice:chrome,o.bar?LIT:CHROME)
    strip(zr+.018,tw*.435,tw*.964,ty-.058,ty-.024,.114,0x4a0d16)
    strip(zr+.023,tw*.433,tw*.958,ty+.022,ty+.054,.029,0xff2430,LIT)
    strip(zr+.022,tw*.55,tw*.921,ty-.035,ty-.009,.017,0xef1526,LIT)
    // Extend the light pipes down the sides of the wings.
    for(const dir of [-1,1]){
      const end=dir<0?zf:zr,len=dir<0?.36:.43,col=dir<0?ice:0xff1a24
      const pt=(t,dy)=>{
        const z=end-dir*len*t,y=f.top(z)-(dir<0?.093:.119)+dy
        return [x*(f.sideX(z,y)+.009),y,z]
      }
      for(let i=0,n=detail?9:3;i<n;i++){
        const a=i/n,d=(i+1)/n
        b.quad(pt(a,-.045*(1-a)),pt(d,-.045*(1-d)),pt(d,.033),pt(a,.033),dir<0?smoke:0x610d15)
        const lift=p=>[p[0]+x*.005,p[1],p[2]]
        b.quad(lift(pt(a,.009)),lift(pt(d,.009)),lift(pt(d,.028)),lift(pt(a,.028)),col,LIT)
      }
    }
    if(!detail)continue
    for(let i=0;i<3;i++){
      const u=width*(.49+i*.122)
      strip(zf-.026,u,u+.064,hy-.031,hy-.027,.026,0xf1fbff,LIGHT)
      strip(zr+.026,tw*.66+i*.063,tw*.683+i*.063,ty-.012,ty+.029,.01,0xff5436,LIT)
    }
    strip(zf-.027,width*.671,width*.819,B0+.058,B0+.195,.037,trim)
    strip(zr+.024,tw*.681,tw*.862,B1+.181,B1+.195,.022,0xd62128,LIT)
    for(let i=1;i<=3;i++)b.box(x*i*.126,B1+.063,zr-.04,.019,.123,.151,trim)
    const span=s.axles[1]-s.axles[0]-2*s.wr-.211
    b.box(x*(W-.071),s.sill+.043,(s.axles[0]+s.axles[1])*.5,.135,.086,span,trim)
    b.box(x*(W-.002),s.sill+.078,(s.axles[0]+s.axles[1])*.5,.014,.017,span*.96,o.chrome?chrome:tint(paint,.82))
  }
  // Fill the view through the wheel wells without lifting the undertray.
  b.box(0,s.sill+.168,0,2*(W-.259),.35,zr-zf-.38,under)
  if(!detail)return
  for(let i=0;i<3;i++)panel(-1,zf-.02,0,B0+.075+i*.042,width*(1.15-i*.082),.009,0,0x39414b)
  b.box(0,B0+.128,zf-.034,.386,.092,.021,0xe6e9e9)
  b.at(0,0,0,PI);label(b,0,B0+.128,-zf+.047,.335,.079,o.plate,0x1d3043);b.at(0,0,0)
  b.box(0,B1+.292,zr+.014,.527,.151,.035,trim)
  b.face(0,B1+.292,zr+.035,.452,.109,0xf1eee5)
  label(b,0,B1+.292,zr+.039,.395,.092,o.plate,0x1d3043)
  if(!s.bed){
    const deck=s.cp?zr-.077:zR-.077,y=s.cp?f.top(deck)+.054:s.roof+.016
    b.box(0,y,deck,s.cp?W*1.53:W*1.32,.042,s.cp?.102:.247,s.cp?trim:roofCol,PAINT)
    b.face(0,y-.016,deck+(s.cp?.054:.127),.55,.017,0xee1328,LIT)
  }
  for(const x of [-1,1]){
    // Mirror, door handles, shut lines and a wiper per side.
    const px=f.plan(zA+.22)*.885,mx=x*(px+.1),my=s.belt+.07
    b.rod([x*px,my-.03,zA+.25],[mx,my,zA+.23],.025,trim,5)
    b.oval(mx+x*.03,my+.01,zA+.25,.075,.06,.11,o.roof??paint,1,true,PAINT)
    const doors=s.doors===4?[zA+.06,pillar,min(zB-.19,1.09)]:[zA+.06,pillar+.46]
    for(const z of doors){
      const p=f.hull(z)
      for(let i=2;i<7;i++){
        const a=[x*(p[i][0]+.003),p[i][1]+(i===2?.04:0),z],c=[x*(p[i+1][0]+.003),p[i+1][1]-(i===6?.02:0),z]
        b.quad(a,[a[0],a[1],z+.01],[c[0],c[1],z+.01],c,0x111214)
      }
    }
    for(let d=0;d+1<doors.length;d++){
      const z=doors[d+1]-.22,y=s.belt-.1
      b.box(x*(f.sideX(z,y)+.006),y,z,.025,.032,.15,o.chrome?chrome:0x2a2d31,CHROME)
    }
    b.rod([x*.06,s.belt+.02,zA+.07],[x*.6,s.belt+.03,zA+.03],.011,trim,4)
    b.rod([x*tw*.45,B1+.06,z1-.08],[x*tw*.45,B1+.06,z1+.03],.032,0x7b7f84,8,.03,CHROME,true)
    if(s.rails||o.rails)for(const z of [zW+.12,zR-.08])b.box(x*f.plan(0)*.6,s.roof+.02,z,.05,.06,.08,trim),
      b.rod([x*f.plan(0)*.6,s.roof+.06,zW+.1],[x*f.plan(0)*.6,s.roof+.06,zR-.06],.022,o.chrome?chrome:trim,6,.022,CHROME)
    if(s.clad)for(const a of s.axles){
      // Black arch mouldings follow the wheel opening.
      let prev
      for(let i=0;i<=12;i++){
        const t=PI*i/12,ra=s.wr+.085,y=s.wr+ra*sin(t),z=a+ra*cos(t)
        if(y<s.sill)continue
        const p=[x*(f.sideX(z,y)+.012),y,z]
        if(prev)b.rod(prev,p,.045,0x222428,5)
        prev=p
      }
    }
    if(s.bed){
      b.box(x*(W-.04),s.belt+.04,(zB+zr)/2,.08,.08,zr-zB-.1,trim)
      b.box(x*tw*.8,tail-.18,z1-.08,.16,.32,.2,0xd2201c,LIT)
    }
    if(o.taxi)for(let i=0;i<14;i++){
      const z=-1.1+i*.16,y=s.belt-.19
      b.box(x*(f.sideX(z,y)+.004),y,z,.012,.075,.16,i%2?0xf6ebd0:0x111111)
    }
  }
  if(o.taxi){
    b.box(0,s.roof+.1,(zW+zR)/2,.66,.16,.26,0xffd23c,LIT)
    label(b,0,s.roof+.105,(zW+zR)/2+.135,.5,.13,'TAXI',0x111111)
  }
}

function tyre(b,s,r,style,detail){
  const n=detail?32:12,p=(a,R,d)=>[s*d,R*r*cos(a),R*r*sin(a)]
  const q=(a,c,d,e,col,k=0)=>s>0?b.quad(a,c,d,e,col,k):b.quad(e,d,c,a,col,k)
  const rim={steel:0xbfc6ce,black:0x7d8893,multi:0xe1e4e6,spoke5:0xc9cfd3}[style]
  const profile=detail?[[.87,-.112],[.977,-.094],[1,-.078],[1,.075],[.974,.094],[.909,.11],[.82,.111],[.793,.113],[.75,.116],[.714,.098]]:[[.91,-.102],[1,-.066],[1,.077],[.915,.11],[.762,.111],[.704,.097]]
  for(let i=0;i<n;i++){
    const a=TAU*i/n,c=TAU*(i+1)/n
    for(let j=1;j<profile.length;j++){
      const [R,l]=profile[j-1],[Q,m]=profile[j],alloy=j>=profile.length-2
      q(p(a,R,l),p(c,R,l),p(c,Q,m),p(a,Q,m),alloy?rim:j<4?0x141619:0x23252a,alloy?CHROME:0)
    }
    q(p(a,.715,.098),p(c,.715,.098),p(c,.53,.077),p(a,.53,.077),0x11151b)
    q(p(a,.53,.077),p(c,.53,.077),p(c,0,.077),p(a,0,.077),detail?0x52575d:0x2b3136)
  }
  const spokes=style==='multi'?10:style==='steel'?6:5
  for(let i=0;i<spokes;i++){
    const a=i*TAU/spokes,sw=style==='multi'?.138:.258
    const blade=(u,v,w,t,col,k)=>q(p(u,.136,.125),p(v,.136,.125),p(w,.733,.108),p(t,.733,.108),col,k)
    blade(a-sw,a+sw,a+sw+.113,a-sw+.087,0x292f39,0)
    blade(a-sw,a,a+.123,a-sw+.097,rim,CHROME)
    if(detail&&style!=='multi')blade(a+.04,a+sw,a+sw+.146,a+sw+.028,0xd3d9dc,CHROME)
  }
  if(!detail)return
  b.rod(p(0,0,.085),p(0,0,.13),r*.195,0x424953,16,r*.165,CHROME,true)
  b.rod(p(0,0,.13),p(0,0,.136),r*.084,chrome,12,r*.084,CHROME,true)
  for(let i=0;i<5;i++){
    const a=i*TAU/5
    b.rod(p(a,.131,.13),p(a,.131,.135),.007,trim,5,.007,0,true)
  }
}

export function design(type,j){
  const r=rng(9157+j*131),style=r.pick(kinds[type]||kinds[1]),taxi=type===3
  const paint=taxi?0xf5c518:r.pick(paints)
  const two=!taxi&&style!=='van'&&style!=='pickup'&&r()<.22
  return {style,paint,taxi,roof:two?(paint===0xf1f1ec||paint===0x1d1f23?0x2c2f33:r.pick([0xf1f1ec,0x1d1f23])):undefined,
    rim:taxi?'steel':r.pick(rims),plate:plates[j%plates.length],rails:style==='hatch'&&r()<.3,bar:r()<.4,chrome:r()<.3}
}

export function trafficFleet(world,game){
  const models=[],near=new Map(),far=new Map(),wheels=new Map()
  const lights=runningLights(world,game,models)
  const label=world.label
  const key=o=>[o.style,o.paint,o.roof,o.taxi,o.rim,o.plate,o.rails,o.bar,o.chrome].join('|')
  function geometry(o,detail){
    const cache=detail?near:far,k=key(o)
    if(!cache.has(k)){
      const s=styles[o.style],f=shape(s),b=new Batch()
      body(b,s,f,o,detail,label)
      if(!detail)for(const z of s.axles)for(const x of [-1,1]){
        b.at(x*(s.W-.12),s.wr,z);tyre(b,x,s.wr,o.rim,false)
      }
      cache.set(k,b.geometry())
    }
    return cache.get(k)
  }
  function wheel(o,side){
    const s=styles[o.style],k=o.rim+s.wr+side
    if(!wheels.has(k)){const b=new Batch();tyre(b,side,s.wr,o.rim,true);wheels.set(k,b.geometry())}
    return wheels.get(k)
  }
  let builds=0
  for(const [j,c] of game.cars.entries()){
    if(!j||c.type===4)continue
    const o=design(c.type,j),s=styles[o.style]
    const root=new T.Group(),lo=new T.Mesh(geometry(o,false),world.mat)
    lo.castShadow=lo.receiveShadow=true
    root.add(lo)
    const tyres=[]
    for(const z of s.axles)for(const x of [-1,1]){
      const m=new T.Mesh(wheel(o,x),world.mat)
      m.position.set(x*(s.W-.12),s.wr,z);m.castShadow=true;m.visible=false
      root.add(m);tyres.push({mesh:m,y:s.wr,z})
    }
    const [zf,zr]=s.L,lamps=[]
    for(const x of [-1,1]){
      lamps.push({local:new T.Vector3(x*s.W*.598,s.nose-.14,zf-.03),end:-1})
      lamps.push({local:new T.Vector3(x*s.W*.6,s.tail-.16,zr+.03),end:1})
    }
    root.visible=false
    world.scene.add(root)
    const model={root,c,o,lo,hi:null,tyres,lamps,deform:bodywork(root,[lo])}
    models.push(model)
  }
  return ()=>{
    const t=game.car||game.p
    builds=0
    for(const m of models){
      const {root,c,lo,tyres}=m
      c.mesh.visible=false
      const d=(c.x-t.x)**2+(c.z-t.z)**2
      root.visible=d<228**2
      if(!root.visible)continue
      root.position.copy(c.mesh.position)
      root.rotation.copy(c.mesh.rotation)
      let close=d<40**2
      // Detailed bodies are built on first approach, two per frame at most.
      if(close&&!m.hi){
        if(builds<2||near.has(key(m.o))){
          builds++
          m.hi=new T.Mesh(geometry(m.o,true),world.mat)
          m.hi.castShadow=m.hi.receiveShadow=true
          root.add(m.hi)
          m.deform=bodywork(root,[m.hi,lo])
        }else close=false
      }
      m.deform(c)
      lo.visible=!close
      lo.castShadow=d<55**2
      if(m.hi)m.hi.visible=close
      for(const {mesh,y,z} of tyres){
        mesh.visible=close
        if(!close)continue
        mesh.position.y=y+clamp(c.ground-c.y+(c.pitch-c.grade)*z+(c.bank-c.roll)*mesh.position.x,-.075,.062)
        mesh.rotation.set(-c.travel/y,z<0?c.turn*.38:0,0,'YXZ')
      }
    }
    lights()
  }
}
