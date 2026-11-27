import { getStore } from '@netlify/blobs';
import { createHash, randomBytes } from 'node:crypto';
const store = getStore('wptc-to3-2026');
const ORDER = [ ['twk',25],['pu',25],['polri',25],['tni',25],['bi',25],['en',25],['math',20],['psych',25] ];
const OPTIONS = {twk:'ABCDE',pu:'ABCDE',polri:'ABCDE',tni:'ABCDE',bi:'ABCDE',en:'ABCD',math:'ABCD',psych:'ABCDE'};
const json = (statusCode, body) => new Response(JSON.stringify(body), {
  status: statusCode,
  headers: {
    'content-type': 'application/json',
    'cache-control': 'no-store',
    'access-control-allow-origin': '*',
    'access-control-allow-headers': 'content-type,authorization',
    'access-control-allow-methods': 'POST,OPTIONS'
  }
});
const userKey = u => 'user:'+createHash('sha256').update(String(u).trim().toLowerCase()).digest('hex');
const shuffle = a => { const x=[...a]; for(let i=x.length-1;i>0;i--){const j=randomBytes(4).readUInt32BE(0)%(i+1);[x[i],x[j]]=[x[j],x[i]];} return x; };
const readSession = async id => await store.get('session:'+id,{type:'json'});
export default async (req) => {
 if(req.method==='OPTIONS') return json(200,{ok:true});
 if(req.method!=='POST') return json(405,{error:'Method not allowed'});
 try {
  const body=await req.json(); const action=body.action;
  if(action==='start'){
   const p=body.participant||{}; const username=String(p.username||'').trim();
   if(!username||!p.fullName||!p.school||!p.destination||p.integrity!==true) return json(400,{error:'Data peserta dan Pakta Integritas wajib lengkap.'});
   const uk=userKey(username); const existing=await store.get(uk,{type:'text'});
   if(existing){ const s=await readSession(existing); if(s) return json(200,{ok:true,session:s,resumed:true}); }
   const now=Date.now(), id=randomBytes(18).toString('hex');
   const questionOrder={}; for(const [sid,n] of ORDER) questionOrder[sid]=shuffle(Array.from({length:n},(_,i)=>i+1));
   const session={id,participant:{fullName:String(p.fullName).trim(),username,school:String(p.school).trim(),destination:String(p.destination).trim()},status:'active',startedAt:now,deadline:now+90*60*1000,questionOrder,answers:{},updatedAt:now};
   await store.setJSON('session:'+id,session); await store.set(uk,id);
   return json(200,{ok:true,session,resumed:false});
  }
  if(action==='resume'){
   const username=String(body.username||'').trim(); if(!username) return json(400,{error:'Username wajib diisi.'});
   const id=await store.get(userKey(username),{type:'text'}); if(!id) return json(404,{error:'Sesi dengan username tersebut tidak ditemukan.'});
   const s=await readSession(id); if(!s) return json(404,{error:'Sesi tidak ditemukan.'});
   return json(200,{ok:true,session:s});
  }
  if(action==='save'){
   const {sessionId,subject,question,answer}=body; const s=await readSession(sessionId);
   if(!s) return json(404,{error:'Sesi tidak ditemukan.'});
   if(s.status!=='active'||Date.now()>s.deadline) return json(410,{error:'Waktu ujian telah berakhir.'});
   const count=ORDER.find(x=>x[0]===subject)?.[1];
   if(!count||!Number.isInteger(question)||question<1||question>count||!OPTIONS[subject].includes(answer)) return json(400,{error:'Jawaban tidak valid.'});
   s.answers[subject]=s.answers[subject]||{}; s.answers[subject][question]=answer; s.updatedAt=Date.now();
   await store.setJSON('session:'+sessionId,s);
   return json(200,{ok:true,savedAt:s.updatedAt});
  }
  if(action==='finish'){
   const s=await readSession(body.sessionId); if(!s) return json(404,{error:'Sesi tidak ditemukan.'});
   if(s.status==='completed') return json(200,{ok:true,resultCode:s.resultCode});
   const all=ORDER.reduce((n,[sid])=>n+Object.keys(s.answers[sid]||{}).length,0);
   const total=ORDER.reduce((n,x)=>n+x[1],0);
   if(Date.now()<s.deadline && all<total && body.force!==true) return json(409,{error:'Masih ada jawaban yang belum diisi.',answered:all,total});
   const code='TO3-'+randomBytes(9).toString('hex').toUpperCase();
   s.status='completed'; s.finishedAt=Date.now(); s.resultCode=code; s.updatedAt=Date.now();
   const result={exam:'TO3-BIMTEK-WPTC-2026',participant:s.participant,startedAt:s.startedAt,finishedAt:s.finishedAt,answers:s.answers,questionOrder:s.questionOrder};
   await store.setJSON('result:'+code,result); await store.setJSON('session:'+s.id,s);
   return json(200,{ok:true,resultCode:code});
  }
  return json(400,{error:'Aksi tidak dikenal.'});
 } catch(e){ return json(500,{error:'Terjadi kesalahan server.',detail:e.message}); }
};
