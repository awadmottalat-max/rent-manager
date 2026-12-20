'use strict';
/* ملف الوحدة الشامل: المالك والمستأجر والعقود والدفعات والصيانة والرسوم والتحاليل في صفحة واحدة قابلة للطباعة والتصدير */
Object.assign(S,{u3:{pid:'',unit:''}});
const u3Units=pid=>{const p=P()[pid];if(!p)return[];const m=new Map();for(const u of p.units||[])m.set(normU(u.no),String(u.no));for(const c of p.contracts||[])if(c.unit&&!m.has(normU(c.unit)))m.set(normU(c.unit),String(c.unit));return[...m].sort((a,b)=>a[1].localeCompare(b[1],'ar',{numeric:true}))};
function u3Data(pid,key){
  const p=P()[pid];if(!p)return null;
  const u=(p.units||[]).find(x=>normU(x.no)===key)||{no:(u3Units(pid).find(a=>a[0]===key)||[0,key])[1]};
  const info=unitInfo(p,u),items=rows().filter(x=>x.pid===pid&&!x.ext&&normU(x.c.unit)===key).sort((a,b)=>(pd(b.c.start)||0)-(pd(a.c.start)||0));
  const pays=[];for(const x of items)for(const m of x.c.payments||[])pays.push({d:String(m.date||''),a:+m.amount||0,rno:m.rno,ten:x.c.tenant,note:m.note});
  pays.sort((a,b)=>b.d.localeCompare(a.d));
  const mt=MT().filter(m=>m.pid===pid&&normU(m.unit)===key&&m.status!=='cancel').sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  const sv=SV().filter(s=>s.pid===pid&&normU(s.unit)===key).sort((a,b)=>String(b.year).localeCompare(String(a.year)));
  const an=N_().filter(a=>a.pid===pid&&normU(a.unit)===key).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  const ms=rpMonths(12).reverse(),col={};ms.forEach(m=>col[m]=0);for(const x of pays){const m=x.d.slice(0,7);if(m in col)col[m]+=x.a}
  /* الإشغال آخر 24 شهرًا: نسبة الأشهر التي غطّاها عقد */
  const o24=rpMonths(24);let occ=0;for(const m of o24){const a=pd(m+'-01'),b=pd(m+'-28');if(items.some(x=>{const s=pd(x.c.start),e=pd(x.c.end);return s!=null&&e!=null&&s<=b&&e>=a&&x.r.st!=='لم يبدأ'}))occ++}
  return{p,pid,u,info,items,pays,mt,sv,an,ms,col,occ:Math.round(100*occ/24),
    paid:r2(sum(pays,x=>x.a)),late:r2(sum(items,x=>x.r.late>0?x.r.late:0)),mtc:r2(sum(mt,mtCost)),svr:r2(sum(sv,svRem)),net:r2(sum(an,a=>anaFor(a).netOwner))};
}
const U3ST={rented:'مؤجرة',avail:'متاحة للإيجار',pend:'منتهية — بانتظار القرار',unavail:'غير متاحة'};
function u3Html(D,print){
  const {info,items,pays,mt,sv,an}=D,cur=info.act;
  const MTS=typeof MT_STL!=='undefined'?MT_STL:{},MTP=typeof MT_PL!=='undefined'?MT_PL:{};
  const kp=rpSum([['الحالة',U3ST[info.st]||'—'],['المستأجر الحالي',cur?esc(cur.c.tenant||'—'):'—'],['الإيجار',cur?fm(cur.c.rent):(D.u.askRent?fm(D.u.askRent)+' (مطلوب)':'—')],['نهاية العقد',cur?fs_(cur.c.end):'—'],['إجمالي المحصَّل (كل العقود)',fm(D.paid),'g'],['متأخرات حالية',fm(D.late),D.late>0.005?'l':''],['تكلفة الصيانة',fm(D.mtc)],['الإشغال آخر 24 شهرًا',D.occ+'%']]);
  const id=`<p class="mut" style="margin:8px 0">المشروع: <b>${esc(D.p.name)}</b> · المالك: <b>${esc(D.u.owner||(cur&&cur.c.owner)||'—')}</b>${D.u.type?' · النوع: '+esc(D.u.type):''}${D.u.area?' · المساحة: '+esc(D.u.area):''}${D.u.rooms?' · الغرف: '+esc(D.u.rooms):''}${D.u.availNote?' · '+esc(D.u.availNote):''}</p>`;
  const ch=D.ms.some(m=>D.col[m]>0)?`<div class="chrow" style="grid-template-columns:minmax(300px,560px)">${chBars('التحصيل — آخر 12 شهرًا',D.ms.map(m=>m.slice(2)),[{n:'المحصَّل',c:CH.gold,v:D.ms.map(m=>D.col[m])}])}</div>`:'';
  const ct=rpT(['المستأجر','البداية','النهاية','الحالة','قيمة العقد','المسدَّد','المتبقي','المتأخر'],items.map(x=>({c:[esc(x.c.tenant||'—'),fs_(x.c.start),fs_(x.c.end),esc(x.r.st),fm(x.r.total),fm(x.r.paid),fm(x.r.rem>0?x.r.rem:0),x.r.late>0.005?'<b>'+fm(x.r.late)+'</b>':'—'],cls:x.r.late_n?'late':'',at:rpOpen(x)})),null,print);
  const nx=cur?cur.r.inst.filter(i=>i.status!=='paid').slice(0,6):[];
  const inst=rpT(['#','تاريخ الاستحقاق','المبلغ','المسدَّد','المتبقي','الحالة'],nx.map(i=>({c:[i.n,fs_(i.date),fm(i.amount),fm(i.paid),fm(i.due),i.late?'متأخر':i.soon?'قريب':'قادم'],cls:i.late?'late':i.soon?'soon':''})),null,print);
  const py=rpT(['التاريخ','المستأجر','المبلغ','رقم السند','ملاحظة'],pays.slice(0,print?30:60).map(x=>[fs_(x.d),esc(x.ten||'—'),fm(x.a),x.rno?String(x.rno).padStart(5,'0'):'—',esc(x.note||'')]),['الإجمالي','',fm(D.paid),'',''],print);
  const mtt=rpT(['التاريخ','النوع','الوصف','الحالة','يتحمّلها','التكلفة'],mt.map(m=>[fs_(m.date),esc(m.cat||'—'),esc(String(m.desc||'').slice(0,80)),esc(MTS[m.status]||m.status||'—'),esc(MTP[m.payer]||m.payer||'—'),fm(mtCost(m))]),['الإجمالي','','','','',fm(D.mtc)],print);
  const svt=rpT(['الرسم','السنة','على','الإجمالي','المسدَّد','المتبقي'],sv.map(s=>[esc(svLab(s)),esc(s.year||''),s.party==='owner'?'المالك':'المستأجر',fm(s.total),fm(svPaid(s)),fm(svRem(s))]),null,print);
  const ant=rpT(['التاريخ','المستأجر','الاستقطاعات','صافي المالك'],an.map(a=>{const k=anaFor(a);return[fs_(a.date),esc(a.tenant||'—'),fm(k.totalDed),'<b>'+fm(k.netOwner)+'</b>']}),['الإجمالي','',fm(r2(sum(an,a=>anaFor(a).totalDed))),fm(D.net)],print);
  return kp+id+ch+(items.length?rpSec('العقود (الأحدث أولًا)',ct):'<p class="empty">لا عقود لهذه الوحدة.</p>')+(nx.length?rpSec('الأقساط القادمة والمتأخرة — العقد الحالي',inst):'')+(pays.length?rpSec('الدفعات'+(pays.length>30?' (آخر '+(print?30:60)+')':''),py):'')+(mt.length?rpSec('الصيانة',mtt):'')+(sv.length?rpSec('الرسوم والخدمات',svt):'')+(an.length?rpSec('التحاليل المالية',ant):'');
}
function u3Doc(){
  const E=S.u3,D=u3Data(E.pid,E.unit);if(!D)return'';const cur=D.info.act,ttl='ملف الوحدة '+D.u.no,sub=esc(D.p.name);
  return docHtml({title:ttl,sub,pid:D.pid,body:u3Html(D,true),cover:pxOn('cover')?coverHtml({title:ttl,sub,pid:D.pid,kpis:[{l:'الحالة',v:U3ST[D.info.st]},{l:'المستأجر',v:esc(cur?cur.c.tenant||'—':'—')},{l:'إجمالي المحصَّل',v:fm(D.paid)},{l:'متأخرات',v:fm(D.late)},{l:'تكلفة الصيانة',v:fm(D.mtc)},{l:'الإشغال (24 شهرًا)',v:D.occ+'%'}]}):''});
}
RPR.unit360=['ملف الوحدة',u3Doc];
function vUnit360(){
  const E=S.u3,ok=rpScope(),ps=Object.keys(P()).filter(ok).sort((a,b)=>pname(a).localeCompare(pname(b),'ar'));
  if(E.pid&&!ps.includes(E.pid))E.pid='';
  const us=E.pid?u3Units(E.pid):[];if(E.unit&&!us.some(a=>a[0]===E.unit))E.unit='';
  const bar=`<div class="bar"><select id="u3_p"><option value="">— اختر المشروع —</option>${ps.map(k=>`<option value="${esc(k)}"${k===E.pid?' selected':''}>${esc(pname(k))}</option>`).join('')}</select><select id="u3_u"${E.pid?'':' disabled'}><option value="">— اختر الوحدة —</option>${us.map(([k,n])=>`<option value="${esc(k)}"${k===E.unit?' selected':''}>${esc(n)}</option>`).join('')}</select>${E.unit?rpTools('unit360'):''}</div>`;
  const D=E.pid&&E.unit?u3Data(E.pid,E.unit):null;
  return `<h1>ملف الوحدة</h1><p class="sub">كل ما يخص الوحدة في صفحة واحدة: المالك والمستأجر الحالي والعقود السابقة والدفعات والمتأخرات والصيانة والرسوم والتحاليل، مع طباعته وتصديره.</p>${bar}${D?u3Html(D,false):'<div class="card empty">اختر المشروع ثم الوحدة لعرض ملفها.</div>'}`;
}
VF.unit360=vUnit360;
document.addEventListener('change',e=>{if(e.target.id==='u3_p'){S.u3.pid=e.target.value;S.u3.unit='';render()}else if(e.target.id==='u3_u'){S.u3.unit=e.target.value;render()}});
Object.assign(act,{unitFile:b=>{S.u3={pid:b.dataset.p,unit:normU(b.dataset.u)};go('unit360')}});
