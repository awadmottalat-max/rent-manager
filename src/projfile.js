'use strict';
/* ملف المشروع: صفحة متكاملة لكل مشروع (إيجار + رسوم خدمات + مياه + صيانة ونظافة) بتبويبات وبحث وفلاتر */
S.pf=S.pf||{pid:'',tab:'ov',q:'',st:'',k:''};
const PF_TABS=[['ov','الرئيسية','layout-dashboard'],['ct','العقود','file-signature'],['late','المستحقات','triangle-alert'],['un','الوحدات','building-2'],['svc','رسوم الخدمات','hand-coins'],['wat','رسوم المياه','droplets'],['mt','الصيانة','wrench'],['cl','النظافة','sparkles'],['rp','التقارير','chart-no-axes-combined'],['rc','الاستقبال','package']];
const PF_NOCL=x=>x.kind!=='clean';
const pfAmt=()=>!window.__hideAmt;
const pfPlain=h=>String(h).replace(/<[^>]+>/g,'').replace(/&nbsp;/g,' ').trim();
function pfData(pid){return{all:rows().filter(x=>x.pid===pid),sv:(S.db.svc||[]).filter(x=>x.pid===pid),mt:(S.db.mreq||[]).filter(x=>x.pid===pid&&x.status!=='cancel')}}
function pfHead(pid,p,D){
  const sm=(unitsSummary().find(z=>z.pid===pid))||{total:0,rented:0,avail:0},occ=sm.total?Math.round(100*sm.rented/sm.total):0;
  return`<div class="pfh${p.img?' has':''}"${p.img?` style="background-image:linear-gradient(90deg,#0b1430f0 30%,#0b143066),url(${p.img})"`:''}><img class="pfl" src="${esc(projLogo(pid))}" alt=""><div class="pft"><small>ملف المشروع</small><h1>${esc(p.name)}</h1><p>${esc(p.address||'')}${p.no?' · رقم '+esc(p.no):''}</p></div><div class="pfocc"><b>${occ}%</b><span>إشغال</span><i style="--w:${occ}%"></i></div></div>`;
}
function pfKpis(pid,D){
  const td=iso(TODAY),mo=td.slice(0,7),sm=(unitsSummary().find(z=>z.pid===pid))||{total:0,rented:0,avail:0};
  const act=D.all.filter(x=>x.r.st==='ساري'&&!x.ext).length,late=sum(D.all.filter(x=>!x.ext),x=>x.r.late||0);
  let col=0;for(const x of D.all)for(const q of x.c.payments||[])if(String(q.date).slice(0,7)===mo)col+=+q.amount||0;
  const fee=sum(D.sv,x=>svRem(x)),mo2=D.mt.filter(mtOpenQ).length,prom=FN().filter(n=>!n.closed&&n.pid===pid&&(n.kind==='promise'||n.kind==='follow')&&n.until===td).length;
  const k=(ic,l,v,c)=>`<div class="pfk ${c||''}"><em>${luIco(ic)}</em><span>${l}</span><b>${v}</b></div>`;
  return`<div class="pfks">${k('building-2','الوحدات',sm.total)}${k('file-signature','عقود سارية',act)}${k('door-open','وحدات متاحة',sm.avail)}${pfAmt()?k('hand-coins','المحصَّل هذا الشهر',fm(col),'g')+k('triangle-alert','المتأخر',fm(late),late>0?'l':'')+k('droplets','رسوم خدمات ومياه مستحقة',fm(fee)):''}${k('wrench','طلبات صيانة مفتوحة',mo2)}${k('notebook-pen','وعود ومتابعات اليوم',prom)}</div>`;
}
function pfBar(tab,opts){
  const F=S.pf;return`<div class="bar pfbar"><input type="search" id="pf_q" placeholder="بحث…" value="${esc(F.q)}">${(opts||[]).map(o=>`<select data-pf="${o.k}">${o.o.map(([v,l])=>`<option value="${esc(v)}"${String(F[o.k]||'')===v?' selected':''}>${esc(l)}</option>`).join('')}</select>`).join('')}${pbtn('list')}</div>`;
}
function pfTable(title,sub,cols,rws,plain,foot){
  S.pm={title,sub,cols,rows:plain,foot:foot||null};return rws.length?T(cols,rws,foot?{foot}:{}):'<div class="card empty">لا توجد نتائج مطابقة.</div>';
}
const PF_PK=()=>[S.f,S.due,S.sv,S.wt,S.mt,S.rp];
function pfEmbed(pid,tab){
  const all=rows();
  if(tab==='ct'){S.f.p=pid;return VF.contracts(all)}
  if(tab==='late'){S.due.p=pid;return VF.due(all)}
  if(tab==='un'){S.pr.tab='units';S.pr.up=[pid];return VF.props(all)}
  if(tab==='svc'){S.sv.p=pid;return VF.svc(all)}
  if(tab==='wat'){S.wt.p=pid;return VF.wat(all)}
  if(tab==='mt'||tab==='cl'){S.mt.p=pid;if(tab==='cl')S.mt.k='clean';else if(S.mt.k==='clean')S.mt.k='';return VF.maint(all)}
  if(tab==='rp'){S.rp.p=pid;return VF.rep(all)}
  if(tab==='rc'){S.dk.p=pid;return VF.desk(all)}
  return null;
}
function pfRelease(){try{if(S.f)S.f.p='';if(S.due)S.due.p='';if(S.sv)S.sv.p='';if(S.wt)S.wt.p='';if(S.mt){S.mt.p='';if(S.mt.k==='clean')S.mt.k=''}if(S.rp)S.rp.p='';if(S.dk)S.dk.p='';if(S.pr)S.pr.up=''}catch{}}
{const _g=go;go=function(v,...a){if(S.view==='projfile'&&v!=='projfile')pfRelease();return _g.call(this,v,...a)}}
function pfPost(){
  const b=document.querySelector('.pfbody');if(!b)return;
  b.querySelectorAll('select').forEach(el=>{const t=[...el.options].map(o=>o.textContent).join('|');if(/كل المشاريع/.test(t)){(el.closest('label')||el).style.display='none'}});
  b.querySelectorAll('.ms[data-k]').forEach(el=>{if(/\.(p|up)$/.test(el.dataset.k))el.style.display='none'});
}
{const _r=render;render=function(...a){const r=_r.apply(this,a);if(S.view==='projfile')pfPost();return r}}
function pfTab(pid,p,D){
  const E=pfEmbed(pid,S.pf.tab);if(E!==null)return E;
  const F=S.pf,q=(F.q||'').trim(),A=pfAmt(),nm0=p.name;
  if(F.tab==='ov'){
    const top=D.all.filter(x=>!x.ext&&x.r.late>0).sort((a,b)=>b.r.late-a.r.late).slice(0,6),mt=D.mt.filter(mtOpenQ).slice(0,6);
    const t1=top.length&&A?T([{h:'الوحدة',k:'t'},{h:'المستأجر',k:'t'},{h:'المتأخر',k:'n'}],top.map(x=>({attrs:open_(x),cells:[esc(x.c.unit),esc(x.c.tenant),'<b>'+fm(x.r.late)+'</b>']})),{}):'<p class="mut">لا متأخرات.</p>';
    const t2=mt.length?T([{h:'الوحدة',k:'t'},{h:'الطلب',k:'t'},{h:'الحالة',k:'t'}],mt.map(x=>({attrs:` data-a="mtOpen" data-i="${esc(x.id)}"`,cells:[esc(x.unit),esc((mtKindL(x)+' — '+(x.cat||''))),esc((MT_ST.find(s=>s[0]===x.status)||[])[1]||'')]})),{}):'<p class="mut">لا طلبات مفتوحة.</p>';
    return`<div class="pfg"><div><h3>أعلى المتأخرات</h3>${t1}</div><div><h3>طلبات الصيانة والنظافة المفتوحة</h3>${t2}</div></div>`;
  }
  if(F.tab==='ct'||F.tab==='late'){
    let L=D.all.filter(x=>F.tab==='late'?(!x.ext&&x.r.late>0):true);
    if(q)L=L.filter(x=>smartHit(q,x.c.tenant,x.c.owner,x.c.unit));
    if(F.tab==='ct'&&F.st)L=L.filter(x=>F.st==='late'?x.r.late>0:F.st==='ext'?x.ext:x.r.st===F.st);
    if(F.tab==='late')L.sort((a,b)=>b.r.late-a.r.late);
    const cols=[{h:'الوحدة',k:'t'},{h:'المالك',k:'t'},{h:'المستأجر',k:'t'},{h:'بداية العقد',k:'d'},{h:'نهاية العقد',k:'d'},...(A?[{h:'إجمالي العقد',k:'n'},{h:'المسدد',k:'n'},{h:'المتأخر',k:'n'}]:[]),{h:'الحالة',k:'t'}];
    const cell=x=>[esc(x.c.unit),esc(x.c.owner||'—'),esc(x.c.tenant||'—'),esc(x.c.start||'—'),esc(x.c.end||'—'),...(A?[fm(x.r.total),fm(x.r.paid),x.r.late>0?'<b>'+fm(x.r.late)+'</b>':'—']:[]),esc(x.r.st||'')];
    const rws=L.map(x=>({cls:x.r.late>0?'late':'',attrs:open_(x),cells:cell(x)})),plain=L.map(x=>({cells:cell(x).map(pfPlain)}));
    return pfTable(nm0+' — '+(F.tab==='late'?'المتأخرات':'العقود'),L.length+' عقدًا',cols,rws,plain,A?['الإجمالي ('+L.length+')','','','','',fm(sum(L,x=>x.r.total||0)),fm(sum(L,x=>x.r.paid||0)),fm(sum(L,x=>x.r.late||0)),'']:null);
  }
  if(F.tab==='un')return projUnits(pid,false);
  if(F.tab==='svc'||F.tab==='wat'){
    let L=D.sv.filter(x=>x.type===SV_TYPES[F.tab==='wat'?1:0]);if(q)L=L.filter(x=>smartHit(q,x.name,x.unit,x.type));if(F.st)L=L.filter(x=>F.st==='due'?svRem(x)>0.005:svRem(x)<=0.005);
    const cols=[{h:'الوحدة',k:'t'},{h:'النوع',k:'t'},{h:'السنة',k:'d'},{h:'الجهة',k:'t'},...(A?[{h:'الإجمالي',k:'n'},{h:'المسدد',k:'n'},{h:'المتبقي',k:'n'}]:[]),{h:'الاستحقاق',k:'d'}];
    const cell=x=>[esc(x.unit),esc(x.type||''),esc(x.year||''),esc(x.name||'—'),...(A?[fm(x.total),fm(svPaid(x)),svRem(x)>0.005?'<b>'+fm(svRem(x))+'</b>':'—']:[]),esc(x.due||'—')];
    const rws=L.map(x=>({cls:typeof svLate==='function'&&svLate(x)?'late':'',attrs:` data-a="svOpen" data-i="${esc(x.id)}"`,cells:cell(x)})),plain=L.map(x=>({cells:cell(x).map(pfPlain)}));
    return pfTable(nm0+' — '+SV_TYPES[F.tab==='wat'?1:0],L.length+' بندًا',cols,rws,plain,A?['الإجمالي ('+L.length+')','','','',fm(sum(L,x=>+x.total||0)),fm(sum(L,x=>svPaid(x))),fm(sum(L,x=>svRem(x))),'']:null);
  }
  if(F.tab==='mt'||F.tab==='cl'){
    let L=D.mt.filter(x=>F.tab==='cl'?x.kind==='clean':PF_NOCL(x));if(q)L=L.filter(x=>smartHit(q,x.unit,x.cat,x.desc,x.no));if(F.k)L=L.filter(x=>x.kind===F.k);if(F.st)L=L.filter(x=>x.status===F.st);
    const cols=[{h:'رقم',k:'d'},{h:'الوحدة',k:'t'},{h:'النوع',k:'t'},{h:'التصنيف',k:'t'},{h:'الحالة',k:'t'},{h:'التاريخ',k:'d'},...(A?[{h:'التكلفة',k:'n'}]:[])];
    const cell=x=>[esc(x.no||''),esc(x.unit||''),esc(mtKindL(x)),esc(x.cat||''),esc((MT_ST.find(s=>s[0]===x.status)||[])[1]||''),esc(x.date||''),...(A?[fm(mtCost(x))]:[])];
    const rws=L.map(x=>({cls:mtOpenQ(x)&&x.prio==='urgent'?'late':'',attrs:` data-a="mtOpen" data-i="${esc(x.id)}"`,cells:cell(x)})),plain=L.map(x=>({cells:cell(x).map(pfPlain)}));
    return pfTable(nm0+(F.tab==='cl'?' — النظافة':' — الصيانة'),L.length+' طلبًا',cols,rws,plain,null);
  }
  if(F.tab==='acc'){
    const me=S.cl&&S.cl.on?`<p>دورك الحالي: <b>${esc(typeof clRoleL==='function'?clRoleL(S.cl.role):S.cl.role||'')}</b>${scopeSet()?' — مقيَّد بمشاريعك المسندة':' — يرى كل المشاريع'}</p>`:'<p class="mut">الصلاحيات تعمل عند الدخول بحساب السحابة.</p>';
    const adm=S.cl&&S.cl.role==='admin'?`<div class="acts"><button class="btn p" data-a="clUsers">${luIco('users')} المستخدمون والمشاريع المسندة</button><button class="btn" data-a="clRolesDlg">الأدوار والصلاحيات</button><button class="btn" data-a="clChainsDlg">سلاسل الاعتماد</button></div><p class="sub">لإسناد هذا المشروع لموظف: افتح «المستخدمون» واختر مشاريعه. الدور المقيَّد بالمشاريع (مثل مدير المشروع والمحاسب والاستقبال) لا يرى إلا مشاريعه، ويشمل ذلك الإيجار والخدمات والمياه والصيانة والنظافة. وكل عملية يقدّمها من لا يعدّل مباشرة تمر بسلسلة الاعتماد.</p>`:'<p class="sub">لتعديل الصلاحيات تواصل مع المالك.</p>';
    return`<div class="card">${me}${adm}</div>`;
  }
  return'';
}
function pfTiles(pid,D){
  const A=pfAmt(),sm=(unitsSummary().find(z=>z.pid===pid))||{total:0,rented:0,avail:0},open=D.mt.filter(mtOpenQ),late=sum(D.all.filter(x=>!x.ext),x=>x.r.late||0);
  const svc=D.sv.filter(x=>x.type===SV_TYPES[0]),wat=D.sv.filter(x=>x.type===SV_TYPES[1]);
  const T_=[['ct','file-signature','العقود',D.all.filter(x=>x.r.st==='ساري').length+' ساريًا'],['late','triangle-alert','المتأخرات',A?fm(late):D.all.filter(x=>x.r.late>0).length+' عقدًا'],['un','building-2','الوحدات',sm.total+' وحدة · '+sm.avail+' متاحة'],['svc','hand-coins','رسوم الخدمات',A?fm(sum(svc,x=>svcRem(x)))+' مستحق':svc.length+' بندًا'],['wat','droplets','رسوم المياه',A?fm(sum(wat,x=>svcRem(x)))+' مستحق':wat.length+' بندًا'],['rp','chart-no-axes-combined','التقارير','تقارير المشروع'],['mt','wrench','الصيانة',open.filter(x=>PF_NOCL(x)).length+' مفتوحًا'],['cl','sparkles','النظافة',open.filter(x=>!PF_NOCL(x)).length+' مفتوحًا'],['rc','package','الاستقبال',(typeof DK==='function'?DK().filter(x=>x.pid===pid&&x.kind==='parcel'&&x.status==='desk').length:0)+' طرد لدى الاستقبال']];
  return`<section class="hubg pftl">${T_.map(([k,ic,l,st])=>`<button class="hbt" data-a="pfTab" data-t="${k}"><em>${luIco(ic)}</em><b>${l}</b><small>${esc(st)}</small></button>`).join('')}</section>`;
}
const svcRem=x=>svRem(x);
function vProjFile(all){
  const PS=P(),ids=Object.keys(PS).sort((a,b)=>String(PS[a].name).localeCompare(String(PS[b].name),'ar'));
  if(!ids.length)return'<div class="card empty">لا توجد مشاريع.</div>';
  const F=S.pf;if(!PS[F.pid])F.pid=ids[0];const pid=F.pid,p=PS[pid],D=pfData(pid),tn=(PF_TABS.find(t=>t[0]===F.tab)||[])[1]||'';
  const crumb=`<div class="pfcr"><button class="btn" data-a="go" data-v="projects">${luIco('chevron-right')} المشاريع</button>${F.tab!=='ov'?`<button class="btn" data-a="pfTab" data-t="ov">${luIco('chevron-right')} ${esc(p.name)}</button><span class="pfcur">${esc(tn)}</span>`:`<span class="pfcur">${esc(p.name)}</span>`}<span class="pfsp"></span><select id="pf_p" aria-label="المشروع">${ids.map(i=>`<option value="${esc(i)}"${i===pid?' selected':''}>${esc(PS[i].name)}</option>`).join('')}</select><button class="btn" data-a="pfDlg" data-p="${esc(pid)}">${luIco('building-2')} تعديل المشروع</button></div>`;
  const tabs=`<nav class="pftabs" role="tablist">${PF_TABS.map(([k,l,ic])=>`<button role="tab" aria-selected="${F.tab===k}" class="${F.tab===k?'on':''}" data-a="pfTab" data-t="${k}">${luIco(ic)}<span>${l}</span></button>`).join('')}</nav>`;
  const stCt=[['','كل الحالات'],['ساري','ساري'],['منتهي','منتهي'],['late','متأخر'],['ext','عقود خارجية']];
  const stF=[['','كل الحالات'],['due','مستحق'],['paid','مسدد']];
  const bars={ct:pfBar('ct',[{k:'st',o:stCt}]),late:pfBar('late',[]),svc:pfBar('svc',[{k:'st',o:stF}]),wat:pfBar('wat',[{k:'st',o:stF}]),mt:pfBar('mt',[{k:'k',o:[['','كل أنواع الصيانة'],...MT_KIND.filter(k=>k[0]!=='clean').map(k=>[k[0],k[1]])]},{k:'st',o:[['','كل الحالات'],...MT_ST.map(s=>[s[0],s[1]])]}]),cl:pfBar('cl',[{k:'st',o:[['','كل الحالات'],...MT_ST.map(s=>[s[0],s[1]])]}])};
  S.pm=null;const body=pfTab(pid,p,D);
  return crumb+(F.tab==='ov'?pfHead(pid,p,D)+pfTiles(pid,D)+pfKpis(pid,D):tabs)+`<div class="pfbody">${body}</div>`;
}
function vProjects(all){
  return`<div class="hubhd"><em>${luIco('building-2')}</em><div><h1>المشاريع</h1><p>اختر المشروع لتفتح ملفه: العقود والمتأخرات والخدمات والمياه والصيانة والنظافة</p></div></div>`+(typeof pjStrip==='function'?pjStrip(all||rows()):'');
}
VF.projects=vProjects;VLAB.projects='المشاريع';VICO.projects='gem';
VF.projfile=vProjFile;VLAB.projfile='ملف المشروع';VICO.projfile='gem';
document.addEventListener('input',e=>{if(e.target.id==='pf_q'){S.pf.q=e.target.value;render()}});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='pf_p'){pfRelease();S.pf={pid:t.value,tab:S.pf.tab,q:'',st:'',k:''};render()}else if(t.dataset&&t.dataset.pf){S.pf[t.dataset.pf]=t.value;render()}});
Object.assign(act,{
  pfOpen:b=>{S.pf={pid:b.dataset.p,tab:'ov',q:'',st:'',k:''};S.ng='pj';go('projfile')},
  pfTab:b=>{pfRelease();S.pf.tab=b.dataset.t;S.pf.q='';S.pf.st='';S.pf.k='';render()},
  pfDlg:b=>projDlg(b.dataset.p)});
