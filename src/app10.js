/* الرسوم والخدمات: رسوم خدمات ومياه سنوية على الملاك أو المستأجرين — مبلغ ومسدد ومتبقٍ وتأخر */
const SV=()=>S.db.svc||(S.db.svc=[]);
const SV_PARTY=[['owner','المالك'],['tenant','المستأجر']];
const SV_PAYEE=[['company','شركة كثيب'],['union','اتحاد الملاك']];
const SV_TYPES=['رسوم خدمات','رسوم مياه'];
const svTypesOf=d=>[...new Set([SV_DOM[d].type,...SV().filter(x=>svIn(x,d)).map(x=>x.type)])];
const SV_CO_UNIT='كامل المشروع';
function svCoMap(){const st=S.db.settings;if(!st.svcCo){st.svcCo={};if(!st.svcCoSeen){for(const[pid,p]of Object.entries(P()))if(/(129|132|134)/.test(p.name))st.svcCo[pid]={on:true,co:'شركة السليمان العقارية'};if(Object.keys(st.svcCo).length)st.svcCoSeen=1}}return st.svcCo}
function svCoOf(pid){const m=svCoMap()[pid];return m&&m.on?(m.co||'الشركة المالكة'):null}
const SV_PL=Object.fromEntries(SV_PARTY),SV_YL=Object.fromEntries(SV_PAYEE);
Object.assign(S,{sv:{p:'',t:'',s:'',y:'',w:'',e:'',q:'',k:'',vw:'sum'},wt:{p:'',t:'',s:'',y:'',w:'',e:'',q:'',k:'',vw:'sum'}});
/* قسمان منفصلان: رسوم الخدمات ورسوم المياه — لكلٍّ فلاتره وإدخاله وتقاريره */
const SV_DOM={svc:{k:'svc',pf:'sv',l:'رسوم الخدمات',one:'رسم خدمات',type:'رسوم خدمات',view:'svc'},wat:{k:'wat',pf:'wt',l:'رسوم المياه',one:'رسم مياه',type:'رسوم مياه',view:'wat'}};
const svRO=()=>!!(S.cl&&S.cl.on&&S.cl.ro);
const svDom=x=>/مياه|ماء/.test(x.type||'')?'wat':'svc';
const svIn=(x,d)=>svDom(x)===d;
const SV_PER=['سنوي','نصف سنوي','ربع سنوي','شهري'];
const svLab=x=>(x.type||'')+(x.lump?' — متأخرات سابقة':'')+(x.per&&x.per!=='سنوي'?' — '+x.per+(x.pno?' '+x.pno:''):'');
const svSame=(x,o)=>x.pid===o.pid&&normU(x.unit)===normU(o.unit)&&x.type===o.type&&String(x.year)===String(o.year)&&x.party===o.party&&(x.per||'سنوي')===(o.per||'سنوي')&&String(x.pno||'')===String(o.pno||'');
const svVat=()=>+S.db.settings.vat||0;
const svTot=b=>r2((+b||0)*(1+svVat()/100));
const svPaid=x=>r2((x.pays||[]).reduce((a,p)=>a+(+p.amount||0),0));
const svAdj=x=>r2((x.adj||[]).reduce((a,p)=>a+(+p.amount||0),0));
const svRem=x=>Math.max(0,r2((+x.total||0)-svPaid(x)-svAdj(x)));
const svUnion=x=>r2((x.pays||[]).filter(p=>p.via==='union'&&!p.conf).reduce((a,p)=>a+(+p.amount||0),0));
const svRecv=x=>Math.max(0,r2(svPaid(x)-svUnion(x)));
const svLate=x=>svRem(x)>0.005&&x.due&&pd(x.due)<TODAY;
const svCarry=x=>svRem(x)>0.005&&+x.year<+iso(TODAY).slice(0,4);
const svById=id=>SV().find(x=>x.id===id);
const svSt=x=>svRem(x)<=0.005?(svUnion(x)>0.005?'محصَّل عبر الاتحاد':'مسدد'):svLate(x)?'متأخر':svPaid(x)>0?'سداد جزئي':'مستحق';
const svCls=x=>({'مسدد':'ok','محصَّل عبر الاتحاد':'warn','متأخر':'late','سداد جزئي':'warn','مستحق':''}[svSt(x)]);
const svLog=(x,t)=>{(x.log=x.log||[]).push({at:mtTime(),text:t})};
const svTen=(pid,unit)=>{const c=mtCtx(pid,unit);return c.hasAct?c.tenant:''};
/* الوحدة غير المباعة (بلا مالك أو باسم الشركة المالكة): لا تُحمَّل رسوم مياه — تبدأ بعد البيع للمالك الجديد */
const watUnsold=o=>{const n=String(o||'').replace(/ة/g,'ه').trim();return !n||/شركه?\s*السليمان\s*العقار/.test(n)};
function svPartyName(pid,unit,party){const c=mtCtx(pid,unit);return party==='tenant'?(c.hasAct?c.tenant:''):c.owner}
function svDefs(){const d=S.db.settings.svcDef=S.db.settings.svcDef||{};return d}
function svIssueDlg(dom){
  dom=dom||'svc';const DM=SV_DOM[dom],E0=S[DM.pf];
  const pids=Object.keys(P());if(!pids.length){toast('أضف مشروعًا أولًا');return}
  const yr=Math.max(+iso(TODAY).slice(0,4),typeof svCur==='function'?svCur():0),st={rows:[]};
  formDlg({title:dom==='wat'?'إصدار رسوم المياه لمشروع':'إصدار رسوم الخدمات لمشروع',save:'إصدار الرسوم',vals:{pid:MSV(E0.p)[0]||pids[0],type:DM.type,year:String(yr),party:'owner',per:'سنوي',pno:'',due:yr+'-01-01',payee:'company',all:''},fields:[
    {k:'pid',l:'المشروع',t:'select',opts:pids.map(k=>[k,P()[k].name])},{k:'type',l:'نوع الرسم',dl:svTypesOf(dom)},
    {k:'year',l:'السنة',t:'number'},{k:'party',l:'على',t:'select',opts:SV_PARTY},...(dom==='wat'?[{k:'per',l:'الفترة',t:'select',opts:SV_PER.map(x=>[x,x])},{k:'pno',l:'رقم الفترة (مثل 2 للربع الثاني) — اختياري',t:'number'}]:[]),
    {k:'due',l:'تاريخ الاستحقاق',t:'date'},{k:'payee',l:'تُدفع إلى',t:'select',opts:SV_PAYEE},
    {k:'all',l:'مبلغ موحد لكل الوحدات (قبل الضريبة) — يملأ الجدول أدناه',t:'number',full:1},
    {t:'info',k:'rows',html:'<div id="sv_rows"></div>'}],
    onSave:o=>{
      if(!o.type)return 'أدخل نوع الرسم';if(dom==='wat'&&!/مياه|ماء/.test(o.type))return 'نوع رسوم المياه يجب أن يحتوي «مياه»';if(dom==='svc'&&/مياه|ماء/.test(o.type))return 'رسوم المياه لها قسمها الخاص «رسوم المياه»';if(!/^\d{4}$/.test(o.year))return 'السنة غير صحيحة';if(!o.due)return 'أدخل تاريخ الاستحقاق';
      const rows=[...document.querySelectorAll('#sv_rows .svr')].filter(r=>r.querySelector('.svc').checked).map(r=>({unit:r.dataset.u,name:r.dataset.n,base:+r.querySelector('.sva').value}));
      if(!rows.length)return 'حدّد وحدة واحدة على الأقل';if(rows.some(r=>!(r.base>0)))return 'أدخل مبلغًا لكل وحدة محددة';
      let n=0,skip=0;const qs=document.getElementById('sv_sch')&&document.getElementById('sv_sch').value==='q'&&rows.length===1&&rows[0].unit===SV_CO_UNIT;
      if(qs){const r0=rows[0],each=r2(r0.base/4),dts=['01-01','04-01','07-01','10-01'];
        for(let i=0;i<4;i++){const base=i===3?r2(r0.base-each*3):each,oo={pid:o.pid,unit:r0.unit,type:o.type,year:o.year,party:'owner',per:'ربع سنوي',pno:String(i+1)};
          if(SV().some(x=>svSame(x,oo))){skip++;continue}
          const no=S.db.settings.nextSvc||1;S.db.settings.nextSvc=no+1;
          SV().push({id:'s'+uid(),no,pid:o.pid,unit:r0.unit,type:o.type,year:+o.year,party:'owner',per:'ربع سنوي',pno:String(i+1),name:r0.name,base,vat:svVat(),total:svTot(base),payee:o.payee,due:o.year+'-'+dts[i],pays:[],log:[{at:mtTime(),text:'تم إصدار الرسم (قسط ربع سنوي '+(i+1)+'/4)'}],created:iso(TODAY)});n++}
        rows.length=0}
      for(const r of rows){
        if(SV().some(x=>svSame(x,{pid:o.pid,unit:r.unit,type:o.type,year:o.year,party:o.party,per:dom==='wat'?o.per:'',pno:dom==='wat'?o.pno:''}))){skip++;continue}
        const no=S.db.settings.nextSvc||1;S.db.settings.nextSvc=no+1;
        SV().push({id:'s'+uid(),no,pid:o.pid,unit:r.unit,type:o.type,year:+o.year,party:o.party,...(dom==='wat'&&o.per&&o.per!=='سنوي'?{per:o.per,pno:o.pno||''}:{}),name:r.name,base:r.base,vat:svVat(),total:svTot(r.base),payee:o.payee,due:o.due,pays:[],log:[{at:mtTime(),text:'تم إصدار الرسم'}],created:iso(TODAY)});n++}
      if(o.all)svDefs()[o.pid+'|'+o.type]=+o.all;
      persist();render();toast('تم إصدار '+n+' رسم'+(skip?' وتخطي '+skip+' مكرر':''))}});
  const g=i=>document.getElementById('ff_'+i);
  const build=()=>{
    const pid=g('pid').value,party=g('party').value,type=g('type').value.trim(),def=svDefs()[pid+'|'+type]||'';
    const co=dom==='svc'?svCoOf(pid):null;
    if(co){g('party').value='owner';document.getElementById('sv_rows').innerHTML=`<div class="tw"><table><thead><tr><th></th><th>البند</th><th>المالك</th><th>المبلغ قبل الضريبة</th></tr></thead><tbody><tr class="svr" data-u="${esc(SV_CO_UNIT)}" data-n="${esc(co)}"><td><input type="checkbox" class="svc" checked></td><td><b>${esc(SV_CO_UNIT)}</b></td><td>${esc(co)}</td><td><input type="number" step="0.01" class="sva" value="${def}" style="width:140px"></td></tr><tr><td></td><td colspan="3">نظام الدفع: <select id="sv_sch"><option value="">دفعة واحدة (سنوي)</option><option value="q">أرباع متساوية (1/1 · 1/4 · 1/7 · 1/10)</option></select> <small id="sv_schn"></small></td></tr></tbody></table></div><p class="sub">المبلغ أعلاه هو إجمالي العام (قبل الضريبة) ويُقسَّم على 4 أقساط متساوية عند اختيار الأرباع. هذا المشروع مُعدّ «على الشركة المالكة»: يُصدر رسم واحد باسمها للمشروع كاملًا (تُضاف الضريبة ${svVat()}% تلقائيًا).</p>`;return}
    const us=mtUnits(pid).filter(u=>!(typeof feeExempt==='function'&&feeExempt(pid,u,mtCtx(pid,u).owner))&&!(dom==='wat'&&watUnsold(mtCtx(pid,u).owner))).map(u=>({u,n:svPartyName(pid,u,party)})).filter(o=>party==='owner'?true:o.n);
    document.getElementById('sv_rows').innerHTML=us.length?`<div class="tw"><table><thead><tr><th></th><th>الوحدة</th><th>${party==='owner'?'المالك':'المستأجر'}</th><th>المبلغ قبل الضريبة</th></tr></thead><tbody>${us.map(o=>`<tr class="svr" data-u="${esc(o.u)}" data-n="${esc(o.n)}"><td><input type="checkbox" class="svc" checked></td><td><b>${esc(o.u)}</b></td><td>${esc(o.n)||'—'}</td><td><input type="number" step="0.01" class="sva" value="${(FU().find(f=>f.pid===pid&&normU(f.no)===normU(o.u))||{}).amt||def}" style="width:120px"></td></tr>`).join('')}</tbody></table></div><p class="sub">تُضاف ضريبة القيمة المضافة (${svVat()}%) تلقائيًا. للمبالغ المختلفة حسب الوحدة عدّل الخانة بجانب كل وحدة.</p>`:'<p class="empty">لا توجد وحدات مناسبة في هذا المشروع.</p>'};
  const pay=()=>{const d=(S.db.settings.svcPayee||{})[g('pid').value];if(d)g('payee').value=d};
  g('pid').addEventListener('change',()=>{pay();build()});g('party').addEventListener('change',build);g('type').addEventListener('change',build);g('type').addEventListener('input',build);
  g('all').addEventListener('input',()=>{document.querySelectorAll('#sv_rows .sva').forEach(i=>i.value=g('all').value)});
  g('payee').addEventListener('change',()=>{const m=S.db.settings.svcPayee=S.db.settings.svcPayee||{};m[g('pid').value]=g('payee').value});
  pay();build();
}

/* ===== رسوم المياه: مبلغ مقطوع ثابت لكل وحدة في مشاريع محددة، مع وحدات معفاة، دون قراءات ===== */
const watCfg=()=>S.db.settings.water||(S.db.settings.water={});
const watEx=c=>new Set((c.ex||[]).map(normU));
function watPlan(per,pno,year){
  const out=[];
  for(const[pid,c]of Object.entries(watCfg())){
    if(!c.on||!P()[pid]||!(+c.amt>0))continue;
    const ex=watEx(c),us=mtUnits(pid);let n=0,exn=0,dup=0,nob=0;const rows=[];
    for(const u of us){
      if(ex.has(normU(u))||(typeof feeExempt==='function'&&feeExempt(pid,u,mtCtx(pid,u).owner))){exn++;continue}
      if(watUnsold(mtCtx(pid,u).owner)){exn++;continue}
      const nmv=svPartyName(pid,u,c.party||'owner');
      if((c.party||'owner')==='tenant'&&!nmv){nob++;continue}
      const o={pid,unit:u,type:SV_DOM.wat.type,year,party:c.party||'owner',per:per==='سنوي'?'':per,pno:per==='سنوي'?'':pno};
      if(SV().some(x=>svSame(x,o))){dup++;continue}
      n++;rows.push({unit:u,name:nmv})}
    out.push({pid,name:P()[pid].name,amt:+c.amt,party:c.party||'owner',total:us.length,exn,dup,nob,n,rows});
  }
  return out;
}
function watSetupDlg(){
  const pids=Object.keys(P());if(!pids.length){toast('أضف مشروعًا أولًا');return}
  const C=watCfg();
  const html=`<p class="sub">فعّل المشاريع التي تُفرض فيها رسوم المياه، وحدّد المبلغ المقطوع للوحدة، ثم اكتب أرقام الوحدات المعفاة (مفصولة بفاصلة). لا حاجة لقراءات عدادات.</p>
<div class="tw"><table><thead><tr><th>فرض الرسم</th><th>المشروع</th><th>المبلغ المقطوع للوحدة (قبل الضريبة)</th><th>على</th><th>الوحدات المعفاة</th></tr></thead><tbody>${pids.map(k=>{const c=C[k]||{};return `<tr data-p="${esc(k)}"><td><input type="checkbox" class="wt_on"${c.on?' checked':''}></td><td><b>${esc(P()[k].name)}</b><br><small>${mtUnits(k).length} وحدة</small></td><td><input type="number" step="0.01" min="0" class="wt_amt" value="${esc(c.amt||'')}" style="width:130px"></td><td><select class="wt_party">${SV_PARTY.map(([a,b])=>`<option value="${a}"${(c.party||'owner')===a?' selected':''}>${b}</option>`).join('')}</select></td><td><input type="text" class="wt_ex" value="${esc((c.ex||[]).join('، '))}" placeholder="مثال: A01، B12" style="min-width:200px;width:100%" list="dl_wtu_${esc(k)}"><datalist id="dl_wtu_${esc(k)}">${mtUnits(k).map(u=>`<option value="${esc(u)}">`).join('')}</datalist></td></tr>`}).join('')}</tbody></table></div>`;
  formDlg({title:'إعداد رسوم المياه',save:'حفظ الإعداد',vals:{},fields:[{t:'info',k:'i',html}],onSave:()=>{
    const nc={};
    for(const tr of document.querySelectorAll('#frm tr[data-p]')){
      const pid=tr.dataset.p,on=tr.querySelector('.wt_on').checked,amt=+tr.querySelector('.wt_amt').value,party=tr.querySelector('.wt_party').value;
      const raw=tr.querySelector('.wt_ex').value.split(/[,،;\n]+/).map(x=>x.trim()).filter(Boolean);
      if(on&&!(amt>0))return 'أدخل المبلغ المقطوع لمشروع «'+P()[pid].name+'»';
      const known=new Map(mtUnits(pid).map(u=>[normU(u),u])),bad=raw.filter(u=>!known.has(normU(u)));
      if(bad.length)return 'وحدات معفاة غير موجودة في «'+P()[pid].name+'»: '+bad.join('، ');
      nc[pid]={on,amt,party,ex:[...new Set(raw.map(u=>known.get(normU(u))))]};
    }
    S.db.settings.water=nc;persist();render();toast('تم حفظ إعداد المياه')}});
}
function watIssueDlg(){
  const cfg=Object.entries(watCfg()).filter(([k,c])=>c.on&&P()[k]&&+c.amt>0);
  if(!cfg.length){toast('حدّد أولًا المشاريع والمبلغ من «إعداد رسوم المياه»');watSetupDlg();return}
  const yr=+iso(TODAY).slice(0,4);
  formDlg({title:'إصدار رسوم المياه',save:'إصدار الرسوم',vals:{year:String(yr),per:'سنوي',pno:'',due:yr+'-01-01',payee:'company'},fields:[
    {k:'year',l:'السنة',t:'number'},{k:'per',l:'الفترة',t:'select',opts:SV_PER.map(x=>[x,x])},{k:'pno',l:'رقم الفترة — اختياري',t:'number'},
    {k:'due',l:'تاريخ الاستحقاق',t:'date'},{k:'payee',l:'تُدفع إلى',t:'select',opts:SV_PAYEE},{t:'info',k:'i',html:'<div id="wt_prev"></div>'}],
    onSave:o=>{
      if(!/^\d{4}$/.test(o.year))return 'السنة غير صحيحة';if(!o.due)return 'أدخل تاريخ الاستحقاق';
      const plan=watPlan(o.per,o.pno,o.year);let n=0;
      for(const pl of plan)for(const r of pl.rows){
        const no=S.db.settings.nextSvc||1;S.db.settings.nextSvc=no+1;const base=pl.amt;
        SV().push({id:'s'+uid(),no,pid:pl.pid,unit:r.unit,type:SV_DOM.wat.type,year:+o.year,party:pl.party,...(o.per!=='سنوي'?{per:o.per,pno:o.pno||''}:{}),name:r.name,base,vat:svVat(),total:svTot(base),payee:o.payee,due:o.due,pays:[],log:[{at:mtTime(),text:'تم إصدار رسم المياه (مبلغ مقطوع)'}],created:iso(TODAY)});n++}
      if(!n)return 'لا توجد رسوم جديدة لإصدارها (كلها مُصدرة أو معفاة)';
      persist();render();toast('تم إصدار '+n+' رسم مياه')}});
  const g=i=>document.getElementById('ff_'+i);
  const paint=()=>{const plan=watPlan(g('per').value,g('pno').value,g('year').value);
    const tn=plan.reduce((a,p)=>a+p.n,0),ta=plan.reduce((a,p)=>a+p.n*svTot(p.amt),0);
    document.getElementById('wt_prev').innerHTML=`<div class="tw"><table><thead><tr><th>المشروع</th><th>الوحدات</th><th>معفاة</th><th>مُصدرة سابقًا</th><th>بلا مستأجر</th><th>المبلغ</th><th>ستُصدَر</th></tr></thead><tbody>${plan.map(p=>`<tr><td><b>${esc(p.name)}</b> <small>(على ${SV_PL[p.party]})</small></td><td>${p.total}</td><td>${p.exn}</td><td>${p.dup}</td><td>${p.nob}</td><td>${fm(svTot(p.amt))}</td><td><b>${p.n}</b></td></tr>`).join('')}</tbody><tfoot><tr><td colspan="6">الإجمالي: ${tn} رسم</td><td><b>${fm(ta)}</b></td></tr></tfoot></table></div>`};
  ['per','pno','year'].forEach(k=>{g(k).addEventListener('input',paint);g(k).addEventListener('change',paint)});paint();
}
let svNote='';
function svForm(id,dom){
  svNote='';
  const x=id?svById(id):null;dom=x?svDom(x):(dom||'svc');const DM=SV_DOM[dom],yr=iso(TODAY).slice(0,4),v=x||{pid:MSV(S[DM.pf].p)[0]||Object.keys(P())[0],type:DM.type,year:yr,party:'owner',due:yr+'-01-01',payee:'company',per:'سنوي'};
  formDlg({title:x?'تعديل الرسم رقم '+x.no:(dom==='wat'?'رسم مياه جديد':'رسم خدمات جديد'),save:'حفظ',vals:{...v,per:v.per||'سنوي',base:x?x.base:''},fields:[
    {k:'pid',l:'المشروع',t:'select',opts:Object.entries(P()).map(([k,p])=>[k,p.name])},{k:'unit',l:'رقم الوحدة (اكتب رقمًا جديدًا لإضافة وحدة مع مالكها)',dl:mtUnits(v.pid)},
    {k:'type',l:'نوع الرسم',dl:svTypesOf(dom)},{k:'year',l:'السنة',t:'number'},...(dom==='wat'?[{k:'per',l:'الفترة',t:'select',opts:SV_PER.map(z=>[z,z])},{k:'pno',l:'رقم الفترة — اختياري',t:'number'}]:[]),{k:'party',l:'على',t:'select',opts:SV_PARTY},{k:'name',l:'الاسم'},
    {k:'base',l:'المبلغ قبل الضريبة (تُضاف الضريبة تلقائيًا)',t:'number'},{k:'due',l:'تاريخ الاستحقاق',t:'date'},{k:'payee',l:'تُدفع إلى',t:'select',opts:SV_PAYEE}],
    onSave:o=>{
      if(!o.pid||!P()[o.pid])return 'اختر المشروع';if(!o.unit)return 'أدخل رقم الوحدة';const newU=!mtUnits(o.pid).some(u=>normU(u)===normU(o.unit));if(newU&&!nm(o.name))return 'الوحدة '+o.unit+' جديدة في هذا المشروع: اكتب اسم المالك ليُضاف مع الوحدة';
      if(!o.type)return 'أدخل نوع الرسم';if(dom==='wat'&&!/مياه|ماء/.test(o.type))return 'نوع رسوم المياه يجب أن يحتوي «مياه»';if(dom==='svc'&&/مياه|ماء/.test(o.type))return 'رسوم المياه لها قسمها الخاص «رسوم المياه»';if(!/^\d{4}$/.test(String(o.year)))return 'السنة غير صحيحة';if(!(+o.base>0))return 'المبلغ غير صحيح';if(!o.due)return 'أدخل تاريخ الاستحقاق';
      if(newU){FU().push({id:'f'+uid(),pid:o.pid,no:nm(o.unit),owner:nm(o.name),phone:'',amt:0});svNote=' — وأُضيفت الوحدة '+o.unit+' للمشروع'}
      const r=x||{id:'s'+uid(),no:S.db.settings.nextSvc||1,pays:[],log:[],created:iso(TODAY)};if(!x){S.db.settings.nextSvc=r.no+1;SV().unshift(r);svLog(r,'تم إنشاء الرسم')}
      Object.assign(r,{pid:o.pid,unit:o.unit,type:o.type,year:+o.year,party:o.party,per:dom==='wat'?(o.per||'سنوي'):r.per,pno:dom==='wat'?(o.pno||''):r.pno,name:o.name||svPartyName(o.pid,o.unit,o.party),base:+o.base,vat:svVat(),total:svTot(o.base),payee:o.payee,due:o.due});
      persist();render();toast('تم الحفظ'+svNote);setTimeout(()=>svDlg(r.id),60)}});
  const g=i=>document.getElementById('ff_'+i),nmF=()=>{g('name').value=svPartyName(g('pid').value,g('unit').value.trim(),g('party').value)};
  g('pid').addEventListener('change',()=>{const d=document.getElementById('dl_unit');if(d)d.innerHTML=mtUnits(g('pid').value).map(o=>`<option value="${esc(o)}">`).join('');g('unit').value='';g('name').value=''});
  const on=()=>{if(mtUnits(g('pid').value).some(u=>normU(u)===normU(g('unit').value.trim())))nmF()};
  g('unit').addEventListener('input',on);g('party').addEventListener('change',nmF);
}
function svDlg(id){
  const x=svById(id);if(!x)return;S.svId=id;const p=P()[x.pid]||{name:''};
  const pays=[...(x.pays||[])].sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  const k=(l,v)=>`<div><span>${l}</span><b>${v||'—'}</b></div>`;
  $('#stm').innerHTML=`<div class="dh"><div><h2>${esc(svLab(x))} ${x.year} — وحدة ${esc(x.unit)}</h2><p>${esc(p.name)} · على ${SV_PL[x.party]}: ${esc(x.name)||'—'} · <span class="ch ${svCls(x)}">${svSt(x)}</span>${svCarry(x)?' <span class="ch warn">مرحّل من '+x.year+'</span>':''}</p></div><button class="x" data-a="sclose" aria-label="إغلاق">✕</button></div>
<div class="db"><div class="acts"><button class="btn p" data-a="svPay" data-i="${x.id}">+ تسجيل سداد</button><button class="btn" data-a="svWa" data-i="${x.id}">تذكير عبر واتساب</button>${svRO()?'':`<button class="btn" data-a="svEdit" data-i="${x.id}">تعديل</button><button class="btn dng" data-a="svDel" data-i="${x.id}">حذف</button>`}</div>
<div class="sum"><div><span>المبلغ قبل الضريبة</span><b>${fm(x.base)}</b></div><div><span>الإجمالي شامل الضريبة (${x.vat}%)</span><b>${fm(x.total)}</b></div><div><span>المسدد</span><b>${fm(svPaid(x))}</b></div>${svUnion(x)>0.005?`<div><span>منه محصَّل عبر اتحاد الملاك (لم يُحوَّل بعد)</span><b>${fm(svUnion(x))}</b></div>`:''}<div><span>المتبقي</span><b>${fm(svRem(x))}</b></div></div>
<div class="mtk">${k('المشروع',esc(p.name))}${k('الوحدة',esc(x.unit))}${k('الطرف',SV_PL[x.party]+': '+esc(x.name))}${k('تاريخ الاستحقاق',fs_(x.due))}${k('تُدفع إلى',SV_YL[x.payee])}</div>
<h3>الدفعات</h3>${pays.length?T([{h:'التاريخ',k:'d'},{h:'المبلغ',k:'n'},{h:'رقم القيد',k:'t'},{h:'ملاحظة',k:'t'},{h:'',k:'ac'}],pays.map(q=>({cells:[fs_(q.date),fm(q.amount),esc(q.sap)||'—',(q.by==='tenant'?'<span class="ch warn">دفعه المستأجر</span> ':'')+(q.method==='خصم من التحليل'?'<span class="ch ok">خُصمت من التحليل المالي</span> ':'')+(q.via==='union'?(q.conf?'<span class="ch ok">اتحاد الملاك — حُوِّلت لكثيب '+fs_(q.confDate)+'</span> ':'<span class="ch warn">عبر اتحاد الملاك — لم تُحوَّل بعد</span> '):'')+(esc(q.note)||'—'),(q.via==='union'&&!q.conf?`<button class="btn sm p" data-a="svPayConf" data-i="${x.id}" data-q="${esc(q.id)}">تأكيد الاستلام</button> `:`<button class="btn sm" data-a="svRc" data-i="${x.id}" data-q="${esc(q.id)}">سند قبض</button> `)+(svRO()?'':attBtn('svPayAtt',`data-i="${x.id}" data-q="${esc(q.id)}"`,q.files)+' '+`<button class="btn sm dng" data-a="svPayDel" data-i="${x.id}" data-q="${esc(q.id)}">حذف</button>`)]}))):'<div class="tw"><p class="empty">لا توجد دفعات مسجلة.</p></div>'}
<h3>سجل المتابعة</h3>${(x.log||[]).length?`<ul class="mtl">${[...x.log].reverse().map(n=>`<li><small>${esc(n.at)}</small> ${esc(n.text)}</li>`).join('')}</ul>`:'<p class="empty">لا توجد ملاحظات.</p>'}</div>`;
  if(!$('#stm').open)$('#stm').showModal();
}
const svRefresh=()=>{persist();render();if($('#stm').open&&S.svId&&svById(S.svId))svDlg(S.svId)};
function svAfter(id){const b=S._svBack;S._svBack=null;if(b&&b.spk){if(SPK.own)spkRender();else $('#stm').open&&$('#stm').close()}else if(b)svUnitDlg(b.pid,b.unit,b.dom);else svDlg(id)}
function svPayForm(id){
  const x=svById(id);if(!x)return;
  formDlg({title:'تسجيل سداد — '+svLab(x)+' '+x.year+' وحدة '+x.unit,save:'تسجيل',vals:{date:iso(TODAY),amount:svRem(x)||'',by:'owner',via:'direct',method:'حوالة'},fields:[{k:'date',l:'تاريخ السداد',t:'date'},{k:'via',l:'جهة السداد',t:'select',opts:[['direct','مستلم لدى كثيب (تحليل / شبكة / حوالة لكثيب)'],['union','حُوِّل لحساب اتحاد الملاك — لم يُستلم بعد']]},{k:'by',l:'سُدِّد بواسطة (يُحتسب على المالك)',t:'select',opts:[['owner','المالك'],['tenant','المستأجر نيابةً عن المالك']]},{k:'amount',l:'المبلغ (شامل الضريبة)',t:'number'},{k:'method',l:'نوع السداد',t:'select',opts:[['حوالة','حوالة'],['خصم من التحليل','حوالة — خصم من التحليل المالي'],['نقدًا','نقدًا'],['شبكة','شبكة'],['شيك','شيك']]},SAPF,{k:'note',l:'ملاحظة / رقم الحوالة',full:1},attF()],
    onSave:o=>{const a=+o.amount;if(!(a>0))return 'أدخل مبلغًا صحيحًا';if(!o.date)return 'أدخل تاريخ السداد';if(a>svRem(x)+0.005)return 'المبلغ أكبر من المتبقي ('+fm(svRem(x))+')';
      {const q=lessAsk(o,a,svRem(x));if(q)return q}
      if(o.method==='خصم من التحليل'){o.via='direct';o.by='owner'}
      if((apprMode('svc_pay')||attReq())&&o.method!=='خصم من التحليل'){if(!(o.files||[]).length)return 'المرفقات إلزامية (إيصال السداد)'}
      if(apprMode('svc_pay')){apSubmit('svc_pay',x.pid,'سداد '+svLab(x)+' '+x.year+' — وحدة '+x.unit,a,{id:x.id,pay:{id:'q'+uid(),date:o.date,amount:a,note:o.note,method:o.method,sap:o.sap||'',by:o.by,...(o.via==='union'?{via:'union',conf:false}:{})}},o.files);return}
      if(o.method==='خصم من التحليل'){o.via='direct';o.by='owner'}
      const nq='q'+uid();(x.pays=x.pays||[]).push({id:nq,rno:nextRno(),date:o.date,amount:a,note:o.note,method:o.method,sap:o.sap||'',files:(o.files||[]).length?o.files:undefined,by:o.by,...(o.via==='union'?{via:'union',conf:false}:{})});svLog(x,'سداد: '+fm(a)+(o.method==='خصم من التحليل'?' (خصم من التحليل المالي)':'')+(o.via==='union'?' (عبر اتحاد الملاك — لم يُستلم)':'')+(o.by==='tenant'?' (دفعه المستأجر نيابةً عن المالك)':''));svRefresh();toast('تم تسجيل السداد');setTimeout(()=>svAfter(id),60);if(o.via!=='union')setTimeout(()=>askReceipt(0,0,0,()=>svReceipt(id,nq)),160)}});
  setTimeout(()=>document.getElementById('ff_amount')?.focus(),90);
}
function svWaForm(id){
  const x=svById(id);if(!x)return;const p=P()[x.pid],EN=window.LANG==='en',who=x.name||(EN?'Dear customer':'السيد/ة');
  const txt=EN?`Dear ${who},\nThis is a reminder of the ${svLab(x)} ${x.year} for unit ${x.unit} (${p.name}). Total incl. VAT: ${fm(x.total)}; paid: ${fm(svPaid(x))}; remaining: ${fm(svRem(x))}${x.due?'; due date: '+iso(pd(x.due)):''}.\nPayable to: ${SV_YL[x.payee]}.\nThank you.`
    :`السلام عليكم ${who}،\nنذكّركم بـ${svLab(x)} لعام ${x.year} للوحدة ${x.unit} (${p.name}). الإجمالي شامل الضريبة: ${fm(x.total)}، المسدد: ${fm(svPaid(x))}، المتبقي: ${fm(svRem(x))}${x.due?'، تاريخ الاستحقاق: '+iso(pd(x.due)):''}.\nيُسدد إلى: ${SV_YL[x.payee]}.\nشاكرين تعاونكم.`;
  const ph=x.party==='tenant'?tenPhone(x.name):(ownPhone(x.name)||(FU().find(f=>nm(f.owner)===nm(x.name)&&f.phone)||{}).phone||'');
  formDlg({title:'تذكير بالرسوم عبر واتساب',save:'فتح واتساب وإرسال',vals:{phone:ph,text:txt},fields:[{k:'phone',l:'الجوال (واتساب)',ph:'05xxxxxxxx'},{k:'text',l:'نص الرسالة (قابل للتعديل)',t:'area',full:1}],
    onSave:v=>{const n=waPhone(v.phone);if(!n||n.length<10)return 'أدخل رقم جوال صحيح للواتساب (مثل 05xxxxxxxx)';if(!v.text.trim())return 'نص الرسالة فارغ';
      native.openExt('https://wa.me/'+n+'?text='+encodeURIComponent(v.text)).then(ok=>{if(!ok){toast('تعذّر فتح واتساب');return}svLog(x,'أُرسل تذكير عبر واتساب');svRefresh();toast('فُتح واتساب وسُجِّل التذكير');setTimeout(()=>svDlg(id),60)})}});
  const ta=document.getElementById('ff_text');if(ta)ta.rows=8;
}
function svPass(x,E){
  const q=(E.q||'').toLowerCase(),pn=P()[x.pid]?.name||'';
  return MS(E.p,x.pid)&&AO(E.t,z=>x.type===z)&&AO(E.w,z=>x.party===z)&&AO(E.k,z=>(x.unit===SV_CO_UNIT?'co':'unit')===z)&&AO(E.e,z=>x.payee===z)&&AO(E.y,z=>String(x.year)===String(z))&&AO(E.s,z=>z==='union'?svUnion(x)>0.005:z==='open'?svRem(x)>0.005:z==='late'?svLate(x):z==='carry'?svCarry(x):svRem(x)<=0.005)&&(!q||txt(x.unit,x.name,pn,x.type,x.no,SV_PL[x.party],svLab(x),x.year,svRem(x)<=0.005?'مسدد بالكامل':'غير مسدد').includes(q));
}
function svFilt(dom,all){
  const PF=SV_DOM[dom].pf,types=svTypesOf(dom),years=[...new Set(all.map(x=>String(x.year)))].sort().reverse();
  return `${msel(PF+'.p',PL(),'كل المشاريع')}${msel(PF+'.t',types.map(t=>[t,t]),'كل الأنواع')}${msel(PF+'.s',[['open','غير المسددة'],['late','المتأخرة'],['carry','المرحّلة من سنوات سابقة'],['union','المحصَّل عبر اتحاد الملاك (لم يُحوَّل بعد)'],['paid','المسددة بالكامل']],'كل الحالات')}${msel(PF+'.w',SV_PARTY,'المالك والمستأجر')}${dom==='svc'?msel(PF+'.k',[['co','على الشركة المالكة (للمشروع كله)'],['unit','على الوحدات']],'كل أنظمة الرسم'):''}${msel(PF+'.y',years.map(y=>[y,y]),'كل السنوات')}${msel(PF+'.e',SV_PAYEE,'كل جهات السداد')}`;
}
function vSvc(dom){
  dom=dom||'svc';const DM=SV_DOM[dom],PF=DM.pf,E=S[PF],all=SV().filter(x=>svIn(x,dom)).filter(x=>{const s=scopeSet();return !s||s.has(x.pid)}),pn=id=>P()[id]?.name||'—',q=E.q.toLowerCase();
  const L=all.filter(x=>svPass(x,E)).sort(E.g==='flat'?((a,b)=>(+b.year-+a.year)||String(a.unit).localeCompare(String(b.unit),'ar',{numeric:true})):((a,b)=>pn(a.pid).localeCompare(pn(b.pid),'ar')||String(a.unit).localeCompare(String(b.unit),'ar',{numeric:true})||(+a.year-+b.year)||(+a.pno||0)-(+b.pno||0)));
  const kp=(l,v,i,c,val)=>val==null?`<div class="kp static ${c||''}"><span>${l}</span><b>${v}</b><i>${i||''}</i></div>`:kpf(l,v,PF+'.s',val,{i,cls:c==='lt'?'l':c});
  const cols=[{h:'الرقم',k:'d'},{h:'المشروع',k:'t'},{h:'الوحدة',k:'t'},{h:'النوع',k:'t'},{h:'السنة',k:'d'},{h:'على',k:'t'},{h:'الاسم',k:'t'},{h:'تُدفع إلى',k:'t'},{h:'الإجمالي',k:'n'},{h:'المحصَّل عبر الشركة',k:'n'},{h:'المحصَّل عبر اتحاد الملاك',k:'n'},{h:'المتبقي',k:'n'},{h:'الاستحقاق',k:'d'},{h:'الحالة',k:'d'}];
  const cell=x=>[x.no,esc(pn(x.pid)),'<b>'+esc(x.unit)+'</b>',esc(svLab(x)),x.year+(svCarry(x)?' <small>مرحّل</small>':''),SV_PL[x.party],esc(x.name)||'—',SV_YL[x.payee],fm(x.total),fm(svRecv(x)),svUnion(x)>0.005?fm(svUnion(x)):'—',fm(svRem(x)),fs_(x.due),`<span class="ch ${svCls(x)}">${svSt(x)}</span>`];
  const tt=sum(L,x=>+x.total||0),tp=sum(L,svRecv),tu=sum(L,svUnion),tr=sum(L,svRem);
  const flat=E.g==='flat',sub0='عدد البنود: '+L.length+' — المتبقي: '+fm(tr)+(E.p?' — المشروع: '+esc(pname(E.p)):'');
  let rws,pmRows,pcols=cols,fcols=cols,foot0,fsp=0;
  if(flat){
    pmRows=L.map(x=>({cells:cell(x).map(c=>String(c).replace(/<[^>]+>/g,''))}));rws=L.map(x=>({cls:svLate(x)?'late':'',attrs:` data-a="svOpen" data-i="${esc(x.id)}"`,cells:cell(x)}));
    foot0=['الإجمالي ('+L.length+')','','','','','','','',fm(tt),fm(tp),fm(tu),fm(tr),'',''];
  }else{
    /* مجمّع حسب المشروع: رأس المشروع بإجمالياته ثم بنوده (بنمط تقرير المستحقات) */
    fcols=[{h:'الرقم',k:'d'},{h:'الوحدة',k:'t'},{h:'البند',k:'t'},{h:'السنة',k:'d'},{h:'على',k:'t'},{h:'الاسم',k:'t'},{h:'تُدفع إلى',k:'t'},{h:'الإجمالي',k:'n'},{h:'المحصَّل عبر الشركة',k:'n'},{h:'المحصَّل عبر اتحاد الملاك',k:'n'},{h:'المتبقي',k:'n'},{h:'الاستحقاق',k:'d'},{h:'الحالة',k:'d'}];
    const row=x=>{const c=cell(x);c.splice(1,1);return c};
    const G=new Map();for(const x of L){const g=G.get(x.pid)||{pid:x.pid,items:[],t:0,p:0,u:0,r:0,late:0,units:new Set()};g.items.push(x);g.t+=+x.total||0;g.p+=svRecv(x);g.u+=svUnion(x);g.r+=svRem(x);if(svLate(x))g.late++;g.units.add(normU(x.unit));G.set(x.pid,g)}
    rws=[];pmRows=[];
    for(const g of G.values()){
      const cu=(P()[g.pid]?.units||[]).length,coI=g.items.filter(x=>x.unit===SV_CO_UNIT);let share='';
      if(coI.length&&cu){const yy=Math.max(...coI.map(x=>+x.year)),b=sum(coI.filter(x=>+x.year===yy),x=>+x.base||0);share=' — على الشركة المالكة — '+cu+' وحدة — نصيب الوحدة '+fm(r2(b/cu))+' قبل الضريبة ('+yy+')'}
      const ttl=`<b>${esc(pn(g.pid))}</b> — ${g.items.length>10?g.items.length+' بندًا':g.items.length===1?'بند واحد':g.items.length+' بنود'}${coI.length?'':' — '+g.units.size+' وحدة'}${share}${g.late?' — <b>متأخر ('+g.late+')</b>':''}`;
      const hc=[ttl,'<b>'+fm(g.t)+'</b>','<b>'+fm(g.p)+'</b>','<b>'+(g.u>0.005?fm(g.u):'—')+'</b>','<b>'+fm(g.r)+'</b>','',''];
      rws.push({cls:'grp'+(g.late?' late':''),span:7,hdr:1,cells:hc});pmRows.push({cls:'grp'+(g.late?' late':''),span:7,hdr:1,ctx:[{h:'المشروع',v:pn(g.pid)}],cells:hc.map(c=>String(c).replace(/<[^>]+>/g,''))});
      for(const x of g.items){rws.push({cls:svLate(x)?'late':'',attrs:` data-a="svOpen" data-i="${esc(x.id)}"`,cells:row(x)});pmRows.push({cls:svLate(x)?'late':'',cells:row(x).map(c=>String(c).replace(/<[^>]+>/g,''))})}
    }
    pcols=fcols;foot0=['الإجمالي ('+G.size+' مشروعًا — '+L.length+' بندًا)',fm(tt),fm(tp),fm(tu),fm(tr),'',''];fsp=7;
  }
  S.pm={title:'تقرير '+DM.l,sub:sub0+(flat?'':' — مجمّع حسب المشروع'),cols:pcols,rows:pmRows,foot:foot0,footSpan:fsp};
  const grp=(keyF,labF)=>{const m=new Map();for(const x of L){const k=keyF(x),o=m.get(k)||{k,n:0,t:0,p:0,r:0,l:0};o.n++;o.t+=+x.total||0;o.p+=svPaid(x);o.r+=svRem(x);if(svLate(x))o.l+=svRem(x);m.set(k,o)}return[...m.values()]};
  const gt=(h,a,lab)=>T([{h,k:'t'},{h:'البنود',k:'n'},{h:'الإجمالي',k:'n'},{h:'المسدد',k:'n'},{h:'المتبقي',k:'n'},{h:'منه متأخر',k:'n'}],a.map(o=>({cells:[esc(lab(o.k)),o.n,fm(o.t),fm(o.p),fm(o.r),o.l?'<span style="color:var(--late)">'+fm(o.l)+'</span>':'—']})),{foot:['الإجمالي',sum(a,o=>o.n),fm(sum(a,o=>o.t)),fm(sum(a,o=>o.p)),fm(sum(a,o=>o.r)),fm(sum(a,o=>o.l))],footSpan:0});
  const byP=grp(x=>x.pid),byT=grp(x=>svLab(x)+' — '+SV_YL[x.payee]);
  const smry=L.length?`<div class="mtsm"><div><h3>حسب المشروع</h3>${gt('المشروع',byP,pn)}</div><div><h3>حسب النوع وجهة السداد</h3>${gt('النوع',byT,k=>k)}</div></div>`:'';
  const sel=(id,v,opts)=>`<select id="${id}">${opts.map(([a,b])=>`<option value="${esc(a)}"${String(a)===String(v)?' selected':''}>${esc(b)}</option>`).join('')}</select>`;
  const types=svTypesOf(dom),years=[...new Set(all.map(x=>String(x.year)))].sort().reverse();
  const open=all.filter(x=>svRem(x)>0.005),late=all.filter(svLate);
  return `<h1>${DM.l}</h1><p class="sub">${dom==='wat'?'رسوم المياه على الملاك أو المستأجرين (سنوية أو بفترات: نصف سنوي / ربع سنوي / شهري): الإجمالي شامل الضريبة والمسدد والمتبقي. اضغط البند لتسجيل السداد.':'رسوم الخدمات السنوية على الملاك أو المستأجرين: الإجمالي شامل الضريبة والمسدد والمتبقي. غير المسدد يبقى مستحقًا ويظهر «مرحّلًا» في السنة التالية. اضغط البند لتسجيل السداد.'}</p>
${svTools(dom,all,true)}
<div class="kpis sm">${kp('إجمالي المستحق (شامل الضريبة)',fm(sum(open,x=>+x.total||0)+0),'للبنود غير المسددة بالكامل','','open')}${kp('المحصَّل عبر الشركة',fm(sum(all,svRecv)),'','','paid')}${sum(all,svUnion)>0.005?kp('المحصَّل عبر اتحاد الملاك',fm(sum(all,svUnion)),all.filter(x=>svUnion(x)>0.005).length+' بند — لم تُحوَّل لكثيب بعد','','union'):''}${kp('المتبقي',fm(sum(all,svRem)),open.length+' بند','','open')}${kp('متأخر',fm(sum(late,svRem)),late.length+' بند','lt','late')}${kp('مرحّل من سنوات سابقة',fm(sum(all.filter(svCarry),svRem)),all.filter(svCarry).length+' بند','','carry')}</div>
${L.length?T(fcols,rws,{foot:S.pm.foot,footSpan:S.pm.footSpan}):(all.length?`<div class="card empty"><p>لا توجد رسوم بهذه الفلاتر — يوجد ${all.length} رسمًا في المجموع.</p><button class="btn p" data-a="svClr" data-pf="${PF}">مسح كل الفلاتر وعرض الكل</button></div>`:`<div class="card empty"><p>لم تُصدر رسوم بعد. اضغط «+ إصدار ${dom==='wat'?'رسوم المياه':'رسوم الخدمات'}» لإنشاء الرسوم لمشروع.</p></div>`)}${smry}`;
}
VF.svc=()=>vSvc('svc');VF.wat=()=>vSvc('wat');if(typeof VICO!=='undefined'){VICO.wat='droplets';VICO.svc='receipt'}
function svOwnerSec(name,print){
  const L=SV().filter(x=>x.party==='owner'&&((String(x.name||'').trim()||'(بدون مالك)')===name));
  if(!L.length)return '';
  const t=sum(L,x=>+x.total||0),pd_=sum(L,svPaid),r=sum(L,svRem);
  return `<h3>رسوم الخدمات والمياه على المالك</h3>${T([{h:'المشروع',k:'t'},{h:'الوحدة',k:'t'},{h:'النوع',k:'t'},{h:'السنة',k:'d'},{h:'الإجمالي',k:'n'},{h:'المسدد',k:'n'},{h:'المتبقي',k:'n'},{h:'الاستحقاق',k:'d'},{h:'الحالة',k:'d'}],L.map(x=>({cells:[esc(P()[x.pid]?.name||''),'<b>'+esc(x.unit)+'</b>',esc(x.type),x.year,fm(x.total),fm(svPaid(x)),fm(svRem(x)),fs_(x.due),svSt(x)]})),{print,foot:['الإجمالي','','','',fm(t),fm(pd_),fm(r),'',''],footSpan:0})}`;
}
const svBadge=()=>SV().filter(svLate).length;
Object.assign(act,{svPayConf:b=>{const x=svById(b.dataset.i);const q=x&&(x.pays||[]).find(z=>z.id===b.dataset.q);if(!q)return;q.conf=true;q.confDate=iso(TODAY);svLog(x,'تأكيد استلام دفعة الاتحاد: '+fm(q.amount));svRefresh();toast('تم تأكيد الاستلام')},svUniRecv:()=>svUniDlg(),svGrp:b=>{const E=S[SV_DOM[b.dataset.d].pf];E.g=E.g==='flat'?'':'flat';render()},svNew:b=>svForm(null,b&&b.dataset&&b.dataset.d),svIssue:b=>{const d=b&&b.dataset&&b.dataset.d;d==='wat'?watIssueDlg():svIssueDlg(d)},watSetup:()=>watSetupDlg(),svOpen:b=>{S._svBack=null;svDlg(b.dataset.i)},svEdit:b=>svForm(b.dataset.i),svPay:b=>svPayForm(b.dataset.i),svWa:b=>svWaForm(b.dataset.i),
  svPayAtt:b=>{const i=b.dataset.i,q=b.dataset.q;attDlg('سداد '+(svById(i)?svLab(svById(i)):''),()=>(svById(i)?.pays||[]).find(z=>z.id===q),()=>{if($('#stm').open&&S.svId&&svById(S.svId))svDlg(S.svId)})},
  svPayDel:b=>arm(b,()=>{const x=svById(b.dataset.i);if(!x)return;x.pays=(x.pays||[]).filter(q=>q.id!==b.dataset.q);svLog(x,'حُذفت دفعة مسجلة');svRefresh()}),
  svDel:b=>arm(b,()=>{S.db.svc=SV().filter(x=>x.id!==b.dataset.i);$('#stm').close();persist();render();toast('تم حذف الرسم')})});
document.addEventListener('input',e=>{if(e.target.id==='sv_q'||e.target.id==='wt_q'){S[e.target.id.slice(0,2)==='wt'?'wt':'sv'].q=e.target.value;render()}});
document.addEventListener('change',e=>{const m={sv_p:'p',sv_t:'t',sv_s:'s',sv_w:'w',sv_y:'y',sv_e:'e',wt_p:'p',wt_t:'t',wt_s:'s',wt_w:'w',wt_y:'y',wt_e:'e'}[e.target.id];if(m){S[e.target.id.slice(0,2)==='wt'?'wt':'sv'][m]=e.target.value;render()}});

/* ===== Excel: وحدات + ملاك + مبالغ الرسوم (بدون ظهورها في الإيجارات) ===== */
const SV_H=['المشروع','رقم الوحدة','المالك','جوال المالك (اختياري)','المبلغ قبل الضريبة','نوع الرسم (اختياري)','السنة (اختياري)','تاريخ الاستحقاق (اختياري)','تُدفع إلى (اختياري)'];
function svTpl(){
  const yr=+iso(TODAY).slice(0,4),ex=Object.values(P())[0]?.name||'اسم المشروع';
  const ws=XLSX.utils.aoa_to_sheet([SV_H,[ex,'A01','اسم المالك','0500000000',1500,'رسوم خدمات',yr,yr+'-01-01','شركة كثيب'],[ex,'A01','اسم المالك','',300,'رسوم مياه',yr,'','']]);
  ws['!cols']=[28,14,28,20,20,20,12,22,20].map(w=>({wch:w}));ws['!views']=[{rightToLeft:true}];
  const hs=XLSX.utils.aoa_to_sheet([['تعليمات'],['اسم المشروع يجب أن يطابق اسمه المسجل في التطبيق.'],['كل صف = وحدة ومالك ومبلغ رسم. يمكن تكرار الوحدة بصف آخر لنوع رسم مختلف (مثل المياه).'],['المبلغ قبل الضريبة، وتُضاف الضريبة تلقائيًا.'],['الأعمدة الاختيارية: إن تُركت فالافتراضي: رسوم خدمات، السنة الحالية، الاستحقاق 1 يناير، جهة السداد المحفوظة للمشروع (أو شركة كثيب).'],['جهة السداد: شركة كثيب أو اتحاد الملاك.'],['الوحدات والملاك غير المرتبطين بعقود إيجار لا تظهر في شاشات الإيجار، وتبقى للرسوم فقط.'],['المكرر لا يُضاف مرتين (نفس الوحدة والنوع والسنة).']]);
  hs['!cols']=[{wch:110}];hs['!views']=[{rightToLeft:true}];
  const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'الرسوم');XLSX.utils.book_append_sheet(wb,hs,'تعليمات');saveWb('قالب-الرسوم-والخدمات.xlsx',wb);
}
async function svImport(pre){
  const f=(pre&&pre.bytes)?pre:await native.openFile([{name:'Excel',extensions:['xlsx','xlsm','xls']}]);if(!f)return;
  let rows;try{const wb=XLSX.read(f.bytes,{type:'array'}),ws=wb.Sheets[wb.SheetNames[0]];rows=XLSX.utils.sheet_to_json(ws,{header:1,defval:'',raw:true})}catch(e){toast('تعذّرت قراءة الملف');return}
  const hi=rows.findIndex(r=>r.some(c=>/وحدة/.test(String(c)))&&r.some(c=>/مشروع/.test(String(c))));if(hi<0){toast('لم أجد صف العناوين (المشروع، رقم الوحدة…). استخدم القالب.');return}
  const H=rows[hi].map(c=>String(c).trim()),col=re=>H.findIndex(h=>re.test(h));
  const C={p:col(/مشروع/),u:col(/وحدة/),o:col(/مالك/),ph:col(/جوال|هاتف/),a:col(/مبلغ/),t:col(/نوع/),y:col(/سنة/),d:col(/استحقاق/),e:col(/تُدفع|جهة|تدفع/)};
  const projs=Object.entries(P()),pf=n=>{const k=nm(n);return projs.find(([,p])=>nm(p.name)===k)||projs.find(([,p])=>nm(p.name).includes(k)||k.includes(nm(p.name)))};
  const dt=v=>{if(v===''||v==null)return '';if(typeof v==='number'){const d=new Date(Math.round((v-25569)*864e5));return d.toISOString().slice(0,10)}const m=String(v).trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);return m?m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0'):''};
  const yr0=iso(TODAY).slice(0,4),good=[],bad=[],seen=new Set();let dupRow=0;
  rows.slice(hi+1).forEach((r,i)=>{
    const g=k=>C[k]>=0?String(r[C[k]]??'').trim():'';if(!g('p')&&!g('u'))return;const n=hi+i+2;
    const pr=pf(g('p'));if(!pr){bad.push('سطر '+n+': المشروع «'+g('p')+'» غير موجود');return}
    if(!g('u')){bad.push('سطر '+n+': رقم الوحدة فارغ');return}
    const amt=g('a')===''?0:Number(String(g('a')).replace(/[,٬\s]/g,'').replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)));
    if(g('a')!==''&&!(amt>=0)){bad.push('سطر '+n+': المبلغ غير صحيح');return}
    const y=g('y')?String(g('y')).replace(/\D/g,'').slice(0,4):yr0;if(!/^\d{4}$/.test(y)){bad.push('سطر '+n+': السنة غير صحيحة');return}
    const e=/اتحاد/.test(g('e'))?'union':/كثيب|شركة/.test(g('e'))?'company':((S.db.settings.svcPayee||{})[pr[0]]||'company');
    const type=g('t')||'رسوم خدمات',key=pr[0]+'|'+normU(g('u'))+'|'+type+'|'+y;
    if(seen.has(key)){dupRow++;return}seen.add(key);
    good.push({pid:pr[0],pn:pr[1].name,unit:g('u'),owner:g('o'),phone:g('ph'),amt,type,year:+y,due:dt(C.d>=0?r[C.d]:'')||y+'-01-01',payee:e});
  });
  if(!good.length){toast(bad.length?bad[0]:'لا توجد صفوف صالحة');return}
  const exist=o=>{const p=P()[o.pid];return(p.units||[]).some(u=>normU(u.no)===normU(o.unit))||(p.contracts||[]).some(c=>normU(c.unit)===normU(o.unit))};
  const uk=new Map();good.forEach(o=>uk.set(o.pid+'|'+normU(o.unit),o));
  const inRent=[...uk.values()].filter(exist).length,fuOld=[...uk.values()].filter(o=>!exist(o)&&FU().some(f=>f.pid===o.pid&&normU(f.no)===normU(o.unit))).length,fuNew=uk.size-inRent-fuOld;
  const dupFee=good.filter(o=>o.amt>0&&SV().some(x=>x.pid===o.pid&&normU(x.unit)===normU(o.unit)&&x.type===o.type&&x.year===o.year&&x.party==='owner')).length;
  const owners=new Set(good.map(o=>nm(o.owner)).filter(Boolean)).size,toIssue=good.filter(o=>o.amt>0).length-dupFee;
  const html=`<div class="sum"><div><span>صفوف صالحة</span><b>${good.length}</b></div><div><span>وحدات جديدة (للرسوم فقط)</span><b>${fuNew}</b></div><div><span>وحدات موجودة مسبقًا</span><b>${inRent+fuOld}</b></div><div><span>ملاك في الملف</span><b>${owners}</b></div><div><span>رسوم ستُصدَر</span><b>${toIssue}</b></div><div><span>رسوم مكررة ستُتخطى</span><b>${dupFee+dupRow}</b></div></div><p class="sub">الوحدات الجديدة تُسجَّل للرسوم فقط ولا تظهر في شاشات الإيجار. الوحدات الموجودة في الإيجار تُستخدم كما هي دون تكرار.</p>${bad.length?'<p class="sub" style="color:var(--late)">صفوف متجاهلة ('+bad.length+'):<br>'+bad.slice(0,8).map(esc).join('<br>')+(bad.length>8?'<br>…':'')+'</p>':''}`;
  formDlg({title:'مراجعة استيراد الرسوم',save:'استيراد',vals:{},fields:[{t:'info',k:'i',html}],onSave:()=>{
    let nu=0,uu=0,ni=0;
    for(const o of good){
      const ex=exist(o);
      if(!ex||FU().some(f=>f.pid===o.pid&&normU(f.no)===normU(o.unit))){
        let fu=FU().find(f=>f.pid===o.pid&&normU(f.no)===normU(o.unit));
        if(!fu){fu={id:'f'+uid(),pid:o.pid,no:o.unit,owner:'',phone:'',amt:0};FU().push(fu);nu++}else uu++;
        if(o.owner)fu.owner=o.owner;if(o.phone)fu.phone=o.phone;if(o.amt>0&&o.type===SV_TYPES[0])fu.amt=o.amt;
      }
      if(o.amt>0){
        if(SV().some(x=>x.pid===o.pid&&normU(x.unit)===normU(o.unit)&&x.type===o.type&&x.year===o.year&&x.party==='owner'))continue;
        const no=S.db.settings.nextSvc||1;S.db.settings.nextSvc=no+1;
        SV().push({id:'s'+uid(),no,pid:o.pid,unit:o.unit,type:o.type,year:o.year,party:'owner',name:o.owner||svPartyName(o.pid,o.unit,'owner'),base:o.amt,vat:svVat(),total:svTot(o.amt),payee:o.payee,due:o.due,pays:[],log:[{at:mtTime(),text:'تم الاستيراد من Excel'}],created:iso(TODAY)});ni++}
    }
    persist();render();toast('تم: '+nu+' وحدة جديدة، '+ni+' رسم')}});
}
Object.assign(act,{svTpl,svImp:svImport});

/* ----- مشاريع رسوم الخدمات فيها على الشركة المالكة (استحقاق واحد للمشروع) ----- */
function svCoDlg(){
  const m=svCoMap(),DEF='شركة السليمان العقارية',seed=!Object.keys(m).length&&!S.db.settings.svcCoSeen;
  const rows=Object.entries(P()).map(([pid,p])=>{const c=m[pid]||(seed&&/(129|132|134)/.test(p.name)?{on:true,co:DEF}:{});return `<tr data-p="${esc(pid)}"><td><input type="checkbox" class="co_on"${c.on?' checked':''}></td><td><b>${esc(p.name)}</b></td><td><input class="co_nm" value="${esc(c.co||DEF)}" style="width:240px"></td></tr>`}).join('');
  $('#stm').innerHTML=`<div class="dh"><div><h2>مشاريع رسوم الخدمات على الشركة المالكة</h2><p>المشروع المحدد يُصدر له رسم خدمات واحد باسم الشركة المالكة، وبقية المشاريع على الوحدات.</p></div><button class="x" data-a="sclose" aria-label="إغلاق">✕</button></div>
<div class="db"><div class="tw"><table><thead><tr><th>على الشركة</th><th>المشروع</th><th>الشركة المالكة</th></tr></thead><tbody>${rows}</tbody></table></div><div class="acts"><button class="btn p" data-a="svCoSave">حفظ</button></div></div>`;
  $('#stm').dataset.ou='';$('#stm').showModal();
}
Object.assign(act,{svCoSet:()=>svCoDlg(),svCoSave:()=>{const m=svCoMap();document.querySelectorAll('#stm tr[data-p]').forEach(tr=>{m[tr.dataset.p]={on:tr.querySelector('.co_on').checked,co:tr.querySelector('.co_nm').value.trim()||'شركة السليمان العقارية'}});S.db.settings.svcCoSeen=1;persist();$('#stm').close();render();toast('تم الحفظ')}});

/* ----- استلام دفعة اتحاد الملاك: تحويل مبالغ «عبر الاتحاد» إلى مستلمة دفعة واحدة ----- */
function svUniDlg(){
  const pend=pid=>{const L=SV().filter(x=>x.pid===pid&&svUnion(x)>0.005);return{L,t:sum(L,svUnion)}};
  const pids=Object.keys(P()).filter(k=>pend(k).t>0.005);if(!pids.length){toast('لا توجد مبالغ معلّقة عبر اتحاد الملاك');return}
  formDlg({title:'استلام دفعة اتحاد الملاك',save:'تأكيد الاستلام',vals:{pid:pids[0],date:iso(TODAY),amt:''},fields:[
    {k:'pid',l:'المشروع',t:'select',opts:pids.map(k=>[k,P()[k].name+' — معلّق '+fm(pend(k).t)])},{k:'date',l:'تاريخ استلام التحويل',t:'date'},
    {k:'amt',l:'مبلغ التحويل المستلم (اختياري — للمطابقة مع المعلّق)',t:'number'},
    {t:'info',k:'i',html:'<p class="sub">يُحوَّل كل ما سُجّل «عبر اتحاد الملاك — لم يُستلم» في المشروع إلى «مستلم» بتاريخ الاستلام. اكتب مبلغ التحويل لتتأكد من مطابقته للمعلّق.</p>'}],
    onSave:o=>{const{L,t}=pend(o.pid);if(!o.date)return 'أدخل تاريخ الاستلام';
      if(o.amt!==''&&o.amt!=null&&Math.abs(+o.amt-t)>1)return 'مبلغ التحويل ('+fm(+o.amt)+') لا يطابق المعلّق ('+fm(t)+'). صحّحه أو اتركه فارغًا لتجاوز المطابقة';
      let n=0;for(const x of L)for(const q of x.pays||[])if(q.via==='union'&&!q.conf){q.conf=true;q.confDate=o.date;n++;svLog(x,'استلام دفعة الاتحاد: '+fm(q.amount))}
      persist();render();toast('تم تأكيد استلام '+n+' دفعة بإجمالي '+fm(t))}});
}

Object.assign(act,{svClr:b=>{const E=S[b.dataset.pf];if(!E)return;for(const k of Object.keys(E)){if(k==='g')continue;E[k]=Array.isArray(E[k])?[]:''}render()}});

/* تنظيف: حذف رسوم المياه المسجّلة على وحدات غير مباعة (بلا مالك / باسم الشركة) — ما عليه سداد يبقى ويُنبَّه عليه */
function watCleanDlg(){
  const all=SV().filter(x=>svDom(x)==='wat'&&x.party==='owner'&&watUnsold(x.name||svPartyName(x.pid,x.unit,'owner')));
  const del=all.filter(x=>!(x.pays||[]).length),keep=all.length-del.length;
  if(!all.length){toast('لا توجد رسوم مياه على وحدات غير مباعة');return}
  const by={};for(const x of del)by[x.pid]=(by[x.pid]||0)+1;
  formDlg({title:'حذف رسوم المياه لغير المباعة',save:'حذف '+del.length+' رسم',vals:{},fields:[{t:'info',k:'i',html:`<div class="sum"><div><span>رسوم ستُحذف</span><b>${del.length}</b></div><div><span>مبلغها</span><b>${fm(sum(del,x=>+x.total||0))}</b></div><div><span>تبقى (عليها سداد مسجّل)</span><b>${keep}</b></div></div><p class="sub">الوحدات غير المباعة (بلا مالك أو باسم شركة السليمان العقارية) لا تُحمَّل رسوم مياه؛ تبدأ الرسوم بعد البيع للمالك الجديد. المشاريع: ${Object.entries(by).map(([k,n])=>esc((P()[k]||{}).name||'')+' ('+n+')').join('، ')||'—'}.</p>`}],
    onSave:()=>{const ids=new Set(del.map(x=>x.id));S.db.svc=SV().filter(x=>!ids.has(x.id));persist();render();toast('تم حذف '+del.length+' رسم مياه لوحدات غير مباعة'+(keep?' — وبقي '+keep+' عليها سداد':''))}});
}
Object.assign(act,{watClean:()=>watCleanDlg()});
