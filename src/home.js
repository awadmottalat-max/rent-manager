'use strict';
/* الواجهة الرئيسية الفاخرة: هوية كثيب للتشغيل والصيانة + بطاقات التطبيقات */
function homePulse(all){
  const all0=()=>typeof rows==='function'?rows().filter(x=>x.ext):[];
  let rec=0,late=0,pr=0,ex=0,rr=0,sv=0,mt=0,fe=0;const td=iso(TODAY);
  try{
    for(const x of all){
      if(x.ext)continue;late+=x.r.late||0;
      for(const q of x.c.payments||[])if(q.date===td)rr+=+q.amount||0;
      const e=pd(x.c.end);if(x.r.st==='ساري'&&e!=null){const d=Math.floor((e-TODAY)/864e5);if(d>=0&&d<=30)ex++}
    }
    for(const x of all0())for(const k of['feePays','cfeePays'])for(const q of x.c[k]||[])if(q.date===td)fe+=+q.amount||0;
    for(const x of S.db.svc||[])for(const q of x.pays||[])if(q.date===td)sv+=+q.amount||0;
    for(const x of S.db.mreq||[])for(const q of x.pays||[])if(q.date===td)mt+=+q.amount||0;
    rec=rr+sv+mt+fe;
    if(typeof FN==='function')pr=FN().filter(n=>!n.closed&&(n.kind==='promise'||n.kind==='follow')&&n.until===td).length;
  }catch(e){}
  const t=(c,ic,l,v,sm,a)=>`<button class="pls ${c}" data-a="${a[0]}" data-v="${a[1]}">${'<span>'+luIco(ic)+l+'</span>'}<b>${v}</b><small>${sm}</small></button>`;
  return `<section class="pulse" aria-label="نبض اليوم">${t('gold','hand-coins','المحصَّل اليوم',fm(rec),'إيجار '+fm(rr)+' · خدمات ومياه '+fm(sv)+' · صيانة '+fm(mt)+(fe?' · رسوم عقود خارجية '+fm(fe):''),['go','flow'])}${t(late>0?'hot':'','triangle-alert','إجمالي المتأخر',fm(late),'على العقود السارية',['go','due'])}${t('','notebook-pen','وعود ومتابعات اليوم',pr,'مواعيد تحلّ اليوم',['pulseFn','due'])}${t('','door-open','عقود تنتهي خلال 30 يومًا',ex,'تحتاج قرار تجديد',['go','renew'])}</section>`;
}
Object.assign(act,{pulseFn:b=>{S.fnF='due';go(b.dataset.v)}});
function homeHero(all){
  let TT=0,PP=0,late=0,n=all.length;try{TT=sum(all,x=>x.r.total||0);PP=sum(all,x=>x.r.paid||0);late=sum(all,x=>x.r.late||0)}catch(e){}
  const pct=TT?Math.round(PP/TT*100):0,hr=new Date().getHours(),R=34,C=2*Math.PI*R,off=C*(1-Math.min(1,pct/100));
  const gs=new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date());
  let hj='';try{hj=hijriStr(iso(TODAY))}catch(e){}
  return `<section class="hbrand" aria-label="الهوية">
  <div class="hb-logo"><img src="assets/logo.svg" alt="كثيب"></div>
  <div class="hb-txt"><small>${hr<12?'صباح الخير':'مساء الخير'} — ${gs}${hj?' · '+esc(hj):''}</small><h1>كثيب للتشغيل والصيانة</h1><p><bdi dir="ltr">Kathib Property &amp; Facilities mng.</bdi> — الإدارة عن كثب</p>
    <div class="hb-tags"><span>${luIco('file-text')}${n} عقدًا</span><span>${luIco('landmark')}${Object.keys(P()).length} مشاريع</span>${late>0?`<span class="bad">${luIco('bell-ring')}متأخرات ${fm(late)}</span>`:`<span class="ok">${luIco('badge-check')}لا متأخرات</span>`}</div></div>
  <div class="hb-k"><div class="ring" title="نسبة التحصيل"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="${R}" class="bg"/><circle cx="40" cy="40" r="${R}" class="fg" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}"/></svg><b>${pct}%</b><small>التحصيل</small></div>
    <div class="hb-n"><span>إجمالي قيمة العقود</span><b>${fm(TT)}</b></div><div class="hb-n"><span>المحصَّل</span><b>${fm(PP)}</b></div></div></section>`+homePulse(all);
}
function homeTiles(all){
  let st={};
  try{
    const act=all.filter(x=>x.r.st==='ساري'||x.r.st==='active').length,late=sum(all,x=>x.r.late||0);
    const mt=(typeof MT==='function'?MT():[]),mo=mt.filter(x=>!['done','cancel'].includes(x.status));
    const sv=(typeof SV==='function'?SV():[]),sl=sv.filter(x=>svLate(x));
    if(typeof DK==='function')st.rcpt=[[DK().filter(x=>x.kind==='parcel'&&x.status==='desk').length+' طرد لدى الاستقبال','package'],[DK().filter(x=>x.date===iso(TODAY)).length+' حركة اليوم','history']];
    st.rent=[[all.length+' عقد','file-text'],[late>0?fm(late)+' متأخرات':'لا متأخرات',late>0?'bell-ring':'badge-check',late>0?'bad':'ok'],[Object.keys(P()).length+' مشروع','landmark']];
    const n_=x=>String(x).replace(/\B(?=(\d{3})+(?!\d))/g,',');
    const cnt=k=>mt.filter(x=>x.status===k).length,closed=mt.filter(x=>['done','cancel'].includes(x.status)).length;
    st.maint=[[mo.length+' طلب مفتوح','wrench',mo.length?'bad':'ok'],[closed+' طلب مقفل (مكتمل / ملغي)','badge-check'],[mo.length?'جديد '+cnt('new')+' · قيد التنفيذ '+cnt('prog')+' · بانتظار الموافقة '+cnt('wait'):mt.length+' إجمالي الطلبات','clipboard-list']];
    const sw=sv.filter(x=>svDom(x)==='wat'),ss=sv.filter(x=>svDom(x)==='svc');
    const co=Object.entries(typeof svCoMap==='function'?svCoMap():{}).filter(([k,v])=>v.on&&P()[k]),coU=sum(co,([k])=>(P()[k].units||[]).length);
    const rem=sum(ss,svRem),remW=sum(sw,svRem);
    const slW=sl.filter(x=>svDom(x)==='wat'),slS=sl.filter(x=>svDom(x)!=='wat');
    st.svc=[[rem>0?fm(rem)+' متبقٍ — رسوم الخدمات':'رسوم الخدمات: لا متبقي','receipt',slS.length?'bad':''],[co.length?co.length+' مشاريع على الشركة ('+coU+' وحدة)':'لا مشاريع على الشركة المالكة','landmark'],...(slS.length?[[slS.length+' متأخر','bell-ring','bad']]:[])];
    st.wat=[[sw.length?sw.length+' رسم مياه — متبقٍ '+fm(remW):'رسوم المياه: لم تُصدر بعد','droplets'],...(slW.length?[[slW.length+' متأخر','bell-ring','bad']]:[])];
    st.admin=[[appPend('admin')+' موافقة بانتظارك','badge-check',appPend('admin')?'bad':'ok']];
  }catch(e){}
  const arrow='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
  return homeHero(all)+(typeof pjStrip==='function'&&navOk('projects')&&Object.keys(P()).length?`<h2 class="sect"><span>المشاريع</span></h2>`+pjStrip(all):'')+`<h2 class="sect"><span>التطبيقات</span></h2><section class="apps" aria-label="التطبيقات">${ordSort('apps',APPS.filter(a=>appVisible(a.k)),a=>a.k).map(a=>`<button${ordAttr('apps',a.k)} class="apt apt2 apt-${a.k}" data-a="app" data-k="${a.k}"><div class="th"><em>${luIco(a.ic)}</em><div><b>${a.l}</b><small>${a.d}</small></div></div><div class="tb">${(st[a.k]||[]).map(([t,i,c])=>`<span class="${c||''}">${luIco(i)}${t}</span>`).join('')}</div><div class="tf">فتح التطبيق ${arrow}</div></button>`).join('')}</section>`;
}

/* لون التطبيق الحالي لترويسات الصفحات */
{const _ra=window.renderAppBar;if(typeof _ra==='function'){window.renderAppBar=function(){const r=_ra.apply(this,arguments);document.body.dataset.app=(S.app&&S.app!=='home')?S.app:'home';return r}}}
