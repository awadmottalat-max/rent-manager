'use strict';
/* التطبيقات الداخلية: إيجار · صيانة · خدمات · إدارة
   تقسيم في العرض فقط — البيانات واحدة ومترابطة، وكل تطبيق مربوط بدور المستخدم وسلسلة الموافقات. */
const APPS=[
 {k:'rent',l:'إيجار',d:'العقود والتحصيل والملاك والمشاريع',ic:'building-2',views:['hub','projects','projfile','desk','chances','contracts','avail','heat','unit360','renew','alerts','coll','ext','ended','due','dueproj','ownstmt','mgmtrep','cmpproj','profit','tscore','risk','flow','kpi','people','tenants','agr','props','owners','inv','fin'],kinds:['contract','rent_pay','fee_pay','agreement','analysis'],rep:['ov','owner','tenant','mc','tab'],reps:['pay','age','proj','own','ded','units']},
 {k:'rcpt',l:'الاستقبال',d:'تسجيل الطرود والمبالغ وطلبات الصيانة والنظافة',ic:'concierge-bell',views:['rcpt'],kinds:['other_pay','mt_quote'],rep:[],reps:[]},
 {k:'wat',l:'رسوم المياه',d:'رسوم المياه على الوحدات — إصدار وتحصيل وسداد',ic:'droplets',views:['wat'],kinds:['svc_pay'],rep:['wt'],reps:[]},
 {k:'svc',l:'رسوم الخدمات',d:'رسوم الخدمات واتحاد الملاك — إصدار وتحصيل ومتابعة',ic:'receipt',views:['svc','fee'],kinds:['svc_pay'],rep:['sv'],reps:[]},
 {k:'maint',l:'صيانة',d:'الصيانة والنظافة وعروض الأسعار',ic:'wrench',views:['quote','maint','pmplan','mtkpi'],kinds:['mt_quote','mt_close','mt_pay'],rep:['mt'],reps:[]},
 {k:'stock',l:'مخزون',d:'قطع الغيار والمواد — لكل مشروع مخزونه',ic:'package',views:['stk','stkmv','stkbuy'],kinds:[],rep:[],reps:[]},
 {k:'admin',l:'إدارة',d:'الموافقات والإعدادات وسجل التعديلات',ic:'shield-check',views:['audit','dq','docexp','lock','settings'],kinds:null,rep:['ov','owner','tenant','mc','tab','mt','sv','wt'],reps:['pay','age','proj','own','ded','units']}
];
const APP_SHARED=['rep','approvals','help'];
const appBy=k=>APPS.find(a=>a.k===k)||null;
function appOfView(v){
  if(v==='dash')return 'home';
  if(APP_SHARED.includes(v))return null;
  const a=APPS.find(a=>a.views.includes(v));return a?a.k:null;
}
function appSync(v){
  const a=appOfView(v);
  if(a)S.app=a;else if(!S.app||S.app==='home'||!appVisible(S.app))S.app=(APPS.find(x=>appVisible(x.k))||APPS[APPS.length-1]).k;
  S.appLast=S.appLast||{};if(S.app!=='home')S.appLast[S.app]=v;
}
const curApp=()=>appBy(S.app)||appBy('admin');
function appItems(k){
  const A=appBy(k),main=A.views.filter(navOk);
  const sh=(main.length||(k==='admin'&&!APPS.some(a=>a.k!=='admin'&&a.views.some(navOk))))?APP_SHARED.filter(navOk):[];
  return{main,sh,all:[...main,...sh]};
}
const appVisible=k=>appItems(k).all.length>0;
/* الطلب يتبع التطبيق حسب نوعه، وسداد الرسوم يتبع المياه أو الخدمات حسب نوع الرسم */
const appHas=(A,kind,r)=>{if(!A||A.kinds===null)return true;if(!A.kinds.includes(kind))return false;
  if(kind==='svc_pay'&&r&&(A.k==='wat'||A.k==='svc')){let w=false;try{const x=svById(r.payload&&r.payload.id);w=!!x&&svDom(x)==='wat'}catch{}return A.k==='wat'?w:!w}return true};
const appKindOk=(kind,r)=>appHas(curApp(),kind,r);
const appPend=k=>{try{const A=appBy(k);if(A.kinds===null)return 0;return(typeof apPendingMe==='function'?apPendingMe():[]).filter(r=>appHas(A,r.kind,r)).length}catch{return 0}};
const bellRet=()=>{try{return typeof apMine==='function'?S.ap.list.filter(r=>apMine(r)&&r.status==='returned'):[]}catch{return[]}};
const bellN=()=>{try{return(typeof apPendingMe==='function'?apPendingMe().length:0)+bellRet().length}catch{return 0}};
const VLAB=Object.fromEntries(VIEWS);VLAB.svc='رسوم الخدمات';VLAB.wat='رسوم المياه';
const VICO={hub:'layout-grid',mgmtrep:'chart-no-axes-combined',unit360:'door-open',cmpproj:'scale',profit:'gem',heat:'layout-grid',docexp:'calendar-clock',lock:'shield-check',risk:'triangle-alert',dash:'layout-dashboard',alerts:'bell-ring',avail:'key-round',contracts:'file-signature',ext:'building',ended:'file-x',due:'wallet',flow:'trending-up',renew:'refresh-cw',props:'building-2',owners:'crown',tenants:'users',agr:'handshake',fin:'chart-pie',maint:'wrench',quote:'file-text',pmplan:'calendar-clock',stk:'package',stkmv:'arrow-left-right',stkbuy:'shopping-cart',dueproj:'layers',ownstmt:'stamp',tscore:'badge-check',dq:'shield-check',mtkpi:'gauge',svc:'receipt',inv:'clipboard-list',rep:'chart-column',approvals:'badge-check',audit:'history',help:'circle-help',settings:'settings'};
const luIco=(n,c)=>`<svg class="ic ${c||''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LU[n]||''}</svg>`;
{const old=ico;ico=(k,c)=>LU[k]?luIco(k,c):old(k,c)}
function appOpen(k){
  if(k==='home'){S.app='home';go('dash');return}
  const it=appItems(k);if(!it.all.length)return;
  const last=(S.appLast||{})[k];const v=k==='rent'?(it.main[0]||it.sh[0]):(last&&it.all.includes(last)?last:(it.main[0]||it.sh[0]));
  if(v==='hub')S.hubG='';S.app=k;S.view=v;render();$('main').scrollTop=0;
}
function navHtml(bd){
  const home=S.app==='home'||!S.app;const A=home?null:curApp();
  const btn=(k,l,ic,on,extra)=>`<button data-a="go" data-v="${k}" class="${on?'on':''}">${luIco(ic)}<span>${l}</span>${extra||''}</button>`;
  if(home)return `<div class="apphd"><em>${luIco('layout-dashboard')}</em><div><b>الرئيسية</b><small>اختر التطبيق من الأعلى</small></div></div>`;
  if(A.k==='rent')return rentNavHtml(bd,btn);
  const it=appItems(A.k),mk=v=>{let l=VLAB[v]||v;if(v==='rep')l='التقارير';if(v==='approvals'){const n=appPend(A.k);return btn(v,'الموافقات',VICO[v],S.view===v,n?`<span class="bd">${n}</span>`:'')}return btn(v,l,VICO[v],S.view===v,bd[v]||'')};
  const mainH=it.main.map(mk).join(''),shH=it.sh.map(mk).join('');
  return `<div class="apphd"><em>${luIco(A.ic)}</em><div><b>${A.l}</b><small>${A.d}</small></div></div>`+(A.k==='admin'?shH+(shH&&mainH?'<i class="sep"></i>':'')+mainH:mainH+(shH&&mainH?'<i class="sep"></i>':'')+shH);
}
function renderAppBar(){
  bellRender();
  const el=document.getElementById('appbar');if(!el)return;
  const home=S.app==='home'||!S.app;document.body.classList.toggle('onhome',home);
  el.innerHTML=`<button data-a="app" data-k="home" class="${home?'on':''}">${luIco('layout-dashboard')}<span>الرئيسية</span></button>`+ordSort('apps',APPS.filter(a=>appVisible(a.k)),a=>a.k).map(a=>{const n=appPend(a.k);return `<button${ordAttr('apps',a.k)} data-a="app" data-k="${a.k}" class="${S.app===a.k?'on':''}">${luIco(a.ic)}<span>${a.l}</span>${n?`<i class="bd">${n}</i>`:''}</button>`}).join('')+(home&&S.cl&&S.cl.on?`<button data-a="clLogout" class="lo2" title="${esc(S.cl.email||'')}">${luIco('log-out')}<span>خروج</span></button>`:'');
}
/* ---------- الشاشة الرئيسية: بطاقات التطبيقات ---------- */
function homeTiles(all){
  let st={};
  try{
    const act=all.filter(x=>x.r.st==='ساري'||x.r.st==='active').length,late=sum(all,x=>x.r.late||0);
    const mt=(typeof MT==='function'?MT():[]),mo=mt.filter(x=>!['done','cancel'].includes(x.status));
    const sv=(typeof SV==='function'?SV():[]),sl=sv.filter(x=>svLate(x));
    st.rent=[[all.length+' عقد','file-text'],[late>0?fm(late)+' متأخرات':'لا متأخرات',late>0?'bell-ring':'badge-check',late>0?'bad':'ok'],[Object.keys(P()).length+' مشروع','landmark']];
    st.maint=[[mo.length+' طلب مفتوح','wrench'],[mt.length+' إجمالي الطلبات','clipboard-list']];
    const sw=sv.filter(x=>svDom(x)==='wat'),ss=sv.filter(x=>svDom(x)==='svc');const slW=sl.filter(x=>svDom(x)==='wat'),slS=sl.filter(x=>svDom(x)!=='wat');st.svc=[[ss.length+' رسم خدمات','receipt'],[slS.length?slS.length+' متأخر':'لا متأخرات',slS.length?'bell-ring':'badge-check',slS.length?'bad':'ok']];st.wat=[[sw.length+' رسم مياه','droplets'],[slW.length?slW.length+' متأخر':'لا متأخرات',slW.length?'bell-ring':'badge-check',slW.length?'bad':'ok']];
    const sk=typeof STK==='function'?STK().filter(z=>!z.off):[],lw=typeof stkLow==='function'?stkLow().length:0;st.stock=[[sk.length+' صنف','package'],[lw?lw+' يلزم شراؤه':'لا نقص',lw?'bell-ring':'badge-check',lw?'bad':'ok']];
    st.admin=[[bellN()+' موافقة بانتظارك','badge-check',bellN()?'bad':'ok']];
  }catch(e){}
  return `<section class="apps" aria-label="التطبيقات">${APPS.filter(a=>appVisible(a.k)).map(a=>`<button class="apt apt-${a.k}" data-a="app" data-k="${a.k}"><em>${luIco(a.ic)}</em><b>${a.l}</b><p>${a.d}</p><div class="chips">${(st[a.k]||[]).map(([t,i,c])=>`<span class="${c||''}">${luIco(i)}${t}</span>`).join('')}</div><i class="go">${luIco('layers')}</i></button>`).join('')}</section>`;
}
{const _d=VF.dash||vDash;VF.dash=function(all){if(!S._autoApp&&S.cl&&S.cl.role==='reception'&&appVisible('rcpt')){S._autoApp=1;setTimeout(()=>appOpen('rcpt'),0)}if(!S._autoApp){const vis=APPS.filter(a=>appVisible(a.k));if(vis.length===1&&!['alerts','contracts','due','flow','props'].some(navOk)){S._autoApp=1;setTimeout(()=>appOpen(vis[0].k),0)}else if(vis.length>1)S._autoApp=1}
  return homeTiles(all)+(['alerts','contracts','due','flow','props'].some(navOk)?_d(all):'')}}
/* ---------- التقارير الخاصة بكل تطبيق ---------- */
const RTALL=[...RT,['mt','ربحية الصيانة والنظافة'],['sv','تقرير رسوم الخدمات'],['wt','تقرير رسوم المياه']];
function repsFor(){const A=curApp(),ks=A.reps||[];if(!ks.includes(S.rp.rep))S.rp.rep=ks[0]||S.rp.rep;return Object.entries(REPS).filter(([k])=>ks.includes(k))}
function tabMt(all){
  const D=S.rp,p=id=>(P()[id]||{}).name||'',base=MT().filter(x=>x.status!=='cancel'&&x.kind!=='free'&&(()=>{const sc=scopeSet();return !sc||sc.has(x.pid)})());
  const list=base.filter(x=>MS(D.p,x.pid)&&MS(D.ms,x.status)&&AO(D.mow,z=>x.owner===z)&&AO(D.mtn,z=>x.tenant===z)&&AO(D.mk,z=>x.kind===z)&&(!D.q||hitQ(D.q,x.unit,x.owner,x.tenant,p(x.pid)))&&(!D.mdf||String(x.date)>=D.mdf)&&(!D.mdt||String(x.date)<=D.mdt)).sort((a,b)=>String(a.date).localeCompare(String(b.date))||a.no-b.no);
  const srt=f=>[...new Set(base.map(f).filter(Boolean))].sort((a,b)=>String(a).localeCompare(String(b),'ar'));
  const PF=list.map(x=>({x,f:mtProf(x)})),T_=f=>r2(sum(PF,o=>f(o.f)));
  const rev=T_(f=>f.rev),ex=T_(f=>f.exNet),pr=T_(f=>f.profit),mg=rev>0?Math.round(pr/rev*1000)/10:null;
  const cols=[{h:'رقم الطلب',k:'d'},{h:'المشروع',k:'t'},{h:'الوحدة',k:'t'},{h:'المالك',k:'t'},{h:'المستأجر',k:'t'},{h:'النوع',k:'t'},{h:'الحالة',k:'t'},{h:'قيمة الطلب قبل الضريبة',k:'n'},{h:'المصروفات قبل الضريبة',k:'n'},{h:'الربح (الصافي)',k:'n'},{h:'الهامش',k:'n'}];
  const pc=f=>f.margin==null?'—':(Math.round(f.margin*1000)/10)+'%',pf=f=>f.profit<0?`<span style="color:var(--late)">${fm(f.profit)}</span>`:fm(f.profit);
  const rows=PF.map(({x,f})=>({attrs:` data-a="mtOpen" data-i="${esc(x.id)}"`,cells:[x.no,esc(p(x.pid)),'<b>'+esc(x.unit)+'</b>',esc(x.owner||'—'),esc(x.tenant||'—'),esc(mtKindL(x)+(x.cat?' — '+x.cat:'')),MT_STL[x.status]||'',fm(f.rev),f.n?fm(f.exNet):(x.expOk?fm(0):'<span class="ch warn">لم تُسجَّل</span>'),pf(f),pc(f)]}));
  const foot=['الإجمالي ('+list.length+' طلب)',fm(rev),fm(ex),fm(pr),mg==null?'—':mg+'%'];
  const plain=PF.map(({x,f})=>({cells:[x.no,p(x.pid),x.unit,x.owner||'—',x.tenant||'—',mtKindL(x)+(x.cat?' — '+x.cat:''),MT_STL[x.status]||'',fm(f.rev),fm(f.exNet),fm(f.profit),pc(f)]}));
  S.pm={title:'تقرير ربحية طلبات الصيانة والنظافة',sub:list.length+' طلب'+(D.p?' — '+MSV(D.p).map(pname).join('، '):' — كل المشاريع')+(MSV(D.mow).length?' — المالك: '+MSV(D.mow).join('، '):'')+(MSV(D.mtn).length?' — المستأجر: '+MSV(D.mtn).join('، '):'')+(D.mdf||D.mdt?' — الفترة: '+(D.mdf||'…')+' إلى '+(D.mdt||'…'):'')+' — المبالغ قبل ضريبة القيمة المضافة',cols,rows:plain,foot,footSpan:7};
  const FL=MT().filter(x=>x.status!=='cancel'&&x.kind==='free'&&(()=>{const sc=scopeSet();return !sc||sc.has(x.pid)})()&&MS(D.p,x.pid)&&MS(D.ms,x.status)&&AO(D.mow,z=>x.owner===z)&&AO(D.mtn,z=>x.tenant===z)&&AO(D.mk,z=>x.kind===z)&&(!D.q||hitQ(D.q,x.unit,x.owner,x.tenant,p(x.pid)))&&(!D.mdf||String(x.date)>=D.mdf)&&(!D.mdt||String(x.date)<=D.mdt)),FX=FL.map(x=>({x,e:mtProf(x).exNet})),FT=r2(sum(FX,o=>o.e));
  const freeSec=()=>FL.length?`<h3>الصيانة المجانية — تكلفة على كثيب (غير داخلة في الربح أعلاه)</h3>${T([{h:'رقم الطلب',k:'d'},{h:'المشروع',k:'t'},{h:'الوحدة',k:'t'},{h:'المستفيد',k:'t'},{h:'التصنيف',k:'t'},{h:'الحالة',k:'t'},{h:'المصروفات قبل الضريبة (التكلفة)',k:'n'}],FX.map(({x,e})=>({attrs:` data-a="mtOpen" data-i="${esc(x.id)}"`,cells:[x.no,esc(p(x.pid)),'<b>'+esc(x.unit)+'</b>',esc(x.tenant||x.owner||'—'),esc(x.cat||'—'),MT_STL[x.status]||'',fm(e)]})),{foot:['الإجمالي ('+FL.length+')',fm(FT)],footSpan:6})}`:'';
  const grp=(kf,lab)=>{const m=new Map();for(const o of PF){const k=kf(o.x)||'—';const a=m.get(k)||{n:0,rev:0,ex:0,pr:0};a.n++;a.rev+=o.f.rev;a.ex+=o.f.exNet;a.pr+=o.f.profit;m.set(k,a)}
    const E=[...m.entries()].sort((a,b)=>b[1].pr-a[1].pr);if(E.length<2)return '';
    return `<h3>${lab}</h3>${T([{h:lab.replace('حسب ',''),k:'t'},{h:'الطلبات',k:'n'},{h:'قيمة الطلبات',k:'n'},{h:'المصروفات',k:'n'},{h:'الربح',k:'n'},{h:'الهامش',k:'n'}],E.map(([k,a])=>({cells:['<b>'+esc(k)+'</b>',a.n,fm(r2(a.rev)),fm(r2(a.ex)),fm(r2(a.pr)),a.rev>0?(Math.round(a.pr/a.rev*1000)/10)+'%':'—']})),{foot:['الإجمالي',list.length,fm(rev),fm(ex),fm(pr),mg==null?'—':mg+'%'],footSpan:0})}`};
  return `<div class="bar">${msel('rp.p',PL(),'كل المشاريع')}${msel('rp.mow',srt(x=>x.owner).map(c=>[c,c]),'كل الملّاك')}${msel('rp.mtn',srt(x=>x.tenant).map(c=>[c,c]),'كل المستأجرين')}${msel('rp.mk',MT_KIND,'صيانة ونظافة')}${msel('rp.ms',MT_ST,'كل الحالات')}<label class="mtdr">من <input type="date" id="rp_mdf" value="${esc(D.mdf||'')}"></label><label class="mtdr">إلى <input type="date" id="rp_mdt" value="${esc(D.mdt||'')}"></label>${pbtn('list',0,'xlsx')}</div>
<div class="kpis sm"><div class="kp static"><span>الطلبات</span><b>${list.length}</b></div><div class="kp static"><span>قيمة الطلبات قبل الضريبة</span><b>${fm(rev)}</b></div><div class="kp static"><span>المصروفات قبل الضريبة</span><b>${fm(ex)}</b></div><div class="kp static"><span>الربح الصافي</span><b class="${pr<0?'l':''}">${fm(pr)}</b><i>${mg==null?'':'هامش '+mg+'%'}</i></div></div>
<p class="sub">الربح = قيمة الطلب قبل الضريبة − المصروفات قبل الضريبة (الضريبة المستردة لا تُحسب مصروفًا). الطلبات الملغاة مستبعدة. اضغط الطلب لفتح تفاصيله وإضافة المصروفات.</p>
${rows.length?T(cols,rows,{foot,footSpan:7}):'<p class="empty">لا توجد طلبات مطابقة.</p>'}${freeSec()}${grp(x=>p(x.pid),'حسب المشروع')}${grp(x=>x.owner,'حسب المالك')}${grp(x=>x.tenant,'حسب المستأجر')}`;
}
function tabSv(all,dom){
  dom=dom||'sv';const DN=dom==='wt'?'wat':'svc',DL=dom==='wt'?'رسوم المياه':'رسوم الخدمات',D=S.rp,p=id=>(P()[id]||{}).name||'',stt=x=>svRem(x)<=0.005?'paid':svLate(x)?'late':'open',SL={paid:'مسدد',late:'متأخر',open:'مستحق'};
  const list=SV().filter(x=>svIn(x,DN)&&MS(D.p,x.pid)&&MS(D.ss,stt(x))&&(!D.q||hitQ(D.q,svOwnerOf(x),x.unit,p(x.pid))));
  const tot=sum(list,x=>+x.total||0),pd_=sum(list,svPaid),rem=sum(list,svRem);
  const R=svRepRows(list,dom),wat=dom==='wt',items=new Set(R.map(r=>r.item)).size>1;
  if(D.so==='asc'||D.so==='desc')R.sort((a,b)=>D.so==='asc'?a.rem-b.rem||0:b.rem-a.rem||0);
  const HA=R.some(r=>r.adj>0.005),CAN=!svRO(),sel=new Set(D.sel||[]);
  const cols=[{h:'المشروع',k:'t'},{h:'المالك',k:'t'},{h:'الوحدة',k:'t'}].concat(items?[{h:'البند',k:'t'}]:[]).concat(wat?[{h:'تاريخ استلام الوحدة',k:'d'}]:[]).concat([{h:'تاريخ الاستحقاق',k:'d'},{h:'المبلغ المستحق',k:'n'},{h:'المبلغ المسدد',k:'n'}]).concat(HA?[{h:'تسوية / إعفاء',k:'n'}]:[]).concat([{h:'المبلغ المتبقي',k:'n'},{h:'الحالة',k:'t'}]);
  const rows=R.map(r=>({cls:r.st==='late'?'late':'',cells:[esc(r.pj),esc(r.owner)||'—',esc(r.unit)].concat(items?[esc(r.item)]:[]).concat(wat?[r.hand?'<bdi>'+esc(r.hand)+'</bdi>':'—']:[]).concat([r.due?'<bdi>'+esc(r.due)+'</bdi>':'—',fm(r.tot),fm(r.paid)]).concat(HA?[r.adj>0.005?fm(r.adj):'—']:[]).concat([fm(r.rem),r.stl])}));
  const scols=CAN?[{h:'تسوية',k:'ac'}].concat(cols):cols,srows=CAN?rows.map((w,i)=>({...w,cells:[R[i].rem>0.005?`<input type="checkbox" data-a="rpSel" data-i="${R[i].id}"${sel.has(R[i].id)?' checked':''} aria-label="تسوية">`:''].concat(w.cells)})):rows;
  const pjs=[...new Set(R.map(r=>r.pj))],sm_=(L,k)=>r2(L.reduce((a,r)=>a+(+r[k]||0),0)),lateRem=sm_(R.filter(r=>r.st==='late'),'rem'),CHS=[];
  if(R.length){CHS.push(chDonut('حالة التحصيل',[{l:'مسدد',v:r2(pd_),c:CH.green},{l:'متبقٍ (غير متأخر)',v:Math.max(0,r2(rem-lateRem)),c:CH.blue},{l:'متأخر',v:lateRem,c:CH.red}],{center:(tot>0.005?Math.round(1000*pd_/tot)/10:0)+'%',sub:'نسبة التحصيل',fmt:v=>fm(v)}));
    if(pjs.length>1)CHS.push(chBars('المستحق والمسدد والمتبقي حسب المشروع',pjs.map(n=>n.replace(/^.*?(\d+)$/,'$1')===n?n:n),[{n:'المستحق',v:pjs.map(n=>sm_(R.filter(r=>r.pj===n),'tot')),c:CH.navy},{n:'المسدد',v:pjs.map(n=>sm_(R.filter(r=>r.pj===n),'paid')),c:CH.green},{n:'المتبقي',v:pjs.map(n=>sm_(R.filter(r=>r.pj===n),'rem')),c:CH.red}]));
    else{const ow=new Map();R.forEach(r=>{if(r.rem>0.005)ow.set(r.owner||'— بلا اسم —',(ow.get(r.owner||'— بلا اسم —')||0)+r.rem)});const top=[...ow].sort((a,b)=>b[1]-a[1]).slice(0,8);if(top.length)CHS.push(chHBars('أعلى المتبقيات حسب المالك',top.map(([l,v])=>({l,v:r2(v),c:CH.red})),{fmt:v=>fm(v)}))}}
  S.pmCh=CHS;
  const KP=[{l:'عدد البنود',v:fm(list.length)},{l:'إجمالي المستحق',v:fm(tot)},{l:'إجمالي المسدد',v:fm(pd_)},{l:'إجمالي المتبقي',v:fm(rem)},{l:'نسبة التحصيل',v:(tot>0.005?Math.round(1000*pd_/tot)/10:0)+'%'}];
  const NT=HA?5:4,lead=cols.length-NT,foot=Array(cols.length).fill('');foot[0]='الإجمالي ('+list.length+' بند)';foot[lead]=fm(tot);foot[lead+1]=fm(pd_);if(HA)foot[lead+2]=fm(sum(list,svAdj));foot[lead+NT-2]=fm(rem);
  S.pm={title:'تقرير '+DL,sub:list.length+' بند'+(D.p?' — '+MSV(D.p).map(pname).join('، '):' — كل المشاريع'),cols,rows,foot,footSpan:0,noGrp:true,kpis:KP,xlFn:()=>svRepXl(dom,R,{title:'تقرير '+DL,sub:list.length+' بند'+(D.p?' — '+MSV(D.p).map(pname).join('، '):' — كل المشاريع')}),docFn:()=>svRepDoc(dom,R,{title:'تقرير '+DL,sub:list.length+' بند'+(D.p?' — '+MSV(D.p).map(pname).join('، '):' — كل المشاريع'),ch:CHS,kpis:KP})};
  const sfoot=['الإجمالي ('+list.length+' بند)',fm(tot),fm(pd_)].concat(HA?[fm(sum(list,svAdj))]:[]).concat([fm(rem)]);
  const selN=R.filter(r=>sel.has(r.id)&&r.rem>0.005),selT=r2(selN.reduce((a,r)=>a+r.rem,0));
  const adjBar=CAN?`<div class="bar adjbar"><select id="rp_so" aria-label="ترتيب"><option value=""${!D.so?' selected':''}>ترتيب: حسب تسلسل الوحدات</option><option value="asc"${D.so==='asc'?' selected':''}>المتبقي: من الأقل إلى الأعلى</option><option value="desc"${D.so==='desc'?' selected':''}>المتبقي: من الأعلى إلى الأقل</option></select><span class="adjt">حدّد المتبقي أقل من <input id="rp_th" type="number" min="0" step="0.01" value="${esc(D.th==null?10:D.th)}" style="width:80px"></span><button class="btn" data-a="rpSelLt">تحديد</button><button class="btn" data-a="rpSelAll">تحديد الكل</button><button class="btn" data-a="rpSelClr">مسح</button><button class="btn p" data-a="adjGo"${selN.length?'':' disabled'}>تسوية / إعفاء المحدد (${selN.length}${selN.length?' — '+fm(selT):''})</button><button class="btn" data-a="adjLog">سجل التسويات</button></div>`:`<div class="bar"><select id="rp_so"><option value=""${!D.so?' selected':''}>ترتيب: حسب تسلسل الوحدات</option><option value="asc"${D.so==='asc'?' selected':''}>المتبقي: من الأقل إلى الأعلى</option><option value="desc"${D.so==='desc'?' selected':''}>المتبقي: من الأعلى إلى الأقل</option></select></div>`;
  return `<div class="bar">${msel('rp.p',PL(),'كل المشاريع')}${msel('rp.ss',Object.entries(SL),'كل الحالات')}${pbtn('list')}</div>
${adjBar}
<div class="kpis sm"><div class="kp static"><span>البنود</span><b>${list.length}</b></div><div class="kp static"><span>الإجمالي</span><b>${fm(tot)}</b></div><div class="kp static"><span>المسدد</span><b>${fm(pd_)}</b></div><div class="kp static"><span>المتبقي</span><b class="l">${fm(rem)}</b></div></div>
${rows.length?T(scols,srows,{foot:sfoot,footSpan:lead+(CAN?1:0)}):'<p class="empty">لا توجد بنود.</p>'}`;
}
VF.rep=function(all){
  const A=curApp(),D=S.rp;ALLR=all;if(!A.rep.includes(D.tab))D.tab=A.rep[0];
  const ownF=['ov','owner','tenant'].includes(D.tab),Q=String(D.q||'').trim();if(Q&&!ownF&&!['sv','wt','mt'].includes(D.tab))all=all.filter(x=>hitQ(Q,x.c.unit,x.c.owner,x.c.tenant,x.pn));
  const qbar=ownF?'':`<div class="bar rpq"><input type="search" id="rp_q" placeholder="بحث بالمالك أو الوحدة أو المستأجر… (افصل الأسماء بمسافة)" value="${esc(D.q||'')}"></div>`;
  const body=qbar+(D.tab==='ov'?nameBar()+tabOv(all):D.tab==='owner'?tabOwner(all):D.tab==='tenant'?tabTenant(all):D.tab==='mc'?tabMc(all):D.tab==='mt'?tabMt(all):D.tab==='sv'?tabSv(all,'sv'):D.tab==='wt'?tabSv(all,'wt'):tabTables(all));
  const tabs=RTALL.filter(([k])=>A.rep.includes(k));
  return `<h1>تقارير ${A.k==='admin'?'التطبيقات':'ال'+A.l}</h1><p class="sub">كل تقرير يُطبع ويُحفظ PDF ويُصدَّر Excel منسّقًا.</p>${tabs.length>1?`<div class="tabs">${tabs.map(([k,l])=>`<button data-a="rpTab" data-t="${k}" class="${D.tab===k?'on':''}">${l}</button>`).join('')}</div>`:''}${body}`;
};
Object.assign(act,{app:b=>appOpen(b.dataset.k)});

/* ---------- إيجار: مجموعات مصغّرة بدل قائمة طويلة ---------- */
const RENT_G=[
 {k:'pj',l:'المشاريع',ic:'gem',d:'ملف كل مشروع: إيجار وخدمات ومياه وصيانة ونظافة',v:['projects']},
 {k:'ct',l:'العقود',ic:'file-signature',d:'العقود والتجديدات',v:['contracts','avail','ext','ended','renew','agr']},
 {k:'col',l:'التحصيل والمتابعة',ic:'hand-coins',d:'المستحقات والمتأخرات والمخاطر',v:['due','dueproj','coll','chances','alerts','flow','tscore','risk']},
 {k:'un',l:'الوحدات والأملاك',ic:'building-2',d:'المشاريع والوحدات',v:['props','desk','heat','unit360']},
 {k:'pp',l:'الأشخاص',ic:'users-round',d:'الملاك والمستأجرون',v:['owners','tenants','people']},
 {k:'rp',l:'التقارير والتحليل',ic:'chart-no-axes-combined',d:'تقارير الإدارة والأداء',v:['mgmtrep','cmpproj','profit','ownstmt','kpi','fin','rep']}
];
function rentGroups(){
  const A=appBy('rent'),it=appItems('rent'),have=new Set(it.all.filter(v=>v!=='hub')),used=new Set(),G=[];
  for(const g of RENT_G){const v=g.v.filter(x=>have.has(x));v.forEach(x=>used.add(x));if(v.length)G.push({...g,v})}
  const rest=[...have].filter(x=>!used.has(x)&&x!=='projfile');if(rest.length)G.push({k:'mo',l:'المزيد',ic:'ellipsis',d:'أدوات أخرى',v:rest});
  return ordSort('rg',G,g=>g.k);
}
const rentGroupOf=v=>v==='projfile'?'pj':(rentGroups().find(g=>g.v.includes(v))||{}).k||'';
function rentNavHtml(bd,btn){
  const A=appBy('rent'),G=rentGroups();if((!S.ng&&S.ngC!==S.view)||(S.ng&&!G.some(g=>g.k===S.ng)))S.ng=rentGroupOf(S.view)||'';
  const cur=rentGroupOf(S.view),hubOn=S.view==='hub';
  const num=h=>{const m=String(h||'').match(/\d+/);return m?+m[0]:0};
  const hd=`<div class="apphd" data-a="ngAll" style="cursor:pointer" title="أقسام إيجار"><em>${luIco(A.ic)}</em><div><b>${A.l}</b><small>${A.d}</small></div></div>`;
  const body=G.map(g=>{
    const open=S.ng===g.k,n=g.v.reduce((a,v)=>a+num(bd[v]),0),act=cur===g.k;
    const items=g.k==='pj'?btn('projects','كل المشاريع','gem',S.view==='projects','')+pjSorted().map(([pid,p])=>`<button${ordAttr('proj',pid)} data-a="pfOpen" data-p="${esc(pid)}" class="${S.view==='projfile'&&S.pf&&S.pf.pid===pid?'on':''}">${luIco('building-2')}<span>${esc(p.name)}</span></button>`).join(''):g.v.map(v=>{let l=VLAB[v]||v;if(v==='rep')l='التقارير';return btn(v,l,VICO[v],S.view===v,bd[v]||'')}).join('');
    return `<div class="ng ${open?'open':''} ${act?'act':''}"${ordAttr('rg',g.k)}><button class="ngh" data-a="ngOpen" data-g="${g.k}" title="${esc(g.l)}"><em>${luIco(g.ic)}</em><span>${g.l}</span>${luIco('chevron-down','chv')}</button><div class="ngs">${items}</div></div>`}).join('');
  return hd+body;
}
Object.assign(act,{ngAll:()=>{S.hubG='';S.ng='';go('hub')},ngOpen:b=>{const k=b.dataset.g;if(k==='pj'){if(S.ng==='pj'&&(S.view==='projects'||S.view==='projfile')){S.ng='';S.ngC=S.view;render();return}S.ng='pj';go('projects');return}S.ng=(S.ng===k&&S.view==='hub'&&S.hubG===k)?'':k;S.hubG=k;go('hub')}});
const HUB_ST=(v,all)=>{try{
  switch(v){
   case'contracts':return all.filter(x=>x.r.st==='ساري').length+' ساريًا';
   case'avail':return unitsSummary().reduce((a,x)=>a+x.avail,0)+' متاحة';
   case'ended':return all.filter(x=>x.r.st==='منتهي'&&endState(x.pid,x.c)==='pend').length+' بانتظار قرار';
   case'renew':return renewalsOpen(all,90).filter(x=>x.days>=0).length+' خلال 90 يومًا';
   case'alerts':return all.filter(x=>x.r.late_n).length+' عقدًا متأخرًا';
   case'due':return fm(sum(all,x=>x.r.late||0))+' متأخر';
   case'chances':return typeof fnPeople==='function'?[...fnPeople().values()].filter(o=>o.n>=2).length+' وعدوا أكثر من مرة':'';
   case'coll':return typeof coBadge==='function'?coBadge()+' للمتابعة':'';
   case'risk':return typeof rkScore==='function'?all.filter(x=>x.r.st==='ساري'&&(()=>{try{return rkScore({c:x.c,r:x.r}).g==='hi'}catch{return false}})()).length+' عالي الخطر':'';
   case'desk':return typeof DK==='function'?DK().filter(x=>x.kind==='parcel'&&x.status==='desk').length+' طرد لدى الاستقبال':'';
   case'projects':return Object.keys(P()).length+' مشاريع';
   case'props':return Object.keys(P()).length+' مشاريع';
   case'owners':return (typeof ownerStatements==='function'?ownerStatements(all).length:'')+' مالكًا';
   case'tenants':return new Set(all.map(x=>nzs(x.c.tenant||''))).size+' مستأجرًا';
  }}catch{}return''};
function vHub(all){
  const G=rentGroups();if(!G.length)return '';
  const one=S.hubG?G.find(x=>x.k===S.hubG):null,L=one?[one]:G;
  const tl=g=>g.v.map(v=>{const st=HUB_ST(v,all);let l=VLAB[v]||v;if(v==='rep')l='التقارير';return `<button class="hbt" data-a="go" data-v="${v}"><em>${luIco(VICO[v]||'layers')}</em><b>${l}</b>${st?`<small>${st}</small>`:''}</button>`}).join('');
  if(one)return `<div class="hubhd"><em>${luIco(one.ic)}</em><div><h1>${one.l}</h1><p>${one.d}</p></div></div><section class="hubg">${tl(one)}</section>`;
  return `<div class="hubhd"><em>${luIco('building-2')}</em><div><h1>إيجار</h1><p>اختر القسم — كل قسم تطبيق مصغّر لما يخصه</p></div></div>`+G.map(g=>`<h2 class="hubs"><span>${luIco(g.ic)}</span>${g.l}</h2><section class="hubg">${tl(g)}</section>`).join('');
}
VF.hub=vHub;

/* جرس الموافقات في الشريط العلوي (بين اللغة والتاريخ): واحد ← يفتحه مباشرة، أكثر ← قائمة بطاقات بإجراءات الاعتماد/الرفض/الإرجاع */
function bellRender(){
  const b=document.getElementById('bell'),pn=document.getElementById('bellp');if(!b)return;
  const on=!!(S.cl&&S.cl.on&&typeof navOk==='function'&&navOk('approvals'));b.hidden=!on;if(!on){if(pn)pn.hidden=true;return}
  const n=bellN();b.className='bellb'+(n?' has':'')+(pn&&!pn.hidden?' open':'');
  b.title=n?n+' إشعار بانتظارك':'لا إشعارات';
  b.innerHTML=luIco('bell-ring')+(n?`<i class="bd">${n>99?'99+':n}</i>`:'');
  if(pn&&!pn.hidden)bellPanel();
}
function bellPanel(){
  const pn=document.getElementById('bellp'),b=document.getElementById('bell');if(!pn||!b)return;
  const L=apPendingMe(),RT=bellRet(),pj=id=>(P()[id]||{}).name||'';
  const rcard=r=>{const lr=[...(r.log||[])].reverse().find(l=>l.act==='return');return `<div class="bc rt"><div class="bh"><b>${esc(AP_KIND[r.kind]||r.kind)}</b><span>#${esc(r.no)}</span></div><p>${esc(r.title||'')}</p><small>${esc(pj(r.project_id))}${lr?' · أرجعه '+esc(lr.name||''):''}</small>${lr&&lr.note?`<em class="rn">سبب الإرجاع: ${esc(lr.note)}</em>`:''}<div class="ba"><button class="btn sm p" data-a="apEdit" data-i="${esc(r.id)}">تعديل وإعادة إرسال</button><button class="btn sm" data-a="apOpen" data-i="${esc(r.id)}">عرض</button></div></div>`};
  const card=r=>{const fl=(r.files||[]).length;return `<div class="bc"><div class="bh"><b>${esc(AP_KIND[r.kind]||r.kind)}</b><span>#${esc(r.no)}</span></div><p>${esc(r.title||'')}</p><small>${esc(pj(r.project_id))}${r.project_id?' · ':''}${esc(r.created_name||'')}${r.amount?' · <strong>'+fm(+r.amount)+'</strong>':''}</small><div class="ba"><button class="btn sm p" data-a="apOk" data-i="${esc(r.id)}"${fl?'':' disabled title="لا يُعتمد بلا مرفقات"'}>اعتماد</button><button class="btn sm dng" data-a="apNo" data-i="${esc(r.id)}">رفض</button><button class="btn sm" data-a="apRet" data-i="${esc(r.id)}">إرجاع</button><button class="btn sm" data-a="apOpen" data-i="${esc(r.id)}">عرض</button></div>${fl?'':'<em>لا مرفقات — أرجعه لمقدّمه</em>'}</div>`};
  pn.innerHTML=`<div class="bt"><b>الإشعارات</b><span>${L.length+RT.length?(L.length?L.length+' بانتظار قرارك':'')+(L.length&&RT.length?' · ':'')+(RT.length?RT.length+' مُرجَع إليك':''):'لا شيء معلّق'}</span></div><div class="bl">${RT.length?'<h4>مُرجَعة إليك للتعديل</h4>'+RT.map(rcard).join(''):''}${L.length?(RT.length?'<h4>بانتظار قرارك</h4>':'')+L.map(card).join(''):''}${L.length||RT.length?'':'<p class="empty">لا توجد إشعارات الآن.</p>'}</div><button class="btn sm bf" data-a="go" data-v="approvals">كل الموافقات ←</button>`;
  const r=b.getBoundingClientRect(),w=Math.min(400,innerWidth-16);pn.style.width=w+'px';pn.style.top=(r.bottom+8)+'px';pn.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left-12))+'px';
}
document.addEventListener('click',e=>{
  const b=document.getElementById('bell'),pn=document.getElementById('bellp');if(!b||!pn)return;
  if(e.target.closest('#bell')){e.stopPropagation();const L=apPendingMe(),RT=bellRet();
    if(L.length+RT.length===1){pn.hidden=true;apDlg((L[0]||RT[0]).id);bellRender();return}
    pn.hidden=!pn.hidden;bellRender();if(!pn.hidden)bellPanel();return}
  if(pn.hidden)return;
  if(e.target.closest('#bellp')){if(e.target.closest('[data-a]')){pn.hidden=true;bellRender()}return}
  pn.hidden=true;bellRender();
},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const pn=document.getElementById('bellp');if(pn&&!pn.hidden){pn.hidden=true;bellRender()}}});
window.addEventListener('resize',()=>{const pn=document.getElementById('bellp');if(pn&&!pn.hidden)bellPanel()});

document.addEventListener('input',e=>{if(e.target.id==='rp_q'){S.rp.q=e.target.value;render()}});
document.addEventListener('change',e=>{if(e.target.id==='rp_so'){S.rp.so=e.target.value;render()}});
