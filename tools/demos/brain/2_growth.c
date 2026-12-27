// Growing brain, step 2/3: finite elements, explicit dynamics with damping. Explanations: ../README.md
//   gcc -O3 -march=native -ffast-math -fopenmp 2_growth.c -o growth -lm
//   ./growth 1.9 1.0 12600 70 1.5        about 10 minutes on 2 cores
//            |   |   |     |  +- stiffness of the cortex / stiffness of the inner tissue
//            |   |   |     +---- number of frames written in out.bin
//            |   |   +---------- number of time steps
//            |   +-------------- final tangential growth of the cortex (1.0 = +100 %; the film stops at +71 %)
//            +------------------ thickness of the cortex, mm
// Tetrahedra, neo-Hookean, F = Fe Fg, Fg = g (I - n x n) + n x n in the cortex (n: normal to the surface).
// Pressure averaged at the nodes (against locking). Contact between surface points, and the two hemispheres stay on their side.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <omp.h>
typedef float R;
static float*N0=0;static int nn,ne,ns,nf;static R*X,*x,*v,*f[2],*m,*nt,*dn,*hm,*Di,*V0,*Vn0,*Vn,*gr,*N;static int*T,*S,*F;
int main(int c,char**a){float H=atof(a[1]),GM=atof(a[2]);int NS=atoi(a[3]),FR=atoi(a[4]);float MR=atof(a[5]);
 FILE*o=fopen("in.bin","rb");int h[4];fread(h,4,4,o);nn=h[0];ne=h[1];ns=h[2];nf=h[3];
#define A(p,n) p=malloc(4L*(n));
 A(X,3*nn)A(x,3*nn)A(v,3*nn)A(f[0],3*nn)A(f[1],3*nn)A(m,nn)A(T,4*ne)A(nt,3*ne)A(dn,ne)A(hm,ne)A(S,ns)A(F,3*nf)A(Di,9*ne)A(V0,ne)A(Vn0,nn)A(Vn,nn)A(gr,ne)A(N,3*nn)
 fread(X,4,3*nn,o);fread(T,4,4*ne,o);fread(nt,4,3*ne,o);fread(dn,4,ne,o);fread(hm,4,ne,o);fread(S,4,ns,o);fread(F,4,3*nf,o);fclose(o);
 memcpy(x,X,12L*nn);memset(v,0,12L*nn);memset(m,0,4L*nn);memset(Vn0,0,4L*nn);
 const R mu=1,K=4,href=.55,cw=sqrtf(MR*(K+1.34f)),dt=.32f*href/cw;
 for(int e=0;e<ne;e++){int*t=T+4*e;R D[9];for(int k=0;k<3;k++)for(int i=0;i<3;i++)D[3*i+k]=X[3*t[k+1]+i]-X[3*t[0]+i];
  R d=D[0]*(D[4]*D[8]-D[5]*D[7])-D[1]*(D[3]*D[8]-D[5]*D[6])+D[2]*(D[3]*D[7]-D[4]*D[6]);V0[e]=d/6;R q=1/d,*I=Di+9*e;
  I[0]=(D[4]*D[8]-D[5]*D[7])*q;I[1]=(D[2]*D[7]-D[1]*D[8])*q;I[2]=(D[1]*D[5]-D[2]*D[4])*q;I[3]=(D[5]*D[6]-D[3]*D[8])*q;I[4]=(D[0]*D[8]-D[2]*D[6])*q;I[5]=(D[2]*D[3]-D[0]*D[5])*q;I[6]=(D[3]*D[7]-D[4]*D[6])*q;I[7]=(D[1]*D[6]-D[0]*D[7])*q;I[8]=(D[0]*D[4]-D[1]*D[3])*q;
  gr[e]=1/(1+expf(10*(dn[e]/H-1)));R sc=hm[e]<href?(href/hm[e])*(href/hm[e]):1;if(sc>400)sc=400;for(int k=0;k<4;k++){m[t[k]]+=V0[e]*sc/4;Vn0[t[k]]+=V0[e]/4;}}
 const R vm=.01f/dt;float cell=1.2f;int gx=120;int*head=malloc(4L*gx*gx*gx),*nx=malloc(4L*ns);int(*pr)[2]=malloc(8L*4000000);int np=0;
 o=fopen("out.bin","wb");double t0=omp_get_wtime();const float Rc=.62f;
 for(int s=0;s<=NS;s++){float tt=(float)s/NS,g=GM*tt;
  if(s%(NS/FR)==0){fwrite(x,4,3*nn,o);fflush(o);if(s%(NS/10)==0)fprintf(stderr,"%d t=%.0fs x=%g pairs %d\n",s,omp_get_wtime()-t0,x[3*S[0]],np);if(!(fabsf(x[3*S[0]])<200)){return 1;}}
  if(s%12==0){ // surface normals and contact pairs
   memset(N,0,12L*nn);for(int i=0;i<nf;i++){int*q=F+3*i;R u[3],w[3];for(int k=0;k<3;k++){u[k]=x[3*q[1]+k]-x[3*q[0]+k];w[k]=x[3*q[2]+k]-x[3*q[0]+k];}R n[3]={u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]};for(int j=0;j<3;j++)for(int k=0;k<3;k++)N[3*q[j]+k]+=n[k];}
   for(int i=0;i<ns;i++){R*n=N+3*S[i],l=1/sqrtf(n[0]*n[0]+n[1]*n[1]+n[2]*n[2]+1e-20f);n[0]*=l;n[1]*=l;n[2]*=l;}
   if(!N0){N0=malloc(12L*nn);memcpy(N0,N,12L*nn);}
   memset(head,-1,4L*gx*gx*gx);np=0;
#define CI(p,k) ((int)((x[3*(p)+k])/cell+gx/2))
   for(int i=0;i<ns;i++){int p=S[i];int q=(CI(p,0)*gx+CI(p,1))*gx+CI(p,2);
    for(int dx=-1;dx<2;dx++)for(int dy=-1;dy<2;dy++)for(int dz=-1;dz<2;dz++)for(int j=head[q+(dx*gx+dy)*gx+dz];j>=0;j=nx[j]){int r=S[j];if(N[3*p]*N[3*r]+N[3*p+1]*N[3*r+1]+N[3*p+2]*N[3*r+2]>-.1f)continue;R d2=0;for(int k=0;k<3;k++){R z=x[3*p+k]-x[3*r+k];d2+=z*z;}R rg=0,rd=0;for(int k=0;k<3;k++){R z=X[3*p+k]-X[3*r+k];rd+=z*z;rg+=z*(N0[3*r+k]-N0[3*p+k]);}if(d2<1.44f&&np<4000000&&!(rd<6.25f&&rg<0)){pr[np][0]=p;pr[np++][1]=r;}}
    nx[i]=head[q];head[q]=i;}}
  memset(Vn,0,4L*nn);
  static R*Je=0;if(!Je)Je=malloc(4L*ne);
  #pragma omp parallel num_threads(2)
  {int id=omp_get_thread_num();R*ff=f[id];memset(ff,0,12L*nn);
   #pragma omp for schedule(static)
   for(int e=0;e<ne;e++){int*t=T+4*e;R*p0=x+3*t[0],*p1=x+3*t[1],*p2=x+3*t[2],*p3=x+3*t[3];R a0=p1[0]-p0[0],a1=p2[0]-p0[0],a2=p3[0]-p0[0],a3=p1[1]-p0[1],a4=p2[1]-p0[1],a5=p3[1]-p0[1],a6=p1[2]-p0[2],a7=p2[2]-p0[2],a8=p3[2]-p0[2];
    R d=a0*(a4*a8-a5*a7)-a1*(a3*a8-a5*a6)+a2*(a3*a7-a4*a6);R gg=1+g*gr[e];Je[e]=d/6/(gg*gg);}
   #pragma omp single
   for(int e=0;e<ne;e++){int*t=T+4*e;R q=Je[e]/4;Vn[t[0]]+=q;Vn[t[1]]+=q;Vn[t[2]]+=q;Vn[t[3]]+=q;}
   #pragma omp for schedule(static)
   for(int e=0;e<ne;e++){int*t=T+4*e;R*p0=x+3*t[0],*p1=x+3*t[1],*p2=x+3*t[2],*p3=x+3*t[3];R a0=p1[0]-p0[0],a1=p2[0]-p0[0],a2=p3[0]-p0[0],a3=p1[1]-p0[1],a4=p2[1]-p0[1],a5=p3[1]-p0[1],a6=p1[2]-p0[2],a7=p2[2]-p0[2],a8=p3[2]-p0[2];R*I=Di+9*e;
    R F0=a0*I[0]+a1*I[3]+a2*I[6],F1=a0*I[1]+a1*I[4]+a2*I[7],F2=a0*I[2]+a1*I[5]+a2*I[8],F3=a3*I[0]+a4*I[3]+a5*I[6],F4=a3*I[1]+a4*I[4]+a5*I[7],F5=a3*I[2]+a4*I[5]+a5*I[8],F6=a6*I[0]+a7*I[3]+a8*I[6],F7=a6*I[1]+a7*I[4]+a8*I[7],F8=a6*I[2]+a7*I[5]+a8*I[8];
    R gg=1+g*gr[e],i1=1/gg,k=1-i1,*n=nt+3*e; // G^-1 = i1 I + (1-i1) n n
    R q0=F0*n[0]+F1*n[1]+F2*n[2],q1=F3*n[0]+F4*n[1]+F5*n[2],q2=F6*n[0]+F7*n[1]+F8*n[2];
    R e0=F0*i1+k*q0*n[0],e1=F1*i1+k*q0*n[1],e2=F2*i1+k*q0*n[2],e3=F3*i1+k*q1*n[0],e4=F4*i1+k*q1*n[1],e5=F5*i1+k*q1*n[2],e6=F6*i1+k*q2*n[0],e7=F7*i1+k*q2*n[1],e8=F8*i1+k*q2*n[2];
    R b0=e0*e0+e1*e1+e2*e2,b1=e0*e3+e1*e4+e2*e5,b2=e0*e6+e1*e7+e2*e8,b4=e3*e3+e4*e4+e5*e5,b5=e3*e6+e4*e7+e5*e8,b8=e6*e6+e7*e7+e8*e8,tr=(b0+b4+b8)/3;
    R J=Je[e]/V0[e];if(J<.25f)J=.25f;R Jn=(Vn[t[0]]/Vn0[t[0]]+Vn[t[1]]/Vn0[t[1]]+Vn[t[2]]/Vn0[t[2]]+Vn[t[3]]/Vn0[t[3]])/4;
    R c3=cbrtf(J),M=mu*(1+(MR-1)*gr[e])/(J*c3*c3),pp=K*(1+(MR-1)*gr[e])*(.8f*(Jn-1)+.2f*(J-1));
    R s0=M*(b0-tr)+pp,s4=M*(b4-tr)+pp,s8=M*(b8-tr)+pp,s1=M*b1,s2=M*b2,s5=M*b5;
    // cofactors: area vectors of the deformed tetrahedron /6 ... force = -sigma . (V grad N)
    R c0=(a4*a8-a5*a7)/6,c1=(a7*a2-a1*a8)/6,c2=(a1*a5-a2*a4)/6,d0=(a5*a6-a3*a8)/6,d1=(a0*a8-a2*a6)/6,d2=(a2*a3-a0*a5)/6,g0=(a3*a7-a4*a6)/6,g1=(a1*a6-a0*a7)/6,g2=(a0*a4-a1*a3)/6;
    R f1x=s0*c0+s1*c1+s2*c2,f1y=s1*c0+s4*c1+s5*c2,f1z=s2*c0+s5*c1+s8*c2,f2x=s0*d0+s1*d1+s2*d2,f2y=s1*d0+s4*d1+s5*d2,f2z=s2*d0+s5*d1+s8*d2,f3x=s0*g0+s1*g1+s2*g2,f3y=s1*g0+s4*g1+s5*g2,f3z=s2*g0+s5*g1+s8*g2;
    R*r=ff+3*t[1];r[0]-=f1x;r[1]-=f1y;r[2]-=f1z;r=ff+3*t[2];r[0]-=f2x;r[1]-=f2y;r[2]-=f2z;r=ff+3*t[3];r[0]-=f3x;r[1]-=f3y;r[2]-=f3z;r=ff+3*t[0];r[0]+=f1x+f2x+f3x;r[1]+=f1y+f2y+f3y;r[2]+=f1z+f2z+f3z;}
   #pragma omp single
   {for(int i=0;i<np;i++){int p=pr[i][0],r=pr[i][1];R n[3],l=0,gp=0,d2=0;for(int k=0;k<3;k++){n[k]=N[3*r+k]-N[3*p+k];l+=n[k]*n[k];}l=1/sqrtf(l+1e-9f);for(int k=0;k<3;k++){n[k]*=l;R z=x[3*p+k]-x[3*r+k];gp+=z*n[k];d2+=z*z;}
     R td=d2-gp*gp;if(gp<.32f&&td<.8f){R q=.9f*(.32f-gp)*(1-td/.8f);for(int k=0;k<3;k++){f[0][3*p+k]+=q*n[k];f[0][3*r+k]-=q*n[k];}}}
    for(int i=0;i<nn;i++){R a=X[3*i],b=x[3*i];if(a>.25f&&b<.15f)f[0][3*i]+=1.5f*(.15f-b);else if(a<-.25f&&b>-.15f)f[0][3*i]-=1.5f*(.15f+b);}}
   #pragma omp for schedule(static)
   for(int i=0;i<nn;i++)for(int k=0;k<3;k++){int q=3*i+k;v[q]=v[q]*(1-.035f*dt)+dt*(f[0][q]+f[1][q])/m[i];if(v[q]>vm)v[q]=vm;else if(v[q]<-vm)v[q]=-vm;x[q]+=dt*v[q];}
  }
  if(s%50==0){double p[3]={0,0,0},M=0;for(int i=0;i<nn;i++){M+=m[i];for(int k=0;k<3;k++)p[k]+=m[i]*v[3*i+k];}for(int i=0;i<nn;i++)for(int k=0;k<3;k++)v[3*i+k]-=p[k]/M;}
 }fclose(o);fprintf(stderr,"done %.0fs\n",omp_get_wtime()-t0);}
