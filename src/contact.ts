import * as T from 'three'

// Reuse the opaque depth of the actual frame. There is no second traversal
// for normals, and no temporal sample history to trail a flying rider.
export function contactPass(renderer){
 const extent=new T.Vector2(),pixel=new T.Vector2(),perspective=new T.Vector4()
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
 const quad=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const vert=`varying vec2 st;void main(){st=.5+.5*position.xy;gl_Position=vec4(position.xy,0.,1.);}`
 const common=`
 varying vec2 st;
 uniform sampler2D sceneZ;
 uniform vec4 lens;
 uniform vec2 pixel;
 float viewZ(vec2 p){
  float z=texture2D(sceneZ,p).x;
  return lens.x/(lens.y-z);
 }
 vec3 positionAt(vec2 p,float z){
  return vec3((p*2.-1.)*lens.zw*z,-z);
 }
 `
 const values={sceneZ:{value:null},lens:{value:perspective},pixel:{value:pixel},inputImage:{value:null},contact:{value:null}}
 const occlusion=new T.Mesh(geo,new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:values,vertexShader:vert,fragmentShader:common+`
 vec3 inward(vec2 s,vec3 c){
  vec2 a=st+s,b=st-s;
  vec3 x=positionAt(a,viewZ(a))-c;
  vec3 y=c-positionAt(b,viewZ(b));
  return abs(x.z)<abs(y.z)?x:y;
 }
 void main(){
  float z=viewZ(st);
  if(z>575.){gl_FragColor=vec4(1.);return;}
  vec3 c=positionAt(st,z);
  vec3 dx=inward(vec2(pixel.x,0.),c);
  vec3 dy=inward(vec2(0.,pixel.y),c);
  vec3 n=normalize(cross(dx,dy));
  float unit=2.*z*lens.w*pixel.y;
  float radius=clamp(.117+.045*z,unit*6.,min(53.*unit,12.));
  float occ=0.;
  vec2 dir=vec2(.941,.338);
  for(int i=0;i<16;i++){
   float r=(float(i)+.79)/16.;
   vec2 tap=st+floor(.5+dir*(.145+.855*r*r)*radius/unit)*pixel;
   vec3 v=positionAt(tap,viewZ(tap))-c;
   float len2=dot(v,v);
   float horizon=(dot(n,v)-.49*unit)*inversesqrt(len2+.000001);
   float falloff=max(0.,1.-len2/(radius*radius));
   occ+=max(0.,horizon-.09)*falloff*falloff;
   dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
  }
  float coverage=clamp(occ*.171,0.,.465)*(1.-smoothstep(390.,565.,z));
  gl_FragColor=vec4(1.-coverage,0.,0.,1.);
 }`}))
 const finalPass=new T.Mesh(geo,new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:values,vertexShader:vert,fragmentShader:common+`
 uniform sampler2D inputImage,contact;
 void main(){
  float z=viewZ(st);
  vec3 c=texture2D(inputImage,st).rgb;
  if(z<575.){
   float total=.83;
   float amount=texture2D(contact,st).r*.83;
   // Bilateral reconstruction keeps the face, sword and silhouettes clean.
   for(int i=0;i<8;i++){
    vec2 offset=vec2(float(i%3)-1.,float(i/3)-1.);
    if(i>=4)offset=vec2(float((i+1)%3)-1.,float((i+1)/3)-1.);
    vec2 p=st+pixel*offset*1.66;
    float d=abs(viewZ(p)-z)/(.006+z*.005);
    float w=.67/(1.+d*d);
    amount+=texture2D(contact,p).r*w;total+=w;
   }
   float cavity=1.-amount/total;
   float bright=dot(c,vec3(.2126,.7152,.0722));
   c*=1.-cavity*vec3(.91,.86,.78)*(1.-smoothstep(.65,1.,bright)*.64);
  }
  gl_FragColor=vec4(c,1.);
 }`}))
 occlusion.frustumCulled=finalPass.frustumCulled=false
 let source,accum
 function release(){
  if(!source)return
  source.dispose();accum.dispose();source=accum=null
  values.sceneZ.value=values.inputImage.value=values.contact.value=null
 }
 function present(scene,camera,low=false){
  renderer.getDrawingBufferSize(extent)
  const w=extent.x,h=extent.y
  if(low||!w||!h||w*h>7600000){
   release();renderer.render(scene,camera);return
  }
  if(!source||w!==source.width||h!==source.height){
   release()
   const depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType)
   source=new T.WebGLRenderTarget(w,h,{samples:Math.min(w*h>3500000?2:4,renderer.capabilities.maxSamples),depthTexture,
    colorSpace:T.SRGBColorSpace,internalFormat:'RGBA8',generateMipmaps:false})
   // In the pinned WebGL renderer a display target requests the same
   // tone curve and sRGB conversion as a canvas. The sky, clouds and water
   // are already painted in display space. Never apply the transfer twice.
   source.isXRRenderTarget=true
   const step=w*h>3500000?.5:.67
   accum=new T.WebGLRenderTarget(Math.ceil(w*step),Math.ceil(h*step),{format:T.RedFormat,depthBuffer:false})
   values.inputImage.value=source.texture;values.sceneZ.value=depthTexture;values.contact.value=accum.texture
   pixel.set(1/w,1/h)
  }
  const a=camera.near,b=camera.far,e=camera.projectionMatrix.elements
  perspective.set(a*b/(b-a),b/(b-a),1/e[0],1/e[5])
  renderer.setRenderTarget(source)
  renderer.render(scene,camera)
  const reset=renderer.info.autoReset
  renderer.info.autoReset=false
  renderer.setRenderTarget(accum)
  renderer.render(occlusion,quad)
  renderer.setRenderTarget(null)
  renderer.render(finalPass,quad)
  renderer.info.autoReset=reset
 }
 return present
}
