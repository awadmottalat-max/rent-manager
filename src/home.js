'use strict';
/* الواجهة الرئيسية الفاخرة: هوية كثيب للتشغيل والصيانة + بطاقات التطبيقات */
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
    <div class="hb-n"><span>إجمالي قيمة العقود</span><b>${fm(TT)}</b></div><div class="hb-n"><span>المحصَّل</span><b>${fm(PP)}</b></div></div></section>`;
}
function homeTiles(all){
  let st={};
  try{
    const act=all.filter(x=>x.r.st==='ساري'||x.r.st==='active').length,late=sum(all,x=>x.r.late||0);
    const mt=(typeof MT==='function'?MT():[]),mo=mt.filter(x=>!['done','cancel'].includes(x.status));
    const sv=(typeof SV==='function'?SV():[]),sl=sv.filter(x=>svLate(x));
    st.rent=[[all.length+' عقد','file-text'],[late>0?fm(late)+' متأخرات':'لا متأخرات',late>0?'bell-ring':'badge-check',late>0?'bad':'ok'],[Object.keys(P()).length+' مشروع','landmark']];
    const n_=x=>String(x).replace(/\B(?=(\d{3})+(?!\d))/g,',');
    const cnt=k=>mt.filter(x=>x.status===k).length,closed=mt.filter(x=>['done','cancel'].includes(x.status)).length;
    st.maint=[[mo.length+' طلب مفتوح','wrench',mo.length?'bad':'ok'],[closed+' طلب مقفل (مكتمل / ملغي)','badge-check'],[mo.length?'جديد '+cnt('new')+' · قيد التنفيذ '+cnt('prog')+' · بانتظار الموافقة '+cnt('wait'):mt.length+' إجمالي الطلبات','clipboard-list']];
    const sw=sv.filter(x=>svDom(x)==='wat'),ss=sv.filter(x=>svDom(x)==='svc');
    const co=Object.entries(typeof svCoMap==='function'?svCoMap():{}).filter(([k,v])=>v.on&&P()[k]),coU=sum(co,([k])=>(P()[k].units||[]).length);
    const rem=sum(ss,svRem),remW=sum(sw,svRem);
    st.svc=[[rem>0?fm(rem)+' متبقٍ — رسوم الخدمات':'رسوم الخدمات: لا متبقي','receipt',sl.length?'bad':''],[co.length?co.length+' مشاريع على الشركة ('+coU+' وحدة)':'لا مشاريع على الشركة المالكة','landmark'],[sw.length?sw.length+' رسم مياه — متبقٍ '+fm(remW):'رسوم المياه: لم تُصدر بعد','droplets'],...(sl.length?[[sl.length+' متأخر','bell-ring','bad']]:[])];
    st.admin=[[appPend('admin')+' موافقة بانتظارك','badge-check',appPend('admin')?'bad':'ok']];
  }catch(e){}
  const arrow='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
  const sh=(t,c)=>{const f=String(t).split(' ')[0];return /\d/.test(f)?f:''};
  return homeHero(all)+(typeof homeAttention==='function'?homeAttention(all):'')+`<section class="apps apps3" aria-label="التطبيقات">${APPS.filter(a=>appVisible(a.k)).map(a=>`<button class="apt apt2 apt3 apt-${a.k}" data-a="app" data-k="${a.k}" title="${esc(a.d)}"><em>${luIco(a.ic)}</em><b>${a.l}</b><div class="tb">${(st[a.k]||[]).map(([t,i,c])=>`<span class="${c||''}" title="${esc(t)}">${luIco(i)}${esc(sh(t,c))}</span>`).join('')}</div></button>`).join('')}</section>`;
}

/* لون التطبيق الحالي لترويسات الصفحات */
{const _ra=window.renderAppBar;if(typeof _ra==='function'){window.renderAppBar=function(){const r=_ra.apply(this,arguments);document.body.dataset.app=(S.app&&S.app!=='home')?S.app:'home';return r}}}
