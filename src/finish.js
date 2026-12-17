import * as T from 'three'

// The island shader already emits display RGB. Match the physical surfaces to
// it when drawing into a texture, where Three omits the canvas output transform.
export function matchColorSpace({scene,u}){
  const done=new Set()
  scene.traverse(m=>{
    const mat=m.material
    if(!mat?.isMeshStandardMaterial||done.has(mat))return
    done.add(mat)
    mat.onBeforeCompile=shader=>{
      for(const key of ['uReflectPass','uWetView','uWetMap','uWet'])shader.uniforms[key]=u[key]
      if(mat.defines.COAST_PAINT){
        for(const key of ['coatScene','coatWeight','probeOrigin'])shader.uniforms[key]=u[key]
      }
      shader.uniforms.uLighting=u.uLighting
      shader.uniforms.uDay=u.uDay
      shader.uniforms.uRain=u.uRain
      shader.vertexShader='varying vec3 streetPosition;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        streetPosition=(modelMatrix*vec4(transformed,1.)).xyz;`)
      shader.fragmentShader=shader.fragmentShader
        .replace('void main() {',`
          uniform sampler2D uLighting;
          uniform float uDay,uRain,uReflectPass;
          #ifdef COAST_PAINT
            uniform samplerCube coatScene;
            uniform float coatWeight;
            uniform vec3 probeOrigin;
          #endif
          #ifdef COAST_PAVING
            uniform float uWet;
            uniform mat4 uWetView;
            uniform sampler2D uWetMap;
          #endif
          varying vec3 streetPosition;
          #ifndef TONE_MAPPING
            #include <tonemapping_pars_fragment>
          #endif
          void main() {
            if(uReflectPass>1.5&&streetPosition.y<4.186)discard;`)
        .replace('#include <opaque_fragment>',`
          if(uDay<.999||uRain>.01){
            vec2 uvLight=(streetPosition.xz+vec2(656.,640.))/1280.;
            vec4 pool=texture2D(uLighting,uvLight);
            float altitude=1.-smoothstep(3.,10.,abs(streetPosition.y-pool.a*255.));
            float energy=(1.-uDay+.125*uRain)*altitude;
            outgoingLight+=(diffuseColor.rgb*(1.-metalnessFactor*.66)+vec3(.011))*pow(pool.rgb,vec3(1.47))*energy*.31;
          }
          #include <opaque_fragment>`)
        .replace('#include <tonemapping_fragment>',`
          #ifdef TONE_MAPPING
            #include <tonemapping_fragment>
          #else
            gl_FragColor.rgb = ACESFilmicToneMapping(gl_FragColor.rgb);
            gl_FragColor = sRGBTransferOETF(gl_FragColor);
            #ifdef COAST_PAINT
              if(coatWeight>.01){
                vec3 eye=normalize(vViewPosition);
                vec3 reflected=reflect(-eye,normal);
                vec3 direction=(vec4(reflected,0.)*viewMatrix).xyz;
                vec3 offset=streetPosition-probeOrigin;
                float t=clamp(1.02/max(.03,-direction.y),1.25,12.5);
                vec3 ray=direction*t+offset;
                vec3 sky=textureLod(coatScene,ray,1.12).rgb;
                float fresnel=pow(1.-clamp(dot(eye,normal),0.,1.),3.);
                #if COAST_PAINT == 1
                  vec3 dye=mix(normalize(diffuseColor.rgb),vec3(1.),.61+.39*fresnel);
                  vec3 highlight=sky*sky*(.67+.34*uDay)*dye;
                  float weight=.29+.42*fresnel;
                  gl_FragColor.rgb=mix(gl_FragColor.rgb,gl_FragColor.rgb*.547+highlight,weight*coatWeight);
                #else
                  gl_FragColor.rgb=mix(gl_FragColor.rgb,sky*vec3(.69,.75,.81),(.67+.24*fresnel)*coatWeight);
                #endif
              }
            #endif
          #endif
          #ifdef COAST_PAVING
            if(uWet>.5){
              vec4 viewPos=uWetView*vec4(streetPosition,1.);
              vec2 pos=viewPos.xy/viewPos.w*.5+.5;
              float edge=min(min(pos.x,1.-pos.x),min(pos.y,1.-pos.y));
              vec2 grime=texture2D(normalMap,vNormalMapUv).xy-.5;
              pos+=grime*vec2(.019,.083);
              vec3 reflection=texture2D(uWetMap,pos).rgb*.52;
              reflection+=texture2D(uWetMap,pos+vec2(.0,.009)).rgb*.24;
              reflection+=texture2D(uWetMap,pos-vec2(.0,.009)).rgb*.24;
              float fres=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
              float power=(.072+.382*fres*fres)*(1.-min(.911,dot(grime,grime)*4.46));
              gl_FragColor.rgb=mix(gl_FragColor.rgb,reflection,power*smoothstep(.01,.05,edge)*step(.0,viewPos.w));
            }
          #endif`)
    }
    mat.needsUpdate=true
  })
}

const vertexShader=`
varying vec2 coord;
void main(){
  coord=position.xy*.5+.5;
  gl_Position=vec4(position.xy,0.,1.);
}`
const common=`
varying vec2 coord;
uniform vec2 pixel,extent,lens;
uniform sampler2D colorMap,depthMap;
float depth(vec2 p){
  float raw=texture2D(depthMap,p).r;
  return lens.x/(1.-raw*lens.y);
}
vec3 view(vec2 p){
  // Nearest depth values belong to pixel centres. Projecting them along a
  // neighbouring ray bends flat surfaces into stripes at grazing angles.
  p=(floor(p/pixel)+.5)*pixel;
  return vec3((p-.5)*extent,-1.)*depth(p);
}
float luma(vec3 x){return dot(x,vec3(.247,.671,.082));}
`
// Short range, view-space obscurance. Discard samples from distant surfaces
// at silhouettes. Choose the shorter depth difference on each axis so that a
// kerb, a railing or a person doesn't throw a black halo into the sky.
const shadows=common+`
void main(){
  vec2 origin=(floor(coord/pixel)+.5)*pixel;
  vec3 p=view(origin);
  float z=-p.z;
  if(z>62.){gl_FragColor=vec4(0.,1.,0.,1.);return;}
  vec3 a=view(origin+vec2(pixel.x,0.))-p;
  vec3 b=p-view(origin-vec2(pixel.x,0.));
  vec3 c=view(origin+vec2(0.,pixel.y))-p;
  vec3 d=p-view(origin-vec2(0.,pixel.y));
  vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
  float r=mix(.41,1.18,smoothstep(3.,25.,z));
  float phi=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec2 dir=vec2(cos(phi),sin(phi));
  vec2 reach=min(r/z,.153)/extent;
  float total=0.;
  for(int j=0;j<12;j++){
    float s=(float(j)+.8)/12.;
    vec2 uv=origin+dir*(.13+.87*s)*s*reach;
    vec3 v=view(uv)-p;
    float dist=length(v);
    float projected=dot(v,n)/max(.002,dist);
    float nearby=(1.-smoothstep(.0,r,dist))*smoothstep(.001,.036,dist);
    total+=max(0.,projected-.064)*nearby;
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
  }
  float amount=total*.21*(1.-smoothstep(27.,62.,z));
  gl_FragColor=vec4(min(amount,.63),sqrt(z/62.),0.,1.);
}`
const bloom=common+`
vec3 bright(vec2 at){
  vec3 s=texture2D(colorMap,at).rgb;
  float t=max(max(s.r,s.g),s.b);
  return s*s*smoothstep(.708,1.,.51*t+.49*luma(s));
}
void main(){
  vec3 s=bright(coord+pixel)+bright(coord-pixel);
  s+=bright(coord+pixel*vec2(1.,-1.))+bright(coord+pixel*vec2(-1.,1.));
  gl_FragColor=vec4(s*.25,1.);
}`
const blur=`
varying vec2 coord;
uniform vec2 stride;
uniform sampler2D source;
void main(){
  vec3 s=texture2D(source,coord).rgb*.227027;
  vec2 a=stride*1.384615,b=stride*3.230769;
  s+=(texture2D(source,coord+a).rgb+texture2D(source,coord-a).rgb)*.316216;
  s+=(texture2D(source,coord+b).rgb+texture2D(source,coord-b).rgb)*.070270;
  gl_FragColor=vec4(s,1.);
}`
const combine=common+`
uniform float uDay,uDusk,uRain,uMist;
uniform vec3 sunScreen;
uniform sampler2D occlusion,light;
vec2 gather(vec2 p,float z){
  vec2 s=texture2D(occlusion,p).rg;
  float dz=abs(s.g-z);
  float w=max(0.,1.-dz*47.);
  return vec2(s.r,1.)*w;
}
void main(){
  vec3 base=texture2D(colorMap,coord).rgb;
  float dist=depth(coord);
  if(dist<62.){
    float z=sqrt(dist/62.);
    vec2 h=pixel*1.67;
    vec2 ao=gather(coord,z)*2.;
    ao+=gather(coord+h,z)+gather(coord-h,z);
    h.x=-h.x;
    ao+=gather(coord+h,z)+gather(coord-h,z);
    float obscured=ao.x/max(.03,ao.y);
    base*=1.-min(.46,obscured*.841);
  }
  // Gentle unsharp mask on nearby surfaces keeps paving joints, foliage
  // and signage crisp without ringing the bright sky.
  if(dist<62.){
    vec2 sp=pixel*1.3;
    vec3 soft=texture2D(colorMap,coord+vec2(sp.x,0.)).rgb+texture2D(colorMap,coord-vec2(sp.x,0.)).rgb;
    soft+=texture2D(colorMap,coord+vec2(0.,sp.y)).rgb+texture2D(colorMap,coord-vec2(0.,sp.y)).rgb;
    base+=(base-soft*.25)*.3*(1.-smoothstep(16.,58.,dist))*(1.-.45*smoothstep(.42,.82,luma(base)));
  }
  // Soften the finest details beyond the next intersection. Retain the
  // nearby pavement, silhouettes and readable street names in focus.
  float farBlur=smoothstep(29.,178.,dist);
  if(farBlur>.01){
    vec2 dx=vec2(pixel.x,0.)*(.44+farBlur*.697);
    vec2 dy=vec2(0.,pixel.y)*(.44+farBlur*.697);
    vec3 wide=texture2D(colorMap,coord+dx).rgb+texture2D(colorMap,coord-dx).rgb;
    wide+=texture2D(colorMap,coord+dy).rgb+texture2D(colorMap,coord-dy).rgb;
    base=mix(base,wide*.25,.445*farBlur);
  }
  vec3 glow=texture2D(light,coord).rgb;
  // A narrow horizontal anamorphic tail gives bright lamps and sunlit glass
  // a photographic gleam.
  vec2 tail=vec2(pixel.x,0.)*7.;
  vec3 streak=texture2D(light,coord+tail).rgb+texture2D(light,coord-tail).rgb+texture2D(light,coord+tail*2.3).rgb+texture2D(light,coord-tail*2.3).rgb;
  glow+=streak*.045;
  vec3 col=base+glow*vec3(1.,.959,.862)*(.52-.24*uDay)*(1.-base*.615);
  float l=luma(col),warm=uDay*(1.-uRain*.82);
  // Cool open shade, warmer sun, a gentle toe and shoulder.
  col*=mix(vec3(.937,1.012,1.059),vec3(1.043,1.012,.967),smoothstep(.115,.739,l));
  col=mix(col,vec3(l),.036+.22*uMist);
  col+=vec3(.007,.009,.014)*(1.-l);
  col+=warm*vec3(.032,.025,.013)*smoothstep(.21,.57,l)*(1.-l);
  col+=.156*(col-.405)*4.*col*(1.-col);
  col=mix(vec3(luma(col)),col,1.07);
  // Sun bloom and faint lens ghosts in the open sky, occluded by geometry.
  if(sunScreen.z>.002){
    float sky=smoothstep(58.,330.,dist);
    float clear=uDay*(1.-uRain*.84)*(1.-uMist*.86);
    if(sky*clear>.002){
      vec2 d=coord-sunScreen.xy;
      d.x*=extent.x/extent.y;
      float r=length(d);
      vec3 sunCol=mix(vec3(1.,.86,.64),vec3(1.,.6,.34),uDusk);
      float halo=exp(-r*11.)*.24+exp(-r*3.1)*.085+exp(-r*1.15)*.03;
      col+=sunCol*halo*sky*clear*(.35+.65*sunScreen.z);
      vec2 sd=(sunScreen.xy-.5)*2.,gd=(coord-.5)*2.;
      vec3 ghosts=vec3(0.);
      for(int i=0;i<3;i++){
        float t=i==0?-.42:i==1?-.82:-1.27;
        float size=.024+.014*float(i);
        float rr=length(gd-sd*t);
        ghosts+=smoothstep(size,size*.15,rr)*vec3(1.,.74,.46)*(.05-.012*float(i));
      }
      col+=ghosts*sky*clear;
    }
  }
  vec2 edge=coord-.5;
  col*=1.-dot(edge,edge)*(.193-.075*uDay);
  gl_FragColor=vec4(clamp(col,0.,1.),1.);
}`

// A single geometry and three smaller reusable buffers. The reflection pass
// remains independent. No extra scene traversal or normal pre-pass is needed.
export function finish(renderer,scene,camera,atmosphere){
  const color=new T.WebGLRenderTarget(1,1,{
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),
    samples:Math.min(4,renderer.capabilities.maxSamples)
  })
  const buffer=()=>new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  const ao=buffer(),light=buffer(),swap=buffer()
  const u={...atmosphere,sunScreen:{value:new T.Vector3(0,0,0)},
    pixel:{value:new T.Vector2()},lens:{value:new T.Vector2()},extent:{value:new T.Vector2()},
    colorMap:{value:color.texture},depthMap:{value:color.depthTexture},occlusion:{value:ao.texture},
    light:{value:light.texture},source:{value:light.texture},stride:{value:new T.Vector2()}
  }
  const sunWorld=new T.Vector3(),sunNDC=new T.Vector3(),camDir=new T.Vector3()
  function shader(fragmentShader){
    return new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:u,depthTest:false,depthWrite:false,toneMapped:false})
  }
  const shade=shader(shadows),bright=shader(bloom),spread=shader(blur),grade=shader(combine)
  const screen=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  const mesh=new T.Mesh(geo,grade)
  mesh.frustumCulled=false
  const size=new T.Vector2()
  function pass(material,target){
    renderer.setRenderTarget(target);mesh.material=material;renderer.render(mesh,screen)
  }
  let active=false
  return function render(enable){
    if(!enable){
      if(active){
        color.setSize(1,1);ao.setSize(1,1);light.setSize(1,1);swap.setSize(1,1)
        active=false
      }
      renderer.render(scene,camera)
      return
    }
    active=true
    const {x:w,y:h}=renderer.getDrawingBufferSize(size)
    if(w!==color.width||h!==color.height){
      color.setSize(w,h)
      ao.setSize(Math.ceil(w/2),Math.ceil(h/2))
      light.setSize(Math.ceil(w/4),Math.ceil(h/4))
      swap.setSize(light.width,light.height)
      u.pixel.value.set(1/w,1/h)
    }
    const halfY=Math.tan(camera.fov*Math.PI/360)
    u.extent.value.set(2*halfY*camera.aspect,2*halfY)
    u.lens.value.set(camera.near,1-camera.near/camera.far)
    camera.getWorldDirection(camDir)
    const sun=atmosphere.uSun.value
    const front=camDir.dot(sun)
    if(front>.02){
      sunWorld.copy(sun).multiplyScalar(900).add(camera.position).project(camera)
      const edge=Math.max(Math.abs(sunWorld.x),Math.abs(sunWorld.y))
      u.sunScreen.value.set(sunWorld.x*.5+.5,sunWorld.y*.5+.5,Math.min(1,front*6)*Math.max(0,1-Math.max(0,edge-1)*.8))
    }else u.sunScreen.value.set(0,0,0)
    renderer.setRenderTarget(color)
    renderer.render(scene,camera)
    pass(shade,ao)
    pass(bright,light)
    u.source.value=light.texture;u.stride.value.set(1.44/light.width,0)
    pass(spread,swap)
    u.source.value=swap.texture;u.stride.value.set(0,1.44/light.height)
    pass(spread,light)
    pass(grade,null)
  }
}
