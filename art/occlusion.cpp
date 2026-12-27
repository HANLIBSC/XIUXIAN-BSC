// Offline cosine weighted accessibility bake. I/O is native little endian
// u32 vertex/triangle counts, float3 positions, float3 normals and u32 indices.
// Outputs one linear visibility byte per vertex. Never run by the game.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <atomic>
#include <thread>
#include <vector>
using namespace std;
struct V {
 float x,y,z;
 V operator+(V b)const{return{x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return{x-b.x,y-b.y,z-b.z};}
 V operator*(float a)const{return{x*a,y*a,z*a};}
 float at(int i)const{return i==0?x:i==1?y:z;}
};
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
V cross(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
V norm(V a){return a*(1.f/sqrtf(max(1e-16f,dot(a,a))));}
struct Ray { V o,d,inv; };
struct Detail {V a,e1,e2,mid;};
struct Leaf {
 V lo={1e12f,1e12f,1e12f},hi={-1e12f,-1e12f,-1e12f};
 int left=0,right=0,first=0,last=0;
 void add(V v){
  lo={min(lo.x,v.x),min(lo.y,v.y),min(lo.z,v.z)};
  hi={max(hi.x,v.x),max(hi.y,v.y),max(hi.z,v.z)};
 }
 bool hit(const Ray& r,float dist)const{
  V a=lo-r.o,b=hi-r.o;
  float x=a.x*r.inv.x,X=b.x*r.inv.x,y=a.y*r.inv.y,Y=b.y*r.inv.y,z=a.z*r.inv.z,Z=b.z*r.inv.z;
  return max(max(min(x,X),min(y,Y)),max(0.f,min(z,Z)))<=min(min(max(x,X),max(y,Y)),min(dist,max(z,Z)));
 }
};
vector<Detail> tris;
vector<Leaf> tree;
int build(int start,int end){
 Leaf b;
 for(int i=start;i<end;i++){
  const Detail& t=tris[i];b.add(t.a);b.add(t.a+t.e1);b.add(t.a+t.e2);
 }
 int idx=tree.size();tree.emplace_back();
 if(end-start<=7){b.first=start;b.last=end;}
 else{
  V r=b.hi-b.lo;int ax=(r.x>r.y&&r.x>r.z)?0:(r.y>r.z?1:2),m=(start+end)/2;
  nth_element(tris.begin()+start,tris.begin()+m,tris.begin()+end,[ax](const Detail& a,const Detail& b){return a.mid.at(ax)<b.mid.at(ax);});
  b.left=build(start,m);b.right=build(m,end);
 }
 tree[idx]=b;return idx;
}
void trace(int node,const Ray& r,float& dist){
 const Leaf& b=tree[node];
 if(!b.hit(r,dist))return;
 if(b.left){trace(b.left,r,dist);trace(b.right,r,dist);return;}
 for(int i=b.first;i<b.last;i++){
  const Detail& t=tris[i];V p=cross(r.d,t.e2);
  float det=dot(t.e1,p);
  if(abs(det)<1e-13f)continue;
  float inv=1.f/det;
  V v=r.o-t.a;float a=dot(v,p)*inv;if(a<0||a>1)continue;
  V q=cross(v,t.e1);float c=dot(r.d,q)*inv;if(c<0||c+a>1)continue;
  float z=dot(t.e2,q)*inv;
  if(z>0&&z<dist)dist=z;
 }
}
int main(){
 unsigned n,m;
 if(fread(&n,4,1,stdin)!=1||fread(&m,4,1,stdin)!=1||n>2000000||m>2000000||!n||!m)return 2;
 vector<V> p(n),normal(n);
 vector<array<unsigned,3>>index(m);
 if(fread(p.data(),12,n,stdin)!=n||fread(normal.data(),12,n,stdin)!=n||fread(index.data(),12,m,stdin)!=m)return 3;
 for(auto f:index){
  for(auto k:f)if(k>=n)return 4;
  V a=p[f[0]],b=p[f[1]],c=p[f[2]];
  tris.push_back({a,b-a,c-a,(a+b+c)*(1.f/3.f)});
 }
 build(0,m);
 V dim=tree[0].hi-tree[0].lo;float scale=max({dim.x,dim.y,dim.z});
 const int samples=48;array<V,samples> h;
 for(int k=0;k<samples;k++){
  float t=(k+.5f)/samples,a=k*2.39996323f;
  h[k]={sqrtf(t)*cosf(a),sqrtf(t)*sinf(a),sqrtf(1.f-t)};
 }
 atomic<unsigned> next{0};
 vector<float> vis(n,0);
 auto work=[&]{
  for(unsigned first;(first=next.fetch_add(128))<n;){
   for(unsigned i=first;i<min(n,first+128);i++){
    V N=norm(normal[i]),t=norm(cross(N,abs(N.y)<.95f?V{0,1,0}:V{1,0,0})),u=cross(t,N);
    V start=p[i]+N*(scale*.00031f);
    const float reach=.153f*scale;
    float blocked=0;
    for(V q:h){
     V d=t*q.x+u*q.y+N*q.z;
     V inv{1.f/(d.x+1e-15f),1.f/(d.y+1e-15f),1.f/(d.z+1e-15f)};
     float z=reach;trace(0,{start,d,inv},z);
     blocked+=(1-z/reach)*(1-z/reach);
    }
    vis[i]=1.f-.86f*blocked/samples;
   }
  }
 };
 vector<thread> pool;
 for(unsigned j=0;j<min(6u,max(1u,thread::hardware_concurrency()));j++)pool.emplace_back(work);
 for(auto& t:pool)t.join();
 vector<float> sum(n,0),num(n,0);
 for(auto f:index)for(unsigned a:f)for(unsigned b:f)if(a!=b&&dot(normal[a],normal[b])>.58f){sum[a]+=vis[b];num[a]++;}
 vector<unsigned char>out(n);
 for(unsigned i=0;i<n;i++)out[i]=roundf(255.f*(num[i]?.72f*vis[i]+.28f*sum[i]/num[i]:vis[i]));
 return fwrite(out.data(),1,n,stdout)==n?0:1;
}
