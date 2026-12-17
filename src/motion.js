import {jump,ramp,jumpPoint,jumpYaw,lane} from './jump.js'
import {collide} from './impacts.js'
import {height,roadAt,overlap,overlapBox,boxHits,footing,home} from './world.js'
import {PI,sin,cos,hypot,atan2,abs,min,max,clamp,smooth,mix,damp,angle} from './math.js'

// Yaw zero looks north (-Z), positive turns left. All distances are in metres.
export const vehicleNames=['Vela GT','Orion','Sierra','City Cab','Costa Moto']
const gravity=9.81,walkingPitch=.063
export function vehicle(x,z,yaw=0,type=0){
  const road=wheelPlane(x,z,yaw)
  return {x,y:road.ground,z,yaw,type,speed:0,turn:0,slip:0,travel:0,braking:false,
    pitch:road.grade,roll:road.bank,vy:0,axle:road.ground,ride:0,springV:0,
    pitchV:0,rollV:0,airborne:false,clearance:0,impact:0,landing:0,spin:0,shock:0,cooldown:0,...road}
}
const closeToBox=(dx,dz,a,b,w,d,r)=>max(0,abs(dx*a-dz*b)-w)**2+max(0,abs(dx*b+dz*a)-d)**2<r*r
export const vehicleSize=c=>c?.type===4?[.52,1.12]:[1,2.285]
export function touchesCar(c,x,z,r){
  const [w,d]=vehicleSize(c)
  return closeToBox(x-c.x,z-c.z,cos(c.yaw),sin(c.yaw),w,d+.005,r)
}
export function personAt(people,x,y,z,r=.305,h=1.76,ignore=null){
  for(const q of people){
    if(q===ignore||abs(x-q.x)>1.5||y+h<q.y||y>q.y+(q.seated?1.36:1.82))continue
    if((x-q.x)**2+(z-q.z)**2<(r+q.radius)**2)return q
  }
  return null
}
export function fitsVehicle(x,z,yaw,others,ignore,people=[],elevation){
  const a=cos(yaw),b=sin(yaw),[w,d]=vehicleSize(ignore)
  const road=height(x,z),y=elevation??road,reach=d*.665
  if(road<-.18||height(x-b*reach,z-a*reach)<-.18||height(x+b*reach,z+a*reach)<-.18)return false
  if(overlapBox(x,y+.103,z,a,b,w,d,ignore?.type===2?1.62:1.22))return false
  for(const c of others){
    if(c===ignore||abs(x-c.x)>5||abs(z-c.z)>5||abs(c.y-y)>1.95)continue
    const [W,D]=vehicleSize(c)
    if(boxHits(x,z,a,b,w,d,c.x,c.z,cos(c.yaw),sin(c.yaw),W,D))return false
  }
  for(const q of people){
    if(abs(q.x-x)>3.3||q.y+1.82<y||q.y>y+1.72)continue
    if(closeToBox(x-q.x,z-q.z,a,b,w,d,q.radius))return false
  }
  return true
}
export function wheelPlane(x,z,yaw){
  const a=cos(yaw),s=sin(yaw),dx=1.35*s,dz=1.35*a,wx=.892*a,wz=-.892*s
  const t=ramp(x,z)
  if(t){
    const slope=.05+.036*(t-4.5)
    return {ground:height(x,z),grade:Math.atan(-slope*(s*jump.rx+a*jump.rz)),bank:Math.atan(slope*(a*jump.rx-s*jump.rz))}
  }
  const fl=height(x-dx-wx,z-dz-wz),fr=height(x-dx+wx,z-dz+wz)
  const rl=height(x+dx-wx,z+dz-wz),rr=height(x+dx+wx,z+dz+wz)
  const grade=clamp(atan2(fl+fr-rl-rr,5.4),-.65,.65)
  const bank=clamp(atan2(fr+rr-fl-rl,3.568),-.53,.53)
  return {grade,bank,ground:max(height(x,z)-.024,(fl+fr+rl+rr)*.25)}
}
// Track a free vertical trajectory at the axles. The surface can push the
// tyres up, but cannot pull them down to follow the far side of a crest.
// The body moves independently on damped heave, pitch and roll springs.
export function suspension(c,dt,accel=0){
  const {ground,grade,bank}=wheelPlane(c.x,c.z,c.yaw)
  const previous=c.vy,flight=c.axle+c.vy*dt-.5*gravity*dt*dt
  c.vy-=gravity*dt
  c.landing*=Math.exp(-dt*5.5)
  const free=flight>ground+(abs(c.speed)<11?.028:.00001)
  if(free){
    c.axle=flight
  }else{
    c.axle=ground
    const limit=abs(c.speed)*.72+.1
    const tangent=clamp((ground-c.ground)/dt,-limit,limit)
    const normal=tangent-c.vy
    // A kerb is a suspension input, not a launch ramp.
    c.vy=clamp(tangent,-abs(c.speed*sin(grade))-.82,abs(c.speed*sin(grade))+.82)
    if(c.airborne&&normal>1.1){c.landing=clamp(normal/7);c.impact=max(c.impact,normal*1.6)}
    c.springV-=clamp(c.vy-previous,-1.7,3.3)*.74
  }
  c.clearance=max(0,c.axle-ground)
  c.airborne=free&&(c.airborne||c.clearance>.067)
  c.ground=ground;c.grade=grade;c.bank=bank
  const loaded=1-smooth(.008,.102,c.clearance)
  const rollTarget=bank-c.turn*clamp(c.speed*.003,-.093,.093)
  const pitchTarget=grade+clamp(accel*.0033,-.069,.037)
  c.pitchV+=dt*(loaded*(pitchTarget-c.pitch)*179-(5+12*loaded)*c.pitchV+(1-loaded)*7*(.76*atan2(c.vy,max(5,abs(c.speed)))-c.pitch))
  c.rollV+=dt*(loaded*(rollTarget-c.roll)*148-(6+11*loaded)*c.rollV)
  c.pitch=clamp(c.pitch+c.pitchV*dt,-.72,.72)
  c.roll=clamp(c.roll+c.rollV*dt,-.59,.59)
  c.springV+=dt*(-321*c.ride-17.5*c.springV)
  c.ride=clamp(c.ride+dt*c.springV,-.102,.089)
  c.y=c.axle+c.ride
}
const HYPER=[300/3.6,500/3.6]
export function drive(c,dt,throttle,steer,handbrake,cars,rain=0,people=[]){
  const road=roadAt(c.x,c.z,10),paved=road&&road.d<road.road.width/2+.24
  let v=c.speed
  const forward=throttle>0,brake=v*throttle<0,traction=1-smooth(.014,.089,c.clearance)
  // Crash damage bends the chassis and chokes the engine. A repaired car
  // starts clean, so the loss only applies until the next repair.
  const health=1-clamp(c.damage??0,0,1)
  c.braking=handbrake||brake
  const friction=handbrake?16:throttle?0:3.26
  // The Vela GT is governed at 300 km/h. Holding the throttle against the
  // limiter for 3 s releases it to 500 km/h until the driver lifts off.
  const hyper=c.hyper&&paved
  if(c.hyper){
    if(forward&&v>=HYPER[0]-.6)c.hold=(c.hold??0)+dt
    else if(!forward)c.hold=0
    if(c.hold>=3)c.unlocked=true
    if(!forward&&v<HYPER[0]-3)c.unlocked=false
  }
  const bike=c.type===4
  const engine=forward?(hyper?26:bike?15:c.type===2?8.7:10.9)*mix(.55,1,health):6.8
  const power=brake?(hyper?34:bike?24:21):engine
  v+=dt*traction*(throttle*power-gravity*sin(c.grade))
  v-=Math.sign(v)*min(abs(v),dt*(traction*(friction+v*v*(hyper?.00085:paved?.0044:.031))+(hyper?.0003:.002)*v*v))
  v=clamp(v,-11.8,(c.hyper?HYPER[c.unlocked?1:0]:bike?42:46)*mix(.7,1,health))
  c.turn=damp(c.turn,steer,steer?6.7:10,dt)
  c.cooldown=max(0,c.cooldown-dt)
  c.shock*=Math.exp(-dt*6.4)
  c.spin*=Math.exp(-dt*3.9)
  // A bent corner steers the car on its own, strongest at speed.
  c.pull=(c.pull??0)*Math.exp(-dt*.55)
  const yaw=c.yaw+c.spin*dt+(bike?1.18:1)*traction*c.turn*dt*v*(handbrake?.244:.189)/(1+abs(v)*.082)+c.pull*v*dt*.0042
  c.slip=damp(c.slip,handbrake?clamp(c.turn*v*.47,-9,9):rain*c.turn*v*.05,traction*(handbrake?4.7:6.1),dt)
  const [w,d]=vehicleSize(c)
  const horizontal=v*mix(1,cos(c.grade),traction)
  const dx=(-sin(yaw)*horizontal+cos(yaw)*c.slip)*dt,dz=(-cos(yaw)*horizontal-sin(yaw)*c.slip)*dt
  const fits=(x,z,a)=>height(x,z)-c.axle<max(.33,abs(v)*dt*.64)&&fitsVehicle(x,z,a,cars,c,people,c.axle)
  if(fits(c.x+dx,c.z+dz,yaw)){
    c.x+=dx;c.z+=dz;c.yaw=yaw
  }else if(yaw!==c.yaw&&fits(c.x+dx,c.z+dz,c.yaw)){
    c.x+=dx;c.z+=dz;v*=.91
  }else{
    const x=c.x+dx,z=c.z+dz,a=cos(c.yaw),b=sin(c.yaw)
    let hit=overlapBox(x,c.axle+.103,z,a,b,w,d,c.type===2?1.62:1.22)
    if(!hit)for(const other of cars){
      if(other===c||abs(other.y-c.axle)>1.95)continue
      const A=cos(other.yaw),B=sin(other.yaw),[W,D]=vehicleSize(other)
      if(boxHits(x,z,a,b,w,d,other.x,other.z,A,B,W,D)){
        hit={x:other.x,z:other.z,a:A,b:B,w:W,d:D,car:other}
        break
      }
    }
    if(hit){
      const [vx,vz]=collide(c,hit,x,z,dx/dt,dz/dt)
      v=-vx*b-vz*a
      c.slip=vx*a-vz*b
      if(fits(c.x+vx*dt,c.z+vz*dt,c.yaw)){c.x+=vx*dt;c.z+=vz*dt}
    }else{
      // Stop for pedestrians. A shoreline or an abrupt terrain step also
      // blocks travel without acting like a metal barrier.
      c.slip=0
      if(abs(dx)>abs(dz)&&fits(x,c.z,yaw)){c.x=x;c.yaw=yaw;v*=.88}
      else if(abs(dz)>abs(dx)&&fits(c.x,z,yaw)){c.z=z;c.yaw=yaw;v*=.88}
      else v=0
    }
  }
  const accel=(v-c.speed)/dt
  c.travel+=v*dt;c.speed=v
  suspension(c,dt,accel)
}

export function simulation(cars,people=[]){
  const p={...home,y:height(home.x,home.z),vy:0,air:0,speed:0,swim:false,grounded:true}
  const camera={yaw:home.yaw,pitch:walkingPitch,zoom:1,manual:0}
  const game={p,camera,car:null,cars,people,near:null,time:0,distance:0,toast:'',toastTime:0,waypoint:null}
  const say=text=>{game.toast=text;game.toastTime=2.3}
  game.say=say
  function canWalk(x,z,y){
    return !overlap(x,y+.003,z,.305,1.76)&&!personAt(people,x,y,z)&&
      !cars.some(c=>abs(c.x-x)<3&&abs(c.z-z)<3&&y<c.y+(c.type===2?1.81:1.52)&&y+1.75>c.y&&touchesCar(c,x,z,.305))
  }
  function nearby(){
    if(game.car||p.swim||!p.grounded)return null
    let best=null,dist=4.53
    for(const c of cars){
      if(c.traffic||abs(c.y-p.y)>1.65)continue
      const d=hypot(p.x-c.x,p.z-c.z)
      if(d<dist){dist=d;best=c}
    }
    return best
  }
  function exit(){
    const c=game.car
    if(c.airborne||abs(c.speed)>3.1){say('Slow down to exit');return}
    const a=cos(c.yaw),s=sin(c.yaw)
    const spots=c.type===4?[[-.92,0],[.92,0],[-.92,.65],[.92,.65],[0,1.85],[0,-1.85]]:[[-1.6,0],[1.6,0],[-1.6,1],[1.6,1],[0,2.85],[0,-2.85]]
    for(const [side,d] of spots){
      const x=c.x+side*a+d*s,z=c.z-side*s+d*a,y=height(x,z)
      if(!canWalk(x,z,y)||y<.01||abs(y-c.y)>1.5)continue
      Object.assign(p,{x,z,y,vy:0,yaw:c.yaw,grounded:true,swim:false,gait:0,speed:0})
      Object.assign(c,vehicle(c.x,c.z,c.yaw,c.type))
      game.car=null;camera.manual=0;camera.pitch=walkingPitch
      return
    }
    say('Move to an open spot')
  }
  game.canRing=()=>!game.car&&p.grounded&&hypot(p.x-501.62,p.z+41.86)<2.06&&p.z>=-42.04&&
    game.time-(game.bellTime??-100)>4.4
  game.interact=()=>{
    if(game.car?.flying){game.flight.leave();return}
    if(game.flight?.ready()){game.flight.board();return}
    if(game.car){exit();return}
    if(game.secret){game.discover(game.secret);return}
    if(game.canRing()){
      game.bellTime=game.time;game.chime='bells'
      say('Campanas de Santa Lucía')
      return
    }
    const c=nearby()
    if(game.local&&!c){game.talk(game.local);return}
    if(c){
      game.car=c;game.near=null;camera.manual=0;camera.pitch=.187
    }else say('Move closer to a car or a local')
  }
  game.jump=()=>{
    if(!game.car&&p.grounded&&!p.swim){p.vy=5.85;p.grounded=false}
  }
  game.travel=place=>{
    if(game.car?.flying)game.flight.reset()
    if(game.car)Object.assign(game.car,vehicle(game.car.x,game.car.z,game.car.yaw,game.car.type))
    game.car=null;game.local=null;game.speech=null;game.secret=null
    let x=place.x,z=place.z
    for(let i=0;i<32&&!canWalk(x,z,height(x,z));i++){
      x=place.x+sin(i*2.4)*(.6+i*.21);z=place.z+cos(i*2.4)*(.6+i*.21)
    }
    Object.assign(p,{x,z,y:height(x,z),yaw:place.yaw,vy:0,speed:0,gait:0,swim:false,grounded:true,air:0})
    Object.assign(camera,{yaw:p.yaw,pitch:place.pitch??walkingPitch,manual:0,zoom:1})
    game.waypoint=null;game.snap=true
    say(place.name==='Sierra Vista'?'Sierra Vista  ·  J  Line up jump':place.name)
  }
  game.stageJump=()=>{
    const target=game.car||p,c=game.car||cars[0]
    const t=lane(target.x,target.z,35)
    if(!c||c.flying||(hypot(target.x-jump.x,target.z-jump.z)>64&&!(t>0&&t<170)))return
    const spot=[-10.4,-14,-18].map(jumpPoint).find(q=>fitsVehicle(q.x,q.z,jumpYaw,cars,c,people))
    if(!spot)return say('Jump approach blocked')
    Object.assign(c,vehicle(spot.x,spot.z,jumpYaw,c.type))
    Object.assign(camera,{yaw:jumpYaw,pitch:.16,manual:0,zoom:1})
    Object.assign(game,{car:c,local:null,speech:null,secret:null,waypoint:null,snap:true})
    say('Salto de Sierra  ·  Hold W to jump')
  }
  game.reset=()=>{
    if(game.car?.flying){game.flight.leave();return}
    const target=game.car||p,c=game.car||cars[0]
    let best=Infinity,spot
    for(const r of game.roads)for(let i=2;i<r.n-1;i+=2){
      const node=r.path[i],d=hypot(target.x-node.x,target.z-node.z)
      if(d>best||(!game.car&&d<4.2))continue
      let yaw=atan2(-node.rz,node.rx)
      if(abs(angle(camera.yaw,yaw))>PI/2)yaw+=PI
      const x=node.x+cos(yaw)*1.85,z=node.z-sin(yaw)*1.85
      if(fitsVehicle(x,z,yaw,cars,c,people)){
        best=d;spot={x,z,yaw}
      }
    }
    if(!spot)return
    c.dents=null;c.strike=null;c.damage=0;c.pull=0;c.warned=0
    Object.assign(c,vehicle(spot.x,spot.z,spot.yaw,c.type))
    if(!game.car&&best>12){
      const x=c.x-cos(c.yaw)*1.6,z=c.z+sin(c.yaw)*1.6
      Object.assign(p,{x,z,y:height(x,z),yaw:c.yaw,vy:0,swim:false,grounded:true,speed:0})
    }
    if(!game.car){game.car=c;camera.pitch=.187}
    camera.yaw=c.yaw;camera.manual=0;game.snap=true
    say(c.type===4?'Moto recovered and repaired':'Car recovered and repaired')
  }
  function walk(dt,forward,left,run,slow){
    const len=hypot(forward,left),moving=len>0
    const a=camera.yaw+atan2(left,forward)
    if(moving)p.yaw+=angle(p.yaw,a)*(1-Math.exp(-dt*17))
    const speed=p.swim?2.36:run?7.46*(game.wallet?.data.boost>0?1.2:1):slow?1.43:4.08
    p.speed=damp(p.speed,moving?speed:0,14,dt)
    const stride=p.speed*dt,dx=-sin(moving?a:p.yaw)*stride,dz=-cos(moving?a:p.yaw)*stride
    const startX=p.x,startZ=p.z
    const slides=abs(dx)>abs(dz)?[[p.x+dx,p.z],[p.x,p.z+dz]]:[[p.x,p.z+dz],[p.x+dx,p.z]]
    for(const [x,z] of [[p.x+dx,p.z+dz],...slides]){
      if(abs(x)>984||abs(z)>938)continue
      const y=footing(x,z,p.y)
      if(y-p.y>.43||!canWalk(x,z,max(y,p.y)))continue
      p.x=x;p.z=z;break
    }
    p.gait=damp(p.gait||0,hypot(p.x-startX,p.z-startZ)/dt,26,dt)
    const ground=footing(p.x,p.z,p.y)
    p.swim=ground<-.97&&p.y<.14
    if(p.swim){p.y=-.12;p.vy=0;p.grounded=false}
    else{
      p.vy-=15.9*dt;p.y+=p.vy*dt
      if(p.y<=ground||p.grounded&&p.y-ground<.46){
        p.y=ground;p.vy=0;p.grounded=true
      }else p.grounded=false
    }
    p.air=damp(p.air,p.grounded||p.swim?0:1,p.grounded||p.swim?28:12,dt)
  }
  game.step=(dt,input,rain)=>{
    game.time+=dt;game.toastTime-=dt
    camera.manual=max(0,camera.manual-dt)
    const {forward,left,shift,space,turn}=input
    if(turn){camera.yaw+=turn*dt*2.36;camera.manual=1.35}
    // Ease toward the speaker even when E was pressed while sidestepping.
    // Give the camera straight back on the first movement or manual look.
    if(game.speech?.framing){
      if(game.car||camera.manual>0||forward||left||space)game.speech.framing=false
      else{
        const q=game.speech.q,dx=p.x-q.x,dz=p.z-q.z
        const pitch=atan2(p.y+1.8-q.y-q.eyeHeight,max(.91,hypot(dx,dz)))
        // In the café aisle keep movement perpendicular to the counter.
        // Backing away from the conversation then leads through the door.
        const portrait=atan2(dx,dz)-.274
        const yaw=q.barista&&abs(dz)<.6?PI/2:portrait
        game.speech.pan=angle(yaw,portrait)
        camera.yaw+=angle(camera.yaw,yaw)*(1-Math.exp(-7*dt))
        camera.pitch=damp(camera.pitch,clamp(pitch,-.233,.386),6,dt)
      }
    }
    if(game.car?.flying){game.flight.step(dt,input)}
    else if(game.car){
      const c=game.car
      drive(c,dt,forward,left,space,cars,rain,people)
      const level=(c.damage??0)>.78?2:(c.damage??0)>.45?1:0
      if(level>(c.warned??0)){
        c.warned=level
        say(level===2?'Critical damage  ·  R to repair':'Heavy damage  ·  R to repair')
      }
      if(camera.manual<=0){
        camera.yaw+=angle(camera.yaw,c.yaw)*(1-Math.exp(-dt*5.7))
        camera.pitch=damp(camera.pitch,.19-c.pitch*.68,4.6,dt)
      }
      game.distance+=abs(c.speed)*dt
    }else{
      walk(dt,forward,left,shift,input.slow)
      game.near=nearby()
    }
    const t=game.car||p
    if(game.waypoint&&hypot(t.x-game.waypoint.x,t.z-game.waypoint.z)<7){
      game.waypoint=null;say('Destination reached')
    }
  }
  game.near=nearby()
  return game
}
