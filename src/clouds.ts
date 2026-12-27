import {cloudAxis,skyState,skyUniforms,atmosphereGLSL} from './weather'
import * as T from 'three'
import {gunzipSync} from 'three/addons/libs/fflate.module.js'
import {clamp} from './land.js'

// Light field is ray-traced offline. Integrate the actual viewing ray here, including
// parallax, self-shadow, wind erosion, a sub-voxel octave and a depth estimate.
import {nearby} from './wonders.js'
import {outlying,smooth} from './geography.js'
export function oceanOfClouds(scene){
 const el=document.getElementById('highcloud'),volume=gunzipSync(Uint8Array.from(atob(el.textContent.trim()),v=>v.charCodeAt(0)))
 el.remove()
 const data=new T.Data3DTexture(volume,256,256,56)
 data.format=T.RGFormat;data.minFilter=data.magFilter=T.LinearFilter
 data.wrapS=data.wrapT=T.RepeatWrapping;data.wrapR=T.ClampToEdgeWrapping;data.needsUpdate=true
 const buffer=new T.WebGLRenderTarget(8,8,{count:2,depthBuffer:false,type:T.HalfFloatType})
 const g=new T.PlaneGeometry(2,2),layer=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,.01,10)
 const u={...skyUniforms(),depthMap:{value:buffer.textures[1]},clouds:{value:data},shift:{value:0},eye:{value:new T.Vector3()},deck:{value:0},moon:{value:0},fade:{value:0},lo:{value:false},ray:{value:new T.Matrix4()},dist:{value:buffer.texture}}
 const vert=`varying vec2 xy;void main(){xy=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`
 const pass=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,vertexShader:vert,

  fragmentShader:atmosphereGLSL+`varying vec2 xy;
  uniform vec3 eye;uniform mat4 ray;uniform float deck,shift,moon;uniform bool lo;
  uniform highp sampler3D clouds;
  layout(location=1) out vec4 opticalDepth;
  // Wind shears the high shelf away from the lower sea. A separate integral
  // gives the thunderhead depth, especially when seen from the upper gate.
  void canopy(vec3 dir,float rnd){
   float low=937.-front.z*111.;
   float height=169.+97.*front.z;
   // Only march the part of the high shelf in front of the camera.
   // Above it, the same volume is visible looking down.
   if(eye.y<=84.||abs(dir.y)<.003)return;
   float base=(low-eye.y)/dir.y,top=(low+height-eye.y)/dir.y;
   float t=max(0.,min(base,top)),end=min(2590.,max(base,top));
   if(t>=end)return;
   float stepT=min(41.,(end-t)/(lo?10.:16.));
   float rays=pow(max(dot(dir,sunAxis),0.),9.);
   float charge=pow(max(dot(dir,boltAxis),0.),16.);
   vec2 drift=vec2(-windage*2.26,-windage*.67);
   float depth=0.,alpha=0.,lit=0.;
   for(int i=0;i<16;i++){
    float z=t+(float(i)+.31+.39*rnd)*stepT;
    float y=(eye.y+z*dir.y-low)/height;
    if(z>end||alpha>.985)break;
    vec2 q=(eye.xz+z*dir.xz+drift)/1137.;
    float warp=sin(3.*q.x+4.71*q.y)*.08;
    vec2 key=q+vec2(.071,.061)*sin(q.yx*3.83+warp)+.037*y;
    vec2 s=texture(clouds,vec3(key,1.-y)).rg;
    float mask=.5+.29*sin(q.y*7.+q.x*2.)+.21*cos(q.x*5.-q.y*3.3);
    float den=max(0.,s.x-.117+mix(-.28,.16,front.x)+.38*(mask-.52));
    den*=smoothstep(.0,.075,y)*(1.-smoothstep(.93,1.,y));
    float da=(1.-alpha)*(1.-exp(-den*stepT*.024));
    lit+=da*clamp(.167+.85*s.y+.32*(1.-s.x)+.39*rays,0.,1.);
    depth+=da*z;alpha+=da;
   }
   if(alpha<.008)return;
   float v=lit/alpha;
   vec3 color=cloudLight(vec3(.286,.37,.534)+vec3(.72,.618,.49)*v,v,.73*v*rays,moon,charge);
   color=mix(color,horizon,1.-exp(-depth/alpha*.000289));
   float fall=smoothstep(84.,182.,eye.y)*smoothstep(.003,.23,abs(dir.y));
   float w=alpha*fall*(.36+front.z*.32)*(1.-smoothstep(2070.,2590.,depth/alpha));
   if(w<=.001)return;
   float a=gl_FragColor.a;
   float lowerDepth=opticalDepth.x/max(.001,opticalDepth.y);
   float before=step(depth/alpha,lowerDepth);
   float topWeight=w*(1.-a*(1.-before)),bottomWeight=a*(1.-w*before);
   float mass=topWeight+bottomWeight;
   gl_FragColor=vec4((gl_FragColor.rgb*bottomWeight+color*topWeight)/mass,mass);
   opticalDepth=vec4(lowerDepth*bottomWeight+depth*topWeight/alpha,mass,0.,1.);
  }
  void main(){
   vec3 dir=normalize(mat3(ray)*vec3(xy*2.-1.,1.));
   float y0=eye.y-deck;
   float distant=smoothstep(71.,522.,y0);
   float slope=dir.y<0.?min(-.0001,dir.y):max(.0001,dir.y);
   float closeT=(-6.-y0)/slope,farT=(44.+66.*distant-y0)/slope;
   float t=max(0.,min(closeT,farT));
   float end=min(2590.,max(closeT,farT));
   opticalDepth=vec4(0.);
   gl_FragColor=vec4(0.);

   float rnd=.5;
   if(t>=end||dir.y>.84){
    canopy(dir,rnd);
    return;
   }
   float rays=pow(max(dot(dir,sunAxis),0.),9.);
   float thunder=pow(max(dot(dir,boltAxis),0.),8.);
   float alpha=0.,z=0.;vec3 col=vec3(0.);
   vec2 drift=-vec2(windage,windage*.281);
   // Long sight lines meet larger formations. Domain distortion keeps the
   // repeating source volume from forming a grid over the distant valley.
   for(int i=0;i<53;i++){
    if(t>end||alpha>.994)break;
    float stepSize=(lo?1.34:1.)*(.797+min(.0132*t,4.81)+.023*float(i));
    stepSize=min(stepSize,4.11/max(.16,abs(slope)));
    vec3 p=eye+(t+stepSize*(.35+.29*rnd))*dir;
    float blur=smoothstep(102.,848.,t);
    vec2 q=(p.xz+drift)/188.;
    vec2 wide=q*.377;
    q+=vec2(.071,.067)*sin(q.yx*2.61+q*1.87)+vec2(.037,.012)*sin(q*5.381);
    float breadth=sin(q.x*2.521+q.y)*.54+.46*sin(q.y*3.41-q.x*.71);
    float level=deck+6.1*breadth+airMass.y*2.2;
    vec3 st=vec3(q,(p.y-level)/(34.+front.w*3.8));
    vec2 s=texture(clouds,st).rg;
    if(distant>0.){
     float crest=.5+.292*sin(wide.x*2.11-wide.y)+.211*cos(wide.y*3.42+wide.x*.781);
     float thick=(p.y-level-9.*crest)/(54.+41.*crest);
     vec2 high=texture(clouds,vec3(wide+vec2(.09,.081)*sin(3.1*wide.yx+wide),thick)).rg;
     high.y*=.71+.35*crest;
     s=mix(s,high,distant*.968);
     st.z=mix(st.z,thick,distant);
    }
    if(s.x>.0001&&st.z>0.&&st.z<1.){
     float micro=texture(clouds,vec3(st.xy*4.17+vec2(shift*.003,.46),.413+sin(st.z*17.)*.093)).x;
     // Keep microstructure proportional to cloud mass. An additive
     // noise term used to switch on all at once at the LOD boundary.
     float den=max(0.,s.x+(micro-.433)*(.172-.117*blur)*smoothstep(.001,.14,s.x));
     den*=smoothstep(0.,.031,st.z)*(1.-smoothstep(.961,1.,st.z));
     den*=smoothstep(0.,stepSize,end-t);
     float approach=(1.-smoothstep(7.,19.,abs(p.x-309.)))*smoothstep(173.,214.,-p.z)*(1.-smoothstep(351.,371.,-p.z));
     den*=1.-approach*smoothstep(111.,118.,p.y-(-198.-p.z)*.12179);
     float da=(1.-exp(-den*stepSize*(.69+.26*front.x)))*(1.-alpha);
     float v=smoothstep(.05,.68,s.y+.092*(micro-.5));
     vec3 c=mix(vec3(.221,.306,.461),vec3(.582,.696,.855),clamp(.17+.68*st.z+.53*s.y-.57*s.x,0.,1.));
     c+=vec3(.242,.215,.171)*v+vec3(.103,.111,.131)*s.y;
     c+=vec3(.185,.064,-.044)*rays*(.38+.71*v);
     col+=min(c,vec3(1.044))*da;z+=da*t;alpha+=da;
    }
    t+=stepSize;
   }
   if(alpha<.001){canopy(dir,rnd);return;}
   z/=alpha;col/=alpha;
   float lum=clamp((col.g-.281)*1.36,0.,1.);
   col=cloudLight(col,lum,lum*lum*(.248+.654*rays),moon,thunder);
   float scatter=1.-exp(-z*mix(.00133,.000424,distant));
   vec3 mist=horizon+vec3(.185,.086,.018)*rays*(1.-front.z)*(1.-.39*moon);
   col=mix(col,mist,scatter*.92);
   alpha*=1.-smoothstep(.49,.84,dir.y);
   gl_FragColor=vec4(col,alpha);
   opticalDepth=vec4(z*alpha,alpha,0.,1.);
   canopy(dir,rnd);
  }`}))
 pass.frustumCulled=false;layer.add(pass)
 const composite=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,depthWrite:false,depthTest:true,transparent:true,vertexShader:vert,
 fragmentShader:`uniform mat4 projectionMatrix;uniform sampler2D dist,depthMap;uniform float fade;uniform mat4 ray;
 varying vec2 xy;
 void main(){
   vec4 s=texture2D(dist,xy);
   if(s.a<.006)discard;
   vec2 optical=texture2D(depthMap,xy).xy;
   float depth=optical.x/max(.006,optical.y);
   vec3 d=mat3(ray)*vec3(xy*2.-1.,1.);
   float slope=normalize(d).y;
   float v=s.a*fade*(1.-smoothstep(1770.,2540.,depth));
   v*=1.-smoothstep(.024,.61,slope)*.94*(1.-smoothstep(92.,192.,depth));
   // Local wisps are translucent so a rider remains readable during ascent.
   v*=.29+.71*smoothstep(1.,33.,depth);
   if(v<.007)discard;
   float z=max(14.,(depth+1.34)/length(d));
   vec4 clip=projectionMatrix*vec4(0.,0.,-z,1.);
   gl_FragDepth=(clip.z/clip.w)*.5+.5;
   gl_FragColor=vec4(s.rgb,v);
 }`}))
 composite.frustumCulled=false;composite.renderOrder=-20;scene.add(composite)
 // Only the opaque interior obscures subsequent fog cards, sparks and lamps.
 // Fading wisps must not cut a hard silhouette across the clouds on ascent.
 const mask=new T.ShaderMaterial({uniforms:u,vertexShader:vert,colorWrite:false,depthWrite:true,transparent:true})
 mask.fragmentShader=composite.material.fragmentShader.replace('if(v<.007)discard;',`
   if(v*(1.-smoothstep(-.012,.233,slope))<.972)discard;`)
 const depth=new T.Mesh(g,mask)
 depth.frustumCulled=false;depth.renderOrder=-19;composite.add(depth)
 const a=new T.Vector3(),b=new T.Vector3(),f=new T.Vector3()
 function update(renderer,camera,t,cycle,low,wx=null){
  skyState(u,wx,cycle,t)
  let y=camera.position.y
  // A thicker bank envelops the roots of the upper city. Ascending clears its top.
  let region=clamp(((-camera.position.z+camera.position.x)*.5-116)/145,0,1)
  region=region*region*(3-2*region)
  let level=42+region*64
  level+=(132-level)*smooth(-50,250,outlying(camera.position.x,camera.position.z))
  const site=nearby(camera.position.x,camera.position.z,1100)
  if(site){
   const d=Math.hypot(site.x-camera.position.x,site.z-camera.position.z)
   level+=(Math.max(2,site.y-24)-level)*(1-smooth(688,1100,d))
  }
  u.deck.value=level
  u.fade.value=clamp((y-level+6)/24,0,1);u.fade.value*=u.fade.value*(3-2*u.fade.value);u.moon.value=cycle;u.shift.value=t;u.lo.value=low
  u.eye.value.set(cloudAxis(camera.position.x),y,cloudAxis(camera.position.z))
  const h=Math.tan(camera.fov*Math.PI/360)
  a.set(h*camera.aspect,0,0).applyQuaternion(camera.quaternion)
  b.set(0,h,0).applyQuaternion(camera.quaternion)
  camera.getWorldDirection(f);u.ray.value.makeBasis(a,b,f)
  if(site&&site.k!==0&&site.k!==4)u.fade.value*=smooth(525,1050,Math.hypot(site.x-camera.position.x,site.z-camera.position.z))
  composite.visible=y>level-6&&u.fade.value>.001
  if(!composite.visible)return
  let w=Math.min(low?505:989,Math.round(innerWidth*(low?.43:.74))),height=Math.round(w/camera.aspect)
  if(buffer.width!==w||buffer.height!==height)buffer.setSize(w,height)
  renderer.setRenderTarget(buffer);renderer.render(layer,ortho);renderer.setRenderTarget(null)
 }
 return {composite,update}
}
