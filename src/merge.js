/* دمج الأسماء المتشابهة (مالك/مستأجر) مع بقاء الربط بين البيانات */
'use strict';
const mgTok=s=>nzs(s).replace(/(^| )(عبد|ابو|ام) +/g,'$1$2').split(' ').filter(w=>w&&!['بن','بنت','ابن'].includes(w));
function mgGroups(){
  const all=[...peopleIndex().values()].map(o=>({o,t:mgTok(o.name)})).sort((a,b)=>b.t.length-a.t.length||(b.o.own.length+b.o.ten.length)-(a.o.own.length+a.o.ten.length));
  const sub=(a,b)=>a.every(w=>b.includes(w)),G=[];
  for(const x of all){
    let g=x.t.length>=2?G.find(g=>g.t[0]===x.t[0]&&g.t[g.t.length-1]===x.t[x.t.length-1]&&sub(x.t,g.t)):null;
    if(g)g.list.push(x.o);else G.push({t:x.t,list:[x.o]})}
  return G.map(g=>g.list).filter(l=>l.length>1).sort((a,b)=>b.length-a.length);
}
function mgCard(g,gi){
  const best=g.slice().sort((a,b)=>(b.own.length+b.ten.length)-(a.own.length+a.ten.length)||b.name.length-a.name.length)[0];
  return `<div class="pcard" data-g="${gi}"><table class="t"><thead><tr><th>دمج</th><th>الاسم الرئيسي</th><th>الاسم</th><th>الصفة</th><th>العقود</th><th>الوحدات</th></tr></thead><tbody>${g.map(o=>{const s=personStats(o);return`<tr><td><input type="checkbox" class="mg-c" data-k="${esc(o.k)}" checked></td><td><input type="radio" name="mg${gi}" class="mg-r" data-k="${esc(o.k)}"${o===best?' checked':''}></td><td><b>${esc(o.name)}</b>${o.names.size>1?'<br><small>'+[...o.names].map(esc).join(' | ')+'</small>':''}</td><td>${pRole(o)}</td><td>${o.own.length+o.ten.length}</td><td>${s.units}</td></tr>`}).join('')}</tbody></table>
<div class="acts"><input class="mg-n" placeholder="أو اكتب الاسم الموحد يدويًا (اختياري)" style="min-width:260px"><button class="btn p" data-a="mgGo" data-g="${gi}">دمج المحدد</button></div></div>`;
}
let MG_G=[];
function mergeDlg(q){
  q=String(q||'').trim();
  MG_G=q?[peopleFindAll(q,40)].filter(g=>g.length>1):mgGroups();
  const body=MG_G.length?MG_G.map((g,i)=>mgCard(g,i)).join(''):`<p class="empty">${q?'اكتب جزءًا آخر من الاسم؛ يلزم ظهور اسمين على الأقل.':'لا توجد أسماء متشابهة مقترحة. ابحث بجزء من الاسم لعرض كل الأسماء المطابقة واختيار ما تريد دمجه.'}</p>`;
  $('#stm').innerHTML=`<div class="dh"><div><h2>دمج الأسماء المتشابهة</h2><p>اختر الأسماء التي تعود لشخص واحد والاسم الرئيسي؛ تُحدَّث كل العقود والوحدات والاتفاقيات والسجلات دون تغيير الربط بين البيانات</p></div><button class="x" data-a="sclose" aria-label="إغلاق">✕</button></div><div class="db">
<div class="bar"><input type="search" id="mg_q" placeholder="ابحث بجزء من الاسم لعرض الأسماء المطابقة…" value="${esc(q)}" autocomplete="off"></div>${body}</div>`;
  if(!$('#stm').open)$('#stm').showModal();
  const i=$('#mg_q');if(q){i.focus();try{i.setSelectionRange(q.length,q.length)}catch{}}
}
function mgApply(keys,target){
  const K=new Set(keys),hit=v=>v&&K.has(nzs(v)),cnt={contracts:0,units:0,other:0};
  const fix=(o,f)=>{if(o&&hit(o[f])&&String(o[f]).trim()!==target){o[f]=target;return true}return false};
  for(const p of Object.values(S.db.projects)){for(const c of p.contracts||[]){if(fix(c,'owner'))cnt.contracts++;if(fix(c,'tenant'))cnt.contracts++}for(const u of p.units||[])if(fix(u,'owner'))cnt.units++}
  for(const k of['agreements','analyses','reminders','mreq','feeUnits'])for(const o of S.db[k]||[])for(const f of['owner','tenant'])if(fix(o,f))cnt.other++;
  for(const o of S.db.svc||[])if(fix(o,'name'))cnt.other++;
  for(const kind of['owners','tenants']){const L=PR(kind),mine=L.filter(r=>hit(r.name));if(!mine.length)continue;
    let keep=mine.find(r=>String(r.name).trim()===target)||mine[0];
    for(const r of mine){if(r===keep)continue;for(const f of['phone','idno','email','addr','notes'])if(!keep[f]&&r[f])keep[f]=r[f]}
    keep.name=target;S.db.parties[kind]=L.filter(r=>r===keep||!hit(r.name))}
  return cnt;
}
Object.assign(act,{
  mergeOpen:()=>mergeDlg(''),
  mgGo:b=>arm(b,()=>{
    const card=b.closest('.pcard'),keys=[...card.querySelectorAll('.mg-c:checked')].map(x=>x.dataset.k),rad=card.querySelector('.mg-r:checked');
    if(keys.length<2){toast('اختر اسمين على الأقل للدمج');return}
    const idx=peopleIndex();let target=card.querySelector('.mg-n').value.trim();
    if(!target){const o=rad&&idx.get(rad.dataset.k);if(!o){toast('اختر الاسم الرئيسي');return}target=o.name}
    const c=mgApply(keys,target);persist();toast('تم الدمج في «'+target+'» — '+c.contracts+' عقد، '+c.units+' وحدة، '+c.other+' سجل آخر');
    S.pe.sel=target;S.pe.q='';render();mergeDlg($('#mg_q')?$('#mg_q').value:'')})
});
document.addEventListener('input',e=>{if(e.target.id==='mg_q'){const v=e.target.value;clearTimeout(window.__mgT);window.__mgT=setTimeout(()=>mergeDlg(v),250)}});
