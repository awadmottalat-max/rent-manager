/* بحث ذكي (تطبيع عربي + كلمات متعددة بأي ترتيب) وملف الشخص (مالك/مستأجر عبر كل المشاريع) */
'use strict';
const nzs=s=>String(s==null?'':s).toLowerCase().replace(/[ً-ٟـ]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\s+/g,' ').trim();
const smartHit=(h,q)=>{const t=nzs(q);if(!t)return true;const hay=nzs(h);return t.split(' ').every(w=>hay.includes(w))};
/* txt: كل الشاشات تستعمل txt(...).includes(q) فصارت بحثًا ذكيًا */
window.txt=(...a)=>{const h=a.join(' ');return{includes:q=>smartHit(h,q),toString:()=>h.toLowerCase()}};
/* ----- تجميع الأشخاص ----- */
function peopleIndex(){
  const R=rows(),M=new Map();
  const get=(n,kind)=>{const k=nzs(n);if(!k)return null;let o=M.get(k);if(!o){o={name:String(n).trim(),k,own:[],ten:[],vac:[],names:new Set()};M.set(k,o)}o.names.add(String(n).trim());return o};
  for(const x of R){const a=get(x.c.owner);if(a)a.own.push(x);const b=get(x.c.tenant);if(b)b.ten.push(x)}
  for(const[pid,p]of Object.entries(P()))for(const u of p.units||[]){const o=get(u.owner);if(!o)continue;
    if(!(p.contracts||[]).some(c=>nzs(c.owner)===o.k&&String(c.unit)===String(u.no)))o.vac.push({pid,pn:p.name,u})}
  for(const kind of['owners','tenants'])for(const r of PR(kind)){const o=get(r.name);if(o){o.reg=o.reg||{};o.reg[kind]=r}}
  return M;
}
function personStats(o){
  const act=a=>a.filter(x=>x.r.st==='ساري'),sumR=(a,f)=>a.reduce((s,x)=>s+(f(x)||0),0);
  const proj=new Set([...o.own,...o.ten].map(x=>x.pid).concat(o.vac.map(v=>v.pid)));
  return{units:new Set([...o.own,...o.ten].map(x=>x.pid+'|'+x.c.unit).concat(o.vac.map(v=>v.pid+'|'+v.u.no))).size,proj:proj.size,
    ownAct:act(o.own).length,tenAct:act(o.ten).length,rem:sumR([...o.own,...o.ten].filter(x=>!x.ext),x=>x.r.rem>0?x.r.rem:0),late:sumR([...o.own,...o.ten].filter(x=>!x.ext),x=>x.r.late),lateN:sumR([...o.own,...o.ten].filter(x=>!x.ext),x=>x.r.late_n)};
}
function peopleFindAll(q,lim){
  const t=nzs(q);if(!t)return[];const out=[];
  for(const o of peopleIndex().values()){const reg=o.reg||{};if(!smartHit([...o.names].join(' ')+' '+(reg.owners?.phone||'')+' '+(reg.tenants?.phone||'')+' '+(reg.owners?.idno||'')+' '+(reg.tenants?.idno||''),q))continue;out.push(o)}
  out.sort((a,b)=>(nzs(a.name).startsWith(t)?0:1)-(nzs(b.name).startsWith(t)?0:1)||b.own.length+b.ten.length-a.own.length-a.ten.length);
  return lim?out.slice(0,lim):out;
}
const pRole=o=>[o.own.length||o.vac.length?'مالك':'',o.ten.length?'مستأجر':''].filter(Boolean).join(' + ');
const pSub=o=>{const s=personStats(o);return pRole(o)+' · '+s.units+' وحدة في '+s.proj+' مشروع'+(s.late>0?' · متأخر '+fm(s.late):'')};
/* ----- ملف الشخص ----- */
function personDlg(name){
  const o=peopleIndex().get(nzs(name));if(!o){toast('لا توجد بيانات');return}
  const s=personStats(o),reg=o.reg||{},ph=reg.owners?.phone||reg.tenants?.phone||'',idn=reg.owners?.idno||reg.tenants?.idno||'';
  const ord=(a,b)=>a.pn.localeCompare(b.pn,'ar')||String(a.c.unit).localeCompare(String(b.c.unit),'ar',{numeric:true});
  const stc=x=>x.r.late_n?`<span class="ch late">متأخر ${x.r.late_n}</span>`:`<span class="ch ${x.r.st==='ساري'?'ok':''}">${x.r.st}${x.ext?' · خارجي':''}</span>`;
  const sec=(title,list,who)=>list.length?`<h3>${title} (${list.length})</h3>`+T([{h:'المشروع',k:'t'},{h:'الوحدة',k:'t'},{h:who,k:'t'},{h:'الحالة',k:'t'},{h:'الإيجار',k:'n'},{h:'من',k:'d'},{h:'إلى',k:'d'},{h:'المتبقي',k:'n'},{h:'المتأخر',k:'n'}],
    list.slice().sort(ord).map(x=>({cls:x.r.late_n?'late':'',attrs:open_(x),cells:[esc(x.pn),'<b>'+esc(x.c.unit)+'</b>',esc(who==='المستأجر'?x.c.tenant:x.c.owner)||'—',stc(x),fm(x.c.rent),fs_(x.c.start),fs_(x.c.end),fm(x.r.rem>0?x.r.rem:0),x.r.late>0?fm(x.r.late):'—']}))):'';
  const vac=o.vac.length?`<h3>وحدات مملوكة بلا عقد (${o.vac.length})</h3>`+T([{h:'المشروع',k:'t'},{h:'الوحدة',k:'t'},{h:'النوع',k:'t'}],o.vac.map(v=>({cells:[esc(v.pn),'<b>'+esc(v.u.no)+'</b>',esc(v.u.type)||'—']}))):'';
  $('#stm').innerHTML=`<div class="dh"><div><h2>${esc(o.name)}</h2><p>${pRole(o)}${ph?' · '+esc(ph):''}${idn?' · '+esc(idn):''}</p></div><button class="x" data-a="sclose" aria-label="إغلاق">✕</button></div><div class="db">
<div class="sum"><div><span>عدد الوحدات</span><b>${s.units}</b></div><div><span>المشاريع</span><b>${s.proj}</b></div><div><span>عقود سارية كمالك</span><b>${s.ownAct}</b></div><div><span>عقود سارية كمستأجر</span><b>${s.tenAct}</b></div><div><span>المتبقي</span><b>${fm(s.rem)}</b></div><div><span>المتأخر</span><b>${fm(s.late)}</b></div></div>
<div class="acts">${o.own.length||o.vac.length?`<button class="btn" data-a="ownOpen" data-n="${esc(o.name)}">كشف حساب المالك</button>`:''}${o.ten.length?`<button class="btn" data-a="tenOpen" data-n="${esc(o.name)}">تقرير المستأجر</button>`:''}</div>
${sec('الوحدات والعقود كمالك',o.own,'المستأجر')}${sec('العقود كمستأجر',o.ten,'المالك')}${vac}</div>`;
  if(!$('#stm').open)$('#stm').showModal();
}
Object.assign(act,{personOpen:b=>personDlg(b.dataset.n)});
/* ----- شريط الأشخاص المطابقين أعلى قائمة العقود ----- */
function peopleStrip(q){
  q=String(q||'').trim();if(q.length<2)return'';
  const L=peopleFindAll(q,6);if(!L.length)return'';
  return `<div class="pstrip"><b>أشخاص مطابقون:</b>${L.map(o=>`<button class="btn sm" data-a="personOpen" data-n="${esc(o.name)}">👤 ${esc(o.name)} <small>${esc(pSub(o))}</small></button>`).join('')}</div>`;
}
{const _vc=VF.contracts;VF.contracts=function(...a){const h=_vc.apply(this,a),p=peopleStrip(S.f.q);return p?h.replace('<div class="kpis sm"',p+'<div class="kpis sm"'):h}}
