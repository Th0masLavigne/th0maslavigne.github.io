// Quasi-static invasion percolation on the pixels of the pore space, with trapping of the water. Explanations: ../README.md
//   g++ -O3 -march=native percolation.cpp -o percolation      (called by micromodel.py)
// in.bin: distance of each pixel to the nearest grain. out.bin: order of invasion, water still connected, access radius, front radius.
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <queue>
#include <vector>
#include <cstring>
using namespace std;
int H,W;vector<float>D;vector<int>ord,lab;vector<char>pore,oil,seen;
int main(int ac,char**av){float RS=atof(av[1]);FILE*f=fopen("in.bin","rb");int hw[2];fread(hw,4,2,f);H=hw[0];W=hw[1];int N=H*W;D.resize(N);fread(D.data(),4,N,f);fclose(f);
 pore.assign(N,0);for(int i=0;i<N;i++)pore[i]=D[i]>0;oil.assign(N,0);seen.assign(N,0);ord.assign(N,-1);lab.assign(N,0);
 priority_queue<pair<float,int>>q;for(int x=0;x<W;x++){int i=(H-1)*W+x;if(pore[i]){q.push({D[i]+1000,i});seen[i]=1;}}
 long vol=0,pops=0,next=0;vector<pair<int,float>>P;int brk=-1;long volb=0;vector<char>conn(N,1);
 auto water=[&](){fill(conn.begin(),conn.end(),0);vector<int>st;for(int x=0;x<W;x++)if(pore[x]&&!oil[x]){conn[x]=1;st.push_back(x);}
  while(!st.empty()){int i=st.back();st.pop_back();int y=i/W,x=i%W;int nb[4]={y?i-W:-1,y<H-1?i+W:-1,x?i-1:-1,x<W-1?i+1:-1};for(int j:nb)if(j>=0&&pore[j]&&!oil[j]&&!conn[j]){conn[j]=1;st.push_back(j);}}};
 water();long lastw=0;float rmin=1e9;
 while(!q.empty()){auto t=q.top();q.pop();int c=t.second;float r=D[c];int y=c/W,x=c%W;
  if(vol-lastw>120){water();lastw=vol;}
  // new water pixels in the disc, only if they can still flow to the outlet
  int R=(int)r;bool any=false,ok=false;long add=0;
  for(int b=-R;b<=R;b++)for(int a=-R;a<=R;a++)if(a*a+b*b<r*r){int Y=y+b,X=x+a;if(Y<0||Y>=H||X<0||X>=W)continue;int i=Y*W+X;if(pore[i]&&!oil[i]){any=true;if(conn[i])ok=true;}}
  if(any&&!ok)continue;                       // trapped water: cannot be pushed out
  for(int b=-R;b<=R;b++)for(int a=-R;a<=R;a++)if(a*a+b*b<r*r){int Y=y+b,X=x+a;if(Y<0||Y>=H||X<0||X>=W)continue;int i=Y*W+X;if(pore[i]&&!oil[i]&&conn[i]){oil[i]=1;ord[i]=vol+(add++);}}
  if(add){vol+=add;P.push_back({(int)vol,r});}
  if(y<H-14&&y>14)rmin=min(rmin,r);
  if(y<=6){brk=vol;break;} if(r<RS)break;
  int nb[4]={y?c-W:-1,y<H-1?c+W:-1,x?c-1:-1,x<W-1?c+1:-1};for(int j:nb)if(j>=0&&pore[j]&&!seen[j]){seen[j]=1;q.push({D[j],j});}
 }
 water();fprintf(stderr,"vol %ld brk %d rmin %g\n",vol,brk,rmin);
 // access radius from the inlet (static): what a given pressure can reach
 vector<float>A(N,0);priority_queue<pair<float,int>>h;for(int x=0;x<W;x++){int i=(H-1)*W+x;if(pore[i]){A[i]=D[i]+1000;h.push({A[i],i});}}
 while(!h.empty()){auto t=h.top();h.pop();int c=t.second;if(t.first<A[c])continue;int y=c/W,x=c%W;int nb[4]={y?c-W:-1,y<H-1?c+W:-1,x?c-1:-1,x<W-1?c+1:-1};for(int j:nb)if(j>=0&&pore[j]){float v=min(A[c],D[j]);if(v>A[j]){A[j]=v;h.push({v,j});}}}
 vector<float>E(N,0);for(int c=0;c<N;c++)if(pore[c]){float r=min(A[c],D[c]);int y=c/W,x=c%W,R=(int)r;for(int b=-R;b<=R;b++)for(int a=-R;a<=R;a++)if(a*a+b*b<r*r){int Y=y+b,X=x+a;if(Y<0||Y>=H||X<0||X>=W)continue;float&e=E[Y*W+X];if(r>e)e=r;}}
 f=fopen("out.bin","wb");fwrite(ord.data(),4,N,f);vector<int>cc(conn.begin(),conn.end());fwrite(cc.data(),4,N,f);fwrite(E.data(),4,N,f);int n=P.size();fwrite(&n,4,1,f);for(auto&p:P){fwrite(&p.first,4,1,f);fwrite(&p.second,4,1,f);}fclose(f);}
