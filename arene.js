// VERGLAS. Copyright (C) 2026 Kestrafell. SPDX-License-Identifier: GPL-3.0-or-later. Voir LISEZMOI.txt
// node arene.js [joueurs par profil] : des joueurs simulés aux profils variés font les 30 niveaux dans l'ordre, avec la vitesse adaptée du vrai jeu
const fs=require('fs'),{fork}=require('child_process'),os=require('os');
// n : traits envisagés, err : imprécision du doigt, pause : secondes entre deux traits, geste : secondes entre la décision et le trait
const PROFILS={'Enfant qui découvre':{n:4,err:6,pause:1.8,geste:.45},'Débutant lent':{n:7,err:4,pause:2.4,geste:.45},'Prudent':{n:18,err:2.5,pause:2.8,geste:.35},'Joueur moyen':{n:12,err:3,pause:1.4,geste:.3},'Tête brûlée':{n:4,err:4,pause:.55,geste:.2},'Rapide et précis':{n:18,err:2,pause:.8,geste:.2},'Expert':{n:30,err:1.2,pause:.6,geste:.15}};
const MAX=15; // essais avant d'abandonner un niveau et de passer au suivant
if(process.argv[2]!=='w'){
 const par=+process.argv[2]||8,noms=Object.keys(PROFILS),jobs=[],R={},t0=Date.now();for(let k=0;k<par;k++)for(const p of noms)jobs.push(p);
 let live=0;for(let c=0;c<os.cpus().length;c++){const w=fork(__filename,['w']);live++;const nx=()=>jobs.length?w.send(jobs.shift()):(w.kill(),--live||(fs.writeFileSync(process.env.SORTIE||os.tmpdir()+'/arene.json',JSON.stringify(R)),show(R),console.log(Math.round((Date.now()-t0)/1000)+' s')));w.on('message',([p,r])=>{(R[p]??=[]).push(r);nx()});nx()}
 const med=a=>{a=[...a].sort((x,y)=>x-y);return a[a.length>>1]},V=['Pantoufle','Luge','Patinette','Toboggan','Bobsleigh','Fusée','Éclair givré','Comète'];
 function show(R){eval(fs.readFileSync(__dirname+'/sim.js','utf8')+';globalThis.S=SIM');
  for(const p of noms){const a=R[p];if(!a)continue;const v=Array(8).fill(0);a.forEach(j=>j.forEach(l=>v[l.v]++));const tot=a.length*30;
   console.log(`${p} : ${Math.round(a.flat().filter(l=>l.g).length/tot*100)} % des niveaux réussis en ${MAX} essais au plus, ${(a.flat().reduce((s,l)=>s+l.e,0)/tot).toFixed(1)} essais par niveau, vitesse finale ${v.map((n,i)=>n?V[i]+' '+Math.round(n/tot*100)+' %':'').filter(Boolean).join(', ')}`)}
  console.log('\nNiveau : essais en moyenne par profil (× = part des joueurs qui abandonnent)\n'+' '.repeat(22)+noms.map(p=>p.slice(0,8).padStart(11)).join(''));
  for(let i=0;i<30;i++)console.log((i+1+'. '+S.LEVELS[i].name).slice(0,21).padEnd(22)+noms.map(p=>{const a=(R[p]||[]).map(j=>j[i]);if(!a.length)return'';const x=a.filter(l=>!l.g).length/a.length;return((a.reduce((s,l)=>s+l.e,0)/a.length).toFixed(1)+(x?' ×'+Math.round(x*100):'')).padStart(11)}).join(''));}
}else{
 eval(fs.readFileSync(__dirname+'/sim.js','utf8')+';globalThis.S=SIM');const {S}=globalThis,R=Math.random,dt=1/60,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
 const run=(s,t)=>{for(let i=0;i<t/dt&&s.state==='play';i++)S.step(s,dt);s.ev=[]},copie=s=>structuredClone({...s,ev:[]});
 const trait=s=>{const a=R()*Math.PI,x=12+R()*76,y=18+R()*114;return[x,y,x+Math.cos(a)*9,y+Math.sin(a)*9]};
 const haste=d=>1.15*(1+.3*Math.max(0,d-1)),rank=d=>[.2,.35,.65,1,1.6,2.2,3.2,1e9].findIndex(q=>d<q);
 const partie=(i,d,P,note)=>{const s=S.make(i,d),h=haste(d);run(s,P.pause*h);while(s.state==='play'&&s.t<90){let b=null,bv=-1e9;
   for(let k=0;k<P.n;k++){const m=s.marks[k-1],l=m?[m.nx*m.c,m.ny*m.c,m.nx*m.c-m.ny*9,m.ny*m.c+m.nx*9]:trait(s),c=copie(s);let q=k?S.cut(c,...l):{};if(q.why)continue;if(q.mode==='score'){run(c,P.pause*h);S.cut(c,...l)}run(c,1.4);
    let v=c.state==='lost'?-1e6:0;v+=(S.total(s)-S.total(c))*40+S.area(c.plate)/S.area(s.plate)*70;if(c.state==='won')v+=1000;v+=c.e.filter(e=>e.kind==='mender'&&e.fire>1.5).length*25;if(v>bv){bv=v;b=k?l:null}}
   const attente=P.pause*(.7+R()*.6);if(b){run(s,P.geste*h);if(s.state!=='play')break;const j=()=>(R()-.5)*2*P.err,l=Math.hypot(b[2]-b[0],b[3]-b[1]),x=(b[2]-b[0])/l*30,y=(b[3]-b[1])/l*30,t=((s.p.x-b[0])*x+(s.p.y-b[1])*y)/900,cx=b[0]+x*t,cy=b[1]+y*t;const q=S.cut(s,cx-x+j(),cy-y+j(),cx+x+j(),cy+y+j());if(!q.why)note(attente+P.geste)}
   run(s,attente*h)}return s};
 process.on('message',p=>{const P=PROFILS[p],react=[],form={},out=[];let mood=0;
  const tempo=i=>{const q=[...react].sort((a,b)=>a-b),m=q[q.length>>1],quick=react.length<3?.5:clamp((3.2-m)/2.4),v=clamp(.15+quick*.7+mood+(form[i]||0),0,1.2);return Math.round((v<.7?v:.7+(v-.7)*3.4)*100)/100};
  for(let i=0;i<30;i++){let e=0,g=false,d;while(e<MAX&&!g){d=tempo(i);const s=partie(i,d,P,w=>{react.push(Math.min(8,+w.toFixed(2)));if(react.length>12)react.shift()});e++;g=s.state==='won';form[i]=clamp((form[i]||0)+(g?.12:-.14),-.7,.4);mood=clamp(mood+(g?.04:-.02),-.2,.3)}out.push({g:+g,e,v:rank(d),d})}
  process.send([p,out])});
}
