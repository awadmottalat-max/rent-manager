'use strict';
/* ملاحظات المتابعة على العقود والدفعات: وعد بالسداد / تم التنفيذ / بانتظار جهة / ملاحظة — تظهر في كل شاشة متابعة */
LU['notebook-pen']='<path d="M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.4"/><path d="M2 6h4"/><path d="M2 10h4"/><path d="M2 14h4"/><path d="M2 18h4"/><path d="M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z"/>';
const FN=()=>{const a=Array.isArray(S.db.fnotes)?S.db.fnotes:null;if(!a)return FN_E;for(const n of a)if(n.kind==='done')n.kind='legal';return a};
const FN_E=[];
const FN_W=()=>Array.isArray(S.db.fnotes)?S.db.fnotes:(S.db.fnotes=[]);
const FN_K=[['promise','وعد بالسداد حتى تاريخ'],['follow','موعد متابعة / مهلة حتى تاريخ'],['legal','محال للتنفيذ — الإدارة القانونية / المحكمة'],['settled','تمت التسوية / السداد'],['wait','بانتظار إدارة الأملاك / المالك'],['note','ملاحظة']];
const FN_DATED=k=>k==='promise'||k==='follow';
/* مفتاح الصف: عقد (data-p,data-c) أو بند رسوم/خدمات (svOpen) */
function fnRowKey(tr){
  if(tr.dataset.p&&tr.dataset.c)return[tr.dataset.p,tr.dataset.c];
  if(tr.dataset.a==='svOpen'&&tr.dataset.i&&typeof svById==='function'){const x=svById(tr.dataset.i);if(x)return[x.pid,'sv:'+x.id]}
  if(tr.dataset.a==='svUnit'&&tr.dataset.p&&tr.dataset.u)return[tr.dataset.p,'svu:'+(tr.dataset.d||'svc')+':'+tr.dataset.u];
  return null;
}
function fnCtx(pid,cid){
  if(String(cid).startsWith('svu:')){const[,d,u]=String(cid).split(':');const x=typeof SV==='function'&&SV().find(z=>z.pid===pid&&String(z.unit)===u&&svDom(z)===d&&z.name);return{unit:u,tenant:x?x.name:'',who:x?x.name:'',sv:1}}
  if(String(cid).startsWith('sv:')){const x=typeof svById==='function'&&svById(cid.slice(3));return x?{unit:x.unit,tenant:x.name||'',who:x.name||'',sv:1}:{unit:'',tenant:'',who:''}}
  const c=((P()[pid]||{}).contracts||[]).find(c=>c.id===cid)||{};return{unit:c.unit||'',tenant:c.tenant||'',who:c.tenant||''};
}
const FN_L=Object.fromEntries(FN_K);
const fnOf=(pid,cid)=>FN().filter(n=>n.pid===pid&&n.cid===cid).sort((a,b)=>(b.at||0)-(a.at||0));
/* ألوان: أخضر وعد/مهلة لم تحل، أصفر حلّ موعدها (اليوم)، أحمر انقضت، بنفسجي (ميزان العدالة) محال للتنفيذ، أخضر داكن تمت التسوية */
function fnState(n){
  if(!n)return'none';const td=iso(TODAY);
  if(n.kind==='legal')return'legal';if(n.kind==='settled')return'settled';
  if(FN_DATED(n.kind)&&n.until)return n.until>td?'ok':n.until===td?'due':'late';
  if(n.kind==='wait')return'wait';return'note';
}
const fnShort=n=>({promise:'وعد '+(n.until||''),follow:'متابعة '+(n.until||''),legal:'محال للتنفيذ',settled:'تمت التسوية',wait:'بانتظار جهة',note:'ملاحظة'}[n.kind]||'ملاحظة')+(n.inst?' · قسط '+n.inst:'');
const FN_F=[['','الكل'],['any','لها ملاحظة'],['none','بلا ملاحظة'],['ok','وعد/مهلة لم تحل (أخضر)'],['due','حلّ موعدها اليوم (أصفر)'],['late','انقضى موعدها (أحمر)'],['legal','محال للتنفيذ — المحكمة (بنفسجي)'],['wait','بانتظار جهة'],['settled','تمت التسوية']];
const fnLast=(pid,cid)=>fnOf(pid,cid).find(x=>!x.closed)||null;
function fnChip(pid,cid){
  const L=fnOf(pid,cid),n=L.find(x=>!x.closed)||null;
  const a=`data-a="fnOpen" data-p="${esc(pid)}" data-c="${esc(cid)}"`;
  if(!n)return`<button class="fnb add" ${a} title="إضافة ملاحظة متابعة" aria-label="إضافة ملاحظة متابعة">${luIco('notebook-pen')}</button>`;
  const s=fnState(n);
  return`<button class="fnb ${s}" ${a} title="${esc((FN_L[n.kind]||'')+(n.until?' — '+n.until:'')+(n.text?'\n'+n.text:''))}">${luIco(n.kind==='legal'?'scale':'notebook-pen')}<span>${esc(fnShort(n))}</span>${L.length>1?`<i>${L.length}</i>`:''}</button>`;
}
S.fnF=S.fnF||'';
function fnPass(st,f){return !f||(f==='any'?st!=='none':st===f)}
function fnApply(v){
  const f=S.fnF||'';let shown=0,tot=0;
  v.querySelectorAll('tbody tr[data-fn]').forEach(tr=>{const ok=fnPass(tr.dataset.fn,f);tr.style.display=ok?'':'none';tot++;if(ok)shown++});
  const c=v.querySelector('.fnbar .fncnt');if(c)c.textContent=f?shown+' من '+tot:'';
}
function fnMark(v){
  if(S.view==='dash'||S.view==='hub')return;
  let first=null;
  for(const t of v.querySelectorAll('table')){
    const rowsD=[...t.querySelectorAll('tbody tr')].filter(r=>fnRowKey(r));if(!rowsD.length||t.dataset.fn)continue;
    t.dataset.fn=1;if(!first)first=t;
    const hr=t.querySelector('thead tr:last-child');if(hr)hr.insertAdjacentHTML('beforeend','<th>الملاحظات</th>');
    for(const tr of t.querySelectorAll('tbody tr')){
      const kk=fnRowKey(tr);
      if(kk){
        const n=fnLast(kk[0],kk[1]),st=fnState(n);tr.dataset.fn=st;
        tr.insertAdjacentHTML('beforeend',`<td class="fnc">${fnChip(kk[0],kk[1])}</td>`);
        if(st==='legal')tr.classList.add('fn-legal');
      }else if(tr.children.length===1&&tr.children[0].colSpan>1)tr.children[0].colSpan++;
      else tr.insertAdjacentHTML('beforeend','<td></td>');
    }
    for(const tr of t.querySelectorAll('tfoot tr'))tr.insertAdjacentHTML('beforeend','<td></td>');
  }
  if(first&&!v.querySelector('.fnbar')){
    const w=v.querySelector('.kpis')||first.closest('.tw')||first;
    w.insertAdjacentHTML('beforebegin',`<div class="fnbar"><label>${luIco('notebook-pen')} الملاحظات:</label><select id="fn_f">${FN_F.map(o=>`<option value="${o[0]}"${o[0]===(S.fnF||'')?' selected':''}>${o[1]}</option>`).join('')}</select><span class="fncnt"></span></div>`);
  }
  fnApply(v);
}
document.addEventListener('change',e=>{if(e.target&&e.target.id==='fn_f'){S.fnF=e.target.value;fnApply(document.getElementById('view'))}});
function fnDlgHtml(pid,cid){
  const L=fnOf(pid,cid),w=fnCtx(pid,cid).who,ch=w?fnChances(w):null;
  const sm=ch&&ch.n?`<p class="fnsum">${luIco('history')} عدد الوعود التي أعطاها «${esc(w)}»: <b>${ch.n}</b> — لم يلتزم بـ <b>${ch.broken}</b>${ch.legal?' — <span class="ch legal">محال للتنفيذ</span>':''}</p>`:'';
  if(!L.length)return sm+'<p class="mut">لا توجد ملاحظات بعد.</p>';
  return sm+`<ul class="fnl">${L.map(n=>`<li class="${fnState(n)}${n.closed?' cl':''}"><div><b>${n.kind==='legal'?luIco('scale'):''} ${esc(FN_L[n.kind]||'ملاحظة')}</b>${n.until?` <span class="ch">${esc(n.until)}</span>`:''}${n.inst?` <span class="ch">قسط ${esc(n.inst)}</span>`:''}${n.closed?' <span class="ch">مغلقة</span>':''}<small>${esc(n.date||'')}${n.by?' · '+esc(n.by):''}</small></div>${n.text?`<p>${esc(n.text)}</p>`:''}<div class="fna">${n.closed?'':`<button class="btn sm" data-a="fnClose" data-i="${esc(n.id)}">إغلاق (انتهت)</button>`}<button class="btn sm dng" data-a="fnDel" data-i="${esc(n.id)}">حذف</button></div></li>`).join('')}</ul>`;
}
function fnForm(pid,cid){
  const c=fnCtx(pid,cid);
  formDlg({title:'ملاحظة متابعة — وحدة '+(c.unit||'')+' / '+(c.tenant||''),save:'حفظ الملاحظة',vals:{kind:'promise',until:'',inst:'',text:''},fields:[
    {k:'kind',l:'نوع الملاحظة',t:'select',opts:FN_K},
    {k:'until',l:'التاريخ (وعد السداد / موعد المتابعة)',t:'date'},
    {k:'inst',l:'رقم القسط (اختياري)',t:'text'},
    {k:'text',l:'التفاصيل',t:'area',full:1}],
    onSave:o=>{
      if(FN_DATED(o.kind)&&!o.until)return'حدّد التاريخ';
      if(FN_DATED(o.kind)&&o.until<iso(TODAY))return'التاريخ يجب أن يكون اليوم أو لاحقًا';
      if(o.kind==='note'&&!(o.text||'').trim())return'اكتب نص الملاحظة';
      /* ملاحظة جديدة من نفس النوع تُغلق السابقة */
      for(const n of FN())if(n.pid===pid&&n.cid===cid&&!n.closed&&o.kind!=='note'&&(n.kind===o.kind||(FN_DATED(o.kind)&&FN_DATED(n.kind))||o.kind==='legal'||o.kind==='settled'))n.closed=1;
      FN_W().unshift({id:'f'+uid(),pid,cid,at:Date.now(),date:iso(TODAY),kind:o.kind,until:FN_DATED(o.kind)?o.until:'',inst:(o.inst||'').trim(),text:(o.text||'').trim(),by:(S.cl&&S.cl.email)||''});
      persist();render();if(S.svId&&document.getElementById('stm')?.open&&typeof svDlg==='function')svDlg(S.svId);toast('تم حفظ الملاحظة')}});
}
function fnOpen(pid,cid){
  const c=fnCtx(pid,cid);
  let d=document.getElementById('fnd');if(!d){d=document.createElement('dialog');d.id='fnd';d.className='dlg';document.body.appendChild(d)}
  d.innerHTML=`<div class="dh"><div><h2>ملاحظات المتابعة</h2><p>وحدة ${esc(c.unit||'—')} · ${esc(c.tenant||'')}</p></div><button class="x" data-a="fnX" aria-label="إغلاق">×</button></div><div class="db">${fnDlgHtml(pid,cid)}<div class="acts"><button class="btn p" data-a="fnNew" data-p="${esc(pid)}" data-c="${esc(cid)}">+ ملاحظة جديدة</button>${(!String(cid).startsWith('sv'))?`<button class="btn" data-a="lgDm" data-p="${esc(pid)}" data-c="${esc(cid)}">خطاب مطالبة</button><button class="btn" data-a="lgFile" data-p="${esc(pid)}" data-c="${esc(cid)}">ملف الإحالة</button>`:''}</div></div>`;
  d.dataset.p=pid;d.dataset.c=cid;if(!d.open)d.showModal();
}
function fnSec(pid,cid){
  const L=fnOf(pid,cid);
  return`<h3>ملاحظات المتابعة ${L.length?'('+L.length+')':''}</h3>${fnDlgHtml(pid,cid)}<div class="acts"><button class="btn p" data-a="fnNew" data-p="${esc(pid)}" data-c="${esc(cid)}">+ ملاحظة متابعة</button>${(!String(cid).startsWith('sv'))?`<button class="btn" data-a="lgDm" data-p="${esc(pid)}" data-c="${esc(cid)}">خطاب مطالبة</button><button class="btn" data-a="lgFile" data-p="${esc(pid)}" data-c="${esc(cid)}">ملف الإحالة</button>`:''}</div>`;
}
const fnRe=()=>{const d=document.getElementById('fnd');if(d&&d.open)fnOpen(d.dataset.p,d.dataset.c);render()};
Object.assign(act,{
  fnOpen:b=>fnOpen(b.dataset.p,b.dataset.c),fnX:()=>document.getElementById('fnd').close(),
  fnNew:b=>{const d=document.getElementById('fnd');if(d&&d.open)d.close();fnForm(b.dataset.p,b.dataset.c)},
  fnClose:b=>{const n=FN().find(x=>x.id===b.dataset.i);if(n){n.closed=1;persist();fnRe()}},
  fnDel:b=>arm(b,()=>{S.db.fnotes=FN().filter(x=>x.id!==b.dataset.i);persist();fnRe()})});
/* بطاقة العقد */
{const _f=fillDet;fillDet=function(){_f();const x=curX&&curX();if(!x)return;const h=document.querySelector('#det .db');if(h)h.insertAdjacentHTML('afterbegin',fnSec(x.pid,x.c.id))}}

{const _s=window.svDlg;if(typeof _s==='function'){svDlg=function(id){_s(id);const x=svById(id);if(!x)return;const h=document.querySelector('#stm .db');if(h&&!h.querySelector('.fnsec'))h.insertAdjacentHTML('afterbegin','<div class="fnsec">'+fnSec(x.pid,'sv:'+x.id)+'</div>')}}}
/* ---------- سجل الوعود والفرص لكل شخص ---------- */
function fnPeople(){
  const M=new Map(),td=iso(TODAY),key=n=>nzs(n);
  const get=(name,src)=>{const k=key(name);if(!k)return null;let o=M.get(k);if(!o){o={key:k,name:nm(name),P:[],legal:null,units:new Set()};M.set(k,o)}return o};
  for(const n of FN()){
    const c=fnCtx(n.pid,n.cid),o=get(c.who);if(!o)continue;if(c.unit)o.units.add(c.unit);
    const pn=(P()[n.pid]||{}).name||'';if(pn&&c.unit)o.units.add(c.unit);
    if(n.kind==='promise')o.P.push({date:n.date,until:n.until,src:'ملاحظة',unit:c.unit,text:n.text,cid:n.cid,at:n.at});
    if(n.kind==='legal'&&(!o.legal||n.at>o.legal.at))o.legal={date:n.date,at:n.at,unit:c.unit,text:n.text};
  }
  if(typeof CT==='function')for(const x of CT()){if(x.result==='promise'&&x.promise){const o=get(x.name);if(o){o.P.push({date:x.date,until:x.promise,src:'سجل التواصل',unit:x.unit||'',text:x.note,at:x.at});if(x.unit)o.units.add(x.unit)}}}
  for(const o of M.values()){
    o.P.sort((a,b)=>(a.at||0)-(b.at||0));
    /* وعد وُفِّي به إن سُجِّلت تسوية بعده لنفس العقد */
    const settled=FN().filter(n=>n.kind==='settled');
    for(const p of o.P){p.kept=p.cid&&settled.some(s=>s.cid===p.cid&&s.at>=p.at);p.st=p.kept?'kept':p.until<td?'broken':p.until===td?'due':'open'}
    o.n=o.P.length;o.broken=o.P.filter(p=>p.st==='broken').length;o.kept=o.P.filter(p=>p.kept).length;o.open=o.P.filter(p=>p.st==='open'||p.st==='due').length;
    o.last=o.P[o.n-1]||null;
  }
  return M;
}
function fnChances(name){const o=fnPeople().get(nzs(name));return o?{n:o.n,broken:o.broken,legal:!!o.legal}:null}
S.ch=S.ch||{q:'',min:1,leg:''};
const FN_ST={broken:'<span class="ch late">لم يلتزم</span>',kept:'<span class="ch ok">وُفِّي</span>',due:'<span class="ch warn">اليوم</span>',open:'<span class="ch ok">قائم</span>'};
function vChances(all){
  const E=S.ch,M=fnPeople(),owed=new Map();
  for(const x of all){if(x.ext||!x.r.late_n)continue;const k=nzs(x.c.tenant||'');owed.set(k,(owed.get(k)||0)+(x.r.late||0))}
  let L=[...M.values()].filter(o=>o.n>0||o.legal);
  const q=(E.q||'').trim();if(q)L=L.filter(o=>smartHit(q,o.name,[...o.units].join(' ')));
  L=L.filter(o=>o.n>=E.min);if(E.leg==='1')L=L.filter(o=>o.legal);if(E.leg==='0')L=L.filter(o=>!o.legal);
  L.sort((a,b)=>b.n-a.n||b.broken-a.broken);
  const cols=[{h:'الاسم',k:'t'},{h:'الوحدات',k:'t'},{h:'عدد الوعود (الفرص)',k:'n'},{h:'لم يلتزم',k:'n'},{h:'وُفِّي بها',k:'n'},{h:'قائمة',k:'n'},{h:'آخر وعد',k:'d'},{h:'المتأخر الحالي',k:'n'},{h:'الإجراء',k:'t'}];
  const cell=(o,h)=>[h?`<b>${esc(o.name)}</b>`:o.name,[...o.units].slice(0,3).join('، ')+(o.units.size>3?' +'+(o.units.size-3):''),o.n,o.broken,o.kept,o.open,o.last?o.last.until:'—',fm(owed.get(o.key)||0),o.legal?(h?'<span class="ch legal">'+luIco('scale')+' محال للتنفيذ '+esc(o.legal.date)+'</span>':'محال للتنفيذ '+o.legal.date):'—'];
  const rws=L.map(o=>({cls:o.broken>=2?'late':'',cells:cell(o,1).slice(0,8).concat([cell(o,1)[8]+` <button class="btn sm" data-a="chHist" data-k="${esc(o.key)}">السجل</button>`])}));
  S.pm={title:'سجل الوعود والفرص',sub:L.length+' شخصًا — '+iso(TODAY),cols,rows:L.map(o=>({cells:cell(o,0)})),foot:null};
  const kp=(l,v,c)=>`<div class="kp static ${c||''}"><span>${l}</span><b>${v}</b></div>`;
  const all2=[...M.values()];
  return `<h1>سجل الوعود والفرص</h1><p class="sub">كم مرة وعد كل شخص بالسداد (من ملاحظات المتابعة وسجل التواصل)، وكم وعدًا لم يلتزم به، وهل أُحيل للتنفيذ — لمعرفة الفرص الممنوحة قبل اتخاذ إجراء.</p>
<div class="bar"><input type="search" id="ch_q" placeholder="بحث باسم الشخص أو الوحدة" value="${esc(E.q)}"><select id="ch_m">${[1,2,3,4].map(n=>`<option value="${n}"${E.min===n?' selected':''}>${n===1?'كل من وعد':n+' وعود فأكثر'}</option>`).join('')}</select><select id="ch_l"><option value="">الكل</option><option value="1"${E.leg==='1'?' selected':''}>المحالون للتنفيذ</option><option value="0"${E.leg==='0'?' selected':''}>غير المحالين</option></select>${pbtn('list')}</div>
<div class="kpis sm">${kp('أشخاص وعدوا',all2.filter(o=>o.n).length)}${kp('وعدوا مرتين فأكثر',all2.filter(o=>o.n>=2).length,'l')}${kp('وعود لم يُلتزم بها',all2.reduce((a,o)=>a+o.broken,0),'l')}${kp('محالون للتنفيذ',all2.filter(o=>o.legal).length)}</div>
${L.length?T(cols,rws,{}):'<div class="card empty">لا توجد وعود مسجّلة بعد. سجّل «وعد بالسداد» من عمود الملاحظات في أي جدول متابعة.</div>'}`;
}
VF.chances=vChances;VLAB.chances='سجل الوعود والفرص';VICO.chances='history';
document.addEventListener('input',e=>{if(e.target.id==='ch_q'){S.ch.q=e.target.value;render()}});
document.addEventListener('change',e=>{if(e.target.id==='ch_m'){S.ch.min=+e.target.value;render()}if(e.target.id==='ch_l'){S.ch.leg=e.target.value;render()}});
Object.assign(act,{chHist:b=>{const o=fnPeople().get(b.dataset.k);if(!o)return;
  let d=document.getElementById('fnd');if(!d){d=document.createElement('dialog');d.id='fnd';d.className='dlg';document.body.appendChild(d)}
  d.innerHTML=`<div class="dh"><div><h2>سجل وعود ${esc(o.name)}</h2><p>${o.n} وعدًا — لم يلتزم بـ ${o.broken}${o.legal?' — أُحيل للتنفيذ '+esc(o.legal.date):''}</p></div><button class="x" data-a="fnX" aria-label="إغلاق">×</button></div><div class="db">${T([{h:'تاريخ الوعد',k:'d'},{h:'الموعود به',k:'d'},{h:'الوحدة',k:'t'},{h:'المصدر',k:'t'},{h:'الحالة',k:'t'},{h:'ملاحظة',k:'t'}],o.P.map(p=>({cells:[p.date||'—',p.until||'—',esc(p.unit||'—'),p.src,FN_ST[p.st]||'',esc(p.text||'')]})),{})}</div>`;
  d.dataset.p='';d.dataset.c='';if(!d.open)d.showModal()}});
