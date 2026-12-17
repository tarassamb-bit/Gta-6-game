import * as T from 'three'
import {obstacles,height,footing} from './world.js'
import {max,min,smooth,sin,cos,PI} from './math.js'

// Small-scale ambient occlusion that survives shadow-map culling at distance.
export function bakeOcclusion(world){
  const n=2048,el=document.createElement('canvas')
  el.width=el.height=n
  const g=el.getContext('2d',{alpha:false})
  g.fillStyle='white';g.fillRect(0,0,n,n);g.translate(n/2,n/2)
  const soft=g.createRadialGradient(0,0,0,0,0,1)
  soft.addColorStop(0,'rgba(0,0,0,.49)');soft.addColorStop(.47,'rgba(0,0,0,.23)');soft.addColorStop(1,'rgba(0,0,0,0)')
  for(const o of obstacles){
    const h=o.top-o.bottom
    if(h>7&&o.w>4){
      g.fillStyle='#959595'
      for(let j=6;j>=1;j--){
        g.globalAlpha=.077
        g.fillRect(o.x-o.w-j,o.z-o.d-j,o.w*2+j*2,o.d*2+j*2)
      }
      g.globalAlpha=1
    }else if(o.circle){
      g.save();g.translate(o.x,o.z)
      const r=max(o.w*1.76,min(6,h*.61),.65)
      g.scale(r,r);g.fillStyle=soft;g.fillRect(-1,-1,2,2);g.restore()
    }
  }
  const ao=new T.CanvasTexture(el)
  ao.flipY=false
  world.mat.uniforms.uAO.value=ao
}

// Short, soft contact patches under moving objects. Align to the local slope.
export function contactShadows(world,actors){
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    side:T.DoubleSide,
    vertexShader:`
      attribute vec2 contact;
      varying vec2 vUV,profile;
      void main(){
        vUV=uv*2.-1.;
        profile=contact;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 vUV,profile;
      void main(){
        vec2 st=vUV*vUV;
        float radial=length(vUV);
        float rounded=sqrt(length(st));
        float d=mix(radial,rounded,profile.y);
        float alpha=profile.x*(1.-smoothstep(.035+profile.y*.387,1.,d));
        gl_FragColor=vec4(.014,.019,.036,alpha);
      }`
  })
  const capacity=actors.game.cars.length*6+actors.people.length+world.patches.length+3
  const geo=new T.PlaneGeometry(1,1).rotateX(-PI/2)
  const profiles=new T.InstancedBufferAttribute(new Float32Array(capacity*2),2).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('contact',profiles)
  const mesh=new T.InstancedMesh(geo,material,capacity)
  mesh.name='Ground contact'
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false;mesh.renderOrder=2;world.scene.add(mesh)
  const temp=new T.Object3D()
  let count=0
  function patch(x,y,z,yaw,w,d,pitch=0,roll=0,strength=.55,shape=0){
    profiles.setXY(count,strength,shape)
    temp.position.set(x,y+.021,z);temp.rotation.set(pitch,yaw,roll,'YXZ')
    temp.scale.set(w,1,d);temp.updateMatrix();mesh.setMatrixAt(count++,temp.matrix)
  }
  function onGround(x,y,z,yaw,w,d,opacity=.55,shape=0){
    if(y>=4&&y<=4.169&&x>=-326&&x<=14.5&&z>=-126&&z<=366){
      patch(x,y,z,yaw,w,d,0,0,opacity,shape)
      return
    }
    const dx=height(x+.21,z)-height(x-.21,z),dz=height(x,z+.21)-height(x,z-.21)
    const s=sin(yaw),c=cos(yaw)
    const pitch=-Math.atan((dx*s+dz*c)/.42),roll=Math.atan((dx*c-dz*s)/.42)
    patch(x,y,z,yaw,w,d,pitch,roll,opacity,shape)
  }
  return ()=>{
    count=0
    const {game,people}=actors,t=game.car||game.p
    for(const c of game.cars){
      if((c.x-t.x)**2+(c.z-t.z)**2>85*85)continue
      const falloff=1-smooth(.03,.24,c.clearance)
      if(c.clearance<1.6)patch(c.x,c.ground,c.z,c.yaw,3.71,6.81,c.grade,c.bank,.44*(1-smooth(.01,1.6,c.clearance)),.41)
      if(c.clearance>.24)continue
      const a=cos(c.yaw),b=sin(c.yaw)
      patch(c.x,c.ground,c.z,c.yaw,2.77,5.69,c.grade,c.bank,.82*falloff,1)
      for(const v of c.type?[-1.386,1.34]:[-1.154,1.495])for(const w of [-.835,.835]){
        const x=c.x+v*b+w*a,z=c.z+v*a-w*b
        patch(x,height(x,z),z,c.yaw,.74,1.02,c.grade,c.bank,.83*falloff,.45)
      }
    }
    for(const [x,z,w,d,yaw=0,opacity] of world.patches){
      if((x-t.x)**2+(z-t.z)**2>64*64)continue
      onGround(x,height(x,z),z,yaw,w,d,opacity)
    }
    for(const o of people){
      if(!o.model?.root.visible)continue
      const {x,y,z}=o.model.root.position
      onGround(x,y,z,o.model.root.rotation.y,.79,.78)
    }
    if(!game.car&&!t.swim){
      const f=footing(t.x,t.z,t.y)
      onGround(t.x,f,t.z,0,1.01,.78)
      if(t.grounded){
        const {player}=actors
        player.root.updateMatrixWorld(true)
        const bones=player.skin.skeleton.bones
        for(const j of [58,63]){
          const toe=bones[j].matrixWorld.elements,heel=bones[j-1].matrixWorld.elements
          const x=(toe[12]+heel[12])/2,z=(toe[14]+heel[14])/2
          const floor=footing(x,z,t.y)
          const weight=1-smooth(.036,.209,toe[13]-floor)
          if(weight<=0)continue
          const yaw=Math.atan2(heel[12]-toe[12],heel[14]-toe[14])
          onGround(x,floor,z,yaw,.354,.597,.87*weight,.46)
        }
      }
    }
    mesh.count=count
    mesh.instanceMatrix.addUpdateRange(0,count*16)
    profiles.addUpdateRange(0,count*2)
    mesh.instanceMatrix.needsUpdate=profiles.needsUpdate=true
  }
}
