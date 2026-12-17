// Local t points downhill across Ridge Route. The deck and tyres share this curve.
export const jump={x:-168.59485,z:-588.41566,y:132.4807,rx:.4040401,rz:.91474127}
const {x,z,rx,rz}=jump
export const jumpYaw=Math.atan2(-rx,-rz)
export const jumpPoint=t=>({x:x+t*rx,z:z+t*rz})
export const rise=t=>.015+(t-4.5)*(.05+.018*(t-4.5))
export function lane(X,Z,width=3.55){
  const u=X-x,v=Z-z
  return Math.abs(v*rx-u*rz)<width?u*rx+v*rz:-Infinity
}
export function ramp(X,Z){
  const t=lane(X,Z)
  return t>=4.5&&t<=16.5?t:0
}
