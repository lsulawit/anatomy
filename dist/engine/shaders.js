// Analytic GGX stage lighting with source vertex color, diffuse fill, and view-dependent rim light.
// Camera, skin matrices and section planes share one normalized anatomical coordinate space.
export const atlasVS=`#version 300 es
precision highp float;
in vec3 aPosition; in vec3 aNormal; in vec3 aColor; in vec4 aSkin; in float aEntry;
uniform highp sampler2D uTable;
flat out vec4 vBase; flat out vec4 vHighlight; flat out vec4 vFibre; flat out vec3 vPick; flat out float vAlpha;
uniform mat4 uVP; uniform mat4 uBones[16]; uniform vec4 uRot[16];uniform vec2 uFlex; uniform vec3 uPivot[16]; uniform bool uAnimated;
uniform bool uReflection;
out vec3 vWorld; out vec3 vRest; out vec3 vNormal; out vec3 vColor;
void main(){
  int id=int(aEntry+.5);vec4 mod=texelFetch(uTable,ivec2(id,2),0);
  vBase=texelFetch(uTable,ivec2(id,0),0);vHighlight=texelFetch(uTable,ivec2(id,1),0);vFibre=texelFetch(uTable,ivec2(id,3),0);vAlpha=mod.w;
  int pick=id+1;vPick=vec3(float(pick&255),float((pick>>8)&255),float((pick>>16)&255))/255.;
  vec3 p=aPosition,n=aNormal;
  if(uAnimated){
    int i=int(aSkin.x+0.5),j=int(aSkin.y+0.5);float w=aSkin.z/255.;
    p+=n*(.0028*aSkin.w/255.)*(aPosition.x>=0.?uFlex.y:uFlex.x);
    vec4 a=uRot[i],b=uRot[j];if(dot(a,b)<0.)b=-b;
    vec4 q=normalize(mix(a,b,w));vec3 pivot=uPivot[max(i,j)],d=p-pivot;
    vec3 worldPivot=mix((uBones[i]*vec4(pivot,1.)).xyz,(uBones[j]*vec4(pivot,1.)).xyz,w);
    p=worldPivot+d+2.*cross(q.xyz,cross(q.xyz,d)+q.w*d);
    n+=2.*cross(q.xyz,cross(q.xyz,n)+q.w*n);
  }
  p+=mod.xyz;vWorld=p;vRest=aPosition;vNormal=n;vColor=aColor;
  if(uReflection)p.y=-.009-p.y;
  gl_Position=mod.w<=0.?vec4(2.,2.,2.,1.):uVP*vec4(p,1.);
}`;
export const atlasFS=`#version 300 es
precision highp float;
in vec3 vWorld;in vec3 vRest;in vec3 vNormal;in vec3 vColor;
uniform vec3 uEye;flat in vec4 vBase;flat in vec4 vHighlight;flat in vec4 vFibre;flat in vec3 vPick;flat in float vAlpha;
uniform vec4 uClip;
uniform bool uCoach;uniform bool uPicking;uniform bool uReflection;uniform bool uInk;
out vec4 frag;
// Continuous patterns keep garment seams legible at either mesh resolution.
vec3 sportsMaterial(vec3 p) {
 float x=abs(p.x), y=p.y;
 bool arm=x>.112 && y>.41;
 vec3 skin=vec3(.57,.295,.19), navy=vec3(.021,.035,.071), mint=vec3(.43,.82,.64), teal=vec3(.012,.16,.18);
 float hairline=.941+.019*tanh(p.z*40.)+.005*sin(p.x*68.);
 if(y>hairline){
   float locks=.5+.5*sin(790.*p.x+250.*y-170.*p.z+sin(p.x*85.));
   return mix(vec3(.017,.010,.009),vec3(.050,.026,.016),locks);
 }
 if(y<.046)return y<.014?navy:vec3(.76,.79,.70);
 float collar=min(.843,.814+1.1*x);
 if((!arm || y>.735)&&y>.529&&y<collar){
   float stripe=abs(y-(.705+.27*p.x));
   if(stripe<.004 || abs(y-collar)<.003 || (arm&&y<.741))return mint;
   return teal*(.94+.06*cos(360.*p.x));
 }
 if(!arm&&y>.347&&y<=.534)return y>.523 || (x>.088&&x<.091)?teal:navy;
 if(y>.87&&p.z>.022){
   float eyeX=(x-.018)/.009;
   float brow=.936+.002*(1.-eyeX*eyeX)+.001*eyeX;
   if(abs(eyeX)<1.&&abs(y-brow)<.0015*(1.-.45*abs(eyeX)))return vec3(.055,.028,.018);
   float lid=.927+.001*eyeX;
   if(eyeX*eyeX+pow((y-lid)/.0028,2.)<1.) {
     float iris=length(vec2(x-.018,y-lid));
     return iris<.0027?vec3(.029,.018,.014):vec3(.70,.61,.49);
   }
   if(x<.012&&abs(y-(.895+.0014*pow(x/.012,2.)))<.0015)return vec3(.34,.11,.09);
 }
 return skin;
}
float specGGX(vec3 n,vec3 v,vec3 l,float r){
  vec3 h=normalize(v+l);float nv=max(dot(n,v),.001),nl=max(dot(n,l),0.),nh=max(dot(n,h),0.),hv=max(dot(h,v),0.);
  float ar=r*r,ar2=ar*ar,t=nh*nh*(ar2-1.)+1.,D=ar2/max(.001,3.14159*t*t),k=(r+1.)*(r+1.)*.125;
  float G=nv/(nv*(1.-k)+k)*nl/(nl*(1.-k)+k),F=.036+.964*pow(1.-hv,5.);
  return D*G*F*nl/max(.003,4.*nv*nl);
}
void main(){
 if(vAlpha<=0.||dot(vWorld,uClip.xyz)>uClip.w)discard;
 if(uPicking){frag=vec4(vPick,1.);return;}
 if(uReflection){float f=.15*(1.-smoothstep(0.,.105,vWorld.y));if(f<.003)discard;frag=vec4(.21,.45,.50,f);return;}
 vec3 n=normalize(vNormal);vec3 view=normalize(uEye-vWorld);
 vec3 key=normalize(vec3(-.55,.84,1.1)), fill=normalize(vec3(.65,.18,.70)),rim=normalize(vec3(.78,.55,-.66));
 float ndl=max(dot(n,key),0.),secondary=max(dot(n,fill),0.),back=max(dot(n,rim),0.);
 vec3 base=uCoach?sportsMaterial(vRest):vColor*vBase.rgb;
 float fibreMask=vFibre.w*smoothstep(.012,.095,base.r-base.g);
 float coord=dot(vRest,vFibre.xyz)*3200.+sin(dot(vRest,vec3(42.,33.,27.))*2.)*.7;
 float fine=sin(coord)*exp(-0.15*fwidth(coord)*fwidth(coord));
 base*=1.+fibreMask*.11*fine;
 float wrap=max(0.,(dot(n,key)+.34)/1.34)-ndl;
 base+=fibreMask*wrap*vec3(.058,.012,.008);
 float hemi=.26+.17*(n.y*.5+.5);float facing=clamp(dot(n,view),0.,1.);
 vec3 diffuse=base*(vec3(.94,.99,1.08)*hemi+vec3(1.24,1.06,.91)*ndl+vec3(.53,.66,.75)*secondary*.64);
 float spec=specGGX(n,view,key,vBase.w);vec3 color=diffuse+vec3(1.,.92,.80)*spec*.57;
 color+=vec3(.15,.35,.44)*back*pow(1.-facing,2.)*.42;
 if(vHighlight.w>0.)color=mix(color,vHighlight.rgb*(.47+.59*ndl+.16*secondary)+vec3(.06)*pow(1.-facing,2.),vHighlight.w);
 if(uInk){
   float band=.40+.29*smoothstep(.15,.18,ndl)+.43*smoothstep(.54,.57,ndl)+.15*smoothstep(.83,.86,ndl);
   vec3 inkBase=mix(base,vHighlight.rgb,vHighlight.w);
   color=inkBase*band*mix(vec3(.62,.61,.99),vec3(1.46,1.08,.95),smoothstep(.16,.64,ndl));
   color+=vec3(.022,.018,.075)*(1.-ndl)+vec3(.13,.32,.34)*smoothstep(.35,.65,back)*pow(1.-facing,2.);
   color*=mix(.26,1.,smoothstep(.045,.19,facing));
 }
 color=1.-exp(-color*1.68);color=pow(max(color,vec3(0.)),vec3(1./2.2));frag=vec4(color,vAlpha);
}`;
export const floorVS=`#version 300 es
precision highp float;in vec2 aCorner;uniform mat4 uVP;out vec2 vGround;
void main(){vGround=aCorner*1.5;gl_Position=uVP*vec4(vGround.x,-.004,vGround.y,1.);}`;
export const floorFS=`#version 300 es
precision highp float;in vec2 vGround;out vec4 frag;
float line(float value,float axis,float width){return 1.-smoothstep(width,width+max(fwidth(value),.00015),abs(value-axis));}
void main(){float radius=length(vGround);if(radius>.46)discard;
 float a=atan(vGround.y,vGround.x),outer=line(radius,.255,.00052),inner=line(radius,.190,.00036),rim=line(radius,.266,.00025),tick=step(.958,cos(a*96.))*smoothstep(.242,.249,radius)*(1.-smoothstep(.253,.256,radius));
 float glow=.055*exp(-abs(radius-.251)*130.)+.023*exp(-abs(radius-.19)*152.);
 float shadow=.23*exp(-vGround.x*vGround.x*160.-vGround.y*vGround.y*180.);
 vec3 rgb=mix(vec3(.04,.085,.102),vec3(.30,.65,.69),min(1.,outer+inner+rim+tick));
 float alpha=outer*.43+inner*.15+rim*.19+tick*.24+glow+shadow;
 frag=vec4(rgb,clamp(alpha,0.,.62));}`;
export function createProgram(gl,vs,fs){
 const shaders=[];const program=gl.createProgram();
 try{for(const [type,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
  const s=gl.createShader(type);shaders.push(s);gl.shaderSource(s,source);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(program,s);
 }gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 }finally{for(const shader of shaders)gl.deleteShader(shader);}
 return program;
}
