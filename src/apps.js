'use strict';
/* التطبيقات الداخلية: إيجار · صيانة · خدمات · إدارة
   تقسيم في العرض فقط — البيانات واحدة ومترابطة، وكل تطبيق مربوط بدور المستخدم وسلسلة الموافقات. */
const APPS=[
 {k:'rent',l:'إيجار',d:'العقود والتحصيل والملاك والمشاريع',ic:'building-2',views:['contracts','avail','renew','alerts','coll','ext','ended','due','flow','kpi','people','tenants','agr','props','owners','inv','fin'],kinds:['contract','rent_pay','fee_pay','agreement','analysis'],rep:['ov','owner','tenant','mc','tab'],reps:['pay','age','proj','own','ded','units']},
 {k:'maint',l:'صيانة',d:'الصيانة والنظافة وعروض الأسعار',ic:'wrench',views:['maint'],kinds:['mt_quote','mt_close','mt_pay'],rep:['mt'],reps:[]},
 {k:'svc',l:'خدمات',d:'رسوم الخدمات ورسوم المياه — كلٌّ على حدة',ic:'droplets',views:['svc','wat','fee'],kinds:['svc_pay','other_pay'],rep:['sv','wt'],reps:[]},
 {k:'admin',l:'إدارة',d:'الموافقات والإعدادات وسجل التعديلات',ic:'shield-check',views:['audit','settings'],kinds:null,rep:['ov','owner','tenant','mc','tab','mt','sv','wt'],reps:['pay','age','proj','own','ded','units']}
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
const appKindOk=kind=>{const A=curApp();return !A||A.kinds===null||A.kinds.includes(kind)};
const appPend=k=>{try{const A=appBy(k);return(typeof apPendingMe==='function'?apPendingMe():[]).filter(r=>A.kinds===null||A.kinds.includes(r.kind)).length}catch{return 0}};
const VLAB=Object.fromEntries(VIEWS);VLAB.svc='رسوم الخدمات';VLAB.wat='رسوم المياه';
const VICO={dash:'layout-dashboard',alerts:'bell-ring',avail:'key-round',contracts:'file-text',ext:'building',ended:'file-x',due:'wallet',flow:'trending-up',renew:'refresh-cw',props:'building-2',owners:'user-round',tenants:'users',agr:'handshake',fin:'chart-pie',maint:'wrench',svc:'receipt',inv:'clipboard-list',rep:'chart-column',approvals:'badge-check',audit:'history',help:'circle-help',settings:'settings'};
const luIco=(n,c)=>`<svg class="ic ${c||''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LU[n]||''}</svg>`;
{const old=ico;ico=(k,c)=>LU[k]?luIco(k,c):old(k,c)}
function appOpen(k){
  if(k==='home'){S.app='home';go('dash');return}
  const it=appItems(k);if(!it.all.length)return;
  const last=(S.appLast||{})[k];const v=k==='rent'?(it.main[0]||it.sh[0]):(last&&it.all.includes(last)?last:(it.main[0]||it.sh[0]));
  S.app=k;S.view=v;render();$('main').scrollTop=0;
}
function navHtml(bd){
  const home=S.app==='home'||!S.app;const A=home?null:curApp();
  const btn=(k,l,ic,on,extra)=>`<button data-a="go" data-v="${k}" class="${on?'on':''}">${luIco(ic)}<span>${l}</span>${extra||''}</button>`;
  if(home)return `<div class="apphd"><em>${luIco('layout-dashboard')}</em><div><b>الرئيسية</b><small>اختر التطبيق من الأعلى</small></div></div>`;
  const it=appItems(A.k),mk=v=>{let l=VLAB[v]||v;if(v==='rep')l='التقارير';if(v==='approvals'){const n=appPend(A.k);return btn(v,'الموافقات',VICO[v],S.view===v,n?`<span class="bd">${n}</span>`:'')}return btn(v,l,VICO[v],S.view===v,bd[v]||'')};
  const mainH=it.main.map(mk).join(''),shH=it.sh.map(mk).join('');
  return `<div class="apphd"><em>${luIco(A.ic)}</em><div><b>${A.l}</b><small>${A.d}</small></div></div>`+(A.k==='admin'?shH+(shH&&mainH?'<i class="sep"></i>':'')+mainH:mainH+(shH&&mainH?'<i class="sep"></i>':'')+shH);
}
function renderAppBar(){
  const el=document.getElementById('appbar');if(!el)return;
  const home=S.app==='home'||!S.app;document.body.classList.toggle('onhome',home);
  el.innerHTML=`<button data-a="app" data-k="home" class="${home?'on':''}">${luIco('layout-dashboard')}<span>الرئيسية</span></button>`+APPS.filter(a=>appVisible(a.k)).map(a=>{const n=appPend(a.k);return `<button data-a="app" data-k="${a.k}" class="${S.app===a.k?'on':''}">${luIco(a.ic)}<span>${a.l}</span>${n?`<i class="bd">${n}</i>`:''}</button>`}).join('')+(home&&S.cl&&S.cl.on?`<button data-a="clLogout" class="lo2" title="${esc(S.cl.email||'')}">${luIco('log-out')}<span>خروج</span></button>`:'');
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
    const sw=sv.filter(x=>svDom(x)==='wat'),ss=sv.filter(x=>svDom(x)==='svc');st.svc=[[ss.length+' رسم خدمات','receipt'],[sw.length+' رسم مياه','droplets'],[sl.length?sl.length+' متأخر':'لا متأخرات',sl.length?'bell-ring':'badge-check',sl.length?'bad':'ok']];
    st.admin=[[appPend('admin')+' موافقة بانتظارك','badge-check',appPend('admin')?'bad':'ok']];
  }catch(e){}
  return `<section class="apps" aria-label="التطبيقات">${APPS.filter(a=>appVisible(a.k)).map(a=>`<button class="apt apt-${a.k}" data-a="app" data-k="${a.k}"><em>${luIco(a.ic)}</em><b>${a.l}</b><p>${a.d}</p><div class="chips">${(st[a.k]||[]).map(([t,i,c])=>`<span class="${c||''}">${luIco(i)}${t}</span>`).join('')}</div><i class="go">${luIco('layers')}</i></button>`).join('')}</section>`;
}
{const _d=VF.dash||vDash;VF.dash=function(all){if(!S._autoApp){const vis=APPS.filter(a=>appVisible(a.k));if(vis.length===1&&!['alerts','contracts','due','flow','props'].some(navOk)){S._autoApp=1;setTimeout(()=>appOpen(vis[0].k),0)}else if(vis.length>1)S._autoApp=1}
  return homeTiles(all)+(['alerts','contracts','due','flow','props'].some(navOk)?_d(all):'')}}
/* ---------- التقارير الخاصة بكل تطبيق ---------- */
const RTALL=[...RT,['mt','تقرير الصيانة'],['sv','تقرير رسوم الخدمات'],['wt','تقرير رسوم المياه']];
function repsFor(){const A=curApp(),ks=A.reps||[];if(!ks.includes(S.rp.rep))S.rp.rep=ks[0]||S.rp.rep;return Object.entries(REPS).filter(([k])=>ks.includes(k))}
function tabMt(all){
  const D=S.rp,list=MT().filter(x=>MS(D.p,x.pid)&&MS(D.ms,x.status)),p=id=>(P()[id]||{}).name||'';
  const tot=sum(list,mtCost),pd_=sum(list,mtPaid),debt=sum(list.filter(x=>x.status!=='cancel'),mtOwnDebt);
  const cols=[{h:'رقم',k:'d'},{h:'المشروع',k:'t'},{h:'الوحدة',k:'t'},{h:'النوع',k:'t'},{h:'الحالة',k:'t'},{h:'يتحملها',k:'t'},{h:'التكلفة',k:'n'},{h:'المسدد',k:'n'},{h:'المتبقي',k:'n'}];
  const rows=list.map(x=>({cells:[x.no,esc(p(x.pid)),esc(x.unit),esc(x.cat||mtKindL(x)),MT_STL[x.status]||'',esc(MT_PL[x.payer]||''),fm(mtCost(x)),fm(mtPaid(x)),fm(x.status==='cancel'?0:mtOwnDebt(x))]}));
  const foot=['الإجمالي ('+list.length+' طلب)',fm(tot),fm(pd_),fm(debt)];
  S.pm={title:'تقرير الصيانة والنظافة',sub:list.length+' طلب'+(D.p?' — '+MSV(D.p).map(pname).join('، '):' — كل المشاريع'),cols,rows,foot,footSpan:6};
  const byP=Object.entries(Object.groupBy?Object.groupBy(list,x=>x.pid):list.reduce((m,x)=>((m[x.pid]=m[x.pid]||[]).push(x),m),{})).map(([pid,L])=>({cells:['<b>'+esc(p(pid))+'</b>',L.length,fm(sum(L,mtCost)),fm(sum(L,mtPaid)),fm(sum(L.filter(x=>x.status!=='cancel'),mtOwnDebt))]}));
  return `<div class="bar">${msel('rp.p',PL(),'كل المشاريع')}${msel('rp.ms',MT_ST,'كل الحالات')}${pbtn('list')}</div>
<div class="kpis sm"><div class="kp static"><span>الطلبات</span><b>${list.length}</b></div><div class="kp static"><span>إجمالي التكلفة</span><b>${fm(tot)}</b></div><div class="kp static"><span>المسدد</span><b>${fm(pd_)}</b></div><div class="kp static"><span>المتبقي</span><b class="l">${fm(debt)}</b></div></div>
<h3>حسب المشروع</h3>${T([{h:'المشروع',k:'t'},{h:'الطلبات',k:'n'},{h:'التكلفة',k:'n'},{h:'المسدد',k:'n'},{h:'المتبقي',k:'n'}],byP)}
<h3>تفاصيل الطلبات</h3>${rows.length?T(cols,rows,{foot,footSpan:6}):'<p class="empty">لا توجد طلبات.</p>'}`;
}
function tabSv(all,dom){
  dom=dom||'sv';const DN=dom==='wt'?'wat':'svc',DL=dom==='wt'?'رسوم المياه':'رسوم الخدمات',D=S.rp,p=id=>(P()[id]||{}).name||'',stt=x=>svRem(x)<=0.005?'paid':svLate(x)?'late':'open',SL={paid:'مسدد',late:'متأخر',open:'مستحق'};
  const list=SV().filter(x=>svIn(x,DN)&&MS(D.p,x.pid)&&MS(D.ss,stt(x)));
  const tot=sum(list,x=>+x.total||0),pd_=sum(list,svPaid),rem=sum(list,svRem);
  const cols=[{h:'المشروع',k:'t'},{h:'الوحدة',k:'t'},{h:'البند',k:'t'},{h:'السنة',k:'d'},{h:'الاستحقاق',k:'d'},{h:'الإجمالي',k:'n'},{h:'المسدد',k:'n'},{h:'المتبقي',k:'n'},{h:'الحالة',k:'t'}];
  const rows=list.map(x=>({cls:stt(x)==='late'?'late':'',cells:[esc(p(x.pid)),esc(x.unit),esc(svLab(x)),x.year||'',x.due?'<bdi>'+esc(x.due)+'</bdi>':'—',fm(+x.total||0),fm(svPaid(x)),fm(svRem(x)),SL[stt(x)]]}));
  const foot=['الإجمالي ('+list.length+' بند)',fm(tot),fm(pd_),fm(rem)];
  S.pm={title:'تقرير '+DL,sub:list.length+' بند'+(D.p?' — '+MSV(D.p).map(pname).join('، '):' — كل المشاريع'),cols,rows,foot,footSpan:5};
  return `<div class="bar">${msel('rp.p',PL(),'كل المشاريع')}${msel('rp.ss',Object.entries(SL),'كل الحالات')}${pbtn('list')}</div>
<div class="kpis sm"><div class="kp static"><span>البنود</span><b>${list.length}</b></div><div class="kp static"><span>الإجمالي</span><b>${fm(tot)}</b></div><div class="kp static"><span>المسدد</span><b>${fm(pd_)}</b></div><div class="kp static"><span>المتبقي</span><b class="l">${fm(rem)}</b></div></div>
${rows.length?T(cols,rows,{foot,footSpan:5}):'<p class="empty">لا توجد بنود.</p>'}`;
}
VF.rep=function(all){
  const A=curApp(),D=S.rp;ALLR=all;if(!A.rep.includes(D.tab))D.tab=A.rep[0];
  const body=D.tab==='ov'?nameBar()+tabOv(all):D.tab==='owner'?tabOwner(all):D.tab==='tenant'?tabTenant(all):D.tab==='mc'?tabMc(all):D.tab==='mt'?tabMt(all):D.tab==='sv'?tabSv(all,'sv'):D.tab==='wt'?tabSv(all,'wt'):tabTables(all);
  const tabs=RTALL.filter(([k])=>A.rep.includes(k));
  return `<h1>تقارير ${A.k==='admin'?'التطبيقات':'ال'+A.l}</h1><p class="sub">كل تقرير يُطبع ويُحفظ PDF ويُصدَّر Excel منسّقًا.</p>${tabs.length>1?`<div class="tabs">${tabs.map(([k,l])=>`<button data-a="rpTab" data-t="${k}" class="${D.tab===k?'on':''}">${l}</button>`).join('')}</div>`:''}${body}`;
};
Object.assign(act,{app:b=>appOpen(b.dataset.k)});
