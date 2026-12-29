// VERGLAS. Copyright (C) 2026 Kestrafell. SPDX-License-Identifier: GPL-3.0-or-later. Voir LISEZMOI.txt
const fs=require('fs');eval(fs.readFileSync(__dirname+'/sim.js','utf8')+';globalThis.S=SIM');
const {S}=globalThis,R=Math.random,i=+process.argv[2];
const run=(s,t)=>{for(let k=0;k<t*60&&s.state=='play';k++)S.step(s,1/60);s.ev=[]};
let beam=[S.make(i)],hist=[],won=null;
for(let d=1;d<=10&&!won;d++){const next=[];
 for(const s of beam)for(let k=0;k<90;k++){const a=R()*Math.PI,x=12+R()*76,y=18+R()*114,c=structuredClone(s);
  c.log=[...(s.log||[]),[c.t,x,y,x+Math.cos(a)*9,y+Math.sin(a)*9]];
  if(S.cut(c,...c.log.at(-1).slice(1)).why)continue;run(c,.8+R()*.9);if(c.state=='lost')continue;
  const f=structuredClone(c);run(f,2.5);if(f.state=='lost')continue; if(f.state=='won')c.fin=f;
  c.v=-f.e.length*45+S.area(c.plate)/c.a0*60-Math.hypot(c.p.x-50,c.p.y-75)*.1+(c.fin?1e4-c.fin.worst*100:0);next.push(c)}
 next.sort((a,b)=>b.v-a.v);beam=next.slice(0,40);
 const w=next.filter(c=>c.fin);if(w.length)won={n:d,t:w[0].fin.t.toFixed(1),arret:w[0].fin.worst.toFixed(1),variantes:w.length,sur:next.length}}
console.log(i+1,S.LEVELS[i].name,JSON.stringify(won)||'AUCUNE SOLUTION, survivants '+beam.length);
if(won&&process.argv[3])console.log(JSON.stringify(beam[0].log));
