/* المزامنة مع Supabase: دخول، تحميل، حفظ مع دمج التعديلات، تحديث دوري */
Object.assign(S,{cl:{on:false,rev:0,role:'',email:'',base:null,ro:false,busy:false,st:'off'}});
const CL_POLL=20000;
const clJ=JSON.stringify;
const clCanon=v=>Array.isArray(v)?'['+v.map(clCanon).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).sort().map(k=>clJ(k)+':'+clCanon(v[k])).join(',')+'}':clJ(v);
const clStats=d=>{let c=0,u=0;for(const p of Object.values(d.projects||{})){c+=(p.contracts||[]).length;u+=(p.units||[]).length}return{مشاريع:Object.keys(d.projects||{}).length,عقود:c,وحدات:u,'وحدات للرسوم':(d.feeUnits||[]).length}};

/* ---- دمج ثلاثي: base = آخر نسخة متزامنة، t = نسخة الآخرين، m = نسختي ---- */
function clMerge(b,t,m,depth,path,conf,pref){
  if(clJ(m)===clJ(t))return t;
  if(clJ(m)===clJ(b))return t;
  if(clJ(t)===clJ(b))return m;
  const isO=x=>x&&typeof x==='object'&&!Array.isArray(x);
  const fail=()=>{conf.push({p:path});return pref==='mine'?m:t};
  if(depth<=0)return fail();
  if(isO(b)&&isO(t)&&isO(m)){
    const o={};
    for(const k of new Set([...Object.keys(b),...Object.keys(t),...Object.keys(m)])){
      const hb=k in b,ht=k in t,hm=k in m,p=path+'/'+k;
      if(!hb){ // مضاف
        if(ht&&hm){o[k]=clJ(t[k])===clJ(m[k])?t[k]:(conf.push({p}),pref==='mine'?m[k]:t[k])}else o[k]=ht?t[k]:m[k];continue}
      if(!hm){if(clJ(t[k])===clJ(b[k]))continue;conf.push({p,del:'mine'});if(pref==='mine')continue;o[k]=t[k];continue}
      if(!ht){if(clJ(m[k])===clJ(b[k]))continue;conf.push({p,del:'theirs'});if(pref!=='mine')continue;o[k]=m[k];continue}
      o[k]=clMerge(b[k],t[k],m[k],depth-1,p,conf,pref)}
    return o}
  const idd=a=>Array.isArray(a)&&a.every(x=>x&&typeof x==='object'&&x.id!=null);
  if(idd(b)&&idd(t)&&idd(m)){
    const mp=a=>new Map(a.map(x=>[String(x.id),x])),B=mp(b),T=mp(t),M=mp(m),out=[];
    const ids=[...T.keys(),...[...M.keys()].filter(k=>!T.has(k))];
    for(const id of ids){
      const hb=B.has(id),ht=T.has(id),hm=M.has(id),p=path+'/'+id;
      if(!hb){if(ht&&hm){out.push(clJ(T.get(id))===clJ(M.get(id))?T.get(id):(conf.push({p}),pref==='mine'?M.get(id):T.get(id)))}else out.push(ht?T.get(id):M.get(id));continue}
      if(!hm){if(clJ(T.get(id))===clJ(B.get(id)))continue;conf.push({p,del:'mine'});if(pref!=='mine')out.push(T.get(id));continue}
      out.push(clMerge(B.get(id),T.get(id),M.get(id),depth-1,p,conf,pref))}
    for(const id of B.keys())if(!ids.includes(id)&&!T.has(id)&&M.has(id)&&clJ(M.get(id))!==clJ(B.get(id))){conf.push({p:path+'/'+id,del:'theirs'});if(pref==='mine')out.push(M.get(id))}
    return out}
  return fail();
}
function clLabel(p){
  const a=p.split('/').filter(Boolean),db=S.db;let s='';
  if(a[0]==='projects'&&db.projects[a[1]]){const pr=db.projects[a[1]];s=pr.name;
    if(a[2]==='contracts'){const c=(pr.contracts||[]).find(x=>String(x.id)===a[3]);s+=' / عقد '+(c?c.unit+' — '+(c.tenant||''):a[3])}
    else if(a[2]==='units'){const u=(pr.units||[]).find(x=>String(x.id)===a[3]);s+=' / وحدة '+(u?u.no:a[3])}
    else if(a[2])s+=' / '+a[2]}
  else s=a.slice(0,3).join(' / ');
  return s;
}

/* ---- حالة المزامنة: تُعرض في أسفل القائمة الجانبية فوق «تسجيل الخروج» (لا شارة عائمة) ---- */
function clBadge(st,msg){S.cl.st=st;S.cl.stm=msg||'';const w=document.querySelector('#nav .who');if(w)w.outerHTML=clWho()}
function clWho(){
  if(!S.cl.on)return '';
  const c={ok:'#7fe0a8',sync:'#f2d98a',err:'#ff9d9d',ro:'#cfd6e4'}[S.cl.st]||'#cfd6e4';
  const t={ok:'☁ متزامن',sync:'☁ جارٍ المزامنة…',err:'☁ تعذّرت المزامنة',ro:'☁ للاطلاع فقط'}[S.cl.st]||'';
  const role=S.cl.role?clRoleL(S.cl.role):'';
  return `<div class="who" title="${esc(S.cl.email||'')} · v${S.cl.rev}">${esc(S.cl.name||S.cl.email||'')}${role?' · '+esc(role):''}${t?`<br><small style="color:${c}">${esc(t+(S.cl.stm?' — '+S.cl.stm:''))}</small>`:''}</div>`;
}

/* ---- شاشة الدخول (تحجب التطبيق حتى النجاح؛ لا يوجد وضع بلا دخول) ---- */
const clApply=v=>{S.cl.email=v.email;S.cl.role=v.role;S.cl.name=v.name||''};
async function clGate(msg){
  const sv=(await native.cloud('saved')).v||{};
  if(!msg&&sv.hasPw){const r=await native.cloud('autologin');if(r.ok){clApply(r.v);return true}msg=r.m==='NO_SAVED'?'':r.m}
  return new Promise(res=>{
    document.getElementById('clg')?.remove();
    const g=document.createElement('div');g.id='clg';
    g.style.cssText='position:fixed;inset:0;z-index:200;background:#edf0f3;display:flex;align-items:center;justify-content:center;direction:rtl;font-family:inherit';
    g.innerHTML=`<form style="background:#fff;border-radius:14px;padding:26px;width:350px;box-shadow:0 8px 30px #0003;display:grid;gap:10px"><h2 style="margin:0">تسجيل الدخول</h2><p style="margin:0;color:#667">سجّل الدخول لفتح بيانات الأملاك.</p>
<input id="clg_e" type="email" autocomplete="username" placeholder="البريد الإلكتروني" style="direction:ltr;padding:9px" required>
<div style="position:relative"><input id="clg_p" type="password" autocomplete="current-password" placeholder="كلمة المرور" style="direction:ltr;padding:9px;width:100%;box-sizing:border-box" required></div>
<label style="display:flex;gap:6px;align-items:center;font-size:13px"><input type="checkbox" id="clg_s"> إظهار كلمة المرور</label>
<label style="display:flex;gap:6px;align-items:center;font-size:13px"><input type="checkbox" id="clg_r" ${sv.canSave===false?'disabled':'checked'}> ${sv.canSave===false?'حفظ كلمة المرور غير متاح على هذا الجهاز':'حفظ البريد وكلمة المرور على هذا الجهاز (دخول تلقائي)'}</label>
<div id="clg_m" style="color:#a33;min-height:18px;font-size:13px">${esc(msg||'')}</div><button class="btn p" type="submit">دخول</button></form>`;
    document.body.appendChild(g);
    const E=g.querySelector('#clg_e'),P=g.querySelector('#clg_p');
    E.value=sv.email||S.cl.email||'';(E.value?P:E).focus();
    g.querySelector('#clg_s').onchange=e=>{P.type=e.target.checked?'text':'password'};
    g.querySelector('form').onsubmit=async e=>{e.preventDefault();const m=g.querySelector('#clg_m');m.style.color='#667';m.textContent='جارٍ الدخول…';
      const r=await native.cloud('login',E.value,P.value,g.querySelector('#clg_r').checked);
      if(r.ok){clApply(r.v);g.remove();res(true)}else{m.style.color='#a33';m.textContent=r.m||'تعذّر الدخول'}};
  });
}

/* ---- تحميل من السحابة ---- */
async function clPull(first){
  let r=await native.cloud('get');
  if(!r.ok&&r.e==='AUTH'){if(!await clGate('انتهت الجلسة، سجّل الدخول من جديد'))return false;r=await native.cloud('get')}
  if(!r.ok){toast('تعذّر الاتصال بالسحابة: '+r.m);clBadge('err');return false}
  const rl=await native.cloud('role');if(rl.ok)S.cl.role=rl.v||'';S.cl.ro=clIsRO(S.cl.role);
  if(!r.v){ // السحابة فارغة
    if(S.cl.role==='admin'){ // السحابة فارغة: رفع تلقائي لمرة واحدة (لا يستبدل شيئًا)
      clBadge('sync','رفع البيانات…');const m=await clUpload();toast(m.slice(0,160));
      if(/^✔/.test(m)){S.cl.lastUp=m;return true}clBadge('err','فشل الرفع الأولي');return true}
    toast('لا توجد بيانات على السحابة بعد');return true}
  if(first||!S.cl.base){try{await native.backupPre('cloud')}catch{}}
  S.db=normalize(r.v.data);S.cl.rev=r.v.rev;S.cl.base=structuredClone(r.v.data);dirty=false;
  try{await native.save(S.db)}catch{}
  clBadge(S.cl.ro?'ro':'ok');return true;
}


/* رفع النسخة المحلية إلى السحابة مع التحقق بالمقارنة الكاملة */
async function clUpload(){
  await flush();const g=await native.cloud('get');if(!g.ok)return 'تعذّرت القراءة: '+g.m;
  const base=g.v?g.v.rev:0;
  try{await native.backupPre(g.v?'cloud-overwrite':'cloud-first')}catch{}
  const sent=structuredClone(S.db),want=clCanon(JSON.parse(JSON.stringify(sent))),r=await native.cloud('save',sent,base);
  if(!r.ok)return r.e==='REV_CONFLICT'?'تغيّرت السحابة أثناء الرفع، أعد المحاولة':'فشل الرفع: '+r.m;
  const v=await native.cloud('get');
  const same=v.ok&&v.v&&clCanon(v.v.data)===want;
  S.cl.rev=r.v;S.cl.base=sent;clBadge('ok');
  const a=clStats(sent),c=v.ok&&v.v?clStats(v.v.data):{};
  return (same?'✔ رُفعت البيانات والمطابقة 100%. ':'⚠ رُفعت لكن المقارنة لم تتطابق تمامًا! ')+'المحلي: '+Object.entries(a).map(([k,x])=>k+' '+x).join('، ')+' | السحابة: '+Object.entries(c).map(([k,x])=>k+' '+x).join('، ');
}


/* مقارنة كاملة بين نسخة هذا الجهاز ونسخة السحابة مع قائمة الفروق */
async function clCompare(){
  if(dirty)await flush();
  const g=await native.cloud('get');if(!g.ok||!g.v)return 'تعذّرت قراءة السحابة'+(g.m?': '+g.m:'');
  const mine=JSON.parse(JSON.stringify(S.db)),cl=g.v.data,diffs=[];
  const d=(a,b,p)=>{if(diffs.length>=15||clJ(a)===clJ(b))return;
    if(a&&b&&typeof a==='object'&&typeof b==='object'&&Array.isArray(a)===Array.isArray(b)){
      const ks=Array.isArray(a)&&a.every(x=>x&&x.id!=null)&&b.every(x=>x&&x.id!=null)?null:null;
      for(const k of new Set([...Object.keys(a),...Object.keys(b)]))d(a[k],b[k],p+'/'+k)}
    else diffs.push(clLabel(p)+' ← '+p.split('/').slice(-1)[0]+': هنا «'+String(clJ(a)).slice(0,40)+'» / السحابة «'+String(clJ(b)).slice(0,40)+'»')};
  const same=clCanon(mine)===clCanon(cl);
  if(!same)d(mine,cl,'');
  const a=clStats(mine),c=clStats(cl);
  return (same?'✔ مطابقة تامة 100% بين هذا الجهاز والسحابة (رقم النسخة '+g.v.rev+'). ':'⚠ يوجد اختلاف بين هذا الجهاز والسحابة (رقم السحابة '+g.v.rev+', رقمك '+S.cl.rev+'). ')
   +'هنا: '+Object.entries(a).map(([k,x])=>k+' '+x).join('، ')+' | السحابة: '+Object.entries(c).map(([k,x])=>k+' '+x).join('، ')
   +(diffs.length?'\nالفروق (أول '+diffs.length+'):\n'+diffs.join('\n'):'');
}

/* ---- رفع التعديلات مع الدمج ---- */
async function clPush(){
  if(!S.cl.on||S.cl.ro||S.cl.busy)return;
  S.cl.busy=true;clBadge('sync');
  try{
    for(let i=0;i<4;i++){
      const sent=structuredClone(S.db),r=await native.cloud('save',sent,S.cl.rev); // اللقطة المُرسلة هي الأساس، لا ما تغيّر أثناء الإرسال
      if(r.ok){S.cl.rev=r.v;S.cl.base=sent;clBadge('ok');return}
      if(r.e==='REV_CONFLICT'){if(!await clResolve())return;continue}
      if(r.e==='AUTH'){S.cl.busy=false;if(await clGate('انتهت الجلسة، سجّل الدخول لحفظ تعديلاتك')){dirty=true;persist()}return}
      if(r.e==='FORBIDDEN'){S.cl.ro=true;clBadge('ro');toast('ليس لديك صلاحية التعديل. تعديلاتك محفوظة محليًا فقط');return}
      dirty=true;clBadge('err');toast('تعذّر الحفظ على السحابة: '+r.m);return}
    dirty=true;clBadge('err');toast('تعذّر الحفظ بسبب تعديلات متزامنة، أعد المحاولة');
  }finally{S.cl.busy=false}
}
async function clResolve(){
  const g=await native.cloud('get');if(!g.ok||!g.v){dirty=true;clBadge('err');toast('تعذّر قراءة آخر نسخة من السحابة');return false}
  const conf=[],merged=clMerge(S.cl.base||g.v.data,g.v.data,S.db,8,'',conf,'theirs');
  const mine=S.db;
  S.db=normalize(merged);S.cl.rev=g.v.rev;S.cl.base=structuredClone(g.v.data);render();
  if(conf.length)clConflictDlg(conf,mine,g.v);
  else toast('دُمجت تعديلاتك مع تعديلات مستخدم آخر تلقائيًا');
  return true;
}
function clConflictDlg(conf,mine,theirs){
  const L=conf.map(c=>`<li>${esc(clLabel(c.p))}${c.del==='mine'?' <small>(حذفتَه أنت وعدّله غيرك)</small>':c.del==='theirs'?' <small>(حذفه غيرك وعدّلته أنت)</small>':''}</li>`).join('');
  $('#stm').innerHTML=`<div class="dh"><div><h2>تعارض في التعديلات</h2><p>عدّل مستخدم آخر ${conf.length} عنصرًا عدّلتَه أنت أيضًا</p></div><button class="x" data-a="sclose" aria-label="إغلاق">✕</button></div><div class="db"><p>دُمجت بقية تعديلاتك تلقائيًا. في العناصر التالية اعتُمدت <b>نسخة المستخدم الآخر</b>:</p><ul>${L}</ul><div class="acts"><button class="btn" data-a="sclose">أبقِ نسخة الآخر</button><button class="btn p" data-a="clMine">اعتمد نسختي في هذه العناصر</button></div></div>`;
  S.cl._cf={mine,theirs};$('#stm').showModal();
}
act.clMine=()=>{const x=S.cl._cf;if(!x)return;const conf=[];
  S.db=normalize(clMerge(S.cl.base,x.theirs.data,x.mine,8,'',conf,'mine'));S.cl._cf=null;$('#stm').close();dirty=true;persist();render();toast('اعتُمدت نسختك في المتعارضات')};

/* ---- تحديث دوري من تعديلات الآخرين ---- */
async function clPoll(){
  if(!S.cl.on||S.cl.busy||!S.cl.base)return;
  if(dirty)return;
  const r=await native.cloud('rev');
  if(!r.ok){if(r.e!=='AUTH')clBadge('err');return}
  if(!r.v||r.v.rev<=S.cl.rev){if(S.cl.st==='err')clBadge(S.cl.ro?'ro':'ok');return}
  if(document.querySelector('dialog[open]'))return; // لا نقاطع نافذة مفتوحة
  const g=await native.cloud('get');if(!g.ok||!g.v||dirty)return;
  S.db=normalize(g.v.data);S.cl.rev=g.v.rev;S.cl.base=structuredClone(g.v.data);
  try{await native.save(S.db)}catch{}
  render();clBadge(S.cl.ro?'ro':'ok');toast('تم تحديث البيانات: عدّلها مستخدم آخر');
}
setInterval(()=>clPoll().catch(()=>{}),CL_POLL);

/* ---- الإقلاع: لا يُعرض شيء قبل نجاح الدخول وتحميل بيانات السحابة ---- */
async function clBoot(){
  const s=await native.cloud('status');
  if(!s.ok||s.v.skip)return; // RENT_NO_LOGIN=1 للاختبارات الآلية فقط
  S.cl.on=true;S.cl.email=s.v.email||'';
  let msg='';
  for(;;){
    const st=(await native.cloud('status')).v||{};
    if(!st.signed){if(!await clGate(msg))continue}
    else{const rl=await native.cloud('role');if(rl.ok){const sv=(await native.cloud('saved')).v||{};S.cl.role=rl.v||'';S.cl.ro=clIsRO(S.cl.role);S.cl.name=sv.name||'';S.cl.email=st.email||S.cl.email}}
    if(await clPull(true))return;
    msg='تعذّر تحميل البيانات من السحابة. تحقق من الإنترنت ثم سجّل الدخول من جديد.';
    await native.cloud('logout');
  }
}

/* ---- نافذة الإعداد ---- */
async function clDlg(){
  const s=(await native.cloud('status')).v||{};
  const h=await(S.cl.on&&S.cl.role==='admin'?native.cloud('hist'):Promise.resolve({ok:false}));
  const hist=h.ok&&h.v?h.v:[];
  $('#stm').innerHTML=`<div class="dh"><div><h2>الاتصال بقاعدة البيانات (Supabase)</h2><p>${S.cl.on?'مفعّل — '+esc(S.cl.email)+' ('+esc({admin:'مدير',editor:'محرر',viewer:'اطلاع فقط'}[S.cl.role]||'')+') — v'+S.cl.rev:'غير مفعّل'}</p></div><button class="x" data-a="sclose" aria-label="إغلاق">✕</button></div>
<div class="db"><div class="g2"><label>رابط المشروع (Project URL)<input id="cl_u" dir="ltr" placeholder="https://xxxx.supabase.co" value="${esc(s.url||'')}"></label>
<label>مفتاح anon / publishable فقط<input id="cl_k" dir="ltr" type="password" placeholder="${s.configured?'محفوظ — اتركه فارغًا للإبقاء':'eyJ… أو sb_publishable_…'}"></label></div>
${S.cl.lastUp?'<p class="sub">'+esc(S.cl.lastUp)+'</p>':''}<p class="sub">لا تضع مفتاح service_role هنا أبدًا. التنفيذ الأول: شغّل supabase/schema.sql في SQL Editor ثم أضف المستخدمين كما في آخر الملف.</p>
<div class="acts"><button class="btn p" data-a="clSave">حفظ الاتصال</button>${S.cl.on?'<button class="btn" data-a="clCmp">مطابقة هذا الجهاز مع السحابة</button>':''}${S.cl.on?'<button class="btn" data-a="clPullNow">تحديث من السحابة الآن</button>':''}${S.cl.on&&S.cl.role==='admin'?'<button class="btn p" data-a="clUsers">إدارة المستخدمين</button>':''}${S.cl.on&&S.cl.role==='admin'?'<button class="btn dng" data-a="clUp">رفع بياناتي المحلية إلى السحابة</button>':''}${S.cl.on?'<button class="btn" data-a="clLogout">تسجيل الخروج</button><button class="btn" data-a="clOut">إيقاف المزامنة والعمل محليًا</button>':''}</div>
<div id="cl_msg" class="sub" style="white-space:pre-wrap"></div>
${hist.length?`<h3>نسخ السحابة (آخر ${hist.length})</h3>${T([{h:'التاريخ',k:'t'},{h:'الرقم',k:'d'},{h:'',k:'ac'}],hist.map(x=>({cells:[esc(new Date(x.saved_at).toLocaleString('ar-SA')),x.rev,`<button class="btn sm dng" data-a="clRest" data-i="${x.id}">استعادة</button>`]})))}`:''}</div>`;
  if(!$('#stm').open)$('#stm').showModal();
}
const clMsg=t=>{const e=document.getElementById('cl_msg');if(e)e.textContent=t};
Object.assign(act,{
  clOpen:()=>clDlg(),
  clSave:async()=>{const u=$('#cl_u').value,k=$('#cl_k').value.trim();
    let key=k;if(!key){clMsg('أدخل المفتاح');return}
    const r=await native.cloud('config',u,key);clMsg(r.ok?'تم حفظ الاتصال. اضغط «تفعيل المزامنة».':r.m);if(r.ok)setTimeout(clDlg,400)},
  clEnable:async()=>{await native.cloud('on',true);S.cl.on=true;$('#stm').close();
    if(!await clGate()){return}
    if(await clPull(true)){render();clDlg()}},
  clPullNow:async()=>{if(dirty)await flush();if(await clPull(true)){render();toast('تم التحديث من السحابة')}},
  clLogout:b=>arm(b,async()=>{if(dirty)await flush();await native.cloud('logout');S.cl.email='';S.cl.role='';S.cl.base=null;S.cl.ro=false;try{$('#stm').close()}catch{}
    if(await clGate()){if(await clPull(true))render()}}),
  clOut:async()=>{await flush();await native.cloud('logout');await native.cloud('on',false);S.cl.on=false;clBadge('off');$('#stm').close();toast('أُوقفت المزامنة. البيانات المحلية كما هي')},
  clCmp:async()=>{clMsg('جارٍ المقارنة…');clMsg(await clCompare())},
  clUp:b=>arm(b,async()=>{clMsg(await clUpload())}),
  clRest:b=>arm(b,async()=>{
    const d=await native.cloud('histGet',b.dataset.i);if(!d.ok||!d.v){toast('تعذّرت قراءة النسخة');return}
    await flush();try{await native.backupPre('cloud-restore')}catch{}
    const r=await native.cloud('histRestore',b.dataset.i);if(!r.ok){toast('فشلت الاستعادة: '+r.m);return}
    if(await clPull(true)){$('#stm').close();render();toast('استُعيدت النسخة السحابية')}})
});

/* ---- إدارة المستخدمين (للمدير) ---- */
const CL_ROLES=[['admin','المالك (صلاحية شاملة)'],['accountant','المحاسب'],['officer','موظف إدارة الأملاك'],['supervisor','مشرف الصيانة والنظافة'],['pm','مدير مشروع'],['editor','محرر (تعديل كامل)'],['viewer','اطلاع فقط']];
const clIsRO=r=>{if(r==='viewer')return true;if(r==='admin')return false;const o=((S.db&&S.db.settings&&S.db.settings.rolePerm)||{})[r];if(o&&typeof o.direct==='boolean')return !o.direct;return['accountant','officer','supervisor','pm'].includes(r)};
const clRoleL=r=>(CL_ROLES.find(x=>x[0]===r)||[0,'بلا دور'])[1];
const clGenPw=()=>{const a='abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789',b=crypto.getRandomValues(new Uint32Array(12));return[...b].map(x=>a[x%a.length]).join('')};
async function clUsersDlg(msg){
  const r=await native.cloud('users',{action:'list'});
  if(!r.ok){toast('تعذّر جلب المستخدمين: '+(r.e==='FORBIDDEN'?'للمدير فقط':r.m));return}
  const L=r.v.users||[];
  const rows=L.map(u=>({cells:[
    `<input class="clun" data-i="${esc(u.id)}" value="${esc(u.full_name||'')}" placeholder="الاسم" style="min-width:150px;width:100%"><div class="mut" style="font-size:12px;margin-top:3px;direction:ltr;text-align:right"><bdi>${esc(u.email)}</bdi>${u.me?' <small>(أنت)</small>':''}</div>`,
    `<select class="clur" data-i="${esc(u.id)}">${u.role?'':'<option value="" selected>— بلا دور —</option>'}${CL_ROLES.map(([k,l])=>`<option value="${k}"${u.role===k?' selected':''}>${l}</option>`).join('')}</select>`,
    u.role==='pm'?`<button class="btn sm" data-a="clUProj" data-i="${esc(u.id)}" data-p="${esc((u.projects||[]).join(','))}">المشاريع (${(u.projects||[]).length})</button>`:'<span class="mut">—</span>',
    u.last_sign_in_at?esc(new Date(u.last_sign_in_at).toLocaleString('ar-SA')):'<span class="mut">لم يدخل بعد</span>',
    `<button class="btn sm p" data-a="clUSave" data-i="${esc(u.id)}">حفظ</button> <button class="btn sm" data-a="clUPw" data-i="${esc(u.id)}" data-e="${esc(u.email)}">كلمة مرور</button> ${u.me?'':`<button class="btn sm dng" data-a="clUDel" data-i="${esc(u.id)}">حذف</button>`}`]}));
  $('#stm').innerHTML=`<div class="dh"><div><h2>إدارة المستخدمين</h2><p>${L.length} مستخدم</p></div><button class="x" data-a="sclose" aria-label="إغلاق">✕</button></div><div class="db">
<div class="acts"><button class="btn p" data-a="clUAdd">+ إضافة مستخدم</button></div><p class="sub" id="clumsg" role="status">${msg?esc(msg):''}</p>
${T([{h:'المستخدم',k:'t'},{h:'الدور',k:'t'},{h:'المشاريع',k:'t'},{h:'آخر دخول',k:'d'},{h:'',k:'ac'}],rows)}
${rpMatrix()}<h3>ما يستطيعه كل دور</h3>${T([{h:'الدور',k:'t'},{h:'الصلاحيات',k:'t'}],[
 {cells:['<b>المالك</b>','صلاحية شاملة: يعدّل مباشرة ويدير المستخدمين، ويعتمد المرحلة الأخيرة في كل سلسلة (أو يتخطى المراحل)']},
 {cells:['<b>المحاسب</b>','يطّلع على كل شيء. يسجّل التحصيلات (إيجار، مياه، صيانة…) بمرفق إلزامي ← اعتماد المالك. يعتمد مرحلة المحاسب في طلبات الموظفين والصيانة']},
 {cells:['<b>موظف إدارة الأملاك</b>','يسجّل دفعات الإيجار وتحصيل المياه والخدمات والاتفاقيات بمرفق إلزامي ← اعتماد المحاسب ثم المالك']},
 {cells:['<b>مشرف الصيانة والنظافة</b>','يُدخل طلبات الصيانة كعرض سعر ← اعتماد مدير المشروع، ثم يقفلها ← مدير المشروع ← المحاسب ← المالك (مع سداد أو بقاء مديونية)']},
 {cells:['<b>مدير مشروع</b>','يعتمد عروض الأسعار وإقفال الصيانة لمشاريعه المسندة فقط (زر «المشاريع»)']},
 {cells:['<b>محرر</b>','تعديل كامل ومباشر بدون إدارة المستخدمين']},
 {cells:['<b>اطلاع فقط</b>','رؤية البيانات والتقارير والطباعة والتصدير فقط']}])}
<p class="sub">يُرفض إزالة آخر مدير أو حذفه، ولا يمكنك حذف حسابك بنفسك.</p></div>`;
  if(!$('#stm').open)$('#stm').showModal();
}
const clUMsg=t=>{const e=$('#clumsg');if(e){e.textContent=t;e.style.color=/تعذّر|ليس|رفض/.test(t)?'#c0392b':'#1f7a46'}toast(t)};
async function clUSaveRow(id,quiet){
  const nm=document.querySelector('.clun[data-i="'+id+'"]'),rl=document.querySelector('.clur[data-i="'+id+'"]');let ok=true,m=[];
  if(nm){const r=await native.cloud('users',{action:'setName',user_id:id,full_name:nm.value});if(r.ok)m.push('الاسم');else{ok=false;clUMsg(r.m||'تعذّر حفظ الاسم')}}
  if(rl&&rl.value){const r=await native.cloud('users',{action:'setRole',user_id:id,role:rl.value});if(r.ok)m.push('الدور');else{ok=false;clUMsg(r.m||'تعذّر تغيير الدور');clUsersDlg();return}}
  if(ok)clUMsg('✓ تم حفظ '+m.join(' و')+(nm&&nm.value?' — '+nm.value:''))}
/* ---------- مصفوفة الصلاحيات القابلة للتعديل (للمالك) ---------- */
const RP_ROLES=['accountant','officer','supervisor','pm','editor','viewer'];
function rpMatrix(){
  const vs=VIEWS.filter(([k])=>k!=='audit'&&k!=='approvals'&&k!=='help');
  const head=`<tr><th>القسم</th>${RP_ROLES.map(r=>`<th>${esc(clRoleL(r).replace(/ \(.*\)/,''))}</th>`).join('')}</tr>`;
  const body=vs.map(([k,l])=>`<tr><td>${esc(l)}</td>${RP_ROLES.map(r=>`<td class="d"><input type="checkbox" data-rp="${r}|${k}"${rpNav(r).includes(k)?' checked':''}></td>`).join('')}</tr>`).join('')
   +`<tr class="grp"><td><b>تعديل مباشر بلا موافقات</b></td>${RP_ROLES.map(r=>`<td class="d"><input type="checkbox" data-rpd="${r}"${r==='viewer'?' disabled':''}${!clIsRO(r)?' checked':''}></td>`).join('')}</tr>`;
  return `<h3>الصلاحيات حسب العمل</h3><p class="sub">حدّد الأقسام التي يراها كل دور، وهل يعدّل مباشرة أم عبر سلسلة الموافقات. يُحفظ التغيير فورًا ويسري عند دخول المستخدم أو تحديث بياناته. سلاسل الاعتماد (من يعتمد ماذا) ثابتة من الخادم.</p><div class="tw"><table class="rpm"><thead>${head}</thead><tbody>${body}</tbody></table></div><div class="acts"><button class="btn" data-a="rpReset">إعادة الإعدادات الافتراضية</button></div>`}
document.addEventListener('change',async e=>{
  const t=e.target;if(!t.classList)return;
  if(t.classList.contains('clur')||t.classList.contains('clun'))return clUSaveRow(t.dataset.i);
  if(t.dataset&&(t.dataset.rp||t.dataset.rpd)){
    const st=S.db.settings;st.rolePerm=st.rolePerm||{};
    if(t.dataset.rp){const[r,k]=t.dataset.rp.split('|'),o=st.rolePerm[r]=st.rolePerm[r]||{};const s=new Set(rpNav(r));t.checked?s.add(k):s.delete(k);o.nav=[...s]}
    else{const r=t.dataset.rpd,o=st.rolePerm[r]=st.rolePerm[r]||{};o.direct=t.checked}
    persist();clUMsg('✓ حُفظت الصلاحيات')}
});
Object.assign(act,{
  clUsers:()=>clUsersDlg(),clUSave:b=>clUSaveRow(b.dataset.i),rpReset:()=>{delete S.db.settings.rolePerm;persist();clUsersDlg('✓ أُعيدت الإعدادات الافتراضية')},
  clUProj:b=>{const id=b.dataset.i,sel=new Set((b.dataset.p||'').split(',').filter(Boolean));
    $('#frm').innerHTML=`<div class="dh"><h2>مشاريع مدير المشروع</h2><button class="x" data-a="fclose" aria-label="إغلاق">✕</button></div><div class="fg"><div class="full remi">يعتمد هذا المستخدم عروض الأسعار وإقفال الصيانة للمشاريع المحددة فقط.</div>${PL().map(([k,n])=>`<label class="full" style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-pj="${esc(k)}"${sel.has(k)?' checked':''}> ${esc(n)}</label>`).join('')}</div><div class="ft"><button class="btn p" id="pjSave">حفظ</button><button class="btn" data-a="fclose">إلغاء</button></div>`;
    $('#frm').showModal();
    $('#pjSave').onclick=async()=>{const ids=[...$('#frm').querySelectorAll('[data-pj]:checked')].map(x=>x.dataset.pj);const r=await native.cloud('users',{action:'setProjects',user_id:id,projects:ids});$('#frm').close();toast(r.ok?'تم حفظ المشاريع':(r.m||'تعذّر الحفظ'));if(r.ok)clUsersDlg()}},
  clUAdd:()=>formDlg({title:'إضافة مستخدم',save:'إنشاء الحساب',vals:{role:'editor',pw:clGenPw()},fields:[
    {k:'email',l:'البريد الإلكتروني',t:'email',full:true},{k:'name',l:'الاسم',full:true},
    {k:'pw',l:'كلمة المرور (10 أحرف فأكثر، انسخها وأعطها له)',t:'text',full:true},
    {k:'role',l:'الدور',t:'select',opts:CL_ROLES,full:true}],
    onSave:o=>{
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(o.email))return 'البريد الإلكتروني غير صحيح';
      if(o.pw.length<10)return 'كلمة المرور يجب ألا تقل عن 10 أحرف';
      native.cloud('users',{action:'create',email:o.email,full_name:o.name,password:o.pw,role:o.role}).then(r=>{
        clUsersDlg(r.ok?'أُنشئ الحساب '+o.email+' — كلمة المرور: '+o.pw+' (سجّلها الآن، لا تُعرض مرة أخرى)':'تعذّر الإنشاء: '+(r.m||''))})}}),
  clUPw:b=>formDlg({title:'كلمة مرور جديدة: '+b.dataset.e,save:'حفظ',vals:{pw:clGenPw()},fields:[{k:'pw',l:'كلمة المرور الجديدة (10 أحرف فأكثر)',t:'text',full:true}],
    onSave:o=>{if(o.pw.length<10)return 'كلمة المرور يجب ألا تقل عن 10 أحرف';
      native.cloud('users',{action:'resetPassword',user_id:b.dataset.i,password:o.pw}).then(r=>clUsersDlg(r.ok?'تم تغيير كلمة مرور '+b.dataset.e+' إلى: '+o.pw+' (سجّلها الآن)':'تعذّر التغيير: '+(r.m||'')))}}),
  clUDel:b=>arm(b,async()=>{const r=await native.cloud('users',{action:'remove',user_id:b.dataset.i});clUsersDlg(r.ok?'تم حذف المستخدم':'تعذّر الحذف: '+(r.m||''))})
});

native.onFlush(async()=>{try{await flush()}catch{}native.flushed()});
