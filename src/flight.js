import {flightFloor,height,places} from './world.js'
import {cos,sin,abs,min,max,clamp,smooth,damp,angle,hypot} from './math.js'

export const pad={x:125.5,y:4.15,z:120,yaw:-.436}
export function flying(game){
  const c={...pad,flying:true,type:4,speed:0,pitch:0,turn:0,roll:0,vy:0,slip:0}
  const camera=game.camera
  let liftOff=0
  function ready(){
    const p=game.p
    return !game.car&&p.grounded&&abs(p.y-pad.y)<1.2&&hypot(p.x-pad.x,p.z-pad.z)<6.25
  }
  function board(){
    game.car=c;game.near=null;game.local=null;game.speech=null
    camera.yaw=c.yaw+.254;camera.pitch=.187;camera.zoom=1;camera.manual=0
    liftOff=0
    game.snap=true
  }
  function reset(){
    Object.assign(c,pad,{speed:0,vy:0,pitch:0,turn:0,roll:0})
    game.car=null
  }
  function leave(){
    reset()
    game.travel(places.find(p=>p.icon==='heli'))
  }
  function step(dt,{forward=0,left=0,shift=false,space=false}){
    liftOff+=dt
    const engine=smooth(.6,2.4,liftOff)
    c.turn=damp(c.turn,left*engine,4.27,dt)
    c.yaw+=c.turn*dt*(1.46-.014*abs(c.speed))
    const speed=forward>=0?40.4:15.8
    c.speed=damp(c.speed,forward*speed*engine,forward?.74:1.55,dt)
    const x=c.x-sin(c.yaw)*c.speed*dt,z=c.z-cos(c.yaw)*c.speed*dt
    const onPad=hypot(x-pad.x,z-pad.z)<7.2
    const target=onPad?pad.y+2.25:flightFloor(x,z)+3.6
    // Ease toward a hover when the pilot releases the keys. A look-ahead
    // raises the helicopter over hills and stops it before a tall facade.
    const ahead=flightFloor(x-sin(c.yaw)*c.speed*.89,z-cos(c.yaw)*c.speed*.89)
    const assist=onPad?min(4.3,(pad.y+5-c.y)*2.1):clamp(max(target-c.y,ahead+4-c.y)*1.68,0,19)
    const climb=(+shift-space)*18.7
    const vertical=climb>=0?max(climb,assist):max(climb,(target-c.y)*2.4)
    c.vy=damp(c.vy,engine*vertical,3.8,dt)
    c.y=clamp(c.y+c.vy*dt,onPad?pad.y:min(c.y,target),324)
    if(c.y<=target&&c.vy<0||c.y>=324&&c.vy>0)c.vy=0
    if(abs(x)<920&&abs(z)<900&&(c.y>=target-.01||onPad)){
      c.x=x;c.z=z
    }else c.speed=damp(c.speed,0,11,dt)
    c.roll=damp(c.roll,c.turn*min(.43,abs(c.speed)*.016),3.1,dt)
    c.pitch=damp(c.pitch,-forward*engine*.079-c.speed*.003,2.38,dt)
    if(camera.manual<=0){
      camera.yaw+=angle(camera.yaw,c.yaw+.254*(1-smooth(5,25,abs(c.speed))))*(1-Math.exp(-dt*3.23))
      camera.pitch=damp(camera.pitch,.196+.124*smooth(8,78,c.y),3.1,dt)
    }
  }
  return {c,ready,board,reset,leave,step,get rpm(){return game.car===c?smooth(0,1.26,liftOff):0}}
}
