// VERGLAS. Copyright (C) 2026 Kestrafell. SPDX-License-Identifier: GPL-3.0-or-later. Voir LISEZMOI.txt
const fs=require('fs');eval(fs.readFileSync(__dirname+'/sim.js','utf8')+';globalThis.S=SIM');
const {S}=globalThis;const dt=1/60,R=Math.random;
const cl=s=>{const o=structuredClone({...s,ev:[]});return o};
const line=s=>{const a=R()*Math.PI,x=12+R()*76,y=18+R()*114;return[x,y,x+Math.cos(a)*9,y+Math.sin(a)*9]};
const run=(s,t)=>{for(let i=0;i<t/dt&&s.state=='play';i++)S.step(s,dt);s.ev=[]};
function scribble(i,gap){const s=S.make(i);while(s.state=='play'&&s.t<60){S.cut(s,...line(s));run(s,gap)}return s}
function think(i,n,err,react,blind){const s=S.make(i,+(process.env.D??1));if(process.env.H)run(s,1.2);while(s.state=='play'&&s.t<60){let b=null,bv=-1e9;
 for(let k=0;k<n;k++){const m=!blind&&s.marks[k-1],l=m?[m.nx*m.c,m.ny*m.c,m.nx*m.c-m.ny*9,m.ny*m.c+m.nx*9]:line(s),c=cl(s);if(blind){c.glass=[];c.slabs=[];c.mags=[]}let q=k?S.cut(c,...l):{};if(q.why)continue;if(q.mode=='score'){run(c,1.1);S.cut(c,...l);run(c,1.4)}else run(c,2);
  let v=c.state=='lost'?-1e6:0;v+=(S.total(s)-S.total(c))*40+S.area(c.plate)/S.area(s.plate)*70;if(c.state=='won')v+=1000;v+=c.e.filter(e=>e.kind=='mender'&&e.fire>1.5).length*25;
  if(v>bv){bv=v;b=k?l:null}}
 if(b){if(process.env.H){const l=Math.hypot(b[2]-b[0],b[3]-b[1]),x=(b[2]-b[0])/l*30,y=(b[3]-b[1])/l*30;const p=S.make?s.p:0,t=((p.x-b[0])*x+(p.y-b[1])*y)/900,cx=b[0]+x*t,cy=b[1]+y*t;b=[cx-x,cy-y,cx+x,cy+y]}const j=()=>(R()-.5)*2*err;S.cut(s,b[0]+j(),b[1]+j(),b[2]+j(),b[3]+j())}run(s,react)}return s}
if(process.argv[4]){const d={};for(let k=0;k<30;k++){const s=think(+process.argv[3],45,.6,.7);const key=s.state+" v"+s.wave+" "+[...new Set(s.e.map(e=>e.kind))].join("+");d[key]=(d[key]||0)+1}console.log(process.argv[3],d);process.exit()}
const N=+process.argv[2]||200;
const only=process.argv[3];S.LEVELS.forEach((L,i)=>{if(only!=null&&+only!==i)return;const pc=(f,n)=>{let ice=[],w=0,c=0,t=0,p=0,el=0;for(let k=0;k<n;k++){const s=f();if(s.state=='won'){w++;c+=s.cuts;t+=s.t;p+=S.stars(s)[1];ice.push(S.area(s.plate)/s.a0);el+=s.worst<1}}return `${(100*w/n).toFixed(0)}% (${(c/w).toFixed(1)} coupes, ${(t/w).toFixed(1)}s, par ${(100*p/n).toFixed(0)}%, glace ${ice.sort().map(x=>(x*100).toFixed(0))[ice.length>>1]}%, élan ${(100*el/n).toFixed(0)}%)`};
 let one=0;if(!L.waves)for(let k=0;k<3000;k++){const s=S.make(i);if(S.cut(s,...line(s)).why)continue;run(s,4);one+=s.state=='won'}
 console.log(i+1,L.name,'| gribouille',pc(()=>scribble(i,.35),N),'| réfléchi',pc(()=>think(i,45,.6,.7),25),...(L.glass||L.slabs?['| aveugle au verre',pc(()=>think(i,45,.6,.7,true),25)]:[]),'| 1 coupe',(one/30).toFixed(1)+'%')})
