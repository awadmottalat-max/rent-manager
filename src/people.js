/* بحث ذكي (تطبيع عربي + كلمات متعددة بأي ترتيب) وملف الشخص (مالك/مستأجر عبر كل المشاريع) */
'use strict';
const nzs=s=>String(s==null?'':s).toLowerCase().replace(/[ً-ٟـ]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\s+/g,' ').trim();
/* البحث: الفاصل (، , ؛ ; | + / أو سطر جديد) يفصل بين اسمين أو أكثر فتظهر نتائج أيٍّ منها؛ والكلمات داخل الاسم الواحد تُطابَق كلها بأي ترتيب */
const SPLIT_Q=/[،,؛;|+\/\n\r]+/;
const smartHit=(h,q)=>{const raw=String(q==null?'':q);const hay=nzs(h);const segs=raw.split(SPLIT_Q).map(nzs).filter(Boolean);if(!segs.length)return true;return segs.some(t=>t.split(' ').every(w=>hay.includes(w)))};
const hitQ=(q,...f)=>smartHit(f.join(' '),q);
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
const pStC=x=>x.r.late_n?`<span class="ch late">متأخر ${x.r.late_n}</span>`:`<span class="ch ${x.r.st==='ساري'?'ok':''}">${x.r.st}${x.ext?' · خارجي':''}</span>`;
const pOrd=(a,b)=>a.pn.localeCompare(b.pn,'ar')||String(a.c.unit).localeCompare(String(b.c.unit),'ar',{numeric:true});
const pArc=x=>x.r.st==='منتهي'&&endState(x.pid,x.c)!=='pend';
const pVis=x=>S.pe.arch||!pArc(x);
const pHid=o=>[...o.own,...o.ten].filter(pArc).length;
function personRows(o){return[...o.own.filter(pVis).map(x=>({role:'مالك',x})),...o.ten.filter(pVis).map(x=>({role:'مستأجر',x}))].sort((a,b)=>a.role.localeCompare(b.role,'ar')||pOrd(a.x,b.x))}
function personBody(o){
  const s=personStats(o),reg=o.reg||{},ph=reg.owners?.phone||reg.tenants?.phone||'',idn=reg.owners?.idno||reg.tenants?.idno||'',mail=reg.owners?.email||reg.tenants?.email||'';
  const sec=(title,list,who)=>list.length?`<h3>${title} (${list.length})</h3>`+T([{h:'المشروع',k:'t'},{h:'الوحدة',k:'t'},{h:who,k:'t'},{h:'الحالة',k:'t'},{h:'الإيجار',k:'n'},{h:'من',k:'d'},{h:'إلى',k:'d'},{h:'المتبقي',k:'n'},{h:'المتأخر',k:'n'}],
    list.slice().sort(pOrd).map(x=>({cls:x.r.late_n?'late':'',attrs:open_(x),cells:[esc(x.pn),'<b>'+esc(x.c.unit)+'</b>',esc(who==='المستأجر'?x.c.tenant:x.c.owner)||'—',pStC(x),fm(x.c.rent),fs_(x.c.start),fs_(x.c.end),fm(x.r.rem>0?x.r.rem:0),x.r.late>0?fm(x.r.late):'—']}))):'';
  const vac=o.vac.length?`<h3>وحدات مملوكة بلا عقد (${o.vac.length})</h3>`+T([{h:'المشروع',k:'t'},{h:'الوحدة',k:'t'},{h:'النوع',k:'t'}],o.vac.map(v=>({cells:[esc(v.pn),'<b>'+esc(v.u.no)+'</b>',esc(v.u.type)||'—']}))):'';
  const ro=S.cl&&S.cl.ro,eo=reg.owners?.name||(o.own.length||o.vac.length?o.name:''),et=reg.tenants?.name||(o.ten.length?o.name:'');
  return `<div class="pcard"><div class="ph"><div><h2>${esc(o.name)}</h2><p>${pRole(o)}${ph?' · '+esc(ph):''}${idn?' · '+esc(idn):''}${mail?' · '+esc(mail):''}</p></div>
<div class="acts"><button class="btn" data-a="peClear">✕ إغلاق الملف</button>${ro?'':(eo?`<button class="btn" data-a="partyEdit" data-k="owners" data-n="${esc(eo)}">تعديل بيانات المالك</button>`:'')+(et?`<button class="btn" data-a="partyEdit" data-k="tenants" data-n="${esc(et)}">تعديل بيانات المستأجر</button>`:'')}${(o.own.length||o.vac.length)?`<button class="btn" data-a="ownUnits" data-n="${esc(o.name)}">وحدات المالك</button>`:''}${(o.own.length||o.vac.length)?`<button class="btn" data-a="ownOpen" data-n="${esc(o.name)}">كشف حساب المالك</button>`:''}${o.ten.length?`<button class="btn" data-a="tenOpen" data-n="${esc(o.name)}">تقرير المستأجر</button>`:''}</div></div>
<div class="sum"><div><span>عدد الوحدات</span><b>${s.units}</b></div><div><span>المشاريع</span><b>${s.proj}</b></div><div><span>عقود سارية كمالك</span><b>${s.ownAct}</b></div><div><span>عقود سارية كمستأجر</span><b>${s.tenAct}</b></div><div><span>المتبقي</span><b>${fm(s.rem)}</b></div><div><span>المتأخر</span><b>${fm(s.late)}</b></div></div>
${pHid(o)?`<div class="acts" style="margin:8px 0"><button class="btn" data-a="peArch">${S.pe.arch?'إخفاء الأرشيف':'إظهار الأرشيف'} (${pHid(o)} عقد منتهٍ مُجدَّد/مُنهى)</button></div>`:''}${sec('الوحدات والعقود كمالك',o.own.filter(pVis),'المستأجر')}${sec('العقود كمستأجر',o.ten.filter(pVis),'المالك')}${vac}${typeof contactsSec==='function'?contactsSec(o):''}<p class="sub">انقر على أي عقد لفتح ملفه الكامل وتعديله وتسجيل الدفعات.</p></div>`;
}
const PEOPLE_COLS=[{h:'الاسم',k:'t'},{h:'الصفة',k:'t'},{h:'الجوال',k:'t'},{h:'الوحدات',k:'n'},{h:'المشاريع',k:'n'},{h:'عقود سارية',k:'n'},{h:'المتبقي',k:'n'},{h:'المتأخر',k:'n'}];
S.pe={q:'',r:'',p:'',sel:'',lim:120,arch:false};
function peopleList(){
  const F=S.pe,q=F.q;const out=[];
  for(const o of peopleIndex().values()){
    if(F.r==='own'&&!(o.own.length||o.vac.length))continue;if(F.r==='ten'&&!o.ten.length)continue;
    const pids=new Set([...o.own,...o.ten].map(x=>x.pid).concat(o.vac.map(v=>v.pid)));
    if(MSV(F.p).length&&![...pids].some(p=>MS(F.p,p)))continue;
    const reg=o.reg||{};
    if(q&&!smartHit([...o.names].join(' ')+' '+(reg.owners?.phone||'')+' '+(reg.tenants?.phone||'')+' '+(reg.owners?.idno||'')+' '+(reg.tenants?.idno||'')+' '+[...o.own,...o.ten].map(x=>x.c.unit).join(' '),q))continue;
    out.push(o)}
  const t=nzs(q);
  out.sort((a,b)=>(t&&nzs(a.name).startsWith(t)?0:1)-(t&&nzs(b.name).startsWith(t)?0:1)||a.name.localeCompare(b.name,'ar'));
  return out;
}
function vPeople(){
  const F=S.pe,L=peopleList(),sel=F.sel?peopleIndex().get(nzs(F.sel)):null;
  const stat=o=>personStats(o),shown=L.slice(0,F.lim);
  const rws=shown.map(o=>{const s=stat(o),reg=o.reg||{};return{cls:s.late>0?'late':'',attrs:` data-a="peSel" data-n="${esc(o.name)}"`,cells:['<b>'+esc(o.name)+'</b>',pRole(o),esc(reg.owners?.phone||reg.tenants?.phone)||'—',s.units,s.proj,s.ownAct+s.tenAct,fm(s.rem),s.late>0?fm(s.late):'—']}});
  if(sel){
    const rr=personRows(sel),s=personStats(sel);
    S.pm={title:'ملف: '+sel.name,sub:pRole(sel)+' — '+s.units+' وحدة في '+s.proj+' مشروع',cols:[{h:'الدور',k:'t'},{h:'المشروع',k:'t'},{h:'الوحدة',k:'t'},{h:'الطرف الآخر',k:'t'},{h:'الحالة',k:'t'},{h:'الإيجار',k:'n'},{h:'من',k:'d'},{h:'إلى',k:'d'},{h:'المتبقي',k:'n'},{h:'المتأخر',k:'n'}],
      rows:rr.map(({role,x})=>({cls:x.r.late_n?'late':'',cells:[role,esc(x.pn),esc(x.c.unit),esc(role==='مالك'?x.c.tenant:x.c.owner)||'—',x.r.late_n?'متأخر '+x.r.late_n:x.r.st+(x.ext?' (خارجي)':''),fm(x.c.rent),fs_(x.c.start),fs_(x.c.end),fm(x.r.rem>0?x.r.rem:0),x.r.late>0?fm(x.r.late):'']})),
      foot:['الإجمالي ('+rr.length+' عقدًا)','','','','',fm(rr.reduce((a,{x})=>a+(+x.c.rent||0),0)),'','',fm(s.rem),fm(s.late)],footSpan:0};
  }else{
    S.pm={title:'ملفات الأشخاص',sub:L.length+' شخصًا'+(F.q?' — بحث: '+esc(F.q):''),cols:PEOPLE_COLS,rows:L.map(o=>{const s=stat(o),reg=o.reg||{};return{cells:[o.name,pRole(o),reg.owners?.phone||reg.tenants?.phone||'',s.units,s.proj,s.ownAct+s.tenAct,fm(s.rem),s.late>0?fm(s.late):'']}}),foot:['الإجمالي ('+L.length+')','','','','','',fm(L.reduce((a,o)=>a+stat(o).rem,0)),fm(L.reduce((a,o)=>a+stat(o).late,0))],footSpan:0};
  }
  const nOwn=L.filter(o=>o.own.length||o.vac.length).length,nTen=L.filter(o=>o.ten.length).length;
  return `<h1>ملفات الأشخاص</h1><p class="sub">ابحث بالاسم (كاملًا أو جزءًا منه بأي ترتيب) أو الجوال أو الهوية للوصول إلى أي مالك أو مستأجر وكل وحداته في كل المشاريع، ثم افتح أي عقد لتعديله أو تسجيل دفعة.</p>
<div class="bar"><input type="search" id="pe_q" placeholder="ابحث: اسم مالك أو مستأجر، جوال، هوية، رقم وحدة…" value="${esc(F.q)}" aria-label="بحث" autocomplete="off">
<select id="pe_r"><option value="">مالك ومستأجر</option><option value="own"${F.r==='own'?' selected':''}>الملاك فقط</option><option value="ten"${F.r==='ten'?' selected':''}>المستأجرون فقط</option></select>
${msel('pe.p',PL(),'كل المشاريع')}${S.cl&&S.cl.ro?'':'<button class="btn p" data-a="partyNew" data-k="owners">+ مالك</button><button class="btn" data-a="partyNew" data-k="tenants">+ مستأجر</button><button class="btn" data-a="mergeOpen">دمج أسماء متشابهة</button>'}${pbtn('list')}</div>
${sel?personBody(sel):`<div class="kpis sm"><div class="kp static"><span>الأشخاص</span><b>${L.length}</b></div><div class="kp static"><span>ملاك</span><b>${nOwn}</b></div><div class="kp static"><span>مستأجرون</span><b>${nTen}</b></div></div>`}
<h3 style="margin-top:14px">${sel?'نتائج البحث':'القائمة'} (${L.length})</h3>${rws.length?T(PEOPLE_COLS,rws):'<p class="empty">لا توجد نتائج مطابقة.</p>'}${L.length>shown.length?`<div class="acts" style="margin-top:10px"><span class="sub">يُعرض ${shown.length} من ${L.length}</span><button class="btn" data-a="peMore">عرض 120 إضافية</button></div>`:''}`;
}
VF.people=vPeople;if(typeof VLAB!=='undefined'){VLAB.people='ملفات الأشخاص'}if(typeof VICO!=='undefined'){VICO.people='contact-round'}
Object.assign(act,{
  peArch:()=>{S.pe.arch=!S.pe.arch;render()},
  personOpen:b=>{S.pe.sel=b.dataset.n;S.pe.q='';S.pe.r='';S.pe.p='';go('people');const m=document.getElementById('main');if(m)m.scrollTop=0},
  peSel:b=>{S.pe.sel=b.dataset.n;render();const m=document.getElementById('main');if(m)m.scrollTop=0},
  peClear:()=>{S.pe.sel='';render()},peMore:()=>{S.pe.lim+=120;render()}});
document.addEventListener('input',e=>{if(e.target.id==='pe_q'){S.pe.q=e.target.value.trim();S.pe.sel='';S.pe.lim=120;render()}});
document.addEventListener('change',e=>{if(e.target.id==='pe_r'){S.pe.r=e.target.value;render()}});
/* ----- شريط الأشخاص المطابقين أعلى قائمة العقود ----- */
function peopleStrip(q){
  q=String(q||'').trim();if(q.length<2)return'';
  const L=peopleFindAll(q,6);if(!L.length)return'';
  return `<div class="pstrip"><b>أشخاص مطابقون:</b>${L.map(o=>`<button class="btn sm" data-a="personOpen" data-n="${esc(o.name)}">👤 ${esc(o.name)} <small>${esc(pSub(o))}</small></button>`).join('')}</div>`;
}
{const _vc=VF.contracts;VF.contracts=function(...a){const h=_vc.apply(this,a),p=peopleStrip(S.f.q);return p?h.replace('<div class="kpis sm"',p+'<div class="kpis sm"'):h}}

/* ----- اقتراحات الأسماء في «الشقق المتاحة»: اختيار اسم يصفّي الوحدات به، أو فتح ملفه ----- */
function availStrip(q){
  q=String(q||'').trim();if(q.length<2)return'';
  const L=peopleFindAll(q,8);if(!L.length)return'';
  if(L.length===1&&nzs(L[0].name)===nzs(q))return'';
  const M=L.map(o=>({o,n:availList({...S.av,q:o.name}).length})).sort((x,y)=>(y.n>0)-(x.n>0)||y.n-x.n);
  return `<div class="pstrip"><b>اختر الاسم:</b>${M.map(({o,n})=>n?`<span class="pk"><button class="btn sm" data-a="avPick" data-n="${esc(o.name)}" title="عرض وحداته المتاحة">${esc(o.name)} <small>${esc(pRole(o))} · ${n} وحدة هنا</small></button><button class="btn sm go" data-a="personOpen" data-n="${esc(o.name)}" title="فتح ملف الشخص" aria-label="فتح ملف ${esc(o.name)}">👤</button></span>`:`<span class="pk"><button class="btn sm" data-a="personOpen" data-n="${esc(o.name)}" title="لا وحدات في هذه القائمة — فتح ملفه">👤 ${esc(o.name)} <small>${esc(pRole(o))} · لا وحدات هنا</small></button></span>`).join('')}</div>`;
}
{const _va=VF.avail;if(_va)VF.avail=function(...a){const h=_va.apply(this,a),p=availStrip(S.av&&S.av.q);return p?h.replace('<div class="kpis">',p+'<div class="kpis">'):h}}
Object.assign(act,{avPick:b=>{S.av.q=b.dataset.n;render();setTimeout(()=>{const i=document.getElementById('av_q');if(i){i.focus();const l=i.value.length;try{i.setSelectionRange(l,l)}catch(e){}}},0)}});

/* ----- نافذة وحدات المالك: عرض وتعديل أي وحدة وإضافة وحدة جديدة ----- */
function ownerUnits(name){
  const k=nzs(name),out=[];
  for(const[pid,p]of Object.entries(P()))for(const u of p.units||[])if(nzs(u.owner)===k)out.push({pid,p,u,i:unitInfo(p,u)});
  return out.sort((a,b)=>a.p.name.localeCompare(b.p.name,'ar')||String(a.u.no).localeCompare(String(b.u.no),'ar',{numeric:true}));
}
function ownUnitsDlg(name){
  const L=ownerUnits(name),ro=!!(S.cl&&S.cl.ro),ST={rented:'مؤجرة',avail:'متاحة للإيجار',pend:'منتهية — بانتظار القرار',unavail:'غير متاحة'};
  $('#stm').dataset.ou=name;
  const rws=L.map(o=>({cells:[esc(o.p.name),'<b>'+esc(o.u.no)+'</b>',esc(o.u.type)||'—',esc(o.u.area)||'—',esc(o.u.rooms)||'—',o.u.askRent?fm(o.u.askRent):'—',`<span class="ch ${o.i.st==='rented'?'ok':o.i.st==='avail'?'':'warn'}">${ST[o.i.st]}</span>`,o.i.act?esc(o.i.act.c.tenant)||'—':'—',o.i.act?fs_(o.i.act.c.end):'—',
    ro?'':`<button class="btn sm p" data-a="editUnit2" data-p="${esc(o.pid)}" data-i="${esc(o.u.id)}">تعديل</button>`+(o.i.st==='avail'?` <button class="btn sm" data-a="rentUnit" data-p="${esc(o.pid)}" data-i="${esc(o.u.id)}">تأجير</button>`:'')]}));
  $('#stm').innerHTML=`<div class="dh"><div><h2>وحدات المالك — ${esc(name)}</h2><p>${L.length} وحدة في ${new Set(L.map(o=>o.pid)).size} مشروع</p></div><button class="x" data-a="sclose" aria-label="إغلاق">✕</button></div>
<div class="db"><div class="acts">${ro?'':`<button class="btn p" data-a="ownUnitAdd" data-n="${esc(name)}">+ وحدة لهذا المالك</button>`}<button class="btn" data-a="ownOpen" data-n="${esc(name)}">كشف حساب المالك</button><button class="btn" data-a="personOpen" data-n="${esc(name)}">ملف الشخص</button></div>
${L.length?T([{h:'المشروع',k:'t'},{h:'الوحدة',k:'t'},{h:'النوع',k:'t'},{h:'المساحة',k:'t'},{h:'الغرف',k:'d'},{h:'الإيجار المطلوب',k:'n'},{h:'الحالة',k:'t'},{h:'المستأجر الحالي',k:'t'},{h:'نهاية العقد',k:'d'},{h:'',k:'ac'}],rws):'<div class="tw"><p class="empty">لا توجد وحدات مسجلة باسم هذا المالك في سجل الوحدات.</p></div>'}</div>`;
  if(!$('#stm').open)$('#stm').showModal();
}
Object.assign(act,{ownUnits:b=>ownUnitsDlg(b.dataset.n),ownUnitAdd:b=>{const n=b.dataset.n;pickProject('إضافة وحدة للمالك',pid=>{S.uPre={owner:n};unitForm(pid)})}});
/* ----- اقتراح الأسماء في تبويب الوحدات ----- */
function unitsStrip(q){
  q=String(q||'').trim();if(q.length<2)return'';
  const L=peopleFindAll(q,8);if(!L.length)return'';if(L.length===1&&nzs(L[0].name)===nzs(q))return'';
  const cnt=n=>{let c=0;for(const[pid,p]of Object.entries(P()))for(const u of p.units||[]){if(smartHit([u.no,u.owner,p.name].join(' ')+' '+(unitInfo(p,u).act?.c.tenant||''),n))c++}return c};
  return `<div class="pstrip"><b>اختر الاسم:</b>${L.map(o=>`<span class="pk"><button class="btn sm" data-a="puPick" data-n="${esc(o.name)}" title="عرض وحداته">${esc(o.name)} <small>${esc(pRole(o))} · ${cnt(o.name)} وحدة</small></button><button class="btn sm go" data-a="personOpen" data-n="${esc(o.name)}" title="فتح ملف الشخص" aria-label="فتح ملف ${esc(o.name)}">👤</button></span>`).join('')}</div>`;
}
{const _vp=VF.props;VF.props=function(...a){const h=_vp.apply(this,a);if(S.pr.tab!=='units')return h;const p=unitsStrip(S.pr.uq);return p?h.replace('<div class="kpis">',p+'<div class="kpis">'):h}}
Object.assign(act,{puPick:b=>{S.pr.uq=b.dataset.n;render();setTimeout(()=>{const i=document.getElementById('pu_q');if(i){i.focus();const l=i.value.length;try{i.setSelectionRange(l,l)}catch(e){}}},0)}});
