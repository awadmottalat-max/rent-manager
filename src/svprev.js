'use strict';
/* رسوم الخدمات والمياه: مديونية سابقة (إدخال يدوي لكل وحدة وعام) + ملخص حسب الوحدة (سنوات سابقة / العام الجاري) + تفاصيل الوحدة */
const svCur=()=>Math.max(2027,...SV().map(x=>+x.year||0));
function svPrevDlg(dom,v){
  const DM=SV_DOM[dom],pids=Object.keys(P());if(!pids.length){toast('أضف مشروعًا أولًا');return}
  v=v||{pid:MSV(S[DM.pf].p)[0]||pids[0],type:DM.type,year:String(svCur()-1)};
  formDlg({title:'مديونية سابقة — '+DM.l,save:'حفظ وإدخال التالي',vals:{unit:'',total:'',paid:'',paidDate:'',due:'',...v},fields:[
    {k:'pid',l:'المشروع',t:'select',opts:pids.map(k=>[k,P()[k].name])},{k:'type',l:'نوع الرسم',dl:svTypesOf(dom)},{k:'year',l:'العام (السابق)',t:'number'},{k:'unit',l:'رقم الوحدة'},
    {k:'total',l:'المبلغ المستحق (شامل الضريبة)',t:'number'},{k:'paid',l:'المسدد منه (إن وُجد)',t:'number'},{k:'paidDate',l:'تاريخ السداد (إن وُجد)',t:'date'},{k:'due',l:'تاريخ الاستحقاق (اختياري)',t:'date'},
    {t:'info',k:'i',html:'<p class="sub">يظهر المتبقي في التقارير ضمن «سنوات سابقة» منفصلًا عن العام الجاري، وتُحفظ تواريخ السداد داخل الوحدة.</p>'}],
    onSave:o=>{
      if(!o.type)return 'أدخل نوع الرسم';if(!/^\d{4}$/.test(o.year))return 'العام غير صحيح';if(!o.unit)return 'أدخل رقم الوحدة';
      const u=mtUnits(o.pid).find(x=>normU(x)===normU(o.unit));if(!u)return 'الوحدة غير موجودة في هذا المشروع';
      const t=+o.total,pd_=+o.paid||0;if(!(t>0))return 'أدخل المبلغ المستحق';if(pd_<0||pd_>t+0.005)return 'المسدد أكبر من المستحق';if(pd_>0&&!o.paidDate)return 'أدخل تاريخ السداد';
      if(SV().some(x=>svSame(x,{pid:o.pid,unit:u,type:o.type,year:o.year,party:'owner',per:'',pno:''})))return 'يوجد رسم لهذه الوحدة والعام والنوع — عدّله من القائمة';
      const no=S.db.settings.nextSvc||1;S.db.settings.nextSvc=no+1;
      SV().push({id:'s'+uid(),no,pid:o.pid,unit:u,type:o.type,year:+o.year,party:'owner',name:svPartyName(o.pid,u,'owner'),base:r2(t/(1+svVat()/100)),vat:svVat(),total:t,payee:(S.db.settings.svcPayee||{})[o.pid]||'company',due:o.due||'',
        pays:pd_>0?[{id:'q'+uid(),date:o.paidDate,amount:pd_,note:'مسدد سابقًا (إدخال يدوي)'}]:[],log:[{at:mtTime(),text:'مديونية سابقة مُدخلة يدويًا'}],created:iso(TODAY)});
      persist();render();toast('تم حفظ الوحدة '+u+' — أدخل التالية');setTimeout(()=>svPrevDlg(dom,{pid:o.pid,type:o.type,year:o.year,due:o.due}),80)}});
  setTimeout(()=>document.getElementById('ff_unit')?.focus(),120);
}
function svGroups(dom,E){
  const cur=svCur(),q=(E.q||'').toLowerCase(),m=new Map();
  for(const x of SV().filter(x=>svIn(x,dom))){
    const s=scopeSet();if(s&&!s.has(x.pid))continue;
    if(!svPass(x,E))continue;
    const k=x.pid+'|'+normU(x.unit),o=m.get(k)||{pid:x.pid,unit:x.unit,name:x.name,pt:0,pp:0,pr:0,ct:0,cp:0,cr:0,old:'',n:0};
    o.n++;if(x.name)o.name=x.name;const prev=+x.year<cur;
    if(prev){o.pt+=+x.total||0;o.pp+=svPaid(x);o.pr+=svRem(x);if(svRem(x)>0.005&&(!o.old||+x.year<+o.old))o.old=String(x.year)}
    else{o.ct+=+x.total||0;o.cp+=svPaid(x);o.cr+=svRem(x)}
    m.set(k,o)}
  return[...m.values()].sort((a,b)=>(b.pr+b.cr)-(a.pr+a.cr)||String(a.unit).localeCompare(String(b.unit),'ar',{numeric:true}));
}
function vSvSum(dom){
  const DM=SV_DOM[dom],E=S[DM.pf],cur=svCur(),G=svGroups(dom,E),pn=id=>P()[id]?.name||'—',f=fm;
  const cols=[{h:'المشروع',k:'t'},{h:'الوحدة',k:'t'},{h:'المالك',k:'t'},{h:'الحالة',k:'d'},{h:'سابق — المستحق',k:'n'},{h:'سابق — المسدد',k:'n'},{h:'سابق — المتبقي',k:'n'},{h:'أقدم عام متأخر',k:'d'},{h:cur+' — المستحق',k:'n'},{h:cur+' — المسدد',k:'n'},{h:cur+' — المتبقي',k:'n'},{h:'إجمالي المتبقي',k:'n'}];
  const stT=o=>o.pr+o.cr<=0.005?'مسدد بالكامل':o.pr>0.005?'متأخر':'متبقي',stC=o=>o.pr+o.cr<=0.005?'ok':o.pr>0.005?'late':'warn';
  const cell=o=>[pn(o.pid),o.unit,o.name||'—',stT(o),f(o.pt),f(o.pp),f(o.pr),o.old||'—',f(o.ct),f(o.cp),f(o.cr),f(o.pr+o.cr)];
  const S_=k=>sum(G,o=>o[k]),foot=['الإجمالي ('+G.length+' وحدة)','','','',f(S_('pt')),f(S_('pp')),f(S_('pr')),'',f(S_('ct')),f(S_('cp')),f(S_('cr')),f(S_('pr')+S_('cr'))];
  S.pm={title:DM.l+' — ملخص حسب الوحدة',sub:'سنوات سابقة وعام '+cur+(E.p?' — المشروع: '+esc(pname(E.p)):''),cols,rows:G.map(o=>({cells:cell(o)})),foot,footSpan:0};
  const rws=G.map(o=>({attrs:` data-a="svUnit" data-p="${esc(o.pid)}" data-u="${esc(o.unit)}" data-d="${dom}"`,cells:[esc(pn(o.pid)),'<b>'+esc(o.unit)+'</b>',esc(o.name)||'—',`<span class="ch ${stC(o)}">${stT(o)}</span>`,f(o.pt),f(o.pp),o.pr>0.005?`<b style="color:var(--late)">${f(o.pr)}</b>`:f(o.pr),o.old||'—',f(o.ct),f(o.cp),f(o.cr),'<b>'+f(o.pr+o.cr)+'</b>']}));
  return `<h1>${DM.l}</h1><p class="sub">ملخص كل وحدة: ما تبقى من السنوات السابقة وما استُحق في ${cur}. اضغط الوحدة لتفاصيل كل عام وتواريخ السداد.</p>
${svTools(dom,null,false)}
<div class="kpis sm"><div class="kp static"><span>متبقٍ من سنوات سابقة</span><b>${f(S_('pr'))}</b></div><div class="kp static"><span>مستحق ${cur}</span><b>${f(S_('ct'))}</b></div><div class="kp static"><span>متبقٍ ${cur}</span><b>${f(S_('cr'))}</b></div><div class="kp static lt"><span>إجمالي المتبقي</span><b>${f(S_('pr')+S_('cr'))}</b></div></div>
${G.length?T(cols,rws,{foot}):`<div class="card empty"><p>لا توجد وحدات بهذه الفلاتر.</p><button class="btn p" data-a="svClr" data-pf="${DM.pf}">مسح كل الفلاتر وعرض الكل</button></div>`}`;
}
function svVwBar(dom){const E=S[SV_DOM[dom].pf],s=E.vw==='sum';return `<span class="seg"><button class="btn sm${s?' p':''}" data-a="svVw" data-d="${dom}" data-v="sum">ملخص الوحدات</button><button class="btn sm${s?'':' p'}" data-a="svVw" data-d="${dom}" data-v="det">تفصيلي</button></span>`}
function svUnitDlg(pid,unit,dom){
  const DM=SV_DOM[dom],L=SV().filter(x=>svIn(x,dom)&&x.pid===pid&&normU(x.unit)===normU(unit)).sort((a,b)=>+a.year-+b.year||(a.no-b.no));
  const tot=sum(L,x=>+x.total||0),pd_=sum(L,svPaid),rem=sum(L,svRem);
  const rws=L.map(x=>{const r_=svRem(x),pays=[...(x.pays||[])].sort((a,b)=>String(a.date).localeCompare(String(b.date))),rc=pays.filter(q=>!(q.via==='union'&&!q.conf));
    return{attrs:` data-a="svOpen" data-i="${esc(x.id)}"`,cls:svLate(x)?'late':'',cells:[x.year+(svCarry(x)||+x.year<svCur()&&r_>0.005?' <small>سابق</small>':''),esc(svLab(x)),fm(x.total),fm(svPaid(x)),fm(r_),fs_(x.due),pays.map(q=>fs_(q.date)+': '+fm(q.amount)).join('<br>')||'—',`<span class="ch ${svCls(x)}">${r_<=0.005?'مسدد بالكامل':svSt(x)}</span>`,
      `<span class="acs">${r_>0.005?`<button class="btn sm p" data-a="svPayQ" data-i="${esc(x.id)}" data-p="${esc(pid)}" data-u="${esc(unit)}" data-d="${dom}">سداد</button><button class="btn sm" data-a="svWa" data-i="${esc(x.id)}">تذكير</button>`:''}${rc.map(q=>`<button class="btn sm" data-a="svRc" data-i="${esc(x.id)}" data-q="${esc(q.id)}" title="سند قبض ${fs_(q.date)}">سند قبض${rc.length>1?' '+fs_(q.date):''}</button>`).join('')}</span>`]}});
  $('#stm').innerHTML=`<div class="dh"><div><h2>${DM.l} — وحدة ${esc(unit)}</h2><p>${esc(P()[pid]?.name||'')} · ${esc((L.find(x=>x.name)||{}).name||'')}</p></div><button class="x" data-a="sclose" aria-label="إغلاق">✕</button></div>
<div class="db">${svRO()?'':`<div class="acts"><button class="btn" data-a="svUnitEdit" data-p="${esc(pid)}" data-u="${esc(unit)}" data-d="${dom}">${(L.find(x=>x.name)||{}).name?'تعديل الوحدة / المالك':'تعريف اسم المالك'}</button></div>`}<div class="mtk"><div><span>الإجمالي</span><b>${fm(tot)}</b></div><div><span>المسدد</span><b>${fm(pd_)}</b></div><div><span>المتبقي</span><b>${fm(rem)}</b></div></div>${rem>0.005?`<div class="acts"><button class="btn" data-a="claimSv" data-p="${esc(pid)}" data-u="${esc(unit)}" data-d="${dom}">مطالبة مالية</button><button class="btn" data-a="claimLog">سجل المطالبات</button></div>`:''}
${L.length?T([{h:'العام',k:'d'},{h:'الرسم',k:'t'},{h:'الإجمالي',k:'n'},{h:'المسدد',k:'n'},{h:'المتبقي',k:'n'},{h:'الاستحقاق',k:'d'},{h:'تواريخ السداد',k:'t'},{h:'الحالة',k:'d'},{h:'إجراءات',k:'ac'}],rws):'<p class="empty">لا توجد رسوم.</p>'}</div>`;
  $('#stm').dataset.ou='';if(!$('#stm').open)$('#stm').showModal();
}
['svc','wat'].forEach(d=>{VF[d]=()=>{const E=S[SV_DOM[d].pf];if(E.vw==='sum')return vSvSum(d);return vSvc(d)}});
Object.assign(act,{svVw:b=>{S[SV_DOM[b.dataset.d].pf].vw=b.dataset.v==='sum'?'sum':'det';render()},svPrev:b=>svPrevDlg(b.dataset.d),svUnit:b=>svUnitDlg(b.dataset.p,b.dataset.u,b.dataset.d),svPayQ:b=>{S._svBack={pid:b.dataset.p,unit:b.dataset.u,dom:b.dataset.d};svPayForm(b.dataset.i)}});

/* شريط أدوات موحّد لرسوم الخدمات والمياه (ملخص وتفصيلي): الفلاتر والبحث ثم الأزرار ثم التبديل والطباعة */
function svTools(dom,all,det){
  const DM=SV_DOM[dom],PF=DM.pf,E=S[PF];all=all||SV().filter(x=>svIn(x,dom));const un=sum(all,svUnion)>0.005;
  return `<div class="bar">${svFilt(dom,all)}<input type="search" id="${PF}_q" placeholder="بحث: وحدة، مالك، مشروع، نوع الرسم، سنة…" value="${esc(E.q)}"></div>
<div class="bar bar2">${svVwBar(dom)}<button class="btn p" data-a="svPayPick" data-d="${dom}">+ تسجيل سداد</button>${svRO()?'':`<button class="btn" data-a="svIssue" data-d="${dom}">${dom==='wat'?'+ إصدار رسوم المياه':'+ إصدار رسوم الخدمات'}</button><button class="btn" data-a="svNew" data-d="${dom}">+ ${DM.one} منفرد</button><button class="btn" data-a="svUnitNew" data-d="${dom}">+ وحدة / مالك</button><button class="btn" data-a="svPrev" data-d="${dom}">+ مديونية سابقة</button>${dom==='wat'?'<button class="btn" data-a="watSetup">⚙ إعداد الرسوم</button><button class="btn" data-a="watImp">استيراد أرصدة (Excel)</button><button class="btn" data-a="hdImp">استيراد تواريخ الاستلام (Excel)</button><button class="btn dng" data-a="watClean" title="حذف رسوم المياه المسجّلة على وحدات غير مباعة">حذف رسوم غير المباعة</button>':'<button class="btn" data-a="svCoSet">مشاريع على الشركة المالكة</button>'}${det&&un?'<button class="btn" data-a="svUniRecv">استلام تحويل اتحاد الملاك</button>':''}`}${det?`<button class="btn" data-a="svGrp" data-d="${dom}" title="تبديل طريقة العرض">${E.g==='flat'?'عرض مجمّع حسب المشروع':'عرض مسطّح'}</button>`:''}${pbtn('list')}</div>`;
}
/* إضافة / تعديل وحدة ومالك من داخل رسوم الخدمات والمياه */
function svUnitForm(dom,pid,unit){
  const pids=Object.keys(P());if(!pids.length){toast('أضف مشروعًا أولًا');return}
  const ed=!!unit,pidv=pid||MSV(S[SV_DOM[dom||'svc'].pf].p)[0]||pids[0],c=ed?mtCtx(pidv,unit):{},fu=ed?FU().find(f=>f.pid===pidv&&normU(f.no)===normU(unit)):null;
  formDlg({title:ed?'تعديل الوحدة والمالك — '+unit:'إضافة وحدة ومالك',save:'حفظ',vals:{pid:pidv,unit:unit||'',owner:c.owner||'',phone:(fu&&fu.phone)||'',hand:ed?svHand(pidv,unit):''},fields:[
    {k:'pid',l:'المشروع',t:'select',opts:pids.map(k=>[k,P()[k].name])},{k:'unit',l:'رقم الوحدة *'},{k:'owner',l:'اسم المالك *'},{k:'phone',l:'جوال المالك (واتساب)'},{k:'hand',l:'تاريخ استلام الوحدة (يظهر في تقرير رسوم المياه)',t:'date'},
    {t:'info',k:'i',html:'<p class="sub">تظهر الوحدة والمالك في رسوم الخدمات والمياه والصيانة والمخزون. إن كانت الوحدة مرتبطة بعقد إيجار فاسم المالك يؤخذ من العقد أولًا.</p>'}],
    onSave:o=>{const u=nm(o.unit),ow=nm(o.owner);if(!o.pid||!P()[o.pid])return 'اختر المشروع';if(!u)return 'أدخل رقم الوحدة';if(!ow)return 'أدخل اسم المالك';
      const p=P()[o.pid],k=normU(u);
      if(ed&&(normU(unit)!==k||pidv!==o.pid)&&mtUnits(o.pid).some(z=>normU(z)===k))return 'يوجد وحدة بهذا الرقم في المشروع المختار';
      let f=FU().find(z=>z.pid===pidv&&normU(z.no)===normU(unit||u));
      if(!ed&&mtUnits(o.pid).some(z=>normU(z)===k)){f=FU().find(z=>z.pid===o.pid&&normU(z.no)===k)}
      if(!f){f={id:'f'+uid(),pid:o.pid,no:u,owner:'',phone:'',amt:0};FU().push(f)}
      const oldNo=f.no,oldPid=f.pid;Object.assign(f,{pid:o.pid,no:u,owner:ow,phone:nm(o.phone),hand:o.hand||''});
      const pu=(p.units||[]).find(z=>normU(z.no)===k);if(pu){pu.owner=ow;pu.hand=o.hand||''}
      let n=0;for(const x of SV()){if(x.party==='owner'&&x.pid===oldPid&&normU(x.unit)===normU(oldNo)){x.pid=o.pid;x.unit=u;x.name=ow;n++}}
      persist();render();if(S._spkRet){S._spkRet=0;SPK.own='';spkRender()}toast((ed?'تم تعديل الوحدة والمالك':'تمت إضافة الوحدة والمالك')+(n?' — حُدّثت '+n+' رسوم':''))}});
}
Object.assign(act,{svUnitNew:b=>{S._spkRet=0;svUnitForm(b.dataset.d)},svUnitEdit:b=>{S._spkRet=0;svUnitForm(b.dataset.d,b.dataset.p,b.dataset.u)}});

/* «+ تسجيل سداد» من الشاشة الرئيسية: المشروع أولًا ← بحث واختيار المالك (بالاسم أو الوحدة) ← قائمة رسومه غير المسددة ← نموذج السداد */
const SPK={dom:'svc',pid:'',q:'',own:''};
const spkN=t=>String(t||'').toLowerCase().replace(/[\u064B-\u065F\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/\s+/g,' ').trim();
const spkOpen=dom=>SV().filter(x=>svIn(x,dom)&&svRem(x)>0.005);
function spkOwners(){
  const m=new Map();
  for(const x of spkOpen(SPK.dom)){if(SPK.pid&&x.pid!==SPK.pid)continue;
    const k=x.pid+'|'+(x.name||'');let o=m.get(k);if(!o){o={k,pid:x.pid,name:x.name||'',units:new Set(),n:0,rem:0,late:0};m.set(k,o)}
    o.units.add(String(x.unit));o.n++;o.rem+=svRem(x);if(svLate(x))o.late++}
  const toks=spkN(SPK.q).split(' ').filter(Boolean);
  return [...m.values()].filter(o=>{if(!toks.length)return true;const h=spkN(o.name+' '+[...o.units].join(' ')+' '+((P()[o.pid]||{}).name||''));return toks.every(t=>h.includes(t))})
    .sort((a,b)=>String(a.name).localeCompare(String(b.name),'ar')||String((P()[a.pid]||{}).name).localeCompare(String((P()[b.pid]||{}).name),'ar'));
}
function spkList(){
  const L=spkOwners(),lim=150;
  if(!L.length)return '<p class="empty">لا توجد نتائج — جرّب اسمًا أو رقم وحدة آخر، أو غيّر المشروع.</p>';
  return L.slice(0,lim).map(o=>`<button type="button" class="spk-o" data-a="spkOwn" data-k="${esc(o.k)}"><span><b>${esc(o.name)||'— بلا اسم —'}</b><small>${esc((P()[o.pid]||{}).name||'')} · وحدة ${esc([...o.units].sort((a,b)=>a.localeCompare(b,'ar',{numeric:true})).join('، '))} · ${o.n} ${o.n>1?'رسوم':'رسم'}${o.late?' · <em class="bad">'+o.late+' متأخر</em>':''}${o.name?'':' · <em class="bad">اسم غير معرّف — افتحه لتعريف الأسماء</em>'}</small></span><strong>${fm(o.rem)}</strong></button>`).join('')+(L.length>lim?`<p class="mut">يظهر أول ${lim} من ${L.length} — حدّد البحث أكثر.</p>`:'');
}
function spkRender(){
  const DM=SV_DOM[SPK.dom],pids=[...new Set(spkOpen(SPK.dom).map(x=>x.pid))].filter(k=>P()[k]).sort((a,b)=>String(P()[a].name).localeCompare(String(P()[b].name),'ar'));
  let body;
  if(!SPK.own){
    body=`<div class="bar"><select id="spk_p" aria-label="المشروع"><option value="">كل المشاريع</option>${pids.map(k=>`<option value="${esc(k)}"${k===SPK.pid?' selected':''}>${esc(P()[k].name)}</option>`).join('')}</select><input type="search" id="spk_q" placeholder="ابحث باسم المالك أو المستأجر أو رقم الوحدة…" value="${esc(SPK.q)}" autocomplete="off"></div><p class="sub">١) المشروع ٢) اختر المالك ٣) اختر الرسم وسجّل السداد.</p><div class="spk-l" id="spk_l">${spkList()}</div>`;
  }else{
    const [pid,name]=[SPK.own.split('|')[0],SPK.own.slice(SPK.own.indexOf('|')+1)];
    const L=spkOpen(SPK.dom).filter(x=>x.pid===pid&&(x.name||'')===name).sort((a,b)=>String(a.unit).localeCompare(String(b.unit),'ar',{numeric:true})||+a.year-+b.year||(a.no-b.no));
    const rem=sum(L,svRem);
    body=`<div class="acts"><button class="btn" data-a="spkBack">→ رجوع لقائمة الملاك</button></div><div class="mtk"><div><span>المالك</span><b>${esc(name)||'—'}</b></div><div><span>المشروع</span><b>${esc((P()[pid]||{}).name||'')}</b></div><div><span>إجمالي المتبقي</span><b>${fm(rem)}</b></div></div>
${L.length?T([{h:'الوحدة',k:'t'},{h:'الرسم',k:'t'},{h:'العام',k:'d'},{h:'الاستحقاق',k:'d'},{h:'المتبقي',k:'n'},{h:'الحالة',k:'d'},{h:'',k:'ac'}],L.map(x=>({cls:svLate(x)?'late':'',cells:[esc(x.unit),esc(svLab(x)),x.year,fs_(x.due),fm(svRem(x)),`<span class="ch ${svCls(x)}">${svSt(x)}</span>`,`<span class="acs"><button class="btn sm p" data-a="spkPay" data-i="${esc(x.id)}">سداد</button>${!name&&!svRO()?`<button class="btn sm" data-a="spkName" data-p="${esc(x.pid)}" data-u="${esc(x.unit)}">تعريف الاسم</button>`:''}</span>`]}))):'<p class="empty">لا توجد رسوم غير مسددة لهذا المالك.</p>'}`;
  }
  $('#stm').innerHTML=`<div class="dh"><div><h2>تسجيل سداد — ${DM.l}</h2><p>${SPK.own?'اختر الرسم المراد تسجيل سداده':'اختر المشروع ثم ابحث عن المالك'}</p></div><button class="x" data-a="sclose" aria-label="إغلاق">✕</button></div><div class="db">${body}</div>`;
  $('#stm').dataset.ou='';if(!$('#stm').open)$('#stm').showModal();
}
function svPayPick(dom){
  if(!spkOpen(dom).length){toast('لا توجد رسوم غير مسددة');return}
  S._spkRet=0;Object.assign(SPK,{dom,pid:'',q:'',own:''});spkRender();setTimeout(()=>document.getElementById('spk_q')?.focus(),60);
}
Object.assign(act,{svPayPick:b=>svPayPick(b.dataset.d),spkOwn:b=>{SPK.own=b.dataset.k;spkRender()},spkBack:()=>{SPK.own='';spkRender();setTimeout(()=>document.getElementById('spk_q')?.focus(),40)},
  spkPay:b=>{S._svBack={spk:1};svPayForm(b.dataset.i)},spkName:b=>{S._spkRet=1;svUnitForm(SPK.dom,b.dataset.p,b.dataset.u)}});
document.addEventListener('input',e=>{if(e.target.id==='spk_q'){SPK.q=e.target.value;const l=document.getElementById('spk_l');if(l)l.innerHTML=spkList()}});
document.addEventListener('change',e=>{if(e.target.id==='spk_p'){SPK.pid=e.target.value;const l=document.getElementById('spk_l');if(l)l.innerHTML=spkList()}});
/* ما يخص المالك فقط: تُخفى أزرار الحفظ المباشر عن الحسابات التي لا تملك تعديلًا مباشرًا (تمرّ عملياتها عبر الاعتماد) */
const RO_HIDE=['newProj','partyNew','partyEdit','partyDel','availAdd','editUnit2','usgBulk','remTpl','dxAdd'];
{const _r=render;render=function(...a){const r=_r.apply(this,a);try{if(S.cl&&S.cl.on&&S.cl.ro)document.querySelectorAll(RO_HIDE.map(k=>'[data-a="'+k+'"]').join(',')).forEach(e=>e.remove())}catch{}return r}}
