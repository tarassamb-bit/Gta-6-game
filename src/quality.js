import {min,max,mix} from './math.js'

// Sample presented frames, excluding loading, pauses and suspended tabs.
// Raise resolution more slowly than we lower it to avoid hunting near a limit.
export function resolutionController(){
  const minimum=.58
  let scale=1,span=0,frames=0,headroom=0
  function sample(ms){
    if(ms>180||ms<3)return false
    // A one-off shader compilation or a window resize is not sustained load.
    span+=min(ms,70);frames++
    if(span<1600)return false
    const before=scale,mean=span/frames
    if(mean>30.8){
      scale=max(minimum,scale-(mean>37?.16:.09))
      headroom=0
    }else if(mean<23){
      if(++headroom>=2){scale=min(1,scale+(mean<19?.128:.084));headroom=0}
    }else headroom=0
    span=0;frames=0
    return before!==scale
  }
  function ratio(mode,w,h,dpr){
    const area=max(1,w*h)
    if(mode==='low')return min(.78,Math.sqrt(1170000/area))
    if(mode==='high')return min(2,dpr,Math.sqrt(5300000/area))
    const peak=min(1.45,dpr,Math.sqrt(2560000/area))
    // Budget the minimum in actual pixels. A flat fraction of DPR used
    // to drop a 1600 x 900 laptop screen all the way to 928 x 522.
    const floor=min(.78*dpr,Math.sqrt(1024000/area),peak)
    return max(peak*scale,mix(floor,peak,(scale-minimum)/(1-minimum)))
  }
  const reflect=mode=>mode==='high'||mode==='auto'&&scale>.72
  return {sample,ratio,reflect}
}
