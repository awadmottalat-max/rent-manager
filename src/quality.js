'use strict';
/* التزام المستأجرين · مراجعة جودة البيانات · سجل الاطلاع · المظهر (فاتح / داكن / تلقائي) */
Object.assign(S,{ts:{p:'',g:'',q:''}});

/* ---- التزام المستأجر بالسداد: من تاريخ تغطية كل قسط مستحق مقابل موعده (مهلة 7 أيام) ---- */
const TS_G={good:['ملتزم','ok'],mid:['يتأخر أحيانًا','warn'],bad:['متعثر','late'],new:['جديد','']};
function tsCalc(c,r){
  /* الدفعات بلا تاريخ (مرحَّلة أو مستوردة) تُحتسب في الموعد حتى لا يُظلم المستأجر ببيانات ناقصة */
  const today=pd(iso(TODAY)),all=(c.payments||[]).filter(p=>+p.amount>0),ps=all.filter(p=>pd(p.date)!=null).map(p=>({t:pd(p.date),a:+p.amount})).sort((a,b)=>a.t-b.t),und=sum(all.filter(p=>pd(p.date)==null),p=>+p.amount);
  let need=0;const res=[];
  for(const it of r.inst||[]){if(it.date==null||it.date>today||it.waived)continue;need+=it.amount;
    let cum=(+c.extra||0)+und,t=cum>=need-0.005?-1:null;if(t==null)for(const p of ps){cum+=p.a;if(cum>=need-0.005){t=p.t;break}}
    res.push({delay:Math.max(0,Math.round(((t==null||t<0?(t==null?today:it.date):t)-it.date)/DAY)),open:t==null})}
  return res;
}
function tsGrade(res){
  const n=res.length;if(n<2)return{g:'new',n,ok:0,pct:null,avg:0,max:0,cur:0};
  const ok=res.filter(x=>x.delay<=7).length,avg=sum(res,x=>x.delay)/n,max=Math.max(...res.map(x=>x.delay)),cur=Math.max(0,...res.filter(x=>x.open).map(x=>x.delay)),pct=ok/n;
  return{g:cur>60||pct<0.6?'bad':(pct>=0.9&&cur<=30)?'good':'mid',n,ok,pct,avg,max,cur};
}
const tsChip=(c,r)=>{const k=tsGrade(tsCalc(c,r)),g=TS_G[k.g];return `<span class="ch ${g[1]}" title="${k.n} قسطًا مستحقًا — في الموعد ${k.pct==null?'—':Math.round(k.pct*100)+'%'} — متوسط التأخر ${k.avg.toFixed(0)} يوم">${g[0]}</span>`};
function vTScore(all){
  const E=S.ts,q=(E.q||'').toLowerCase(),M=new Map();
  for(const x of all){if(!MS(E.p,x.pid))continue;const t=nm(x.c.tenant);if(!t)continue;const k=nzs(t),m=M.get(k)||{t,res:[],units:new Set(),pids:new Set(),late:0};
    m.res.push(...tsCalc(x.c,x.r));m.units.add(x.c.unit);m.pids.add(pname(x.pid));m.late+=x.r.late>0?x.r.late:0;M.set(k,m)}
  const ord={bad:0,mid:1,good:2,new:3};
  const L=[...M.values()].map(m=>({...m,k:tsGrade(m.res)})).filter(m=>(!E.g||MS(E.g,m.k.g))&&(!q||smartHit(m.t+' '+[...m.units].join(' '),q))).sort((a,b)=>ord[a.k.g]-ord[b.k.g]||b.late-a.late||b.k.avg-a.k.avg);
  const cols=[{h:'المستأجر',k:'t'},{h:'المشروع',k:'t'},{h:'الوحدات',k:'t'},{h:'الأقساط المستحقة',k:'n'},{h:'في الموعد',k:'n'},{h:'متوسط التأخر (يوم)',k:'n'},{h:'أقصى تأخر (يوم)',k:'n'},{h:'متأخر حاليًا',k:'n'},{h:'التصنيف',k:'t'}];
  const cell=m=>[m.t,[...m.pids].join('، '),[...m.units].join('، '),m.k.n,m.k.pct==null?'—':Math.round(m.k.pct*100)+'%',m.k.n?m.k.avg.toFixed(0):'—',m.k.n?m.k.max:'—',m.late>0.005?fm(r2(m.late)):'—',TS_G[m.k.g][0]];
  const rws=L.map(m=>({cls:m.k.g==='bad'?'late':m.k.g==='mid'?'soon':'',attrs:` data-a="personOpen" data-n="${esc(m.t)}"`,cells:[ '<b>'+esc(m.t)+'</b>',...cell(m).slice(1,8).map(esc),`<span class="ch ${TS_G[m.k.g][1]}">${TS_G[m.k.g][0]}</span>`]}));
  S.pmTs=L;
  S.pm={title:'التزام المستأجرين بالسداد',sub:L.length+' مستأجرًا — المهلة 7 أيام بعد الموعد',cols,rows:L.map(m=>({cls:m.k.g==='bad'?'late':m.k.g==='mid'?'soon':'',cells:cell(m)})),foot:null,footSpan:0};
  const c=g=>L.filter(m=>m.k.g===g).length;S.pm.cover=1;S.pm.kpis=[{l:'مستأجرون',v:fm(L.length)},{l:'ملتزم',v:fm(c('good'))},{l:'يتأخر أحيانًا',v:fm(c('mid'))},{l:'متعثر',v:fm(c('bad'))}];
  return `<h1>التزام المستأجرين بالسداد</h1><p class="sub">يُقاس التزام كل مستأجر بمقارنة تاريخ تغطية كل قسط مستحق بموعده (مهلة 7 أيام): <b>ملتزم</b> (90% فأكثر في الموعد ولا تأخر حالي يتجاوز 30 يومًا)، <b>يتأخر أحيانًا</b>، <b>متعثر</b> (أقل من 60% في الموعد أو قسط متأخر أكثر من 60 يومًا)، و<b>جديد</b> (أقل من قسطين مستحقين). مفيد عند التجديد وتحديد الإيجار.</p>
<div class="bar">${msel('ts.p',PL(),'كل المشاريع')}${msel('ts.g',[['bad','متعثر'],['mid','يتأخر أحيانًا'],['good','ملتزم'],['new','جديد']],'كل التصنيفات')}<input type="search" id="ts_q" placeholder="بحث: مستأجر أو وحدة" value="${esc(E.q)}">${pbtn('list')}</div>
<div class="kpis sm"><div class="kp static"><span>ملتزم</span><b>${c('good')}</b></div><div class="kp static"><span>يتأخر أحيانًا</span><b>${c('mid')}</b></div><div class="kp static"><span>متعثر</span><b class="${c('bad')?'l':''}">${c('bad')}</b></div><div class="kp static"><span>جديد</span><b>${c('new')}</b></div></div>
${rws.length?T(cols,rws):'<p class="empty">لا توجد نتائج.</p>'}`;
}
document.addEventListener('input',e=>{if(e.target.id==='ts_q'){S.ts.q=e.target.value;render()}});

/* ---- مراجعة جودة البيانات ---- */
Object.assign(S,{dq:{p:''}});
function dqChecks(){
  const sc=scopeSet(),ok=pid=>(!sc||sc.has(pid))&&MS(S.dq.p,pid),C=[],add=(k,t,sev,items,hint)=>C.push({k,t,sev,items,hint}),R=rows().filter(x=>ok(x.pid)&&!x.ext),td=iso(TODAY);
  const cO=x=>({a:`data-a="open" data-p="${esc(x.pid)}" data-c="${esc(x.c.id)}"`,pn:x.pn,l:'وحدة '+x.c.unit+(x.c.tenant?' — '+x.c.tenant:'')});
  add('uo','وحدات بلا مالك','hi',Object.entries(P()).filter(([pid])=>ok(pid)).flatMap(([pid,p])=>(p.units||[]).filter(u=>!nm(u.owner)).map(u=>({a:'data-a="go" data-v="props"',pn:p.name,l:'وحدة '+u.no}))),'تظهر بلا اسم مالك في كشوف الملاك والرسوم');
  add('co','عقود بلا مالك','hi',R.filter(x=>!nm(x.c.owner)).map(cO),'تتأثر التحاليل المالية وكشف حساب المالك');
  add('ct','عقود بلا مستأجر','mid',R.filter(x=>!nm(x.c.tenant)).map(cO),'');
  add('ci','عقود ببيانات ناقصة أو غير صحيحة','hi',R.filter(x=>x.r.iss.length).map(x=>({...cO(x),l:cO(x).l+' — '+x.r.iss.join('، ')})),'قيمة أو تواريخ أو أقساط غير صحيحة');
  const act=new Set(R.filter(x=>x.r.st==='ساري').map(x=>nzs(x.c.tenant))),actO=new Set(R.filter(x=>x.r.st==='ساري').map(x=>nzs(x.c.owner)));
  add('tp','مستأجرون بعقود سارية بلا جوال','mid',PR('tenants').filter(t=>act.has(nzs(t.name))&&!nm(t.phone)).map(t=>({a:`data-a="personOpen" data-n="${esc(t.name)}"`,pn:'',l:t.name})),'لا يمكن إرسال تذكير واتساب');
  add('op','ملاك بوحدات سارية بلا جوال','mid',PR('owners').filter(t=>actO.has(nzs(t.name))&&!nm(t.phone)).map(t=>({a:`data-a="personOpen" data-n="${esc(t.name)}"`,pn:'',l:t.name})),'لا يمكن إرسال كشف الحساب أو التذكير');
  add('pr','دفعات إيجار بلا رقم سند','low',R.flatMap(x=>{const n=(x.c.payments||[]).filter(p=>!p.rno&&!p.imp).length;return n?[{...cO(x),l:cO(x).l+' — '+n+' دفعة'}]:[]}),'للتدقيق والمطابقة');
  const un=new Map();for(const[pid,p]of Object.entries(P()))un.set(pid,new Set((p.units||[]).map(u=>normU(u.no)).concat(FU().filter(f=>f.pid===pid).map(f=>normU(f.no)),(p.contracts||[]).map(c=>normU(c.unit)))));
  add('su','رسوم خدمات أو مياه بوحدة غير موجودة في المشروع','hi',SV().filter(x=>ok(x.pid)&&!(un.get(x.pid)||new Set()).has(normU(x.unit))).map(x=>({a:`data-a="svOpen" data-i="${esc(x.id)}"`,pn:pname(x.pid),l:'وحدة '+x.unit+' — '+(x.type||'رسم')})),'');
  add('sn','رسوم على المالك بلا اسم','mid',SV().filter(x=>ok(x.pid)&&x.party==='owner'&&!nm(x.name)).map(x=>({a:`data-a="svOpen" data-i="${esc(x.id)}"`,pn:pname(x.pid),l:'وحدة '+x.unit+' — '+(x.type||'رسم')})),'');
  const old=iso(TODAY-30*DAY);
  add('mo','طلبات صيانة مفتوحة أكثر من 30 يومًا','mid',MT().filter(x=>ok(x.pid)&&!['done','cancel'].includes(x.status)&&String(x.date)<old).map(x=>({a:`data-a="mtOpen" data-i="${esc(x.id)}"`,pn:pname(x.pid),l:'وحدة '+x.unit+' — '+(x.cat||'طلب')+' #'+x.no+' منذ '+x.date})),'');
  add('me','طلبات مغلقة بلا مصروفات مسجلة','mid',MT().filter(x=>ok(x.pid)&&x.status==='done'&&typeof mtExpGate==='function'&&mtExpGate(x)).map(x=>({a:`data-a="mtOpen" data-i="${esc(x.id)}"`,pn:pname(x.pid),l:'وحدة '+x.unit+' — #'+x.no})),'الربح غير صحيح بلا مصروفات');
  add('sk','أصناف مخزون بلا حد أدنى','low',(S.db.stk||[]).filter(x=>ok(x.pid)&&!(+x.min>0)).map(x=>({a:`data-a="stkEdit" data-i="${esc(x.id)}"`,pn:pname(x.pid),l:x.name})),'لا يعمل تنبيه النفاد ولا قائمة الشراء');
  const au=typeof auditData==='function'?auditData().filter(i=>ok(i.pid)):[];
  add('du','وحدات أو عقود مكررة أو متداخلة','hi',au.map(i=>({a:i.cid?`data-a="open" data-p="${esc(i.pid)}" data-c="${esc(i.cid)}"`:'data-a="go" data-v="props"',pn:pname(i.pid),l:i.msg})),'تسبب ازدواجًا في المستحقات والتقارير');
  const tot=R.length+SV().length+MT().length+(S.db.stk||[]).length+Object.values(P()).reduce((a,p)=>a+(p.units||[]).length,0)||1;
  return{C,tot};
}
const DQ_S={hi:['مهم','late'],mid:['متوسط','warn'],low:['تنبيه','']};
function vDq(){
  const{C,tot}=dqChecks(),bad=C.filter(c=>c.items.length),n=sum(C,c=>c.items.length*(c.sev==='low'?0.25:1)),sc=Math.max(0,Math.round(100*(1-n/tot)));
  S.pm={title:'مراجعة جودة البيانات',sub:'درجة النظافة '+sc+'% — '+bad.length+' فحصًا به ملاحظات',cols:[{h:'الفحص',k:'t'},{h:'الأهمية',k:'t'},{h:'المشروع',k:'t'},{h:'العنصر',k:'t'}],rows:bad.flatMap(c=>c.items.map(i=>({cells:[c.t,DQ_S[c.sev][0],i.pn||'—',i.l]}))).slice(0,3000),foot:null,footSpan:0};
  return `<h1>مراجعة جودة البيانات</h1><p class="sub">يكشف النواقص والأخطاء التي تُضعف دقة التقارير وكشوف الملاك والتذكيرات، مع زر يفتح كل عنصر لإصلاحه.</p>
<div class="bar">${msel('dq.p',PL(),'كل المشاريع')}${pbtn('list')}</div>
<div class="kpis sm"><div class="kp static"><span>درجة نظافة البيانات</span><b class="${sc<80?'l':''}">${sc}%</b></div><div class="kp static"><span>فحوص بها ملاحظات</span><b>${bad.length} من ${C.length}</b></div><div class="kp static"><span>إجمالي الملاحظات</span><b>${sum(C,c=>c.items.length)}</b></div></div>
${C.map(c=>`<details class="card"${c.items.length&&c.sev==='hi'?' open':''}><summary style="cursor:pointer;display:flex;gap:10px;align-items:center"><b>${c.t}</b><span class="ch ${c.items.length?DQ_S[c.sev][1]:'ok'}">${c.items.length?c.items.length+' · '+DQ_S[c.sev][0]:'سليم ✓'}</span><small class="mut">${esc(c.hint)}</small></summary>${c.items.length?`<div style="margin-top:8px;display:grid;gap:4px">${c.items.slice(0,40).map(i=>`<button class="btn sm" style="justify-content:flex-start;text-align:start" ${i.a}>${i.pn?'<b>'+esc(i.pn)+'</b> · ':''}${esc(i.l)}</button>`).join('')}${c.items.length>40?`<small class="mut">… و${c.items.length-40} أخرى (تظهر كلها في الطباعة)</small>`:''}</div>`:''}</details>`).join('')}`;
}

/* ---- سجل الاطلاع على الكشوف الحساسة (يظهر في سجل التعديلات بعملية «اطلاع») ---- */
AU_A.view='اطلاع';
const auSeen=new Set();
function auView(k,pn,ref,once){if(once){if(auSeen.has(ref))return;auSeen.add(ref)}
  const a=S.db.audit=S.db.audit||[];a.push({id:auId(),t:Date.now(),u:auWho(),k,a:'view',pn:pn||'',ref,f:'',o:'',n:''});if(a.length>AU_MAX)a.splice(0,a.length-AU_MAX);persist()}

/* ---- المظهر ---- */
const TH_K='kth_theme',thGet=()=>{try{return localStorage.getItem(TH_K)||'auto'}catch(e){return'auto'}};
function thApply(){const m=thGet(),dk=m==='dark'||(m==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=dk?'dark':'light'}
function thSet(m){try{localStorage.setItem(TH_K,m)}catch(e){}thApply();thMenu(true)}
if(!window._thClose){window._thClose=1;document.addEventListener('click',e=>{const mm=document.getElementById('thmenu');if(mm&&!mm.hidden&&!e.composedPath().some(n=>n&&n.id==='thmenu'||n&&n.id==='thm'))mm.hidden=true});document.addEventListener('keydown',e=>{if(e.key==='Escape'){const mm=document.getElementById('thmenu');if(mm)mm.hidden=true}})}
function thMenu(rf){let b=document.getElementById('thm');const bar=document.querySelector('.topbar');if(!bar)return;
  if(!b){b=document.createElement('button');b.id='thm';b.className='btn sm';b.type='button';b.title='المظهر';b.setAttribute('aria-label','المظهر');b.textContent='◐';bar.insertBefore(b,document.getElementById('lg')||null);
    const m=document.createElement('div');m.id='thmenu';m.hidden=true;document.body.appendChild(m);
    b.onclick=e=>{e.stopPropagation();const r=b.getBoundingClientRect();m.style.top=(r.bottom+6)+'px';m.style.insetInlineStart=Math.max(8,r.left)+'px';m.hidden=!m.hidden;thMenu(true)};
    m.addEventListener('click',e=>{const o=e.target.closest('[data-th]'),k=e.target.closest('[data-sk]'),d=e.target.closest('[data-dn]');if(o){thSet(o.dataset.th);m.hidden=true}else if(k){skSet(k.dataset.sk);thMenu(true)}else if(d){dnSet(d.dataset.dn);thMenu(true)}})}
  const m=document.getElementById('thmenu'),cur=thGet();
  const sk=window.skGet?skGet():'navy',dn=window.dnGet?dnGet():'cozy',B=(a,k,l,c)=>`<button data-${a}="${k}"${c===k?' class="on"':''}>${l}${c===k?' ✓':''}</button>`;
  m.innerHTML=[['light','☀ فاتح'],['dark','☾ داكن'],['auto','◐ تلقائي (حسب الجهاز)']].map(([k,l])=>B('th',k,l,cur)).join('')+'<hr><small>الهوية اللونية</small>'+[['navy','🔷 كحلي وذهبي'],['emerald','🟢 زمردي'],['slate','⚪ رمادي هادئ'],['burgundy','🍷 بورجندي وذهبي'],['petrol','🌊 أزرق نفطي'],['amethyst','🔮 أرجواني ملكي'],['graphite','⚫ جرافيت وذهبي']].map(([k,l])=>B('sk',k,l,sk)).join('')+'<hr><small>كثافة الجداول</small>'+[['cozy','مريحة'],['compact','مضغوطة']].map(([k,l])=>B('dn',k,l,dn)).join('')}
thApply();matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(thGet()==='auto')thApply()});
setTimeout(()=>thMenu(),300);

Object.assign(VF,{tscore:vTScore,dq:vDq});
