'use strict';
/* المخزون: قطع الغيار والمواد لكل مشروع بمخزونه الخاص، يُصرف على طلبات الصيانة فتدخل تكلفته (قبل الضريبة المستردة) في مصروفات الطلب */
const STK=()=>S.db.stk=S.db.stk||[],STM=()=>S.db.stkm=S.db.stkm||[];
const STK_CATS=['كهرباء وإنارة','سباكة','تكييف وتبريد','دهان ومواد بناء','نظافة ومستلزمات','حدائق ومسابح','أدوات وعدد','أخرى'],STK_UNITS=['حبة','علبة','كرتون','لتر','جالون','متر','رول','كجم','طقم'];
const STK_TL={in:'استلام',out:'صرف',adj:'جرد / تسوية'};
const stkD=m=>m.type==='in'?+m.qty:m.type==='out'?-m.qty:+m.qty;
const stkQty=it=>r2(STM().filter(m=>m.item===it.id).reduce((a,m)=>a+stkD(m),0));
const stkSt=it=>{const q=stkQty(it);return q<=0?'out':(+it.min>0&&q<=+it.min?'low':'ok')};
const stkSTL={out:['نفد','late'],low:['تحت الحد','warn'],ok:['متوفر','ok']};
const stkVis=x=>{const sc=scopeSet();return !sc||sc.has(x.pid)};
const stkLow=()=>STK().filter(it=>!it.off&&stkVis(it)&&stkSt(it)!=='ok');
const stkQ=n=>(+n||0).toLocaleString('en-US',{maximumFractionDigits:2});
Object.assign(S,{sk:{p:'',c:'',s:'',q:''},sm:{p:'',i:'',t:'',q:'',df:'',dt:''}});
function vStk(){
  const E=S.sk,ro=typeof mtRO==='function'&&mtRO(),all=STK().filter(x=>!x.off&&stkVis(x)),q=E.q.toLowerCase();
  const cats=[...new Set(all.map(x=>x.cat).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ar'));
  const L=all.filter(x=>MS(E.p,x.pid)&&AO(E.c,z=>x.cat===z)&&AO(E.s,z=>stkSt(x)===z)&&(!q||txt(x.name,x.cat,x.vendor,pname(x.pid)).includes(q))).sort((a,b)=>pname(a.pid).localeCompare(pname(b.pid),'ar')||a.name.localeCompare(b.name,'ar'));
  const val=x=>r2(stkQty(x)*(+x.avg||0)),cols=[{h:'الصنف',k:'t'},{h:'المشروع',k:'t'},{h:'الفئة',k:'t'},{h:'الكمية',k:'n'},{h:'الحد الأدنى',k:'n'},{h:'متوسط التكلفة (قبل الضريبة)',k:'n'},{h:'القيمة',k:'n'},{h:'الحالة',k:'t'},{h:'',k:'ac'}];
  const rws=L.map(x=>{const s=stkSt(x),[sl,sc]=stkSTL[s];return{cells:['<b>'+esc(x.name)+'</b>',esc(pname(x.pid)),esc(x.cat||'—'),'<b>'+stkQ(stkQty(x))+'</b> '+esc(x.unit||''),x.min?stkQ(x.min):'—',x.avg?fm(x.avg):'—',fm(val(x)),`<span class="ch ${sc}">${sl}</span>`,
    ro?`<button class="btn sm" data-a="stkHist" data-i="${esc(x.id)}">الحركة</button>`:`<button class="btn sm p" data-a="stkIn" data-i="${esc(x.id)}">استلام</button> <button class="btn sm" data-a="stkOut" data-i="${esc(x.id)}">صرف</button> <button class="btn sm" data-a="stkAdj" data-i="${esc(x.id)}">جرد</button> <button class="btn sm" data-a="stkHist" data-i="${esc(x.id)}">الحركة</button> <button class="btn sm" data-a="stkEdit" data-i="${esc(x.id)}">تعديل</button> <button class="btn sm dng" data-a="stkDel" data-i="${esc(x.id)}">حذف</button>`]}});
  const tv=r2(sum(L,val));
  S.pm={title:'المخزون',sub:L.length+' صنف — قيمة المخزون قبل الضريبة '+fm(tv),cols:cols.slice(0,8),rows:L.map(x=>({cells:[x.name,pname(x.pid),x.cat||'—',stkQ(stkQty(x))+' '+(x.unit||''),x.min||'—',x.avg?fm(x.avg):'—',fm(val(x)),stkSTL[stkSt(x)][0]]})),foot:['الإجمالي ('+L.length+')','','','','','',fm(tv),''],footSpan:0};
  return `<h1>المخزون</h1><p class="sub">قطع الغيار والمواد لكل مشروع بمخزونه الخاص. تُسجَّل الأسعار قبل الضريبة (الضريبة مستردة) ويُصرف الصنف على طلب الصيانة فتدخل تكلفته تلقائيًا في مصروفات الطلب وربحيته.</p>
<div class="bar">${ro?'':'<button class="btn p" data-a="stkNew">+ صنف جديد</button>'}${msel('sk.p',PL(),'كل المشاريع')}${msel('sk.c',cats.map(c=>[c,c]),'كل الفئات')}${msel('sk.s',[['out','نفد'],['low','تحت الحد'],['ok','متوفر']],'كل الحالات')}<input type="search" id="sk_q" placeholder="بحث: صنف، فئة، مورد" value="${esc(E.q)}">${pbtn('list')}</div>
<div class="kpis sm"><div class="kp static"><span>الأصناف</span><b>${all.length}</b></div><div class="kp static"><span>يلزم الشراء (تحت الحد / نفد)</span><b class="${all.some(x=>stkSt(x)!=='ok')?'l':''}">${all.filter(x=>stkSt(x)!=='ok').length}</b></div><div class="kp static"><span>قيمة المخزون (قبل الضريبة)</span><b>${fm(r2(sum(all,val)))}</b></div></div>
${rws.length?T(cols,rws,{foot:S.pm.foot}):'<p class="empty">لا توجد أصناف. اضغط «+ صنف جديد» وسجّل رصيدك الافتتاحي.</p>'}`;
}
function vStkMv(){
  const E=S.sm,sc=scopeSet(),q=E.q.toLowerCase(),itm=id=>STK().find(i=>i.id===id)||{name:'(محذوف)',unit:''};
  const all=STM().filter(m=>!sc||sc.has(m.pid)),L=all.filter(m=>MS(E.p,m.pid)&&AO(E.i,z=>m.item===z)&&AO(E.t,z=>m.type===z)&&(!E.df||m.date>=E.df)&&(!E.dt||m.date<=E.dt)&&(!q||txt(itm(m.item).name,m.ref,m.supplier,m.inv,m.note,m.reason,m.mtNo).includes(q))).sort((a,b)=>String(b.date).localeCompare(String(a.date))||String(b.created||'').localeCompare(String(a.created||'')));
  const ro=typeof mtRO==='function'&&mtRO(),cols=[{h:'التاريخ',k:'d'},{h:'المشروع',k:'t'},{h:'الصنف',k:'t'},{h:'النوع',k:'t'},{h:'الكمية',k:'n'},{h:'تكلفة الوحدة',k:'n'},{h:'القيمة',k:'n'},{h:'المرجع',k:'t'},{h:'',k:'ac'}];
  const ref=m=>m.type==='in'?[m.supplier,m.inv?'فاتورة '+m.inv:''].filter(Boolean).join(' — '):m.mtId?`<a href="#" data-a="mtOpen" data-i="${esc(m.mtId)}">طلب ${esc(m.mtNo||'')}</a>`:esc(m.reason||m.note||'');
  const refT=m=>m.type==='in'?[m.supplier,m.inv?'فاتورة '+m.inv:''].filter(Boolean).join(' — '):m.mtId?'طلب '+(m.mtNo||''):(m.reason||m.note||'');
  const rws=L.map(m=>{const i=itm(m.item),d=stkD(m);return{cells:[fs_(m.date),esc(pname(m.pid)),'<b>'+esc(i.name)+'</b>',`<span class="ch ${m.type==='in'?'ok':m.type==='out'?'warn':''}">${STK_TL[m.type]}</span>`,(d>0?'+':'')+stkQ(d)+' '+esc(i.unit||''),m.cost?fm(m.cost):'—',m.cost?fm(r2(Math.abs(d)*m.cost)):'—',ref(m),ro?'':`<button class="btn sm dng" data-a="stkMvDel" data-i="${esc(m.id)}">حذف</button>`]}});
  S.pm={title:'حركة المخزون',sub:L.length+' حركة',cols:cols.slice(0,8),rows:L.map(m=>{const i=itm(m.item),d=stkD(m);return{cells:[m.date,pname(m.pid),i.name,STK_TL[m.type],(d>0?'+':'')+stkQ(d),m.cost?fm(m.cost):'—',m.cost?fm(r2(Math.abs(d)*m.cost)):'—',refT(m)]}}),foot:['العدد: '+L.length,'','','','','','','']};
  const items=STK().filter(stkVis).map(i=>[i.id,pname(i.pid)+' — '+i.name]);
  return `<h1>حركة المخزون</h1><p class="sub">كل استلام وصرف وجرد. الصرف على طلب صيانة يظهر برقم الطلب.</p>
<div class="bar">${msel('sm.p',PL(),'كل المشاريع')}${msel('sm.i',items,'كل الأصناف')}${msel('sm.t',[['in','استلام'],['out','صرف'],['adj','جرد / تسوية']],'كل الأنواع')}<label class="mtdr">من <input type="date" id="sm_df" value="${esc(E.df)}"></label><label class="mtdr">إلى <input type="date" id="sm_dt" value="${esc(E.dt)}"></label><input type="search" id="sm_q" placeholder="بحث: صنف، فاتورة، طلب" value="${esc(E.q)}">${pbtn('list')}</div>
${rws.length?T(cols,rws,{foot:S.pm.foot}):'<p class="empty">لا توجد حركات.</p>'}`;
}
VF.stk=vStk;VF.stkmv=vStkMv;
document.addEventListener('input',e=>{const i=e.target.id;if(i==='sk_q'){S.sk.q=e.target.value;render()}else if(i==='sm_q'){S.sm.q=e.target.value;render()}});
document.addEventListener('change',e=>{const i=e.target.id;if(i==='sm_df'||i==='sm_dt'){S.sm[i==='sm_df'?'df':'dt']=e.target.value;render()}});
const stkBy=id=>STK().find(z=>z.id===id);
function stkAddMv(it,o){const m={id:'sm'+uid(),pid:it.pid,item:it.id,date:o.date||iso(TODAY),created:new Date().toISOString(),by:(S.cl&&S.cl.email)||'',...o};STM().push(m);return m}
function stkNewForm(id){
  const x=id?stkBy(id):null;
  formDlg({title:x?'تعديل الصنف':'صنف جديد',save:'حفظ',vals:x||{pid:MSV(S.sk.p)[0]||Object.keys(P())[0],unit:'حبة',date:iso(TODAY)},fields:[
    {k:'pid',l:'المشروع (مخزونه الخاص) *',t:'select',opts:Object.entries(P()).map(([k,p])=>[k,p.name])},{k:'name',l:'اسم الصنف *',ph:'مثال: لمبة LED 12 واط'},
    {k:'cat',l:'الفئة',dl:STK_CATS},{k:'unit',l:'وحدة القياس',dl:STK_UNITS},{k:'min',l:'الحد الأدنى للتنبيه (الكمية)',t:'number'},{k:'vendor',l:'المورد المعتاد'},
    ...(x?[]:[{k:'qty0',l:'الرصيد الافتتاحي (الكمية الحالية)',t:'number'},{k:'cost0',l:'تكلفة الوحدة قبل الضريبة (للرصيد الافتتاحي)',t:'number'},{k:'date',l:'تاريخ الرصيد',t:'date'}]),
    {k:'note',l:'ملاحظات',t:'area',full:1}],
    onSave:o=>{if(!nm(o.name))return 'اكتب اسم الصنف';if(!o.pid)return 'اختر المشروع';
      if(!x&&STK().some(z=>z.pid===o.pid&&!z.off&&nm(z.name)===nm(o.name)))return 'هذا الصنف موجود في مخزون هذا المشروع';
      if(!x&&+o.qty0>0&&!(+o.cost0>=0))return 'أدخل تكلفة الوحدة';
      const r=x||{id:'sk'+uid(),created:iso(TODAY),avg:0};Object.assign(r,{pid:o.pid,name:nm(o.name),cat:nm(o.cat),unit:nm(o.unit)||'حبة',min:+o.min||0,vendor:nm(o.vendor),note:o.note||''});
      if(!x){STK().push(r);if(+o.qty0>0){r.avg=+o.cost0||0;stkAddMv(r,{type:'in',qty:+o.qty0,cost:+o.cost0||0,date:o.date,reason:'رصيد افتتاحي'})}}
      persist();render();toast('تم حفظ الصنف')}});
}
function stkInForm(id){
  const it=stkBy(id);if(!it)return;
  formDlg({title:'استلام — '+it.name+' ('+pname(it.pid)+')',save:'تسجيل الاستلام',vals:{date:iso(TODAY),supplier:it.vendor||''},fields:[
    {t:'info',html:'الكمية الحالية: <b>'+stkQ(stkQty(it))+' '+esc(it.unit||'')+'</b>'+(it.avg?' — متوسط التكلفة: <b>'+fm(it.avg)+'</b>':'')},
    {k:'date',l:'تاريخ الاستلام *',t:'date'},{k:'qty',l:'الكمية المستلمة *',t:'number'},{k:'cost',l:'سعر الوحدة قبل الضريبة *',t:'number'},{k:'supplier',l:'المورد'},{k:'inv',l:'رقم الفاتورة'},
    {...attF(),l:'المرفقات (صورة الفاتورة)'},{k:'note',l:'ملاحظات',t:'area',full:1}],
    onSave:o=>{if(!o.date)return 'أدخل التاريخ';if(!(+o.qty>0))return 'أدخل الكمية';if(!(+o.cost>=0)||o.cost==='')return 'أدخل سعر الوحدة قبل الضريبة';
      if(attReq()&&!(o.files||[]).length)return 'المرفقات إلزامية: أرفق صورة الفاتورة';
      const q0=Math.max(0,stkQty(it));it.avg=r2((q0*(+it.avg||0)+(+o.qty)*(+o.cost))/(q0+(+o.qty)));if(!it.vendor&&nm(o.supplier))it.vendor=nm(o.supplier);
      stkAddMv(it,{type:'in',qty:+o.qty,cost:+o.cost,date:o.date,supplier:nm(o.supplier),inv:nm(o.inv),note:o.note||'',files:o.files||[]});persist();render();toast('تم استلام '+stkQ(o.qty)+' '+(it.unit||'')+' من '+it.name)}});
}
function stkOutForm(id,mtId){
  const mt=mtId?mtById(mtId):null,pid=mt?mt.pid:(id&&stkBy(id)?stkBy(id).pid:null),it0=id?stkBy(id):null;
  const items=STK().filter(z=>!z.off&&stkVis(z)&&(!pid||z.pid===pid)&&stkQty(z)>0);
  if(!items.length)return toast(mt?'لا توجد أصناف متوفرة في مخزون مشروع هذا الطلب':'لا توجد كمية متوفرة للصرف');
  const reqs=MT().filter(r=>(!pid||r.pid===pid)&&!['done','cancel'].includes(r.status));
  formDlg({title:mt?'صرف من المخزون على طلب '+mt.no:'صرف من المخزون',save:'تسجيل الصرف',vals:{item:(it0&&items.includes(it0)?it0:items[0]).id,date:iso(TODAY),req:mtId||''},fields:[
    {k:'item',l:'الصنف *',t:'select',opts:items.map(z=>[z.id,(mt?'':pname(z.pid)+' — ')+z.name+' (المتوفر '+stkQ(stkQty(z))+' '+(z.unit||'')+')'])},{k:'qty',l:'الكمية *',t:'number'},{k:'date',l:'تاريخ الصرف',t:'date'},
    ...(mt?[]:[{k:'req',l:'على طلب صيانة',t:'select',opts:[['','— استهلاك عام (بدون طلب) —'],...reqs.map(r=>[r.id,'طلب '+r.no+' — '+r.unit+' — '+(r.cat||mtKindL(r))+' — '+pname(r.pid)])]},{k:'reason',l:'السبب (عند الاستهلاك العام)'}]),
    {k:'note',l:'ملاحظات',t:'area',full:1}],
    onSave:o=>{const it=stkBy(o.item);if(!it)return 'اختر الصنف';const q=+o.qty;if(!(q>0))return 'أدخل الكمية';if(q>stkQty(it)+1e-9)return 'الكمية المطلوبة أكبر من المتوفر ('+stkQ(stkQty(it))+' '+(it.unit||'')+')';
      const rid=mtId||o.req,x=rid?mtById(rid):null;if(!x&&!nm(o.reason)&&!mtId)return 'اختر طلب الصيانة أو اكتب سبب الاستهلاك';
      const m=stkAddMv(it,{type:'out',qty:q,cost:+it.avg||0,date:o.date,mtId:x?x.id:'',mtNo:x?x.no:'',reason:nm(o.reason),note:o.note||''});
      if(x){const e={id:'e'+uid(),date:m.date,cat:'مواد من المخزون',desc:it.name+' × '+stkQ(q)+' '+(it.unit||''),supplier:'المخزون — '+pname(it.pid),inv:'',total:r2(q*(+it.avg||0)),vatRec:'0',files:[],stk:m.id};(x.exp=x.exp||[]).push(e);x.expOk=false;mtLog(x,'صُرف من المخزون: '+e.desc+' — '+fm(e.total))}
      persist();render();if(x&&$('#stm').open&&S.mtId===x.id)mtDlg(x.id);toast('تم صرف '+stkQ(q)+' '+(it.unit||'')+' من '+it.name+(x?' على الطلب '+x.no:''))}});
}
function stkAdjForm(id){
  const it=stkBy(id);if(!it)return;const cur=stkQty(it);
  formDlg({title:'جرد — '+it.name,save:'حفظ الجرد',vals:{qty:cur,date:iso(TODAY),reason:'جرد'},fields:[{t:'info',html:'الكمية في النظام: <b>'+stkQ(cur)+' '+esc(it.unit||'')+'</b> — أدخل الكمية الفعلية الموجودة.'},
    {k:'qty',l:'الكمية الفعلية *',t:'number'},{k:'date',l:'تاريخ الجرد',t:'date'},{k:'reason',l:'سبب الفرق',t:'select',opts:['جرد','تالف','فقد','تصحيح خطأ إدخال'].map(z=>[z,z])},{k:'note',l:'ملاحظات',t:'area',full:1}],
    onSave:o=>{if(o.qty===''||!(+o.qty>=0))return 'أدخل الكمية الفعلية';const d=r2(+o.qty-cur);if(!d)return 'لا يوجد فرق عن كمية النظام';
      stkAddMv(it,{type:'adj',qty:d,cost:+it.avg||0,date:o.date,reason:o.reason,note:o.note||''});persist();render();toast('تم تسجيل الفرق '+(d>0?'+':'')+stkQ(d))}});
}
Object.assign(act,{stkNew:()=>stkNewForm(),stkEdit:b=>stkNewForm(b.dataset.i),stkIn:b=>stkInForm(b.dataset.i),stkOut:b=>stkOutForm(b.dataset.i),stkAdj:b=>stkAdjForm(b.dataset.i),
  stkOutMt:b=>stkOutForm(null,b.dataset.i),stkHist:b=>{S.sm=Object.assign({p:'',i:'',t:'',q:'',df:'',dt:''},{i:[b.dataset.i]});go('stkmv')},
  stkDel:b=>arm(b,()=>{const it=stkBy(b.dataset.i);if(!it)return;if(STM().some(m=>m.item===it.id)){it.off=true;toast('للصنف حركات؛ أُوقف بدل الحذف (يبقى في سجل الحركة)')}else S.db.stk=STK().filter(z=>z.id!==it.id);persist();render()}),
  stkMvDel:b=>arm(b,()=>{const m=STM().find(z=>z.id===b.dataset.i);if(!m)return;const it=stkBy(m.item),after=(it?stkQty(it):0)-stkD(m);if(it&&after<-1e-9)return toast('لا يمكن حذف الحركة: ستصبح الكمية سالبة');
    if(m.mtId){const x=mtById(m.mtId);if(x){x.exp=(x.exp||[]).filter(e=>e.stk!==m.id);mtLog(x,'أُلغي صرف مخزون: '+(it?it.name:''))}}
    S.db.stkm=STM().filter(z=>z.id!==m.id);persist();render();toast('حُذفت الحركة')})});
