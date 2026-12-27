'use strict';
/* استيراد أرصدة رسوم المياه من ملف «ربط التطبيق»: المستحق حتى تاريخ والمسدد، مع تجاهل الرصيد الدائن (credit_amount = صفر) */
async function watImport(pre){
  const f=(pre&&pre.bytes)?pre:await native.openFile([{name:'Excel',extensions:['xlsx','xlsm','xls']}]);if(!f)return;
  let wb;try{wb=XLSX.read(f.bytes,{type:'array'})}catch(e){toast('تعذّرت قراءة الملف');return}
  let rows=null,hi=-1;
  for(const sn of [...wb.SheetNames.filter(n=>/ربط/.test(n)),...wb.SheetNames]){const R=XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,defval:'',raw:true}),h=R.findIndex(r=>r.some(c=>String(c).trim()==='unit_key'));if(h>=0){rows=R;hi=h;break}}
  if(!rows){toast('لم أجد ورقة «ربط التطبيق» (عمود unit_key). ارفع ملف رسوم المياه المعتمد.');return}
  const H=rows[hi].map(c=>String(c).trim()),ix=n=>H.indexOf(n),C={k:ix('unit_key'),p:ix('project_code'),u:ix('unit_no'),o:ix('owner_name'),ph:ix('phone'),h:ix('handover_date'),ex:ix('is_exempt'),a:ix('accrued_amount'),pd:ix('paid_amount'),b:ix('balance_due'),cr:ix('credit_amount'),t:ix('accrued_until')};
  if(C.p<0||C.u<0||C.a<0||C.pd<0){toast('أعمدة الملف ناقصة (project_code, unit_no, accrued_amount, paid_amount)');return}
  const dt=v=>{if(v===''||v==null)return '';if(typeof v==='number')return new Date(Math.round((v-25569)*864e5)).toISOString().slice(0,10);const m=String(v).trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);return m?m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0'):''};
  const num=v=>{const n=Number(String(v??'').replace(/[,٬\s]/g,''));return isFinite(n)?n:0};
  const projs=Object.entries(P()),pf=code=>projs.find(([k,p])=>new RegExp('(^|\\D)'+code+'(\\D|$)').test(pcode(k)+' '+p.name))||null;
  const good=[],bad=[],pm={};let credit=0,exempt=0,zero=0;
  rows.slice(hi+1).forEach((r,i)=>{
    const g=k=>C[k]>=0?r[C[k]]:'';const code=String(g('p')).trim(),unit=String(g('u')).trim();if(!code&&!unit)return;const n=hi+i+2;
    const pr=pf(code);if(!pr){bad.push('سطر '+n+': رمز المشروع «'+code+'» لا يطابق مشروعًا في التطبيق');return}
    if(!unit){bad.push('سطر '+n+': رقم الوحدة فارغ');return}
    const acc=r2(num(g('a'))),paid0=r2(num(g('pd'))),cr=r2(num(g('cr')));credit+=cr;
    const paid=Math.min(paid0,acc),isEx=/^(true|نعم|1)$/i.test(String(g('ex')).trim());if(isEx)exempt++;
    pm[pr[0]]=(pm[pr[0]]||0)+1;
    good.push({pid:pr[0],pn:pr[1].name,unit,hand:dt(g('h')),owner:String(g('o')).trim(),phone:String(g('ph')).trim(),acc,paid,until:dt(g('t'))||'2026-12-31',isEx});if(acc<=0)zero++;
  });
  if(!good.length){toast(bad.length?bad[0]:'لا توجد صفوف صالحة');return}
  const TYPE=SV_DOM.wat.type,year=+(good[0].until||'2026').slice(0,4);
  const exist=o=>{const p=P()[o.pid];return(p.units||[]).some(u=>normU(u.no)===normU(o.unit))||(p.contracts||[]).some(c=>normU(c.unit)===normU(o.unit))||FU().some(z=>z.pid===o.pid&&normU(z.no)===normU(o.unit))};
  const dupF=o=>SV().some(x=>x.pid===o.pid&&normU(x.unit)===normU(o.unit)&&x.type===TYPE&&+x.year===year&&x.party==='owner'&&(x.per||'سنوي')==='سنوي');
  const unsoldO=o=>watUnsold(o.owner||svPartyName(o.pid,o.unit,'owner')),unsold=good.filter(o=>o.acc>0&&unsoldO(o)).length;
  const todo=good.filter(o=>o.acc>0&&!dupF(o)&&!unsoldO(o)),dups=good.filter(o=>o.acc>0&&dupF(o)).length,newU=new Set(good.filter(o=>!exist(o)).map(o=>o.pid+'|'+normU(o.unit))).size;
  const tAcc=r2(sum(todo,o=>o.acc)),tPaid=r2(sum(todo,o=>o.paid)),tCr=r2(sum(good,o=>0));
  const html=`<div class="sum"><div><span>وحدات في الملف</span><b>${good.length}</b></div><div><span>رسوم ستُصدَر</span><b>${todo.length}</b></div><div><span>المستحق (حتى ${esc(good[0].until)})</span><b>${fm(tAcc)}</b></div><div><span>المسدد</span><b>${fm(tPaid)}</b></div><div><span>المتبقي للتحصيل</span><b>${fm(r2(tAcc-tPaid))}</b></div></div>
<p class="sub">الوحدات المعفاة أو بلا مستحق: ${zero} (لا يُصدَر لها رسم). وحدات جديدة ستُضاف لسجل الوحدات: ${newU}. رسوم مكررة ستُتخطى: ${dups}. وحدات غير مباعة (بلا مالك) لا تُحمَّل رسومًا وتُتخطى: ${unsold}.</p>
<p class="sub"><b>الرصيد الدائن:</b> ${fm(credit)} في الملف — <b>لا يُستورد</b> (يُعتبر صفرًا): يُسجَّل المسدد بحد أقصى المستحق، فلا يظهر على أي وحدة رصيد زائد أو مبلغ مطلوب ردّه.</p>
<p class="sub">المشاريع: ${Object.entries(pm).map(([k,n])=>esc(P()[k].name)+' ('+n+')').join('، ')}</p>${bad.length?'<div class="admsg"><span class="ai">!</span><div><b>صفوف لن تُستورد ('+bad.length+')</b><br>'+bad.slice(0,6).map(esc).join('<br>')+'</div></div>':''}`;
  formDlg({title:'مراجعة استيراد رسوم المياه',save:'استيراد '+todo.length+' رسم',vals:{},fields:[{t:'info',k:'i',html}],onSave:()=>{
    let nu=0,ni=0;const today=iso(TODAY);
    for(const o of good){
      let fu=FU().find(z=>z.pid===o.pid&&normU(z.no)===normU(o.unit));
      if(!exist(o)){fu={id:'f'+uid(),pid:o.pid,no:o.unit,owner:'',phone:'',amt:0};FU().push(fu);nu++}
      if(fu){if(o.owner&&!fu.owner)fu.owner=o.owner;if(o.phone&&!fu.phone)fu.phone=o.phone}
      if(o.hand){if(fu&&!fu.hand)fu.hand=o.hand;const pu0=((P()[o.pid]||{}).units||[]).find(z=>normU(z.no)===normU(o.unit));if(pu0&&!pu0.hand)pu0.hand=o.hand}
      if(!(o.acc>0)||dupF(o)||unsoldO(o))continue;
      const no=S.db.settings.nextSvc||1;S.db.settings.nextSvc=no+1;const vr=svVat();
      const x={id:'s'+uid(),no,pid:o.pid,unit:o.unit,type:TYPE,year,per:'سنوي',party:'owner',name:o.owner||svPartyName(o.pid,o.unit,'owner'),base:r2(o.acc/(1+vr/100)),vat:vr,total:o.acc,payee:'company',due:o.until,note:'مستحق حتى '+o.until+' — مرحَّل من ملف رسوم المياه المعتمد',pays:[],log:[{at:mtTime(),text:'استيراد رصيد رسوم المياه حتى '+o.until+': مستحق '+fm(o.acc)+'، مسدد '+fm(o.paid)}],created:today};
      if(o.paid>0)x.pays.push({id:'q'+uid(),rno:'',date:today,amount:o.paid,note:'',method:'',imp:1,sap:'',by:'owner'});
      SV().push(x);ni++}
    persist();render();toast('تم استيراد '+ni+' رسم مياه'+(nu?' و'+nu+' وحدة جديدة':''))}});
}

/* استيراد تواريخ استلام الوحدات من Excel (أعمدة: المشروع=رقم المشروع، الوحده، التاريخ أو السنه/الشهر/اليوم) */
async function hdImport(pre){
  const f=(pre&&pre.bytes)?pre:await native.openFile([{name:'Excel',extensions:['xlsx','xlsm','xls']}]);if(!f)return;
  let wb;try{wb=XLSX.read(f.bytes,{type:'array'})}catch(e){toast('تعذّرت قراءة الملف');return}
  const nz=s=>String(s??'').trim().replace(/[\u064B-\u065F\u0640]/g,'').replace(/ة/g,'ه'),dt=v=>{if(v===''||v==null)return '';if(typeof v==='number')return new Date(Math.round((v-25569)*864e5)).toISOString().slice(0,10);if(v instanceof Date)return v.toISOString().slice(0,10);const m=String(v).trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);return m?m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0'):''};
  let R=null,hi=-1;for(const sn of wb.SheetNames){const A=XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,defval:'',raw:true}),h=A.findIndex(r=>r.some(c=>nz(c)==='الوحده')&&r.some(c=>nz(c)==='المشروع'));if(h>=0){R=A;hi=h;break}}
  if(!R){toast('لم أجد عمودَي «المشروع» و«الوحدة» في الملف');return}
  const H=R[hi].map(nz),ix=n=>H.indexOf(n),C={p:ix('المشروع'),u:ix('الوحده'),d:ix('التاريخ'),y:ix('السنه'),m:ix('الشهر'),dd:ix('اليوم')};
  if(C.d<0&&(C.y<0||C.m<0||C.dd<0)){toast('لم أجد عمود «التاريخ» (أو السنة والشهر واليوم)');return}
  const projs=Object.entries(P()),pf=code=>projs.find(([k,p])=>new RegExp('(^|\\D)'+code+'(\\D|$)').test(pcode(k)+' '+p.name))||null;
  const good=[],bad=[],pm={};
  R.slice(hi+1).forEach((r,i)=>{const code=String(r[C.p]??'').trim(),unit=String(r[C.u]??'').trim();if(!code&&!unit)return;const n=hi+i+2;
    const pr=pf(code);if(!pr){bad.push('سطر '+n+': المشروع «'+code+'» لا يطابق مشروعًا في التطبيق');return}
    if(!unit){bad.push('سطر '+n+': رقم الوحدة فارغ');return}
    let d=C.d>=0?dt(r[C.d]):'';if(!d&&C.y>=0&&C.m>=0&&C.dd>=0&&r[C.y]&&r[C.m]&&r[C.dd])d=String(+r[C.y])+'-'+String(+r[C.m]).padStart(2,'0')+'-'+String(+r[C.dd]).padStart(2,'0');
    if(!d){bad.push('سطر '+n+': تاريخ غير صالح للوحدة '+unit);return}
    pm[pr[0]]=(pm[pr[0]]||0)+1;good.push({pid:pr[0],pn:pr[1].name,unit,d})});
  if(!good.length){toast(bad.length?bad[0]:'لا توجد صفوف صالحة');return}
  const find=o=>{const k=normU(o.unit),p=P()[o.pid];return{fu:FU().find(z=>z.pid===o.pid&&normU(z.no)===k),pu:(p.units||[]).find(z=>normU(z.no)===k)}};
  const ex=good.filter(o=>{const x=find(o);return x.fu||x.pu||(P()[o.pid].contracts||[]).some(c=>normU(c.unit)===normU(o.unit))}),miss=good.filter(o=>!ex.includes(o));
  const cur=o=>svHand(o.pid,o.unit),nw=ex.filter(o=>!cur(o)).length,chg=ex.filter(o=>cur(o)&&cur(o)!==o.d).length,same=ex.length-nw-chg;
  const html=`<div class="sum"><div><span>وحدات في الملف</span><b>${good.length}</b></div><div><span>تاريخ جديد</span><b>${nw}</b></div><div><span>تاريخ سيُغيَّر</span><b>${chg}</b></div><div><span>بلا تغيير</span><b>${same}</b></div></div>
<p class="sub">المشاريع: ${Object.entries(pm).map(([k,n])=>esc(P()[k].name)+' ('+n+')').join('، ')}</p>${miss.length?'<div class="admsg"><span class="ai">!</span><div><b>وحدات غير موجودة في التطبيق ('+miss.length+') — ستُتخطى</b><br>'+miss.slice(0,8).map(o=>esc(o.pn+' — '+o.unit)).join('<br>')+(miss.length>8?'<br>…':'')+'</div></div>':''}${bad.length?'<div class="admsg"><span class="ai">!</span><div><b>صفوف لن تُستورد ('+bad.length+')</b><br>'+bad.slice(0,6).map(esc).join('<br>')+'</div></div>':''}`;
  formDlg({title:'مراجعة استيراد تواريخ استلام الوحدات',save:'حفظ '+(nw+chg)+' تاريخ',vals:{},fields:[{t:'info',k:'i',html}],onSave:()=>{
    let n=0;for(const o of ex){const x=find(o);let fu=x.fu;if(!fu&&!x.pu){fu={id:'f'+uid(),pid:o.pid,no:o.unit,owner:'',phone:'',amt:0};FU().push(fu)}
      if(cur(o)===o.d)continue;if(fu)fu.hand=o.d;if(x.pu)x.pu.hand=o.d;n++}
    persist();render();toast('تم حفظ تواريخ الاستلام لـ '+n+' وحدة');return true}});
}
Object.assign(act,{watImp:()=>watImport(),hdImp:()=>hdImport()});
