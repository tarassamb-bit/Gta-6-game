import {platform} from './world.js'
import {min,max,floor} from './math.js'

// The curved footways and sloping deck are not axis-aligned. Index just
// their top triangles so feet and tyres sample exactly what was drawn.
export function floors(cx,cz,width,depth){
  const cells=new Map()
  const key=(x,z)=>x*128+z
  function triangle([x,y,z],[X,Y,Z],[u,v,w]){
    const ax=X-x,az=Z-z,bx=u-x,bz=w-z,inv=1/(ax*bz-bx*az)
    const sample=(px,pz)=>{
      const s=((px-x)*bz-(pz-z)*bx)*inv,t=((pz-z)*ax-(px-x)*az)*inv
      if(s>=-1e-6&&t>=-1e-6&&s+t<=1.000001)return y+s*(Y-y)+t*(v-y)
    }
    for(let i=floor(min(x,X,u)/4);i<=floor(max(x,X,u)/4);i++){
      for(let j=floor(min(z,Z,w)/4);j<=floor(max(z,Z,w)/4);j++){
        const k=key(i,j)
        if(!cells.has(k))cells.set(k,[])
        cells.get(k).push(sample)
      }
    }
  }
  platform(cx,cz,width,depth,null,0,(u,v)=>{
    const x=u+cx,z=v+cz,list=cells.get(key(floor(x/4),floor(z/4)))
    if(list)for(const sample of list){
      const h=sample(x,z)
      if(h!=null)return h
    }
    return null
  })
  return (a,b,c,d)=>{triangle(a,b,c);triangle(a,c,d)}
}

