import {roads} from './world.js'
import {hypot,abs,floor} from './math.js'

// One graph vertex per sample on the same centre lines that form the asphalt.
// Connecting only same-level neighbours keeps bridge decks out of the river.
export function navigation(){
  const nodes=[],cells=new Map()
  function link(a,b){
    const d=a.distanceTo(b)
    nodes[a.nav].edges.push([b.nav,d]);nodes[b.nav].edges.push([a.nav,d])
  }
  for(const road of roads){
    for(let i=0;i<road.path.length;i++){
      const p=road.path[i],x=floor(p.x/4),z=floor(p.z/4)
      p.nav=nodes.length
      nodes.push({p,edges:[]})
      if(i)link(road.path[i-1],p)
      for(let u=x-1;u<=x+1;u++)for(let v=z-1;v<=z+1;v++){
        for(const q of cells.get(u*2048+v)||[]){
          if(abs(p.nav-q.nav)>1&&p.distanceToSquared(q)<7.8)link(q,p)
        }
      }
      const key=x*2048+z
      if(!cells.has(key))cells.set(key,[])
      cells.get(key).push(p)
    }
  }
  let goal=null,cost,next,end
  function nearest(point){
    let best=Infinity,index=0
    for(const {p} of nodes){
      const d=(p.x-point.x)**2+(p.z-point.z)**2
      if(d<best){best=d;index=p.nav}
    }
    return index
  }
  // Compute all routes to one destination just once, then reuse as the car moves.
  function setGoal(point){
    goal=point;end=nearest(point)
    cost=new Float64Array(nodes.length).fill(Infinity)
    next=new Int32Array(nodes.length).fill(-1)
    cost[end]=0
    const queue=[end]
    for(let j=0;j<queue.length;j++){
      const id=queue[j]
      for(const [neighbor,d] of nodes[id].edges){
        const value=cost[id]+d
        if(value+.0001>=cost[neighbor])continue
        next[neighbor]=id;cost[neighbor]=value
        queue.push(neighbor)
      }
    }
  }
  return (from,to)=>{
    if(!to)return []
    if(goal!==to)setGoal(to)
    const route=[]
    for(let i=nearest(from);i!==-1;i=next[i])route.push(nodes[i].p)
    return route
  }
}
