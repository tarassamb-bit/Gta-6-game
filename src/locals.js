import {personAt,touchesCar} from './motion.js'
import {height,overlap,cityX,cityZ,home} from './world.js'
import {sin,cos,hypot,PI,min,max,clamp,abs,damp,angle,atan2,rng} from './math.js'
import {seats} from './streetlife.js'
import {character} from './person.js'
import {outfit} from './wardrobe.js'
import {Vector3} from 'three'

const names=[
  ['Sebastián','Gael','Luca','Santi','Pablo','Rafa','Elías','Bruno','Luis','Vicente','Enzo','Nico','Mateo','Gabriel','João','Dani','Marc','Leo','Joel','Javier'],
  ['Isabel','Alba','Ana','Marta','Iris','Sara','Amelia','Lucía','Daniela','Valeria','Inés','Zoe','Luna','Clara','Luz','Sofía','Julia','Emilia','Carla','Isa']
]
const smallTalk=[
  'I was late for work again. I took the long way along the water.',
  'Have you been up to Sierra Vista? You can see the entire bay from the deck.',
  'My dad taught me to drive on Valley Road. That hill still gets me.',
  'I’ve lived here for ten years. Still feels like a holiday.',
  'Try a mango ice at the pier. Ask for the lime salt.',
  'They’re showing Last Train to Sol at the cinema tonight.',
  'Keep an eye on the sky. The sightseeing flights come right over the beach.',
  'My favorite drive? Cross the red bridge, then follow the coast to the cape.',
  'Pull over at the top of the ridge at sunset. Bring a camera.',
  'A little fog makes the pines above Río Verde look magical.',
  'I promised myself one lap of Ocean Drive. This is number three.',
  'There’s a shortcut past the river if you take Orchard Pass.',
  'That red Vela belongs on a poster.',
  'The clock in the mountain village is worth the climb.',
  'Sometimes I just sit and watch the sailboats.'
]
const greetings=['¡Hola!','Hey there!','Buenas.','Nice day, huh?','¡Qué tal!','Morning!','Hi!','Love the jacket.']
const complaints=['Hey! Watch it!','Ow! Seriously?','Excuse you!','¿Qué haces?','Look where you’re going!','Easy, man!']
const screams=['¡Cuidado!','Whoa! Slow down!','Are you crazy?!','Get off the sidewalk!','Aaah!','Somebody call the cops!']
const chatter=['No way!','Ha! Exactly.','Mm-hm.','And then what?','You’re kidding.','Same time tomorrow?','I told you so.','¡Claro!']
const turns=[0,.58,-.58,1.08,-1.08,1.54,-1.54,2.1,-2.1]
export function residents(world,game,rectangle){
  const rr=rng(113493),{people,cars}=game
  function free(x,y,z,r,ignore){
    if(overlap(x,y+.008,z,r,1.74)||personAt(people,x,y,z,r,1.74,ignore))return false
    const p=game.p
    if(!game.car&&abs(y-p.y)<1.76&&(x-p.x)**2+(z-p.z)**2<(r+.312)**2)return false
    for(const c of cars)if(abs(c.x-x)<3.7&&abs(c.z-z)<3.7&&abs(c.y-y)<1.91&&touchesCar(c,x,z,r+.029))return false
    return true
  }
  function add(x,z,yaw,opts={}){
    const y=height(x,z),radius=opts.seated?.364:.333
    if(!opts.seated&&(!free(x,y,z,radius+.06)||abs(x-home.x)+abs(z-home.z)<5.4))return
    const id=people.length+1,clothes=outfit(id)
    const q={x,y,z,yaw,radius,id,name:rr.pick(names[+clothes.female]),stride:0,dir:1,pace:rr(1.02,1.54),
      eyeHeight:((opts.seated?1.304:1.689)-(clothes.female?.051:0))*clothes.scale,
      look:0,activity:'',wait:0,stopAt:rr(8,39),stuck:0,bias:id%2?1:-1,visits:0,model:null,...opts}
    q.norm=q.activity;q.restYaw=yaw
    people.push(q)
    return q
  }
  function walkers(route,n,jog=0){
    for(let i=0;i<n;i++){
      let s=(i+rr(.12,.85))*route.length/n
      for(let j=0;j<12;j++){
        const {x,z,yaw}=route.at(s)
        const q=add(x,z,yaw,{route,s})
        if(q){if(jog&&i%jog===2)q.pace=rr(3.92,4.52);break}
        s=(s+1.3)%route.length
      }
    }
  }
  for(let i=1;i<cityX.length;i++)for(let j=1;j<cityZ.length;j++){
    const x=cityX[i]-40,z=cityZ[j]-40
    walkers(rectangle(x-31.14,z-31.14,x+31.14,z+31.14,rr()>.5,2),i===4?6:4)
  }
  walkers(rectangle(8.63,-92,10.38,350,false,.78),24,6)
  walkers(rectangle(-199.83,-466.15,-190.32,-455.56,true,1.97),5)
  walkers(rectangle(16.6,117.4,65,122.4,true,2.17),6)
  walkers(rectangle(67,125.3,103,129.8,false,1.86),5)
  for(const [x,z] of [[-120,0],[-200,240],[-280,80]]){
    walkers(rectangle(x-22,z-22,x+22,z+22,true,8),x===-120?8:4,4)
  }
  // With the actor's rest origin at the ankles, position the hips over
  // the bench slats. A seated character still occupies physical space.
  for(const [i,seat] of seats.entries()){
    if(i%3!==1&&!(seat.x>10&&abs(seat.z-241)<1))continue
    const {x,z,yaw}=seat
    add(x-.235*sin(yaw),z-.235*cos(yaw),yaw,{seat,seated:true,activity:'sit'})
  }
  function pair(x,z,a){
    const p=add(x,z,a,{social:true}),q=add(x-sin(a)*1.48,z-cos(a)*1.48,a+PI,{social:true})
    if(p&&q){p.partner=q;q.partner=p}
  }
  for(const args of [[-202.5,-458,-1.7],[-187.73,-455.7,1.94],[11.66,229.9,.51],[-9.88,260,.03],[11.68,106,.29],[8.29,135,0],
    [78.7,131.2,-1.44],[99.7,114,-.34],[-110,12,-.16],[-219,247,1.3],[-271,62,1.4],
    [-132,-109,-1.59],[-177.82,-569.87,-1.167],[511.51,-37.32,-1.54],[-173,553,-.98],[-615,-151,1.2]])pair(...args)
  for(const [x,z,a] of [[92,118,PI/2],[22,252,.56],[-131,9,-.35],[-174,560,PI/2]])add(x,z,a,{activity:'dance'})
  for(const [x,z,a] of [[25,197,-1.59],[20,237,-1.46],[109,119,-1.57],[104,132,-2.61],[-183.53,-570.76,PI],[486.87,-41.41,2.62],[533.3,30.57,2.96]])add(x,z,a)

  // These walkers take a block that spans both pavements. They cross at
  // marked stripes and avoid stopping for an idle break in the street.
  const crossers=[]
  for(const [x,z] of [[0,80],[0,240],[-80,160],[-80,0],[-160,0],[-240,240],[-240,80],[-160,320]]){
    const route=rectangle(x-8.99,z-32,x+8.99,z+32,x<0,1.032)
    const first=people.length
    walkers(route,x===0?4:3)
    for(const q of people.slice(first)){
      q.crossAt=x
      crossers.push(q)
    }
  }
  if(world.cafe)add(world.cafe.station,world.cafe.z,-PI/2,{barista:true,name:'Dani'})
  // Keep the walk from the gate to the chapel open. The innermost circuit
  // passes between the mosaic and the four benches.
  walkers(rectangle(496.35,-34.65,503.65,-27.35,true,2.05),4)
  walkers(rectangle(477.66,-55.9,487.32,-53.11,false,1.08),2)
  add(487.27,-33.12,-PI/2,{vendor:true,lines:[
    'See the blue stripes? Those are mackerel. We landed them at first light.',
    'My grandfather rowed that little boat all the way across the bay.',
    'Follow the boards past the crossing. There’s an old telescope by the lighthouse.'
  ]})
  add(514.35,-29.53,PI/2,{vendor:true,lines:[
    'Hear those bells? There’s a ring to the right of the chapel door. Give it a pull.',
    'Our orange cake takes the whole morning to bake. It’s gone by noon.',
    'I like the terrace after sunset, when the lighthouse beam passes overhead.'
  ]})
  walkers(rectangle(-232,-501.43,-165,-499.65,false,.78),6)
  add(-204.56,-463,-PI/2,{vendor:true,lines:[
    'Try a peach from the top orchard. They catch the last sun of the day.',
    'Walk past the clock tower for the best view of the city.',
    'My walk home is twenty-six steps uphill. I count them every morning.'
  ]})
  const specials=[
    'My dad opened Marea in ’86. The little brass bell is still the original.',
    'We get our oranges from the orchard across the river. Try the coast road.',
    'There’s a little duck down at the pier. Have you heard the noise it makes?',
    'Best seat in the house? The window when the wheel lights up.'
  ]
  function talk(q){
    const hint=game.hint?.(q)
    const lines=q.barista?specials:q.lines
    const line=lines?lines[q.visits%lines.length]:hint||smallTalk[(q.id+q.visits*7)%smallTalk.length]
    q.visits++
    game.speech={q,line,until:game.time+5.25,framing:true}
    game.p.yaw=atan2(game.p.x-q.x,game.p.z-q.z)
    game.camera.manual=0
  }
  game.talk=talk
  // Short overhead remarks. Only a few at once, and never the same person twice in a row.
  const barks=[]
  let quiet=0
  function bark(q,lines,force=false){
    if(!force&&(quiet>0||barks.length>2))return
    if(barks.some(b=>b.q===q))return
    barks.push({q,line:lines[(q.id*7+(q.visits++))%lines.length],until:game.time+2.6})
    quiet=force?.6:3.2
  }
  function react(q,kind,time,yaw){
    q.react=kind;q.reactUntil=game.time+time
    if(yaw!==undefined)q.fleeYaw=yaw
  }
  // Distance along a route advances only as the pedestrian actually moves.
  // Local steering chooses a clear heading, including sideways detours.
  function move(q,dt,playerGap){
    const {x,y,z,route}=q
    if(q.react==='hit'||q.react==='cower')return 0
    if(q.wait>0&&q.react!=='flee'){q.wait-=dt;return 0}
    if((q.stopAt-=dt)<0&&q.pace<2&&playerGap>4&&(q.crossAt===undefined||abs(q.x-q.crossAt)>7.95)){
      q.stopAt=rr(17,52);q.wait=rr(1.4,4.1);return 0
    }
    const next=route.at(q.s+q.dir*1.35)
    let heading=atan2(x-next.x,z-next.z)
    if(q.crossAt!==undefined&&q.react!=='flee'){
      const curb=abs(x-q.crossAt)
      if(curb>=5.96&&curb<=7.42&&abs(next.x-q.crossAt)<curb){
        for(const c of cars){
          if(!c.traffic&&c!==game.car||abs(c.x-q.crossAt)>4.4||abs(c.z-z)>16)continue
          const d=(c.z-z)*cos(c.yaw)
          if(d>-1.64&&d<3.69+max(0,c.speed)*1.12){
            q.trafficLook=clamp(angle(q.yaw,atan2(x-c.x,z-c.z)),-.84,.84)
            return 0
          }
        }
      }
    }
    const panic=q.react==='flee'
    if(panic)heading=q.fleeYaw
    const speed=panic?5.6:q.react==='hit'||q.react==='cower'?0:q.crossAt!==undefined&&abs(q.x-q.crossAt)<7?1.82:q.pace
    const step=dt*speed
    const probe=max(step,.39+speed*.16)
    let moved=0
    for(const offset of turns){
      const a=heading+offset*q.bias,dx=-sin(a),dz=-cos(a)
      if(!free(x+dx*probe,y,z+dz*probe,q.radius+.057,q))continue
      const u=x+dx*step,v=z+dz*step,h=height(u,v)
      if(abs(h-y)>.31||!free(u,h,v,q.radius,q))continue
      if(offset!==0)q.bias*=Math.sign(offset)
      q.x=u;q.z=v;q.y=h
      q.yaw+=angle(q.yaw,a)*(1-Math.exp(-11*dt))
      moved=speed
      break
    }
    const pos=route.at(q.s)
    const progress=(pos.x-q.x)*sin(pos.yaw)+(pos.z-q.z)*cos(pos.yaw)
    q.s=(q.s+clamp(progress,-step*1.51,step*1.51)+route.length)%route.length
    q.stuck=!panic&&progress*q.dir<step*.19?q.stuck+dt:0
    if(panic&&!moved&&q.reactUntil-game.time<1.6)react(q,'cower',1.8)
    if(q.stuck>1.91){q.dir*=-1;q.stuck=0}
    return moved
  }
  function step(dt){
    const t=game.car||game.p
    if(game.speech&&(game.time>=game.speech.until||game.car||hypot(t.x-game.speech.q.x,t.z-game.speech.q.z)>4.4))game.speech=null
    let best=2.58
    game.local=null
    quiet-=dt
    for(let i=barks.length-1;i>=0;i--)if(game.time>barks[i].until)barks.splice(i,1)
    const p=game.p,car=game.car&&!game.car.flying?game.car:null
    for(const q of people){
      const d=hypot(q.x-t.x,q.z-t.z)
      if(q.seated&&q.seat?.body?.disabled){q.seated=false;q.activity='';q.eyeHeight+=.385}
      if(q.react&&game.time>q.reactUntil){
        const was=q.react;q.react=''
        if(was==='hit'){q.wait=1.2;q.angry=game.time+5}
      }
      if(d<14&&!q.seated&&!q.barista&&!q.vendor){
        if(car&&abs(car.speed)>4.2&&!q.react){
          // Anyone in the car's path within about two seconds runs clear.
          const fx=-sin(car.yaw)*Math.sign(car.speed),fz=-cos(car.yaw)*Math.sign(car.speed)
          const ax=q.x-car.x,az=q.z-car.z,along=ax*fx+az*fz,cross=ax*fz-az*fx
          if(along>-1&&along<3+abs(car.speed)*1.9&&abs(cross)<2.6){
            const side=cross>0?1:-1
            react(q,'flee',1.9+(q.id%5)*.21,atan2(-fz*side,fx*side))
            bark(q,screams,true)
          }
        }
        if(!car&&!q.react&&p.grounded&&abs(p.y-q.y)<1.2&&d<q.radius+.47&&(p.gait||0)>3){
          react(q,'hit',.82)
          q.yaw=atan2(q.x-p.x,q.z-p.z)
          bark(q,complaints,true)
        }
        if(!car&&!q.react&&d<3.4&&d>1&&q.route&&!(q.greeted>game.time)&&(q.id%3)!==0){
          const aim=angle(q.yaw,atan2(q.x-t.x,q.z-t.z))
          if(abs(aim)<.9){
            q.greeted=game.time+45;q.waveUntil=game.time+1.7
            bark(q,q.angry>game.time?complaints:greetings)
          }
        }
        if(q.partner&&q.activity==='talk'&&d<11&&!q.react&&Math.random()<dt*.35)bark(q,chatter)
      }
      if(q.react==='hit'||q.react==='cower'){
        q.activity=q.react;q.stride=damp(q.stride,0,14,dt);continue
      }
      const visiting=q===game.speech?.q
      q.trafficLook=null
      let speed=0
      if(visiting){
        if(!q.seated)q.yaw+=angle(q.yaw,atan2(q.x-t.x,q.z-t.z))*(1-Math.exp(-8*dt))
        q.activity=q.seated?'chat':'talk'
      }else if(q.barista||q.vendor){
        q.activity=''
        q.yaw+=angle(q.yaw,q.restYaw)*(1-Math.exp(-4*dt))
        if(!game.car&&d<4.2&&!(q.greeted>game.time)){
          q.greeted=game.time+28;q.waveUntil=game.time+1.6
        }
      }else if(game.festival&&!q.seated&&hypot(q.x-game.festival.x,q.z-game.festival.z)<19){
        q.activity='dance'
      }else if(q.route||q.react==='flee'){
        if(!q.route&&q.react==='flee'){
          // Standing residents dash a few steps without a route.
          const a=q.fleeYaw,u=q.x-sin(a)*dt*5.2,v=q.z-cos(a)*dt*5.2,h=height(u,v)
          if(abs(h-q.y)<.31&&free(u,h,v,q.radius,q)){q.x=u;q.z=v;q.y=h;speed=5.2}
          else react(q,'cower',1.8)
          q.yaw+=angle(q.yaw,a)*(1-Math.exp(-11*dt))
        }else speed=move(q,dt,d)
        q.activity=''
      }else if(q.partner){
        q.yaw+=angle(q.yaw,atan2(q.x-q.partner.x,q.z-q.partner.z))*(1-Math.exp(-4*dt))
        const chatting=(game.time+min(q.id,q.partner.id)*.825)%7.6<3.8
        q.activity=chatting===(q.id<q.partner.id)?'talk':'idle'
      }else if(q.seated)q.activity='sit'
      else q.activity=q.norm||''
      q.stride=damp(q.stride,speed,14,dt)
      const aim=angle(q.yaw,atan2(q.x-t.x,q.z-t.z))
      const looking=!game.car&&d<4.2&&(abs(aim)<1.69||visiting)
      const turnLimit=q.seated&&visiting?1.408:.79
      q.look=q.trafficLook??(looking?clamp(aim,-turnLimit,turnLimit):.09*sin(game.time*.79+q.id))
      q.eyeLine=q.trafficLook!=null?0:looking?clamp(atan2(p.y+1.689-q.y-q.eyeHeight,max(d,1)),-.24,.317):null
      if(!game.car&&game.p.grounded&&abs(t.y-q.y)<1.2&&d<best){
        const counter=q.vendor||q.barista
        if(overlap((q.x+t.x)/2,t.y+(counter?1.38:1),(q.z+t.z)/2,.1,counter?.32:.56))continue
        game.local=q;best=d
      }
    }
  }
  function draw(dt){
    const t=game.car||game.p
    for(const q of people){
      const dx=q.x-t.x,dz=q.z-t.z,d2=dx*dx+dz*dz
      if(d2>105*105&&q.model){q.model.dispose();q.model=null}
      const visible=d2<73*73&&(d2<23*23||dx*sin(game.camera.yaw)+dz*cos(game.camera.yaw)<-2)
      if(!visible){if(q.model)q.model.root.visible=false;continue}
      const cold=!q.model||!q.model.root.visible
      if(!q.model)q.model=character(world,q.id,q.seated,q.barista||q.vendor)
      const {root,pose}=q.model
      q.model.detail(d2)
      root.visible=true
      root.position.set(q.x,q.y+.005,q.z)
      root.rotation.y=q.yaw
      q.elapsed=(q.elapsed||0)+dt
      if(cold||d2<24*24||q.elapsed>1/25){
        const cover=game.environment.weather.rain&&q.route&&q.pace<2&&q.id%5!==0&&q.activity!=='dance'
        pose(cold?.39:q.elapsed,q.stride,game.time,0,false,q.activity,q.look,!!cover&&!q.react,q.waveUntil>game.time,q.react?null:q.eyeLine)
        q.elapsed=0
      }
    }
  }
  const layer=document.querySelector('#barks'),bubbles=[],v=new Vector3()
  function label(){
    for(let i=0;i<bubbles.length;i++)bubbles[i].hidden=true
    const {camera}=world
    barks.forEach((b,i)=>{
      if(game.speech?.q===b.q)return
      const el=bubbles[i]||(bubbles[i]=layer.appendChild(document.createElement('div')))
      v.set(b.q.x,b.q.y+2.05*(b.q.model?.opts.scale||1),b.q.z).project(camera)
      if(v.z>1||abs(v.x)>1.1||abs(v.y)>1.1||!b.q.model?.root.visible)return
      el.hidden=false
      if(el.textContent!==b.line)el.textContent=b.line
      const fade=clamp((b.until-game.time)*3,0,1)
      el.style.cssText=`left:${(v.x+1)*50}%;top:${(1-v.y)*50}%;opacity:${fade}`
    })
  }
  return {step,draw:dt=>{draw(dt);label()},add,pair,walkers,crossers,bark}
}
