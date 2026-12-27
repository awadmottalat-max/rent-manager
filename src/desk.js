'use strict';
/* الاستقبال: سجل الطرود والمبالغ المستلمة وطلبات الصيانة والنظافة الواردة، لكل مشروع.
   موظف الاستقبال لا يعدّل مباشرة: كل حركة تُرسَل للمحاسب (اعتماده = تأكيد الحركة) عبر نوع الاعتماد الحالي «تحصيل آخر». */
S.dk=S.dk||{p:'',k:'',s:'',q:''};
const DK_K=[['parcel','طرد'],['cash','استلام مبلغ']],DK_KL=Object.fromEntries(DK_K);
const DK_M=[['cash','نقدًا'],['pos','شبكة (نقاط بيع)']],DK_ML=Object.fromEntries(DK_M);
const DK_W=[['owner','المالك'],['tenant','المستأجر']],DK_WL=Object.fromEntries(DK_W);
const DK_PU=['إيجار','رسوم خدمات','رسوم مياه','صيانة / نظافة','أخرى'];
const DK=()=>{const sc=scopeSet();return(S.db.desk||[]).filter(x=>!sc||sc.has(x.pid))};
const dkCan=()=>!(S.cl&&S.cl.on&&S.cl.ro)||apprMode('other_pay');
function dkSave(rec,files,title){
  if(S.cl&&S.cl.on&&S.cl.ro){
    if(!apprMode('other_pay'))return 'حسابك لا يملك صلاحية تسجيل هذه الحركة';
    apSubmit('other_pay',rec.pid,title,+rec.amt||0,{desk:rec},files);return true;
  }
  rec.no=S.db.settings.nextDesk||1;S.db.settings.nextDesk=rec.no+1;if(rec.kind==='cash')rec.rno=nextRno();rec.by=(S.cl&&S.cl.name)||'';
  (S.db.desk=S.db.desk||[]).unshift(rec);persist();render();toast('تم تسجيل الحركة رقم '+rec.no);return true;
}
function dkForm(kind,pid){
  const PS=P(),pids=Object.keys(PS);if(!pids.length)return;
  const sc=scopeSet(),opts=pids.filter(i=>!sc||sc.has(i)).map(i=>[i,PS[i].name]);
  const base={pid:pid||opts[0][0],unit:'',date:iso(TODAY),who:'tenant',name:'',present:'yes',note:''};
  const cash=kind==='cash';
  formDlg({title:cash?'تسجيل استلام مبلغ':'تسجيل طرد وصل لعميل',save:'تسجيل',vals:cash?{...base,purpose:DK_PU[0],method:'cash',amt:''}:{...base,status:'desk'},fields:[
    {k:'pid',l:'المشروع',t:'select',opts},{k:'unit',l:'الوحدة',ph:'رقم الوحدة'},{k:'date',l:'التاريخ',t:'date'},
    {k:'who',l:cash?'المبلغ من':'الطرد لـ',t:'select',opts:DK_W},{k:'name',l:'اسم المالك / المستأجر'},
    ...(cash?[{k:'purpose',l:'سبب الاستلام',t:'select',opts:DK_PU.map(x=>[x,x])},{k:'method',l:'طريقة الاستلام',t:'select',opts:DK_M},{k:'amt',l:'المبلغ',t:'number'}]
      :[{k:'present',l:'هل العميل موجود؟',t:'select',opts:[['yes','موجود'],['no','غير موجود']]},{k:'status',l:'حالة الطرد',t:'select',opts:[['desk','لدى الاستقبال'],['delivered','سُلِّم للعميل']]}]),
    {k:'note',l:'ملاحظات',t:'area',full:1},attF()],
    onSave:o=>{if(!o.unit)return 'أدخل رقم الوحدة';if(cash&&!(+o.amt>0))return 'أدخل مبلغًا صحيحًا';
      if(attReq&&attReq()&&!(o.files||[]).length)return cash?'أرفق صورة الإيصال أو سند الشبكة':'أرفق صورة الطرد';
      const rec={id:'d'+uid(),kind:cash?'cash':'parcel',pid:o.pid,unit:String(o.unit).trim(),date:o.date,who:o.who,name:o.name||'',note:o.note||'',...(cash?{purpose:o.purpose,method:o.method,amt:+o.amt}:{present:o.present,status:o.status,...(o.status==='delivered'?{deliv:o.date}:{})})};
      const t=(cash?'استلام مبلغ '+fm(rec.amt)+' ('+DK_ML[rec.method]+')':'طرد')+' — وحدة '+rec.unit+' — '+(DK_WL[rec.who]||'')+(rec.name?' '+rec.name:'');
      return dkSave(rec,o.files,t)}});
}
function dkDeliver(id){
  const x=(S.db.desk||[]).find(z=>z.id===id);if(!x)return;
  formDlg({title:'تسليم الطرد — وحدة '+x.unit,save:'تسجيل التسليم',vals:{date:iso(TODAY),recv:x.name||''},fields:[{k:'date',l:'تاريخ التسليم',t:'date'},{k:'recv',l:'اسم المستلم'},attF()],
    onSave:o=>{if(attReq&&attReq()&&!(o.files||[]).length)return 'أرفق إثبات التسليم';
      if(S.cl&&S.cl.on&&S.cl.ro){if(!apprMode('other_pay'))return 'حسابك لا يملك صلاحية';apSubmit('other_pay',x.pid,'تسليم طرد رقم '+x.no+' — وحدة '+x.unit,0,{deskUpd:{id:x.id,set:{status:'delivered',deliv:o.date,recv:o.recv||''}}},o.files);return true}
      Object.assign(x,{status:'delivered',deliv:o.date,recv:o.recv||''});persist();render();toast('تم تسجيل التسليم');return true}});
}
{const _d=apDo;apDo=function(r){const pl=r.payload||{};
  if(r.kind==='other_pay'&&pl.desk){const L=S.db.desk=S.db.desk||[];if(L.some(z=>z.id===pl.desk.id))return true;const no=S.db.settings.nextDesk||1;S.db.settings.nextDesk=no+1;
    L.unshift({...pl.desk,no,...(pl.desk.kind==='cash'?{rno:nextRno()}:{}),ap:r.no,apBy:(r.log||[]).filter(l=>l.act==='approve').map(l=>l.name||apRoleL(l.role)||'').filter(Boolean).join('، '),by:r.created_name||''});persist();render();return true}
  if(r.kind==='other_pay'&&pl.deskUpd){const x=(S.db.desk||[]).find(z=>z.id===pl.deskUpd.id);if(!x)return false;Object.assign(x,pl.deskUpd.set);persist();render();return true}
  return _d(r)}}
function vDesk(){
  const F=S.dk,q=(F.q||'').trim(),sc=scopeSet(),A=!window.__hideAmt;
  let base=DK().filter(x=>MS(F.p,x.pid)),mts=(S.db.mreq||[]).filter(x=>x.status!=='cancel'&&MS(F.p,x.pid)&&(!sc||sc.has(x.pid)));
  const parcels=base.filter(x=>x.kind==='parcel'),cashes=base.filter(x=>x.kind==='cash'),inDesk=parcels.filter(x=>x.status==='desk');
  const sumM=m=>sum(cashes.filter(x=>x.method===m),x=>+x.amt||0);
  const mm=mts.filter(x=>x.kind!=='clean'),cl=mts.filter(x=>x.kind==='clean');
  const absent=base.filter(x=>x.kind==='parcel'&&x.present==='no').length;
  let L=base.filter(x=>(!F.k||x.kind===F.k)&&(!F.s||(F.s==='desk'?(x.kind==='parcel'&&x.status==='desk'):F.s==='absent'?x.present==='no':x.method===F.s))&&(!q||hitQ(q,x.unit,x.name,x.note,x.purpose)));
  const kp=(l,v,i,c)=>`<div class="kp static ${c||''}"><span>${l}</span><b>${v}</b><i>${i||''}</i></div>`;
  const kpis=`<div class="kpis sm">${kpf('كل الحركات',base.length,'dk.k','')}${kpf('الطرود',parcels.length,'dk.k','parcel',{i:inDesk.length+' لدى الاستقبال'})}${kpf('استلام مبالغ',cashes.length,'dk.k','cash')}${kp('طلبات الصيانة',mm.length,mm.filter(mtOpenQ).length+' مفتوح')}${kp('طلبات النظافة',cl.length,cl.filter(mtOpenQ).length+' مفتوح')}${A?kp('مستلم نقدًا',fm(sumM('cash')),'','g')+kp('مستلم بالشبكة',fm(sumM('pos')),'','g'):''}${kpf('عملاء غير موجودين',absent,'dk.s','absent')}</div>`;
  const cols=[{h:'رقم',k:'d'},{h:'التاريخ',k:'d'},{h:'المشروع',k:'t'},{h:'الوحدة',k:'t'},{h:'النوع',k:'t'},{h:'العميل',k:'t'},{h:'موجود؟',k:'t'},...(A?[{h:'المبلغ',k:'n'}]:[]),{h:'الطريقة / الحالة',k:'t'},{h:'الموظف',k:'t'},{h:'اعتماد',k:'d'},{h:'',k:'ac'}];
  const pn=id=>(P()[id]||{}).name||'';
  const cell=x=>[x.no,esc(x.date),esc(pn(x.pid)),'<b>'+esc(x.unit)+'</b>',DK_KL[x.kind]+(x.kind==='cash'?' — '+esc(x.purpose||''):''),esc((DK_WL[x.who]||'')+(x.name?' — '+x.name:'')),x.kind==='parcel'?(x.present==='no'?'غير موجود':'موجود'):'—',...(A?[x.kind==='cash'?fm(x.amt):'—']:[]),x.kind==='cash'?DK_ML[x.method]:(x.status==='delivered'?'سُلِّم '+esc(x.deliv||'')+(x.recv?' — '+esc(x.recv):''):'لدى الاستقبال'),esc(x.by||'—'),esc(x.ap?('#'+x.ap+(x.apBy?' '+x.apBy:'')):'—'),x.kind==='parcel'&&x.status==='desk'&&dkCan()?`<button class="btn sm" data-a="dkDeliver" data-i="${esc(x.id)}">تسليم</button>`:(x.kind==='cash'?`<button class="btn sm" data-a="dkRc" data-i="${esc(x.id)}">سند قبض</button>`:'')+(attOK()?' '+attBtn('dkAtt',`data-i="${esc(x.id)}"`,x.files):'')];
  const rws=L.map(x=>({cls:x.kind==='parcel'&&x.status==='desk'?'soon':'',cells:cell(x)}));
  S.pm={title:'سجل الاستقبال',sub:L.length+' حركة',cols:cols.slice(0,-1),rows:L.map(x=>({cells:cell(x).slice(0,-1).map(c=>String(c).replace(/<[^>]+>/g,''))})),foot:null};
  const sel=`${msel('dk.p',PL(),'كل المشاريع')}`;
  const btns=dkCan()?`<button class="btn p" data-a="dkNew" data-k="parcel">+ طرد</button><button class="btn p" data-a="dkNew" data-k="cash">+ استلام مبلغ</button><button class="btn" data-a="mtNew">+ طلب صيانة / نظافة</button>`:'';
  return`<h1>الاستقبال</h1><p class="sub">الطرود الواصلة للعملاء، والمبالغ المستلمة (نقدًا أو شبكة)، وطلبات الصيانة والنظافة. كل حركة من الاستقبال تُرسَل للمحاسب لاعتمادها وتأكيدها.</p><div class="bar">${sel}<input type="search" id="dk_q" placeholder="بحث: وحدة، عميل، ملاحظة" value="${esc(q)}">${btns}${pbtn('list')}</div>${kpis}${rws.length?T(cols,rws,{}):'<div class="card empty">لا توجد حركات.</div>'}`;
}
VF.desk=vDesk;VLAB.desk='الاستقبال';VICO.desk='package';
document.addEventListener('input',e=>{if(e.target.id==='dk_q'){S.dk.q=e.target.value;render()}});
Object.assign(act,{dkNew:b=>dkForm(b.dataset.k,S.view==='projfile'?S.pf.pid:''),dkDeliver:b=>dkDeliver(b.dataset.i)});

/* ---------- شاشة الاستقبال لموظف الاستقبال: مشروعه + تطبيقات مصغّرة + سجله ---------- */
S.rc=S.rc||{pid:''};
function vRcpt(all){
  const PS=P(),sc=scopeSet(),ids=Object.keys(PS).filter(i=>!sc||sc.has(i)).sort((a,b)=>String(PS[a].name).localeCompare(String(PS[b].name),'ar'));
  if(!ids.length)return'<div class="card empty">لا يوجد مشروع مُسنَد لحسابك. تواصل مع المالك.</div>';
  if(!PS[S.rc.pid])S.rc.pid=ids[0];const pid=S.rc.pid,p=PS[pid],td=iso(TODAY),A=!window.__hideAmt;
  S.dk.p=pid;const L=DK().filter(x=>x.pid===pid),mts=(S.db.mreq||[]).filter(x=>x.pid===pid&&x.status!=='cancel');
  const inDesk=L.filter(x=>x.kind==='parcel'&&x.status==='desk').length,today=L.filter(x=>x.date===td),cashT=sum(today.filter(x=>x.kind==='cash'),x=>+x.amt||0);
  const tile=(a,ic,t,s)=>`<button class="rcx" data-a="${a}"><em>${luIco(ic)}</em><b>${t}</b><small>${s}</small></button>`;
  const can=dkCan();
  const sw=ids.length>1?`<div class="rcsw">${ids.map(i=>`<button class="${i===pid?'on':''}" data-a="rcPick" data-p="${esc(i)}">${esc(PS[i].name)}</button>`).join('')}</div>`:'';
  const hero=`<div class="rch${p.img?' has':''}"${p.img?` style="background-image:linear-gradient(100deg,#06231fee 35%,#06231f55),url(${p.img})"`:''}><img class="pfl" src="${esc(projLogo(pid))}" alt=""><div class="pft"><small>${esc(S.cl&&S.cl.name?S.cl.name+' — ':'')}الاستقبال</small><h1>${esc(p.name)}</h1><p>${esc(p.address||'')}</p></div><div class="rcd"><b>${fd(td)}</b><span>${inDesk} طرد لدى الاستقبال</span></div></div>`;
  const tiles=can?`<section class="rcxs">${tile('rcParcel','package','تسجيل طرد','طرد وصل لمالك أو مستأجر')}${tile('rcCash','hand-coins','استلام مبلغ','نقدًا أو شبكة — يُرسَل للمحاسب')}${tile('rcMaint','wrench','طلب صيانة','يذهب لمشرف الصيانة')}${tile('rcClean','sparkles','طلب نظافة','يذهب لمشرف الصيانة')}</section>`:'';
  const kp=(l,v,c)=>`<div class="kp static ${c||''}"><span>${l}</span><b>${v}</b></div>`;
  const kpis=`<div class="kpis sm">${kp('طرود لدى الاستقبال',inDesk)}${kp('حركات اليوم',today.length)}${A?kp('مستلم اليوم',fm(cashT),'g'):''}${kp('طلبات صيانة مفتوحة',mts.filter(x=>x.kind!=='clean'&&mtOpenQ(x)).length)}${kp('طلبات نظافة مفتوحة',mts.filter(x=>x.kind==='clean'&&mtOpenQ(x)).length)}</div>`;
  const cols=[{h:'رقم',k:'d'},{h:'التاريخ',k:'d'},{h:'الوحدة',k:'t'},{h:'النوع',k:'t'},{h:'العميل',k:'t'},...(A?[{h:'المبلغ',k:'n'}]:[]),{h:'الحالة',k:'t'},{h:'اعتماد',k:'d'},{h:'',k:'ac'}];
  const cell=x=>[x.no,esc(x.date),'<b>'+esc(x.unit)+'</b>',DK_KL[x.kind]+(x.kind==='cash'?' — '+esc(x.purpose||''):''),esc((DK_WL[x.who]||'')+(x.name?' — '+x.name:'')+(x.kind==='parcel'?(x.present==='no'?' (غير موجود)':''):'')),...(A?[x.kind==='cash'?fm(x.amt):'—']:[]),x.kind==='cash'?DK_ML[x.method]:(x.status==='delivered'?'سُلِّم '+esc(x.deliv||''):'لدى الاستقبال'),esc(x.ap?'#'+x.ap:'—'),x.kind==='parcel'&&x.status==='desk'&&can?`<button class="btn sm" data-a="dkDeliver" data-i="${esc(x.id)}">تسليم</button>`:(x.kind==='cash'?`<button class="btn sm" data-a="dkRc" data-i="${esc(x.id)}">سند قبض</button>`:'')+(attOK()?' '+attBtn('dkAtt',`data-i="${esc(x.id)}"`,x.files):'')];
  const t1=L.length?T(cols,L.slice(0,50).map(x=>({cls:x.kind==='parcel'&&x.status==='desk'?'soon':'',cells:cell(x)})),{}):'<div class="card empty">لا توجد حركات بعد. ابدأ بتسجيل طرد أو استلام مبلغ.</div>';
  const mc=[{h:'رقم',k:'d'},{h:'الوحدة',k:'t'},{h:'النوع',k:'t'},{h:'الحالة',k:'t'},{h:'التاريخ',k:'d'}];
  const mr=mts.slice().sort((a,b)=>String(b.date).localeCompare(String(a.date))).slice(0,20).map(x=>({attrs:` data-a="mtOpen" data-i="${esc(x.id)}"`,cells:[x.no,'<b>'+esc(x.unit)+'</b>',esc(mtKindL(x)+(x.cat?' — '+x.cat:'')),esc((MT_ST.find(s=>s[0]===x.status)||[])[1]||''),esc(x.date||'')]}));
  S.pm=null;
  return sw+hero+tiles+kpis+`<h3>سجل الطرود والمبالغ</h3>${t1}<h3>طلبات الصيانة والنظافة</h3>${mr.length?T(mc,mr,{}):'<div class="card empty">لا توجد طلبات.</div>'}`;
}
VF.rcpt=vRcpt;VLAB.rcpt='الاستقبال';VICO.rcpt='concierge-bell';
Object.assign(act,{rcPick:b=>{S.rc.pid=b.dataset.p;render()},rcParcel:()=>dkForm('parcel',S.rc.pid),rcCash:()=>dkForm('cash',S.rc.pid),
  rcMaint:()=>mtForm(null,{pid:S.rc.pid,kind:'maint',req:'reception'}),rcClean:()=>mtForm(null,{pid:S.rc.pid,kind:'clean',req:'reception'})});

/* سند قبض لما يستلمه الاستقبال: نفس سند الإيجار والخدمات، بشعار كثيب وشعار المشروع */
function deskReceipt(id){
  const x=(S.db.desk||[]).find(z=>z.id===id);if(!x||x.kind!=='cash')return null;
  if(!x.rno&&!(S.cl&&S.cl.ro)){x.rno=nextRno();persist()}
  const pr=(P()[x.pid]||{}).name||'',pu=x.purpose||'',forTxt='سداد '+(pu==='إيجار'?'إيجار':pu)+' شقة '+x.unit+' مشروع '+pr;
  const from=x.name||(x.who==='owner'?'المالك':'المستأجر');
  return rcvDoc({date:x.date,amount:x.amt,rno:x.rno,method:DK_ML[x.method]||''},from,forTxt,esc(DK_ML[x.method]||'')+(x.note?' — '+esc(x.note):''),x.pid,x.unit);
}
Object.assign(act,{dkAtt:b=>{const i=b.dataset.i;attDlg('حركة استقبال',()=>(S.db.desk||[]).find(z=>z.id===i))},dkRc:b=>{const i=b.dataset.i;rcChoose(()=>deskReceipt(i))}});
