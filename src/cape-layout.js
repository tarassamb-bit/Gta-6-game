import {PI,cos,sin,smooth,mix} from './math.js'

// All the doorsteps, market stalls and square share the same finished level.
// The road is higher on the seaward side and lower towards the bridge.
export const plazaY=7.4
export const capeArrival={x:499.15,z:-12.6,yaw:-.046,pitch:.055}
export const lighthouse={x:545,z:26}
export const capeCrossing={x:499.76,z:7.65}

export function gradeCape(x,z,h,road){
  if(road){
    const distance=(x-road.x)*cos(road.yaw)-(z-road.z)*sin(road.yaw)
    if(distance<=7)return h
    h=mix(road.y-.18,plazaY-.07,smooth(7.85,12.6,distance))
  }else h=plazaY-.07
  return h
}

// x, z, width, depth, storeys, doorway direction, shutter colour
export const cottages=[
  [480,-31,8.2,7,2,PI/2,0x236e7c],
  [520,-31,8.6,7,2,-PI/2,0x2a608b],
  [489.7,-17.8,8.2,6.6,2,PI-.18,0x28857f],
  [511.8,-16.3,9.2,7,2,PI+.08,0x39749c],
  [479.9,-46.4,7.6,7,1,.04,0x406d59],
  [489.7,-47.3,8.1,7,2,-.035,0x28698a],
  [509.5,-46.3,7.3,6.8,1,-.04,0x23746f],
  [519.1,-42.4,7.6,6.2,2,-.95,0xa54e3f],
  [472.1,-53.8,7.2,6,1,1.47,0x2a608b],
  [481.3,-60.4,8.1,6.6,2,.04,0x417456],
  [490.8,-57.7,7.4,6,1,-.23,0x258184],
  [524.3,-15.7,7.5,6.3,1,PI+.3,0x307381],
  [528.6,-29.4,7,6,1,.13,0xa45638]
]

// Contiguous stone courts. The narrow passages between houses reach the
// rear gardens and the routes out to Estuary Drive.
export const courts=[
  [483,-43,517,-20],
  [476,-43.25,483,-35.1],
  [517,-40,524,-35.15],
  [517,-27,531,-20],
  [507,-20,528,-17.4],
  [483,-20,493,-18.7],
  [467.1,-65.91,477.4,-57.4],
  [475,-57.4,496,-51],
  [496,-54,500,-51],
  [473,-51,477.1,-43.25],
  [473,-43.25,476,-43],
  [493,-51,496,-43],
  [487,-44.3,493,-43],
  [505,-43.5,514,-43],
  [493,-20,507,-13]
]

// For each lane, the first two points span the opening in the court. The
// third selects the road sample where the other end joins the pavement.
export const lanes=[
  [[495.8,-13],[504.2,-13],[499.76,7.65],-1],
  [[476,-40.7],[476,-36.9],[457.5,-39],-1],
  [[531,-25],[531,-20.6],[548,-22],1],
  [[496,-54],[500,-54],[504,-69.5],1]
]
export const coastWalk=[
  [498.1,12.4,8.69],[497.69,16.3,8.76],[501,21.5,8.43],
  [508.8,26.8,7.56],[518,28.7,6.45],[526.4,28.4,5.69],[531,28.4,5.46]
]
export const lookout=[531,23,538.6,31.8]
