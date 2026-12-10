'use strict';
/* الصيانة الدورية (تشيك ليست): بنود دورية لكل مشروع بموعد قادم وتنبيه، وتُنفَّذ عبر طلب «صيانة مجانية» */
const PM_=()=>S.db.pmp=S.db.pmp||[];
const PM_TPL=[
 ['خزانات المياه (تنظيف وتعقيم)','خزانات المياه',6,'m',['تفريغ الخزان','غسيل وتنظيف القاع والجدران','تعقيم الخزان','فحص التسريب والعوامات والمواسير','إعادة التعبئة وتشغيل المضخات']],
 ['المواقف (نظافة وغسيل)','المواقف',1,'m',['كنس وإزالة المخلفات','غسيل الأرضيات','فحص تصريف المياه','نظافة الخطوط والعلامات']],
 ['المضخات (فحص وتشحيم)','غرفة المضخات',3,'m',['فحص الضغط والتشغيل','فحص التسريب والأصوات','تشحيم وتنظيف','تجربة التشغيل الاحتياطي']],
 ['بيارات الصرف (شفط وفحص)','البيارات',3,'m',['شفط البيارة','فحص الأغطية والمواسير','فحص مضخة الصرف','تنظيف المناهل']],
 ['المداخل والممرات والسلالم (نظافة)','المناطق المشتركة',7,'d',['كنس وغسيل','تنظيف الزجاج والأبواب','إفراغ سلال المهملات']],
 ['الحدائق والمسطحات الخضراء','الحدائق',14,'d',['ري وتقليم','فحص شبكة الري','إزالة المخلفات النباتية']],
 ['المسابح (تنظيف وفحص)','المسبح',7,'d',['تنظيف الشوائب والقاع','فحص الكلور والفلاتر','فحص المضخات']],
 ['إنارة المواقف والممرات (فحص)','الإنارة',1,'m',['فحص الإنارة وتبديل التالف','فحص اللوحات والمفاتيح','فحص الإنارة الخارجية']],
 ['التكييف المركزي / التبريد (تنظيف)','التكييف المركزي',3,'m',['تنظيف الفلاتر','فحص الضغط والتسريب','فحص الموتورات']],
 ['تنظيف الواجهات والزجاج','الواجهات',3,'m',['غسيل الواجهات الخارجية','تنظيف الزجاج','فحص التشققات']],
 ['مكافحة الحشرات (رش دوري)','المبنى والمرافق',3,'m',['رش المناطق المشتركة','فحص نقاط الدخول','إشعار السكان بالموعد']]];
const PM_UL={d:'يوم',m:'شهر'};
const pmAdd=(iso_,n,u)=>{const [y,m,d]=String(iso_).slice(0,10).split('-').map(Number);const t=u==='m'?new Date(Date.UTC(y,m-1+n,d)):new Date(Date.UTC(y,m-1,d+n));return t.toISOString().slice(0,10)};
const pmLast=it=>[it.last,...MT().filter(r=>r.pmId===it.id&&r.status==='done'&&r.done).map(r=>r.done)].filter(Boolean).sort().pop()||'';
const pmOpenReq=it=>MT().find(r=>r.pmId===it.id&&!['done','cancel'].includes(r.status));
const pmNext=it=>{const l=pmLast(it);return l?pmAdd(l,+it.n||1,it.u||'m'):(it.start||it.created||iso(TODAY))};
const pmDays=it=>Math.round((new Date(pmNext(it)+'T00:00:00Z')-new Date(iso(TODAY)+'T00:00:00Z'))/864e5);
function pmState(it){if(it.off)return{k:'off',l:'موقوف',c:''};const d=pmDays(it),o=pmOpenReq(it);
  if(o)return{k:'open',l:'طلب مفتوح #'+o.no,c:'warn',d};if(d<0)return{k:'late',l:'متأخر '+(-d)+' يوم',c:'late',d};if(d<=(+it.lead||14))return{k:'soon',l:d===0?'اليوم':'بعد '+d+' يوم',c:'warn',d};return{k:'ok',l:'سليم — بعد '+d+' يوم',c:'ok',d}}
const pmDue=()=>PM_().filter(it=>['late','soon'].includes(pmState(it).k)&&(()=>{const sc=scopeSet();return !sc||sc.has(it.pid)})());
Object.assign(S,{pm2:{p:'',s:'',q:''}});
function vPmplan(){
  const E=S.pm2,sc=scopeSet(),q=E.q.toLowerCase(),ro=typeof mtRO==='function'&&mtRO();
  const all=PM_().filter(x=>!sc||sc.has(x.pid)),L=all.filter(x=>MS(E.p,x.pid)&&AO(E.s,z=>pmState(x).k===z)&&(!q||txt(x.name,x.place,x.vendor,pname(x.pid)).includes(q))).sort((a,b)=>pmNext(a).localeCompare(pmNext(b)));
  const cnt=k=>all.filter(x=>pmState(x).k===k).length,cols=[{h:'البند',k:'t'},{h:'المشروع',k:'t'},{h:'الموقع',k:'t'},{h:'الدورية',k:'t'},{h:'آخر تنفيذ',k:'d'},{h:'الموعد القادم',k:'d'},{h:'الحالة',k:'t'},{h:'',k:'ac'}];
  const rws=L.map(x=>{const s=pmState(x),l=pmLast(x),n=(x.chk||[]).length;return{cells:['<b>'+esc(x.name)+'</b>'+(n?'<br><small>'+n+' بنود في القائمة</small>':''),esc(pname(x.pid)),esc(x.place||'—'),'كل '+(+x.n||1)+' '+PM_UL[x.u||'m'],l?fs_(l):'<span class="ch">لم تُنفَّذ</span>',fs_(pmNext(x)),`<span class="ch ${s.c}">${s.l}</span>`,
    ro?'':`${s.k==='open'?`<button class="btn sm p" data-a="mtOpen" data-i="${pmOpenReq(x).id}">فتح الطلب</button>`:`<button class="btn sm p" data-a="pmReq" data-i="${esc(x.id)}">إنشاء طلب</button>`} <button class="btn sm" data-a="pmDone" data-i="${esc(x.id)}">تم التنفيذ</button> <button class="btn sm" data-a="pmEdit" data-i="${esc(x.id)}">تعديل</button> <button class="btn sm dng" data-a="pmDel" data-i="${esc(x.id)}">حذف</button>`]}});
  S.pm={title:'خطة الصيانة الدورية',sub:L.length+' بند',cols:cols.slice(0,7),rows:L.map(x=>({cells:[x.name,pname(x.pid),x.place||'—','كل '+(+x.n||1)+' '+PM_UL[x.u||'m'],pmLast(x)||'—',pmNext(x),pmState(x).l]})),foot:['العدد: '+L.length,'','','','','','']};
  return `<h1>الصيانة الدورية</h1><p class="sub">قائمة بنود الصيانة والنظافة الدورية لمناطق الخدمات (الخزانات والمواقف والمضخات وغيرها). لكل بند دورية وموعد قادم يُحسب من آخر تنفيذ، وعند الاستحقاق تنشئ له طلب «صيانة مجانية» بقائمة متابعة (تشيك ليست) يتابعها العامل، وبإقفال الطلب يتحدّث الموعد القادم تلقائيًا.</p>
<div class="bar">${ro?'':'<button class="btn p" data-a="pmNew">+ بند جديد</button><button class="btn" data-a="pmTpl">إضافة من القائمة الجاهزة</button>'}${msel('pm2.p',PL(),'كل المشاريع')}${msel('pm2.s',[['late','متأخر'],['soon','قريب'],['open','طلب مفتوح'],['ok','سليم'],['off','موقوف']],'كل الحالات')}<input type="search" id="pm_q" placeholder="بحث: بند، موقع، جهة" value="${esc(E.q)}">${pbtn('list')}</div>
<div class="kpis sm"><div class="kp static"><span>البنود</span><b>${all.length}</b></div><div class="kp static"><span>متأخرة</span><b class="${cnt('late')?'l':''}">${cnt('late')}</b></div><div class="kp static"><span>قريبة الاستحقاق</span><b>${cnt('soon')}</b></div><div class="kp static"><span>طلبات مفتوحة</span><b>${cnt('open')}</b></div></div>
${rws.length?T(cols,rws,{foot:S.pm.foot}):'<p class="empty">لا توجد بنود. اضغط «إضافة من القائمة الجاهزة» لإضافة الخزانات والمواقف والمضخات وغيرها دفعة واحدة.</p>'}`;
}
VF.pmplan=vPmplan;
document.addEventListener('input',e=>{if(e.target.id==='pm_q'){S.pm2.q=e.target.value;render()}});
function pmForm(id,pre){
  const x=id?PM_().find(z=>z.id===id):null,v=x?{...x,auto:(x.auto===0||x.auto==='0')?'0':'1',chkT:(x.chk||[]).join('\n')}:{pid:MSV(S.pm2.p)[0]||Object.keys(P())[0],n:3,u:'m',lead:14,auto:'1',...(pre||{}),chkT:((pre&&pre.chk)||[]).join('\n')};
  formDlg({title:x?'تعديل بند دوري':'بند صيانة دورية جديد',save:'حفظ البند',vals:v,fields:[
    {k:'pid',l:'المشروع',t:'select',opts:Object.entries(P()).map(([k,p])=>[k,p.name])},{k:'name',l:'اسم البند *',ph:'مثال: خزانات المياه',dl:PM_TPL.map(t=>t[0])},
    {k:'place',l:'الموقع / المنطقة',ph:'مثال: غرفة المضخات، الخزان العلوي'},{k:'vendor',l:'الجهة المنفذة (اختياري)'},
    {k:'n',l:'كل كم *',t:'number'},{k:'u',l:'الوحدة',t:'select',opts:[['d','يوم'],['m','شهر']]},
    {k:'last',l:'آخر تنفيذ سابق (إن وُجد)',t:'date'},{k:'start',l:'أول موعد (إن لم تُنفَّذ سابقًا)',t:'date'},{k:'lead',l:'التنبيه قبل الموعد بـ (أيام)',t:'number'},
    {k:'auto',l:'إنشاء طلب الصيانة تلقائيًا عند حلول الموعد',t:'select',opts:[['1','نعم — يُفتح طلب مجاني جاهز للعامل'],['0','لا — تنبيه فقط']]},{k:'chkT',l:'قائمة المتابعة (تشيك ليست) — بند في كل سطر',t:'area',full:1},
    ...(x?[{k:'off',l:'الحالة',t:'select',opts:[['','نشط'],['1','موقوف']]}]:[])],
    onSave:o=>{if(!nm(o.name))return 'اكتب اسم البند';if(!(+o.n>0))return 'أدخل الدورية (رقم أكبر من صفر)';
      const r=x||{id:'pm'+uid(),created:iso(TODAY)};Object.assign(r,{pid:o.pid,name:nm(o.name),place:nm(o.place),vendor:nm(o.vendor),n:+o.n,u:o.u||'m',last:o.last||'',start:o.start||'',lead:+o.lead||14,chk:String(o.chkT||'').split('\n').map(s=>s.trim()).filter(Boolean),off:x?(o.off||''):'',auto:o.auto==='0'?0:1});
      if(!x)PM_().push(r);persist();render();toast('تم حفظ البند')}});
}
function pmTplDlg(){
  const pids=Object.entries(P());
  $('#frm').innerHTML=`<div class="dh"><h2>إضافة بنود دورية من القائمة الجاهزة</h2><button class="x" data-a="fclose" aria-label="إغلاق">✕</button></div><div class="fg"><label class="full">المشروع<select id="pt_p">${pids.map(([k,p])=>`<option value="${esc(k)}"${k===MSV(S.pm2.p)[0]?' selected':''}>${esc(p.name)}</option>`).join('')}</select></label>
<div class="full"><p class="sub">اختر البنود المناسبة لهذا المشروع (يمكن تعديل الدورية والقائمة بعد الإضافة):</p>${PM_TPL.map((t,i)=>`<label class="chk" style="display:flex;gap:8px;align-items:center;padding:4px 0"><input type="checkbox" class="pt_c" value="${i}" checked> <span><b>${esc(t[0])}</b> — كل ${t[2]} ${PM_UL[t[3]]}</span></label>`).join('')}</div></div>
<div class="ft"><button class="btn p" id="pt_ok">إضافة المحدد</button><button class="btn" data-a="fclose">إلغاء</button></div>`;
  if(!$('#frm').open)$('#frm').showModal();
  document.getElementById('pt_ok').onclick=()=>{const pid=document.getElementById('pt_p').value;let n=0;document.querySelectorAll('.pt_c:checked').forEach(c=>{const t=PM_TPL[+c.value];if(PM_().some(z=>z.pid===pid&&z.name===t[0]))return;PM_().push({id:'pm'+uid(),pid,name:t[0],place:t[1],n:t[2],u:t[3],lead:14,chk:[...t[4]],created:iso(TODAY),start:iso(TODAY)});n++});persist();$('#frm').close();render();toast(n?'أُضيف '+n+' بند':'البنود المحددة موجودة مسبقًا')};
}
function pmMakeReq(it,openIt,quiet){
  const r={id:'m'+uid(),no:(S.db.settings.nextMaint||1),notes:[],pays:[],created:iso(TODAY),pid:it.pid,unit:it.place||'منطقة الخدمات',kind:'free',cat:it.name,prio:'normal',req:'mgmt',date:iso(TODAY),sched:pmNext(it),desc:it.name+(it.place?' — '+it.place:'')+' (صيانة دورية)',payer:'free',cost:0,due:'',status:'new',vendor:it.vendor||'',vphone:'',owner:'',tenant:'',pmId:it.id,chk:(it.chk||[]).map(t=>({t,done:false}))};
  S.db.settings.nextMaint=r.no+1;MT().unshift(r);mtLog(r,quiet?'أُنشئ تلقائيًا عند حلول موعد الصيانة الدورية':'أُنشئ من خطة الصيانة الدورية');persist();if(quiet)return r;S.mtId=r.id;render();if(openIt)mtDlg(r.id);return r}
function pmChkHtml(x){const c=x.chk||[];if(!c.length)return '';const d=c.filter(i=>i.done).length,ro=typeof mtRO==='function'&&mtRO();
  return `<h3>قائمة المتابعة (تشيك ليست) <small>${d} من ${c.length}</small></h3><ul class="pmchk">${c.map((i,n)=>`<li><label><input type="checkbox" data-a="mtChk" data-i="${x.id}" data-n="${n}" ${i.done?'checked':''} ${ro?'disabled':''}> <span${i.done?' class="dn"':''}>${esc(i.t)}</span></label>${i.done&&i.at?` <small>${esc(i.at)}${i.by?' — '+esc(i.by):''}</small>`:''}</li>`).join('')}</ul>`}
Object.assign(act,{pmNew:()=>pmForm(),pmEdit:b=>pmForm(b.dataset.i),pmTpl:()=>pmTplDlg(),
  pmReq:b=>{const it=PM_().find(z=>z.id===b.dataset.i);if(it){go('maint');pmMakeReq(it,true)}},
  pmDone:b=>{const it=PM_().find(z=>z.id===b.dataset.i);if(!it)return;formDlg({title:'تسجيل تنفيذ — '+it.name,save:'حفظ',vals:{date:iso(TODAY)},fields:[{k:'date',l:'تاريخ التنفيذ',t:'date'}],onSave:o=>{if(!o.date)return 'أدخل التاريخ';it.last=o.date;persist();render();toast('الموعد القادم: '+pmNext(it))}})},
  pmDel:b=>arm(b,()=>{S.db.pmp=PM_().filter(z=>z.id!==b.dataset.i);persist();render()}),
  mtChk:b=>{const x=mtById(b.dataset.i),i=(x&&x.chk||[])[+b.dataset.n];if(!i)return;i.done=!i.done;i.at=i.done?iso(TODAY):'';i.by=i.done?(S.cl&&S.cl.email)||'':'';mtLog(x,(i.done?'أُنجز: ':'أُلغي إنجاز: ')+i.t);mtRefresh()}});

/* إنشاء طلبات الصيانة الدورية تلقائيًا عند حلول الموعد (مرة واحدة لكل موعد، ولا يُكرَّر إن وُجد طلب مفتوح) */
function pmAuto(){
  try{if(!S.db||!S.db.pmp||(typeof mtRO==='function'&&mtRO())||(S.cl&&S.cl.ro))return 0;
    const td=iso(TODAY),sc=scopeSet();let n=0;
    for(const it of PM_()){if(it.off||it.auto===0||it.auto==='0'||(sc&&!sc.has(it.pid))||pmOpenReq(it))continue;
      const nx=pmNext(it);if(nx>td||it.autoFor===nx)continue;
      it.autoFor=nx;pmMakeReq(it,false,true);n++}
    if(n){render();toast('أُنشئ '+n+' طلب صيانة دورية تلقائيًا لحلول موعدها')}return n}catch(e){return 0}
}
setTimeout(pmAuto,4000);setInterval(pmAuto,5*60*1000);
