'use strict';
/* ملاحظات المتابعة على العقود والدفعات: وعد بالسداد / تم التنفيذ / بانتظار جهة / ملاحظة — تظهر في كل شاشة متابعة */
LU['notebook-pen']='<path d="M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.4"/><path d="M2 6h4"/><path d="M2 10h4"/><path d="M2 14h4"/><path d="M2 18h4"/><path d="M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z"/>';
const FN=()=>S.db.fnotes=Array.isArray(S.db.fnotes)?S.db.fnotes:[];
const FN_K=[['promise','وعد بالسداد حتى تاريخ'],['done','تم التنفيذ / تمت المعالجة'],['wait','بانتظار إدارة الأملاك / المالك'],['note','ملاحظة']];
const FN_L=Object.fromEntries(FN_K);
const fnOf=(pid,cid)=>FN().filter(n=>n.pid===pid&&n.cid===cid).sort((a,b)=>(b.at||0)-(a.at||0));
/* حالة الملاحظة: ok = لا تحتاج متابعة الآن، late = انتهى الوعد */
function fnState(n){
  if(!n)return'';const td=iso(TODAY);
  if(n.kind==='done')return'ok';
  if(n.kind==='promise'&&n.until)return n.until>=td?'ok':'late';
  if(n.kind==='wait')return'wait';return'note';
}
const fnShort=n=>({promise:'وعد '+(n.until||''),done:'تم التنفيذ',wait:'بانتظار جهة',note:'ملاحظة'}[n.kind]||'ملاحظة')+(n.inst?' · قسط '+n.inst:'');
function fnChip(pid,cid){
  const L=fnOf(pid,cid),n=L.find(x=>!x.closed)||null;
  const a=`data-a="fnOpen" data-p="${esc(pid)}" data-c="${esc(cid)}"`;
  if(!n)return`<button class="fnb add" ${a} title="إضافة ملاحظة متابعة" aria-label="إضافة ملاحظة متابعة">${luIco('notebook-pen')}</button>`;
  const s=fnState(n);
  return`<button class="fnb ${s}" ${a} title="${esc((FN_L[n.kind]||'')+(n.until?' — '+n.until:'')+(n.text?'\n'+n.text:''))}">${luIco('notebook-pen')}<span>${esc(fnShort(n))}</span>${L.length>1?`<i>${L.length}</i>`:''}</button>`;
}
function fnMark(v){
  for(const t of v.querySelectorAll('table')){
    const ths=[...t.querySelectorAll('thead th')];if(!ths.length)continue;
    let ix=ths.findIndex(h=>h.textContent.trim()==='الوحدة');if(ix<0)ix=ths.findIndex(h=>/المستأجر/.test(h.textContent));if(ix<0)ix=0;
    for(const tr of t.querySelectorAll('tbody tr[data-p][data-c]')){
      const td=tr.children[ix];if(!td||td.querySelector('.fnb'))continue;
      const pid=tr.dataset.p,cid=tr.dataset.c,n=fnOf(pid,cid).find(x=>!x.closed);
      td.insertAdjacentHTML('beforeend',fnChip(pid,cid));
      if(n&&fnState(n)==='ok')tr.classList.add('fn-ok');
    }
  }
}
function fnDlgHtml(pid,cid){
  const L=fnOf(pid,cid);
  if(!L.length)return'<p class="mut">لا توجد ملاحظات بعد.</p>';
  return`<ul class="fnl">${L.map(n=>`<li class="${fnState(n)}${n.closed?' cl':''}"><div><b>${esc(FN_L[n.kind]||'ملاحظة')}</b>${n.until?` <span class="ch">${esc(n.until)}</span>`:''}${n.inst?` <span class="ch">قسط ${esc(n.inst)}</span>`:''}${n.closed?' <span class="ch">مغلقة</span>':''}<small>${esc(n.date||'')}${n.by?' · '+esc(n.by):''}</small></div>${n.text?`<p>${esc(n.text)}</p>`:''}<div class="fna">${n.closed?'':`<button class="btn sm" data-a="fnClose" data-i="${esc(n.id)}">إغلاق (انتهت)</button>`}<button class="btn sm dng" data-a="fnDel" data-i="${esc(n.id)}">حذف</button></div></li>`).join('')}</ul>`;
}
function fnForm(pid,cid){
  const c=((P()[pid]||{}).contracts||[]).find(c=>c.id===cid)||{};
  formDlg({title:'ملاحظة متابعة — وحدة '+(c.unit||'')+' / '+(c.tenant||''),save:'حفظ الملاحظة',vals:{kind:'promise',until:'',inst:'',text:''},fields:[
    {k:'kind',l:'نوع الملاحظة',t:'select',opts:FN_K},
    {k:'until',l:'التاريخ (لوعد السداد)',t:'date'},
    {k:'inst',l:'رقم القسط (اختياري)',t:'text'},
    {k:'text',l:'التفاصيل',t:'area',full:1}],
    onSave:o=>{
      if(o.kind==='promise'&&!o.until)return'حدّد تاريخ الوعد';
      if(o.kind==='promise'&&o.until<iso(TODAY))return'تاريخ الوعد يجب أن يكون اليوم أو لاحقًا';
      if(o.kind==='note'&&!(o.text||'').trim())return'اكتب نص الملاحظة';
      /* ملاحظة جديدة من نفس النوع تُغلق السابقة */
      for(const n of FN())if(n.pid===pid&&n.cid===cid&&!n.closed&&(o.kind!=='note'&&n.kind===o.kind))n.closed=1;
      FN().unshift({id:'f'+uid(),pid,cid,at:Date.now(),date:iso(TODAY),kind:o.kind,until:o.kind==='promise'?o.until:'',inst:(o.inst||'').trim(),text:(o.text||'').trim(),by:(S.cl&&S.cl.email)||''});
      persist();render();toast('تم حفظ الملاحظة')}});
}
function fnOpen(pid,cid){
  const c=((P()[pid]||{}).contracts||[]).find(c=>c.id===cid)||{};
  let d=document.getElementById('fnd');if(!d){d=document.createElement('dialog');d.id='fnd';d.className='dlg';document.body.appendChild(d)}
  d.innerHTML=`<div class="dh"><div><h2>ملاحظات المتابعة</h2><p>وحدة ${esc(c.unit||'—')} · ${esc(c.tenant||'')}</p></div><button class="x" data-a="fnX" aria-label="إغلاق">×</button></div><div class="db">${fnDlgHtml(pid,cid)}<div class="acts"><button class="btn p" data-a="fnNew" data-p="${esc(pid)}" data-c="${esc(cid)}">+ ملاحظة جديدة</button></div></div>`;
  d.dataset.p=pid;d.dataset.c=cid;if(!d.open)d.showModal();
}
function fnSec(pid,cid){
  const L=fnOf(pid,cid);
  return`<h3>ملاحظات المتابعة ${L.length?'('+L.length+')':''}</h3>${fnDlgHtml(pid,cid)}<div class="acts"><button class="btn p" data-a="fnNew" data-p="${esc(pid)}" data-c="${esc(cid)}">+ ملاحظة متابعة</button></div>`;
}
const fnRe=()=>{const d=document.getElementById('fnd');if(d&&d.open)fnOpen(d.dataset.p,d.dataset.c);render()};
Object.assign(act,{
  fnOpen:b=>fnOpen(b.dataset.p,b.dataset.c),fnX:()=>document.getElementById('fnd').close(),
  fnNew:b=>{const d=document.getElementById('fnd');if(d&&d.open)d.close();fnForm(b.dataset.p,b.dataset.c)},
  fnClose:b=>{const n=FN().find(x=>x.id===b.dataset.i);if(n){n.closed=1;persist();fnRe()}},
  fnDel:b=>arm(b,()=>{S.db.fnotes=FN().filter(x=>x.id!==b.dataset.i);persist();fnRe()})});
/* بطاقة العقد */
{const _f=fillDet;fillDet=function(){_f();const x=curX&&curX();if(!x)return;const h=document.querySelector('#det .db');if(h)h.insertAdjacentHTML('afterbegin',fnSec(x.pid,x.c.id))}}
