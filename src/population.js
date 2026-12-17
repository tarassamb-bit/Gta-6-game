import {lane,jump} from './jump.js'
import {Object3D,CurvePath,LineCurve3,QuadraticBezierCurve3,Vector3} from 'three'
import {character} from './person.js'
import {scenicRoutes,crossingSpeed} from './traffic.js'
import {residents} from './locals.js'
import {carMesh,colors,wheels} from './car.js'
import {vehicle,simulation,touchesCar,fitsVehicle,wheelPlane} from './motion.js'
import {cityX,cityZ,roads,height,overlap} from './world.js'
import {cos,sin,PI,TAU,rng,abs,min,max,hypot,atan2,clamp,damp,angle,mix} from './math.js'

// Closed circuits with softened corners. Offsets keep opposing vehicles in their lanes.
function circuit(corners,radius=5.1){
  const points=[]
  for(let i=0;i<corners.length;i++){
    const [x,z]=corners[i]
    for(const j of [-1,1]){
      const [u,v]=corners[(i+j+corners.length)%corners.length],l=hypot(u-x,v-z)
      points.push(new Vector3(x+(u-x)*radius/l,4,z+(v-z)*radius/l))
    }
  }
  const curve=new CurvePath()
  for(let i=0;i<corners.length;i++){
    const [x,z]=corners[i]
    curve.add(new QuadraticBezierCurve3(points[2*i],new Vector3(x,4,z),points[2*i+1]))
    curve.add(new LineCurve3(points[2*i+1],points[(2*i+2)%points.length]))
  }
  const length=curve.getLength(),n=Math.ceil(length/.39)
  const samples=Array.from({length:n+1},(_,i)=>curve.getPoint(i/n))
  function at(s){
    const t=((s+length)%length)/length*n,i=Math.floor(t),a=samples[i],b=samples[i+1]
    return {x:mix(a.x,b.x,t-i),z:mix(a.z,b.z,t-i),yaw:atan2(a.x-b.x,a.z-b.z)}
  }
  return {length,at}
}
function rectangle(x,z,X,Z,rev=false,r=6){
  const points=[[x,z],[X,z],[X,Z],[x,Z]]
  return circuit(rev?points.reverse():points,r)
}
export function populate(world){
  const r=rng(4043)
  const cars=[],drivers=[],people=[]
  function park(x,z,yaw,type,color,traffic=false){
    const c=vehicle(x,z,yaw,type)
    c.traffic=traffic
    // The undriven fleet only needs a pose here. The detailed models in
    // fleet.js share their geometry and paint across the whole city.
    c.mesh=type===0?carMesh(world,color,type,false):new Object3D()
    c.mesh.rotation.order='YXZ'
    c.mesh.position.set(x,c.y,z);c.mesh.rotation.y=yaw
    cars.push(c)
    return c
  }
  park(4.861,242.16,.009,0,colors[0])
  park(4.85,236.15,0,4,0x1b716a)
  for(const x of cityX)for(const z of cityZ.slice(1)){
    for(const side of [-1,1]){
      const p=z-40+r.pick([-20,-12,4,20])
      if((x===0&&abs(p-243)<14&&side===1)||r()>.77)continue
      park(x+4.85*side,p,side>0?0:PI,r.pick([1,1,2]),r.pick(colors))
    }
  }
  for(const z of cityZ)for(const x of cityX.slice(1))if(r()>.35){
    const s=r.pick([-1,1])
    park(x-40+r.pick([-20,12,20]),z+4.86*s,-s*PI/2,r.pick([1,2]),r.pick(colors))
  }
  const paths=[
    rectangle(-318.12,-118.12,-1.88,358.12),
    rectangle(-241.88,-41.88,1.88,281.88,true),
    rectangle(-158.12,-38.12,-1.88,198.12),
    rectangle(-241.88,-121.88,-78.12,361.88,true),
    rectangle(-318.12,41.88,-81.88,278.12),
    rectangle(-321.88,118.12,-158.12,201.88,true),
    ...scenicRoutes()
  ]
  for(const path of paths){
    const count=Math.ceil(path.length/(path.country?261:145))
    for(let i=0;i<count;i++){
      let s=path.length*(i+.22)/count,q=path.at(s)
      for(let j=0;j<20&&drivers.some(c=>hypot(c.x-q.x,c.z-q.z)<15);j++){
        s+=9;q=path.at(s)
      }
      const type=r.pick([1,1,2,3])
      const c=park(q.x,q.z,q.yaw,type,type===3?0xffbe24:r.pick(colors),true)
      c.route=path;c.s=s;c.cruise=path.country?r(10.2,15.7):r(6.7,10.7)
      drivers.push(c)
    }
  }
  const game=simulation(cars,people)
  const locals=residents(world,game,rectangle)
  locals.walkers(circuit([[16.5,-22],[49.9,-22],[49.9,16],[42,16],[69,-22],[101.7,-64.4],[16.5,-64.4]],2.58),11,4)
  locals.walkers(rectangle(49.9,-108,82.6,-64.4,false,3),6)
  locals.pair(102.26,-76.52,.631)
  locals.pair(64.42,-11.89,-1.15)
  game.roads=roads
  const player=character(world)
  // A junction is released once the rear clears the crossing, so two streams
  // cannot stop nose-to-nose while making opposite turns.
  const signals=new Map()
  function junctions(){
    for(const [key,c] of signals){
      if(max(abs(c.x-c.jx),abs(c.z-c.jz))>19||c.leaving)signals.delete(key)
    }
    for(const c of drivers){
      c.crossX=Math.round(c.x/80)*80;c.crossZ=Math.round((c.z-40)/80)*80+40
      if(c.route.country)for(const [x,z] of [[470,-120],[232,-403],[-323,-363],[-410,204],[-433,22]]){
        if(abs(c.x-x)<23&&abs(c.z-z)<23){c.crossX=x;c.crossZ=z;break}
      }
      c.gap=max(abs(c.x-c.crossX),abs(c.z-c.crossZ))
    }
    drivers.sort((a,b)=>a.gap-b.gap)
    for(const c of drivers){
      const x=c.crossX,z=c.crossZ,d=c.gap
      c.wait=Infinity;c.leaving=false
      if(d>19)continue
      if((x>0||x< -320||z>360||z< -120)&&x%80===0)continue
      const key=x*1000+z,owner=signals.get(key)
      const approach=(c.x-x)*sin(c.yaw)+(c.z-z)*cos(c.yaw)
      if(owner===c){
        c.leaving=approach<0&&d>8
      }else if(!owner&&(approach>0||d<8)){
        c.jx=x;c.jz=z;signals.set(key,c)
      }else if(approach>0)c.wait=max(0,(d-9.85)*1.48)
    }
  }
  function step(dt){
    junctions()
    const approach=game.car?lane(game.car.x,game.car.z,4):-Infinity
    const crossing=approach>=-20&&approach<5&&cos(game.car.yaw)*jump.rz+sin(game.car.yaw)*jump.rx<-.85
    for(const c of drivers){
      const city=c.x>=-325&&c.x<=7&&c.z>=-126&&c.z<=366
      let speed=min(c.cruise,c.wait,city?10.3:19)
      if(crossing){
        const dx=c.x-jump.x,dz=c.z-jump.z
        const ahead=dx*sin(c.yaw)+dz*cos(c.yaw)
        if(ahead>5&&ahead<38&&abs(dx*cos(c.yaw)-dz*sin(c.yaw))<8)
          speed=min(speed,max(0,(ahead-8)*1.58))
      }
      const next=c.route.at(c.s+6)
      const curve=abs(angle(c.yaw,next.yaw))
      if(curve>.2)speed=min(speed,5)
      for(const o of cars){
        if(o===c||abs(o.x-c.x)>14||abs(o.z-c.z)>14)continue
        const dx=o.x-c.x,dz=o.z-c.z
        const along=-(dx*sin(c.yaw)+dz*cos(c.yaw)),across=dx*cos(c.yaw)-dz*sin(c.yaw)
        if(along<.1||abs(across)>1.94)continue
        if(o.traffic&&abs(angle(o.yaw,c.yaw))>1.08)continue
        speed=min(speed,max(0,(along-5.67)*1.61))
      }
      if(!game.car){
        const dx=game.p.x-c.x,dz=game.p.z-c.z,along=-(dx*sin(c.yaw)+dz*cos(c.yaw))
        if(along>0&&abs(dx*cos(c.yaw)-dz*sin(c.yaw))<1.46)speed=min(speed,max(0,(along-3.42)*1.74))
      }
      if(city)for(const q of locals.crossers)speed=min(speed,crossingSpeed(c,q))
      c.braking=speed<c.speed-1
      c.speed=damp(c.speed,speed,speed<c.speed?6:1.55,dt)
      const dest=(c.s+dt*c.speed)%c.route.length,pos=c.route.at(dest)
      const obstructed=(!game.car&&abs(game.p.y-c.y)<1.76&&touchesCar(pos,game.p.x,game.p.z,.313))||
        !fitsVehicle(pos.x,pos.z,pos.yaw,cars,c,people)
      if(obstructed){c.speed=0;continue}
      c.turn=clamp(angle(c.yaw,pos.yaw)/max(.001,dt*c.speed)*5.5,-1,1)
      c.s=dest;c.travel+=c.speed*dt
      Object.assign(c,pos)
      if(c.route.country){
        const {grade,bank,ground}=wheelPlane(c.x,c.z,c.yaw)
        c.pitch=c.grade=grade;c.roll=c.bank=bank;c.y=c.ground=ground
      }
    }
    locals.step(dt)
  }
  function update(dt){
    const target=game.car||game.p
    if(dt)step(dt)
    locals.draw(dt)
    for(const c of cars){
      c.mesh.visible=(c.x-target.x)**2+(c.z-target.z)**2<235**2
      if(!c.mesh.visible)continue
      c.mesh.position.set(c.x,c.y+.012,c.z)
      c.mesh.rotation.set(c.pitch,c.yaw,c.roll,'YXZ')
      if(!c.type)wheels(c,game.car===c)
    }
    player.root.visible=!game.car
    if(!game.car){
      const p=game.p
      player.root.position.set(p.x,p.y+.008,p.z)
      player.root.rotation.set(0,p.yaw,0)
      const dancing=game.festival&&hypot(game.festival.x-p.x,game.festival.z-p.z)<4.4
      const talking=game.speech&&game.time>game.speech.until-1.6
      const activity=p.gait>.2?'':dancing?'dance':talking?'talk':''
      player.pose(player.activity==='drive'?.36:dt,p.gait||0,game.time,p.air,p.swim,activity)
    }
  }
  return {game,update,people,player,step,locals,drivers}
}
