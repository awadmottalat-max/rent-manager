/* مصروفات وربحية طلب الصيانة: الربح = صافي الإيراد − صافي المصروفات (الضريبة القابلة للاسترداد لا تُحسب مصروفًا) */
const mtVr=()=>{const v=VATP();return (v>1?v/100:v)||0.15};
const mtExp=x=>x.exp||[];
const mtExNet=(e,vr)=>e.vatRec==='1'?r2((+e.total||0)/(1+vr)):r2(+e.total||0);
function mtProf(x){
  const vr=mtVr(),gross=mtCost(x),rev=r2(gross/(1+vr)),vat=r2(gross-rev);
  const L=mtExp(x),exTot=r2(L.reduce((a,e)=>a+(+e.total||0),0)),exNet=r2(L.reduce((a,e)=>a+mtExNet(e,vr),0)),exVat=r2(L.filter(e=>e.vatRec==='1').reduce((a,e)=>a+((+e.total||0)-mtExNet(e,vr)),0));
  const profit=r2(rev-exNet);return{vr,gross,rev,vat,exTot,exNet,exVat,profit,margin:rev>0?profit/rev:null,n:L.length};
}
const mtExpGate=x=>(!mtExp(x).length&&!x.expOk)?'سجّل مصروفات الطلب (مشتريات/عمالة) أو اضغط «تأكيد: لا توجد مصروفات» قبل الإقفال حتى يُحسب الربح بشكل صحيح':'';
function mtProfit(x){
  const p=mtProf(x),L=[...mtExp(x)].sort((a,b)=>String(a.date).localeCompare(String(b.date))),ro=typeof mtRO==='function'&&mtRO();
  const cls=p.profit<0?'late':p.margin!=null&&p.margin<0.1?'warn':'ok',pc=p.margin==null?'—':(p.margin*100).toFixed(1)+'%';
  const warn=!L.length&&!x.expOk?`<div class="admsg"><span class="ai">!</span><div><b>تنبيه إداري — لا توجد مصروفات مسجلة لهذا الطلب</b><br>سجّل مشتريات الطلب ومصاريفه، أو اضغط «تأكيد: لا توجد مصروفات»، وإلا لن يُسمح بإقفاله ولن يكون الربح دقيقًا.</div></div>`:'';
  const fr=x.kind==='free',over=!fr&&p.rev>0&&p.exNet>p.rev+0.005,near=!fr&&p.rev>0&&!over&&p.exNet>=p.rev*0.9;
  const ovw=over?`<div class="admsg"><span class="ai">!</span><div><b>تنبيه — المصروفات تجاوزت قيمة الطلب</b><br>المصروفات ${fm(p.exNet)} مقابل إيراد ${fm(p.rev)} (قبل الضريبة): خسارة ${fm(-p.profit)}. راجع التكلفة أو اعتمد عرضًا معدّلًا مع العميل.</div></div>`:near?`<div class="admsg"><span class="ai">!</span><div><b>تنبيه — اقتربت المصروفات من قيمة الطلب</b><br>تجاوزت ${Math.round(p.exNet/p.rev*100)}% من الإيراد وهامش الربح المتبقي ${fm(p.profit)} فقط.</div></div>`:'';
  const sumH=fr?`<div class="sum"><div><span>نوع الطلب</span><b>صيانة مجانية — لا إيراد</b></div><div><span>تكلفتها على كثيب (صافي المصروفات)</span><b><span class="ch warn">${fm(p.exNet)}</span></b></div></div>`:`<div class="sum"><div><span>صافي الإيراد (قبل الضريبة)</span><b>${fm(p.rev)}</b></div><div><span>صافي المصروفات</span><b>${fm(p.exNet)}</b></div><div><span>صافي الربح</span><b><span class="ch ${cls}">${fm(p.profit)}</span></b></div><div><span>هامش الربح</span><b>${pc}</b></div></div>`;
  return `<h3>${fr?'تكلفة الصيانة المجانية':'المصروفات والربحية'}</h3><p class="sub">سجّل المصروفات على مدار تنفيذ الطلب (حتى بعد التسليم)، ثم قدّم طلب الإقفال عند اكتمال الطلب وتسليمه.</p>${warn}${ovw}
${sumH}
${L.length?`<p class="sub">إجمالي فواتير المصروفات ${fm(p.exTot)} — منها ضريبة مستردة ${fm(p.exVat)} لا تدخل في المصروف.</p>`:''}
${ro?'':`<div class="acts"><button class="btn p" data-a="mtExAdd" data-i="${x.id}">+ إضافة مصروف / مشتريات</button><button class="btn" data-a="stkOutMt" data-i="${x.id}">صرف من المخزون</button>${!L.length&&!x.expOk?`<button class="btn" data-a="mtExOk" data-i="${x.id}">تأكيد: لا توجد مصروفات</button>`:''}${x.expOk&&!L.length?`<span class="ch ok">أُكِّد: لا مصروفات</span>`:''}</div>`}
${L.length?T([{h:'التاريخ',k:'d'},{h:'البيان',k:'t'},{h:'المورد / الفني',k:'t'},{h:'الإجمالي (شامل الضريبة)',k:'n'},{h:'الضريبة',k:'t'},{h:'صافي المصروف',k:'n'},{h:'مرفق',k:'t'},{h:'',k:'ac'}],L.map(e=>({cells:[fs_(e.date),esc(e.desc)+(e.cat?'<br><small>'+esc(e.cat)+'</small>':''),esc(e.supplier)||'—',fm(e.total),e.vatRec==='1'?'<span class="ch ok">مستردة</span>':'<span class="ch">غير مستردة</span>',fm(mtExNet(e,p.vr)),(e.files||[]).length?'📎 '+e.files.length:'—',ro?'':`<button class="btn sm" data-a="mtExEdit" data-i="${x.id}" data-e="${esc(e.id)}">تعديل</button> <button class="btn sm dng" data-a="mtExDel" data-i="${x.id}" data-e="${esc(e.id)}">حذف</button>`]}))):''}`;
}
const MT_EXCATS=['مواد وقطع غيار','عمالة وأجور','نقل','مقاول من الباطن','أدوات ومعدات','أخرى'];
function mtExpForm(id,eid){
  const x=mtById(id);if(!x)return;const ex=eid?mtExp(x).find(e=>e.id===eid):null;
  formDlg({title:(ex?'تعديل مصروف':'إضافة مصروف / مشتريات')+' — طلب '+x.no,save:'حفظ',vals:ex||{date:iso(TODAY),vatRec:'1',cat:MT_EXCATS[0]},fields:[
    {k:'date',l:'تاريخ الفاتورة / الصرف *',t:'date'},{k:'cat',l:'التصنيف',t:'select',opts:MT_EXCATS.map(c=>[c,c])},
    {k:'desc',l:'البيان (ماذا اشتُري / ما العمل) *',full:1},{k:'supplier',l:'المورد / الفني',dl:[...new Set(MT().flatMap(r=>mtExp(r).map(e=>e.supplier)).filter(Boolean))]},{k:'inv',l:'رقم الفاتورة'},
    {k:'total',l:'إجمالي الفاتورة شامل الضريبة (ريال) *',t:'number'},{k:'vatRec',l:'ضريبة القيمة المضافة',t:'select',opts:[['1','قابلة للاسترداد (لا تُحسب مصروفًا)'],['0','غير قابلة للاسترداد / بدون فاتورة ضريبية (تُحسب مصروفًا)']]},
    {...attF(),l:'المرفقات (صورة فاتورة المورد) *'}],
    onSave:o=>{if(!o.date)return 'أدخل التاريخ';if(!nm(o.desc))return 'اكتب بيان المصروف';if(!(+o.total>0))return 'أدخل مبلغ الفاتورة';
      if(attReq()&&!(o.files||[]).length&&!(ex&&(ex.files||[]).length))return 'المرفقات إلزامية: أرفق فاتورة المورد';
      const r=ex||{id:'e'+uid()};Object.assign(r,{date:o.date,cat:o.cat,desc:nm(o.desc),supplier:nm(o.supplier),inv:nm(o.inv),total:+o.total,vatRec:o.vatRec,files:(o.files&&o.files.length)?o.files:(r.files||[])});
      if(!ex)(x.exp=x.exp||[]).push(r);x.expOk=false;mtLog(x,(ex?'عُدّل':'أُضيف')+' مصروف: '+r.desc+' — '+fm(r.total));mtRefresh();{const pp=mtProf(x);toast(x.kind!=='free'&&pp.rev>0&&pp.exNet>pp.rev+0.005?'تنبيه: المصروفات تجاوزت قيمة الطلب — الطلب الآن خاسر بمقدار '+fm(-pp.profit):x.kind!=='free'&&pp.rev>0&&pp.exNet>=pp.rev*0.9?'تنبيه: المصروفات اقتربت من قيمة الطلب (هامش '+fm(pp.profit)+')':'تم حفظ المصروف')}}});
}
Object.assign(act,{
  mtExAdd:b=>mtExpForm(b.dataset.i),mtExEdit:b=>{const x=mtById(b.dataset.i),e=x&&mtExp(x).find(z=>z.id===b.dataset.e);if(e&&e.stk)return toast('هذا مصروف مصروف من المخزون — احذفه وأعد الصرف بالكمية الصحيحة');mtExpForm(b.dataset.i,b.dataset.e)},
  mtExDel:b=>arm(b,()=>{const x=mtById(b.dataset.i);if(!x)return;const e=mtExp(x).find(z=>z.id===b.dataset.e);x.exp=mtExp(x).filter(z=>z.id!==b.dataset.e);if(e&&e.stk)S.db.stkm=(S.db.stkm||[]).filter(z=>z.id!==e.stk);if(e)mtLog(x,'حُذف مصروف: '+e.desc+(e.stk?' (أُعيد للمخزون)':''));mtRefresh()}),
  mtExOk:b=>{const x=mtById(b.dataset.i);if(!x)return;x.expOk=true;mtLog(x,'تأكيد: لا توجد مصروفات لهذا الطلب');mtRefresh()}});
