const common = `
uniform float phase,aspect,phone,day,rtl,size,WIDTH,HEIGHT;
mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float ramp(float a,float b){return smoothstep(a,b,phase);}
`
export const vertex =
  common +
  `
uniform sampler2D portraitMap;
attribute vec3 seed,sphere,knot,letters,wave;
varying vec4 tint;
void main(){
 float burst=ramp(.02,1.)-ramp(1.,2.);
 float typeIn=ramp(2.2,2.94), dimension=ramp(3.2,4.),motion=ramp(4.2,5.);
 vec3 p=position;
 p.yz=turn(.45+phase*.82)*p.yz;
 p.xz=turn(.26+phase*1.38)*p.xz;
 p.xy=turn(.68+phase*.42)*p.xy;
 vec3 ball=sphere;
 ball.xz=turn(phase)*ball.xz;
 ball*=.86+.055*sin(ball.y*17.+phase*4.);
 p=mix(p,ball,ramp(.85,1.93));
 p=mix(p,letters,typeIn);
 vec3 sculpture=knot;
 sculpture.yz=turn(phase*.86)*sculpture.yz;
 sculpture.xz=turn(phase*1.32)*sculpture.xz;
 sculpture+=.035*sin(sculpture.yzx*11.+phase*4.);
 p=mix(p,sculpture,dimension);
 vec3 flow=wave;
 flow.xy=turn(-.28)*flow.xy*.85;
 p=mix(p,flow,motion);
 float chaos=burst*1.7+sin(typeIn*3.14159)*.32+sin(dimension*3.14159)*.48+sin(motion*3.14159)*.72;
 p+=(seed-.5)*chaos;
 float reveal=ramp(5.08,6.);
 p.xy*=1.+burst*.52+reveal*.68;
 p.y-=reveal*1.75;
 float depth=clamp(.58+.51*p.z,.12,1.);
 float camera=3.9-.62*dimension+.4*motion;
 float zoom=camera/max(1.6,camera-p.z);
 float scale=mix(min(.435*aspect,.805),min(1.00*aspect,.418-.07*(1.-ramp(0.,1.))*smoothstep(.585,.68,aspect))*(1.-.12*(typeIn-dimension)),phone);
 vec2 center=mix(vec2(.45*rtl,-.025),vec2(0.,-.41+.22*ramp(1.,2.)),phone);
 center*=1.-burst;
 vec2 point=center+p.xy*scale*zoom/vec2(aspect,1.);
 gl_Position=vec4(point,0.,1.);
 float light=.52+.48*cos(atan(position.y,position.x)*3.+position.z*5.+phase*2.);
 float ember=smoothstep(.80,.99,sin(position.z*11.+position.x*3.+phase*2.));
 ember=mix(ember,smoothstep(.87,.99,seed.y),max(burst,typeIn-dimension));
 vec3 ink=mix(vec3(.96,.97,1.),vec3(.045,.055,.08),day);
 vec3 orange=mix(vec3(1.,.34,.06),vec3(.90,.23,.015),day);
 float strength=mix(.23,1.,depth)*(.58+.42*light)*(.55+seed.x*.65);
 strength=mix(strength,.84,typeIn-dimension);
 // Project the photograph onto the undulating surface in camera space.
 float portrait=ramp(1.55,1.95)-ramp(2.12,2.55);
 if(portrait>0.){
   vec2 uv=p.xy*zoom*vec2(.41,.35)+vec2(.51,.62);
   float lum=dot(texture2D(portraitMap,uv).rgb,vec3(.2126,.7152,.0722));
   strength=mix(strength,.025+smoothstep(.08,.91,mix(lum,1.-lum,day)),portrait);
   ember*=1.-portrait*.9;
 }
 tint=vec4(mix(ink,orange,ember),strength*(1.-reveal));
 gl_PointSize=max(1.,size*(1.+portrait*.22)*(.55+.75*depth)*(.7+seed.y*.68)*zoom);
}`
export const fragment = `
varying vec4 tint;
void main(){
 float d=length(gl_PointCoord-.5);
 gl_FragColor=vec4(tint.rgb,tint.a*(1.-smoothstep(.25,.51,d)));
}`
export const background =
  common +
  `
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.00584))));}
float grid(vec2 uv){vec2 g=abs(fract(uv)-.5);return 1.-smoothstep(.01,.042,min(g.x,g.y));}
float livingDither(vec2 p){return step(.81+.13*sin(p.x*6.+phase*2.),hash(floor(p*230.)));}
float liquidLight(vec2 p){return .04/(.04+abs(p.y-.29*sin(p.x*4.+phase*3.)));}
float halftoneWaves(vec2 p){return 1.-smoothstep(.08,.21+.1*sin(p.x*7.+p.y*4.+phase*3.),length(fract(p*62.)-.5));}
float magneticDistortion(vec2 p){return grid(turn(.6/(.14+length(p)) +phase)*p*10.);}
float glassRefraction(vec2 p){float d=length(p);return grid(p*(7.+.95*cos(15.*d+phase*5.)))*.42+.026/(.026+abs(d-.32));}
vec3 chromaticFlow(vec2 p){return vec3(liquidLight(p),liquidLight(p+vec2(.06)),liquidLight(p+vec2(.12)));}
float proceduralGrid(vec2 p){return grid(p*13.);}
vec3 effect(float i,vec2 p){
 if(i<.5)return vec3(livingDither(p)*.35+proceduralGrid(p)*.42);
 if(i<1.5)return vec3(magneticDistortion(p));
 if(i<2.5)return vec3(halftoneWaves(p));
 if(i<3.5)return vec3(proceduralGrid(p));
 if(i<4.5)return vec3(glassRefraction(p));
 if(i<5.5)return chromaticFlow(p);
 return vec3(liquidLight(p));
}
void main(){
 vec2 p=(gl_FragCoord.xy/vec2(WIDTH,HEIGHT)-.5)*vec2(aspect,1.);
 p-=mix(vec2(.22*aspect*rtl,0.),vec2(0.,-.18),phone);
 float f=floor(phase);
 vec3 pattern=mix(effect(f,p),effect(f+1.,p),smoothstep(.10,.98,fract(phase)));
 float mask=1.-smoothstep(.15,.92,length(p));
 vec3 base=mix(vec3(.063,.067,.078),vec3(.957,.961,.969),day);
 gl_FragColor=vec4(base+pattern*mask*.105*(1.-2.*day)+vec3(.047,.013,0.)*mask*mask,1.);
}`
