const $=s=>document.querySelector(s); const api='/ .netlify/functions'.replace('/ ','/')+'/session';
let session=null,subjectIndex=0,questionIndex=0,tick=null,saveQueue=Promise.resolve();
const subject=()=>window.TO3_SUBJECTS[subjectIndex];
const localKey=()=>`wptc_to3_${session?.participant?.username||'draft'}`;
function toast(s){const e=$('#toast');e.textContent=s;e.classList.add('show');setTimeout(()=>e.classList.remove('show'),2200)}
async function request(body){const r=await fetch(api,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});const d=await r.json();if(!r.ok)throw new Error(d.error||'Permintaan gagal');return d}
function saveLocal(){if(!session)return;localStorage.setItem(localKey(),JSON.stringify({session,answers:session.answers,updatedAt:Date.now()}))}
function showExam(){ $('#landing').classList.add('hidden');$('#result').classList.add('hidden');$('#exam').classList.remove('hidden');$('#participantName').textContent=session.participant.fullName;$('#participantMeta').textContent=`${session.participant.school} · ${session.participant.destination}`;renderNav();renderQuestion();startClock(); }
function renderNav(){const nav=$('#subjectNav');nav.innerHTML='';window.TO3_SUBJECTS.forEach((s,i)=>{const b=document.createElement('button');b.textContent=s.name;b.className=(i===subjectIndex?'active ':'')+(Object.keys(session.answers[s.id]||{}).length===s.count?'done':'');b.onclick=()=>{subjectIndex=i;questionIndex=0;renderNav();renderQuestion()};nav.append(b)})}
function renderQuestion(){const s=subject(),order=session.questionOrder[s.id]||Array.from({length:s.count},(_,i)=>i+1),q=order[questionIndex];$('#subjectTitle').textContent=s.name;$('#questionTitle').textContent=`Nomor ${q}`;$('#progress').textContent=`${questionIndex+1} dari ${s.count} · ${Object.keys(session.answers[s.id]||{}).length} terjawab`;const src=$('#sourcePages');src.innerHTML='';s.pages.forEach((p,i)=>{const im=document.createElement('img');im.loading='lazy';im.alt=`Lembar sumber ${s.name} halaman ${i+1}`;im.src='/assets/source-pages/'+p;src.append(im)});
src.closest('details')?.setAttribute('open', '');
const answers=$('#answers');answers.innerHTML='';s.options.forEach(a=>{const b=document.createElement('button');b.type='button';b.className='answer'+(session.answers[s.id]?.[q]===a?' selected':'');b.textContent=a;b.onclick=()=>choose(q,a);answers.append(b)});$('#prevQ').disabled=questionIndex===0&&subjectIndex===0;$('#nextQ').textContent=questionIndex===s.count-1?(subjectIndex===7?'Selesai':'Mapel berikutnya'):'Berikutnya';}
function choose(q,a){
  const s=subject();
  session.answers[s.id]=session.answers[s.id]||{};
  session.answers[s.id][q]=a;
  saveLocal();

  saveQueue=saveQueue.then(()=>request({
    action:'save',
    sessionId:session.id,
    subject:s.id,
    question:q,
    answer:a
  })).catch(()=>{
    toast('Jawaban tersimpan di perangkat; akan disinkronkan saat internet kembali.');
  });

  if(questionIndex<s.count-1){
    questionIndex++;
  }else if(subjectIndex<window.TO3_SUBJECTS.length-1){
    subjectIndex++;
    questionIndex=0;
  }

  renderNav();
  renderQuestion();
}
$('#nextQ').onclick=()=>{if(questionIndex<subject().count-1)questionIndex++;else if(subjectIndex<7){subjectIndex++;questionIndex=0}else{finish(false);return}renderNav();renderQuestion()};
function startClock(){clearInterval(tick);const draw=()=>{const ms=Math.max(0,session.deadline-Date.now()),sec=Math.ceil(ms/1000);$('#timer').textContent=`${String(Math.floor(sec/60)).padStart(2,'0')}:${String(sec%60).padStart(2,'0')}`;if(ms<=0){clearInterval(tick);finish(true)}};draw();tick=setInterval(draw,1000)}
async function syncLocal(){const d=JSON.parse(localStorage.getItem(localKey())||'{}');for(const [sid,qs] of Object.entries(d.answers||{})){for(const [q,a] of Object.entries(qs)){if(session.answers[sid]?.[q]!==a){try{await request({action:'save',sessionId:session.id,subject:sid,question:Number(q),answer:a});session.answers[sid]=session.answers[sid]||{};session.answers[sid][q]=a}catch{}}}}saveLocal()}
async function finish(force){try{await saveQueue;const r=await request({action:'finish',sessionId:session.id,force});clearInterval(tick);$('#exam').classList.add('hidden');$('#result').classList.remove('hidden');$('#resultCode').textContent=r.resultCode;localStorage.removeItem(localKey())}catch(e){toast(e.message)}}
$('#finishBtn').onclick=()=>{const total=window.TO3_SUBJECTS.reduce((n,s)=>n+s.count,0),done=window.TO3_SUBJECTS.reduce((n,s)=>n+Object.keys(session.answers[s.id]||{}).length,0);if(done<total){toast(`Masih ada ${total-done} soal belum dijawab.`);return}if(confirm('Akhiri ujian dan buat kode hasil?'))finish(false)};
$('#copyCode').onclick=()=>navigator.clipboard.writeText($('#resultCode').textContent).then(()=>toast('Kode hasil disalin.')).catch(()=>toast('Silakan salin kode secara manual.'));
$('#destination').onchange=()=>$('#otherWrap').classList.toggle('hidden',$('#destination').value!=='Kedinasan lain');
$('#startForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.currentTarget);let dest=f.get('destination');if(dest==='Kedinasan lain')dest=String(f.get('otherDestination')||'').trim();try{const d=await request({action:'start',participant:{fullName:f.get('fullName'),username:f.get('username'),school:f.get('school'),destination:dest,integrity:f.get('integrity')==='on'}});session=d.session;localStorage.setItem('wptc_to3_last_username',session.participant.username);await syncLocal();showExam();if(d.resumed)toast('Sesi lama ditemukan. Ujian dilanjutkan tanpa mengulang waktu.')}catch(err){toast(err.message)}};
$('#resumeBtn').onclick=async()=>{const username=prompt('Masukkan username yang digunakan saat memulai ujian:');if(!username)return;try{const d=await request({action:'resume',username});session=d.session;if(session.status==='completed'){ $('#landing').classList.add('hidden');$('#result').classList.remove('hidden');$('#resultCode').textContent=session.resultCode;return;}await syncLocal();showExam();toast('Sesi ditemukan dan dilanjutkan.')}catch(e){const d=JSON.parse(localStorage.getItem(`wptc_to3_${username}`)||'null');if(d?.session?.participant?.username?.toLowerCase()===username.toLowerCase()){session=d.session;if(session.status==='completed'){ $('#landing').classList.add('hidden');$('#result').classList.remove('hidden');$('#resultCode').textContent=session.resultCode;return;}showExam();toast('Dilanjutkan dari penyimpanan perangkat. Jawaban akan disinkronkan saat internet kembali.')}else toast(e.message)}};
window.addEventListener('online',()=>{if(session&&session.status==='active')syncLocal().then(()=>toast('Sinkronisasi jawaban selesai.'))});
