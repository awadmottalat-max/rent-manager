/* الموافقات: طلبات الاعتماد (محاسب ← مالك، موظف ← محاسب ← مالك…) وتطبيق المعتمد منها على البيانات */
'use strict';
const AP_KIND={rent_pay:'دفعة إيجار',svc_pay:'سداد رسوم / مياه / خدمات',mt_pay:'سداد صيانة',other_pay:'تحصيل آخر',fee_pay:'سداد رسوم عقد خارجي',agreement:'اتفاقية',contract:'عقد إيجار (جديد / تجديد)',mt_quote:'عرض سعر صيانة',mt_close:'إقفال طلب صيانة'};
const AP_ST={pending:'بانتظار الاعتماد',approved:'معتمد',rejected:'مرفوض',cancelled:'ملغى'};
Object.assign(S,{ap:{list:[],tab:'me',q:'',st:'',me:null,applying:false,fail:{}}});
const apChainFor=kind=>{const c=(S.cl&&S.cl.chains||[]).find(x=>x.kind===kind&&x.role===S.cl.role);return c?c.steps:null};
const apprMode=kind=>!!(S.cl&&S.cl.on&&S.cl.ro&&(kind?apChainFor(kind):(S.cl.chains||[]).some(x=>x.role===S.cl.role)));
const apRoleL=x=>String(x||'').startsWith('u:')?((S.cl&&S.cl.unames&&S.cl.unames[x.slice(2)])||'مستخدم محدد'):clRoleL(x);
const apTime=t=>{try{return auTime(new Date(t).getTime())}catch{return''}};
const apCanDecide=r=>{
  if(!S.cl||!S.cl.on||r.status!=='pending')return false;const role=S.cl.role,me=S.ap.me;
  if(role==='admin')return true;
  if(r.created_by&&me&&r.created_by===me.uid)return false;
  const st=r.chain[r.step];if(!(st===role||(me&&st==='u:'+me.uid)))return false;
  const o=clRole(role),mine=(me&&me.projects)||[];
  if(o&&o.scoped)return mine.includes(r.project_id);
  return !mine.length||!r.project_id||mine.includes(r.project_id);
};
const apMine=r=>S.ap.me&&r.created_by===S.ap.me.uid;
const apPendingMe=()=>S.ap.list.filter(apCanDecide);
async function apFetch(){
  if(!S.cl||!S.cl.on||!S.cl.base||!S.cl.role)return;
  if(!S.ap.me){const m=await native.cloud('me');if(m.ok&&m.v)S.ap.me=m.v}
  await clLoadRoles();
  const r=await native.cloud('apprList');if(!r.ok)return;
  const old=JSON.stringify(S.ap.list.map(x=>[x.id,x.status,x.step,x.applied]));
  S.ap.list=r.v||[];
  const ch=old!==JSON.stringify(S.ap.list.map(x=>[x.id,x.status,x.step,x.applied]));
  apNotify();
  await apApply();
  if(ch&&!document.querySelector('dialog[open]')){render()}
}
function apNotify(){
  try{const key='apSeen:'+((S.cl&&S.cl.email)||''),first=localStorage.getItem(key)===null;
    let seen=new Set(JSON.parse(localStorage.getItem(key)||'[]'));
    const cur=apPendingMe().map(r=>r.id+':'+r.step),fresh=cur.filter(k=>!seen.has(k));
    if(fresh.length&&!first){const rs=apPendingMe().filter(r=>fresh.includes(r.id+':'+r.step));
      const t=rs.length===1?'طلب اعتماد جديد: '+(AP_KIND[rs[0].kind]||''):rs.length+' طلبات بانتظار اعتمادك';
      const b=rs.length===1?rs[0].title+(rs[0].amount!=null?' — '+fm(rs[0].amount):''):rs.slice(0,3).map(r=>r.title).join('، ');
      const n=new Notification(t,{body:b});n.onclick=()=>{window.focus();go('approvals')}}
    cur.forEach(k=>seen.add(k));localStorage.setItem(key,JSON.stringify([...seen].slice(-500)))}catch{}
}
/* تطبيق الطلبات المعتمدة على المستند (يقوم به أي حساب يملك حق الحفظ، والتطبيق آمن التكرار) */
async function apApply(){
  if(S.ap.applying||!S.cl||S.cl.role==='viewer')return;
  const todo=S.ap.list.filter(r=>r.status==='approved'&&!r.applied&&!S.ap.fail[r.id]);if(!todo.length)return;
  S.ap.applying=true;const was=S.cl.ro;S.cl.ro=false;
  try{
    for(const r of todo){
      let ok=false;
      try{ok=apDo(r)}catch(e){console.error(e)}
      if(!ok){S.ap.fail[r.id]=1;toast('تعذّر تطبيق الطلب المعتمد رقم '+r.no+' (البيانات تغيّرت). راجع الطلب يدويًا');continue}
      await flush();
      if(dirty){S.ap.fail[r.id]=1;continue}
      const a=await native.cloud('apprApplied',r.id);
      if(a.ok){r.applied=true;native.cloud('apprClean',(r.files||[]).map(f=>f.path))}
    }
  }finally{S.cl.ro=was;S.ap.applying=false}
}
function apStamp(r,pay){pay.ap=r.no;pay.apBy=(r.log||[]).filter(l=>l.act==='approve').map(l=>(l.name||apRoleL(l.role)||'')).filter(Boolean).join('، ');pay.apFiles=(r.files||[]).map(f=>f.name)}
function apDo(r){
  const pl=r.payload||{};
  if(r.kind==='rent_pay'){
    const p=P()[pl.pid],c=p&&p.contracts.find(x=>x.id===pl.cid);if(!c)return false;
    if((c.payments||[]).some(x=>x.id===pl.pay.id))return true;
    const rno=S.db.settings.nextReceipt||1;S.db.settings.nextReceipt=rno+1;
    const pay={...pl.pay,rno};apStamp(r,pay);
    mutate(pl.pid,q=>{const cc=q.contracts.find(x=>x.id===pl.cid);(cc.payments=cc.payments||[]).push(pay)});return true;
  }
  if(r.kind==='fee_pay'){
    const q=P()[pl.pid],c=q&&q.contracts.find(x=>x.id===pl.cid);if(!c)return false;const k=pl.k==='cfeePays'?'cfeePays':'feePays';
    if((c[k]||[]).some(x=>x.id===pl.pay.id))return true;
    const pay={...pl.pay};apStamp(r,pay);mutate(pl.pid,pp=>{const cc=pp.contracts.find(x=>x.id===pl.cid);(cc[k]=cc[k]||[]).push(pay)});return true;
  }
  if(r.kind==='svc_pay'){
    const x=svById(pl.id);if(!x)return false;
    if((x.pays||[]).some(y=>y.id===pl.pay.id))return true;
    const pay={...pl.pay};apStamp(r,pay);(x.pays=x.pays||[]).push(pay);svLog(x,'سداد معتمد: '+fm(pay.amount));persist();render();return true;
  }
  if(r.kind==='mt_pay'){
    const x=mtById(pl.id);if(!x)return false;
    if((x.pays||[]).some(y=>y.id===pl.pay.id))return true;
    const pay={...pl.pay};apStamp(r,pay);(x.pays=x.pays||[]).push(pay);mtLog(x,'سداد معتمد: '+fm(pay.amount));persist();render();return true;
  }
  if(r.kind==='contract'){
    const o=pl.c;if(!o||!pl.pid)return false;
    const hit=Object.values(S.db.projects).some(q=>(q.contracts||[]).some(x=>x.id===o.id));if(hit)return true;
    const reg=(kind,x)=>{if(!x||!x.name)return;const L=PR(kind);if(L.some(z=>nm(z.name)===x.name))return;if(partyList(kind,rows()).some(z=>z.name===x.name&&z.contracts))return;L.push({id:'r'+uid(),name:x.name,phone:x.phone,idno:x.idno,email:x.email,addr:'',notes:''})};
    reg('owners',pl.newOwner);reg('tenants',pl.newTenant);
    const c={...o,ap:r.no,apBy:(r.log||[]).filter(l=>l.act==='approve').map(l=>l.name||apRoleL(l.role)||'').filter(Boolean).join('، '),apFiles:(r.files||[]).map(f=>f.name)};
    if(!S.db.projects[pl.pid])S.db.projects[pl.pid]={name:pl.pname||'',no:'',contracts:[],units:[]};
    const q=structuredClone(S.db.projects[pl.pid]);q.contracts=q.contracts||[];q.units=q.units||[];
    ensureUnit(q,c);if(pl.newUnit){const u=q.units.find(u=>normU(u.no)===normU(c.unit));if(u)Object.assign(u,pl.newUnit)}
    if(pl.ov){const oc=q.contracts.find(z=>z.id===pl.ov.cid);if(oc){let dt=pl.ov.date;if(!dt&&pl.ov.start)dt=iso(pd(pl.ov.start)-DAY);if(oc.start&&dt<oc.start)dt=oc.start;oc.exit={date:dt,reason:'تأجير الوحدة لمستأجر جديد قبل انتهاء العقد',note:'أُنهي تلقائيًا عند اعتماد عقد جديد للوحدة (المستأجر الجديد: '+c.tenant+')',waive:false,files:[]}}}
    q.contracts.push(c);S.db.projects[pl.pid]=q;persist();render();return true;
  }
  if(r.kind==='agreement'){
    const o=pl.obj;if(!o)return false;if(A_().some(x=>x.id===o.id))return true;
    const g={...o,ap:r.no,apBy:(r.log||[]).filter(l=>l.act==='approve').map(l=>l.name||apRoleL(l.role)||'').filter(Boolean).join('، '),apFiles:(r.files||[]).map(f=>f.name)};
    A_().push(g);persist();render();return true;
  }
  if(r.kind==='mt_quote'){
    const q=pl.req;if(!q||!P()[q.pid])return false;if(MT().some(x=>x.id===q.id))return true;
    const no=S.db.settings.nextMaint||1;S.db.settings.nextMaint=no+1;
    const x={notes:[],pays:[],created:iso(TODAY),...q,no,status:'prog',done:'',ap:r.no,apFiles:(r.files||[]).map(f=>f.name)};
    mtLog(x,'اعتُمد عرض السعر (طلب موافقات رقم '+r.no+') — '+fm(x.cost));MT().unshift(x);persist();render();return true;
  }
  if(r.kind==='mt_close'){
    const x=mtById(pl.id);if(!x)return false;if(x.apc===r.id)return true;
    x.status='done';x.done=pl.done||iso(TODAY);if(pl.cost!=null)x.cost=+pl.cost;x.apc=r.id;
    if(pl.paid&&pl.pay&&!(x.pays||[]).some(y=>y.id===pl.pay.id)){const pay={...pl.pay};apStamp(r,pay);(x.pays=x.pays||[]).push(pay)}
    mtLog(x,'اعتُمد الإقفال (طلب موافقات رقم '+r.no+') — '+(pl.paid?'مع سداد '+fm(pl.pay.amount):'لم يُسدَّد: بقيت مديونية على '+(MT_PL[x.payer]||''))+(pl.note?' — '+pl.note:''));
    persist();render();return true;
  }
  return false;
}
/* إرسال طلب اعتماد بدل التنفيذ المباشر */
async function apSubmit(kind,pid,title,amount,payload,files,optional){
  files=files||[];if(!files.length&&!optional){toast('المرفق إلزامي');return false}
  toast('جارٍ رفع المرفقات وإرسال الطلب…');
  const r=await native.cloud('apprSubmit',kind,pid,title,amount,payload,files);
  if(!r.ok){toast('تعذّر إرسال الطلب: '+(r.m||r.e));return false}
  toast('أُرسل الطلب للاعتماد — لا يُحتسب حتى الاعتماد النهائي');apFetch();return true;
}
/* ---------- الصفحة ---------- */
function apChain(r){return(r.chain||[]).map((x,i)=>{const done=r.status==='approved'||i<r.step,cur=r.status==='pending'&&i===r.step,rej=r.status==='rejected'&&i===r.step;return`<span class="ch ${done?'ok':rej?'bad':cur?'warn':''}">${done?'✓ ':rej?'✕ ':''}${esc(apRoleL(x))}</span>`}).join(' ← ')}
function vApprovals(){
  const A=S.ap,q=A.q.toLowerCase(),all=A.list.filter(r=>appKindOk(r.kind)),AP_A=curApp();
  const tabs=[['me','بانتظار اعتمادي',all.filter(apCanDecide).length],['mine','طلباتي',all.filter(apMine).length],['all','كل الطلبات',all.length]];
  const base=A.tab==='me'?all.filter(apCanDecide):A.tab==='mine'?all.filter(apMine):all;
  const pn=id=>(P()[id]||{}).name||'';
  const L=base.filter(r=>MS(A.st,r.status)&&(!q||[r.title,r.created_name,pn(r.project_id),AP_KIND[r.kind],r.no].join(' ').toLowerCase().includes(q)));
  const cols=[{h:'رقم',k:'d'},{h:'النوع',k:'t'},{h:'المشروع',k:'t'},{h:'البيان',k:'t'},{h:'المبلغ',k:'n'},{h:'مقدّم الطلب',k:'t'},{h:'التاريخ',k:'d'},{h:'مراحل الاعتماد',k:'t'},{h:'الحالة',k:'t'},{h:'مرفقات',k:'n'}];
  const rws=L.map(r=>({cls:r.status==='pending'&&apCanDecide(r)?'soon':r.status==='rejected'?'late':'',attrs:` data-a="apOpen" data-i="${esc(r.id)}"`,cells:[r.no,esc(AP_KIND[r.kind]||r.kind),esc(pn(r.project_id))||'—',esc(r.title),r.amount!=null?fm(r.amount):'—',esc(r.created_name||apRoleL(r.created_role)||''),apTime(r.created_at),apChain(r),`<span class="ch ${r.status==='approved'?'ok':r.status==='rejected'?'bad':r.status==='pending'?'warn':''}">${AP_ST[r.status]||r.status}</span>`,(r.files||[]).length||'—']}));
  S.pm={title:'الموافقات',sub:L.length+' طلب',cols,rows:L.map(r=>({cells:[r.no,AP_KIND[r.kind]||r.kind,pn(r.project_id),r.title,r.amount!=null?fm(r.amount):'',r.created_name||'',apTime(r.created_at),(r.chain||[]).map(x=>apRoleL(x)).join(' ← '),AP_ST[r.status],(r.files||[]).length]})),foot:null,footSpan:0};
  return `<h1>الموافقات${AP_A&&AP_A.k!=='admin'?' — '+AP_A.l:''}</h1><p class="sub">الدفعات والطلبات لا تُحتسب في المتبقي ولا في التقارير إلا بعد الاعتماد النهائي، ثم تُسجَّل تلقائيًا في العقد أو الطلب المعني.</p>
<div class="tabs">${tabs.map(([k,l,n])=>`<button class="btn sm${A.tab===k?' p':''}" data-a="apTab" data-t="${k}">${l}${n?' ('+n+')':''}</button>`).join('')}</div>
<div class="bar">${msel('ap.st',Object.entries(AP_ST),'كل الحالات')}<input type="search" id="ap_q" placeholder="بحث: بيان، مقدّم الطلب، مشروع" value="${esc(A.q)}">${pbtn('list')}</div>
${rws.length?T(cols,rws):'<p class="empty">'+(A.tab==='me'?'لا توجد طلبات بانتظار اعتمادك.':'لا توجد طلبات.')+'</p>'}`;
}
VF.approvals=vApprovals;
function apDlg(id){
  const r=S.ap.list.find(x=>x.id===id);if(!r)return;
  const pn=(P()[r.project_id]||{}).name||'';
  const logs=(r.log||[]).map(l=>`<tr><td class="num">${apTime(l.at)}</td><td>${esc(l.name||apRoleL(l.role)||'')}</td><td>${{submit:'أرسل الطلب',approve:'اعتمد'+(l.all?' (نهائي)':''),reject:'رفض',cancel:'ألغى'}[l.act]||l.act}</td><td>${esc(l.note||'')}</td></tr>`).join('');
  const files=(r.files||[]).map((f,i)=>`<button class="btn sm" data-a="apFile" data-i="${esc(r.id)}" data-n="${i}">📎 ${esc(f.name)} <small>${fsz(f.size||0)}</small></button>`).join(' ')||'<span class="mut">لا مرفقات</span>';
  const can=apCanDecide(r);
  $('#stm').innerHTML=`<div class="dh"><div><h2>طلب رقم ${r.no} — ${esc(AP_KIND[r.kind]||r.kind)}</h2><p>${AP_ST[r.status]}</p></div><button class="x" data-a="sclose" aria-label="إغلاق">✕</button></div><div class="db">
${T([{h:'المشروع',k:'t'},{h:'البيان',k:'t'},{h:'المبلغ',k:'n'},{h:'مقدّم الطلب',k:'t'},{h:'التاريخ',k:'d'}],[{cells:[esc(pn)||'—',esc(r.title),r.amount!=null?'<b>'+fm(r.amount)+'</b>':'—',esc(r.created_name||'')+' <small>('+esc(apRoleL(r.created_role)||'')+')</small>',apTime(r.created_at)]}])}
<h3>مراحل الاعتماد</h3><p>${apChain(r)}</p>
<h3>المرفقات${r.status==='pending'?'':' <small class="mut">(تُحذف من السحابة بعد الاعتماد أو الرفض)</small>'}</h3><p>${files}</p>
<h3>السجل</h3><table class="t"><thead><tr><th>الوقت</th><th>المستخدم</th><th>الإجراء</th><th>ملاحظة</th></tr></thead><tbody>${logs}</tbody></table>
<div class="acts">${can?`<button class="btn p" data-a="apOk" data-i="${esc(r.id)}">اعتماد</button>${S.cl.role==='admin'&&r.chain.length-r.step>1?`<button class="btn" data-a="apOkAll" data-i="${esc(r.id)}">اعتماد نهائي (يتخطى المراحل)</button>`:''}<button class="btn dng" data-a="apNo" data-i="${esc(r.id)}">رفض</button>`:''}${r.status==='pending'&&(apMine(r)||S.cl.role==='admin')?`<button class="btn dng" data-a="apCancel" data-i="${esc(r.id)}">إلغاء الطلب</button>`:''}</div></div>`;
  if(!$('#stm').open)$('#stm').showModal();
}
async function apDecide(id,ok,note,all){
  const r=await native.cloud('apprDecide',id,ok,note,all);
  if(!r.ok){toast('تعذّر: '+({FORBIDDEN:'لا تملك صلاحية هذه المرحلة',NOT_PENDING:'الطلب لم يعد معلّقًا',SELF_APPROVE:'لا يمكنك اعتماد طلبك بنفسك',NOTE_REQUIRED:'اكتب سبب الرفض'}[r.e]||r.m));return}
  const rq=S.ap.list.find(x=>x.id===id);
  if(!ok&&rq)native.cloud('apprClean',(rq.files||[]).map(f=>f.path));
  toast(ok?(r.v==='approved'?'اعتُمد نهائيًا وسيُسجَّل تلقائيًا':'تم الاعتماد وانتقل للمرحلة التالية'):'رُفض الطلب');
  try{$('#stm').close()}catch{}await apFetch();render();
}
function mtCloseForm(id){
  const x=mtById(id);if(!x)return;
  formDlg({title:'طلب إقفال — طلب '+x.no+' وحدة '+x.unit,save:'إرسال للاعتماد',vals:{done:iso(TODAY),cost:mtCost(x)||'',paid:'0',amount:mtCost(x)||'',pdate:iso(TODAY)},
    fields:[{k:'info',t:'info',html:'يمر الإقفال بالاعتماد: مدير المشروع ← المحاسب ← المالك. إن لم تسجّل سدادًا يُقفل الطلب وتبقى المديونية على '+esc(MT_PL[x.payer]||'')+'.'},
      {k:'done',l:'تاريخ الإنجاز',t:'date'},{k:'cost',l:'التكلفة النهائية شاملة الضريبة',t:'number'},
      {k:'paid',l:'هل تم السداد؟',t:'select',opts:[['0','لم يُسدَّد — تعليق المديونية'],['1','سُدِّد — إدخال الدفعة']]},
      {k:'amount',l:'مبلغ المدفوع',t:'number'},{k:'pdate',l:'تاريخ السداد',t:'date'},{k:'note',l:'ملاحظة / رقم الحوالة',full:1},
      {k:'files',l:'المرفقات (إلزامية عند السداد: إيصال، فاتورة…)',t:'files'}],
    onSave:o=>{
      if(!o.done)return 'أدخل تاريخ الإنجاز';if(!numOk(o.cost)||!(Number(o.cost)>=0))return 'التكلفة غير صحيحة';
      const paid=o.paid==='1';
      if(paid){if(!(+o.amount>0))return 'أدخل مبلغ المدفوع';if(!o.pdate)return 'أدخل تاريخ السداد';if(!(o.files||[]).length)return 'المرفقات إلزامية عند السداد'}
      apSubmit('mt_close',x.pid,'إقفال طلب صيانة رقم '+x.no+' — وحدة '+x.unit,paid?+o.amount:(Number(o.cost)||0),{id:x.id,done:o.done,cost:Number(o.cost)||0,paid,note:o.note||'',pay:paid?{id:'q'+uid(),date:o.pdate,amount:+o.amount,note:o.note||''}:null},o.files,!paid);return}});
}
Object.assign(act,{
  mtClose:b=>mtCloseForm(b.dataset.i),
  apOpen:b=>apDlg(b.dataset.i),apTab:b=>{S.ap.tab=b.dataset.t;render()},
  apOk:b=>apDecide(b.dataset.i,true,'',false),apOkAll:b=>apDecide(b.dataset.i,true,'',true),
  apNo:b=>{const id=b.dataset.i;formDlg({title:'رفض الطلب',save:'رفض',fields:[{k:'note',l:'سبب الرفض *',t:'area',full:1}],onSave:o=>{if(!o.note)return 'سبب الرفض مطلوب';apDecide(id,false,o.note,false)}})},
  apCancel:b=>arm(b,async()=>{const id=b.dataset.i,rq=S.ap.list.find(x=>x.id===id),r=await native.cloud('apprCancel',id);if(r.ok){if(rq)native.cloud('apprClean',(rq.files||[]).map(f=>f.path));try{$('#stm').close()}catch{}await apFetch();render();toast('أُلغي الطلب')}else toast('تعذّر الإلغاء')}),
  apFile:async b=>{const r=S.ap.list.find(x=>x.id===b.dataset.i),f=r&&r.files[+b.dataset.n];if(!f)return;const o=await native.cloud('apprOpen',f.path,f.name);if(!o.ok||typeof o.v==='string'&&o.v)toast(o.ok?o.v:(o.m||'تعذّر فتح المرفق'))}
});
document.addEventListener('input',e=>{if(e.target.id==='ap_q'){S.ap.q=e.target.value;render()}});
setInterval(()=>{apFetch().catch(()=>0)},20000);setTimeout(()=>apFetch().catch(()=>0),5000);
