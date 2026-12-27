// Six views through procedural 3D condensate. RGB records indirect light,
// key transmittance and scatter. The game colours the fields at render time.
#include <algorithm>
#include <cstdint>
#include <cmath>
#include <thread>
#include <cstdio>
using namespace std;
constexpr int W=384,H=240,Z=138;
unsigned char pixels[H*2][W*3][4];
float sat(float t){return clamp(t,0.f,1.f);}
float mix(float a,float b,float k){return a+(b-a)*k;}
float ramp(float t){t=sat(t);return t*t*(3-2*t);}
float noise(float x,float y,float z){
 auto get=[](int x,int y,int z){
 uint32_t n=uint32_t(x)*107341u+139385u*uint32_t(y)+uint32_t(z)*3305227u;
 n=(n^(n>>16))*0x7feb352d;n=(n^(n>>15))*0x846ca68b;return float(n^(n>>16))*2.3283064365e-10f;};
 int a=floor(x),b=floor(y),c=floor(z);
 float u=ramp(x-a),v=ramp(y-b),w=ramp(z-c);
 auto f=[&](int h){return mix(mix(get(a,b,h),get(a+1,b,h),u),mix(get(a,b+1,h),get(a+1,b+1,h),u),v);};
 return mix(f(c),f(c+1),w);
}
void render(int index){
 const int D=W*H;
 float* mass=new float[D*Z]();
 const float seed=index*32.47f;
 for(int z=0;z<Z;z++)for(int y=0;y<H;y++)for(int x=0;x<W;x++){
  float u=(x-W*.5f)/W,v=(y-H*.55f)/W,w=(z-Z*.5f)/W;
  float fx=11*u+seed,fy=11*v,fz=11*w;
  float h=noise(fx*.52f,fy*.52f,fz*.3f);
  float b=1-5.4f*u*u-22*v*v-42*w*w;
  b+=.3f*sin(u*11.f+seed);
  if(b<-.85)continue;
  float d=.63f*b+.64f*(h-.68f);
  float freq=1,amp=.65;
  for(int j=0;j<6;j++){
   float r=noise(fx*freq+seed*3.4f,fy*freq,fz*freq+17);
   d+=(r-.547f)*amp;
   freq*=2.077f;amp*=.56f;
  }
  const float edge=sat(min({x*1.f,(W-x)*1.f,y*1.f,(H-y)*1.f})*.042f);
  mass[z*D+y*W+x]=sat(d*2.8f)*ramp(b+.58f)*edge;
 }
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
  float direct=0,ambient=0,rim=0,tr=1;
  for(int z=0;z<Z&&tr>.003f;z++){
   float den=mass[z*D+y*W+x];
   if(den<=0)continue;
   float tau=0,sky=0;
   for(int j=1;j<113;j+=2){
    const int u=x-j,v=y-int(j*.68f),w=z+int(j*.617f);
    if(u<0||v<0||w>=Z)break;
    tau+=mass[w*D+v*W+u];
   }
   for(int j=1;j<92&&y>j;j+=4)sky+=mass[z*D+(y-j)*W+x];
   float a=tr*(1-expf(-den*.248f));
   tr-=a;
   direct+=a*expf(-.276f*tau);
   ambient+=a*(.38f*expf(-.062f*sky)+.46f*expf(-.077f*tau)+.16f*(1-den));
   rim+=a*expf(-.55f*tau);
  }
  float alpha=1-tr;
  auto dst=&pixels[y+H*(index/3)][x+W*(index%3)][0];
  if(alpha<.003f)continue;
  dst[0]=roundf(255*sat(ambient/alpha));dst[1]=roundf(255*sat(direct/alpha));dst[2]=roundf(255*sat(rim/alpha));dst[3]=roundf(255*alpha);
 }
 delete[]mass;
}
int main(){
 thread t[6];for(int i=0;i<6;i++)t[i]=thread(render,i);for(auto& q:t)q.join();fwrite(pixels,sizeof(pixels),1,stdout);
}
