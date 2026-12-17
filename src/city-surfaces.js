// The pedestrian routes and stone borders are cut from one continuous surface.
// Using distance in metres keeps the paths level at every junction.
export const gardenSurface=`
    vec2 local=uv-30., q=abs(local);
    float radius=length(local);
    vec2 corner=q-14.;
    float loop=length(max(corner,vec2(0.)))+min(max(corner.x,corner.y),0.)-8.;
    float path=min(min(q.x,q.y)-3.08,min(radius-10.75,abs(loop)-2.07));
    float aa=clamp(fwidth(path)*.59,.004,.19);
    vec3 grain=texture2D(uNoise,p*.357).rgb;
    float wash=texture2D(uNoise,p*.041).b;
    vec3 lawn=mix(vec3(.197,.359,.147),vec3(.54,.66,.251),.54*wash+.46*grain.b);
    lawn*=.72+.29*grain.g+.23*grain.r+.024*cos(local.x*1.52+local.y*.98);
    lawn+=.123*smoothstep(.72,.97,texture2D(uNoise,p*2.7).g);
    lawn*=.83+.17*smoothstep(.0,.48,path);
    vec3 stone=vec3(.88,.788,.651);
    vec3 blue=vec3(.19,.385,.418);
    float border=abs(path+.247);
    stone=mix(stone,vec3(.708,.528,.394),1.-smoothstep(.115-aa,.115+aa,border));
    stone=mix(stone,blue,1.-smoothstep(.039-aa,.039+aa,border));
    // A wave of blue and ochre ceramic tesserae follows the coping.
    float ring=abs(radius-8.16);
    float a=atan(local.y,local.x);
    float wave=abs(radius-8.16-.185*sin(a*24.));
    float band=1.-smoothstep(.398-aa,.398+aa,ring);
    vec3 mosaic=mix(blue,vec3(.199,.577,.566),.5+.5*cos(a*24.));
    mosaic=mix(mosaic,vec3(.993,.768,.354),1.-smoothstep(.067-aa,.067+aa,wave));
    mosaic=mix(mosaic,vec3(.941,.852,.695),smoothstep(.31-aa,.31+aa,ring));
    stone=mix(stone,mosaic,band);
    // Stagger the warm paving joints. Fade them before they start to alias.
    vec2 tile=local*mix(vec2(1.47,2.38),vec2(10.),step(.5,band));
    vec2 fw=max(fwidth(tile),vec2(.0001));
    tile.x+=.5*mod(floor(tile.y),2.);
    vec2 seam=min(fract(tile),1.-fract(tile));
    vec2 joint=1.-smoothstep(vec2(.003),fw*.55+.013,seam);
    float fade=1.-smoothstep(.21,.62,max(fw.x,fw.y));
    stone*=.783+.24*wash+.135*grain.r+.053*grain.g;
    stone*=1.+fade*(.088*(hash(floor(tile))-.5)-.28*max(joint.x,joint.y));
    float green=smoothstep(-aa,aa,path);
    col=mix(stone,lawn,green)*texture2D(uAO,p/2048.+.5).r;
    shine=(1.-green)*(.027+.23*uRain);
`

export const jetSurface=`
    float t=uv.y*19.-uTime*4.3;
    float droplet=.5+.5*sin(t*4.31+sin(uv.x*6.28+t));
    col=mix(col,vec3(.96,.995,1.),.14+.67*droplet*droplet);
    emit+=col*vec3(.15,.43,.48)*(.41+.58*night);
    shine=.58;
`
