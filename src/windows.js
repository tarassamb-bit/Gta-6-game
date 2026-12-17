// Look through each pane into a shallow virtual room. The ray can reach a
// side wall, floor, ceiling or the back of the room. Curtain folds and shades
// are on a separate plane just behind the glass and stay attached as we pass.
export const windowSurface=`
    vec2 cell=fract(uv);
    vec2 id=floor(uv);
    float seed=hash(id);
    float decor=hash(id.yx+vec2(57.9,871.1));
    float innerEdge=min(min(cell.x,1.-cell.x),min(cell.y,1.-cell.y));
    float af=min(.096,.42*max(fwidth(uv.x),fwidth(uv.y)));
    float edge=smoothstep(.021-af,.043+af,innerEdge);
    float dt=max(.03,dot(V,N));
    vec2 slope=vec2(dot(-V,vec3(N.z,0.,-N.x)),-.686*V.y)/dt;
    vec2 depth=(step(vec2(0.),slope)-cell)/(slope+vec2(.0001));
    depth=abs(depth);
    float back=1.09+decor*.89;
    float travel=min(back,min(depth.x,depth.y));
    vec2 at=clamp(cell+travel*slope,0.,1.);
    float side=1.-step(back,depth.x);
    float roof=step(.992,at.y);
    float floorShade=smoothstep(.005,.18,at.y);
    float pool=1.-smoothstep(.0,.63,length(vec2(at.x-.21-.58*decor,at.y-.74)));
    float vertical=.41+.28*at.y+.38*pool;
    float falloff=(.84+.16*travel/back)*(.68+.32*floorShade);
    float room=(vertical*(1.-side*.23)+roof*.086)*falloff;
    // A pendant near the ceiling and the shadow of a low cabinet.
    vec2 pendant=cell+.476*slope;
    float lamp=1.-smoothstep(.061,.112+af,length((pendant-vec2(.25+.49*decor,.802))*vec2(1.,1.61)));
    lamp*=step(.476,travel);
    room+=lamp*.82;
    room*=1.-.55*step(.23,decor)*(1.-smoothstep(.12,.144,at.y))*(1.-roof);
    // Wooden blinds or a pair of open linen curtains, in front of the room.
    vec2 nearPane=cell+slope*.036;
    float rail=1.-smoothstep(.008,.015+af,abs(cell.y-.777));
    float privacy=step(.685,decor)*smoothstep(.028,.062,nearPane.y-.19-.64*seed);
    float stripes=.5+.5*cos(nearPane.y*112.);
    float folds=.5+.5*cos(nearPane.x*64.);
    float width=.042+.214*fract(decor*4.);
    float cloth=(1.-smoothstep(width-.016,width+.011,min(nearPane.x,1.-nearPane.x)))*step(decor,.685);
    float detail=1.-smoothstep(46.,119.,dist);
    room*=1.-detail*(.19+.27*stripes)*privacy;
    room*=1.-detail*cloth*(.14+.26*folds);
    float frame=edge*(1.-.81*rail*step(.47,seed)*detail);
    vec3 curtain=mix(vec3(.689,.624,.508),vec3(.554,.663,.639),seed);
    // Each pane sits at a slightly different angle and tint, and the upper
    // floors pick up more of the bright sky.
    float paneTone=hash(id+vec2(3.1,7.7));
    float paneAngle=hash(id.yx+vec2(11.3,4.2))-.5;
    vec3 Rwin=reflect(-V,N);
    float skyBand=clamp(Rwin.y*.62+paneAngle*.16+.34,0.,1.);
    vec3 glassCol=col*mix(.49,1.02,seed)*(.45+.72*room);
    glassCol*=.88+.24*paneTone;
    glassCol=mix(glassCol,glassCol*vec3(.74,.91,1.14)+vec3(.17,.25,.34),skyBand*.46);
    // A thin diagonal specular scrub across the lower corner of the glass.
    float scrub=smoothstep(.02,.0,abs(fract(cell.x*.71+cell.y*.83+seed*3.1)-.5)-.055);
    glassCol+=vec3(.34,.42,.5)*scrub*detail*.13*(.4+.6*skyBand);
    glassCol=mix(glassCol,curtain,(.18*privacy+.29*cloth)*detail);
    col=mix(vec3(.134,.174,.194),glassCol,frame);
    glass=frame*(.844-.26*cloth*detail);
    float occupied=smoothstep(.555,.599,seed);
    vec3 bulbs=mix(vec3(1.,.691,.402),vec3(1.,.866,.666),decor);
    if(decor<.133)bulbs=vec3(.62,.799,.966);
    float switching=smoothstep(.024,.55+decor*.411,night);
    emit+=bulbs*frame*room*switching*(.084+occupied*(.509+.65*fract(seed*7.)));
`
