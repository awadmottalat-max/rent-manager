'use strict';
/* تنبيه انتهاء المستندات · إقفال الفترات المحاسبية · إخفاء المبالغ حسب الدور · تقرير التعثر المبكر */

/* ================= إخفاء المبالغ والأرباح حسب الدور ================= */
const hdRoles=()=>{const s=S.db&&S.db.settings;return Array.isArray(s&&s.hideRoles)?s.hideRoles:[]};
function hdCalc(){const c=S.cl;window.__hideAmt=!!(c&&c.on&&c.role&&c.role!=='admin'&&hdRoles().includes(c.role))}
const HD_VIEWS=['fin','flow','kpi','mtkpi','ownstmt','dueproj','mgmtrep','cmpproj','profit','unit360'];

/* ================= إقفال الفترات ================= */
const lkTo=()=>{const v=S.db&&S.db.settings&&S.db.settings.lockTo;return /^\d{4}-\d{2}-\d{2}$/.test(v||'')?v:''};
const lkHit=d=>{const L=lkTo();return !!(L&&d&&/^\d{4}-\d{2}-\d{2}/.test(d)&&String(d).slice(0,10)<=L)};
const lkMsg=()=>'الفترة مقفلة حتى '+lkTo()+' — لا يمكن إضافة أو تعديل أو حذف عمليات مؤرخة ضمنها. يفتحها المالك من «إقفال الفترات»';
{
  const _fd=formDlg;
  formDlg=function(o){
    if(o&&typeof o.onSave==='function'&&/^(تسجيل دفعة|تسجيل سداد|استلام دفعة|إضافة مصروف|تعديل مصروف)/.test(String(o.title||''))&&(o.fields||[]).some(f=>f.k==='date')){
      const orig=o.onSave,old=(o.vals&&o.vals.date)||'';
      const w=function(v){if(lkTo()&&(lkHit(v&&v.date)||lkHit(old)))return lkMsg();return orig.apply(this,arguments)};
      w.toString=()=>String(orig);o={...o,onSave:w};
    }
    return _fd(o);
  };
}
{
  const guard=(name,dateOf)=>{const f=act[name];if(!f)return;act[name]=function(b){let d='';try{d=dateOf(b)||''}catch{}if(lkTo()&&lkHit(d)){toast(lkMsg());return}return f.apply(this,arguments)}};
  guard('delPay',b=>{const p=(P()[S.cur.pid].contracts.find(c=>c.id===S.cur.cid).payments||[]).find(p=>p.id===b.dataset.i);return p&&p.date});
  guard('svPayDel',b=>{const x=svById(b.dataset.i),q=x&&(x.pays||[]).find(q=>q.id===b.dataset.q);return q&&q.date});
  guard('mtPayDel',b=>{const x=mtById(b.dataset.i),q=x&&(x.pays||[]).find(q=>q.id===b.dataset.q);return q&&q.date});
  guard('mtExDel',b=>{const x=mtById(b.dataset.i),e=x&&mtExp(x).find(z=>z.id===b.dataset.e);return e&&e.date});
  if(typeof apDo==='function'){const _ad=apDo;apDo=function(r){const d=r&&r.payload&&r.payload.pay&&r.payload.pay.date;if(lkTo()&&lkHit(d)){toast('الطلب رقم '+r.no+' مؤرخ ضمن فترة مقفلة (حتى '+lkTo()+')');return false}return _ad.apply(this,arguments)}}
}
const lkMine=()=>!S.cl||!S.cl.on||S.cl.role==='admin';
function vLock(){
  const L=lkTo(),mine=lkMine(),eom=(y,m)=>iso(new Date(Date.UTC(y,m+1,0)));
  const ty=TODAY.getUTCFullYear?TODAY.getUTCFullYear():new Date().getFullYear(),tm=TODAY.getUTCMonth?TODAY.getUTCMonth():new Date().getMonth();
  const opts=[];for(let i=1;i<=18;i++){const d=new Date(Date.UTC(ty,tm-i+1,0));opts.push(iso(d))}
  const au=(S.db.audit||[]).filter(a=>a.k==='lock').slice(-8).reverse();
  return `<h1>إقفال الفترات</h1><p class="sub">بعد مراجعة شهر وإقفاله لا يمكن لأي مستخدم إضافة أو تعديل أو حذف دفعات إيجار أو سداد خدمات ومياه أو دفعات ومصروفات صيانة مؤرخة ضمنه (يشمل الطلبات المعتمدة المؤرخة ضمنه). فتح الفترة أو تغييرها للمالك فقط ويُسجَّل في سجل التعديلات.</p>
<div class="card"><h3>الحالة الحالية</h3><p style="font-size:18px;margin:8px 0">${L?'🔒 مقفلة حتى <b>'+esc(L)+'</b>':'<span class="mut">لا توجد فترة مقفلة</span>'}</p>
${mine?`<div class="acts"><label>إقفال حتى نهاية <select id="lk_d"><option value="">— اختر الشهر —</option>${opts.map(d=>`<option value="${d}"${d===L?' selected':''}>${d}</option>`).join('')}</select></label><button class="btn p" data-a="lkSet">تطبيق الإقفال</button>${L?'<button class="btn dng" data-a="lkOpen">فتح كل الفترات</button>':''}</div>`:'<p class="mut">تغيير الإقفال متاح للمالك فقط.</p>'}</div>
${au.length?`<h3>آخر تغييرات الإقفال</h3>${T([{h:'الوقت',k:'d'},{h:'المستخدم',k:'t'},{h:'التغيير',k:'t'}],au.map(a=>({cells:[esc(String(a.t||'').slice(0,16).replace('T',' ')),esc(a.u||''),esc(a.d||'')]})))}`:''}`;
}
VF.lock=vLock;
function lkApply(v){
  if(!lkMine()){toast('للمالك فقط');return}
  const old=lkTo();S.db.settings.lockTo=v||'';
  (S.db.audit=S.db.audit||[]).push({t:new Date().toISOString(),u:(S.cl&&S.cl.me&&S.cl.me.name)||(S.ap&&S.ap.me&&S.ap.me.full_name)||'المالك',a:'edit',k:'lock',d:(old||'بلا إقفال')+' ← '+(v||'بلا إقفال')});
  persist();toast(v?'أُقفلت الفترة حتى '+v:'فُتحت كل الفترات');render();
}
Object.assign(act,{lkSet:()=>{const v=($('#lk_d')||{}).value;if(!v){toast('اختر الشهر');return}lkApply(v)},lkOpen:b=>arm(b,()=>lkApply(''))});

/* ================= تنبيه انتهاء المستندات ================= */
const DX_TYPES=['صك ملكية','رخصة دفاع مدني','رخصة بلدية','تأمين','عقد صيانة','عقد مورد','سجل تجاري','شهادة / ترخيص','وثيقة أخرى'];
Object.assign(S,{dx:{p:'',s:'',q:''}});
const dxDocs=()=>Array.isArray(S.db.docs)?S.db.docs:(S.db.docs=[]);
function dxSt(d){
  const e=pd(d.exp);if(e==null)return{k:'none',l:'بلا تاريخ',n:null,c:''};const t=pd(iso(TODAY)),n=Math.round((e-t)/DAY),a=+d.days>0?+d.days:60;
  return n<0?{k:'exp',l:'منتهٍ منذ '+(-n)+' يوم',n,c:'late'}:n<=30?{k:'s30',l:'خلال '+n+' يوم',n,c:'late'}:n<=a?{k:'soon',l:'خلال '+n+' يوم',n,c:'warn'}:{k:'ok',l:'ساري ('+n+' يوم)',n,c:'ok'};
}
const dxAlertN=()=>{try{return dxDocs().filter(d=>{const s=dxSt(d);return s.k==='exp'||s.k==='s30'||s.k==='soon'}).length}catch{return 0}};
function dxForm(id){
  const x=id?dxDocs().find(d=>d.id===id):null,pl=[['','— عام (على الشركة) —'],...PL()];
  formDlg({title:x?'تعديل مستند':'إضافة مستند',save:'حفظ',vals:x||{type:DX_TYPES[0],days:60},fields:[
    {k:'name',l:'اسم المستند',full:true},{k:'type',l:'النوع',t:'select',opts:DX_TYPES.map(t=>[t,t])},{k:'pid',l:'المشروع',t:'select',opts:pl},
    {k:'unit',l:'الوحدة (اختياري)'},{k:'no',l:'رقم المستند'},{k:'exp',l:'تاريخ الانتهاء',t:'date'},{k:'days',l:'التنبيه قبل الانتهاء بـ (يوم)',t:'number'},
    {k:'note',l:'ملاحظات / الجهة',t:'area',full:true}],
    onSave:o=>{
      if(!o.name||!String(o.name).trim())return 'أدخل اسم المستند';
      if(!o.exp)return 'أدخل تاريخ الانتهاء';
      const r={id:x?x.id:'d'+uid(),name:String(o.name).trim(),type:o.type||DX_TYPES[0],pid:o.pid||'',unit:o.unit||'',no:o.no||'',exp:o.exp,days:+o.days>0?+o.days:60,note:o.note||''};
      if(x)Object.assign(x,r);else dxDocs().push(r);
      persist();toast('تم حفظ المستند');render();
    }});
}
function vDocExp(){
  const E=S.dx,q=(E.q||'').toLowerCase(),L=dxDocs().filter(d=>MS(E.p,d.pid||'_')&&(!E.s||MS(E.s,dxSt(d).k))&&(!q||(d.name+' '+d.no+' '+d.unit+' '+d.type).toLowerCase().includes(q)));
  L.sort((a,b)=>String(a.exp||'9').localeCompare(String(b.exp||'9')));
  const all=dxDocs(),c=k=>all.filter(d=>dxSt(d).k===k).length,sc=typeof scopeSet==='function'?scopeSet():null;
  const cols=[{h:'المستند',k:'t'},{h:'النوع',k:'t'},{h:'المشروع',k:'t'},{h:'الوحدة',k:'t'},{h:'الرقم',k:'t'},{h:'الانتهاء',k:'d'},{h:'الحالة',k:'t'},{h:'',k:'ac'}];
  const rws=L.filter(d=>!sc||!d.pid||sc.has(d.pid)).map(d=>{const s=dxSt(d);return{cls:s.c==='late'?'late':s.c==='warn'?'soon':'',cells:['<b>'+esc(d.name)+'</b>'+(d.note?'<div class="mut" style="font-size:12px">'+esc(d.note)+'</div>':''),esc(d.type),esc(d.pid?pname(d.pid):'عام'),esc(d.unit)||'—',esc(d.no)||'—',esc(d.exp||'—'),`<span class="ch ${s.c}">${esc(s.l)}</span>`,`<button class="btn sm" data-a="dxEdit" data-i="${esc(d.id)}">تعديل</button> <button class="btn sm dng" data-a="dxDel" data-i="${esc(d.id)}">حذف</button>`]}});
  S.pm={title:'تنبيه انتهاء المستندات',sub:rws.length+' مستند',cols:cols.slice(0,7),rows:L.map(d=>({cells:[d.name,d.type,d.pid?pname(d.pid):'عام',d.unit||'—',d.no||'—',d.exp||'—',dxSt(d).l]})),foot:null,footSpan:0};
  return `<h1>تنبيه انتهاء المستندات</h1><p class="sub">سجّل الصكوك وتراخيص الدفاع المدني والبلدية والتأمين وعقود الصيانة والموردين وغيرها بتاريخ انتهائها، فيظهر تنبيه قبل الانتهاء بالمدة التي تحددها (60 يومًا افتراضيًا) ويُعرض في لوحة التحكم عند فتح التطبيق.</p>
<div class="bar">${msel('dx.p',[['_','عام (على الشركة)'],...PL()],'كل المشاريع')}${msel('dx.s',[['exp','منتهٍ'],['s30','خلال 30 يومًا'],['soon','يقترب'],['ok','ساري']],'كل الحالات')}<input type="search" id="dx_q" placeholder="بحث: مستند، رقم، وحدة" value="${esc(E.q)}"><button class="btn p" data-a="dxAdd">+ إضافة مستند</button></div>
<div class="kpis sm"><div class="kp static"><span>منتهٍ</span><b class="${c('exp')?'l':''}">${c('exp')}</b></div><div class="kp static"><span>خلال 30 يومًا</span><b class="${c('s30')?'l':''}">${c('s30')}</b></div><div class="kp static"><span>يقترب (ضمن مدة التنبيه)</span><b>${c('soon')}</b></div><div class="kp static"><span>ساري</span><b>${c('ok')}</b></div></div>
${rws.length?T(cols,rws):'<p class="empty">لا توجد مستندات. اضغط «+ إضافة مستند».</p>'}`;
}
VF.docexp=vDocExp;
document.addEventListener('input',e=>{if(e.target.id==='dx_q'){S.dx.q=e.target.value.trim();render()}});
Object.assign(act,{dxAdd:()=>dxForm(),dxEdit:b=>dxForm(b.dataset.i),dxDel:b=>arm(b,()=>{S.db.docs=dxDocs().filter(d=>d.id!==b.dataset.i);persist();render()})});
/* تنبيه عند فتح التطبيق (مرة يوميًا) */
setTimeout(()=>{try{const n=dxAlertN();if(!n)return;const k='kth_dxn',t=iso(TODAY);if(localStorage.getItem(k)===t)return;localStorage.setItem(k,t);toast('⏰ '+n+' مستند منتهٍ أو يقترب انتهاؤه — راجع «تنبيه انتهاء المستندات»')}catch{}},6000);

/* ================= تقرير التعثر المبكر ================= */
Object.assign(S,{rk:{p:'',g:'',q:''}});
const RK_G=[['hi','مرتفع','late'],['md','متوسط','warn'],['lo','منخفض','ok']];
function rkScore(x){
  const c=x.c,r=x.r,res=tsCalc(c,r),k=tsGrade(res),n=k.n;let s=0;const why=[];
  if(n>=2){const miss=1-k.pct;s+=Math.round(35*miss);if(miss>0.2)why.push('نسبة السداد في الموعد '+Math.round(k.pct*100)+'%');
    s+=Math.round(Math.min(20,k.avg/30*20));if(k.avg>7)why.push('متوسط التأخر '+k.avg.toFixed(0)+' يومًا')}
  else{s+=8}
  if(k.cur>0){s+=Math.round(Math.min(25,k.cur/60*25));why.push('قسط متأخر حاليًا '+k.cur+' يومًا')}
  const tot=+r.total||0;if(r.late>0.005&&tot>0){s+=Math.round(Math.min(15,15*r.late/(0.25*tot)));why.push('متأخرات '+fm(r2(r.late))+' ('+Math.round(100*r.late/tot)+'% من العقد)')}
  if(r.late_n>=2){s+=5;why.push(r.late_n+' أقساط متأخرة')}
  if(r.daysToEnd!=null&&r.daysToEnd<=90&&r.late>0.005){s+=5;why.push('ينتهي العقد خلال '+r.daysToEnd+' يومًا وعليه متأخرات')}
  s=Math.min(100,s);return{s,why,k,g:s>=55?'hi':s>=30?'md':'lo'};
}
function vRisk(all){
  const E=S.rk,q=(E.q||'').toLowerCase();
  const L=all.filter(x=>!x.ext&&x.r.st==='ساري'&&MS(E.p,x.pid)).map(x=>({x,k:rkScore(x)})).filter(m=>(!E.g||MS(E.g,m.k.g))&&(!q||((m.x.c.tenant||'')+' '+m.x.c.unit).toLowerCase().includes(q))).sort((a,b)=>b.k.s-a.k.s);
  const c=g=>L.filter(m=>m.k.g===g).length,lateSum=sum(L.filter(m=>m.k.g==='hi'),m=>m.x.r.late>0?m.x.r.late:0);
  const cols=[{h:'المستأجر',k:'t'},{h:'المشروع',k:'t'},{h:'الوحدة',k:'t'},{h:'درجة الخطر',k:'n'},{h:'المستوى',k:'t'},{h:'المتأخرات',k:'n'},{h:'الأسباب',k:'t'}];
  const rws=L.map(m=>{const G=RK_G.find(g=>g[0]===m.k.g);return{cls:m.k.g==='hi'?'late':m.k.g==='md'?'soon':'',attrs:` data-a="open" data-p="${esc(m.x.pid)}" data-c="${esc(m.x.c.id)}"`,cells:['<b>'+esc(m.x.c.tenant||'—')+'</b>',esc(m.x.pn),esc(m.x.c.unit),'<b>'+m.k.s+'</b>',`<span class="ch ${G[2]}">${G[1]}</span>`,m.x.r.late>0.005?fm(r2(m.x.r.late)):'—',esc(m.k.why.join(' · ')||'—')]}});
  S.pmRk=L;
  S.pm={title:'تقرير التعثر المبكر',sub:L.length+' عقدًا ساريًا',cols,rows:L.map(m=>({cls:m.k.g==='hi'?'late':m.k.g==='md'?'soon':'',cells:[m.x.c.tenant||'—',m.x.pn,m.x.c.unit,m.k.s,RK_G.find(g=>g[0]===m.k.g)[1],m.x.r.late>0.005?fm(r2(m.x.r.late)):'—',m.k.why.join(' · ')||'—']})),foot:null,footSpan:0,cover:1,kpis:[{l:'عقود سارية',v:fm(L.length)},{l:'خطر مرتفع',v:fm(c('hi'))},{l:'خطر متوسط',v:fm(c('md'))},{l:'خطر منخفض',v:fm(c('lo'))},{l:'متأخرات المستوى المرتفع',v:fm(r2(lateSum))}]};
  return `<h1>تقرير التعثر المبكر</h1><p class="sub">يرتّب العقود السارية بدرجة خطر من 0 إلى 100 تجمع: نسبة السداد في الموعد، ومتوسط التأخر، والقسط المتأخر حاليًا، وحجم المتأخرات من قيمة العقد، وتعدد الأقساط المتأخرة، وقرب انتهاء العقد مع وجود متأخرات. <b>مرتفع</b> 55 فأكثر، <b>متوسط</b> 30–54. للمتابعة الاستباقية قبل تفاقم التأخر.</p>
<div class="bar">${msel('rk.p',PL(),'كل المشاريع')}${msel('rk.g',[['hi','مرتفع'],['md','متوسط'],['lo','منخفض']],'كل المستويات')}<input type="search" id="rk_q" placeholder="بحث: مستأجر أو وحدة" value="${esc(E.q)}"></div>
<div class="kpis sm"><div class="kp static"><span>خطر مرتفع</span><b class="${c('hi')?'l':''}">${c('hi')}</b></div><div class="kp static"><span>خطر متوسط</span><b>${c('md')}</b></div><div class="kp static"><span>خطر منخفض</span><b>${c('lo')}</b></div><div class="kp static"><span>متأخرات المستوى المرتفع</span><b>${fm(r2(lateSum))}</b></div></div>
${rws.length?T(cols,rws):'<p class="empty">لا توجد نتائج.</p>'}`;
}
VF.risk=vRisk;
document.addEventListener('input',e=>{if(e.target.id==='rk_q'){S.rk.q=e.target.value.trim();render()}});
