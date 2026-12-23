'use strict';
/* متابعة تحصيل الرسوم (خدمات + مياه): إعفاءات، طريقة سداد المالك، قالب واستيراد Excel لكل مشروع،
   وتقرير يفصل حسب طريقة السداد: سابق / العام المستهدف / مسدد / متبقٍ، وتاريخ الخصم من الإيجار. */
const FEE_M=[['deduct','خصم من الإيجار'],['direct','تحويل مباشر'],['union','اتحاد الملاك']];
const FEE_ML={...Object.fromEntries(FEE_M),tenant:'على المستأجر (تحصيل مباشر)',none:'طريقة السداد غير محددة'};
const FEE_ORD=['deduct','direct','union','tenant','none'];
const FEE_DT={svc:'رسوم خدمات',wat:'رسوم مياه'},FEE_DL={svc:'رسوم الخدمات',wat:'رسوم المياه'};
VLAB.fee='متابعة التحصيل';VICO.fee='gauge';
const feeExMap=()=>S.db.settings.feeEx=S.db.settings.feeEx||{};
const feeKey=(pid,u)=>pid+'|'+normU(u);
const feeAutoEx=(unit,owner)=>/^s/i.test(String(unit||'').trim())?'استديو (يبدأ بحرف S)':/كثيب/.test(String(owner||''))?'معرض داخلي (مالكه كثيب)':'';
const feeExempt=(pid,unit,owner)=>{const o=feeExMap()[feeKey(pid,unit)];if(o===true)return 'معفاة يدويًا';if(o===false)return '';return feeAutoEx(unit,owner)};
const feeOwnerRec=name=>PR('owners').find(r=>nzs(r.name)===nzs(name));
const feeMethodOf=name=>{const r=feeOwnerRec(name);return(r&&r.feeMethod)||''};
const feeFromOf=name=>{const r=feeOwnerRec(name);return(r&&r.feeFrom)||''};
const feeSetOwner=(name,m,from)=>{if(!nm(name))return;let r=feeOwnerRec(name);if(!r){if(!m&&!from)return;r={id:'r'+uid(),name:nm(name),phone:'',idno:'',email:'',addr:'',notes:''};PR('owners').push(r)}if(m!==undefined)r.feeMethod=m||undefined;if(from!==undefined)r.feeFrom=from||undefined};
const feeNum=v=>{if(typeof v==='number')return isFinite(v)?v:0;const s=String(v==null?'':v).replace(/[,٬\s]/g,'').replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c));if(s==='')return 0;const n=parseFloat(s);return isFinite(n)?n:NaN};
const feeMeth=s=>{s=String(s||'');return/خصم|ايجار|إيجار/.test(s)?'deduct':/اتحاد/.test(s)?'union':/تحويل|مباشر/.test(s)?'direct':''};
const feeUnitsSorted=pid=>mtUnits(pid).slice().sort((a,b)=>String(a).localeCompare(String(b),'ar',{numeric:true}));
Object.assign(S,{fe:{p:'',t:'',m:'',s:'',y:'',q:'',o:'',u:'',w:''}});

/* ---------- القالب ---------- */
function feeHeads(Y){return{p:'المشروع',u:'الوحدة',o:'المالك',t:'المستأجر الحالي',ex:'معفاة (نعم/لا)',
  sp:'رسوم الخدمات — متأخرات سابقة',spp:'رسوم الخدمات — المسدد من السابقة',sc:'رسوم الخدمات '+Y+' — المستحق',scp:'رسوم الخدمات '+Y+' — المسدد',
  wo:'رسوم المياه — على (مالك/مستأجر)',wp:'رسوم المياه — متأخرات سابقة',wpp:'رسوم المياه — المسدد من السابقة',wc:'رسوم المياه '+Y+' — المستحق',wcp:'رسوم المياه '+Y+' — المسدد',
  m:'طريقة سداد المالك (خصم من الإيجار / تحويل مباشر / اتحاد الملاك)'}}
function feeTplDlg(){
  const pids=Object.keys(P());if(!pids.length){toast('أضف مشروعًا أولًا');return}
  const nx=+iso(TODAY).slice(0,4)+1;
  formDlg({title:'قالب استحقاق الرسوم لمشروع',save:'إنشاء القالب',vals:{pid:MSV(S.fe.p)[0]||pids[0],y:String(S.fe.y||nx)},fields:[
    {k:'pid',l:'المشروع',t:'select',opts:pids.map(k=>[k,P()[k].name])},{k:'y',l:'عام الاستحقاق (مثل 2027)',t:'number'},{k:'lite',l:'نوع القالب',t:'select',opts:[['full','كامل: خدمات ومياه مع السابق'],['svc','رسوم الخدمات فقط للعام (بدون السابق)']]}],
    onSave:o=>{if(!/^\d{4}$/.test(String(o.y)))return 'السنة غير صحيحة';feeTplBuild(o.pid,+o.y,o.lite==='svc')}});
}
function feeTplLite(pid,Y,pre){
  const pn=P()[pid].name,vp=svVat(),cols=[{h:'المشروع',k:'t'},{h:'الوحدة',k:'t'},{h:'رقم البيع',k:'d'},{h:'المساحة',k:'n'},{h:'المالك',k:'t'},{h:'المستحق بدون ضريبة '+Y,k:'n'},{h:'ضريبة '+vp+'%',k:'n'},{h:'رسوم الخدمات '+Y+' — المستحق مع الضريبة',k:'n'},{h:'رسوم الخدمات '+Y+' — المسدد (مع الضريبة)',k:'n'},{h:'المتبقي '+Y,k:'n'},{h:'ملاحظات',k:'t'}];
  const src=pre||feeUnitsSorted(pid).filter(u=>!/^s/i.test(String(u).trim())).map(u=>{const cx=mtCtx(pid,u),un=(P()[pid].units||[]).find(z=>normU(z.no)===normU(u))||{};return{unit:u,sale:'',area:un.area||'',owner:cx.owner||un.owner||'',base:'',paid:''}});
  const rws=[];let n=0;const cr=5;
  for(const z of src){const r=cr+n;n++;const b=z.base===''||z.base==null?null:+z.base,pd=+z.paid||0,t=b==null?0:r2(b*(1+vp/100));
    rws.push({cells:[pn,z.unit,z.sale??'',z.area===''?'':+z.area||z.area,z.owner,b==null?'':b,{f:'IF(F'+r+'="","",ROUND(F'+r+'*'+vp+'/100,2))',v:b==null?'':r2(b*vp/100)},{f:'IF(F'+r+'="","",F'+r+'+G'+r+')',v:b==null?'':t},pd||'',{f:'IF(H'+r+'="","",H'+r+'-N(I'+r+'))',v:b==null?'':r2(t-pd)},z.note||'']})}
  const help=['كل وحدة في سطر. أدخل «المستحق بدون ضريبة» وسيُحسب الباقي تلقائيًا (الضريبة والإجمالي والمتبقي). «المسدد» يُدخل شاملًا الضريبة.','الاستديوهات (رقمها يبدأ بـ S) ليست ضمن هذا الملف ولا علاقة لها بالرسوم، والمستأجر لا يدخل في الرسوم (الرسوم على المالك).','إن كانت وحدة غير موجودة في المشروع فيعرض لك الاستيراد إضافتها تلقائيًا (برقمها ومالكها ومساحتها) كوحدة «غير متاحة للإيجار».','تاريخ الاستحقاق 01-01-'+Y+'.','الرسوم السابقة لا تُرفع هنا: تُدخل يدويًا من «رسوم الخدمات ← + مديونية سابقة».','ارفع الملف من «رسوم الخدمات ← متابعة التحصيل ← استيراد الاستحقاق» واختر «شاملة ضريبة القيمة المضافة».'];
  const sumC=i=>r2(rws.reduce((a,r)=>a+(+(r.cells[i]&&r.cells[i].v!==undefined?r.cells[i].v:r.cells[i])||0),0));
  const foot=['الإجمالي ('+rws.length+' وحدة)','','','','',sumC(5),sumC(6),sumC(7),sumC(8),sumC(9),''];
  return{pn,model:{sheets:[{name:'رسوم الخدمات '+Y,title:'رسوم الخدمات '+Y+' — '+pn,sub:rws.length+' شقة — المستحق بدون ضريبة، ثم الضريبة والإجمالي والمتبقي تُحسب تلقائيًا.',cols,rows:rws,foot},{name:'تعليمات',title:'تعليمات التعبئة',sub:'',cols:[{h:'التعليمات',k:'t'}],rows:help.map(t=>({cells:[t]})),foot:null}]}};
}
function feeTplModel(pid,Y){
  const H=feeHeads(Y),pn=P()[pid].name;
  const cols=[{h:H.p,k:'t'},{h:H.u,k:'t'},{h:H.o,k:'t'},{h:H.t,k:'t'},{h:H.ex,k:'t'},{h:H.sp,k:'n'},{h:H.spp,k:'n'},{h:H.sc,k:'n'},{h:H.scp,k:'n'},{h:H.wo,k:'t'},{h:H.wp,k:'n'},{h:H.wpp,k:'n'},{h:H.wc,k:'n'},{h:H.wcp,k:'n'},{h:H.m,k:'t'}];
  const rws=feeUnitsSorted(pid).map(u=>{const cx=mtCtx(pid,u),ex=feeExempt(pid,u,cx.owner);
    return{cells:[pn,u,cx.owner||'',cx.tenant||'',ex?'نعم':'','','','','','',  '','','','',feeMethodOf(cx.owner)?FEE_ML[feeMethodOf(cx.owner)]:'']}});
  const help=['كل وحدة في سطر. اترك الخانة فارغة إن لم يكن هناك مبلغ.','«معفاة»: عُبّئت «نعم» تلقائيًا للاستديوهات (رقمها يبدأ بـ S) وللوحدات التي مالكها «كثيب». غيّرها يدويًا إن لزم (نعم / لا).',
    'المتأخرات السابقة: إجمالي ما لم يُسدَّد قبل عام '+Y+'، و«المسدد من السابقة» ما سُدِّد منها. لمعرفة الحالة التاريخية لكل سنة استخدم الورقة التالية «تفصيل السنوات السابقة».',
    'رسوم المياه: «على» = مالك أو مستأجر (الافتراضي مالك). رسوم الخدمات دائمًا على المالك.','تاريخ الاستحقاق لعام '+Y+' هو 01-01-'+Y+'.',
    'طريقة سداد المالك اختيارية هنا؛ وتُحدَّد أيضًا من شاشة «متابعة التحصيل ← طرق سداد الملاك».','المبالغ في الملف: شاملة ضريبة القيمة المضافة افتراضيًا، ويمكن اختيار «قبل الضريبة» عند الاستيراد.'];
  const model={sheets:[
    {name:'الاستحقاق',title:'استحقاق الرسوم — '+pn+' — عام '+Y,sub:'عبّئ المبالغ ثم ارفع الملف من «متابعة التحصيل ← استيراد الاستحقاق».',cols,rows:rws,foot:null},
    {name:'تفصيل السنوات السابقة',title:'تفصيل الرسوم للسنوات السابقة (اختياري) — '+pn,sub:'سطر لكل وحدة ونوع رسم وسنة. إن عُبّئت هذه الورقة لوحدة ما فتُعتمد بدل عمود «متأخرات سابقة».',
      cols:[{h:'الوحدة',k:'t'},{h:'نوع الرسم (خدمات / مياه)',k:'t'},{h:'السنة',k:'t'},{h:'المبلغ المستحق',k:'n'},{h:'المسدد',k:'n'},{h:'ملاحظة',k:'t'}],rows:[],foot:null},
    {name:'تعليمات',title:'تعليمات التعبئة',sub:'',cols:[{h:'التعليمات',k:'t'}],rows:help.map(t=>({cells:[t]})),foot:null}]};
  return{model,pn};
}
async function feeTplBuild(pid,Y,lite){
  const{model,pn}=lite?feeTplLite(pid,Y):feeTplModel(pid,Y);let bytes;try{bytes=await native.xlsxBuild(model)}catch(e){bytes=null}
  if(!bytes){toast('تعذّر إنشاء القالب');return}
  const f=await native.saveFile(safe((lite?'رسوم-الخدمات-':'استحقاق-الرسوم-')+pn+'-'+Y)+'.xlsx',new Uint8Array(bytes));if(f)toast('تم حفظ القالب');
}

/* ---------- الاستيراد ---------- */
async function feeImport(pre){
  const f=(pre&&pre.bytes)?pre:await native.openFile([{name:'Excel',extensions:['xlsx','xlsm','xls']}]);if(!f)return;
  let wb;try{wb=XLSX.read(f.bytes,{type:'array'})}catch(e){toast('تعذّرت قراءة الملف');return}
  const grid=ws=>XLSX.utils.sheet_to_json(ws,{header:1,defval:'',raw:true});
  let main=null,detail=null;
  for(const n of wb.SheetNames){const g=grid(wb.Sheets[n]);const hi=g.findIndex(r=>r.some(c=>/^\s*(الوحدة|رقم\s*(ال)?(شقة|وحدة))/.test(String(c).replace(/\s+/g,' ')))&&r.some(c=>/المالك/.test(String(c))));
    if(hi>=0&&!main)main={g,hi};else{const hd=g.findIndex(r=>r.some(c=>/الوحدة/.test(String(c)))&&r.some(c=>/السنة/.test(String(c))));if(hd>=0&&!detail)detail={g,hi:hd}}}
  if(!main){toast('لم أجد صف العناوين (المشروع، الوحدة، المالك…). استخدم القالب.');return}
  const H=main.g[main.hi].map(c=>String(c).replace(/\s+/g,' ').trim()),cI=re=>H.findIndex(h=>re.test(h));
  const grp=(w)=>{const ix=H.map((h,i)=>w.test(h)?i:-1).filter(i=>i>=0),t=re=>ix.find(i=>re.test(H[i]));
    return{cu:ix.find(i=>/اتحاد/.test(H[i])),pp:t(/المسدد.*السابق|السابق.*المسدد/),pd:t(/متأخرات|سابق/),party:t(/على/),cp:ix.find(i=>/المسدد|المحص/.test(H[i])&&!/السابق|اتحاد/.test(H[i])),cd:ix.find(i=>/المستحق|الإجمالي|الاجمالي/.test(H[i])),ix}};
  // ترتيب الاختبار: المسدد من السابقة قبل المتأخرات
  const G={svc:grp(/الخدمات/),wat:grp(/المياه/)};
  for(const k of['svc','wat']){const g=G[k];if(g.pd!==undefined&&g.pd===g.pp)g.pd=g.ix.find(i=>/متأخرات/.test(H[i]))}
  const C={p:cI(/^المشروع/),u:cI(/^(الوحدة|رقم (ال)?(شقة|وحدة))/),o:cI(/^(اسم )?المالك/),t:cI(/المستأجر/),ex:cI(/معفا/),m:cI(/طريقة/),a:cI(/^المساحة/),sn:cI(/رقم البيع/)};
  const yrs=[...new Set(H.join(' ').match(/20\d\d/g)||[])].map(Number).sort();
  const Y=yrs.length?yrs[yrs.length-1]:+iso(TODAY).slice(0,4)+1;
  const projs=Object.entries(P()),pf=n=>{const k=nm(n);return projs.find(([,p])=>nm(p.name)===k)||projs.find(([,p])=>nm(p.name).includes(k)||k.includes(nm(p.name)))};
  const cell=(r,i)=>i>=0&&i!==undefined?r[i]:'';
  const bad=[],recs=[],dets=new Map(),exOv=[],meth=new Map(),stat={rows:0,exempt:0,noFee:0};
  const addBad=(n,m)=>bad.push('سطر '+n+': '+m);
  // التفصيل
  if(detail){const D=detail.g[detail.hi].map(c=>String(c).trim()),dI=re=>D.findIndex(h=>re.test(h));
    const dc={u:dI(/الوحدة/),t:dI(/نوع/),y:dI(/السنة/),a:dI(/المستحق|المبلغ/),p:dI(/المسدد/),p0:dI(/^المشروع/)};
    detail.g.slice(detail.hi+1).forEach((r,i)=>{const u=String(r[dc.u]??'').trim();if(!u)return;const n=detail.hi+i+2;
      const y=parseInt(String(r[dc.y]??'').replace(/\D/g,''),10);if(!(y>=2000&&y<Y)){addBad(n+' (تفصيل)','السنة يجب أن تكون قبل '+Y);return}
      const a=feeNum(r[dc.a]),p=feeNum(r[dc.p]);if(isNaN(a)||isNaN(p)){addBad(n+' (تفصيل)','مبلغ غير صحيح');return}
      const dom=/مياه|ماء/.test(String(r[dc.t]??''))?'wat':'svc',pn=dc.p0>=0?String(r[dc.p0]||'').trim():'';
      const key=normU(u)+'|'+dom;(dets.get(key)||dets.set(key,[]).get(key)).push({y,a,p,pn})})}
  const seenDet=new Set(),single=projs.length===1,newU=new Map();
  main.g.slice(main.hi+1).forEach((r,i)=>{
    const n=main.hi+i+2,pnm=String(cell(r,C.p)||'').trim();let u=String(cell(r,C.u)||'').trim();if(!pnm&&!u)return;if(/^\s*(الإجمالي|الاجمالي|المجموع)/.test(pnm+' '+u))return;
    const pr=pnm?pf(pnm):(single?projs[0]:null);if(!pr){addBad(n,'المشروع «'+pnm+'» غير موجود');return}
    if(!u){addBad(n,'رقم الوحدة فارغ');return}
    const pid=pr[0];
    {const cn=x=>String(x||'').replace(/[\s\/\-_\\]/g,'').toLowerCase(),us=mtUnits(pid),ex1=us.find(z=>normU(z)===normU(u));let ex2=null;if(!ex1){const m=us.filter(z=>cn(z)===cn(u));if(m.length===1)ex2=m[0]}if(ex1||ex2)u=ex1||ex2}
    if(!mtUnits(pid).some(z=>normU(z)===normU(u))){const ok=nzs(String(cell(r,C.o)||''));if(!ok){addBad(n,'الوحدة «'+u+'» غير موجودة في «'+pr[1].name+'» ولا مالك لها في الملف');return}
      newU.set(pid+'|'+normU(u),{pid,no:u,owner:String(cell(r,C.o)||'').trim(),area:cell(r,C.a),sale:cell(r,C.sn)})}
    stat.rows++;
    const cx=mtCtx(pid,u),owner=cx.owner||String(cell(r,C.o)||'').trim(),tenant=cx.tenant||String(cell(r,C.t)||'').trim();
    const exCell=String(cell(r,C.ex)||'').trim(),auto=!!feeAutoEx(u,owner);
    let ex=auto;if(/^(نعم|yes|y|1)$/i.test(exCell))ex=true;else if(/^(لا|no|n|0)$/i.test(exCell))ex=false;
    if(ex!==auto)exOv.push([pid,u,ex]);else exOv.push([pid,u,null]);
    const mm=feeMeth(cell(r,C.m));if(mm&&owner)meth.set(nzs(owner),{name:owner,m:mm});
    if(ex){stat.exempt++;return}
    let any=false;
    for(const dom of['svc','wat']){
      const g=G[dom];if(g.ix.length===0)continue;
      const party=dom==='wat'?(/مستأجر/.test(String(cell(r,g.party)||''))?'tenant':'owner'):'owner';
      const name=party==='tenant'?tenant:owner;
      const pd=feeNum(cell(r,g.pd)),pp=feeNum(cell(r,g.pp)),cd=feeNum(cell(r,g.cd)),cp=feeNum(cell(r,g.cp)),cu=feeNum(cell(r,g.cu));
      if([pd,pp,cd,cp,cu].some(isNaN)){addBad(n,'مبلغ غير صحيح في '+FEE_DL[dom]);return}
      const dk=normU(u)+'|'+dom,dl=dets.get(dk);
      if(dl&&!seenDet.has(pid+dk)){seenDet.add(pid+dk);for(const d of dl)if(d.a>0||d.p>0){recs.push({pid,unit:u,dom,party,name,fo:String(cell(r,C.o)||'').trim(),year:d.y,total:d.a,paid:d.p,due:d.y+'-01-01',lump:false});any=true}}
      else if(!dl&&(pd>0||pp>0)){recs.push({pid,unit:u,dom,party,name,fo:String(cell(r,C.o)||'').trim(),year:Y-1,total:pd,paid:pp,due:(Y-1)+'-01-01',lump:true});any=true}
      if(cd>0||cp>0||cu>0){recs.push({pid,unit:u,dom,party,name,fo:String(cell(r,C.o)||'').trim(),year:Y,total:cd,paid:cp,un:cu,due:Y+'-01-01',lump:false});any=true}
    }
    if(!any)stat.noFee++;
  });
  if(!recs.length&&!meth.size){toast(bad.length?bad[0]:'لا توجد رسوم في الملف');return}
  const key=o=>o.pid+'|'+normU(o.unit)+'|'+o.dom+'|'+o.year+'|'+o.party+'|'+(o.lump?'L':'');
  const find=o=>SV().find(x=>x.pid===o.pid&&normU(x.unit)===normU(o.unit)&&svDom(x)===o.dom&&+x.year===+o.year&&x.party===o.party&&!!x.lump===!!o.lump);
  let nNew=0,nUpd=0;for(const o of recs)find(o)?nUpd++:nNew++;
  const prev=recs.filter(o=>o.year<Y),cur=recs.filter(o=>o.year===Y),sm=(a,f)=>a.reduce((s,o)=>s+f(o),0);
  const byP=new Map();for(const o of recs){const k=P()[o.pid].name;byP.set(k,(byP.get(k)||0)+1)}
  const html=`<div class="sum"><div><span>وحدات في الملف</span><b>${stat.rows}</b></div><div><span>معفاة (تُتجاهل)</span><b>${stat.exempt}</b></div><div><span>سجلات رسوم جديدة</span><b>${nNew}</b></div><div><span>سجلات سيُحدَّث مبلغها</span><b>${nUpd}</b></div><div><span>متأخرات سابقة</span><b>${fm(sm(prev,o=>o.total))}</b></div><div><span>رسوم ${Y}</span><b>${fm(sm(cur,o=>o.total))}</b></div><div><span>المسدد (الكل)</span><b>${fm(sm(recs,o=>o.paid))}</b></div>${sm(recs,o=>o.un||0)>0?`<div><span>عبر اتحاد الملاك (لم يُستلم)</span><b>${fm(sm(recs,o=>o.un||0))}</b></div>`:''}<div><span>طرق سداد ستُحدَّد</span><b>${meth.size}</b></div></div>
<p class="sub">${[...byP].map(([k,v])=>esc(k)+': '+v+' سجل').join(' · ')}</p>${bad.length?`<div class="warnbox" style="display:block;margin:8px 0"><b>${bad.length} ملاحظة (لن تُستورد هذه الأسطر):</b><br>${bad.slice(0,8).map(esc).join('<br>')}${bad.length>8?'<br>…':''}</div>`:''}`;
  const nmD=new Set();for(const q of recs){const cx=mtCtx(q.pid,q.unit);if(q.party==='owner'&&q.fo&&cx.owner&&nzs(q.fo)!==nzs(cx.owner))nmD.add(q.pid+'|'+normU(q.unit))}
  const nNewU=[...newU.keys()].filter(k=>recs.some(o=>o.pid+'|'+normU(o.unit)===k)).length;
  formDlg({title:'مراجعة استيراد الاستحقاق',save:'استيراد',vals:{vat:'inc',addU:'yes',nm:'file'},fields:[{t:'info',k:'i',html:html+(nNewU?`<div class="warnbox" style="display:block;margin:8px 0"><b>${nNewU} وحدة غير موجودة في المشروع</b> (من الملف: رقم الوحدة والمالك والمساحة). اختر أدناه هل تُضاف إلى سجل الوحدات؛ وتُضاف «غير متاحة للإيجار» حتى لا تظهر في الشقق المتاحة.</div>`:'')},
    {k:'vat',l:'المبالغ في الملف',t:'select',opts:[['inc','شاملة ضريبة القيمة المضافة'],['exc','قبل الضريبة (تُضاف تلقائيًا)']],full:1},...(nmD.size?[{k:'nm',l:'أسماء الملاك ('+nmD.size+' وحدة تختلف كتابتها عن سجل التطبيق)',t:'select',opts:[['file','اعتماد الأسماء الواردة في الملف (وتحديث الوحدات بها)'],['app','إبقاء أسماء السجل الحالي']],full:1}]:[]),...(nNewU?[{k:'addU',l:'الوحدات الناقصة',t:'select',opts:[['yes','إضافتها إلى المشروع ثم استيراد رسومها'],['no','تجاهلها (لا تُستورد رسومها)']],full:1}]:[])],
    onSave:o=>{
      const vr=svVat();let c1=0,c2=0,cu=0;
      if(nNewU){for(const[k,nu]of newU){if(!recs.some(o=>o.pid+'|'+normU(o.unit)===k))continue;if(o.addU==='yes'){const pp=P()[nu.pid];(pp.units=pp.units||[]).push({id:'u'+uid(),no:nu.no,owner:nu.owner,type:'شقة',area:nu.area===''||nu.area==null?'':String(nu.area),rooms:'',askRent:'',avail:'no',availNote:'وحدة مباعة — أُضيفت من ملف الرسوم',notes:nu.sale!==''&&nu.sale!=null?'رقم البيع: '+nu.sale:''});cu++}}
        if(o.addU!=='yes')for(let i=recs.length-1;i>=0;i--)if(newU.has(recs[i].pid+'|'+normU(recs[i].unit)))recs.splice(i,1)}
      for(const [pid,u,v] of exOv){const m=feeExMap(),k=feeKey(pid,u);if(v===null)delete m[k];else m[k]=v}
      if(o.nm==='file'){const seen=new Set();for(const q of recs){if(q.party!=='owner'||!q.fo)continue;q.name=q.fo;const k=q.pid+'|'+normU(q.unit);if(seen.has(k))continue;seen.add(k);const un=(P()[q.pid].units||[]).find(z=>normU(z.no)===normU(q.unit));if(un&&nzs(un.owner)!==nzs(q.fo))un.owner=q.fo}}
      for(const q of recs){
        const tot=o.vat==='exc'?svTot(q.total):r2(q.total),base=o.vat==='exc'?r2(q.total):r2(q.total/(1+vr/100));
        let x=find(q);
        if(!x){const no=S.db.settings.nextSvc||1;S.db.settings.nextSvc=no+1;x={id:'s'+uid(),no,pid:q.pid,unit:q.unit,type:FEE_DT[q.dom],year:q.year,party:q.party,name:q.name,pays:[],log:[],created:iso(TODAY)};SV().push(x);c1++;svLog(x,'تم الاستيراد من Excel')}else c2++;
        Object.assign(x,{base,vat:vr,total:tot,due:q.due,payee:(feeMethodOf(q.name)==='union'||meth.get(nzs(q.name))?.m==='union')?'union':'company'});
        if(q.name&&(!x.name||o.nm==='file'&&q.party==='owner'))x.name=q.name;
        if(q.lump)x.lump=true;else delete x.lump;
        x.pays=(x.pays||[]).filter(p=>p.src!=='imp');
        const pv=o.vat==='exc'?svTot(q.paid):r2(q.paid);
        if(pv>0)x.pays.push({id:'q'+uid(),date:q.year<Y?q.due:iso(TODAY),amount:pv,note:'مسدد حسب ملف الاستيراد',src:'imp'});
        const uv=q.un>0?(o.vat==='exc'?svTot(q.un):r2(q.un)):0;
        if(uv>0)x.pays.push({id:'q'+uid(),date:iso(TODAY),amount:uv,note:'محوَّل لحساب اتحاد الملاك — لم يُستلم (حسب ملف الاستيراد)',src:'imp',via:'union',conf:false});
      }
      for(const v of meth.values())feeSetOwner(v.name,v.m);
      persist();render();toast('تم الاستيراد: '+c1+' جديد، '+c2+' محدَّث'+(cu?' — وأُضيفت '+cu+' وحدة':''))}});
}

/* ---------- طرق سداد الملاك ---------- */
function feeMethodsDlg(){
  const O=[];
  for(const o of peopleIndex().values()){
    const us=new Map();for(const x of o.own)us.set(feeKey(x.pid,x.c.unit),{pid:x.pid,pn:x.pn,u:x.c.unit});for(const v of o.vac)us.set(feeKey(v.pid,v.u.no),{pid:v.pid,pn:v.pn,u:v.u.no});
    const L=[...us.values()].filter(z=>!feeExempt(z.pid,z.u,o.name));if(!L.length)continue;O.push({o,L})}
  O.sort((a,b)=>a.o.name.localeCompare(b.o.name,'ar'));
  if(!O.length){toast('لا يوجد ملاك لتحديد طرق السداد');return}
  const opt=(a,v)=>a.map(([k,l])=>`<option value="${k}"${v===k?' selected':''}>${esc(l)}</option>`).join('');
  const html=`<p class="sub">حدّد لكل مالك طريقة سداد الرسوم مرة واحدة. عند «خصم من الإيجار» يمكنك تحديد وحدة أخرى للمالك يُخصم من إيجارها (وإلا يُخصم من أول دفعة قادمة لوحدة الرسم نفسها).</p>
<div class="bar"><input type="search" id="fm_q" placeholder="ابحث باسم المالك" autocomplete="off"></div>
<div class="tw" style="max-height:52vh;overflow:auto"><table><thead><tr><th>المالك</th><th>الوحدات</th><th>طريقة السداد</th><th>يُخصم من وحدة</th></tr></thead><tbody>${O.map(({o,L})=>{const m=feeMethodOf(o.name),fr=feeFromOf(o.name);
    return `<tr data-n="${esc(o.name)}" data-s="${esc(nzs(o.name))}"><td><b>${esc(o.name)}</b></td><td>${L.length}</td><td><select class="fm_m"><option value="">— غير محددة —</option>${opt(FEE_M,m)}</select></td><td><select class="fm_f"><option value="">تلقائي (وحدة الرسم)</option>${L.map(z=>`<option value="${esc(z.pid+'|'+z.u)}"${fr===z.pid+'|'+z.u?' selected':''}>${esc(z.pn)} / ${esc(z.u)}</option>`).join('')}</select></td></tr>`}).join('')}</tbody></table></div>`;
  formDlg({title:'طرق سداد الرسوم للملاك',save:'حفظ',vals:{},fields:[{t:'info',k:'i',html}],onSave:()=>{
    let n=0;for(const tr of document.querySelectorAll('#frm tr[data-n]')){const name=tr.dataset.n,m=tr.querySelector('.fm_m').value,f=tr.querySelector('.fm_f').value;
      if(m!==feeMethodOf(name)||f!==feeFromOf(name)){feeSetOwner(name,m,m==='deduct'?f:'');n++}}
    persist();render();toast(n?'تم حفظ '+n+' تعديل':'لا تغييرات')}});
}
document.addEventListener('input',e=>{if(e.target.id==='fm_q'){const q=e.target.value;document.querySelectorAll('#frm tr[data-s]').forEach(tr=>{tr.style.display=!q.trim()||smartHit(tr.dataset.s,q)?'':'none'})}});

/* ---------- التقرير ---------- */
const feeYears=()=>[...new Set(SV().map(x=>+x.year).filter(Boolean))].sort((a,b)=>b-a);
function feeTargetYear(){const E=S.fe;if(E.y)return+E.y;const Y=feeYears(),nx=+iso(TODAY).slice(0,4)+1;return Y.includes(nx)?nx:(Y[0]||nx)}
function feeUpcoming(){
  const M=new Map(),OU=new Map();
  for(const x of rows()){if(x.ext)continue;const k=x.pid+'|'+normU(x.c.unit);
    for(const i of x.r.inst||[]){if(!(i.due>0.005)||i.date==null)continue;const o=M.get(k)||{up:null,od:null};
      if(i.date>=TODAY){if(o.up==null||i.date<o.up)o.up=i.date}else if(o.od==null||i.date<o.od)o.od=i.date;M.set(k,o)}
    const ok=nzs(x.c.owner);if(ok){const a=OU.get(ok)||[];a.push({k,pid:x.pid,unit:x.c.unit});OU.set(ok,a)}}
  return{M,OU};
}
function feeDed(UP,pid,unit,owner){
  const from=feeFromOf(owner),tryK=(p,u,src)=>{const o=UP.M.get(p+'|'+normU(u));return o&&o.up!=null?{pid:p,unit:u,date:o.up,src}:null};
  if(from){const[fp,fu]=from.split('|');const r=tryK(fp,fu,'from');if(r)return r}
  let r=tryK(pid,unit,'self');if(r)return r;
  let best=null;for(const c of UP.OU.get(nzs(owner))||[]){const q=tryK(c.pid,c.unit,'other');if(q&&(!best||q.date<best.date))best=q}
  if(best)return best;
  const o=UP.M.get(pid+'|'+normU(unit));return o&&o.od!=null?{pid,unit,date:o.od,src:'self',late:true}:null;
}
function feeModel(){
  const E=S.fe,Y=feeTargetYear(),sc=typeof scopeSet==='function'?scopeSet():null,pn=id=>(P()[id]||{}).name||'—';
  const UP=feeUpcoming(),M=new Map();
  for(const x of SV()){
    if(sc&&!sc.has(x.pid))continue;if(!MS(E.p,x.pid))continue;const dom=svDom(x);if(!AO(E.t,z=>z===dom))continue;if(+x.year>Y)continue;
    const k=x.pid+'|'+normU(x.unit)+'|'+dom+'|'+x.party;let o=M.get(k);
    if(!o){const cx=mtCtx(x.pid,x.unit);o={k,pid:x.pid,unit:x.unit,dom,party:x.party,owner:(x.party==='owner'?(cx.owner||x.name):cx.owner)||'',who:x.name||'',recs:[]};M.set(k,o)}o.recs.push(x)}
  const all=[];
  for(const o of M.values()){
    const pv=o.recs.filter(x=>+x.year<Y),cu=o.recs.filter(x=>+x.year===Y);
    o.pd=sum(pv,x=>+x.total||0);o.pp=sum(pv,x=>Math.min(svPaid(x),+x.total||0));o.pr=sum(pv,svRem);
    o.cd=sum(cu,x=>+x.total||0);o.cp=sum(cu,x=>Math.min(svPaid(x),+x.total||0));o.cr=sum(cu,svRem);o.rem=r2(o.pr+o.cr);
    o.method=o.party==='tenant'?'tenant':(feeMethodOf(o.owner)||'none');
    o.ex=feeExempt(o.pid,o.unit,o.owner);
    o.dueMin=o.recs.filter(x=>svRem(x)>0.005&&x.due).map(x=>x.due).sort()[0]||'';
    o.late=o.rem>0.005&&(o.pr>0.005||(o.dueMin&&pd(o.dueMin)<TODAY));
    o.ded=o.method==='deduct'&&o.rem>0.005?feeDed(UP,o.pid,o.unit,o.owner):null;
    o.yrs=o.recs.filter(x=>svRem(x)>0.005&&+x.year<Y).map(x=>x.lump?'سابقة':x.year).join('، ');
    if(o.ex&&o.rem<=0.005&&!o.recs.length)continue;
    all.push(o)}
  const q=E.q,stOk=(o,z)=>z==='open'?o.rem>0.005:z==='late'?o.late:z==='prev'?o.pr>0.005:z==='due'?(o.rem>0.005&&!o.late):z==='paid'?o.rem<=0.005:true;
  const hay=o=>[o.unit,o.owner,o.who,pn(o.pid),FEE_DL[o.dom],FEE_ML[o.method],o.party==='tenant'?'مستأجر':'مالك',o.rem<=0.005?'مسدد بالكامل':'غير مسدد',o.recs.map(x=>x.year).join(' ')].join(' ');
  const A=all.filter(o=>(!q||smartHit(hay(o),q))&&AO(E.o,z=>nzs(z)===nzs(o.owner||o.who))&&AO(E.u,z=>normU(z)===normU(o.unit))&&AO(E.w,z=>z===o.party));
  const L=A.filter(o=>AO(E.m,z=>z===o.method)&&AO(E.s,z=>stOk(o,z)));
  L.sort((a,b)=>FEE_ORD.indexOf(a.method)-FEE_ORD.indexOf(b.method)||pn(a.pid).localeCompare(pn(b.pid),'ar')||String(a.unit).localeCompare(String(b.unit),'ar',{numeric:true}));
  return{Y,A,L,pn,all};
}
function vFee(){
  const E=S.fe,{Y,A,L,pn,all}=feeModel(),td=iso(TODAY),ro=!!(S.cl&&S.cl.ro);
  const T3=(a,f)=>a.reduce((s,o)=>s+f(o),0),tot={pd:T3(A,o=>o.pd),pp:T3(A,o=>o.pp),pr:T3(A,o=>o.pr),cd:T3(A,o=>o.cd),cp:T3(A,o=>o.cp),cr:T3(A,o=>o.cr)};
  const kp=(l,v,i,c)=>`<div class="kp static ${c||''}"><span>${l}</span><b>${v}</b><i>${i||''}</i></div>`;
  const cols=[{h:'المشروع',k:'t'},{h:'الوحدة',k:'t'},{h:'المالك',k:'t'},{h:'النوع',k:'t'},{h:'على',k:'t'},{h:'السابق: المستحق',k:'n'},{h:'السابق: المسدد',k:'n'},{h:'السابق: المتبقي',k:'n'},{h:Y+': المستحق',k:'n'},{h:Y+': المسدد',k:'n'},{h:Y+': المتبقي',k:'n'},{h:'إجمالي المتبقي',k:'n'},{h:'الخصم من الإيجار',k:'t'},{h:'الحالة',k:'t'}];
  const dedCell=o=>{if(o.method!=='deduct')return '—';if(o.rem<=0.005)return '—';if(!o.ded)return '<span class="mut">لا دفعة قادمة</span>';const d=o.ded,other=d.pid!==o.pid||normU(d.unit)!==normU(o.unit);return `<bdi>${iso(d.date)}</bdi>${d.late?' <small>(متأخرة)</small>':''}${other?`<br><small>من وحدة ${esc(d.unit)} — ${esc(pn(d.pid))}</small>`:''}`};
  const stCell=o=>o.rem<=0.005?'<span class="ch ok">مسدد بالكامل</span>':o.pr>0.005?'<span class="ch late">متأخرات سابقة</span>':o.late?'<span class="ch late">متأخر</span>':'<span class="ch warn">مستحق</span>';
  const rws=[],pmr=[];
  for(const m of FEE_ORD){const G=L.filter(o=>o.method===m);if(!G.length)continue;
    const s=f=>fm(T3(G,f));
    const hd=[`<b>${FEE_ML[m]}</b> — ${G.length} بندًا`,s(o=>o.pd),s(o=>o.pp),s(o=>o.pr),s(o=>o.cd),s(o=>o.cp),s(o=>o.cr),'<b>'+s(o=>o.rem)+'</b>','',''];
    rws.push({cls:'grp',span:5,hdr:1,cells:hd});pmr.push({cls:'grp',span:5,hdr:1,ctx:[{h:'طريقة التحصيل',v:FEE_ML[m]}],cells:hd.map(x=>String(x).replace(/<[^>]+>/g,''))});
    for(const o of G){const cs=['<b>'+esc(pn(o.pid))+'</b>','<b>'+esc(o.unit)+'</b>'+(o.ex?` <span class="ch warn" title="${esc(o.ex)}">معفاة؟</span>`:''),esc(o.owner||o.who)||'—',FEE_DL[o.dom],o.party==='tenant'?'مستأجر':'مالك',fm(o.pd),fm(o.pp),o.pr>0.005?'<b style="color:var(--late)">'+fm(o.pr)+'</b>':fm(o.pr),fm(o.cd),fm(o.cp),fm(o.cr),'<b>'+fm(o.rem)+'</b>',dedCell(o),stCell(o)];
      rws.push({cls:o.late?'late':'',attrs:` data-a="feeOpen" data-k="${esc(o.k)}"`,cells:cs});pmr.push({cls:o.late?'late':'',cells:cs.map(x=>String(x).replace(/<br>/g,' ').replace(/<[^>]+>/g,''))})}}
  const ft=['الإجمالي ('+L.length+')','','','','',fm(T3(L,o=>o.pd)),fm(T3(L,o=>o.pp)),fm(T3(L,o=>o.pr)),fm(T3(L,o=>o.cd)),fm(T3(L,o=>o.cp)),fm(T3(L,o=>o.cr)),fm(T3(L,o=>o.rem)),'',''];
  S.pm={title:'متابعة تحصيل الرسوم — '+Y,sub:(MSV(E.p).length?'المشروع: '+MSV(E.p).map(pn).join('، '):'كل المشاريع')+' — '+(MSV(E.t).length?MSV(E.t).map(z=>FEE_DL[z]).join(' + '):'خدمات ومياه')+' — حتى '+td,cols,rows:pmr,foot:ft,footSpan:0,keepGrp:true};
  const mm=m=>A.filter(o=>o.method===m),mk=(m,l)=>kpf(l,fm(T3(mm(m),o=>o.rem)),'fe.m',m,{i:mm(m).length+' بندًا'});
  const yrs=[...new Set([Y,...feeYears()])].sort((a,b)=>b-a);
  return `<h1>متابعة تحصيل الرسوم</h1><p class="sub">المستحق للسنوات السابقة وللعام ${Y} والمسدد والمتبقي، مفصولًا حسب طريقة السداد. بند «خصم من الإيجار» يُظهر تاريخ أول دفعة إيجار قادمة تُخصم منها الرسوم. اضغط أي بند لتفاصيل سنواته وتسجيل السداد.</p>
<div class="bar">${msel('fe.p',PL(),'كل المشاريع')}${msel('fe.t',[['svc','رسوم الخدمات'],['wat','رسوم المياه']],'كل الأنواع')}${msel('fe.s',[['open','غير المسدد (الكل)'],['late','متأخر'],['prev','متأخرات سابقة'],['due','مستحق (لم يتأخر)'],['paid','مسدد بالكامل']],'كل الحالات')}${msel('fe.o',[...new Set(all.map(o=>o.owner||o.who).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ar')).map(z=>[z,z]),'كل الملاك')}${msel('fe.u',[...new Set(all.map(o=>String(o.unit)))].sort((a,b)=>a.localeCompare(b,'ar',{numeric:true})).map(z=>[z,z]),'كل الوحدات')}${msel('fe.w',[['owner','على المالك'],['tenant','على المستأجر']],'على: الكل')}${msel('fe.m',FEE_ORD.map(m=>[m,FEE_ML[m]]),'كل طرق السداد')}<select id="fe_y" aria-label="العام">${yrs.map(y=>`<option value="${y}"${y===Y?' selected':''}>عام ${y}</option>`).join('')}</select>
<input type="search" id="fe_q" placeholder="بحث: وحدة، مالك، مستأجر، مشروع، نوع الرسم، سنة…" value="${esc(E.q)}">${ro?'':'<button class="btn" data-a="feeTpl">⬇ قالب مشروع</button><button class="btn p" data-a="feeImp">⬆ استيراد الاستحقاق</button><button class="btn" data-a="feeMeth">طرق سداد الملاك</button>'}${pbtn('list')}</div>
<div class="kpis sm">${kp('المتأخرات السابقة (متبقي)',fm(tot.pr),'من '+fm(tot.pd),tot.pr>0.005?'l':'')}${kp('رسوم '+Y+' (متبقي)',fm(tot.cr),'من '+fm(tot.cd),'')}${kp('إجمالي المسدد',fm(tot.pp+tot.cp),'','')}${kp('إجمالي المتبقي',fm(tot.pr+tot.cr),A.filter(o=>o.rem>0.005).length+' بندًا','l')}</div>
<div class="kpis sm">${kpf('كل الطرق',fm(tot.pr+tot.cr),'fe.m','',{i:A.length+' بندًا'})}${mk('deduct','خصم من الإيجار')}${mk('direct','تحويل مباشر')}${mk('union','اتحاد الملاك')}${mk('tenant','على المستأجر')}${mk('none','غير محددة')}</div>
${L.length?T(cols,rws,{foot:ft}):A.length?`<div class="card empty">لا توجد بنود بهذه الحالة/الطريقة، لكن يوجد ${A.length} بندًا مطابقًا للبحث — اختر «كل الحالات» و«كل طرق السداد» لعرضها.</div>`:'<div class="card empty">لا توجد رسوم مطابقة. استخدم «⬆ استيراد الاستحقاق» لرفع ملف المشروع، أو أصدر الرسوم من شاشتي رسوم الخدمات / المياه.</div>'}`;
}
VF.fee=vFee;
function feeOpenDlg(k){
  const{L}=feeModel(),o=L.find(z=>z.k===k)||feeModel().A.find(z=>z.k===k);if(!o)return;
  const recs=o.recs.slice().sort((a,b)=>+a.year-+b.year||(a.lump?-1:0)),p=P()[o.pid]||{name:''};
  $('#stm').innerHTML=`<div class="dh"><div><h2>${FEE_DL[o.dom]} — وحدة ${esc(o.unit)}</h2><p>${esc(p.name)} · ${o.party==='tenant'?'على المستأجر':'على المالك'}: ${esc(o.owner||o.who)||'—'} · ${FEE_ML[o.method]}</p></div><button class="x" data-a="sclose" aria-label="إغلاق">✕</button></div>
<div class="db"><div class="sum"><div><span>مستحق سابق</span><b>${fm(o.pd)}</b></div><div><span>مسدد من السابق</span><b>${fm(o.pp)}</b></div><div><span>مستحق ${feeTargetYear()}</span><b>${fm(o.cd)}</b></div><div><span>مسدد ${feeTargetYear()}</span><b>${fm(o.cp)}</b></div><div><span>إجمالي المتبقي</span><b>${fm(o.rem)}</b></div></div>
${o.ex?`<p class="warnbox" style="display:block">هذه الوحدة مصنّفة معفاة (${esc(o.ex)}) ومع ذلك عليها رسوم — راجعها.</p>`:''}
<h3>تاريخ الرسوم بالسنوات</h3>${T([{h:'السنة',k:'d'},{h:'البند',k:'t'},{h:'الاستحقاق',k:'d'},{h:'الإجمالي',k:'n'},{h:'المسدد',k:'n'},{h:'المتبقي',k:'n'},{h:'الحالة',k:'t'},{h:'',k:'ac'}],recs.map(x=>({cells:[x.year,esc(svLab(x)),fs_(x.due),fm(x.total),fm(svPaid(x)),fm(svRem(x)),`<span class="ch ${svCls(x)}">${svSt(x)}</span>`,`<button class="btn sm p" data-a="svPay" data-i="${x.id}">سداد</button> <button class="btn sm" data-a="svOpen" data-i="${x.id}">فتح</button>`]})))}</div>`;
  if(!$('#stm').open)$('#stm').showModal();
}
Object.assign(act,{feeOpen:b=>feeOpenDlg(b.dataset.k),feeTpl:()=>feeTplDlg(),feeImp:()=>feeImport(),feeMeth:()=>feeMethodsDlg()});
document.addEventListener('input',e=>{if(e.target.id==='fe_q'){S.fe.q=e.target.value.trim();render()}});
document.addEventListener('change',e=>{if(e.target.id==='fe_y'){S.fe.y=e.target.value;render()}});
