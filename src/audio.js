import {rng,abs,sin,hypot,clamp,smooth,min,max} from './math.js'
import {river,terrain} from './world.js'

// Synthesized ambience and engine layers. No network calls, samples or autoplay.
export function soundscape(){
  let ctx,master,motor,crunch,oscillators,rumble,wind,surf,rain,tyres,city,crickets
  let nextBeat=0,nextCall=0,nextFoot=0,lastCar=false,enabled=false,inside=false
  const r=rng(7311)
  function setup(){
    ctx=new AudioContext()
    const limiter=ctx.createDynamicsCompressor()
    limiter.threshold.value=-16;limiter.ratio.value=5
    master=ctx.createGain();master.gain.value=.0001
    master.connect(limiter);limiter.connect(ctx.destination)
    function channel(){
      const gain=ctx.createGain();gain.gain.value=0;gain.connect(master);return gain
    }
    const noise=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate)
    const data=noise.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=r(-1,1)
    function filtered(freq,q,type='bandpass'){
      const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=channel()
      source.buffer=noise;source.loop=true;filter.type=type;filter.frequency.value=freq;filter.Q.value=q
      source.connect(filter);filter.connect(gain);source.start(0,r(0,3))
      return gain.gain
    }
    motor=channel()
    const low=ctx.createBiquadFilter();low.type='lowpass';low.frequency.value=571;low.Q.value=.7
    low.connect(motor)
    oscillators=[1,1.013,2.01,3.98].map((multiple,i)=>{
      const osc=ctx.createOscillator(),gain=ctx.createGain()
      osc.type=i<2?'sawtooth':'sine';osc.frequency.value=30
      gain.gain.value=[.52,.23,.37,.19][i];osc.connect(gain);gain.connect(low);osc.start()
      return {osc,multiple}
    })
    crunch=filtered(1570,.52)
    rumble=filtered(96,1.1);tyres=filtered(710,.44);wind=filtered(425,.6,'lowpass')
    surf=filtered(1143,.71);rain=filtered(3400,.48);city=filtered(118,.8,'lowpass')
    crickets=filtered(4410,66)
  }
  function setEnabled(on){
    enabled=on
    if(!ctx&&on)setup()
    if(!ctx)return
    if(on)ctx.resume().catch(()=>{})
    master.gain.setTargetAtTime(on?.36:0,ctx.currentTime,.061)
  }
  function tone(start,f1,f2,level,length,shape='sine'){
    const oscillator=ctx.createOscillator(),volume=ctx.createGain()
    oscillator.type=shape
    oscillator.frequency.setValueAtTime(f1,start)
    oscillator.frequency.exponentialRampToValueAtTime(f2,start+length)
    volume.gain.setValueAtTime(.0001,start)
    volume.gain.exponentialRampToValueAtTime(level,start+length*.16)
    volume.gain.exponentialRampToValueAtTime(.0001,start+length)
    oscillator.connect(volume);volume.connect(master);oscillator.start(start);oscillator.stop(start+length+.01)
  }
  function update(game,state,input){
    if(!ctx||!enabled){game.chime=null;return}
    const t=ctx.currentTime,car=game.car,p=car||game.p,speed=abs(p.speed),time=game.time
    const set=(param,value,k=.12)=>param.setTargetAtTime(value,t,k)
    set(master.gain,state.paused?.07:.36)
    if(state.paused)return
    if(inside!==game.indoors){
      inside=game.indoors
      tone(t,1175,1171,.074,.691)
      tone(t+.098,1568,1567,.041,.813)
    }
    if(game.chime){
      if(game.chime==='bells'){
        for(const [delay,f] of [[0,392],[.46,494],[1.34,392],[1.8,494]]){
          for(const [partial,gain,decay] of [[.5,.063,3.8],[1,.16,3.5],[1.196,.059,2.1],[2.01,.047,1.3],[2.72,.032,.7]]){
            tone(t+delay,f*partial,f*partial*.999,gain,decay)
          }
        }
      }else if(game.chime==='skipper'){
        tone(t,544,312,.16,.149,'sawtooth');tone(t+.193,554,298,.138,.187,'sawtooth')
      }else [392,494,587,784].forEach((note,i)=>tone(t+i*.092,note,note*1.003,.17,.412))
      if(game.chime==='signal')tone(t+.4,73,1704,.11,3.8,'triangle')
      game.chime=null
    }
    if(game.festival&&t>=nextBeat&&hypot(p.x-game.festival.x,p.z-game.festival.z)<20){
      const beat=Math.floor((game.festival.end-time)*4)%16
      const base=[262,330,392,523,494,440,392,330,294,349,440,587,523,494,440,392][beat]
      if(base)tone(t,base,base,.138,.318,'triangle')
      if(beat%2===0)tone(t,120,54,.272,.272,'sine')
      nextBeat=t+.24
    }
    const {weather,hour}=state,day=hour>6&&hour<19
    const coast=clamp(1-min(abs(p.z-river(p.x))-22,hypot(max(0,38-p.x),max(0,25-p.z)),abs(terrain(p.x,p.z))*13)/69)
    const town=clamp(1-hypot(max(0,abs(p.x+160)-155),max(0,abs(p.z-117)-238))/84)
    const outside=inside?.254:1
    set(wind,outside*(.081+weather.wind*.047+speed*.006))
    set(rain,outside*weather.rain*.157)
    set(surf,outside*coast*(.066+.038*sin(time*1.41)+.016*sin(time*.8)))
    set(city,outside*town*.164)
    set(crickets,day?0:(1-town)*(.029+.023*sin(time*19)))
    const rpm=car?.flying?29+game.flight.rpm*42+car.vy*.3:car?32+min(speed,7)*6.7+min(speed,35)*1.03+((speed*3.6)%26)*1.22+(input.forward?11:0):32
    for(const {osc,multiple} of oscillators)set(osc.frequency,rpm*multiple,.091)
    set(motor.gain,car?.116+speed*.0019+(input.forward?.043:0):0,.071)
    set(rumble,car?.flying?game.flight.rpm*(.68+.361*sin(83*time)) :car?.228+.007*speed:0,.009)
    set(tyres,car&&!car.flying&&!car.airborne?min(1,speed*.03)*(.051+abs(car.slip)*.022):0)
    if(car&&car.impact>3){
      const force=min(1,car.impact/23)
      tone(t,119,38,min(.5,car.impact*.028),.23,'triangle')
      if(car.shock>.05){
        crunch.cancelScheduledValues(t)
        crunch.setValueAtTime(.42*force,t)
        crunch.exponentialRampToValueAtTime(.0001,t+.14+force*.23)
        tone(t+.043,358,67,.12*force,.153,'sawtooth')
      }
      car.impact=0
    }
    if(!!car!==lastCar){tone(t,133,45,.28,.18,'triangle');lastCar=!!car}
    if(!car&&p.gait>.8&&p.grounded&&t>nextFoot){
      tone(t,r(146,180),53,.128,.132,'triangle');nextFoot=t+(speed>5?.36:speed>2?.534:.485)
    }
    if(t>nextCall&&day&&!weather.rain){
      nextCall=t+r(4,11)
      const pitch=r(1360,2170)
      for(let i=0;i<3;i++)tone(t+.143*i,pitch*r(.84,1.02),pitch*r(1.13,1.4),.012,.181)
    }
  }
  return {update,setEnabled}
}
