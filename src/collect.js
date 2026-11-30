'use strict';
/* سجل التواصل + مركز التحصيل اليومي + مؤشرات الأداء */
LU['phone-call']='<path d="M13 2a9 9 0 0 1 9 9"/><path d="M13 6a5 5 0 0 1 5 5"/><path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"/>';
LU['gauge']='<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>';
VLAB.coll='مركز التحصيل';VLAB.kpi='مؤشرات الأداء';VICO.coll='phone-call';VICO.kpi='gauge';

/* ---------- سجل التواصل ---------- */
const CT=()=>S.db.contacts=Array.isArray(S.db.contacts)?S.db.contacts:[];
const CT_TYPE=[['call','اتصال هاتفي'],['wa','واتساب'],['visit','زيارة'],['msg','رسالة نصية'],['note','ملاحظة']];
const CT_RES=[['reached','تم الرد'],['noans','لم يرد'],['promise','وعد بالسداد'],['dispute','اعتراض / نزاع'],['paid','أفاد بالسداد'],['other','أخرى']];
const CT_TL=Object.fromEntries(CT_TYPE),CT_RL=Object.fromEntries(CT_RES);
const ctKey=n=>nzs(n);
const ctOf=name=>CT().filter(x=>x.key===ctKey(name)).sort((a,b)=>(b.at||0)-(a.at||0));
const ctAgo=t=>{if(!t)return '—';const d=Math.floor((TODAY-new Date(iso(t)).getTime())/864e5);return d<=0?'اليوم':d===1?'أمس':'منذ '+d+' يومًا'};
function contactDlg(name,ctx){
  ctx=ctx||{};
  formDlg({title:'تسجيل تواصل — '+name,save:'حفظ',vals:{type:'call',result:'reached',promise:'',note:''},fields:[
    {k:'type',l:'نوع التواصل',t:'select',opts:CT_TYPE},{k:'result',l:'النتيجة',t:'select',opts:CT_RES},
    {k:'promise',l:'تاريخ وعد السداد (إن وُجد)',t:'date'},{k:'note',l:'ملاحظة',t:'area',full:1}],
    onSave:o=>{
      if(o.result==='promise'&&!o.promise)return 'حدّد تاريخ وعد السداد';
      if(o.promise&&o.promise<iso(TODAY)&&o.result==='promise')return 'تاريخ الوعد يجب أن يكون اليوم أو لاحقًا';
      CT().unshift({id:'c'+uid(),key:ctKey(name),name,at:Date.now(),date:iso(TODAY),type:o.type,result:o.result,promise:o.result==='promise'?o.promise:'',note:(o.note||'').trim(),pid:ctx.pid||'',unit:ctx.unit||'',by:(S.cl&&S.cl.email)||''});
      persist();render();toast('تم تسجيل التواصل')}});
  setTimeout(()=>document.getElementById('ff_note')?.focus(),90);
}
function contactsSec(o){
  const L=ctOf(o.name);
  return `<h3>سجل التواصل ${L.length?'('+L.length+')':''}</h3><div class="acts"><button class="btn p" data-a="ctAdd" data-n="${esc(o.name)}">+ تسجيل تواصل</button></div>`+(L.length?T([{h:'التاريخ',k:'d'},{h:'النوع',k:'t'},{h:'النتيجة',k:'t'},{h:'وعد السداد',k:'d'},{h:'ملاحظة',k:'t'},{h:'',k:'ac'}],L.slice(0,50).map(x=>({cells:[fs_(x.date),CT_TL[x.type]||'',CT_RL[x.result]||'',x.promise?fs_(x.promise):'—',esc(x.note)||'—',`<button class="btn sm dng" data-a="ctDel" data-i="${esc(x.id)}">حذف</button>`]}))):'<div class="tw"><p class="empty">لا يوجد تواصل مسجل بعد.</p></div>');
}
Object.assign(act,{ctAdd:b=>contactDlg(b.dataset.n,{pid:b.dataset.p,unit:b.dataset.u}),ctDel:b=>arm(b,()=>{S.db.contacts=CT().filter(x=>x.id!==b.dataset.i);persist();render()})});

/* ---------- مركز التحصيل اليومي ---------- */
Object.assign(S,{co:{q:'',p:'',f:'all'}});
const CO_F=[['all','الكل'],['broken','وعود منتهية'],['today','وعد اليوم'],['none','بلا تواصل > 7 أيام'],['prom','وعد قادم'],['fresh','تواصل حديث']];
function coModel(all){
  const E=S.co,M=new Map(),td=iso(TODAY);
  for(const x of all){
    if(x.ext||!x.r.late_n||!nm(x.c.tenant))continue;if(!MS(E.p,x.pid))continue;
    const k=ctKey(x.c.tenant),o=M.get(k)||{key:k,name:nm(x.c.tenant),late:0,n:0,units:[],cs:[],oldest:0};
    const li=(x.r.inst||[]).filter(i=>i.late&&i.due>0.005);
    o.late+=x.r.late||0;o.n+=x.r.late_n;o.units.push(x.pn+' / '+x.c.unit);o.cs.push(x);
    for(const i of li)if(i.date!=null){const d=Math.floor((TODAY-i.date)/864e5);if(d>o.oldest)o.oldest=d}
    M.set(k,o);
  }
  const out=[...M.values()];
  for(const o of out){
    const L=ctOf(o.name),last=L[0],pr0=L.find(c=>c.promise),pr=pr0&&!L.some(c=>c.at>pr0.at&&c.result==='paid')?pr0:null;
    o.last=last||null;o.lastDays=last?Math.floor((TODAY-new Date(last.date).getTime())/864e5):null;
    o.promise=pr||null;
    const pdte=o.promise&&o.promise.promise;
    o.pst=!pdte?'':pdte<td?'broken':pdte===td?'today':'future';
    o.phone=tenPhone(o.name)||'';
    o.pri=o.pst==='broken'?0:o.pst==='today'?1:(o.last==null||o.lastDays>7)?2:o.pst==='future'?4:3;
  }
  const q=E.q;let L=out.filter(o=>!q||smartHit(q,o.name,o.units.join(' '),o.phone));
  const fl={broken:o=>o.pst==='broken',today:o=>o.pst==='today',none:o=>o.last==null||o.lastDays>7,prom:o=>o.pst==='future',fresh:o=>o.last&&o.lastDays<=7}[E.f];
  const base=L;if(fl)L=L.filter(fl);
  L.sort((a,b)=>a.pri-b.pri||b.oldest-a.oldest||b.late-a.late);
  return{L,base,all:out};
}
function vColl(all){
  const E=S.co,{L,base,all:A}=coModel(all),td=iso(TODAY);
  const kp=(l,v,i,c)=>`<div class="kp static ${c||''}"><span>${l}</span><b>${v}</b><i>${i||''}</i></div>`;
  const cnt=f=>A.filter({broken:o=>o.pst==='broken',today:o=>o.pst==='today',none:o=>o.last==null||o.lastDays>7,prom:o=>o.pst==='future',fresh:o=>o.last&&o.lastDays<=7}[f]).length;
  const pst={broken:'<span class="ch late">وعد منتهٍ</span>',today:'<span class="ch warn">وعد اليوم</span>',future:'<span class="ch ok">وعد قادم</span>',['']:''};
  const cols=[{h:'المستأجر',k:'t'},{h:'الوحدات',k:'t'},{h:'المتأخر',k:'n'},{h:'الأقساط',k:'n'},{h:'أقدم تأخر',k:'n'},{h:'الجوال',k:'t'},{h:'آخر تواصل',k:'t'},{h:'الوعد',k:'t'},{h:'',k:'ac'}];
  const rws=L.map(o=>{const x=o.cs.slice().sort((a,b)=>(b.r.late||0)-(a.r.late||0))[0];
    return{cls:o.pst==='broken'?'late':'',cells:[`<b>${esc(o.name)}</b>`,esc(o.units.slice(0,3).join('، '))+(o.units.length>3?' +'+(o.units.length-3):''),fm(o.late),o.n,o.oldest+' يومًا',o.phone?'<bdi>'+esc(o.phone)+'</bdi>':'<span class="mut">—</span>',o.last?`${ctAgo(o.last.at)} <small>${esc(CT_RL[o.last.result]||'')}</small>`:'<span class="mut">لم يُتواصل</span>',o.pst?`${pst[o.pst]} <small>${fs_(o.promise.promise)}</small>`:'—',
      `<span class="acts" style="margin:0;flex-wrap:nowrap"><button class="btn sm p" data-a="coWa" data-p="${esc(x.pid)}" data-c="${esc(x.c.id)}">واتساب</button><button class="btn sm" data-a="ctAdd" data-n="${esc(o.name)}" data-p="${esc(x.pid)}" data-u="${esc(x.c.unit)}">تسجيل تواصل</button><button class="btn sm" data-a="personOpen" data-n="${esc(o.name)}">ملف</button></span>`]}});
  S.pm={title:'مركز التحصيل اليومي',sub:L.length+' مستأجرًا متأخرًا — '+td,cols:cols.slice(0,8),rows:L.map(o=>({cells:[o.name,o.units.join('، '),fm(o.late),o.n,o.oldest+' يومًا',o.phone,o.last?ctAgo(o.last.at)+' — '+(CT_RL[o.last.result]||''):'لم يُتواصل',o.pst?({broken:'منتهٍ',today:'اليوم',future:'قادم'}[o.pst])+' '+o.promise.promise:'']})),foot:['الإجمالي ('+L.length+')','',fm(L.reduce((a,o)=>a+o.late,0)),L.reduce((a,o)=>a+o.n,0),'','','',''],footSpan:0};
  return `<h1>مركز التحصيل</h1><p class="sub">من يجب التواصل معه اليوم: مرتّبون بالأولوية (وعود منتهية، ثم وعود اليوم، ثم من لم يُتواصل معهم أكثر من 7 أيام، ثم الأقدم تأخرًا والأكبر مبلغًا). سجّل نتيجة كل تواصل ليتذكّر النظام الوعود.</p>
<div class="bar">${msel('co.p',PL(),'كل المشاريع')}<input type="search" id="co_q" placeholder="بحث: اسم، وحدة، جوال" value="${esc(E.q)}">${pbtn('list')}</div>
<div class="kpis sm">${kp('مستأجرون متأخرون',A.length,'',  '')}${kp('إجمالي المتأخر',fm(A.reduce((a,o)=>a+o.late,0)),'','')}${kp('وعود منتهية',cnt('broken'),'لم يُسدَّد بعد انتهائها',cnt('broken')?'l':'')}${kp('بلا تواصل > 7 أيام',cnt('none'),'','')}</div>
<div class="tabs">${CO_F.map(([k,l])=>`<button data-a="coF" data-f="${k}" class="${E.f===k?'on':''}">${l}${k==='all'?' ('+base.length+')':''}</button>`).join('')}</div>
${L.length?T(cols,rws,{foot:S.pm.foot.concat(['']),footSpan:0}):'<div class="card empty">لا يوجد متأخرون ضمن هذا التصفية 🎉</div>'}`;
}
VF.coll=vColl;
Object.assign(act,{coF:b=>{S.co.f=b.dataset.f;render()},coWa:b=>remindDlg(b.dataset.p,b.dataset.c)});
document.addEventListener('input',e=>{if(e.target.id==='co_q'){S.co.q=e.target.value.trim();render()}});
const coBadge=()=>{try{return coModel(rows()).all.filter(o=>o.pst==='broken'||o.pst==='today').length}catch{return 0}};

/* ---------- مؤشرات الأداء ---------- */
function kpiModel(all){
  const rent=all.filter(x=>!x.ext),td=iso(TODAY),ym=td.slice(0,7);
  const pm=(()=>{const d=new Date(TODAY);d.setUTCMonth(d.getUTCMonth()-1);return iso(d.getTime()).slice(0,7)})();
  const sm=unitsSummary(),tot=sm.reduce((a,x)=>a+x.total,0),rented=sm.reduce((a,x)=>a+x.rented,0),avail=sm.reduce((a,x)=>a+x.avail,0),pend=sm.reduce((a,x)=>a+x.pend,0);
  let c0=0,c1=0;const byM={};
  for(const x of rent)for(const p of x.c.payments||[]){const m=String(p.date||'').slice(0,7);if(!m)continue;const a=+p.amount||0;byM[m]=(byM[m]||0)+a;if(m===ym)c0+=a;if(m===pm)c1+=a}
  const lateX=rent.filter(x=>x.r.late_n>0);
  let sd=0,sn=0;for(const x of lateX)for(const i of x.r.inst||[])if(i.late&&i.due>0.005&&i.date!=null){sd+=Math.max(0,Math.floor((TODAY-i.date)/864e5));sn++}
  const byP=new Map();for(const x of rent){if(!x.r.late)continue;const o=byP.get(x.pid)||{name:x.pn,late:0,n:0};o.late+=x.r.late;o.n+=x.r.late_n;byP.set(x.pid,o)}
  const exp60=rent.filter(x=>x.r.st==='ساري'&&x.c.end&&pd(x.c.end)>=TODAY&&pd(x.c.end)<=TODAY+60*864e5).length;
  let vac30=0;for(const[pid,p]of Object.entries(P()))for(const u of p.units||[]){const i=unitInfo(p,u);if(i.st==='avail'&&i.last&&i.last.c.end&&TODAY-pd(i.last.c.end)>30*864e5)vac30++}
  const months=[];{const d=new Date(TODAY);for(let k=5;k>=0;k--){const e=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()-k,1));const m=iso(e.getTime()).slice(0,7);months.push([m,byM[m]||0])}}
  return{tot,rented,avail,pend,occ:tot?Math.round(rented/tot*100):0,c0,c1,delta:c1?Math.round((c0-c1)/c1*100):null,avgLate:sn?Math.round(sd/sn):0,lateTen:new Set(lateX.map(x=>ctKey(x.c.tenant))).size,lateAmt:lateX.reduce((a,x)=>a+(x.r.late||0),0),top:[...byP.values()].sort((a,b)=>b.late-a.late).slice(0,6),exp60,vac30,months,ym,pm};
}
function vKpi(all){
  const K=kpiModel(all),mx=Math.max(1,...K.months.map(m=>m[1])),tl=Math.max(1,...K.top.map(o=>o.late));
  const kp=(l,v,i,c)=>`<div class="kp static ${c||''}"><span>${l}</span><b>${v}</b><i>${i||''}</i></div>`;
  const dl=K.delta==null?'':(K.delta>=0?'▲ ':'▼ ')+Math.abs(K.delta)+'% عن الشهر الماضي';
  S.pm={title:'مؤشرات الأداء',sub:'حتى '+iso(TODAY),cols:[{h:'المؤشر',k:'t'},{h:'القيمة',k:'t'}],rows:[['نسبة الإشغال',K.occ+'%'],['الوحدات (إجمالي / مؤجرة / متاحة)',K.tot+' / '+K.rented+' / '+K.avail],['المحصَّل هذا الشهر',fm(K.c0)],['المحصَّل الشهر الماضي',fm(K.c1)],['متوسط أيام التأخر',K.avgLate],['إجمالي المتأخر',fm(K.lateAmt)],['مستأجرون متأخرون',K.lateTen],['عقود تنتهي خلال 60 يومًا',K.exp60],['وحدات شاغرة منذ أكثر من 30 يومًا',K.vac30]].map(r=>({cells:r})),foot:null};
  const bars=K.months.map(([m,v])=>`<div class="kbar"><b style="height:${Math.round(v/mx*100)}%" title="${fm(v)}"></b><span>${m.slice(5)}</span><small>${v?fm(v):'—'}</small></div>`).join('');
  const tops=K.top.length?K.top.map(o=>`<div class="krow"><span>${esc(o.name)}</span><i><u style="width:${Math.round(o.late/tl*100)}%"></u></i><b>${fm(o.late)}</b></div>`).join(''):'<p class="empty">لا متأخرات 🎉</p>';
  return `<h1>مؤشرات الأداء</h1><p class="sub">لقطة سريعة عن الإشغال والتحصيل والتأخر، محسوبة من بياناتك الحالية.</p>
<div class="bar">${pbtn('list')}</div>
<div class="kpis">${kp('نسبة الإشغال',K.occ+'%',K.rented+' من '+K.tot+' وحدة','')}${kp('المحصَّل هذا الشهر',fm(K.c0),dl,'')}${kp('متوسط أيام التأخر',K.avgLate+' يومًا',K.lateTen+' مستأجرًا متأخرًا',K.avgLate>30?'l':'')}${kp('إجمالي المتأخر',fm(K.lateAmt),'','l')}</div>
<div class="kpis sm">${kp('عقود تنتهي خلال 60 يومًا',K.exp60,'خطّط للتجديد','')}${kp('شاغرة أكثر من 30 يومًا',K.vac30,'تحتاج تسويقًا','')}${kp('منتهية بانتظار القرار',K.pend,'','')}${kp('متاحة للإيجار',K.avail,'','')}</div>
<div class="kgrid"><section class="card"><h3>المحصَّل آخر 6 أشهر</h3><div class="kbars">${bars}</div></section><section class="card"><h3>أكثر المشاريع تأخرًا</h3>${tops}</section></div>`;
}
VF.kpi=vKpi;

/* ---------- منع التكرار: أسماء/جوالات/هويات مشابهة عند الإدخال ---------- */
const dgt=s=>String(s||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g,'');
function nameLike(kind,name,phone,idno,self){
  const t=mgTok(name||'');if(!t.length&&!dgt(phone)&&!dgt(idno))return[];
  const ph=dgt(phone).slice(-9),id=dgt(idno),me=nzs(self||''),nk=nzs(name||''),out=[];
  for(const o of peopleIndex().values()){
    const has=kind==='owners'?(o.own.length||o.vac.length||(o.reg&&o.reg.owners)):(o.ten.length||(o.reg&&o.reg.tenants));if(!has)continue;
    const k=nzs(o.name);if(k===nk||(me&&k===me))continue;
    const u=mgTok(o.name),[s,l]=t.length<=u.length?[t,u]:[u,t];
    let why='';
    const reg=(o.reg&&(o.reg.owners||o.reg.tenants))||{};
    if(ph.length>=9&&dgt(reg.phone).slice(-9)===ph)why='نفس الجوال';
    else if(id.length>=6&&dgt(reg.idno)===id)why='نفس الهوية';
    else if(s.length>=2&&s.every(w=>l.includes(w)))why='اسم مشابه';
    else if(s.length>=2&&t[0]===u[0]&&t[t.length-1]===u[u.length-1])why='الاسم الأول والأخير متطابقان';
    if(why)out.push(o.name+' ('+why+')');
  }
  return out.slice(0,5);
}
