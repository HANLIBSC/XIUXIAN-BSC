// Seamless density and multiple scattering lookup for the high altitude cloud deck.
// clang++ -std=c++17 -O3 art/vaporfield.cpp -o /tmp/makefield && /tmp/makefield
#include <cmath>
#include <cstdio>
#include <cstdint>
#include <algorithm>
#include <thread>
#include <vector>
using namespace std;
constexpr int W=256,H=56;
float vol[H][W][W];
unsigned char out[H][W][W][2];
float hashv(int x,int y,int z,int n){
 uint32_t h=((x&(n-1))*33251u+(y&(n-1))*1532347u+z*36389u+27417u);
 h^=h>>16;h*=0x85ebca6b;h^=h>>13;h*=0xc2b2ae35;h^=h>>16;return h*2.3283064365e-10f;
}
float mix(float a,float b,float t){return a+(b-a)*t;}
float shape(float u){return u*u*(3-2*u);}
float noise(float x,float y,float z,int n){
 x*=n;y*=n;z*=n;
 int i=floor(x),j=floor(y),k=floor(z);
 float a=shape(x-i),b=shape(y-j),c=shape(z-k);
 auto plane=[&](int f){return mix(mix(hashv(i,j,f,n),hashv(i+1,j,f,n),a),mix(hashv(i,j+1,f,n),hashv(i+1,j+1,f,n),a),b);};
 return mix(plane(k),plane(k+1),c);
}
float cells(float x,float y,float z,int n){
 x*=n;y*=n;z*=n;
 int i=floor(x),j=floor(y),k=floor(z);float v=2;
 for(int a=i-1;a<=i+1;a++)for(int b=j-1;b<=j+1;b++)for(int c=k-1;c<=k+1;c++){
  float dx=x-a-hashv(a,b,c,n),dy=y-b-hashv(a,b,c+47,n),dz=z-c-hashv(a,b,c+377,n);
  v=min(v,dx*dx+dy*dy+dz*dz);
 }
 return 1-sqrt(v);
}
template<typename F>void each(F fn){
 vector<thread> th;
 for(int i=0;i<8;i++)th.emplace_back([=]{for(int z=i;z<H;z+=8)for(int y=0;y<W;y++)for(int x=0;x<W;x++)fn(x,y,z);});
 for(auto&t:th)t.join();
}
int main(){
 each([](int i,int j,int k){
 float x=i/256.f,y=j/256.f,z=k/256.f;
 float a=noise(x,y,3.17,4),b=noise(x,y,z+.75,8);
 float u=x+.028f*(b-.5f),v=y+.032f*(noise(x,y,z,16)-.5f);
 float roll=.38f*cells(u,v,z,8)+.23f*cells(u,v,z,16)+.129f*cells(x,y,z,32)+.069f*cells(x,y,z,64)+.055f*noise(x,y,z,128);
 float wave=(k-17)/41.f;
 float d=roll+.41f*a+.1f*b-.37f-.62f*max(0.f,wave)-.5f*max(0.f,-wave);
 d=max(d,.046f-.032f*abs(k-11));
 vol[k][j][i]=clamp(d*4.7f,0.f,1.f)*min(1.f,min(k,H-1-k)*.25f);
 });
 each([](int i,int j,int k){
 float d=vol[k][j][i];
 if(d<=0){out[k][j][i][0]=out[k][j][i][1]=0;return;}
 float tau=0,ambient=0;for(int l=0;l+k+1<H;l++){
  tau+=vol[k+l+1][(j-int((l+1)*1.66f))&255][(i-int((l+1)*.81f))&255];ambient+=vol[k+l+1][j][i];
 }
 float light=.6f*expf(-.405f*tau)+.23f*expf(-.139f*ambient)+.17f*expf(-.038f*tau);
 out[k][j][i][0]=roundf(d*255);out[k][j][i][1]=roundf(255*light);
 });
 fwrite(out,sizeof(out),1,stdout);
}
