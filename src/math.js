export const {sin,cos,hypot,atan2,abs,min,max,sqrt,floor,ceil,PI,round,pow} = Math
export const TAU=2*PI
export const clamp=(x,a=0,b=1)=>max(a,min(b,x))
export const mix=(a,b,t)=>a+(b-a)*t
export const angle=(a,b)=>atan2(sin(b-a),cos(b-a))
export const damp=(a,b,k,dt)=>mix(a,b,1-Math.exp(-k*dt))
export function smooth(a,b,x){const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export function rng(seed) {
  let s=seed|0
  const random=(a=0,b=1)=>{
    s=(Math.imul(1664525,s)+1013904223)|0
    return a+(b-a)*(s>>>0)/4294967296
  }
  random.pick=a=>a[floor(random(0,a.length))]
  return random
}
export function hash(x,z){
  let h=Math.imul(x,374761393)+Math.imul(z,668265263)|0
  h=Math.imul(h^(h>>>13),1274126177)
  return ((h^(h>>>16))>>>0)/4294967296
}
export function noise(x,z){
  const u=floor(x),v=floor(z),a=smooth(0,1,x-u),b=smooth(0,1,z-v)
  return mix(mix(hash(u,v),hash(u+1,v),a),mix(hash(u,v+1),hash(u+1,v+1),a),b)
}
export const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s]
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const unit=a=>mul(a,1/(hypot(...a)||1))
export function tint(c,f){return (clamp(round((c>>16)*f),0,255)<<16)|(clamp(round(((c>>8)&255)*f),0,255)<<8)|clamp(round((c&255)*f),0,255)}
export function blend(a,b,t){return (round(mix(a>>16,b>>16,t))<<16)|(round(mix((a>>8)&255,(b>>8)&255,t))<<8)|round(mix(a&255,b&255,t))}
