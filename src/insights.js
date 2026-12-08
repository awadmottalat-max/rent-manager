'use strict';
/* رؤى تشغيلية: المستحقات حسب المشروع · قائمة الشراء وتقرير الاستهلاك · مؤشرات أداء الصيانة */
Object.assign(S,{dp:{p:''},bk:{p:'',s:'',q:''},kp:{p:'',d:''}});
const iaDays=(a,b)=>{const x=pd(a),y=pd(b);return x==null||y==null?null:Math.round((y-x)/DAY)};
const iaGo=(v,st)=>{Object.assign(S[st.k],st.v);go(v)};

/* ---- المستحقات حسب المشروع ---- */
function vDueProj(all){
  const E=S.dp,td=iso(TODAY),M={};
  const g=pid=>M[pid]=M[pid]||{pid,rl:0,rn:0,ro:0,sv:0,svl:0,wt:0,wtl:0};
  for(const o of dueList(all,{p:E.p,cs:'',mode:'exp',s:'',from:'',to:'',m:'',g:'none',q:''})){
    if(o.i.status==='paid'||!(o.due>0.005))continue;const r=g(o.x.pid);
    if(o.i.late){r.rl+=o.due;r.rn++}else r.ro+=o.due}
  for(const x of SV()){const rem=svRem(x);if(rem<=0.005||!MS(E.p,x.pid))continue;const w=svIn(x,'wat'),r=g(x.pid),late=x.due&&String(x.due)<td;
    if(w){r.wt+=rem;if(late)r.wtl+=rem}else{r.sv+=rem;if(late)r.svl+=rem}}
  const L=Object.values(M).filter(r=>P()[r.pid]).map(r=>({...r,late:r2(r.rl+r.svl+r.wtl),all:r2(r.rl+r.ro+r.sv+r.wt)})).sort((a,b)=>b.late-a.late||b.all-a.all);
  const cols=[{h:'المشروع',k:'t'},{h:'إيجار متأخر',k:'n'},{h:'أقساط متأخرة',k:'n'},{h:'إيجار قادم',k:'n'},{h:'خدمات مستحقة',k:'n'},{h:'مياه مستحقة',k:'n'},{h:'إجمالي المتأخر',k:'n'},{h:'إجمالي المستحق',k:'n'},{h:'',k:'ac'}];
  const tot=f=>fm(r2(sum(L,f)));
  const rows=L.map(r=>({cls:r.late>0?'late':'',cells:['<b>'+esc(pname(r.pid))+'</b>',fm(r2(r.rl)),r.rn||'—',fm(r2(r.ro)),fm(r2(r.sv)),fm(r2(r.wt)),'<b>'+fm(r.late)+'</b>','<b>'+fm(r.all)+'</b>',
    `<button class="btn sm" data-a="dpGo" data-w="due" data-p="${esc(r.pid)}">الإيجار</button> <button class="btn sm" data-a="dpGo" data-w="svc" data-p="${esc(r.pid)}">الخدمات</button> <button class="btn sm" data-a="dpGo" data-w="wat" data-p="${esc(r.pid)}">المياه</button>`]}));
  const foot=['الإجمالي ('+L.length+' مشروعًا)',tot(r=>r.rl),sum(L,r=>r.rn)||'—',tot(r=>r.ro),tot(r=>r.sv),tot(r=>r.wt),tot(r=>r.late),tot(r=>r.all),''];
  S.pm={title:'المستحقات حسب المشروع',sub:'حتى '+iso(TODAY)+(E.p&&MSV(E.p).length?' — '+MSV(E.p).map(pname).join('، '):''),cols:cols.slice(0,8),rows:rows.map((r,i)=>({cells:[pname(L[i].pid),fm(r2(L[i].rl)),L[i].rn||'—',fm(r2(L[i].ro)),fm(r2(L[i].sv)),fm(r2(L[i].wt)),fm(L[i].late),fm(L[i].all)]})),foot:foot.slice(0,8)};
  return `<h1>المستحقات حسب المشروع</h1><p class="sub">كل مشروع بما عليه من إيجارات وخدمات ومياه: المتأخر (استحق ولم يُسدَّد) والقادم، مرتبة من الأعلى تأخرًا. الأزرار تفتح التفاصيل لنفس المشروع.</p>
<div class="bar">${msel('dp.p',PL(),'كل المشاريع')}${pbtn('list')}</div>
<div class="kpis sm"><div class="kp static"><span>إجمالي المتأخر</span><b class="l">${tot(r=>r.late)}</b></div><div class="kp static"><span>إيجار متأخر</span><b>${tot(r=>r.rl)}</b></div><div class="kp static"><span>خدمات ومياه متأخرة</span><b>${tot(r=>r.svl+r.wtl)}</b></div><div class="kp static"><span>إجمالي المستحق (متأخر وقادم)</span><b>${tot(r=>r.all)}</b></div></div>
${rows.length?T(cols,rows,{foot}):'<p class="empty">لا توجد مستحقات.</p>'}`;
}

/* ---- قائمة الشراء وتقرير الاستهلاك ---- */
function stkCons(it,days){const f=iso(TODAY-days*DAY);return r2(STM().filter(m=>m.item===it.id&&m.type==='out'&&String(m.date)>=f).reduce((a,m)=>a+(+m.qty||0),0))}
function stkBuyQty(it){const q=stkQty(it),m=+it.min||0,c=stkCons(it,90)/3;const tgt=Math.max(m*2,Math.ceil(c*1.5),1);return Math.max(0,Math.ceil(tgt-Math.max(q,0)))}
function vStkBuy(){
  const E=S.bk,q=E.q.toLowerCase();
  const all=STK().filter(i=>!i.off&&stkVis(i)&&MS(E.p,i.pid));
  const L=all.map(i=>{const st=stkSt(i),qt=stkQty(i),c90=stkCons(i,90),mo=r2(c90/3),soon=st==='ok'&&mo>0&&qt<mo;return{i,st,qt,c90,mo,soon,need:(st!=='ok'||soon)?stkBuyQty(i):0}})
   .filter(o=>(!E.s||(E.s==='buy'?o.need>0:E.s==='cons'?o.c90>0:true))&&(!q||txt(o.i.name,o.i.cat,o.i.vendor).includes(q)))
   .sort((a,b)=>(b.need>0)-(a.need>0)||String(a.i.vendor||'').localeCompare(String(b.i.vendor||''),'ar')||a.i.name.localeCompare(b.i.name,'ar'));
  const cols=[{h:'المشروع',k:'t'},{h:'الصنف',k:'t'},{h:'الفئة',k:'t'},{h:'المتوفر',k:'n'},{h:'الحد الأدنى',k:'n'},{h:'استهلاك 90 يومًا',k:'n'},{h:'المتوسط الشهري',k:'n'},{h:'الكمية المقترحة للشراء',k:'n'},{h:'المورد',k:'t'},{h:'التكلفة التقديرية (قبل الضريبة)',k:'n'}];
  const est=o=>o.need*(+o.i.avg||0);
  const rows=L.map(o=>({cls:o.st==='out'?'late':o.need>0?'soon':'',cells:[esc(pname(o.i.pid)),'<b>'+esc(o.i.name)+'</b>'+(o.soon?' <span class="ch warn">قرب النفاد</span>':o.st!=='ok'?` <span class="ch ${stkSTL[o.st][1]}">${stkSTL[o.st][0]}</span>`:''),esc(o.i.cat||'—'),stkQ(o.qt)+' '+esc(o.i.unit||''),o.i.min||'—',o.c90?stkQ(o.c90):'—',o.mo?stkQ(o.mo):'—',o.need?'<b>'+stkQ(o.need)+'</b>':'—',esc(o.i.vendor||'—'),o.need&&o.i.avg?fm(r2(est(o))):'—']}));
  const tb=r2(sum(L,est)),nb=L.filter(o=>o.need>0).length;
  S.pm={title:'قائمة الشراء وتقرير الاستهلاك',sub:nb+' صنفًا يلزم شراؤه من '+L.length+' — التكلفة التقديرية قبل الضريبة '+fm(tb),cols,rows:L.map(o=>({cells:[pname(o.i.pid),o.i.name+(o.soon?' (قرب النفاد)':o.st!=='ok'?' ('+stkSTL[o.st][0]+')':''),o.i.cat||'—',stkQ(o.qt)+' '+(o.i.unit||''),o.i.min||'—',o.c90?stkQ(o.c90):'—',o.mo?stkQ(o.mo):'—',o.need?stkQ(o.need):'—',o.i.vendor||'—',o.need&&o.i.avg?fm(r2(est(o))):'—']})),foot:['الإجمالي ('+L.length+')','','','','','','',nb+' للشراء','',fm(tb)]};
  return `<h1>قائمة الشراء وتقرير الاستهلاك</h1><p class="sub">الأصناف التي نفدت أو تحت الحد أو ستنفد قريبًا (المتوفر أقل من استهلاك شهر) مع كمية مقترحة تعيد الرصيد إلى ضعف الحد الأدنى أو ما يغطي شهرًا ونصفًا من الاستهلاك، مرتبة حسب المورد لتسهّل الطلب. التكلفة بمتوسط سعر الشراء قبل الضريبة.</p>
<div class="bar">${msel('bk.p',PL(),'كل المشاريع')}${msel('bk.s',[['buy','يلزم شراؤه فقط'],['cons','له استهلاك']],'كل الأصناف')}<input type="search" id="bk_q" placeholder="بحث: صنف، فئة، مورد" value="${esc(E.q)}">${pbtn('list')}</div>
<div class="kpis sm"><div class="kp static"><span>أصناف يلزم شراؤها</span><b class="${nb?'l':''}">${nb}</b></div><div class="kp static"><span>نفدت</span><b>${L.filter(o=>o.st==='out').length}</b></div><div class="kp static"><span>ستنفد قريبًا</span><b>${L.filter(o=>o.soon).length}</b></div><div class="kp static"><span>التكلفة التقديرية (قبل الضريبة)</span><b>${fm(tb)}</b></div></div>
${rows.length?T(cols,rows,{foot:S.pm.foot}):'<p class="empty">لا توجد أصناف مطابقة.</p>'}`;
}

/* ---- مؤشرات أداء الصيانة ---- */
function vMtKpi(){
  const E=S.kp,f=MSV(E.d)[0]||'',sc=scopeSet();
  const L=MT().filter(x=>(!sc||sc.has(x.pid))&&MS(E.p,x.pid)&&mtPer(x,f)&&x.status!=='cancel');
  const open=x=>!['done','cancel'].includes(x.status),td=iso(TODAY),age=x=>iaDays(x.date,td);
  const isLate=x=>open(x)&&(age(x)||0)>7;
  const dn=L.filter(x=>x.status==='done'),dd=dn.map(x=>iaDays(x.date,x.done)).filter(n=>n!=null&&n>=0),avg=dd.length?dd.reduce((a,b)=>a+b,0)/dd.length:null;
  const ex=x=>mtProf(x).exNet,units=new Set(L.map(x=>x.pid+'|'+normU(x.unit))).size,cost=r2(sum(L,ex)),late=L.filter(isLate);
  const byP={};for(const x of L){const r=byP[x.pid]=byP[x.pid]||{pid:x.pid,n:0,done:0,days:[],late:0,cost:0,rev:0,units:new Set()};r.n++;if(x.status==='done'){r.done++;const d=iaDays(x.date,x.done);if(d!=null&&d>=0)r.days.push(d)}if(isLate(x))r.late++;const p=mtProf(x);r.cost+=p.exNet;if(x.kind!=='free')r.rev+=p.rev;r.units.add(normU(x.unit))}
  const pr=Object.values(byP).filter(r=>P()[r.pid]).sort((a,b)=>b.n-a.n);
  const cols=[{h:'المشروع',k:'t'},{h:'الطلبات',k:'n'},{h:'المكتملة',k:'n'},{h:'نسبة الإنجاز',k:'n'},{h:'متوسط زمن الإنجاز (يوم)',k:'n'},{h:'متأخرة مفتوحة',k:'n'},{h:'التكلفة (قبل الضريبة)',k:'n'},{h:'تكلفة الوحدة',k:'n'},{h:'الإيراد (قبل الضريبة)',k:'n'}];
  const avgD=r=>r.days.length?(r.days.reduce((a,b)=>a+b,0)/r.days.length).toFixed(1):'—';
  const cells=r=>[esc(pname(r.pid)),r.n,r.done,Math.round(r.done/r.n*100)+'%',avgD(r),r.late||'—',fm(r2(r.cost)),fm(r2(r.cost/r.units.size)),fm(r2(r.rev))];
  const rows=pr.map(r=>({cls:r.late?'soon':'',cells:cells(r)}));
  const foot=['الإجمالي ('+pr.length+' مشروعًا)',L.length,dn.length,L.length?Math.round(dn.length/L.length*100)+'%':'—',avg==null?'—':avg.toFixed(1),late.length||'—',fm(cost),units?fm(r2(cost/units)):'—',fm(r2(sum(L.filter(x=>x.kind!=='free'),x=>mtProf(x).rev)))];
  S.pm={title:'مؤشرات أداء الصيانة',sub:(f?{m0:'هذا الشهر',m1:'الشهر الماضي',q:'آخر 3 أشهر',y:'هذه السنة'}[f]:'كل الفترات')+' — الطلبات المتأخرة: المفتوحة منذ أكثر من 7 أيام',cols,rows:pr.map(r=>({cells:cells(r).map(c=>String(c).replace(/<[^>]+>/g,''))})),foot};
  const cat={};for(const x of L){const k=x.cat||mtKindL(x);const r=cat[k]=cat[k]||{k,n:0,cost:0};r.n++;r.cost+=ex(x)}
  const cl=Object.values(cat).sort((a,b)=>b.n-a.n).slice(0,8);
  const un={};for(const x of L){const k=x.pid+'|'+normU(x.unit);const r=un[k]=un[k]||{pid:x.pid,unit:x.unit,n:0,cost:0};r.n++;r.cost+=ex(x)}
  const ul=Object.values(un).filter(r=>r.n>=2&&P()[r.pid]).sort((a,b)=>b.n-a.n||b.cost-a.cost).slice(0,10);
  const free=L.filter(x=>x.kind==='free');
  return `<h1>مؤشرات أداء الصيانة</h1><p class="sub">قياس سرعة الإنجاز والتأخر والتكلفة لكل مشروع ووحدة، وأكثر الأعطال تكرارًا. التكلفة والإيراد قبل الضريبة (الطلبات الملغاة مستثناة).</p>
<div class="bar">${msel('kp.p',PL(),'كل المشاريع')}${msel('kp.d',[['m0','هذا الشهر'],['m1','الشهر الماضي'],['q','آخر 3 أشهر'],['y','هذه السنة']],'كل الفترات')}${pbtn('list')}</div>
<div class="kpis sm"><div class="kp static"><span>إجمالي الطلبات</span><b>${L.length}</b></div><div class="kp static"><span>نسبة الإنجاز</span><b>${L.length?Math.round(dn.length/L.length*100)+'%':'—'}</b></div><div class="kp static"><span>متوسط زمن الإنجاز</span><b>${avg==null?'—':avg.toFixed(1)+' يوم'}</b></div><div class="kp static"><span>متأخرة (أكثر من 7 أيام)</span><b class="${late.length?'l':''}">${late.length}</b></div><div class="kp static"><span>تكلفة الوحدة الواحدة</span><b>${units?fm(r2(cost/units)):'—'}</b></div><div class="kp static"><span>تكلفة المجانية على كثيب</span><b>${fm(r2(sum(free,ex)))}</b></div></div>
${rows.length?T(cols,rows,{foot}):'<p class="empty">لا توجد طلبات في الفترة.</p>'}
<div class="grid2" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:14px;margin-top:16px"><div class="card"><h3>أكثر الأعطال والتصنيفات تكرارًا</h3>${cl.length?T([{h:'التصنيف',k:'t'},{h:'الطلبات',k:'n'},{h:'التكلفة',k:'n'}],cl.map(r=>({cells:[esc(r.k),r.n,fm(r2(r.cost))]}))):'<p class="empty">—</p>'}</div><div class="card"><h3>وحدات تتكرر طلباتها (مرتان فأكثر)</h3>${ul.length?T([{h:'المشروع',k:'t'},{h:'الوحدة',k:'t'},{h:'الطلبات',k:'n'},{h:'التكلفة',k:'n'}],ul.map(r=>({cells:[esc(pname(r.pid)),'<b>'+esc(r.unit)+'</b>',r.n,fm(r2(r.cost))]}))):'<p class="empty">لا توجد وحدات متكررة.</p>'}</div></div>`;
}
Object.assign(VF,{dueproj:vDueProj,stkbuy:vStkBuy,mtkpi:vMtKpi});
Object.assign(act,{dpGo:b=>{const p=[b.dataset.p],w=b.dataset.w;
  if(w==='due'){Object.assign(S.due,{p,cs:'',mode:'exp',s:'late',from:'',to:'',m:'',g:'tenant',q:''})}
  else{const E=S[SV_DOM[w].pf];E.p=p;E.q='';E.vw='det'}
  go(w)}});
document.addEventListener('input',e=>{if(e.target.id==='bk_q'){S.bk.q=e.target.value.trim();render()}});
