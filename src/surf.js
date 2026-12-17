// The same travelling swell drives the mesh and the line of wash on the sand.
export const swell=`
float waterHeight(vec2 p,float wind,float time){
  float bend=.82*sin(p.y*.317+p.x*.156+time*.549)+.69*sin(p.y*.612-p.x*.124);
  float surge=.067*sin(1.197*p.x+.041*p.y+time*1.44+bend);
  float crossSea=.038*sin(p.x*.637-p.y*.471+time*1.091-.448*bend);
  float chop=.021*sin(p.x*1.48+p.y*1.091+time*1.772+bend);
  return (surge+crossSea+chop)*(.694+.314*wind);
}`

export const seaVertex=swell+`
varying vec3 vWorld;
uniform float uTime,uWind;
void main(){
  // Concentrate the water grid around the viewer. The outermost rows
  // stretch to the horizon where surface detail is carried by the normals.
  vec2 p=position.xz;
  vec2 offset=p*(58.+p*p*14.+2080.*pow(abs(p),vec2(22.)));
  vec2 loc=cameraPosition.xz+offset;
  float fade=1.-smoothstep(42.,78.,length(offset));
  float y=waterHeight(loc,uWind,uTime)*fade;
  vWorld=vec3(loc.x,y,loc.y);
  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
}`
