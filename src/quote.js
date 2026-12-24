'use strict';
/* عروض الأسعار: عرض موجّه للمالك أو المستأجر، ترقيم على مستوى الشركة، تحويل إلى طلب صيانة */
const Q_=()=>S.db.quotes=S.db.quotes||[];
const QT_ST=[['draft','مسودة'],['approved','معتمد داخليًا'],['accepted','وافق العميل'],['rejected','مرفوض / ملغى']],QT_STL=Object.fromEntries(QT_ST);
const QT_TO=[['tenant','المستأجر'],['owner','المالك']],QT_TOL={tenant:'المستأجر',owner:'المالك'};
const QT_CO={cr:'1010773989',vat:'311175458400003',addr:'الرياض 13532-7868 — حي القيروان — طريق محمد بن عبدالعزيز العجاجي',addrEn:'Riyadh 13532-7868, Al-Qairawan District, Mohammed Bin Abdulaziz Al-Ajaji Street'};
const QT_INTRO='شكرًا لاختياركم شركة كثيب، تجدون أدناه عرض السعر الخاص بأعمال التعديل المطلوب تنفيذها في وحدتكم.';
Object.assign(S,{qt:{p:'',to:'',s:'',q:''}});
const qtN=v=>(+v||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const qtLine=(it,vr)=>{const base=+it.price||0,pct=it.vat!=null&&it.vat!==''?+it.vat:vr,vat=r2(base*pct/100);return{base,pct,vat,tot:r2(base+vat)}};
function qtCalc(q){const vr=VATP(),L=(q.items||[]).map(i=>qtLine(i,vr));return{L,base:r2(L.reduce((a,l)=>a+l.base,0)),vat:r2(L.reduce((a,l)=>a+l.vat,0)),tot:r2(L.reduce((a,l)=>a+l.tot,0))}}
const qtExp=q=>{const [y,m,d]=String(q.date||iso(TODAY)).slice(0,10).split('-').map(Number);return new Date(Date.UTC(y,m-1,d+(+q.valid||10))).toISOString().slice(0,10)};
function qtDoc(q){
  const k=qtCalc(q),pn=esc(pname(q.pid)),exp=q.exp||qtExp(q);
  const rows=(q.items||[]).map((it,i)=>{const l=k.L[i];return `<tr><td class="c">${i+1}</td><td class="ds">${esc(it.desc).replace(/\n/g,'<br>')}</td><td class="n">${qtN(l.base)}</td><td class="c">${l.pct}%</td><td class="n">${qtN(l.vat)}</td><td class="n">${qtN(l.tot)}</td></tr>`}).join('');
  const body=`<div class="qt-top"><div class="qt-meta"><div><span>رقم عرض السعر</span><b><bdi>${esc(q.no||'—')}</bdi></b></div><div><span>المشروع</span><b>${pn}</b></div><div><span>رقم الوحدة</span><b>${esc(q.unit)||'—'}</b></div><div><span>تاريخ عرض السعر</span><b><bdi>${esc(q.date)}</bdi></b></div><div><span>تاريخ انتهاء عرض السعر</span><b><bdi>${esc(exp)}</bdi></b></div></div>
<div class="qt-co"><b>شركة كثيب للتشغيل والصيانة</b><span>المملكة العربية السعودية</span><span>${QT_CO.addr}</span><span>(س.ت) <bdi>${QT_CO.cr}</bdi></span><span>(الرقم الضريبي) <bdi>${QT_CO.vat}</bdi></span></div></div>
<div class="qt-h">بيانات العميل <small>(${QT_TOL[q.to]||''})</small></div><div class="qt-cl"><div><span>الاسم</span><b>${esc(q.name)||'—'}</b></div><div><span>رقم الجوال</span><b><bdi>${esc(q.phone)||'—'}</bdi></b></div><div><span>رقم الهوية</span><b><bdi>${esc(q.idno)||'—'}</bdi></b></div></div>
<p class="qt-in">${esc(q.intro||QT_INTRO)}</p>
<table class="qt-tb"><thead><tr><th style="width:36px">#</th><th>البيان</th><th style="width:15%">السعر</th><th style="width:9%">نسبة الضريبة</th><th style="width:13%">قيمة الضريبة</th><th style="width:15%">الإجمالي</th></tr></thead><tbody>${rows}</tbody>
<tfoot><tr class="s"><td colspan="2">الإجمالي قبل الضريبة</td><td class="n">${qtN(k.base)}</td><td></td><td class="n">${qtN(k.vat)}</td><td class="n">${qtN(k.tot)}</td></tr><tr class="t"><td colspan="5">الإجمالي شامل الضريبة (ريال سعودي)</td><td class="n">${qtN(k.tot)}</td></tr></tfoot></table>
<p class="qt-tf">${esc(Fin.tafqeet(k.tot))}</p>${q.note?`<p class="qt-nt"><b>ملاحظة:</b> ${esc(q.note).replace(/\n/g,'<br>')}</p>`:''}
${q.status==='approved'||q.status==='accepted'?`<p class="qt-ap">اعتماد داخلي: ${esc(q.apBy||'الإدارة')} — <bdi>${esc(q.apDate||'')}</bdi>${q.status==='accepted'?' — وافق العميل بتاريخ <bdi>'+esc(q.acDate||'')+'</bdi>':''}</p>`:''}`;
  return docHtml({title:'عرض سعر <small style="font-size:.6em;font-weight:600">Quotation</small>',body,pid:q.pid});
}
function qtForm(id,pre){
  const old=id?Q_().find(x=>x.id===id):null,q=old||{date:iso(TODAY),valid:10,to:'tenant',status:'draft',items:[{desc:'',price:''}],intro:QT_INTRO,...(pre||{})};
  const pids=Object.entries(P()),f=(l,el,full)=>`<label class="${full?'full':''}">${l}${el}</label>`,inp=(i,v,t='text')=>t==='date'?dateField(i,v):`<input id="${i}" type="${t}" ${t==='number'?'step="0.01"':''} value="${esc(v??'')}">`;
  const itRow=(it,i)=>`<tr data-i="${i}"><td><textarea class="qi_d" rows="2" placeholder="بيان العمل / البند">${esc(it.desc||'')}</textarea></td><td><input class="qi_p" type="number" step="0.01" value="${esc(it.price??'')}" placeholder="قبل الضريبة"></td><td><input class="qi_v" type="number" step="0.01" value="${esc(it.vat??'')}" placeholder="${VATP()}"></td><td class="qi_t">—</td><td><button type="button" class="btn sm dng qi_x" aria-label="حذف البند">✕</button></td></tr>`;
  $('#frm').innerHTML=`<div class="dh"><h2>${old?'تعديل عرض السعر '+esc(old.no||''):'عرض سعر جديد'}</h2><button class="x" data-a="fclose" aria-label="إغلاق">✕</button></div>
<div class="fg">${f('المشروع<i class="rq">*</i>',`<select id="qt_pid">${pids.map(([k,p])=>`<option value="${esc(k)}"${k===q.pid?' selected':''}>${esc(p.name)}</option>`).join('')}</select>`)}
${f('رقم الوحدة<i class="rq">*</i> (من وحدات المشروع)',`<input id="qt_unit" list="qt_dl" autocomplete="off" value="${esc(q.unit||'')}"><datalist id="qt_dl"></datalist>`)}
${f('العرض موجَّه إلى',`<select id="qt_to">${QT_TO.map(([a,b])=>`<option value="${a}"${a===q.to?' selected':''}>${b}</option>`).join('')}</select>`)}
${f('تاريخ العرض',inp('qt_date',q.date,'date'))}${f('مدة الصلاحية (أيام)',inp('qt_valid',q.valid,'number'))}
<div class="full" id="qt_hint"></div>
${f('اسم العميل<i class="rq">*</i>',inp('qt_name',q.name))}${f('رقم الجوال',inp('qt_phone',q.phone))}${f('رقم الهوية / السجل',inp('qt_idno',q.idno))}
${f('نص المقدمة',`<textarea id="qt_intro" rows="2">${esc(q.intro||QT_INTRO)}</textarea>`,1)}
<div class="full"><span class="fl">بنود العرض<i class="rq">*</i> <small>(السعر قبل الضريبة؛ اترك النسبة فارغة لاستخدام ${VATP()}%)</small></span><table class="qt-ed"><thead><tr><th>البيان</th><th>السعر قبل الضريبة</th><th>نسبة الضريبة %</th><th>الإجمالي</th><th></th></tr></thead><tbody id="qt_items">${(q.items||[]).map(itRow).join('')}</tbody></table><button type="button" class="btn" id="qt_add">+ إضافة بند</button><div class="mtp ok" id="qt_sum" style="margin-top:8px"></div></div>
${f('ملاحظة (اختيارية، تظهر أسفل الجدول — مثل ما لا يشمله النطاق)',`<textarea id="qt_note" rows="2">${esc(q.note||'')}</textarea>`,1)}</div>
<div class="ft"><button class="btn p" id="qt_save">حفظ العرض</button><button class="btn" id="qt_pv" type="button">معاينة</button><button class="btn" data-a="fclose">إلغاء</button></div>`;
  if(!$('#frm').open)$('#frm').showModal();
  const g=i=>document.getElementById(i),tb=g('qt_items');
  const calc=()=>{let b=0,t=0;const vr=VATP();tb.querySelectorAll('tr').forEach(r=>{const l=qtLine({price:r.querySelector('.qi_p').value,vat:r.querySelector('.qi_v').value},vr);b+=l.base;t+=l.tot;r.querySelector('.qi_t').textContent=l.tot?qtN(l.tot):'—'});g('qt_sum').innerHTML=`قبل الضريبة: <b>${qtN(b)}</b> — الضريبة: <b>${qtN(t-b)}</b> — الإجمالي: <b>${qtN(t)}</b> ريال`};
  const dl=()=>{g('qt_dl').innerHTML=mtUnits(g('qt_pid').value).map(u=>`<option value="${esc(u)}">`).join('')};
  const fillName=force=>{const c=mtCtx(g('qt_pid').value,g('qt_unit').value.trim()),to=g('qt_to').value,nmv=to==='owner'?c.owner:c.tenant,h=g('qt_hint');
    if(force&&g('qt_unit').value.trim())g('qt_name').value=nmv||'';
    h.innerHTML=!g('qt_unit').value.trim()?'':nmv?`<div class="mtp ok">${QT_TOL[to]}: <b>${esc(nmv)}</b></div>`:`<div class="admsg"><span class="ai">!</span><div><b>لا يوجد ${to==='owner'?'مالك مسجّل':'مستأجر ساري'} لهذه الوحدة</b><br>اكتب اسم العميل يدويًا.</div></div>`};
  const collect=()=>({id:old?old.id:'',pid:g('qt_pid').value,unit:g('qt_unit').value.trim(),to:g('qt_to').value,date:g('qt_date').value||iso(TODAY),valid:+g('qt_valid').value||10,name:g('qt_name').value.trim(),phone:g('qt_phone').value.trim(),idno:g('qt_idno').value.trim(),intro:g('qt_intro').value.trim()||QT_INTRO,note:g('qt_note').value.trim(),
    items:[...tb.querySelectorAll('tr')].map(r=>({desc:r.querySelector('.qi_d').value.trim(),price:+r.querySelector('.qi_p').value||0,vat:r.querySelector('.qi_v').value===''?'':+r.querySelector('.qi_v').value})).filter(i=>i.desc||i.price)});
  tb.addEventListener('input',calc);tb.addEventListener('click',e=>{const x=e.target.closest('.qi_x');if(x&&tb.querySelectorAll('tr').length>1){x.closest('tr').remove();calc()}});
  g('qt_add').onclick=()=>{tb.insertAdjacentHTML('beforeend',itRow({desc:'',price:''},tb.children.length));calc();tb.lastElementChild.querySelector('.qi_d').focus()};
  g('qt_pid').onchange=()=>{dl();g('qt_unit').value='';fillName(false)};g('qt_unit').oninput=()=>fillName(true);g('qt_unit').onchange=()=>fillName(true);g('qt_to').onchange=()=>fillName(true);
  dl();calc();fillName(false);
  g('qt_pv').onclick=async()=>{const o=collect();o.no=old?old.no:(await docNo('QT',o,true))+' (مبدئي)';docPv(qtDoc({...old,...o,status:old?old.status:'draft'}),'معاينة عرض السعر',fname('عرض سعر',o.name,funit(o.unit),o.no)+'.pdf')};
  g('qt_save').onclick=async()=>{const o=collect();if(!o.unit)return toast('أدخل رقم الوحدة');if(!o.name)return toast('أدخل اسم العميل');if(!o.items.length||!o.items.some(i=>i.price>0))return toast('أضف بندًا واحدًا على الأقل بسعر');if(o.items.some(i=>!i.desc))return toast('اكتب بيان كل بند');
    if(old){Object.assign(old,o,{id:old.id});if(old.status==='approved'||old.status==='accepted'){old.status='draft';old.apBy='';old.apDate=''}}
    else{o.id='q'+uid();o.no=await docNo('QT',o);o.status='draft';o.created=iso(TODAY);o.by=S.cl&&S.cl.email||'';Q_().unshift(o)}
    persist();$('#frm').close();render();toast('تم حفظ عرض السعر '+(old?old.no:o.no))};
}
function vQuote(){
  const E=S.qt,sc=scopeSet(),all=Q_().filter(x=>!sc||sc.has(x.pid)),q=E.q.toLowerCase();
  const L=all.filter(x=>MS(E.p,x.pid)&&AO(E.to,z=>x.to===z)&&AO(E.s,z=>x.status===z)&&(!q||txt(x.no,x.unit,x.name,pname(x.pid),(x.items||[]).map(i=>i.desc).join(' ')).includes(q))).sort((a,b)=>String(b.date).localeCompare(String(a.date))||String(b.no).localeCompare(String(a.no)));
  const ro=typeof mtRO==='function'&&mtRO(),cols=[{h:'رقم العرض',k:'d'},{h:'المشروع',k:'t'},{h:'الوحدة',k:'t'},{h:'العميل',k:'t'},{h:'موجَّه إلى',k:'t'},{h:'التاريخ',k:'d'},{h:'قبل الضريبة',k:'n'},{h:'الإجمالي',k:'n'},{h:'الحالة',k:'t'},{h:'',k:'ac'}];
  const ex=x=>(x.exp||qtExp(x))<iso(TODAY)&&['draft','approved'].includes(x.status);
  const rws=L.map(x=>{const k=qtCalc(x);return{cells:['<b><bdi>'+esc(x.no)+'</bdi></b>',esc(pname(x.pid)),'<b>'+esc(x.unit)+'</b>',esc(x.name),QT_TOL[x.to]||'',fs_(x.date),fm(k.base),fm(k.tot),`<span class="ch ${x.status==='accepted'?'ok':x.status==='rejected'?'':x.status==='approved'?'warn':''}">${QT_STL[x.status]||''}</span>${ex(x)?' <span class="ch late">منتهي الصلاحية</span>':''}${x.mtId?' <span class="ch ok">حُوِّل لطلب</span>':''}`,
    `<button class="btn sm p" data-a="qtPrint" data-i="${esc(x.id)}">طباعة</button> <button class="btn sm" data-a="qtPdf" data-i="${esc(x.id)}">PDF</button>`+(ro?'':` <button class="btn sm" data-a="qtEdit" data-i="${esc(x.id)}">تعديل</button>${x.status==='draft'?` <button class="btn sm" data-a="qtApprove" data-i="${esc(x.id)}">اعتماد</button>`:''}${x.status==='approved'?` <button class="btn sm" data-a="qtAccept" data-i="${esc(x.id)}">موافقة العميل</button>`:''}${!x.mtId&&x.status!=='rejected'?` <button class="btn sm" data-a="qtToMt" data-i="${esc(x.id)}">تحويل لطلب صيانة</button>`:''}${x.status!=='rejected'&&!x.mtId?` <button class="btn sm" data-a="qtReject" data-i="${esc(x.id)}">رفض</button>`:''} <button class="btn sm dng" data-a="qtDel" data-i="${esc(x.id)}">حذف</button>`)]}});
  const tb=sum(L,x=>qtCalc(x).base),tt=sum(L,x=>qtCalc(x).tot);
  S.pm={title:'عروض الأسعار',sub:'عدد العروض: '+L.length,cols:cols.slice(0,9),rows:L.map(x=>{const k=qtCalc(x);return{cells:[x.no,pname(x.pid),x.unit,x.name,QT_TOL[x.to]||'',x.date,fm(k.base),fm(k.tot),QT_STL[x.status]||'']}}),foot:['الإجمالي ('+L.length+')','','','','','',fm(tb),fm(tt),''],footSpan:0};
  return `<h1>عروض الأسعار</h1><p class="sub">عروض أسعار موجَّهة للمالك أو المستأجر بترويسة كثيب وترقيم تسلسلي على مستوى الشركة. الاعتماد حاليًا داخلي، ويمكن تحويل العرض المعتمد إلى طلب صيانة بضغطة واحدة.</p>
<div class="bar"><button class="btn p" data-a="qtNew">+ عرض سعر جديد</button>${msel('qt.p',PL(),'كل المشاريع')}${msel('qt.to',QT_TO,'المالك والمستأجر')}${msel('qt.s',QT_ST,'كل الحالات')}<input type="search" id="qt_q" placeholder="بحث: رقم، وحدة، عميل، بيان" value="${esc(E.q)}">${pbtn('list')}</div>
<div class="kpis sm"><div class="kp static"><span>العروض</span><b>${L.length}</b></div><div class="kp static"><span>بانتظار الاعتماد</span><b>${all.filter(x=>x.status==='draft').length}</b></div><div class="kp static"><span>معتمدة / وافق العميل</span><b>${all.filter(x=>['approved','accepted'].includes(x.status)).length}</b></div><div class="kp static"><span>إجمالي القيمة (شامل الضريبة)</span><b>${fm(tt)}</b></div></div>
${rws.length?T(cols,rws,{foot:S.pm.foot}):'<p class="empty">لا توجد عروض أسعار. اضغط «+ عرض سعر جديد».</p>'}`;
}
VF.quote=vQuote;
document.addEventListener('input',e=>{if(e.target.id==='qt_q'){S.qt.q=e.target.value;render()}});
const qtBy=id=>Q_().find(x=>x.id===id);
Object.assign(act,{qtNew:()=>qtForm(),qtEdit:b=>qtForm(b.dataset.i),
  qtPrint:b=>{const q=qtBy(b.dataset.i);if(q)printArea(qtDoc(q),null,fname('عرض سعر',q.no,q.name||q.to,funit(q.unit)))},qtPdf:b=>{const q=qtBy(b.dataset.i);if(q)printArea(qtDoc(q),fname('عرض سعر',q.no,q.name||q.to,funit(q.unit))+'.pdf')},
  qtApprove:b=>{const q=qtBy(b.dataset.i);if(!q)return;q.status='approved';q.apBy=(S.cl&&S.cl.email)||'الإدارة';q.apDate=iso(TODAY);persist();render();toast('اعتُمد العرض داخليًا')},
  qtAccept:b=>{const q=qtBy(b.dataset.i);if(!q)return;q.status='accepted';q.acDate=iso(TODAY);persist();render();toast('سُجّلت موافقة العميل')},
  qtReject:b=>arm(b,()=>{const q=qtBy(b.dataset.i);if(!q)return;q.status='rejected';persist();render()}),
  qtDel:b=>arm(b,()=>{S.db.quotes=Q_().filter(x=>x.id!==b.dataset.i);persist();render();toast('حُذف العرض')}),
  qtToMt:b=>{const q=qtBy(b.dataset.i);if(!q)return;const k=qtCalc(q),c=mtCtx(q.pid,q.unit);
    mtForm(null,{qid:q.id,pid:q.pid,unit:q.unit,kind:'mod',cat:'تعديلات متعددة (أعمال متنوعة)',payer:q.to,desc:(q.items||[]).map((i,n)=>(n+1)+'- '+i.desc).join('\n')+'\n(عرض السعر رقم '+q.no+')',cost:k.tot,owner:q.to==='owner'?q.name:c.owner,tenant:q.to==='tenant'?q.name:c.tenant,req:q.to})}});
