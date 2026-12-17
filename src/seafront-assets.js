import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'

const root='/seafront/'

// Requests start before the stage that awaits them. Observe a rejection
// immediately, while preserving it on the original promise for the loader.
export function prefetch(request){
  request.catch(()=>{})
  return request
}

// One request per asset. The first draw waits for the plaza to be assembled
// so the player never sees the street furniture appear in front of them.
export function seafrontAssets(world){
  const models=new Map(),textures=new Map(),pending=[]
  const gltf=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const loader=new T.TextureLoader(),hdr=new HDRLoader()
  const anisotropy=Math.min(8,world.renderer.capabilities.getMaxAnisotropy())
  const queue=request=>pending.push(prefetch(request))
  function preload(id){
    if(!models.has(id)){
      const url=root+id+'.glb'
      const load=gltf.loadAsync(url).catch(cause=>{
        throw Object.assign(new Error('Could not load '+url,{cause}),{url})
      })
      models.set(id,prefetch(load))
    }
    return models.get(id)
  }
  function model(id,place){
    queue(preload(id).then(({scene})=>place(scene.clone())))
  }
  function texture(id,srgb=false){
    const key=id+srgb
    if(!textures.has(key)){
      let t
      queue(new Promise((resolve,reject)=>{
        t=loader.load(root+id+'.webp',resolve,undefined,reject)
      }))
      t.wrapS=t.wrapT=T.RepeatWrapping
      if(srgb)t.colorSpace=T.SRGBColorSpace
      t.anisotropy=anisotropy
      textures.set(key,t)
    }
    return textures.get(key)
  }
  function surface(id,options={}){
    const mat=new T.MeshStandardMaterial({map:texture(id+'-color',true),normalMap:texture(id+'-normal'),...options})
    return mat
  }
  function centre(node,x,y,z,yaw=0,scale=1){
    node.rotation.y=yaw
    node.scale.setScalar(scale)
    node.updateMatrixWorld(true)
    const b=new T.Box3().setFromObject(node,true)
    node.position.set(x-(b.min.x+b.max.x)/2,y-b.min.y,z-(b.min.z+b.max.z)/2)
    node.traverse(m=>{
      if(!m.isMesh)return
      m.castShadow=m.receiveShadow=true
      if(m.material.map)m.material.map.anisotropy=anisotropy
    })
    return node
  }
  queue(hdr.loadAsync(root+'sky.hdr').then(t=>{
    t.wrapS=T.RepeatWrapping
    t.generateMipmaps=true;t.minFilter=T.LinearMipMapLinearFilter
    world.u.uPanorama.value=t
  }))
  queue(hdr.loadAsync(root+'reflection.hdr').then(t=>{
    const pmrem=new T.PMREMGenerator(world.renderer)
    t.wrapS=T.RepeatWrapping
    t.generateMipmaps=true;t.minFilter=T.LinearMipMapLinearFilter
    world.u.uStreet.value=t
    world.scene.environment=pmrem.fromEquirectangular(t).texture
    world.scene.environmentRotation.y=1.28
    pmrem.dispose()
  }))
  for(const [name,id] of [['uAsphalt','asphalt-color'],['uAsphaltN','asphalt-normal'],['uStucco','plaster-color'],['uSand','shore-color'],['uBark','bark-color']])world.u[name].value=texture(id)
  return {model,texture,surface,centre,preload,ready(progress){
    let complete=0
    return Promise.all(pending.map(load=>load.then(()=>progress(++complete/pending.length))))
  }}
}
