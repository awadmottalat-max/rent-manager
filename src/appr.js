/* الموافقات: طلبات الاعتماد (محاسب ← مالك، موظف ← محاسب ← مالك…) وتطبيق المعتمد منها على البيانات */
'use strict';
const AP_KIND={rent_pay:'دفعة إيجار',svc_pay:'سداد رسوم / مياه / خدمات',mt_pay:'سداد صيانة',other_pay:'تحصيل آخر',fee_pay:'سداد رسوم عقد خارجي',agreement:'اتفاقية',analysis:'تحليل مالي',contract:'عقد إيجار (جديد / تجديد)',mt_quote:'عرض سعر صيانة',mt_close:'إقفال طلب صيانة'};
const AP_ST={pending:'بانتظار الاعتماد',approved:'معتمد',rejected:'مرفوض',cancelled:'ملغى',returned:'مُرجَع للتعديل'};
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
  if(!S.ap.arcd){S.ap.arcd=1;for(const q of S.ap.list)if(q.status==='approved'&&(q.files||[]).length)native.cloud('apprArchive',q.files.map(f=>({path:f.path,name:f.name})),q.no)}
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
      if(a.ok){r.applied=true;native.cloud('apprArchive',(r.files||[]).map(f=>({path:f.path,name:f.name})),r.no)}
    }
  }finally{S.cl.ro=was;S.ap.applying=false}
}
const attReq=()=>!!(S.cl&&S.cl.on&&S.cl.role!=='admin');
const attF=()=>({k:'files',l:attReq()?'المرفقات (إلزامية: إيصال السداد / الحوالة)':'المرفقات (اختيارية للمدير)',t:'files'});
const SAPF={k:'sap',l:'رقم القيد المحاسبي'};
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
    const pay={...pl.pay,rno:nextRno()};apStamp(r,pay);mutate(pl.pid,pp=>{const cc=pp.contracts.find(x=>x.id===pl.cid);(cc[k]=cc[k]||[]).push(pay)});return true;
  }
  if(r.kind==='svc_pay'){
    const x=svById(pl.id);if(!x)return false;
    if((x.pays||[]).some(y=>y.id===pl.pay.id))return true;
    const pay={...pl.pay,rno:nextRno()};apStamp(r,pay);(x.pays=x.pays||[]).push(pay);svLog(x,'سداد معتمد: '+fm(pay.amount));persist();render();return true;
  }
  if(r.kind==='mt_pay'){
    const x=mtById(pl.id);if(!x)return false;
    if((x.pays||[]).some(y=>y.id===pl.pay.id))return true;
    const pay={...pl.pay,rno:nextRno()};apStamp(r,pay);(x.pays=x.pays||[]).push(pay);mtLog(x,'سداد معتمد: '+fm(pay.amount));persist();render();return true;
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
  if(r.kind==='analysis'){
    const o=pl.obj;if(!o)return false;if(N_().some(x=>x.id===o.id))return true;
    const g={...o,ap:r.no,apBy:(r.log||[]).filter(l=>l.act==='approve').map(l=>l.name||apRoleL(l.role)||'').filter(Boolean).join('، '),apFiles:(r.files||[]).map(f=>f.name)};
    if(!DOC_NEW.test(String(g.no||''))){g.oldNo=g.oldNo||g.no;g.no=docFmt(g,docSerial(N_(),docYr(g)))}
    N_().push(g);persist();render();return true;
  }
  if(r.kind==='agreement'){
    const o=pl.obj;if(!o)return false;if(A_().some(x=>x.id===o.id))return true;
    const g={...o,ap:r.no,apBy:(r.log||[]).filter(l=>l.act==='approve').map(l=>l.name||apRoleL(l.role)||'').filter(Boolean).join('، '),apFiles:(r.files||[]).map(f=>f.name)};
    if(!DOC_NEW.test(String(g.no||''))){g.oldNo=g.oldNo||g.no;g.no=docFmt(g,docSerial(A_(),docYr(g)))}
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
  const re=S.apRe;
  if(re){const r2=await native.cloud('apprResubmit',re.id,title,amount,payload,files);
    if(!r2.ok){toast('تعذّر إعادة الإرسال: '+(r2.m||r2.e));return false}
    S.apRe=null;const keep=new Set(files.map(f=>f.path).filter(Boolean));const gone=(re.files||[]).map(f=>f.path).filter(x=>x&&!keep.has(x));if(gone.length)native.cloud('apprClean',gone);
    toast('أُعيد إرسال الطلب للاعتماد');apFetch();return true}
  const r=await native.cloud('apprSubmit',kind,pid,title,amount,payload,files);
  if(!r.ok){toast('تعذّر إرسال الطلب: '+(r.m||r.e));return false}
  toast('أُرسل الطلب للاعتماد — لا يُحتسب حتى الاعتماد النهائي');apFetch();return true;
}
/* ---------- الصفحة ---------- */
function apChain(r){return(r.chain||[]).map((x,i)=>{const done=r.status==='approved'||i<r.step,cur=r.status==='pending'&&i===r.step,rej=r.status==='rejected'&&i===r.step;return`<span class="ch ${done?'ok':rej?'bad':cur?'warn':''}">${done?'✓ ':rej?'✕ ':''}${esc(apRoleL(x))}</span>`}).join(' ← ')}
function vApprovals(){
  const A=S.ap,q=A.q.toLowerCase(),all=A.list.filter(r=>appKindOk(r.kind,r)),AP_A=curApp();
  const tabs=[['me','بانتظار اعتمادي',all.filter(apCanDecide).length],['mine','طلباتي',all.filter(apMine).length],['ret','مُرجَعة للتعديل',all.filter(r=>apMine(r)&&r.status==='returned').length],['all','كل الطلبات',all.length]];
  const base=A.tab==='me'?all.filter(apCanDecide):A.tab==='mine'?all.filter(apMine):A.tab==='ret'?all.filter(r=>apMine(r)&&r.status==='returned'):all;
  const pn=id=>(P()[id]||{}).name||'';
  const L=base.filter(r=>MS(A.st,r.status)&&(!q||smartHit([r.title,r.created_name,pn(r.project_id),AP_KIND[r.kind],r.no].join(' '),q)));
  const cols=[{h:'رقم',k:'d'},{h:'النوع',k:'t'},{h:'المشروع',k:'t'},{h:'البيان',k:'t'},{h:'المبلغ',k:'n'},{h:'مقدّم الطلب',k:'t'},{h:'التاريخ',k:'d'},{h:'مراحل الاعتماد',k:'t'},{h:'الحالة',k:'t'},{h:'مرفقات',k:'n'}];
  const rws=L.map(r=>({cls:(r.status==='pending'&&apCanDecide(r))||(r.status==='returned'&&apMine(r))?'soon':r.status==='rejected'?'late':'',attrs:` data-a="apOpen" data-i="${esc(r.id)}"`,cells:[r.no,esc(AP_KIND[r.kind]||r.kind),esc(pn(r.project_id))||'—',esc(r.title),r.amount!=null?fm(r.amount):'—',esc(r.created_name||apRoleL(r.created_role)||''),apTime(r.created_at),apChain(r),`<span class="ch ${r.status==='approved'?'ok':r.status==='rejected'?'bad':r.status==='pending'?'warn':''}">${AP_ST[r.status]||r.status}</span>${r.status==='returned'?apRetNote(r):''}`,(r.files||[]).length||'—']}));
  S.pm={title:'الموافقات',sub:L.length+' طلب',cols,rows:L.map(r=>({cells:[r.no,AP_KIND[r.kind]||r.kind,pn(r.project_id),r.title,r.amount!=null?fm(r.amount):'',r.created_name||'',apTime(r.created_at),(r.chain||[]).map(x=>apRoleL(x)).join(' ← '),AP_ST[r.status],(r.files||[]).length]})),foot:null,footSpan:0};
  return `<h1>الموافقات${AP_A&&AP_A.k!=='admin'?' — '+AP_A.l:''}</h1><p class="sub">الدفعات والطلبات لا تُحتسب في المتبقي ولا في التقارير إلا بعد الاعتماد النهائي، ثم تُسجَّل تلقائيًا في العقد أو الطلب المعني.</p>
<div class="tabs">${tabs.map(([k,l,n])=>`<button class="btn sm${A.tab===k?' p':''}" data-a="apTab" data-t="${k}">${l}${n?' ('+n+')':''}</button>`).join('')}</div>
<div class="bar"><button class="btn sm" data-a="apArc" title="نسخ احتياطية محلية لمرفقات الطلبات المعتمدة والمحذوفة">📁 أرشيف المرفقات</button>${msel('ap.st',Object.entries(AP_ST),'كل الحالات')}<input type="search" id="ap_q" placeholder="بحث: بيان، مقدّم الطلب، مشروع" value="${esc(A.q)}">${pbtn('list')}</div>
${rws.length?T(cols,rws):'<p class="empty">'+(A.tab==='me'?'لا توجد طلبات بانتظار اعتمادك.':'لا توجد طلبات.')+'</p>'}`;
}
VF.approvals=vApprovals;
const apLogRows=r=>(r.log||[]).map(l=>`<tr><td class="num">${apTime(l.at)}</td><td>${esc(l.name||apRoleL(l.role)||'')}</td><td>${{submit:'أرسل الطلب',approve:'اعتمد'+(l.all?' (نهائي)':''),reject:'رفض',cancel:'ألغى',return:'أرجع للتعديل',resubmit:'عدّل وأعاد الإرسال',comment:'💬 تعليق'}[l.act]||l.act}</td><td>${esc(l.note||'')}</td></tr>`).join('');
function apReqDoc(r){
  const pn=(P()[r.project_id]||{}).name||'',det=apDetail(r).replace(/<p><button[\s\S]*?<\/button><\/p>/g,'').replace(/<button[\s\S]*?<\/button>/g,'');
  const F=[['رقم الطلب',r.no],['نوع الطلب',AP_KIND[r.kind]||r.kind],['الحالة',AP_ST[r.status]],['المشروع',pn],['البيان',r.title],['المبلغ',r.amount!=null?fm(r.amount):''],['مقدّم الطلب',(r.created_name||'')+(r.created_role?' ('+(apRoleL(r.created_role)||'')+')':'')],['تاريخ الطلب',apTime(r.created_at)]].filter(x=>x[1]!==''&&x[1]!=null);
  const fl=(r.files||[]).map(f=>esc(f.name)).join('، ')||'لا مرفقات';
  const body='<h3>ملخص الطلب</h3><div class="mtk">'+F.map(([l,v])=>`<div><small>${esc(l)}</small><b>${esc(String(v))}</b></div>`).join('')+'</div>'+apPos(r)+det+'<h3>مراحل الاعتماد</h3><p>'+apChain(r)+'</p><h3>المرفقات</h3><p>'+fl+'</p><h3>السجل</h3><table class="t"><thead><tr><th>الوقت</th><th>المستخدم</th><th>الإجراء</th><th>ملاحظة</th></tr></thead><tbody>'+apLogRows(r)+'</tbody></table>';
  return docHtml({title:'طلب اعتماد رقم '+r.no+' — '+(AP_KIND[r.kind]||r.kind),sub:esc(r.title||''),body,pid:r.project_id});
}
function apDlg(id){
  const r=S.ap.list.find(x=>x.id===id);if(!r)return;
  const pn=(P()[r.project_id]||{}).name||'';
  const logs=apLogRows(r);
  const files=(r.files||[]).map((f,i)=>`<button class="btn sm" data-a="apFile" data-i="${esc(r.id)}" data-n="${i}">📎 ${esc(f.name)} <small>${fsz(f.size||0)}</small></button>`).join(' ')||'<span class="mut">لا مرفقات</span>';
  const can=apCanDecide(r),lr=[...(r.log||[])].reverse().find(l=>l.act==='return'),rtn=r.status==='returned'&&lr?`<div class="box" style="border-color:#d9a441;background:#fff8e6;padding:10px 14px;margin:8px 0"><b>⚠ أُرجع إليك للتعديل</b> — من ${esc(lr.name||apRoleL(lr.role)||'')}<br><b>سبب الإرجاع:</b> ${esc(lr.note||'—')}<br><small class="mut">عدّل المطلوب ثم اضغط «تعديل وإعادة الإرسال» أسفل الصفحة.</small></div>`:'';
  $('#stm').innerHTML=`<div class="dh"><div><h2>طلب رقم ${r.no} — ${esc(AP_KIND[r.kind]||r.kind)}</h2><p>${AP_ST[r.status]}</p></div><button class="x" data-a="sclose" aria-label="إغلاق">✕</button></div><div class="db">
${T([{h:'المشروع',k:'t'},{h:'البيان',k:'t'},{h:'المبلغ',k:'n'},{h:'مقدّم الطلب',k:'t'},{h:'التاريخ',k:'d'}],[{cells:[esc(pn)||'—',esc(r.title),r.amount!=null?'<b>'+fm(r.amount)+'</b>':'—',esc(r.created_name||'')+' <small>('+esc(apRoleL(r.created_role)||'')+')</small>',apTime(r.created_at)]}])}
${rtn}${apDetail(r)}
<h3>مراحل الاعتماد</h3><p>${apChain(r)}</p>
<h3>المرفقات${r.status==='pending'?'':' <small class="mut">(تبقى بعد الاعتماد للمراجعة، وتُحذف عند الرفض أو الإلغاء)</small>'}</h3><p>${files}</p>
<h3>السجل</h3><table class="t"><thead><tr><th>الوقت</th><th>المستخدم</th><th>الإجراء</th><th>ملاحظة</th></tr></thead><tbody>${logs}</tbody></table>
<div class="apcm" style="display:flex;gap:8px;margin:10px 0"><input id="apcm_t" maxlength="1000" placeholder="اكتب تعليقًا لبقية المعنيين بالطلب…" style="flex:1"><button class="btn" data-a="apCm" data-i="${esc(r.id)}">إرسال التعليق</button></div>
<div class="acts"><button class="btn" data-a="apReqView" data-i="${esc(r.id)}" type="button">معاينة الطلب (صفحة)</button>${can&&!(r.files||[]).length?'<p class="mut" style="color:#14234b;font-weight:700">⚠ لا مرفقات في هذا الطلب: لا يمكن اعتماده. أرجعه لمقدّمه ليرفق المستندات.</p>':''}${can?`<button class="btn p" data-a="apOk" data-i="${esc(r.id)}"${(r.files||[]).length?'':' disabled title="لا يُعتمد بلا مرفقات"'}>اعتماد</button>${S.cl.role==='admin'&&r.chain.length-r.step>1?`<button class="btn" data-a="apOkAll" data-i="${esc(r.id)}">اعتماد نهائي (يتخطى المراحل)</button>`:''}<button class="btn dng" data-a="apNo" data-i="${esc(r.id)}">رفض</button>`:''}${can?`<button class="btn" data-a="apRet" data-i="${esc(r.id)}">إرجاع للتعديل</button>`:''}${r.status==='returned'&&apMine(r)?`<button class="btn p" data-a="apEdit" data-i="${esc(r.id)}">تعديل وإعادة الإرسال</button>`:''}${(r.status==='pending'||r.status==='returned')&&apMine(r)?`<button class="btn dng" data-a="apCancel" data-i="${esc(r.id)}">سحب الطلب</button>`:''}</div></div>`;
  if(!$('#stm').open)$('#stm').showModal();
}
const apRetNote=r=>{const l=[...(r.log||[])].reverse().find(x=>x.act==='return');return l&&l.note?`<br><small class="mut">سبب الإرجاع: ${esc(String(l.note).slice(0,80))}</small>`:''};
async function apReturn(id,note){
  const r=await native.cloud('apprReturn',id,note);
  if(!r.ok){toast('تعذّر الإرجاع: '+({FORBIDDEN:'لا تملك صلاحية هذه المرحلة',NOT_PENDING:'الطلب لم يعد معلّقًا',SELF_APPROVE:'لا يمكنك إرجاع طلبك بنفسك',NOTE_REQUIRED:'اكتب سبب الإرجاع'}[r.e]||r.m));return}
  toast('أُرجع الطلب للمنشئ للتعديل');try{$('#stm').close()}catch{}await apFetch();render();
}
async function apDecide(id,ok,note,all){
  const r=await native.cloud('apprDecide',id,ok,note,all);
  if(!r.ok){toast('تعذّر: '+({FORBIDDEN:'لا تملك صلاحية هذه المرحلة',NOT_PENDING:'الطلب لم يعد معلّقًا',SELF_APPROVE:'لا يمكنك اعتماد طلبك بنفسك',NOTE_REQUIRED:'اكتب سبب الرفض',FILES_REQUIRED:'لا يُعتمد طلب بلا مرفقات: أرجعه لمقدّمه ليرفق المستندات'}[r.e]||r.m));return}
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
      apSubmit('mt_close',x.pid,'إقفال طلب صيانة رقم '+x.no+' — وحدة '+x.unit,paid?+o.amount:(Number(o.cost)||0),{id:x.id,done:o.done,delivered:x.delivered||'',revNet:mtProf(x).rev,expNet:mtProf(x).exNet,profit:mtProf(x).profit,nExp:mtProf(x).n,cost:Number(o.cost)||0,paid,note:o.note||'',pay:paid?{id:'q'+uid(),date:o.pdate,amount:+o.amount,note:o.note||''}:null},o.files);return}});
}

/* ---------- عرض تفاصيل الطلب قبل القرار ---------- */
const AP_LB={delivered:'تاريخ التسليم',revNet:'صافي الإيراد (قبل الضريبة)',expNet:'صافي المصروفات',profit:'صافي الربح',nExp:'عدد بنود المصروفات',unit:'الوحدة',tenant:'المستأجر',owner:'المالك',rent:'قيمة الإيجار',fee:'رسوم الأملاك',cfee:'رسوم عقد الإيجار',start:'بداية الإيجار',end:'نهاية الإيجار',period:'فترة العقد',count:'عدد الدفعات',freq:'دورة الدفع',signDate:'تاريخ إبرام العقد',ejar:'رقم عقد إيجار',sap:'رقم SAP',vatRate:'ضريبة القيمة المضافة %',grace:'فترة السماح (يوم)',deposit:'التأمين',svc:'رسوم إضافية',notes:'ملاحظات',conditions:'الشروط الخاصة',kind:'النوع',date:'التاريخ',amount:'المبلغ',from:'الاستحقاق من',to:'الاستحقاق إلى',method:'طريقة الدفع',note:'ملاحظة',cat:'التصنيف',vendor:'الجهة المنفذة',cost:'التكلفة',desc:'الوصف',done:'تاريخ الإنجاز',pdate:'تاريخ السداد',payer:'يتحمل التكلفة',prio:'الأولوية',name:'الاسم',type:'النوع',year:'السنة',annualRent:'الإيجار السنوي',pid:'',cid:'',pay:'',req:'',obj:'',id:'',by:'دُفع بواسطة',item:'البند',sap:'رقم القيد المحاسبي',unit:'الوحدة',paid:'',done:'تاريخ الإنجاز',ow:'',due:'تاريخ الاستحقاق',vphone:'جوال الجهة المنفذة',payment:'قيمة الدفعة',service:'رسوم الخدمات',contract:'رسوم عقد الإيجار',prev:'مبالغ سابقة',maint:'صيانة',clean:'نظافة',elec:'كهرباء',net:'إنترنت',other:'أخرى',cstart:'بداية العقد',cend:'نهاية العقد',ctype:'نوع العقد',no:'الرقم',prevNote:'بيان المبالغ السابقة',mgmtAmt:'رسوم الإدارة (يدوي)',vatAmt:'الضريبة (يدوي)'};
const AP_VAL={owner:'المالك',tenant:'المستأجر',company:'الشركة',direct:'مباشر',union:'اتحاد الملاك',renew:'تجديد',new:'جديد'};
const apV=(k,v)=>['by','payer','ctype','via'].includes(k)&&AP_VAL[v]?AP_VAL[v]:v;
const AP_SKIP=new Set(['id','sap0','pid','cid','i','ap','apBy','apFiles','rno','files','k','oldDates','prevRemaining','extra','payments','pname','newUnit','newOwner','newTenant','ov','c','pay','req','obj']);
function apFlat(pl){const out=[];const walk=(o,pre)=>{for(const[k,v]of Object.entries(o||{})){if(AP_SKIP.has(k)&&!pre&&typeof v!=='object')continue;if(v==null||v===''||typeof v==='boolean')continue;
  if(typeof v==='object'){if(!pre&&['pay','req','obj'].includes(k))walk(v,[k]);continue}
  if(['id','rno','ap','apBy','inst'].includes(k)&&pre)continue;if(AP_SKIP.has(k)&&k!=='note'&&k!=='notes')continue;
  out.push({path:[...(pre||[]),k],k,v})}};walk(pl,null);return out}
let _anView=null,_agV=null;
function apAnalysis(o){
  _anView=o;
  const k=anaFor(o),L=k.lines,ann=+o.annualRent||0,pct=ann>0?Math.round(k.payment/ann*1000)/10:0,mg=o.mgmt||{},yr=String(o.date||'').slice(0,4);
  const n2=v=>(+v||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
  const F=[['المشروع',pname(o.pid)],['الوحدة',o.unit],['المالك',o.owner],['المستأجر',o.tenant],['بداية الإيجار',o.cstart],['نهاية الإيجار',o.cend],['نوع العقد',o.ctype==='renew'?'تجديد':o.ctype==='new'?'جديد':''],['رقم عقد إيجار',o.ejar],['رقم ساب SAP',o.sap],['رقم التحليل',o.no],['فترة الدفعة (محل التحليل)',(o.pstart||o.pend)?'من '+(o.pstart||'—')+' إلى '+(o.pend||'—'):''],['تاريخ التحليل',o.date]].filter(x=>x[1]);
  const ded=[['الرسوم السنوية للخدمات '+yr,L.service],['إدارة الأملاك'+(mg.type==='pct'&&+mg.value>0?' ('+(+mg.value)+'%)':''),L.mgmt],['ضريبة القيمة المضافة على الخدمات والإدارة ('+VATP()+'%)',k.vat],['رسوم توثيق عقد الإيجار',L.contract],['مبالغ سابقة (دفعة من المديونية)'+(o.prevNote?' — '+o.prevNote:''),L.prev],['فواتير الصيانة (شاملة الضريبة)',L.maint],['النظافة (شاملة الضريبة)',L.clean],['الكهرباء',L.elec||0],['الإنترنت',L.net||0],['أخرى',L.other||0]];
  const rows=[{cls:'hd',cells:['قيمة الإيجار السنوي للوحدة',n2(ann),'']},{cells:['الدفعة المسددة من الإيجار'+(pct?' ('+pct+'% من السنوي)':''),'<b>'+n2(k.payment)+'</b>','']}]
    .concat(ded.map(d=>({cells:[esc(d[0]),n2(d[1]),''] })));
  rows.push({cls:'tot',cells:['إجمالي الاستقطاعات','<b>'+n2(k.totalDed)+'</b>','']});rows.push({cls:'net',cells:['صافي الإيجار بعد الاستقطاعات','<b>'+n2(k.netOwner)+'</b>','']});
  return '<h3>بيانات التحليل المالي</h3><div class="mtk">'+F.map(([l,v])=>`<div><small>${l}</small><b>${esc(String(v))}</b></div>`).join('')+'</div>'
   +'<h3>بيان القيمة الإيجارية والاستقطاعات (ريال سعودي)</h3>'+T([{h:'البند',k:'t'},{h:'المبلغ',k:'n'},{h:'',k:'t'}],rows.map(r=>({cls:r.cls,cells:r.cells.slice(0,2)})).map(r=>({...r})))
   +(k.over?'<p class="mut" style="color:#a12b2b;font-weight:700">⚠ الاستقطاعات تتجاوز الدفعة المسددة.</p>':'')
   +(o.note?`<p><b>ملاحظات:</b> ${esc(o.note)}</p>`:'')+'<p><button class="btn p" data-a="apAnView" type="button">معاينة التحليل كاملاً (صفحة)</button></p>';
}
/* مركز المبلغ: الإجمالي / المسدد سابقًا / هذه الدفعة / المتبقي بعد الاعتماد */
function apPos(r){
  const pl=r.payload||{},py=pl.pay;if(!py||!['rent_pay','svc_pay','mt_pay'].includes(r.kind))return '';
  try{let tot=0,paid=0,done=false,lab='المبلغ المستحق';
    if(r.kind==='svc_pay'){const x=svById(pl.id);if(!x)return '';tot=+x.total||0;paid=svPaid(x);done=(x.pays||[]).some(y=>y.id===py.id)}
    else if(r.kind==='mt_pay'){const x=mtById(pl.id);if(!x)return '';tot=mtCost(x);paid=mtPaid(x);done=(x.pays||[]).some(y=>y.id===py.id)}
    else{const o=rows().find(z=>z.pid===pl.pid&&z.c.id===pl.cid);if(!o)return '';const c=o.c;tot=o.r.total;paid=o.r.paid;done=((c.payments||[]).some(y=>y.id===py.id));lab='إجمالي العقد'}
    const amt=+py.amount||0,before=done?paid-amt:paid,after=Math.max(0,Math.round((tot-before-amt)*100)/100);
    return `<h3>موقف المبلغ</h3><div class="mtk"><div><small>${lab}</small><b>${fm(tot)}</b></div><div><small>المسدد سابقًا</small><b>${fm(before)}</b></div><div><small>هذه الدفعة</small><b>${fm(amt)}</b></div><div><small>المتبقي بعد الاعتماد</small><b style="color:${after>0.005?'#b42318':'#067647'}">${fm(after)}</b></div></div>`}catch(e){return ''}
}
function apDetail(r){
  const pl=r.payload||{};let h='';
  if(r.kind==='analysis'&&pl.obj){h=apAnalysis(pl.obj)}
  else if(r.kind==='agreement'&&pl.obj){_agV=pl.obj;_agN=apDocNm('اتفاقية تأجير',r);const L=apFlat(pl).filter(x=>AP_LB[x.k]||/[\u0600-\u06FF]/.test(x.k));h='<h3>تفاصيل الطلب</h3><div class="mtk">'+L.map(x=>`<div><small>${esc(AP_LB[x.k]||x.k)}</small><b>${esc(String(x.v))}</b></div>`).join('')+'</div><p><button class="btn p" data-a="apAgView" type="button">عرض الاتفاقية كاملة (صفحة)</button></p>'}
  else if(r.kind==='contract'&&pl.c){
    const c=pl.c,p=P()[pl.pid]||S.db.projects[pl.pid],pn=(p&&p.name)||pl.pname||'';
    let sch='';try{const t=calc({start:c.start,end:c.end,rent:c.rent,count:c.count,period:c.period,plan:c.plan||null},MODE(),TODAY);
      sch=t.inst&&t.inst.length?T([{h:'#',k:'n'},{h:'الاستحقاق',k:'d'},{h:'المبلغ',k:'n'}],t.inst.map(i=>({cells:[i.n,i.date!=null?iso(i.date):'—',fm(i.amount)]}))):''}catch{}
    const F=[['المشروع',pn],['الوحدة',c.unit],['المالك',c.owner],['المستأجر',c.tenant],['قيمة الإيجار',c.rent!=null&&c.rent!==''?fm(+c.rent):''],['بداية الإيجار',c.start],['نهاية الإيجار',c.end],['فترة العقد',c.period],['عدد الدفعات',c.count],['رسوم الأملاك',c.fee!==''&&c.fee!=null?fm(+c.fee):''],['رسوم عقد الإيجار',c.cfee?fm(+c.cfee):''],['رقم عقد إيجار',c.ejar],['رقم SAP',c.sap],['تاريخ الإبرام',c.signDate],['فترة السماح',c.grace],['الضريبة',+c.vatRate?c.vatRate+'%':''],['النوع',c.kind==='ext'?'عقد خارجي':'داخلي'],['وحدة جديدة',pl.newUnit?'نعم':''],['مالك جديد',pl.newOwner?'نعم':''],['مستأجر جديد',pl.newTenant?'نعم':''],['إنهاء عقد سابق',pl.ov?'نعم — العقد المتداخل يُنهى عند الاعتماد':''],['ملاحظات',c.notes]].filter(x=>x[1]!==''&&x[1]!=null);
    h='<h3>بيانات العقد المطلوب اعتماده</h3><div class="mtk">'+F.map(([l,v])=>`<div><small>${esc(l)}</small><b>${esc(String(v))}</b></div>`).join('')+'</div>'+(sch?'<h3>جدول الأقساط</h3>'+sch:'');
    try{const cc={...c,id:'pv'+r.id};_ctV={pid:pl.pid,pn,c:cc,ext:c.kind==='ext',r:calc(cc,MODE(),TODAY)};_ctN=apDocNm('عقد إيجار',r);h+='<p><button class="btn p" data-a="apCtView" type="button">معاينة العقد كاملاً (صفحة)</button></p>'}catch{_ctV=null}
  }else{
    const L=apFlat(pl);if(L.length)h='<h3>تفاصيل الطلب</h3><div class="mtk">'+L.filter(x=>AP_LB[x.k]||/[\u0600-\u06FF]/.test(x.k)).map(x=>`<div><small>${esc(AP_LB[x.k]||x.k)}</small><b>${esc(String(x.v))}</b></div>`).join('')+'</div>';
  }
  h=apPos(r)+h;
  const rv_=apRcv(r);if(rv_){_rcV=rv_;_rcN=apDocNm('سند قبض',r);h+='<p><button class="btn p" data-a="apRcView" type="button">عرض سند القبض (معاينة)</button></p>'}
  return h;
}
let _rcV=null,_rcN='',_agN='',_ctV=null,_ctN='';
const apDocNm=(lb,r)=>fname(lb,String(r.title||'').replace(/^[^—]*—\s*/,'').replace(/\s\/\s/g,' - '))+'.pdf';
function apRcv(r){
  const pl=r.payload||{},py=pl.pay;if(!py||!['rent_pay','svc_pay','mt_pay','fee_pay','other_pay'].includes(r.kind))return null;
  try{let from='',pid=r.project_id||pl.pid||'';
    if(r.kind==='rent_pay'||r.kind==='fee_pay'){const p=P()[pl.pid],c=p&&p.contracts.find(z=>z.id===pl.cid);from=c?(r.kind==='fee_pay'?c.owner:c.tenant)||'':'';pid=pl.pid}
    else if(r.kind==='svc_pay'){const x=svById(pl.id);from=x?x.name||'':'';pid=x?x.pid:pid}
    else if(r.kind==='mt_pay'){const x=mtById(pl.id);from=x?(mtCtx(x.pid,x.unit).tenant||''):'';pid=x?x.pid:pid}
    const m=py.method||'';return rcvDoc({amount:+py.amount||0,date:py.date||iso(TODAY),rno:''},from,r.title||'',m,pid).html}catch(e){return null}
}
/* ---------- تعديل وإعادة الإرسال ---------- */
function apEditDlg(id){
  const r=S.ap.list.find(x=>x.id===id);if(!r||r.status!=='returned')return;
  const pl=structuredClone(r.payload||{}),files=(r.files||[]).map(f=>({name:f.name,size:f.size,path:f.path,f:''}));
  S.apRe={id:r.id,files:r.files||[]};
  try{$('#stm').close()}catch{}
  if(r.kind==='contract'&&pl.c){const c={...pl.c,pid:pl.pid,files};setTimeout(()=>contractForm(false,c),50);return}
  if(r.kind==='agreement'&&pl.obj){S.apRe.ag=true;setTimeout(()=>agrForm(null,{...pl.obj,files}),50);return}
  if(r.kind==='analysis'&&pl.obj){S.apRe.an=true;setTimeout(()=>anForm(null,{...pl.obj,files}),50);return}
  const L=apFlat(pl).filter(x=>AP_LB[x.k]||/[\u0600-\u06FF]/.test(x.k));
  const SELO={method:[['حوالة','حوالة'],['خصم من التحليل','خصم من التحليل'],['نقدًا','نقدًا'],['شبكة','شبكة'],['شيك','شيك'],['حوالة بنكية','حوالة بنكية'],['منصة إيجار','منصة إيجار']],by:[['owner','المالك'],['tenant','المستأجر']],payer:[['owner','المالك'],['tenant','المستأجر'],['company','الشركة']]};
  formDlg({title:'تعديل الطلب رقم '+r.no+' وإعادة إرساله',save:'إعادة الإرسال للاعتماد',vals:{...Object.fromEntries(L.map((x,i)=>['f'+i,x.v])),files},
    fields:[...L.map((x,i)=>SELO[x.k]&&SELO[x.k].some(o=>o[0]===x.v)?({k:'f'+i,l:AP_LB[x.k]||x.k,t:'select',opts:SELO[x.k]}):({k:'f'+i,l:AP_LB[x.k]||x.k,t:/^\d{4}-\d{2}-\d{2}$/.test(String(x.v))?'date':typeof x.v==='number'?'number':'text',full:String(x.v).length>40?1:0})),{k:'files',l:'المرفقات (إلزامية)',t:'files'}],
    onSave:o=>{if(!(o.files||[]).length)return 'المرفقات إلزامية';
      let amt=r.amount;for(const[i,x]of L.entries()){let v=o['f'+i];if(typeof x.v==='number')v=v===''?0:+v;let t=pl;for(const k of x.path.slice(0,-1))t=t[k];t[x.k]=v;if(x.k==='amount'&&x.path.length<=2&&typeof v==='number')amt=v}
      apSubmit(r.kind,r.project_id,r.title,amt,pl,o.files)}});
}
document.getElementById('frm').addEventListener('close',()=>{setTimeout(()=>{if(S.apRe&&!document.getElementById('frm').open)S.apRe=null},800)});
Object.assign(act,{
  mtClose:b=>{const x=mtById(b.dataset.i);if(x&&typeof mtExpGate==='function'&&mtExpGate(x))return toast(mtExpGate(x));mtCloseForm(b.dataset.i)},
  apOpen:b=>apDlg(b.dataset.i),apEdit:b=>apEditDlg(b.dataset.i),
  apRet:b=>{const id=b.dataset.i;formDlg({title:'إرجاع الطلب للتعديل',save:'إرجاع للمنشئ',fields:[{k:'note',l:'سبب الإرجاع وما المطلوب تعديله *',t:'area',full:1}],onSave:o=>{if(!o.note)return 'اكتب سبب الإرجاع';apReturn(id,o.note)}})},
apTab:b=>{S.ap.tab=b.dataset.t;render()},
  apOk:b=>apDecide(b.dataset.i,true,'',false),apOkAll:b=>apDecide(b.dataset.i,true,'',true),
  apNo:b=>{const id=b.dataset.i;formDlg({title:'رفض الطلب',save:'رفض',fields:[{k:'note',l:'سبب الرفض *',t:'area',full:1}],onSave:o=>{if(!o.note)return 'سبب الرفض مطلوب';apDecide(id,false,o.note,false)}})},
  apCancel:b=>arm(b,async()=>{const id=b.dataset.i,rq=S.ap.list.find(x=>x.id===id),r=await native.cloud('apprCancel',id);if(r.ok){if(rq)native.cloud('apprClean',(rq.files||[]).map(f=>f.path));try{$('#stm').close()}catch{}await apFetch();render();toast('أُلغي الطلب')}else toast('تعذّر الإلغاء')}),
  apArc:async()=>{const r=await native.cloud('apprArchiveOpen');if(!r.ok)toast('تعذّر فتح المجلد')},
  apCm:async b=>{const t=$('#apcm_t'),v=(t&&t.value||'').trim();if(!v){toast('اكتب التعليق أولًا');return}const r=await native.cloud('apprComment',b.dataset.i,v);if(!r.ok){toast('تعذّر إرسال التعليق'+(r.m?': '+r.m:''));return}toast('أُضيف التعليق');await apFetch();const rq=S.ap.list.find(x=>x.id===b.dataset.i);if(rq)apDlg(rq.id);else render()},
  apFile:async b=>{const r=S.ap.list.find(x=>x.id===b.dataset.i),f=r&&r.files[+b.dataset.n];if(!f)return;const o=await native.cloud('apprOpen',f.path,f.name);if(!o.ok||typeof o.v==='string'&&o.v)toast(o.ok?o.v:(o.m||'تعذّر فتح المرفق'))}
});
document.addEventListener('input',e=>{if(e.target.id==='ap_q'){S.ap.q=e.target.value;render()}});
setInterval(()=>{apFetch().catch(()=>0)},20000);setTimeout(()=>apFetch().catch(()=>0),5000);

Object.assign(act,{apReqView:b=>{const r=S.ap.list.find(x=>x.id===b.dataset.i);if(r)docPv(apReqDoc(r),'معاينة الطلب',apDocNm('طلب اعتماد '+(AP_KIND[r.kind]||''),r))},apCtView:()=>{if(_ctV)docPv(leaseDoc(_ctV),'معاينة العقد',_ctN);else toast('تعذّرت المعاينة')},apRcView:()=>{if(_rcV)docPv(_rcV,'معاينة سند القبض',_rcN);else toast('تعذّرت المعاينة')},apAgView:()=>{if(_agV)docPv(agrDoc(_agV),'معاينة الاتفاقية',_agN);else toast('تعذّرت المعاينة')},apAnView:()=>{if(_anView)anPreviewDlg(_anView);else toast('تعذّرت المعاينة')}});
