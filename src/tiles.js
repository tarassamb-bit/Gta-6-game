import {Batch} from './geo.js'
export function tiles(ctx){
  const {scene,mat}=ctx,levels=[],groups=new Map()
  function add(batch,shadow=true){
    if(!batch?.i.length)return null
    const mesh=batch.mesh(mat,shadow)
    if(batch.bends&&shadow)mesh.customDepthMaterial=ctx.windDepth
    mesh.layers.enable(1) // Architecture and landscape for the small reflection cameras.
    // Keep cutout leaves on a small dedicated shader. They follow their
    // parent tile through distance culling, reflections and disposal.
    if(batch.canopy){
      const leaves=batch.canopy.mesh(ctx.canopyMat??mat,shadow)
      leaves.geometry.setAttribute('uv',leaves.geometry.attributes.surface)
      leaves.customDepthMaterial=ctx.canopyDepth
      leaves.layers.enable(1)
      mesh.add(leaves)
    }
    if(batch.cases){
      const windows=batch.cases.mesh(ctx.showcaseMat??mat,false)
      windows.layers.enable(1)
      mesh.add(windows)
    }
    scene.add(mesh);return mesh
  }
  function lod(x,z,low,build,range,shadow=true){
    const far=add(low,shadow)
    levels.push({x,z,far,build,range,shadow,near:null})
  }
  function tile(x,z,range=180,size=80){
    const a=Math.floor(x/size),b=Math.floor(z/size),key=[range,a,b,size].join(':')
    if(!groups.has(key))groups.set(key,{x:(a+.5)*size,z:(b+.5)*size,range,b:new Batch()})
    return groups.get(key).b.at(x,0,z)
  }
  function flush(){
    for(const {x,z,range,b} of groups.values()){
      const near=add(b)
      if(near)levels.push({x,z,range,near})
    }
    groups.clear()
  }
  function update(x,z){
    for(const l of levels){
      const d=(x-l.x)**2+(z-l.z)**2,active=d<l.range*l.range
      if(l.far)l.far.visible=!active
      if(active&&!l.near&&l.build){
        l.near=add(l.build(),l.shadow);if(!l.near)l.build=null
      }
      if(l.near)l.near.visible=active
      if(l.build&&l.near&&d>(l.range+185)**2){
        scene.remove(l.near);l.near.traverse(m=>m.geometry?.dispose());l.near=null
      }
    }
  }
  function addDetail(b,x,z,range,shadow=true){if(!b.i.length)return;levels.push({x,z,range,near:add(b,shadow)})}
  return {add,lod,tile,flush,update,addDetail,patches:[],...ctx}
}
