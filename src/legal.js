'use strict';
/* خطاب المطالبة + ملف الإحالة للإدارة القانونية */
const LG_T={
  friendly:'بالإشارة إلى عقد الإيجار المبرم بيننا بشأن الوحدة {unit} في مشروع {project}، نفيدكم بأن سجلاتنا تُظهر وجود مبالغ إيجارية مستحقة وغير مسدّدة بإجمالي {amount} ريال، وتفاصيلها في الجدول أدناه.\nنأمل التكرّم بسداد المبلغ في موعد أقصاه {deadline}، وإن كان قد تم السداد فنأمل تزويدنا بما يثبت ذلك لتحديث سجلاتنا.\nشاكرين لكم حسن تعاونكم.',
  final:'بالإشارة إلى عقد الإيجار المبرم بيننا بشأن الوحدة {unit} في مشروع {project}، وإلى مطالباتنا السابقة، نفيدكم بأن المبالغ المستحقة وغير المسدّدة بلغت {amount} ريال، وتفاصيلها في الجدول أدناه.\nوعليه نطالبكم بسداد كامل المبلغ في موعد أقصاه {deadline}، وإلا فسنضطر إلى إحالة العقد إلى الإدارة القانونية لاتخاذ الإجراءات النظامية اللازمة لتنفيذه، مع احتفاظنا بكامل حقوقنا النظامية.\nنأمل المبادرة بالسداد تفاديًا لذلك.'};
const lgTpl=k=>(S.db.settings&&S.db.settings['dm_'+k])||LG_T[k];
function lgModel(pid,cid){
  const x=rows().find(z=>z.pid===pid&&z.c.id===cid);if(!x)return null;
  const late=(x.r.inst||[]).filter(i=>i.due>0.005&&(i.late||(i.date!=null&&i.date<TODAY)));
  const tot=sum(late,i=>i.due),tn=PR('tenants').find(r=>nm(r.name)===nm(x.c.tenant))||{};
  return{x,late,tot,tn};
}
const lgLate=m=>m.late.map(i=>({cells:[i.n,fd(i.date),fm(i.amount),fm(i.amount-i.due),'<b>'+fm(i.due)+'</b>',i.date!=null?Math.max(0,Math.floor((TODAY-i.date)/864e5))+' يومًا':'—']}));
const lgCols=[{h:'القسط',k:'d'},{h:'تاريخ الاستحقاق',k:'d'},{h:'قيمة القسط',k:'n'},{h:'المسدد',k:'n'},{h:'المتبقي',k:'n'},{h:'مدة التأخر',k:'t'}];
function lgLetter(m,kind,deadline,text){
  const x=m.x,fill=t=>t.replace(/\{unit\}/g,x.c.unit||'').replace(/\{project\}/g,x.pn||'').replace(/\{amount\}/g,fm(m.tot)).replace(/\{deadline\}/g,deadline);
  const paras=fill(text).split(/\n+/).map(p=>`<p class="lgp">${esc(p)}</p>`).join('');
  const body=`<div class="lgl"><div class="lgm"><div><span>التاريخ</span><b>${iso(TODAY)}</b></div><div><span>الرقم المرجعي</span><b>${typeof rpRef==='function'?rpRef('مطالبة '+x.c.unit):''}</b></div></div>
<p class="lgto">السيد / ${esc(x.c.tenant)||'—'} المحترم${m.tn.idno?' <small>(هوية/سجل: '+esc(m.tn.idno)+')</small>':''}</p>
<p class="lgsub"><b>الموضوع: ${kind==='final'?'مطالبة مالية نهائية':'مطالبة مالية'} — وحدة ${esc(x.c.unit)||''} / ${esc(x.pn)}</b></p>
<p class="lgp">السلام عليكم ورحمة الله وبركاته،،</p>${paras}
${T(lgCols,lgLate(m),{foot:['الإجمالي المطلوب','','','',fm(m.tot),''],footSpan:0})}
<p class="lgp">وتفضلوا بقبول فائق الاحترام والتقدير،،</p></div>
<div class="sgb" style="grid-template-columns:1fr 1fr 120px"><div><span>إدارة التحصيل</span><b>${esc((typeof rpWho==='function'&&rpWho())||'')}</b><i></i></div><div><span>المدير المفوّض</span><i></i></div><div class="stp"><span>الختم</span></div></div>`;
  return docHtml({title:kind==='final'?'خطاب مطالبة نهائية':'خطاب مطالبة',sub:'',body});
}
function lgDlg(pid,cid){
  const m=lgModel(pid,cid);if(!m)return toast('العقد غير موجود');if(!m.late.length)return toast('لا أقساط متأخرة على هذا العقد');
  const d7=iso(TODAY+7*864e5),cur={k:'friendly'};
  formDlg({title:'خطاب مطالبة — وحدة '+m.x.c.unit+' / '+m.x.c.tenant,save:'معاينة الخطاب وتسجيله',vals:{kind:'friendly',deadline:d7,text:lgTpl('friendly'),saveTpl:'no'},fields:[
    {t:'info',html:`<div class="sum"><div><span>المتأخر المطلوب</span><b>${fm(m.tot)}</b></div><div><span>الأقساط المتأخرة</span><b>${m.late.length}</b></div></div>`},
    {k:'kind',l:'نوع الخطاب',t:'select',opts:[['friendly','مطالبة ودّية'],['final','مطالبة نهائية قبل الإحالة']]},
    {k:'deadline',l:'آخر موعد للسداد (المهلة)',t:'date'},
    {k:'text',l:'نص الخطاب (قابل للتعديل — المتغيرات: {unit} {project} {amount} {deadline})',t:'area',full:1},
    {k:'saveTpl',l:'حفظ هذا النص كنص افتراضي لهذا النوع؟',t:'select',opts:[['no','لا'],['yes','نعم']]}],
    onSave:o=>{
      if(!o.deadline||o.deadline<iso(TODAY))return'حدّد مهلة اليوم أو لاحقًا';
      if(!(o.text||'').trim())return'نص الخطاب فارغ';
      if(o.saveTpl==='yes'){S.db.settings['dm_'+o.kind]=o.text}
      const html=lgLetter(m,o.kind,o.deadline,o.text);
      for(const n of FN())if(n.pid===pid&&n.cid===cid&&!n.closed&&(n.kind==='promise'||n.kind==='follow'))n.closed=1;
      FN_W().unshift({id:'f'+uid(),pid,cid,at:Date.now(),date:iso(TODAY),kind:'follow',until:o.deadline,inst:'',text:'أُصدر خطاب '+(o.kind==='final'?'مطالبة نهائية':'مطالبة ودّية')+' بمبلغ '+fm(m.tot)+' — المهلة حتى '+o.deadline,by:(S.cl&&S.cl.email)||''});
      persist();render();setTimeout(()=>docPv(html,'خطاب مطالبة',fname('خطاب مطالبة',m.x.c.tenant,funit(m.x.c.unit))+'.pdf'),120);
    }});
  setTimeout(()=>{const k=document.getElementById('ff_kind'),t=document.getElementById('ff_text');if(!k||!t)return;let edited=false;t.addEventListener('input',()=>edited=true);k.addEventListener('change',()=>{if(!edited)t.value=lgTpl(k.value)})},120);
}
function lgFile(pid,cid){
  const m=lgModel(pid,cid);if(!m)return toast('العقد غير موجود');
  const x=m.x,c=x.c,ch=fnChances(c.tenant),pay=[...(c.payments||[])].sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  const notes=fnOf(pid,cid).slice().reverse(),ct=typeof ctOf==='function'?ctOf(c.tenant).slice().reverse():[];
  const kv=(l,v)=>`<div><span>${l}</span><b>${v||'—'}</b></div>`;
  const prom=notes.filter(n=>n.kind==='promise');
  const body=`<h3>١. بيانات العقد والأطراف</h3><div class="sum">${kv('المشروع',esc(x.pn))}${kv('الوحدة',esc(c.unit))}${kv('المالك',esc(c.owner))}${kv('المستأجر',esc(c.tenant))}${kv('هوية / سجل المستأجر',esc(m.tn.idno||''))}${kv('جوال المستأجر',esc(m.tn.phone||''))}${kv('بداية العقد',esc(c.start||''))}${kv('نهاية العقد',esc(c.end||''))}${kv('إجمالي العقد',fm(x.r.total))}${kv('المسدد',fm(x.r.paid))}${kv('المتبقي',fm(x.r.rem))}${kv('عدد المرفقات',(c.files||[]).length)}</div>
<h3>٢. الأقساط المتأخرة</h3>${m.late.length?T(lgCols,lgLate(m),{foot:['الإجمالي المطلوب','','','',fm(m.tot),''],footSpan:0}):'<p>لا أقساط متأخرة.</p>'}
<h3>٣. الدفعات المسددة</h3>${pay.length?T([{h:'التاريخ',k:'d'},{h:'المبلغ',k:'n'},{h:'رقم السند',k:'t'},{h:'طريقة السداد',k:'t'}],pay.map(p=>({cells:[esc(p.date||'—'),fm(p.amount),esc(p.rno||p.sap||'—'),esc(p.method||'—')]})),{foot:['الإجمالي',fm(sum(pay,p=>+p.amount||0)),'',''],footSpan:0}):'<p>لا دفعات مسجّلة.</p>'}
<h3>٤. الفرص الممنوحة (الوعود)</h3><p>عدد الوعود التي أعطاها المستأجر: <b>${ch?ch.n:0}</b> — لم يلتزم بـ <b>${ch?ch.broken:0}</b> منها.</p>${prom.length?T([{h:'تاريخ الوعد',k:'d'},{h:'الموعود به',k:'d'},{h:'ملاحظة',k:'t'}],prom.map(n=>({cells:[esc(n.date),esc(n.until||'—'),esc(n.text||'')]})),{}):''}
<h3>٥. سجل المتابعة والمراسلات</h3>${(notes.length||ct.length)?T([{h:'التاريخ',k:'d'},{h:'النوع',k:'t'},{h:'التفاصيل',k:'t'}],[...notes.map(n=>({at:n.at,cells:[esc(n.date),esc(FN_L[n.kind]||''),esc((n.until?'حتى '+n.until+' — ':'')+(n.text||''))]})),...ct.map(n=>({at:n.at,cells:[esc(n.date),'تواصل — '+esc((CT_TL||{})[n.type]||''),esc(((CT_RL||{})[n.result]||'')+(n.promise?' (وعد '+n.promise+')':'')+(n.note?' — '+n.note:''))]}))].sort((a,b)=>(a.at||0)-(b.at||0)),{}):'<p>لا سجل.</p>'}
<h3>٦. المطلوب من الإدارة القانونية</h3><p class="lgp">اتخاذ الإجراءات النظامية اللازمة لتنفيذ العقد ومطالبة المستأجر بسداد المبلغ المستحق وقدره <b>${fm(m.tot)}</b> ريال، وما قد يستجد من مستحقات حتى تاريخ التنفيذ.</p>
<div class="sum"><div><span>رقم القضية / طلب التنفيذ</span><b>&nbsp;</b></div><div><span>تاريخ الإحالة</span><b>${iso(TODAY)}</b></div><div><span>المحامي المسؤول</span><b>&nbsp;</b></div></div>
<div class="sgb" style="grid-template-columns:1fr 1fr 120px"><div><span>أعدّه</span><b>${esc((typeof rpWho==='function'&&rpWho())||'')}</b><i></i></div><div><span>اعتمده</span><i></i></div><div class="stp"><span>الختم</span></div></div>`;
  docPv(docHtml({title:'ملف إحالة للإدارة القانونية',sub:esc(x.pn)+' — وحدة '+esc(c.unit)+' — '+esc(c.tenant),body}),'ملف إحالة',fname('ملف إحالة',c.tenant,funit(c.unit))+'.pdf');
}
Object.assign(act,{lgDm:b=>{const d=document.getElementById('fnd');if(d&&d.open)d.close();lgDlg(b.dataset.p,b.dataset.c)},lgFile:b=>{const d=document.getElementById('fnd');if(d&&d.open)d.close();lgFile(b.dataset.p,b.dataset.c)}});
