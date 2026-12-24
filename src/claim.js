/* نموذج المطالبة المالية (خطاب رسمي للمالك أو المستأجر) */
const CLM_BANK_KEY='kathib_claim_bank';
const clmBankDef=()=>{try{return JSON.parse(localStorage.getItem(CLM_BANK_KEY)||'null')||{}}catch(e){return{}}};
const n2c=v=>(+v||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
function claimDoc(o){
  const items=(o.items||[]).filter(i=>i&&(+i.due||0)>0.004||(+i.rem||0)>0.004),pn=pname(o.pid),tenant=o.party==='tenant';
  const rows=items.map((i,k)=>`<tr><td class="d">${k+1}</td><td>${esc(i.d)}</td><td class="d">${i.date?'<bdi>'+esc(i.date)+'</bdi>':'—'}</td><td class="n">${n2c(i.due)}</td><td class="n">${n2c(i.paid)}</td><td class="n"><b>${n2c(i.rem)}</b></td></tr>`).join('');
  const T0=items.reduce((a,i)=>a+(+i.due||0),0),TP=items.reduce((a,i)=>a+(+i.paid||0),0),TR=items.reduce((a,i)=>a+(+i.rem||0),0);
  const to=(o.to||'').trim(),pre=/^(السيد|السادة|السيدة)/.test(to)?'':(tenant&&/مؤسسة|شركة|مطعم|مطاعم|مكتب|معرض/.test(to)?'السادة / ':'السيد / ');
  const bank=(o.bene||o.iban||o.bank)?`<table class="clm-bk"><tr><th>اسم المستفيد</th><td>${esc(o.bene||'—')}</td><th>البنك</th><td>${esc(o.bank||'—')}</td></tr><tr><th>رقم الآيبان</th><td colspan="3"><bdi>${esc(o.iban||'—')}</bdi></td></tr></table>`:'';
  const body=`<div class="clm"><div class="clm-top"><div><span>الرقم</span><b><bdi>${esc(o.no||'—')}</bdi></b></div><div><span>التاريخ</span><b><bdi>${esc(o.date||iso(TODAY))}</bdi></b></div><div><span>المشروع</span><b>${esc(pn)}</b></div>${o.unit?`<div><span>الوحدة</span><b>${esc(o.unit)}</b></div>`:''}</div>
<p class="clm-to">${pre}<b>${esc(to||'—')}</b> <span>المحترم${/^السادة/.test(pre)?'ين':''}</span></p>
<p>السلام عليكم ورحمة الله وبركاته،،،</p>
<p class="clm-sb"><b>الموضوع: ${esc(o.subject||'مطالبة مالية')}</b></p>
<p>نفيدكم بأنه ${tenant?`بحسب سجلاتنا وعقد الإيجار المبرم بخصوص الوحدة${o.unit?' رقم ('+esc(o.unit)+')':''} بمشروع ${esc(pn)}`:`بحسب سجلاتنا الخاصة بالوحدة${o.unit?' رقم ('+esc(o.unit)+')':''} بمشروع ${esc(pn)}`}، يوجد مبلغ مستحق السداد على سيادتكم وفق البيان التالي:</p>
<table class="clm-tb"><thead><tr><th>#</th><th>البيان</th><th>الاستحقاق</th><th>المستحق</th><th>المسدد</th><th>المتبقي</th></tr></thead><tbody>${rows||'<tr><td colspan="6" class="d">لا توجد بنود</td></tr>'}</tbody></table>
<p class="an-tf">${esc(Fin.tafqeet(TR))}</p>
<p>لذا نأمل التكرم بسداد المبلغ المتبقي${o.deadline?' في موعد أقصاه <b><bdi>'+esc(o.deadline)+'</bdi></b>':' في أقرب وقت ممكن'}${bank?'، وذلك بالتحويل على الحساب التالي، مع تزويدنا بإشعار التحويل:':'.'}</p>${bank}
${o.note?`<p><b>ملاحظات:</b> ${esc(o.note)}</p>`:''}
<p>وفي حال تم السداد قبل استلام هذا الخطاب نأمل إفادتنا بما يثبت ذلك، شاكرين لكم حسن تعاونكم.</p>
<p class="clm-end">وتفضلوا بقبول فائق التحية والتقدير،،،</p>
<div class="clm-sg"><div><span>الإدارة المالية والأملاك</span>${o.signer?`<em>${esc(o.signer)}</em>`:''}<u></u></div><div class="stamp"><span>الختم</span><u></u></div></div></div>`;
  return {html:docHtml({title:'مطالبة مالية',sub:esc(pn)+(o.unit?' / '+esc(o.unit):''),body,pid:o.pid,co:'شركة كثيب للتشغيل والصيانة<small>الإدارة المالية والأملاك</small>'}),name:fname('مطالبة مالية',o.to,funit(o.unit)||pn)+'.pdf'};
}
/* pre: {pid,party,to,unit,subject,items:[{d,date,due,paid,rem}],note} */
function claimOpen(pre){
  const bk=clmBankDef(),lst=(pre.items||[]).filter(i=>(+i.rem||0)>0.004);
  const tot=lst.reduce((a,i)=>a+i.rem,0);
  if(!lst.length)return toast('لا توجد مبالغ متبقية للمطالبة بها');
  const dt=iso(TODAY);
  formDlg({title:'مطالبة مالية — '+(pre.party==='tenant'?'مستأجر':'مالك'),vals:{party:pre.party,to:pre.to,subject:pre.subject,deadline:'',bene:bk.bene||'شركة كثيب للتشغيل والصيانة',bank:bk.bank||'الجزيرة',iban:bk.iban||'0260100031695027530001SA',signer:bk.signer||'',note:pre.note||''},
    fields:[{t:'info',html:`<b>${esc(pre.unit?'وحدة '+pre.unit+' — ':'')}${lst.length} بند</b> · إجمالي المتبقي <b>${fm(tot)}</b>`},
      {k:'party',l:'موجّهة إلى',t:'select',opts:[['tenant','المستأجر'],['owner','المالك']]},{k:'to',l:'اسم المخاطَب'},{k:'subject',l:'الموضوع',full:1},{k:'deadline',l:'آخر موعد للسداد',t:'date'},{k:'signer',l:'اسم الموقّع'},
      {k:'bene',l:'اسم المستفيد'},{k:'bank',l:'البنك'},{k:'iban',l:'رقم الآيبان',full:1},{k:'note',l:'ملاحظات',t:'area',full:1}],
    save:'إصدار المطالبة',
    onSave:o=>{if(!o.to)return 'أدخل اسم المخاطَب';
      try{localStorage.setItem(CLM_BANK_KEY,JSON.stringify({bene:o.bene,bank:o.bank,iban:o.iban,signer:o.signer}))}catch(e){}
      const sn=String((S.db.claims||[]).filter(z=>z.date===dt).length+1).padStart(2,'0');
      const doc={...pre,...o,items:lst,date:dt,no:'M-'+dt.replace(/-/g,'').slice(2)+'-'+sn};
      const CL=(S.db.claims=S.db.claims||[]);CL.push({id:'cl'+uid(),no:doc.no,date:dt,pid:doc.pid,party:doc.party,to:doc.to,unit:doc.unit||'',subject:doc.subject,items:lst,total:Math.round(tot*100)/100,deadline:doc.deadline||'',bene:o.bene,bank:o.bank,iban:o.iban,signer:o.signer,note:o.note||'',status:'sent',by:(typeof auWho==='function'?auWho():'')});persist();
      setTimeout(()=>{S.rc={gen:()=>claimDoc(doc)};S.clm=doc;$('#frm').innerHTML=`<div class="dh"><h2>خطاب المطالبة</h2><button class="x" data-a="fclose" aria-label="إغلاق">✕</button></div><p style="padding:6px 4px">اختر طريقة إخراج الخطاب:</p><div class="ft"><button class="btn p" data-a="rcPrint">طباعة</button><button class="btn" data-a="rcPdf">حفظ PDF</button><button class="btn" data-a="claimWa">إرسال واتساب</button><button class="btn" data-a="claimLog">سجل المطالبات</button><button class="btn" data-a="fclose">إغلاق</button></div>`;if(!$('#frm').open)$('#frm').showModal()},30)}});
}
/* مصادر البيانات */
function claimRent(pid,cid){
  const p=P()[pid],c=p&&p.contracts.find(x=>x.id===cid);if(!c)return;const r=calc(c,MODE(),TODAY);
  const open=r.inst.filter(i=>(+i.due||0)>0.004&&i.status!=='paid');const late=open.filter(i=>i.late);const L=late.length?late:open;
  claimOpen({pid,party:'tenant',to:c.tenant||'',unit:c.unit,subject:'مطالبة بسداد '+(late.length?'دفعات إيجار متأخرة':'دفعات إيجار مستحقة')+' — وحدة '+c.unit,
    items:L.map(i=>({d:'قسط الإيجار رقم '+i.n,date:fd(i.date).replace(/<[^>]+>/g,''),due:i.amount,paid:i.paid,rem:i.due}))});
}
function claimMaint(id){
  const x=mtById(id);if(!x)return;const cx=mtCtx(x.pid,x.unit),ten=x.payer==='tenant',cost=mtCost(x),paid=ten?mtPaid(x):0;
  claimOpen({pid:x.pid,party:ten?'tenant':'owner',to:ten?(cx.tenant||''):(cx.owner||''),unit:x.unit,subject:'مطالبة بتكلفة '+(x.cat||mtKindL(x))+' — وحدة '+x.unit,
    items:[{d:(x.cat||mtKindL(x))+(x.desc?' — '+String(x.desc).slice(0,80):''),date:x.date||'',due:cost,paid,rem:Math.max(0,r2(cost-paid))}]});
}
function claimSv(pid,unit,dom){
  const L=SV().filter(x=>svIn(x,dom)&&x.pid===pid&&normU(x.unit)===normU(unit)&&svRem(x)>0.004);if(!L.length)return toast('لا توجد رسوم متبقية');
  const f=L[0],party=f.party==='owner'?'owner':'tenant',cx=mtCtx(pid,unit);
  claimOpen({pid,party,to:f.name||(party==='owner'?cx.owner:cx.tenant)||'',unit,subject:'مطالبة برسوم '+SV_DOM[dom].l+' — وحدة '+unit,
    items:L.map(x=>({d:svLab(x)+' '+x.year,date:x.due||'',due:+x.total||0,paid:svPaid(x),rem:svRem(x)}))});
}
function claimExt(){
  const z=cur();if(!z||!z.f)return;const f=z.f,c=z.c,L=f.inst.filter(i=>(+i.due||0)>0.004);
  claimOpen({pid:z.pid,party:'owner',to:c.owner||'',unit:c.unit,subject:'مطالبة برسوم إدارة الأملاك — وحدة '+c.unit,
    items:L.map(i=>({d:i.lease?'رسوم عقد إيجار':'إدارة أملاك — دفعة '+i.n,date:fd(i.date).replace(/<[^>]+>/g,''),due:i.amount,paid:i.paid,rem:i.due}))});
}
Object.assign(act,{claimRent:()=>claimRent(S.cur.pid,S.cur.cid),claimMt:b=>claimMaint(b.dataset.i),claimExt,claimSv:b=>claimSv(b.dataset.p,b.dataset.u,b.dataset.d)});

/* ===== واتساب + سجل المطالبات ===== */
const clmSt=z=>z.status==='paid'?['مسددة','ok']:z.status==='cancel'?['ملغاة','']:(z.deadline&&z.deadline<iso(TODAY)?['متأخرة','late']:['مرسلة','warn']);
function clmWaTxt(z){const pn=pname(z.pid),ten=z.party==='tenant';return `السلام عليكم ${z.to}،\nنفيدكم بوجود مبلغ مستحق ${ten?'على عقد إيجار':'متعلق بـ'}الوحدة ${z.unit||''} (${pn}) بإجمالي متبقٍ ${fm(z.total)} (${z.subject||'مطالبة مالية'}).${z.deadline?'\nنأمل السداد قبل '+z.deadline+'.':''}${z.iban?'\nالتحويل على: '+(z.bene||'')+' — '+(z.bank||'')+' — '+z.iban:''}\nرقم المطالبة: ${z.no}\nشاكرين تعاونكم.`}
function claimWa(z){
  z=z||S.clm;if(!z)return;const ph=z.party==='tenant'?(typeof tenPhone==='function'?tenPhone(z.to):''):(typeof ownPhone==='function'?ownPhone(z.to):'');
  formDlg({title:'إرسال المطالبة عبر واتساب',save:'فتح واتساب وإرسال',vals:{phone:ph||'',text:clmWaTxt(z)},fields:[{k:'phone',l:'الجوال (واتساب)',ph:'05xxxxxxxx'},{k:'text',l:'نص الرسالة (قابل للتعديل)',t:'area',full:1}],
    onSave:v=>{const n=waPhone(v.phone);if(!n||n.length<10)return 'أدخل رقم جوال صحيح للواتساب (مثل 05xxxxxxxx)';if(!v.text.trim())return 'نص الرسالة فارغ';
      native.openExt('https://wa.me/'+n+'?text='+encodeURIComponent(v.text)).then(ok=>{if(!ok)return toast('تعذّر فتح واتساب');const r=(S.db.claims||[]).find(x=>x.no===z.no);if(r){r.wa=iso(TODAY);persist()}toast('فُتح واتساب')})}});
  const ta=document.getElementById('ff_text');if(ta)ta.rows=8;
}
function claimLog(){
  const L=[...(S.db.claims||[])].sort((a,b)=>String(b.no).localeCompare(String(a.no)));
  const rows=L.map(z=>{const[st,cl]=clmSt(z);return{cls:cl==='late'?'late':'',cells:[fs_(z.date),'<bdi>'+esc(z.no)+'</bdi>',esc(pname(z.pid)),esc(z.unit||'—'),esc(z.to),fm(z.total),fs_(z.deadline),`<span class="ch ${cl}">${st}</span>${z.wa?' <small>واتساب '+esc(z.wa)+'</small>':''}`,
    `<span class="acs"><button class="btn sm" data-a="clmPrint" data-i="${z.id}">طباعة</button><button class="btn sm" data-a="clmPdf" data-i="${z.id}">PDF</button><button class="btn sm" data-a="clmWa" data-i="${z.id}">واتساب</button>${z.status==='paid'?`<button class="btn sm" data-a="clmSt" data-i="${z.id}" data-s="sent">إعادة فتح</button>`:z.status==='cancel'?'':`<button class="btn sm p" data-a="clmSt" data-i="${z.id}" data-s="paid">تم السداد</button><button class="btn sm" data-a="clmSt" data-i="${z.id}" data-s="cancel">إلغاء</button>`}</span>`]}});
  $('#stm').innerHTML=`<div class="dh"><div><h2>سجل المطالبات المالية</h2><p>${L.length} مطالبة · المتأخرة: ${L.filter(z=>clmSt(z)[1]==='late').length}</p></div><button class="x" data-a="sclose" aria-label="إغلاق">✕</button></div><div class="db">${L.length?T([{h:'التاريخ',k:'d'},{h:'الرقم',k:'t'},{h:'المشروع',k:'t'},{h:'الوحدة',k:'t'},{h:'المخاطَب',k:'t'},{h:'المتبقي',k:'n'},{h:'آخر موعد',k:'d'},{h:'الحالة',k:'t'},{h:'إجراءات',k:'ac'}],rows):'<p class="empty">لا توجد مطالبات صادرة بعد.</p>'}</div>`;
  try{$('#frm').close()}catch(e){}if(!$('#stm').open)$('#stm').showModal();
}
const clmById=id=>(S.db.claims||[]).find(x=>x.id===id);
Object.assign(act,{claimWa:()=>claimWa(),claimLog,clmWa:b=>{const z=clmById(b.dataset.i);if(z)claimWa(z)},
  clmPrint:b=>{const z=clmById(b.dataset.i);if(z){const r=claimDoc(z);printArea(r.html,null,r.name)}},clmPdf:b=>{const z=clmById(b.dataset.i);if(z){const r=claimDoc(z);printArea(r.html,r.name)}},
  clmSt:b=>{const z=clmById(b.dataset.i);if(!z)return;z.status=b.dataset.s;persist();claimLog()}});
