import {showcaseTexture} from './showcases.js'
import {gardenSurface,jetSurface} from './city-surfaces.js'
import {canopyTexture} from './city-trees.js'
import {swell,seaVertex} from './surf.js'
import {windowSurface} from './windows.js'
import {paintProbe} from './paint-probe.js'
import {finish} from './finish.js'
import * as T from 'three'
import {sin,cos,PI,TAU,mix,clamp,smooth,noise,rng} from './math.js'
import {SIZE,terrain,river} from './world.js'

function noiseMap(){
  const n=512, rgba=new Uint8Array(n*n*4), rand=rng(874)
  const base=Float32Array.from({length:n*n},()=>rand())
  function sample(x,y,m){
    const u=x*m/n,v=y*m/n,a=u|0,b=v|0,c=(a+1)%m,d=(b+1)%m
    const l=smooth(0,1,u-a),t=smooth(0,1,v-b)
    return mix(mix(base[a+b*n],base[c+b*n],l),mix(base[a+d*n],base[c+d*n],l),t)
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    let i=(y*n+x)*4
    rgba[i]=base[y*n+x]*255
    rgba[i+1]=sample(x,y,64)*255
    rgba[i+2]=255*(.45*sample(x,y,8)+.25*sample(x,y,16)+.16*sample(x,y,32)+.09*sample(x,y,64)+.05*sample(x,y,128))
    rgba[i+3]=255*clamp(.5+terrain((x/n-.5)*SIZE*2,(y/n-.5)*SIZE*2)/32)
  }
  const map=new T.DataTexture(rgba,n,n)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=true;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true
  return map
}
export function lettering(){
  const el=document.createElement('canvas');el.width=2048;el.height=3072
  const g=el.getContext('2d'),texture=new T.CanvasTexture(el),names=new Map()
  texture.flipY=false;texture.anisotropy=4
  function label(b,x,y,z,w,h,text,color=0xffffff,style='bold'){
    const key=text+style
    if(!names.has(key)){
      const i=names.size,tx=i%6*340,ty=Math.floor(i/6)*96
      if(ty+96>el.height)throw new Error('Sign atlas capacity')
      g.fillStyle='white';g.textAlign='center';g.textBaseline='middle'
      g.font=style==='hand'?'400 69px Yellowtail':style==='script'?'italic bold 77px Georgia':style==='thin'?'500 75px Arial':'900 78px Arial'
      g.save();g.translate(tx+170,ty+52);g.scale(320/g.measureText(text).width,1)
      g.fillText(text,0,0);g.restore()
      names.set(key,[tx,ty]);texture.needsUpdate=true
    }
    const [tx,ty]=names.get(key)
    b.face(x,y,z,w,h,color,10,338/el.width,-92/el.height,(tx+1)/el.width,(ty+94)/el.height)
  }
  return {texture,label}
}
const common=swell+`
uniform float uTime,uDay,uDusk,uRain,uMist;
uniform vec3 uSun,uHorizon,uSky,uLight,uShade;
uniform sampler2D uNoise,uPanorama,uStreet;
const float tau6=6.28318530718;
vec2 directionUV(vec3 ray) {
  return vec2(atan(ray.z,ray.x)/tau6+.5,asin(clamp(ray.y,-1.,1.))/3.14159265+.5);
}
vec3 exposed(vec3 hdr) {
  // A soft shoulder preserves bright edges in the sky and polished glass.
  vec3 c=hdr*(2.51*hdr+.03)/(hdr*(2.43*hdr+.59)+.14);
  return pow(max(c,vec3(0.)),vec3(.4545));
}
float hash(vec2 p){return fract(sin(dot(mod(p,1000.),vec2(12.9898,78.233)))*43758.5453);}
vec3 air(vec3 color,vec3 world){
  vec3 ray=world-cameraPosition;
  float d=length(ray);
  // Clear-day air thins with altitude so the peaks stay crisp and coloured,
  // while mist and rain still roll in low over the town.
  float fall=exp(-max(world.y-4.,0.)*.0062);
  float density=(.00058+uMist*.0088+uRain*.0028)*(.46+.54*fall);
  float haze=1.-exp(-d*density*smoothstep(1.,44.,d));
  haze=mix(haze,1.,smoothstep(360.,1180.,d)*.5);
  float glare=pow(max(0.,dot(ray/d,uSun)),5.);
  vec3 fog=mix(uHorizon,uSky,.22);
  fog=mix(fog,vec3(1.,.814,.571),glare*(.24+.4*uDusk)*uDay);
  return mix(color,fog,haze);
}
vec3 skyColor(vec3 ray){
  float up=max(0.,ray.y);
  float sun=max(0.,dot(ray,uSun));
  vec2 horizon=normalize(uSun.xz);
  // Align the sun in the panorama to the shadows. Photograph's sun is
  // 47.99 degrees above the horizon at 0.5947 of the panorama width.
  float azimuth=atan(dot(ray.xz,vec2(-horizon.y,horizon.x)),dot(ray.xz,horizon))/tau6;
  float k=asin(clamp(uSun.y,.0,.999))*0.31830989;
  float h=asin(clamp(up,0.,1.))*.31830989;
  float mapped=h<k?h*.266601/k:.266601+(h-k)*.233399/(.5-k);
  vec3 sphere=texture2D(uPanorama,vec2(.5947266+azimuth,.5+mapped)).rgb;
  vec3 daylight=exposed(sphere*.43*vec3(1.02,.995,.97));
  daylight=mix(uHorizon*.94,daylight,smoothstep(.0,.13,up));
  vec3 sky=mix(uHorizon,uSky,1.-exp(-up*2.65));
  float visibility=uDay*(1.-.91*uRain)*(1.-.68*uMist);
  sky=mix(sky,daylight*mix(vec3(1.),vec3(1.26,.84,.686),uDusk),visibility);
  float disc=smoothstep(.99962,.99984,sun);
  sky+=visibility*mix(vec3(1.,.94,.84),vec3(1.,.68,.4),uDusk)*(.04*pow(sun,7.)+.14*pow(sun,64.)+.42*pow(sun,512.)+1.15*disc);
  return sky;
}
`
// Render geometry and its shadow from the same world-space wind field.
const wind=`
uniform float uTime,uWind;
vec3 sway(vec3 p,vec3 detail){
  if(detail.z==25.||detail.z==28.){
    float phase=uTime*1.52+p.z*.52+p.x*.46;
    float impulse=sin(phase)+sin(phase*.47+p.z*.45+uTime*1.39)*.47;
    return vec3(.143,.082,.046)*impulse*uWind*detail.y;
  }
  if(detail.z==37.){
    float gust=sin(uTime*1.38+p.x*.72+p.z*.48)+.32*sin(p.y*1.7+uTime*2.2);
    return vec3(.068,.023,.024)*gust*uWind;
  }
  if(detail.z==11.){
    float breeze=sin(uTime*1.7+p.x*.7+p.z*.45);
    return vec3(.13,.08,.0)*breeze*uWind*detail.y;
  }
  return vec3(0.);
}`
const vertex=wind+`
#include <common>
#include <shadowmap_pars_vertex>
#include <skinning_pars_vertex>
attribute vec3 pigment,surface;
varying vec3 vColor,vWorld,vNorm,vSurface;
void main(){
  vec3 transformed=position;
  vec3 objectNormal=normal;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vec4 worldPosition=modelMatrix*vec4(transformed,1.);
  worldPosition.xyz+=sway(worldPosition.xyz,surface);
  vColor=pigment;vWorld=worldPosition.xyz;vSurface=surface;
  vNorm=normalize(mat3(modelMatrix)*objectNormal);
  vec3 transformedNormal=mat3(viewMatrix)*vNorm;
  gl_Position=projectionMatrix*viewMatrix*worldPosition;
  #include <shadowmap_vertex>
}`
// Alpha-tested leaf clusters cover a large part of a street view. Keep the
// city material's glass, paving and weather branches out of this pass.
const localSurface=`
#include <common>
#include <packing>
#include <shadowmap_pars_fragment>
uniform bool receiveShadow;
#include <shadowmask_pars_fragment>
`+common+`
uniform sampler2D uLighting;
varying vec3 vColor,vWorld,vNorm,vSurface;
`
const canopyFragment=localSurface+`
uniform sampler2D uCanopy;
void main(){
  vec4 leaf=texture2D(uCanopy,vSurface.xy);
  if(leaf.a<.32)discard;
  vec3 n=normalize(vNorm);
  float d=distance(cameraPosition,vWorld);
  float mask=d<83.?mix(getShadowMask(),1.,smoothstep(42.,82.,d)):1.;
  float sun=.17+.68*max(dot(n,uSun),0.);
  float back=pow(max(0.,dot(normalize(vWorld-cameraPosition),uSun)),3.);
  vec3 light=uShade*(.94+.22*n.y)+uDay*vec3(.21,.156,.086);
  light+=mask*(uLight*sun+vec3(.37,.32,.13)*back*uDay);
  vec3 lit=vColor*(.34+.95*leaf.r/sqrt(leaf.a))*light;
  if(uDay<.98&&vWorld.y<12.){
    vec3 spill=texture2D(uLighting,(vWorld.xz+vec2(656.,640.))/1280.).rgb;
    lit+=vColor*spill*(1.-uDay)*.45;
  }
  gl_FragColor=vec4(air(lit,vWorld),1.);
}`
// Shallow window recesses. Shift the merchandise with the eye, but keep
// the frame still. At a grazing angle the street reflection takes over.
const showcaseFragment=localSurface+`
uniform sampler2D uCases;
void main(){
  vec3 N=normalize(vNorm),V=normalize(cameraPosition-vWorld);
  float facing=max(.001,dot(N,V));
  vec2 pane=fract(vSurface.xy);
  vec2 slope=vec2(dot(V,vec3(N.z,0.,-N.x)),-V.y)/max(.4,facing);
  vec2 back=(pane-.5)*vec2(.86,.91)+.5-vec2(.062,.076)*slope;
  vec2 uv=(floor(vSurface.xy)+clamp(back,.01,.99))*.25;
  vec3 shop=texture2D(uCases,uv).rgb;
  vec2 edge=min(back,1.-back);
  float rim=smoothstep(-.04,.062,min(edge.x,edge.y));
  vec3 room=shop*(.55+.45*rim)*mix(vec3(.94,.82,.71),vec3(.76,.756,.77),uDay);
  vec3 R=reflect(-V,N);
  vec3 street=exposed(texture2D(uStreet,directionUV(R)+vec2(.194,0.)).rgb*.8);
  vec3 reflected=mix(street,skyColor(R),smoothstep(.24,.57,R.y))*(.21+.79*uDay);
  float fres=pow(1.-clamp(facing,0.,1.),3.);
  vec3 lit=mix(room,reflected,.114+.123*uDay+.566*fres);
  lit+=pow(max(0.,dot(R,uSun)),126.)*uLight*.31;
  gl_FragColor=vec4(air(lit,vWorld),1.);
}`
const gardenFragment=localSurface+`
uniform sampler2D uAO;
uniform float uReflectPass;
void main(){
  if(uReflectPass>1.5)discard;
  vec2 p=vWorld.xz,uv=vSurface.xy;
  float shine=0.;
  vec3 col=vColor;
`+gardenSurface+`
  float dist=distance(cameraPosition,vWorld);
  float mask=dist<83.?mix(getShadowMask(),1.,smoothstep(48.,82.,dist)):1.;
  vec3 lit=col*(uShade*1.07+vec3(.069,.036,.015)*uDay+uLight*(max(0.,uSun.y)*mask+.045));
  vec3 lamps=texture2D(uLighting,(p+vec2(656.,640.))/1280.).rgb;
  lit+=lamps*(1.-uDay)*(col*.68+.071);
  vec3 viewDir=normalize(cameraPosition-vWorld);
  lit+=shine*uHorizon*pow(1.-clamp(viewDir.y,0.,1.),3.)*.45;
  gl_FragColor=vec4(air(lit,vWorld),1.);
}`
const fragment=`
#include <common>
#include <packing>
#include <shadowmap_pars_fragment>
uniform bool receiveShadow;
#include <shadowmask_pars_fragment>
`+common+`
uniform sampler2D uLetters,uAO,uLighting,uPerson,uJacket,uAsphalt,uAsphaltN,uStucco,uSand,uBark;
uniform vec4 uCar,uCafe,uOverlook;
uniform float uReflectPass,uWet,uWind;
uniform mat4 uWetView;
uniform sampler2D uWetMap;
uniform float uBrake;
varying vec3 vColor,vWorld,vNorm,vSurface;
void main(){
  if(uReflectPass>.5&&vWorld.y<(uReflectPass>1.5?4.186:0.))discard;
  vec3 N=normalize(vNorm)*(gl_FrontFacing?1.:-1.);
  vec3 V=normalize(cameraPosition-vWorld);
  vec3 R=reflect(-V,N);
  float dist=length(cameraPosition-vWorld);
  float fres=pow(1.-clamp(dot(N,V),0.,1.),3.);
  vec2 p=vWorld.xz;
  vec2 uv=vSurface.xy;
  int k=int(vSurface.z+.5);
  vec3 col=vColor;
  vec3 emit=vec3(0.);
  float glass=0.,shine=0.;
  float nl=dot(N,uSun);
  float sun=max(0.,nl);
  float sh=1.;
  if(dist<85.&&nl>0.)sh=mix(getShadowMask(),1.,smoothstep(49.,82.,dist));
  float night=1.-uDay;
  // Unpainted surfaces (lawns, roofs, painted trim) still carry fine material
  // grain so large flat planes never read as a single dead colour.
  if(k==0){
    vec2 g=abs(N.y)>.68?p:(abs(N.x)>abs(N.z)?vWorld.zy:vWorld.xy);
    float grain=texture2D(uNoise,g*.63).r-.5;
    float broad=texture2D(uNoise,g*.084).b-.5;
    float grass=smoothstep(.015,.11,col.g-col.r)*smoothstep(.01,.08,col.g-col.b)*smoothstep(.12,.3,N.y);
    col*=1.+.11*broad+.085*grain*(1.+grass);
    if(grass>.2){
      float blade=texture2D(uNoise,g*3.17).g;
      col*=1.+grass*.14*(blade-.5);
      col+=grass*smoothstep(.84,.96,texture2D(uNoise,g*1.31).r)*vec3(.13,.1,.02);
    }
  }
  if(k==39){
`+jetSurface+`
  }else if(k==34){
    // Weathered limestone setts. Filter the joints over the footprint of
    // the whole pixel to keep the lanes steady towards the horizon.
    vec2 grid=p*vec2(1.81,2.77);
    vec2 fw=max(fwidth(grid),vec2(.0001));
    float fade=1.-smoothstep(.26,.86,max(fw.x,fw.y));
    vec3 surface=texture2D(uNoise,p*.49).rgb;
    grid+=(surface.gb-.5)*.032;
    grid.x+=.5*mod(floor(grid.y),2.);
    vec2 st=fract(grid);
    vec2 edges=min(st,1.-st);
    vec2 joints=1.-smoothstep(vec2(.003),vec2(.015,.021)+fw*.64,edges);
    float seam=max(joints.x,joints.y);
    float block=texture2D(uNoise,(floor(grid)+.5)/61.).g;
    float base=texture2D(uStucco,p*.28).g;
    vec2 bevel=(1.-smoothstep(vec2(.019),vec2(.039,.052)+fw,edges))*sign(.5-st);
    col*=.835+.174*base+.095*surface.r+.117*surface.b;
    col*=1.+fade*(.143*(block-.5)-.28*seam+.065*dot(bevel,uSun.xz));
    col*=texture2D(uAO,p/2048.+.5).r*(1.-.136*uRain);
    shine=.028+uRain*(.12+surface.b*.32);
  }else if(k==35){
    // Curved clay pantiles follow the pitch of each roof face.
    vec2 across=normalize(vec2(N.z,-N.x));
    vec2 grid=vec2(dot(p,across)*4.41,vWorld.y*5.34);
    vec2 fw=fwidth(grid);
    float fade=1.-smoothstep(.23,.89,max(fw.x,fw.y));
    vec2 st=fract(grid);
    float roll=sin(st.x*tau6);
    float joint=1.-smoothstep(.022,.095+fw.y,st.y);
    float patina=texture2D(uNoise,p*.145).b;
    float clay=texture2D(uNoise,(floor(grid)+.5)*.064).g;
    col*=.876+patina*.22+fade*(.19*(clay-.5)+.113*roll-.2*joint+.055*st.y);
    sun=max(0.,dot(normalize(N+.27*fade*roll*vec3(across.x,0.,across.y)),uSun));
    shine=.016+.09*uRain;
  }else if(k==36||k==40){
    // Each water disc uses its own centre for the travelling ripples.
    vec2 delta=k==40?uv:p-vec2(500.,-31.);
    float r=length(delta);
    vec2 ripple=texture2D(uNoise,p*.3+uTime*vec2(.052,-.026)).gb-.5;
    float wave=sin(29.*r-5.3*uTime+ripple.x*7.);
    col*=.98+.15*wave+ .34*ripple.y;
    if(k==40){
      float spray=1.-smoothstep(.03,.61,abs(r-2.28+.09*ripple.x));
      col+=vec3(.25,.34,.33)*spray*(.7+.3*wave);
      col*=1.-.24*smoothstep(5.8,6.6,r);
    }
    col+=vec3(.11,.18,.16)*smoothstep(.7,1.,wave);
    emit+=vec3(.016,.143,.165)*night;
    N=normalize(N+vec3(ripple.x,0.,ripple.y)*.45);
    R=reflect(-V,N);
    shine=.42;
  }else if(k==33){
    vec2 grid=p*vec2(1.6,2.55);
    grid.x+=.5*mod(floor(grid.y),2.);
    vec2 edge=.5-abs(fract(grid)-.5);
    float grout=1.-smoothstep(.007,.028+dist*.001,min(edge.x,edge.y));
    float stone=texture2D(uNoise,floor(grid)*.058).b;
    col*=.78+stone*.31+.12*texture2D(uNoise,p*.52).r-.29*grout;
  }else if(k==32){
    float r=length(p+vec2(194.25,461.7));
    float waves=sin(r*37.-uTime*5.+texture2D(uNoise,p*.85).r*4.);
    col*=.88+.15*waves;
    col+=vec3(.11,.18,.19)*pow(max(0.,waves),6.);
    emit+=vec3(.024,.121,.136)*night;
  }else if(k==31){
    // Grain runs along each cedar board, even on the curved apron.
    vec2 d=p-uOverlook.xy,axis=uOverlook.zw;
    vec2 wood=vec2(dot(d,axis),dot(d,vec2(-axis.y,axis.x)));
    vec3 warp=texture2D(uNoise,wood*vec2(.47,.087)).rgb;
    vec2 grain=texture2D(uNoise,wood*vec2(1.48,.105)+warp.bb*.057).rg;
    col*=.764+.193*warp.b+.063*warp.r+.152*grain.y+.069*grain.x;
    col*=1.-uRain*.237;
    float rim=min(abs(abs(wood.y)-4.86),abs(wood.x-15.32));
    float glow=1./(1.+rim*rim*2.7);
    emit+=glow*night*vec3(.317,.155,.05);
    shine=.081+.39*uRain;
  }else if(k==30){
    // Honed limestone. Project onto the slab in metres so its narrow
    // front edge keeps the same aggregate scale as the horizontal face.
    vec2 st=abs(N.y)>.68?p:(abs(N.x)>abs(N.z)?vWorld.yz:vWorld.xy);
    vec3 chips=texture2D(uNoise,st*1.173).rgb;
    vec3 vein=texture2D(uNoise,st*vec2(.17,.359)+.016*chips.bg).rgb;
    float ridge=1.-smoothstep(.0,.038,abs(vein.b+.026*chips.g-.52));
    col*=.816+.096*chips.r+.231*vein.b+.093*chips.g;
    col*=1.-.097*ridge-.193*smoothstep(.76,.963,chips.g);
    col+=.081*smoothstep(.783,.95,chips.r);
    shine=.074;
  }else if(k==29){
    // Glazed cement tiles with a pinwheel of small contrasting inlays.
    vec2 grid=(vWorld.xz-uCafe.xy)*3.125;
    vec2 cell=abs(fract(grid)-.5);
    vec2 grain=texture2D(uNoise,p*.49).rg;
    float fleck=texture2D(uStucco,p*.431).r;
    float edge=max(cell.x,cell.y),corner=cell.x+cell.y;
    float aa=min(.111,fwidth(corner));
    float chip=smoothstep(.808-aa,.808+aa,corner);
    col=mix(col,vec3(.118,.279,.268),chip);
    col*=.724+.263*fleck+.079*grain.g+.063*hash(floor(grid));
    col=mix(col,vec3(.435,.326,.219),smoothstep(.485-aa*.45,.491+aa*.45,edge)*.87);
    shine=.133;
  }else if(k==27){
    float along=length(vWorld.xy-vec2(83.,26.5));
    float wave=.87+.13*sin(along*.74-uTime*1.83);
    emit+=col*smoothstep(.0,.69,night)*wave*1.94;
  }else if(k==26){
    col*=.94+.08*texture2D(uNoise,p*.143).r;
    emit+=col*vec3(.439,.31,.16)*uDay*max(0.,-nl);
  }else if(k==25){
    sun=abs(nl)*.73+.199;
    if(dist<50.&&nl<=0.)sh=getShadowMask();
    float through=pow(max(0.,dot(-V,uSun)),3.)*uDay;
    col*=.81+.22*uv.x+.14*texture2D(uNoise,p*.9).r;
    emit+=col*vec3(1.16,.928,.244)*(.146+.79*through)*uDay*sh;
  }else if(k==1||k==2||k==3||k==15){
    col*=texture2D(uAO,p/2048.+.5).r;
    vec3 n=texture2D(uNoise,p*.143).rgb;
    float dirt=texture2D(uNoise,p*.026).b-.5;
    col*=1.+(n.r-.5)*.24+(n.g-.5)*.068+(n.b-.5)*.064+dirt*.145;
    if(k==1){
      vec2 uvRoad=p/4.04;
      vec3 road=texture2D(uAsphalt,uvRoad).rgb;
      vec3 norm=texture2D(uAsphaltN,uvRoad).rgb*2.-1.;
      float macro=texture2D(uNoise,p*.0073).b;
      float shade=dot(road,vec3(.24,.57,.19));
      float gravel=dot(norm.xy,uSun.xz);
      float different=smoothstep(.45,.86,macro);
      float worn=1.-smoothstep(.48,1.,abs(abs(mod(p.x+40.,80.)-40.)-2.1));
      float grit=texture2D(uNoise,p*.086).r-.5;
      float asphalt=clamp(.244+(shade-.44)*.98+gravel*.11+dirt*.133+different*.034+grit*.073,.076,.523);
      col=vec3(.978,.992,1.02)*asphalt*(1.-.094*worn)*(1.-.26*uRain);
      N=normalize(N+vec3(norm.x,0.,norm.y)*.17);
      R=reflect(-V,N);
      if(abs(p.x)<6.01&&p.y>38.&&p.y<359.){
        float edge=abs(p.x)-5.598;
        float gully=smoothstep(.0,.026,edge);
        float joint=1.-smoothstep(.0,.014,abs(fract(p.y*.351)-.5));
        col=mix(col,vec3(.39,.375,.34)*(1.+gravel*.33+grit*.38+dirt*.4)*(1.-.24*joint),gully);
        col*=1.-.369*smoothstep(.22,.401,edge);
      }
      float slick=smoothstep(.28,.65,macro+gravel*.049);
      shine=.034+.064*slick+uRain*(.13+.53*slick);

    }else if(k==2||k==15){
      vec2 tile=k==2?p*.73:p*vec2(1.7,3.4);
      if(k==15)tile.x+=.5*mod(floor(tile.y),2.);
      vec2 fw=max(fwidth(tile),vec2(.0001));
      vec2 edge=min(fract(tile),1.-fract(tile));
      vec2 grout=1.-smoothstep(vec2(.002),.008+fw,edge);
      col*=1.-.26*max(grout.x,grout.y)*(1.-smoothstep(.01,.12,max(fw.x,fw.y)));
      col*=.978+.044*hash(floor(tile));
      shine=.2*uRain;
    }else{
      // Layered meadow: broad sun-bleached drifts, fine blade noise and
      // clustered wildflower colour near the viewer.
      float d1=texture2D(uNoise,p*.051).b-.5;
      float d2=texture2D(uNoise,p*.021+vec2(.31,.17)).b-.5;
      float d3=texture2D(uNoise,p*.187).g-.5;
      col*=1.+.3*d1+.26*d2+.14*d3;
      col=mix(col,col*vec3(1.15,1.03,.73),smoothstep(-.02,.3,d1+d2*.5)*.5);
      col=mix(col,col*vec3(.84,1.03,.96),smoothstep(.04,.3,-d1-d2*.4)*.55);
      // Broad woodland and meadow patches read across the far hillsides.
      float wood=texture2D(uNoise,p*.0064+vec2(.43,.21)).b;
      col=mix(col,col*vec3(.74,.88,.78),smoothstep(.47,.66,wood)*.62);
      float meadow=texture2D(uNoise,p*.0107+vec2(.71,.13)).b;
      col=mix(col,col*vec3(1.17,1.06,.8),smoothstep(.55,.73,meadow)*.48);
      float speck=texture2D(uNoise,p*2.3).r;
      col+=smoothstep(130.,30.,dist)*smoothstep(.86,.97,speck)*smoothstep(.0,.18,d1)*vec3(.2,.12,.04);
      col*=.78+.24*smoothstep(-.1,.71,vWorld.y);
      // Cliff faces reveal banded rock, and the high peaks carry snow.
      float slope=1.-N.y;
      float ledge=texture2D(uNoise,p*.071+vec2(.03,.11)).r-.5;
      float rockAmt=smoothstep(.13,.42,slope+ledge*.16);
      if(rockAmt>.002){
        float strata=texture2D(uNoise,vec2(p.x*.031+p.y*.017,vWorld.y*.19)).b;
        vec3 rock=mix(vec3(.33,.295,.255),vec3(.67,.61,.52),strata)*(1.+dirt*.42);
        rock*=1.+.22*texture2D(uNoise,p*.33).g;
        col=mix(col,rock,rockAmt*.84);
      }
      float high=smoothstep(96.,178.,vWorld.y+(d2+d1)*34.);
      if(high>.002){
        float snowAmt=high*smoothstep(.26,-.05,slope-.08*speck)*smoothstep(.33,.6,texture2D(uNoise,p*.014+vec2(.6,.2)).b+.16*d2);
        vec3 snow=vec3(.88,.93,.99)*(.8+.2*max(0.,dot(N,uSun)))*(.93+.07*texture2D(uNoise,p*.33).g);
        col=mix(col,snow,snowAmt*.92);
      }
      if(vWorld.y<4.2&&dist<175.){
        float beach=smoothstep(14.,21.,p.x)*smoothstep(41.,60.,p.y)*(1.-smoothstep(380.,404.,p.y));
        vec3 sand=texture2D(uSand,p*.286).rgb;
        sand=sand*.779+vec3(.264,.217,.151);
        float dry=smoothstep(.028,.739,vWorld.y+dirt*.226);
        vec2 dune=texture2D(uNoise,p*.036+vec2(.33,.04)).gb;
        float ripple=sin(p.x*9.1+p.y*1.41+6.*dune.x+dirt*9.)*.021*dry;
        sand*=(.766+.27*dry)*(1.+ripple+dirt*.3);
        float fade=beach*(1.-smoothstep(105.,175.,dist));
        col=mix(col,sand,fade);
        shine=.29*fade*(1.-dry);
        emit+=vec3(.126,.095,.064)*fade*uDay;
        // Wave run-up on the actual terrain. Vary the wet line with the
        // small swells so foam spills across the otherwise straight seam.
        if(vWorld.y<.46&&fade>.0){
          float tide=waterHeight(p,uWind,uTime);
          vec3 spray=texture2D(uNoise,p*.087+vec2(.015*uTime,.0)).rgb;
          float water=vWorld.y-tide-.069*dune.x;
          float wet=1.-smoothstep(.096,.391,vWorld.y-.054*spray.b);
          float froth=1.-smoothstep(.002,.047+.106*spray.g,water);
          vec3 sheen=mix(vec3(.219,.323,.282),vec3(.494,.627,.487),dune.y);
          col=mix(col,sheen,wet*fade*.476);
          col=mix(col,vec3(.944,.98,.963),froth*fade*(.446+.41*spray.g+.16*spray.r));
          shine+=.256*wet;
        }
      }
    }
  }else if(k==4){
`+windowSurface+`
  }else if(k==24){
    // Give each display window depth. The lintel masks the moving parallax
    // shelves, blinds, shop lights and back panels behind the glass.
    float facing=max(.29,dot(V,N));
    vec2 shift=vec2(dot(V,vec3(N.z,0.,-N.x))*.44,V.y*.32)/facing;
    vec2 back=uv-shift;
    vec2 cell=fract(back);
    float seed=hash(floor(back)+floor(vWorld.xz*N.xz));
    vec3 wall=mix(vec3(.149,.238,.287),vec3(.39,.298,.25),seed)*(.74+.26*cell.y);
    float shelves=step(.49,seed)*step(.89,fract(back.y*5.))*step(.08,cell.x)*step(cell.x,.92);
    vec3 shop=wall+shelves*.11;
    shop+=vec3(.31,.22,.11)*step(.938,cell.y)*step(.22,cell.x)*step(cell.x,.78);
    shop*=.61+.39*smoothstep(0.,.26,uv.y);
    col=mix(col,shop,.76);
    glass=.75;
    emit+=shop*.88*night;
  }else if(k==5){glass=1.;}
  else if(k==6){emit=col*(night*.92+.28);}
  else if(k==7){shine=.92;}
  else if(k==8){
    vec2 t=uv*vec2(10.,6.);
    t.x+=mod(floor(t.y),2.)*.5;
    vec2 q=fract(t)-.5;
    q.x*=sign(sin(1.+floor(t.y)*4.+floor(t.x)*8.));
    float leaf=0.;
    for(int j=0;j<4;j++){
      float a=float(j)*.82-.97;
      vec2 f=mat2(cos(a),-sin(a),sin(a),cos(a))*(q+vec2(.12,.07));
      leaf=max(leaf,1.-smoothstep(.048,.065,length(vec2(f.x,(f.y-.135)*.35))));
    }
    col=mix(col,vec3(1.,.87,.57),leaf*.88);
  }else if(k==9||k==16||k==17){
    vec2 v=abs(N.y)>.68?p:(abs(N.x)>abs(N.z)?vWorld.zy:vWorld.xy);
    col*=.9+.2*texture2D(uNoise,v*.23).r;
    if(k==9){
      vec2 grain=texture2D(uNoise,v*vec2(.112,.462)).gb;
      col*=.881+.092*grain.x+.138*grain.y;
      if(abs(N.y)>.68){
        float t=p.x*3.15,seam=min(fract(t),1.-fract(t)),board=floor(t);
        col*=.8+.2*smoothstep(.0,.05,seam);
        col*=.89+.22*fract(sin(board*12.9898)*43758.5453);
        float butt=fract(p.y*.19+board*.37);
        col*=.87+.13*smoothstep(.0,.028,min(butt,1.-butt));
      }
    }
    if(k==16)col=mix(col,texture2D(uBark,vec2(uv.x,uv.y*6.41)).rgb,.85);
    if(k==17||k==16)col*=.69+.38*texture2D(uStucco,v*.37).rgb;
  }else if(k==10){
    if(texture2D(uLetters,uv).a<.45)discard;
    emit=col*(.24+.61*night);
  }else if(k==11){sun=.27+.73*abs(nl);}
  else if(k==12){emit=col*(.23+night*1.12);}
  else if(k==13){
    vec2 weather=texture2D(uNoise,p*.094).rg;
    float grains=texture2D(uAsphalt,p*.2475).g;
    float chips=1.-smoothstep(.113,.279,weather.x*.66+weather.y*.34);
    col=mix(col,vec3(.241,.236,.214),chips*.903+.279*uRain);
    col*=.757+grains*.406+weather.x*.113;
    emit=col*.085;
  }
  else if(k==14){glass=1.;shine=.7;}
  else if(k==18){emit=col*1.1;}
  else if(k==19){
    vec3 albedo=texture2D(uPerson,uv).rgb;
    col=albedo*col*1.08;
    col+=.038*max(dot(-N,uSun),0.)*vec3(1.,.51,.34);
    shine=.06;
  }else if(k==23){
    vec3 detail=texture2D(uPerson,uv).rgb;
    col*=.55+detail*.98;
    shine=.09;
  }else if(k>=20&&k<=22){
    if(k==21){
      vec2 t=(uv-vec2(.5,.53))*vec2(4.,1.62)+.5;
      if(t.x>0.&&t.x<1.&&t.y>0.&&t.y<1.){
        vec4 logo=texture2D(uJacket,t);
        col=mix(col,logo.rgb,logo.a);
      }
    }
    col*=.931+.124*texture2D(uNoise,uv*vec2(1.46,1.14)).r;
    col+=.036*fres;
  }
  float bounce=max(0.,-N.y);
  vec3 ambient=uShade*(.886+.184*N.y+.067*N.x);
  ambient+=uDay*vec3(.146,.077,.032)*(.47+bounce);
  if(k==6||k==10||k==12)ambient*=.92;
  vec3 lit=col*(ambient+uLight*(sun*sh+.045));
  if(k==19||k==23){
    // Warm light bounced from the promenade keeps backlit faces legible.
    float fill=(1.-sun*sh)*uDay*(1.-uRain*.54);
    lit+=col*vec3(.278,.217,.168)*fill;
    lit+=vec3(.061,.046,.039)*fill*(k==19?1.:.43)*(.57+.43*fres);
  }
  vec3 ref=vec3(0.);
  if(glass>0.||shine>0.){
    float line=.07+.17*texture2D(uNoise,vec2(atan(R.x,R.z)*.35,.2)).g;
    vec2 polar=directionUV(R);
    vec3 street=exposed(texture2D(uStreet,polar+vec2(.194,0.)).rgb*.746);
    ref=mix(street,skyColor(R),smoothstep(line+.05,line+.25,R.y))*(.16+.84*uDay);
    if(k==4||k==5||k==24)ref=mix(ref,street*(.23+.82*uDay),.47);

    float spec=pow(max(0.,dot(R,uSun)),108.)*sh;
    lit+=shine*(ref*(.073+.38*fres)+spec*.85*uLight);
    lit=mix(lit,ref*(.693+.289*fres),glass*(.53+.395*fres));
    lit+=spec*.6*glass*uLight;
  }
  if(uWet>.5&&(k==1||k==2||k==13)&&vWorld.y>3.97&&vWorld.y<4.181&&N.y>.79){
    vec4 projected=uWetView*vec4(vWorld,1.);
    vec2 sampleAt=projected.xy/projected.w*.5+.5;
    float edge=min(min(sampleAt.x,1.-sampleAt.x),min(sampleAt.y,1.-sampleAt.y));
    vec3 surface=texture2D(uNoise,p*.072).rgb;
    float dampness=texture2D(uNoise,p*.0131).b;
    float pool=smoothstep(.467,.64,dampness+.17*(surface.b-.479)+.071*surface.g);
    float shimmer=sin(uTime*6.+p.y*4.3+surface.g*6.28);
    float blur=.002+(.011-.008*pool)*min(dist*.134,1.);
    sampleAt+=vec2((surface.g-.51)*blur,(surface.r-.5+shimmer*.173)*blur*2.7);
    vec3 reflected=texture2D(uWetMap,sampleAt).rgb*.47;
    reflected+=texture2D(uWetMap,sampleAt+vec2(.0,blur)).rgb*.265;
    reflected+=texture2D(uWetMap,sampleAt-vec2(.0,blur)).rgb*.265;
    float gloss=(.08+.194*fres+pool*.341)*smoothstep(.005,.051,edge)*step(0.,projected.w);
    lit=mix(lit,reflected,gloss*(k==13?.549:1.)*(1.-smoothstep(42.,110.,dist)));
  }
  if(night>.01||uRain>.01){
    vec2 lcoord=(p+vec2(656.,640.))/1280.;
    if(min(lcoord.x,lcoord.y)>.0&&max(lcoord.x,lcoord.y)<1.){
      vec4 patchLight=texture2D(uLighting,lcoord);
      vec3 pools=patchLight.rgb;
      float att=1.-smoothstep(3.,11.,abs(vWorld.y-patchLight.a*255.));
      lit+=night*pools*att*(col*.59+vec3(.064))*(.93+.18*N.y);
      if(k==1||k==2)lit+=pools*att*uRain*(.088+.116*night)*(.52+texture2D(uNoise,p*.07).b);
    }
    vec2 delta=p-uCar.xy;
    float forward=dot(delta,-uCar.zw),side=abs(dot(delta,vec2(uCar.w,-uCar.z)));
    if(forward>1.91){
      float beam=(1.-smoothstep(.42+forward*.101,1.04+forward*.286,abs(side-.68)))*(1.-smoothstep(4.,38.,forward));
      lit+=beam*min(col*.74+vec3(.13,.12,.086),vec3(.47,.46,.39))*min(1.,night+.42*uRain)*smoothstep(1.95,3.8,forward);
    }else if(forward< -2.05){
      float brake=(1.-smoothstep(2.2,5.6,-forward))*(1.-smoothstep(.16,1.81,abs(side-.75)));
      lit+=brake*vec3(.53,.028,.007)*(.31+uBrake)*smoothstep(2.15,2.77,-forward);
    }
  }
  // The pendant lights share a row over the counter. Limit their falloff
  // to the actual room so no light leaks upstairs or into the next shop.
  vec2 cafe=p-uCafe.xy;
  if(cafe.x<.15&&cafe.x>-uCafe.z&&abs(cafe.y)<uCafe.w&&vWorld.y<7.64){
    float depth=-cafe.x;
    vec3 local=vec3(depth-4.687,vWorld.y-6.72,mod(cafe.y+.648,1.296)-.648);
    float spot=1./(.82+dot(local,local)*.733);
    float rim=1.-smoothstep(.08,1.12,abs(depth-6.259));
    float wall=smoothstep(5.4,7.41,abs(cafe.y));
    float spill=.19+.456*spot+.245*rim+.26*wall;
    lit+=col*vec3(1.,.674,.349)*spill*smoothstep(-.15,.84,depth);
    if(k==30&&N.y>.8){
      // Intersect the reflected view with the row of pendant shades.
      vec2 lamp=cafe+R.xz*(6.72-vWorld.y)/max(.16,R.y);
      lamp=vec2(lamp.x+4.687,mod(lamp.y+.648,1.296)-.648);
      float glow=1./(1.+23.*dot(lamp,lamp));
      lit+=vec3(.269,.181,.085)*glow*smoothstep(.16,.33,R.y);
    }
    if(k==29)lit+=vec3(.106,.061,.027)*smoothstep(.81,1.,abs(R.x))*fres;
  }
  if(k!=12&&k!=10&&k!=18){
    float lum=dot(lit,vec3(.26,.64,.1));
    lit=mix(lit,vec3(lum)*vec3(1.045,1.,.949),.118);
  }
  lit+=emit;
  gl_FragColor=vec4(air(lit,vWorld),1.);
}`
const skyFrag=common+`
varying vec3 vRay;
void main(){
  vec3 ray=normalize(vRay);
  vec3 sky=skyColor(ray);
  if(ray.y>.001){
    vec2 drift=vec2(uTime*.0036,.0015);
    // High cirrus veils drift across the dome in spherical coordinates so
    // the pattern stays smooth right down to the horizon.
    vec2 sph=vec2(atan(ray.x,ray.z),asin(clamp(ray.y,0.,1.)));
    vec2 cu=mat2(.88,-.47,.47,.88)*sph*vec2(1.5,4.6)+drift*.16+vec2(.3,.2);
    vec2 cu2=mat2(.62,.78,-.78,.62)*sph*vec2(2.6,3.4)+drift*.22+vec2(.61,.27);
    float wisp=texture2D(uNoise,cu*.33).b*.54+texture2D(uNoise,cu*.71+.31).b*.28+texture2D(uNoise,cu2*.37).b*.18;
    float cirrus=smoothstep(.54,.74,wisp)*smoothstep(.03,.26,ray.y);
    vec2 cs=ray.xz/(ray.y+.14);
    float sunDot=max(dot(ray,uSun),0.);
    vec3 bright=vec3(.98,.99,1.)*mix(.4,1.,uDay);
    bright=mix(bright,vec3(1.,.72,.45)*mix(.5,1.02,uDay),uDusk*.82);
    // Towering cumulus: three soft fbm octaves with sun-facing rims and a
    // cooler shaded base.
    vec2 cv=cs*.068+drift+vec2(.29,.42);
    float b1=texture2D(uNoise,cv*.72).b;
    float b2=texture2D(uNoise,cv*1.86+.13).b;
    float b3=texture2D(uNoise,cv*4.3+.47).b;
    float n=b1*.54+b2*.3+b3*.16;
    float cover=.545-uRain*.2-uMist*.025;
    float cloud=smoothstep(cover,cover+.135,n)*smoothstep(.012,.1,ray.y);
    vec3 shadow=mix(uHorizon*vec3(.56,.64,.8),uSky*.88,.5)*mix(.4,.95,uDay);
    shadow=mix(shadow,vec3(.42,.35,.42),uDusk*.55);
    vec3 tint=mix(shadow,bright,.4+cirrus*.2);
    float edge=smoothstep(0.,.26,cloud);
    if(cloud>.002){
      float toward=texture2D(uNoise,cv*.72+uSun.xz*.028).b*.62+texture2D(uNoise,cv*1.86+.13+uSun.xz*.052).b*.38;
      float lit=clamp(.5+(n-toward)*5.4+(b2-.52)*.3+.12*edge,0.,1.);
      tint=mix(shadow,bright,lit);
      tint+=vec3(1.,.8,.52)*pow(sunDot,10.)*(.35+.5*uDusk)*uDay*lit;
      float opacity=cloud*(.56+.34*cloud)*(.66+.28*uRain+.18*(1.-uDay));
      sky=mix(sky,tint,opacity);
    }
    sky=mix(sky,bright,cirrus*(1.-cloud*.7)*.16);
    vec2 star=vec2(atan(ray.x,ray.z),asin(ray.y))*260.;
    float twinkle=.72+.28*sin(uTime*2.3+hash(floor(star))*40.);
    sky+=step(.9972,hash(floor(star)))*(1.-smoothstep(.0,.23,length(fract(star)-.5)))*(1.-uDay)*(1.-uRain)*twinkle*.72;
  }
  gl_FragColor=vec4(sky,1.);
}`
const waterFrag=common+`
uniform sampler2D uReflection;
uniform vec4 uSwimmer;
uniform float uMirror,uWind;
uniform mat4 uReflectView;
varying vec3 vWorld;
void main(){
  vec3 ray=normalize(vWorld-cameraPosition);
  vec2 p=vWorld.xz;
  float d=distance(vWorld,cameraPosition);
  mat2 rotate=mat2(.842,.54,-.54,.842);
  vec2 slope=rotate*p;
  float flow=(.71+.27*uWind)*uTime;
  vec2 swellNoise=texture2D(uNoise,p*.019+vec2(flow*.004,-flow*.002)).gb;
  vec2 uv0=p*vec2(.024,.043)+swellNoise*.034+vec2(flow*.013,-flow*.0029);
  vec2 uv1=slope*vec2(.063,.033)-swellNoise*.042-vec2(flow*.008,flow*.006);
  vec2 wave=vec2(texture2D(uNoise,uv0).g,texture2D(uNoise,uv1).g)-.5;
  float swell=sin(p.x*1.196+p.y*.061+uTime*1.44+swellNoise.y*6.28+slope.x*.058);
  swell*=1.-smoothstep(19.,76.,d);
  float small=texture2D(uNoise,slope*vec2(.149,.221)+wave*.037-uTime*.021).g-.5;
  float ripple=texture2D(uNoise,rotate*slope*vec2(.022,.048)-flow*.009+wave*.02).g;
  float chop=.695+uWind*.415;
  float calm=1.-.492*smoothstep(29.,180.,d);
  vec3 N=normalize(vec3((wave.x*.186+swell*.029+small*.073)*chop*calm,1.,(ripple*.174-.087+wave.y*.169-small*.056)*chop*calm));
  vec2 rel=p-uSwimmer.xy;
  float proximity=length(rel);
  float wake=0.;
  if(proximity<4.){
    vec2 back=vec2(sin(uSwimmer.z),cos(uSwimmer.z));
    float along=dot(back,rel);
    float side=abs(dot(vec2(back.y,-back.x),rel));
    float ring=sin(proximity*13.-uTime*6.+wave.x*.67)*(1.-smoothstep(.19,1.87,proximity));
    float wedge=1.-smoothstep(.026,.38,abs(side-.21*along-.373-wave.x*.216));
    wedge*=smoothstep(-.71,.33,along)*(1.-smoothstep(.43,3.8,along))*uSwimmer.w*.45;
    wake=ring*.28+wedge*(.28+.5*ripple);
    N=normalize(N+vec3(rel.x,0.,rel.y)*wake*.225);
  }
  vec3 R=reflect(ray,N);
  float h=(texture2D(uNoise,p/2112.+.50097656).a-.5)*32.;
  float shallow=smoothstep(-7.,.5,h+ripple*.5);
  vec3 col=mix(vec3(.026,.232,.4),vec3(.062,.63,.59),shallow)*(.274+.743*uDay);
  float sandbar=smoothstep(-2.,.13,h+.262*wave.y+.11*swell);
  col=mix(col,vec3(.4,.8,.72)*(.241+.762*uDay),sandbar*.76);
  float caustic=texture2D(uNoise,p*.33+wave*.045+vec2(flow*.031,-flow*.019)).g;
  col+=vec3(.09,.15,.12)*shallow*smoothstep(.58,.86,caustic)*uDay;
  col=mix(col,skyColor(R),.08+.38*pow(1.-max(0.,-ray.y),5.));
  float crest=sin(p.x*1.2+uTime*1.44+.057*p.y+wave.x*1.817+wave.y+4.*swellNoise.y);
  vec4 projected=uReflectView*vec4(vWorld,1.);
  vec2 tex=projected.xy/projected.w*.5+.5;
  float strength=smoothstep(.005,.046,min(min(tex.x,1.-tex.x),min(tex.y,1.-tex.y)))*step(.0,projected.w);
  tex+=vec2(wave.x*.005,(ripple-.5)*.021)*(.5+uWind);
  vec3 reflection=texture2D(uReflection,tex).rgb;
  float fresnel=pow(1.-clamp(-ray.y,0.,1.),4.);
  col=mix(col,reflection,uMirror*strength*(.1+.44*fresnel)*(.87-.36*shallow));
  vec2 breakUV=p*.109+vec2(flow*.023,0.)+wave*.016;
  float foam=texture2D(uNoise,breakUV).g;
  float depth=vWorld.y-h;
  float flecks=texture2D(uNoise,slope*.211+wave*.012+flow*.019).g;
  float broken=smoothstep(.242,.832,foam*.392+flecks*.347+swellNoise.x*.27+.15*small);
  float spray=smoothstep(.534,1.,crest+small*.479)*smoothstep(-2.01,-.07,h)*(.081+.691*broken);
  float wash=1.-smoothstep(.094,.399,depth+wave.x*.142+swellNoise.x*.085);
  float white=min(.94,(spray+wash*(.653+.295*broken)));
  col=mix(col,vec3(.89,.961,.965)*(.237+.753*uDay),white);
  col+=smoothstep(.63,.91,foam)*smoothstep(.7,.93,ripple)*.21*uDay;
  col+=vec3(.039,.042,.032)*(wave.x+ripple-.5);
  col+=pow(max(dot(R,uSun),0.),373.)*vec3(1.,.844,.621)*uDay*(1.-uRain*.82);
  col+=pow(max(dot(R,uSun),0.),920.)*vec3(1.,.92,.78)*uDay*1.35;
  col+=smoothstep(.88,.96,ripple)*.38*uDay;
  col=mix(col,vec3(.85,.97,1.)*(.225+.775*uDay),max(0.,wake)*(.38+.45*foam));
  if(uRain>.1&&d<42.){
    vec2 drops=p*2.7;
    vec2 grid=floor(drops);
    float time=fract(hash(grid)+uTime*2.7);
    float ring=length(fract(drops)-.5)-time*.41;
    col+=(1.-smoothstep(.017,.07,abs(ring)))*(.17-.17*time)*(.39+.61*uDay);
  }
  gl_FragColor=vec4(air(col,vWorld),1.);
}`
export function createRenderer(canvas,letters){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(58,1,.08,2400)
  const light=new T.DirectionalLight()
  light.castShadow=true;light.shadow.mapSize.set(2048,2048)
  Object.assign(light.shadow.camera,{left:-36,right:36,top:36,bottom:-36,near:1,far:340})
  light.shadow.camera.updateProjectionMatrix()
  light.shadow.bias=-.000068;light.shadow.normalBias=.018
  scene.add(light,light.target)
  const v=()=>({value:new T.Vector3()})
  const map=()=>({value:null})
  const u={uOverlook:{value:new T.Vector4()},uCafe:{value:new T.Vector4()},uWet:{value:0},uWetView:{value:new T.Matrix4()},uWetMap:map(),uPanorama:map(),uStreet:map(),uAsphalt:map(),uAsphaltN:map(),uStucco:map(),uSand:map(),uBark:map(),uCanopy:{value:canopyTexture()},uCases:{value:showcaseTexture()},
    uSwimmer:{value:new T.Vector4(5000,5000,0,0)},uNoise:{value:noiseMap()},uLetters:{value:letters.texture},uAO:{value:null},uPerson:{value:null},uJacket:{value:null},uReflectPass:{value:0},uLighting:{value:null},uCar:{value:new T.Vector4(5000,5000,0,1)},uBrake:{value:0},uTime:{value:0},uDay:{value:1},uDusk:{value:0},uSun:v(),uSky:v(),uHorizon:v(),uShade:v(),uLight:v(),uMist:{value:0},uRain:{value:0},uWind:{value:1}}
  const mat=new T.ShaderMaterial({uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),...u},side:T.DoubleSide,lights:true,vertexShader:vertex,fragmentShader:fragment})
  mat.shadowSide=T.DoubleSide
  function localMaterial(fragmentShader){
    const material=new T.ShaderMaterial({uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),...u},
      side:T.DoubleSide,lights:true,vertexShader:vertex,fragmentShader})
    material.shadowSide=T.DoubleSide
    return material
  }
  const canopyMat=localMaterial(canopyFragment),gardenMat=localMaterial(gardenFragment),showcaseMat=localMaterial(showcaseFragment)
  const windDepth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
  const canopyDepth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:u.uCanopy.value,alphaTest:.32})
  windDepth.onBeforeCompile=canopyDepth.onBeforeCompile=shader=>{
    shader.uniforms.uTime=u.uTime
    shader.uniforms.uWind=u.uWind
    shader.vertexShader=wind+'\nattribute vec3 surface;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      vec4 stem=modelMatrix*vec4(transformed,1.);
      stem.xyz+=sway(stem.xyz,surface);
      vec4 mvPosition=viewMatrix*stem;
      gl_Position=projectionMatrix*mvPosition;`)
  }
  const sky=new T.Mesh(new T.SphereGeometry(1950,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:u,vertexShader:`varying vec3 vRay;void main(){vRay=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:skyFrag}))
  sky.renderOrder=10;sky.frustumCulled=false;scene.add(sky)
  const target=new T.WebGLRenderTarget(576,324,{depthBuffer:true})
  const mirror=camera.clone(),view=new T.Matrix4(),water={...u,uMirror:{value:0},uReflectView:{value:view},uReflection:{value:target.texture}}
  const oldPos=new T.Vector3(5000,0,5000)
  const street=new T.WebGLRenderTarget(640,360,{depthBuffer:true})
  const roadPos=new T.Vector3(5000,0,5000)
  let lastRoad=-1e3
  for(const node of [light,light.target,sky])node.layers.enable(1)
  let lastShadow=-100,shadowWind=-1
  const shadowSun=new T.Vector3(),shadowPos=new T.Vector3(5000,0,5000)
  const right=new T.Vector3(),up=new T.Vector3()
  function updateShadows(time,enhanced){
    const sun=u.uSun.value
    // Reuse the sun map across frames and all auxiliary views. A fast car
    // or a new time of day invalidates it immediately. Round the shadow
    // centre in light space to keep sub-pixel foliage stable while walking.
    const interval=enhanced?.031:.053
    if(time-lastShadow<interval&&shadowWind===u.uWind.value&&shadowPos.distanceToSquared(camera.position)<.72**2&&shadowSun.distanceToSquared(sun)<.00001)return
    lastShadow=time
    shadowWind=u.uWind.value
    shadowPos.copy(camera.position)
    shadowSun.copy(sun)
    const origin=light.target.position.copy(camera.position)
    right.set(sun.z,0,-sun.x).normalize()
    up.crossVectors(sun,right)
    const step=72/light.shadow.mapSize.x
    for(const a of [right,up]){
      const offset=origin.dot(a)
      origin.addScaledVector(a,Math.round(offset/step)*step-offset)
    }
    light.position.copy(origin).addScaledVector(sun,185)
    renderer.shadowMap.needsUpdate=true
  }
  let lastReflection=-1e3
  const sea=new T.Mesh(new T.PlaneGeometry(2,2,152,152).rotateX(-PI/2),new T.ShaderMaterial({
    uniforms:water,vertexShader:seaVertex,fragmentShader:waterFrag
  }))
  sea.frustumCulled=false
  scene.add(sea)
  const paint=paintProbe(renderer,scene,camera,sky,u)
  const render=finish(renderer,scene,camera,u)
  // Rainwater mirrors the playable street at kerb level. A separate low
  // resolution view keeps the ocean at its own elevation across the pier.
  function reflection(buffer,transform,level,streetPass){
    const {x,y,z}=camera.position
    mirror.position.set(x,level*2-y,z)
    mirror.rotation.set(-camera.rotation.x,camera.rotation.y,0,'YXZ')
    mirror.aspect=camera.aspect;mirror.fov=camera.fov+14
    mirror.far=streetPass?147:camera.far
    mirror.updateProjectionMatrix();mirror.updateMatrixWorld()
    transform.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
    mirror.layers.set(streetPass?0:1)
    sea.visible=false;u.uReflectPass.value=streetPass?2:1
    sky.position.copy(mirror.position)
    if(streetPass)sky.scale.setScalar(.061)
    renderer.setRenderTarget(buffer);renderer.render(scene,mirror);renderer.setRenderTarget(null)
    sea.visible=true;u.uReflectPass.value=0;sky.position.copy(camera.position)
    if(streetPass)sky.scale.setScalar(1)
  }
  let lastHour=-1
  function atmosphere(time,hour,weather){
    const sunAngle=(hour-6)*TAU/24,elev=sin(sunAngle),day=smooth(-.21,.26,elev),dusk=smooth(.52,.01,abs(elev))
    const {rain,mist,wind}=weather
    // The weather panel pauses the simulation. Manual adjustments must
    // invalidate both mirrors even if simulation time is standing still.
    if(abs(lastHour-hour)>.003||mist!==u.uMist.value||rain!==u.uRain.value||wind!==u.uWind.value){
      lastReflection=lastRoad=-1e3
    }
    lastHour=hour
    u.uTime.value=time;u.uDay.value=day;u.uDusk.value=dusk;u.uRain.value=rain;u.uMist.value=mist;u.uWind.value=wind
    const east=-cos(sunAngle)
    u.uSun.value.set(.82*east,Math.max(.067,elev),-.614*east-.093).normalize()
    const rgb=(vec,a,b,c)=>{vec.value.set(...a).lerp(new T.Vector3(...b),day).lerp(new T.Vector3(...c),dusk*.82)}
    rgb(u.uSky,[.018,.04,.109],[.058,.412,.79],[.21,.23,.52])
    rgb(u.uHorizon,[.078,.129,.229],[.655,.8,.93],[1.,.655,.392])
    rgb(u.uLight,[.087,.122,.184],[.779,.669,.508],[.793,.388,.166])
    rgb(u.uShade,[.151,.202,.328],[.35,.431,.543],[.412,.365,.475])
    u.uLight.value.multiplyScalar(1-.8*rain)
    u.uSky.value.lerp(new T.Vector3(.47,.56,.63).multiplyScalar(.25+.75*day),rain*.9+mist*.1)
    u.uHorizon.value.multiplyScalar(1-.24*rain)
  }
  function draw(reflect=true,enhanced=true){
    const time=u.uTime.value,rain=u.uRain.value
    sky.position.copy(camera.position)
    const {x,y,z}=camera.position
    const nearWater=x>1||z>415||z<-760||x<-776||abs(z-river(x))<117
    water.uMirror.value=reflect&&nearWater?1:0
    u.uWet.value=0
    const wet=reflect&&rain>.25&&x>-331&&x<19&&z>-127&&z<370&&y>4&&y<18
    const updateRoad=wet&&(time-lastRoad>.068||camera.position.distanceToSquared(roadPos)>5)
    const updateSea=reflect&&nearWater&&(!updateRoad||lastReflection<0)&&(time-lastReflection>.111||camera.position.distanceToSquared(oldPos)>100)
    if(updateSea){
      lastReflection=time;oldPos.copy(camera.position)
      reflection(target,view,0,false)
    }
    if(updateRoad){
      lastRoad=time;roadPos.copy(camera.position)
      u.uWetMap.value=null
      reflection(street,u.uWetView.value,4.074,true)
      u.uWetMap.value=street.texture
    }
    if(!wet)lastRoad=-1e3
    paint.capture(time,reflect&&enhanced,updateSea||updateRoad)
    updateShadows(time,enhanced)
    u.uWet.value=wet?1:0
    render(enhanced)
  }
  return {scene,mat,renderer,camera,atmosphere,draw,u,light,paint,windDepth,canopyMat,canopyDepth,gardenMat,showcaseMat}
}
const abs=Math.abs
