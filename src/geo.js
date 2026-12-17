import * as T from 'three'
import {add,sub,mul,cross,unit,cos,sin,TAU,tint,mix,clamp} from './math.js'

// All static details in a tile share a draw call, including the lettering and glass.
export const ROAD=1, PAVE=2, LAND=3, WINDOWS=4, GLASS=5, LIT=6, PAINT=7, FABRIC=8, WOOD=9, PRINT=10, LEAF=11, LIGHT=12, STRIP=13, CHROME=14, BRICK=15, TRUNK=16, FACADE=17, GLOW=18, DISPLAY=24, FAIR_LIGHT=27,
  STONE=30, PAVERS=34, PANTILE=35, POOL=36, CANOPY=37, GARDEN=38, JET=39, BASIN=40
const ico=[]
export class Batch {
  constructor(){this.p=[];this.n=[];this.c=[];this.uv=[];this.i=[];this.at(0,0,0)}
  at(x,y,z,a=0,scale=1){this.x=x;this.y=y;this.z=z;this.s=sin(a);this.co=cos(a);this.sc=scale;return this}
  point(x,y,z){return [this.x+(this.co*x+this.s*z)*this.sc,this.y+y*this.sc,this.z+(this.co*z-this.s*x)*this.sc]}
  vertex(p,n,c,k=0,u=0,v=0){
    if(k===LEAF||k===CANOPY||k===25||k===28)this.bends=true
    const j=this.p.length/3, a=this.co,b=this.s,q=this.sc
    this.p.push(this.x+(a*p[0]+b*p[2])*q,this.y+p[1]*q,this.z+(a*p[2]-b*p[0])*q)
    this.n.push((a*n[0]+b*n[2])*127,n[1]*127,(a*n[2]-b*n[0])*127)
    this.c.push(c>>16,(c>>8)&255,c&255)
    this.uv.push(u,v,k)
    return j
  }
  tri(a,b,c,col,k=0){
    const n=unit(cross(sub(b,a),sub(c,a))),i=this.vertex(a,n,col,k)
    this.vertex(b,n,col,k,1,0);this.vertex(c,n,col,k,0,1)
    this.i.push(i,i+1,i+2)
  }
  quad(a,b,c,d,col,k=0,u=1,v=1,ox=0,oy=0,top=col){
    if(k===WINDOWS){
      // Offset whole panes so repeated balcony modules have distinct rooms.
      // This stays constant on a curved facade and during camera movement.
      const [x,y,z]=this.point(...a)
      ox+=Math.floor(x*1.25+z*.31)%157
      oy+=Math.floor(z*.86+y*1.34)%199
    }
    const n=unit(cross(sub(b,a),sub(d,a))),i=this.vertex(a,n,col,k,ox,oy)
    this.vertex(b,n,col,k,u+ox,oy);this.vertex(c,n,top,k,u+ox,v+oy);this.vertex(d,n,top,k,ox,v+oy)
    this.i.push(i,i+1,i+2,i,i+2,i+3)
  }
  flat(x,y,z,w,d,c,k=0){const l=x-w/2,r=x+w/2,f=z+d/2,b=z-d/2;this.quad([l,y,f],[r,y,f],[r,y,b],[l,y,b],c,k,w,d)}
  face(x,y,z,w,h,c,k=0,u=1,v=1,ox=0,oy=0,top=c){
    const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2
    this.quad([l,b,z],[r,b,z],[r,t,z],[l,t,z],c,k,u,v,ox,oy,top)
  }
  box(x,y,z,w,h,d,c,k=0,base=c,bottom=true){
    const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,f=z+d/2,a=z-d/2
    const A=[l,b,f],B=[r,b,f],C=[r,t,f],D=[l,t,f],E=[l,b,a],F=[r,b,a],G=[r,t,a],H=[l,t,a]
    this.quad(A,B,C,D,base,k,w,h,0,0,c);this.quad(F,E,H,G,base,k,w,h,0,0,c)
    this.quad(E,A,D,H,base,k,d,h,0,0,c);this.quad(B,F,G,C,base,k,d,h,0,0,c)
    this.quad(D,C,G,H,c,k,w,d)
    if(bottom)this.quad(E,F,B,A,base,k,w,d)
  }
  // Loft a sequence of elliptical sections around a vertical axis.
  rings(rows,c,k=0,sides=12,soft=true,ends=true){
    const start=this.p.length/3
    for(let i=0;i<rows.length;i++){
      const [y,rx,rz=rx,x=0,z=0,col=c]=rows[i],lo=rows[Math.max(0,i-1)],hi=rows[Math.min(rows.length-1,i+1)]
      for(let j=0;j<=sides;j++){
        const a=j*TAU/sides,ax=sin(a),az=cos(a)
        let n=unit([ax/rx,(lo[1]-hi[1])/((hi[0]-lo[0])||1)/rx,az/rz])
        const id=this.vertex([x+rx*ax,y,z+rz*az],n,col,k,j/sides,i/(rows.length-1))
        if(i&&j){const t=id-sides-1;this.i.push(t-1,t,id,t-1,id,id-1)}
      }
    }
    if(ends)for(const i of [0,rows.length-1]){
      const [y,rx,rz=rx,x=0,z=0,col=c]=rows[i]
      const root=this.vertex([x,y,z],[0,i?1:-1,0],col,k)
      for(let j=0;j<=sides;j++){
        const a=j*TAU/sides,id=this.vertex([x+rx*sin(a),y,z+rz*cos(a)],[0,i?1:-1,0],col,k)
        if(j)this.i.push(root,i?id-1:id,i?id:id-1)
      }
    }
  }
  pole(x,y,z,r,h,c,s=8,tr=r,k=0){this.rings([[y,r,r,x,z],[y+h,tr,tr,x,z]],c,k,s)}
  rod(a,b,r,c,sides=7,tr=r,k=0,cap=false,v0=0,v1=1){
    const dir=unit(sub(b,a)),u=unit(cross(dir,Math.abs(dir[1])>.9?[1,0,0]:[0,1,0])),v=cross(dir,u)
    for(let i=0;i<=sides;i++){
      const t=TAU*i/sides,n=add(mul(u,cos(t)),mul(v,sin(t))),p=add(a,mul(n,r)),q=add(b,mul(n,tr))
      const id=this.vertex(p,n,c,k,i/sides,v0)
      this.vertex(q,n,c,k,i/sides,v1)
      if(i)this.i.push(id-2,id,id+1,id-2,id+1,id-1)
      if(cap&&i){this.tri(a,p,lastP,c,k);this.tri(b,lastQ,q,c,k)}
      var lastP=p,lastQ=q
    }
  }
  oval(x,y,z,rx,ry,rz,c,detail=0,soft=false,k=0){
    if(!ico[detail])ico[detail]=new T.IcosahedronGeometry(1,detail).attributes.position.array
    const p=ico[detail]
    for(let i=0;i<p.length;i+=9){
      const a=[x+p[i]*rx,y+p[i+1]*ry,z+p[i+2]*rz],b=[x+p[i+3]*rx,y+p[i+4]*ry,z+p[i+5]*rz],d=[x+p[i+6]*rx,y+p[i+7]*ry,z+p[i+8]*rz]
      if(!soft)this.tri(a,b,d,c,k)
      else for(let j=0;j<3;j++){const h=i+j*3;this.i.push(this.vertex([a,b,d][j],unit([p[h]/rx,p[h+1]/ry,p[h+2]/rz]),c,k))}
    }
  }
  geometry(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    g.setAttribute('normal',new T.Int8BufferAttribute(this.n,3,true))
    g.setAttribute('pigment',new T.Uint8BufferAttribute(this.c,3,true))
    g.setAttribute('surface',new T.Float32BufferAttribute(this.uv,3))
    g.setIndex(this.i)
    for(const hook of this.onGeometry||[])hook(g)
    g.computeBoundingSphere()
    return g
  }
  mesh(mat,cast=true){const m=new T.Mesh(this.geometry(),mat);m.castShadow=cast;m.receiveShadow=true;return m}
}
