import * as T from 'three'
import {rng,TAU,sin,cos} from './math.js'

// One lightweight dynamic mesh carries circling seabirds and park butterflies,
// keeping the whole sky alive for a single draw call.
export function wildlife(world){
  const r=rng(64193),birds=[]
  const flocks=[[70,180,55,35,9],[95,290,52,46,8],[24,372,42,48,6],[46,74,42,38,6],[188,92,50,40,5],[246,282,68,56,6],[-14,520,60,42,5],[-230,-560,60,46,5],[-196,-456,34,28,7],[-176,-506,28,22,5],[500,-27,34,32,8,24],[534,62,43,23,6,12]]
  for(const [cx,cz,rx,rz,count,base=10] of flocks)for(let i=0;i<count;i++){
    const k=r(.42,1)
    birds.push({cx,cz,rx:rx*k,rz:rz*k,y:r(base,31),phase:r(0,TAU),speed:r(.075,.18)*(r()<.5?1:-1),size:r(.42,.72),flap:r(4.3,6.6),fo:r(0,TAU)})
  }
  const flies=[]
  for(const [px,pz] of [[-120,0],[-200,240],[-280,80]])for(let i=0;i<8;i++){
    const s=i%4<2?1:-1,t=i%2?1:-1
    flies.push({cx:px+s*12.4+r(-2,2),cz:pz+t*12.4+r(-2,2),y:4.17+r(1.15,2.05),rad:r(.6,2.1),h:r(.22,.7),phase:r(0,TAU),speed:r(.5,1.),flap:r(13,19),col:r.pick([[1,.83,.24],[1,.38,.48],[1,.95,.86],[1,.56,.27],[.78,.5,1],[.4,.8,1]])})
  }
  for(let i=0;i<9;i++)flies.push({cx:13.9+r(-.35,.35),cz:224+r(0,24),y:4.17+r(1.05,1.6),rad:r(.4,1.1),h:r(.2,.55),phase:r(0,TAU),speed:r(.5,.95),flap:r(13,19),col:r.pick([[1,.83,.24],[1,.38,.48],[1,.95,.86],[1,.56,.27],[.78,.5,1]])})
  // Butterflies over the village geraniums and plaza planters.
  for(const [px,pz,n,y=83.1] of [[-190.4,-465.2,10],[-204.6,-469,6],[-184.6,-448.6,5],[-204.8,-448.6,5],[-196,-458,6],[492.1,-39.4,4,7.88],[507.8,-39.4,4,7.88],[495,-17.07,3,7.88],[504.95,-17.07,3,7.88]]){
    for(let i=0;i<n;i++)flies.push({cx:px+r(-1.5,1.5),cz:pz+r(-1.4,1.4),y:y+r(.9,1.8),rad:r(.5,1.7),h:r(.22,.62),phase:r(0,TAU),speed:r(.4,.95),flap:r(13,19),col:r.pick([[1,.83,.24],[1,.38,.48],[1,.95,.86],[1,.56,.27],[.78,.5,1]])})
  }

  const birdVerts=birds.length*12,flyVerts=flies.length*6,total=birdVerts+flyVerts
  const pos=new Float32Array(total*3),col=new Float32Array(total*3)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(pos,3))
  geo.setAttribute('color',new T.BufferAttribute(col,3))
  geo.boundingSphere=new T.Sphere(new T.Vector3(0,0,0),5000)
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:true})
  const mesh=new T.Mesh(geo,mat)
  mesh.frustumCulled=false
  world.scene.add(mesh)
  let i=0
  const put=(x,y,z,cr,cg,cb)=>{const k=i*3;pos[k]=x;pos[k+1]=y;pos[k+2]=z;col[k]=cr;col[k+1]=cg;col[k+2]=cb;i++}
  function update(){
    const t=performance.now()*.001
    const day=world.u?.uDay?.value??1
    mat.color.setScalar(.22+.8*day)
    i=0
    for(const b of birds){
      const a=b.phase+t*b.speed
      const x=b.cx+cos(a)*b.rx,z=b.cz+sin(a)*b.rz
      const y=b.y+sin(t*.47+b.phase)*1.8
      let dx=-sin(a)*b.rx*b.speed,dz=cos(a)*b.rz*b.speed
      const dl=Math.hypot(dx,dz)||1
      dx/=dl;dz/=dl
      const sx=-dz,sz=dx,s=b.size,L=s*1.15,W=s*.24,S=s*2.05
      const flap=sin(t*b.flap+b.fo)
      const nx=x+dx*L,nz=z+dz*L,tx=x-dx*L*1.3,tz=z-dz*L*1.3
      const lx=x-sx*W,lz=z-sz*W,rx=x+sx*W,rz=z+sz*W
      put(nx,y,nz,.97,.98,1);put(lx,y+.015,lz,.86,.9,.94);put(tx,y+.02,tz,.72,.77,.82)
      put(nx,y,nz,.97,.98,1);put(tx,y+.02,tz,.72,.77,.82);put(rx,y+.015,rz,.86,.9,.94)
      for(const m of [-1,1]){
        const rxa=x+dx*L*.42+sx*W*m,rza=z+dz*L*.42+sz*W*m
        const rxb=x-dx*L*.56+sx*W*m,rzb=z-dz*L*.56+sz*W*m
        const wtx=x-dx*L*.07+sx*S*m,wtz=z-dz*L*.07+sz*S*m
        put(rxa,y+.01,rza,.95,.97,1);put(wtx,y+flap*s*.62,wtz,.56,.63,.7);put(rxb,y+.01,rzb,.85,.89,.93)
      }
    }
    for(const f of flies){
      const a=f.phase+t*f.speed
      const x=f.cx+cos(a)*f.rad+sin(t*2.3+f.phase)*.35
      const z=f.cz+sin(a)*f.rad*.82+cos(t*1.9+f.phase)*.3
      const y=f.y+sin(t*2.6+f.phase)*f.h
      let dx=-sin(a),dz=cos(a),dl=Math.hypot(dx,dz)||1
      dx/=dl;dz/=dl
      const sx=-dz,sz=dx,s=.085,fl=Math.abs(sin(t*f.flap+f.phase))*.75+.25
      const [cr,cg,cb]=f.col
      for(const m of [-1,1]){
        const tx=x+sx*s*1.55*m,tz=z+sz*s*1.55*m
        put(x+dx*s*.65,y,z+dz*s*.65,cr,cg,cb)
        put(x-dx*s*.65,y,z-dz*s*.65,cr,cg,cb)
        put(tx,y+s*.85*fl,tz,cr*.92,cg*.92,cb*.92)
      }
    }
    geo.setDrawRange(0,i)
    geo.attributes.position.needsUpdate=true
    geo.attributes.color.needsUpdate=true
  }
  update()
  return update
}
