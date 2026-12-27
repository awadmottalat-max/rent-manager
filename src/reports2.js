'use strict';
/* شكل التقارير: غلاف · رسوم بيانية (اختيارية عند الطباعة) · ترقيم وتذييل رسمي · تقرير الإدارة الشهري · مقارنة المشاريع · ربحية الوحدات والملاك */

/* ================= خيارات الطباعة ================= */
const pxGet=(k,d)=>{try{const v=localStorage.getItem('kth_px_'+k);return v==null?d:v}catch{return d}};
const pxOn=k=>pxGet(k,k==='cover'?'1':'0')==='1';
const pxHs=()=>{const v=pxGet('hs','classic');return['classic','modern','compact'].includes(v)?v:'classic'};
const pxOpts=()=>`<span class="pxo"><label title="شكل ترويسة التقرير المطبوع"><select data-pxs="hs"><option value="classic"${pxHs()==='classic'?' selected':''}>ترويسة كلاسيكية</option><option value="modern"${pxHs()==='modern'?' selected':''}>ترويسة عصرية</option><option value="compact"${pxHs()==='compact'?' selected':''}>ترويسة مختصرة</option></select></label><label title="يضيف مربعات توقيع وختم في آخر التقرير"><input type="checkbox" data-px="sign"${pxOn('sign')?' checked':''}> ختم وتوقيع</label><label title="يضيف صفحة غلاف رسمية في أول التقرير المطبوع"><input type="checkbox" data-px="cover"${pxOn('cover')?' checked':''}> غلاف</label><label title="يضيف الرسوم البيانية إلى التقرير المطبوع (تظهر دائمًا على الشاشة)"><input type="checkbox" data-px="charts"${pxOn('charts')?' checked':''}> رسوم بيانية</label></span>`;
document.addEventListener('change',e=>{const hk=e.target&&e.target.dataset&&e.target.dataset.pxs;if(hk){try{localStorage.setItem('kth_px_'+hk,e.target.value)}catch{}document.querySelectorAll('select[data-pxs="'+hk+'"]').forEach(i=>i.value=e.target.value);return}const k=e.target&&e.target.dataset&&e.target.dataset.px;if(!k)return;try{localStorage.setItem('kth_px_'+k,e.target.checked?'1':'0')}catch{}document.querySelectorAll('input[data-px="'+k+'"]').forEach(i=>i.checked=e.target.checked)});

/* ================= رقم مرجعي واسم المُصدِر ================= */
function rpRef(title){
  const d=new Date(),p=n=>String(n).padStart(2,'0');let h=0;for(const ch of String(title||''))h=(h*31+ch.charCodeAt(0))%1000;
  return 'KT-'+String(d.getFullYear()).slice(2)+p(d.getMonth()+1)+p(d.getDate())+'-'+p(d.getHours())+p(d.getMinutes())+'-'+String(h).padStart(3,'0');
}
const rpWho=()=>{const c=S.cl;return(c&&c.on&&((c.me&&(c.me.name||c.me.full_name))||c.name||c.email))||''};
const rpEn=()=>window.LANG==='en';
function rpPageStyle(ref,who){
  const q=s=>String(s||'').replace(/["\\\n]/g,' ');const en=rpEn();
  const f='font-family:Tahoma,Arial,sans-serif;font-size:8.5px;color:#6b7893;';
  const box=`@bottom-center{content:"${en?'Page ':'صفحة '}" counter(page) "${en?' of ':' من '}" counter(pages);${f}direction:${en?'ltr':'rtl'}}@bottom-right{content:"${q(ref)}";${f}direction:ltr}@bottom-left{content:"${who?q((en?'Issued by: ':'أصدره: ')+who):''}";${f}direction:${en?'ltr':'rtl'}}`;
  return `<style class="pgx">@page{${box}}@page land{${box}}</style>`;
}

/* ================= رسوم بيانية SVG (تُطبع بألوانها) ================= */
const CH={navy:'#1d3470',gold:'#b8935a',green:'#2f9e6a',red:'#d64545',amber:'#e0a030',blue:'#5b8bd9',gray:'#9aa3b5',purple:'#8e6bbf'};
const chShort=n=>{n=+n||0;const a=Math.abs(n);return window.__hideAmt?'':a>=1e6?(n/1e6).toFixed(1).replace(/\.0$/,'')+'م':a>=1e3?Math.round(n/1e3)+'ألف':String(Math.round(n))};
const chCut=(s,n)=>{s=String(s==null?'':s);return s.length>n?s.slice(0,n-1)+'…':s};
function chFig(title,svg){return `<figure class="chf"><figcaption>${title}</figcaption>${svg}</figure>`}
function chBars(title,cats,series,o={}){
  const W=o.w||520,H=o.h||230,L=44,R=10,T=18,B=46,iw=W-L-R,ih=H-T-B;
  const mx=Math.max(1,...series.flatMap(s=>s.v.map(x=>+x||0))),nc=cats.length||1,gw=iw/nc,bw=Math.min(34,(gw*.78)/series.length);
  let g='';for(let i=0;i<=4;i++){const y=T+ih-ih*i/4;g+=`<line x1="${L}" x2="${W-R}" y1="${y}" y2="${y}" stroke="#e3e8f1"/><text x="${L-5}" y="${y+3}" font-size="9" fill="#8793aa" text-anchor="end">${chShort(mx*i/4)}</text>`}
  let b='';cats.forEach((c,i)=>{const x0=L+gw*i+(gw-bw*series.length)/2;series.forEach((s,j)=>{const v=+s.v[i]||0,h=ih*v/mx,x=x0+bw*j;b+=`<rect x="${x.toFixed(1)}" y="${(T+ih-h).toFixed(1)}" width="${(bw-2).toFixed(1)}" height="${Math.max(0,h).toFixed(1)}" rx="3" fill="${s.c}"/>`;if(v>0&&nc<=10)b+=`<text x="${(x+bw/2-1).toFixed(1)}" y="${(T+ih-h-3).toFixed(1)}" font-size="8.5" fill="#445" text-anchor="middle">${chShort(v)}</text>`});b+=`<text x="${(L+gw*i+gw/2).toFixed(1)}" y="${H-B+14}" font-size="9.5" fill="#334" text-anchor="middle">${esc(chCut(c,nc>6?9:14))}</text>`});
  const lg=series.length>1?series.map((s,i)=>`<rect x="${W-R-90*(i+1)}" y="2" width="10" height="10" rx="2" fill="${s.c}"/><text x="${W-R-90*(i+1)-4}" y="11" font-size="10" fill="#334" text-anchor="end">${esc(s.n)}</text>`).join(''):'';
  return chFig(title,`<svg viewBox="0 0 ${W} ${H}" class="chs" role="img">${g}${b}${lg}</svg>`);
}
function chHBars(title,items,o={}){
  const W=o.w||520,rh=24,H=Math.max(40,items.length*rh+12),L=o.lw||130,R=54,iw=W-L-R,mx=Math.max(o.max||0,1e-9,...items.map(i=>+i.v||0));
  const fmt=o.fmt||chShort;
  const b=items.map((it,i)=>{const y=6+i*rh,w=Math.max(0,iw*(+it.v||0)/mx);return `<text x="${L-6}" y="${y+13}" font-size="10" fill="#334" text-anchor="end">${esc(chCut(it.l,22))}</text><rect x="${L}" y="${y+3}" width="${iw}" height="12" rx="6" fill="#eef2f8"/><rect x="${L}" y="${y+3}" width="${w.toFixed(1)}" height="12" rx="6" fill="${it.c||CH.navy}"/><text x="${(L+iw+5)}" y="${y+13}" font-size="10" fill="#334">${fmt(it.v)}</text>`}).join('');
  return chFig(title,`<svg viewBox="0 0 ${W} ${H}" class="chs" role="img">${b}</svg>`);
}
function chDonut(title,items,o={}){
  const tot=sum(items,i=>+i.v||0),R=62,r=38,cx=72,cy=72;let a0=-Math.PI/2,p='';
  if(tot>0)items.forEach(it=>{const v=+it.v||0;if(v<=0)return;const a1=a0+2*Math.PI*v/tot;if(v>=tot-1e-9){p+=`<circle cx="${cx}" cy="${cy}" r="${(R+r)/2}" fill="none" stroke="${it.c}" stroke-width="${R-r}"/>`}else{const x=(rr,a)=>(cx+rr*Math.cos(a)).toFixed(2),y=(rr,a)=>(cy+rr*Math.sin(a)).toFixed(2),lg=a1-a0>Math.PI?1:0;p+=`<path d="M${x(R,a0)} ${y(R,a0)}A${R} ${R} 0 ${lg} 1 ${x(R,a1)} ${y(R,a1)}L${x(r,a1)} ${y(r,a1)}A${r} ${r} 0 ${lg} 0 ${x(r,a0)} ${y(r,a0)}Z" fill="${it.c}"/>`}a0=a1});
  else p=`<circle cx="${cx}" cy="${cy}" r="${(R+r)/2}" fill="none" stroke="#e3e8f1" stroke-width="${R-r}"/>`;
  const fmt=o.fmt||chShort,lg=items.map((it,i)=>`<rect x="160" y="${14+i*22}" width="11" height="11" rx="3" fill="${it.c}"/><text x="176" y="${24+i*22}" font-size="10.5" fill="#334">${esc(it.l)} — ${fmt(it.v)}${tot>0?' ('+Math.round(100*(+it.v||0)/tot)+'%)':''}</text>`).join('');
  const H=Math.max(150,items.length*22+24);
  return chFig(title,`<svg viewBox="0 0 400 ${H}" class="chs" role="img">${p}<text x="${cx}" y="${cy-2}" font-size="15" font-weight="700" fill="#14234b" text-anchor="middle">${o.center!=null?o.center:chShort(tot)}</text><text x="${cx}" y="${cy+13}" font-size="9" fill="#8793aa" text-anchor="middle">${o.sub||''}</text>${lg}</svg>`);
}
const chWrap=a=>a&&a.length?`<div class="chrow">${a.join('')}</div>`:'';

/* ================= غلاف التقرير ================= */
function coverHtml({title,sub,kpis,pid,note}){
  const en=rpEn(),now=new Date(),p=n=>String(n).padStart(2,'0'),dt=iso(todayNow())+' '+p(now.getHours())+':'+p(now.getMinutes());
  const K=(kpis||[]).filter(k=>k&&k.v!=null&&k.v!=='').slice(0,6);
  return `<div class="cover"><div class="cv-top"><img src="assets/logo.svg" alt="كثيب">${pid?`<img class="cv-pl" src="${esc(projLogo(pid))}" alt="">`:''}</div>
<div class="cv-mid"><small class="cv-co">${en?'Kathib Operations and Maintenance Co.':'شركة كثيب للتشغيل والصيانة'}</small><h1>${title}</h1>${sub?`<p class="cv-sub">${sub}</p>`:''}<i class="cv-rule"></i>
${K.length?`<div class="cv-k">${K.map(k=>`<div><span>${esc(k.l)}</span><b>${k.v}</b></div>`).join('')}</div>`:''}${note?`<p class="cv-note">${note}</p>`:''}</div>
<div class="cv-bot"><div><span>${en?'Report ref.':'الرقم المرجعي'}</span><b dir="ltr">${rpRef(plain(title))}</b></div><div><span>${en?'Issued':'تاريخ الإصدار'}</span><b dir="ltr">${dt}</b></div>${rpWho()?`<div><span>${en?'Issued by':'أصدره'}</span><b>${esc(rpWho())}</b></div>`:''}</div></div>`;
}
/* مؤشرات تلقائية للغلاف من تقارير الجداول (عدد السجلات + مجاميع صف الإجمالي) */
function autoKpis(m){
  const k=[];try{
    const n=(m.rows||[]).filter(r=>!((r.cls||'').includes('grp'))).length;k.push({l:'عدد السجلات',v:fm(n)});
    if(m.foot&&m.cols){const cs=(m.cols||[]).filter(c=>c.k!=='ac');m.foot.forEach((f,i)=>{const t=plain(f).replace(/[,٬\s]/g,'');if(k.length<5&&cs[i]&&t!==''&&/^-?\d+(\.\d+)?$/.test(t)&&plain(cs[i].h))k.push({l:plain(cs[i].h),v:fm(+t)})})}
  }catch{}return k;
}
function listDocX(m){
  const body=(m.pre||'')+(pxOn('charts')&&S.pmCh&&S.pmCh.length?chWrap(S.pmCh):'')+T(m.cols,m.rows,{print:true,foot:m.foot,footSpan:m.footSpan})+(m.post||'');
  const nrows=(m.rows||[]).length,cover=pxOn('cover')&&(m.cover||nrows>=15)?coverHtml({title:m.title,sub:m.sub,kpis:m.kpis||autoKpis(m)}):'';
  return docHtml({title:m.title,sub:m.sub,land:true,body,cover});
}

/* ================= أدوات مشتركة للتقارير الجديدة ================= */
const rpT=(h,rws,foot,print,cls)=>`<table class="${print?'ls-i':'t'} ${cls||''}"><thead><tr>${h.map(x=>'<th>'+x+'</th>').join('')}</tr></thead><tbody>${rws.map(r=>{const o=Array.isArray(r)?{c:r}:r;return '<tr'+(o.cls?' class="'+o.cls+'"':'')+(o.at&&!print?o.at:'')+'>'+o.c.map(c=>'<td>'+c+'</td>').join('')+'</tr>'}).join('')}</tbody>${foot?'<tfoot><tr class="tt">'+foot.map(c=>'<td>'+c+'</td>').join('')+'</tr></tfoot>':''}</table>`;
const rpSec=(h,b)=>`<h3 style="margin:16px 0 6px">${h}</h3>${b}`;
const rpSum=a=>`<div class="sum rp-sum">${a.map(k=>`<div><span>${k[0]}</span><b${k[2]?' class="'+k[2]+'"':''}>${k[1]}</b></div>`).join('')}</div>`;
const rpPct=(a,b)=>b>0.005?Math.round(1000*a/b)/10:null;
const rpPctS=v=>v==null?'—':v+'%';
const rpMonths=n=>{const y=+iso(TODAY).slice(0,4),m=+iso(TODAY).slice(5,7)-1,o=[];for(let i=0;i<n;i++)o.push(new Date(Date.UTC(y,m-i,1)).toISOString().slice(0,7));return o};
const rpScope=()=>{const sc=typeof scopeSet==='function'?scopeSet():null;return pid=>!sc||sc.has(pid)};
const rpPids=sel=>{const ok=rpScope();return Object.keys(P()).filter(pid=>ok(pid)&&MS(sel,pid))};
const rpOpen=(x)=>` data-a="open" data-p="${esc(x.pid)}" data-c="${esc(x.c.id)}"`;
const todayMs=()=>pd(iso(TODAY));
function rpOcc(pid){const p=P()[pid],us=p.units||[];let r=0;for(const u of us){try{if(unitInfo(p,u).act)r++}catch{}}return{n:us.length,r}}

/* ================= تقرير الإدارة الشهري ================= */
Object.assign(S,{mr:{m:rpMonths(1)[0],p:''}});
const MR_B=['1–30 يومًا','31–60 يومًا','61–90 يومًا','أكثر من 90'];
function mrData(){
  const E=S.mr,M=E.m,pids=rpPids(E.p),per={},t0=todayMs(),ends=[],lt={};
  for(const pid of pids){const o=rpOcc(pid);per[pid]={pid,name:pname(pid),units:o.n,rented:o.r,exp:0,col:0,late:0,ag:[0,0,0,0],mtn:0,mtc:0,mtd:0,mto:0,end:0}}
  const col6={};rpMonths(6).forEach(m=>col6[m]=0);
  const m6=[...Object.keys(col6)].reverse();
  for(const x of rows()){
    const e=per[x.pid];if(!e||x.ext)continue;
    for(const i of x.r.inst||[]){
      if(i.date!=null&&iso(i.date).slice(0,7)===M&&!i.waived)e.exp+=i.amount;
      if(i.late&&!i.waived&&i.date!=null){const d=Math.floor((t0-i.date)/DAY),b=d>90?3:d>60?2:d>30?1:0;e.ag[b]+=i.due;e.late+=i.due}
    }
    for(const pm of x.c.payments||[]){const m=String(pm.date||'').slice(0,7);if(m===M)e.col+=+pm.amount||0;if(m in col6&&MS(E.p,x.pid))col6[m]+=+pm.amount||0}
    if(x.r.late>0.005){const k=nzs(x.c.tenant||'');(lt[k]=lt[k]||{t:x.c.tenant||'—',pn:x.pn,late:0,n:0,x}).late+=x.r.late;lt[k].n++}
    if(x.r.st==='ساري'&&x.r.daysToEnd!=null&&x.r.daysToEnd>=0&&x.r.daysToEnd<=60){e.end++;ends.push(x)}
  }
  for(const x of MT()){const e=per[x.pid];if(!e||x.status==='cancel')continue;
    if(String(x.date||'').slice(0,7)===M){e.mtn++;e.mtc+=mtCost(x)}
    if(x.status==='done'&&String(x.done||'').slice(0,7)===M)e.mtd++;
    if(x.status!=='done')e.mto++}
  const L=Object.values(per).sort((a,b)=>a.name.localeCompare(b.name,'ar'));
  const T_=k=>sum(L,e=>e[k]);
  const ag=[0,1,2,3].map(i=>sum(L,e=>e.ag[i]));
  return{L,ends:ends.sort((a,b)=>a.r.daysToEnd-b.r.daysToEnd),late:Object.values(lt).sort((a,b)=>b.late-a.late),ag,m6,col6,
    exp:T_('exp'),col:T_('col'),lateT:T_('late'),units:T_('units'),rented:T_('rented'),mtc:T_('mtc'),mtn:T_('mtn'),mtd:T_('mtd'),mto:T_('mto'),pids};
}
function mrCharts(D){
  return[
    D.L.length>1?chBars('المستحق للشهر مقابل المحصَّل — حسب المشروع',D.L.map(e=>e.name),[{n:'المستحق',c:CH.navy,v:D.L.map(e=>e.exp)},{n:'المحصَّل',c:CH.green,v:D.L.map(e=>e.col)}]):'',
    chDonut('أعمار المتأخرات',MR_B.map((l,i)=>({l,v:D.ag[i],c:[CH.amber,'#e8833a',CH.red,'#8b1e1e'][i]})),{center:chShort(D.lateT),sub:'إجمالي المتأخرات'}),
    chBars('التحصيل الشهري — آخر 6 أشهر',D.m6.map(m=>m.slice(2)),[{n:'المحصَّل',c:CH.gold,v:D.m6.map(m=>D.col6[m])}],{w:520})
  ].filter(Boolean);
}
function mrHtml(D,print,withCharts){
  const E=S.mr,occ=rpPct(D.rented,D.units);
  const prj=rpT(['المشروع','الوحدات','المؤجرة','الإشغال','المستحق للشهر','المحصَّل خلال الشهر','المتأخرات الحالية','عقود تنتهي ≤60 يومًا'],D.L.map(e=>[esc(e.name),e.units,e.rented,rpPctS(rpPct(e.rented,e.units)),fm(r2(e.exp)),fm(r2(e.col)),fm(r2(e.late)),e.end||'—']),['الإجمالي',D.units,D.rented,rpPctS(occ),fm(r2(D.exp)),fm(r2(D.col)),fm(r2(D.lateT)),sum(D.L,e=>e.end)||'—'],print);
  const age=rpT(['المشروع',...MR_B,'الإجمالي'],D.L.filter(e=>e.late>0.005).map(e=>[esc(e.name),...e.ag.map(v=>v>0.005?fm(r2(v)):'—'),fm(r2(e.late))]),['الإجمالي',...D.ag.map(v=>fm(r2(v))),fm(r2(D.lateT))],print);
  const top=rpT(['المستأجر','المشروع','عدد العقود','المتأخرات'],D.late.slice(0,10).map(o=>({c:[esc(o.t),esc(o.pn),o.n,'<b>'+fm(r2(o.late))+'</b>'],cls:'late',at:rpOpen(o.x)})),null,print);
  const end=rpT(['المشروع','الوحدة','المستأجر','ينتهي في','المتبقي','الإيجار'],D.ends.slice(0,15).map(x=>({c:[esc(x.pn),esc(x.c.unit),esc(x.c.tenant||'—'),esc(x.c.end||''),x.r.daysToEnd+' يومًا',fm(x.c.rent)],cls:x.r.daysToEnd<=30?'soon':'',at:rpOpen(x)})),null,print);
  const mt=rpT(['المشروع','طلبات فُتحت في الشهر','أُنجزت في الشهر','مفتوحة حاليًا','تكلفة طلبات الشهر'],D.L.filter(e=>e.mtn||e.mto||e.mtd).map(e=>[esc(e.name),e.mtn,e.mtd,e.mto,fm(r2(e.mtc))]),['الإجمالي',D.mtn,D.mtd,D.mto,fm(r2(D.mtc))],print);
  return rpSum([['المستحق للشهر '+E.m,fm(r2(D.exp))],['المحصَّل خلال الشهر',fm(r2(D.col)),'g'],['المتأخرات الحالية',fm(r2(D.lateT)),D.lateT>0.005?'l':''],['الإشغال',rpPctS(occ)],['طلبات صيانة مفتوحة',D.mto],['تكلفة صيانة الشهر',fm(r2(D.mtc))]])
   +(withCharts?chWrap(mrCharts(D)):'')
   +rpSec('المؤشرات حسب المشروع',D.L.length?prj:'<p class="empty">لا مشاريع.</p>')
   +(D.lateT>0.005?rpSec('أعمار المتأخرات (حتى تاريخ الإصدار)',age)+rpSec('أكبر المتأخرين',top):'')
   +(D.ends.length?rpSec('عقود تنتهي خلال 60 يومًا',end):'')
   +(D.mtn||D.mto||D.mtd?rpSec('الصيانة',mt):'');
}
const mrKpis=D=>[{l:'المستحق للشهر',v:fm(r2(D.exp))},{l:'المحصَّل خلال الشهر',v:fm(r2(D.col))},{l:'المتأخرات الحالية',v:fm(r2(D.lateT))},{l:'الإشغال',v:rpPctS(rpPct(D.rented,D.units))},{l:'طلبات صيانة مفتوحة',v:D.mto},{l:'تكلفة صيانة الشهر',v:fm(r2(D.mtc))}];
function vMgmtRep(){
  const E=S.mr,D=mrData(),ms=rpMonths(24);
  return `<h1>تقرير الإدارة الشهري</h1><p class="sub">تقرير موحَّد في ملف واحد: المستحق والمحصَّل والإشغال والمتأخرات وأعمارها وأكبر المتأخرين والعقود المنتهية والصيانة، لكل مشروع أو لكل المشاريع، جاهز للتسليم للإدارة (غلاف + رسوم بيانية اختيارية عند الطباعة).</p>
<div class="bar"><select id="mr_m">${ms.map(m=>`<option${m===E.m?' selected':''}>${m}</option>`).join('')}</select>${msel('mr.p',PL(),'كل المشاريع')}${rpTools("mgmtrep")}</div>${mrHtml(D,false,true)}`;
}
VF.mgmtrep=vMgmtRep;
document.addEventListener('change',e=>{if(e.target.id==='mr_m'){S.mr.m=e.target.value;render()}});
function mrDoc(){
  const D=mrData(),E=S.mr,pid=D.pids.length===1?D.pids[0]:null;
  const sub='شهر '+E.m+' — '+(MSV(E.p).length?esc(MSV(E.p).map(pname).join('، ')):'كل المشاريع');
  return docHtml({title:'تقرير الإدارة الشهري',sub,body:mrHtml(D,true,pxOn('charts')),pid,cover:pxOn('cover')?coverHtml({title:'تقرير الإدارة الشهري',sub,kpis:mrKpis(D),pid}):''});
}

/* ================= مقارنة المشاريع ================= */
Object.assign(S,{cp:{p:''}});
const CP_M=[ /* [المفتاح، التسمية، تنسيق، الأفضل: 1 الأعلى · -1 الأدنى · 0 لا يُلوَّن] */
 ['units','عدد الوحدات','n',0],['rented','الوحدات المؤجرة','n',0],['occ','نسبة الإشغال','pct',1],['act','العقود السارية','n',0],
 ['val','قيمة العقود السارية','m',0],['paid','المحصَّل من العقود السارية','m',0],['rate','نسبة التحصيل (من المستحق حتى اليوم)','pct',1],
 ['late','المتأخرات','m',-1],['latep','المتأخرات من قيمة العقود','pct',-1],['hi','عقود عالية خطر التعثر','n',-1],['end','عقود تنتهي خلال 90 يومًا','n',0],
 ['avg','متوسط قيمة العقد','m',0],['mto','طلبات صيانة مفتوحة','n',-1],['mtc','تكلفة الصيانة (آخر 12 شهرًا)','m',0],['mtu','تكلفة الصيانة لكل وحدة','m',-1]];
function cpData(){
  const pids=rpPids(S.cp.p),out=[],t0=todayMs(),y1=iso(new Date(t0-365*DAY));
  for(const pid of pids){
    const o=rpOcc(pid),e={pid,name:pname(pid),units:o.n,rented:o.r,occ:rpPct(o.r,o.n),act:0,val:0,paid:0,late:0,hi:0,end:0,mto:0,mtc:0};
    for(const x of rows()){if(x.pid!==pid||x.ext||x.r.st!=='ساري')continue;e.act++;e.val+=x.r.total||0;e.paid+=x.r.paid||0;e.late+=x.r.late>0?x.r.late:0;if(x.r.daysToEnd!=null&&x.r.daysToEnd<=90)e.end++;try{if(typeof rkScore==='function'&&rkScore({c:x.c,r:x.r}).g==='hi')e.hi++}catch{}}
    for(const m of MT()){if(m.pid!==pid||m.status==='cancel')continue;if(m.status!=='done')e.mto++;if(String(m.date||'')>=y1)e.mtc+=mtCost(m)}
    e.rate=rpPct(e.paid,e.paid+e.late);e.latep=rpPct(e.late,e.val);e.avg=e.act?r2(e.val/e.act):0;e.mtu=e.units?r2(e.mtc/e.units):0;out.push(e);
  }
  return out.sort((a,b)=>a.name.localeCompare(b.name,'ar'));
}
function cpHtml(L,print,withCharts){
  if(!L.length)return '<p class="empty">لا مشاريع.</p>';
  const fmt=(t,v)=>v==null?'—':t==='pct'?v+'%':t==='m'?fm(r2(v)):fm(v);
  const rowsH=CP_M.map(([k,l,t,b])=>{
    const vs=L.map(e=>e[k]),ok=vs.filter(v=>v!=null),mx=Math.max(...ok),mn=Math.min(...ok);
    const cells=L.map(e=>{const v=e[k];let c='';if(b&&ok.length>1&&mx!==mn){if(v===(b>0?mx:mn))c='cp-b';else if(v===(b>0?mn:mx))c='cp-w'}return `<span class="${c}">${fmt(t,v)}</span>`});
    return [ '<b>'+l+'</b>',...cells];
  });
  const ch=withCharts&&L.length>1?chWrap([
    chHBars('نسبة الإشغال',L.map(e=>({l:e.name,v:e.occ||0,c:CH.green})),{max:100,fmt:v=>v+'%'}),
    chHBars('نسبة التحصيل',L.map(e=>({l:e.name,v:e.rate||0,c:CH.navy})),{max:100,fmt:v=>v+'%'}),
    chHBars('المتأخرات (من قيمة العقود)',L.map(e=>({l:e.name,v:e.latep||0,c:CH.red})),{fmt:v=>v+'%'}),
    chHBars('تكلفة الصيانة لكل وحدة',L.map(e=>({l:e.name,v:e.mtu,c:CH.gold})))]):'';
  return ch+rpT(['المؤشر',...L.map(e=>esc(e.name))],rowsH,null,print,'cp-t')+'<p class="mut" style="font-size:12px">الأخضر: الأفضل في المؤشر، والأحمر: الأضعف. نسبة التحصيل = المسدَّد ÷ (المسدَّد + المتأخر حتى اليوم).</p>';
}
function vCmpProj(){
  const L=cpData();
  return `<h1>مقارنة المشاريع</h1><p class="sub">كل مشروع بجانب الآخر في الإشغال والتحصيل والمتأخرات وخطر التعثر والصيانة، مع تمييز الأفضل والأضعف في كل مؤشر.</p>
<div class="bar">${msel('cp.p',PL(),'كل المشاريع')}${rpTools("cmpproj")}</div>${cpHtml(L,false,true)}`;
}
VF.cmpproj=vCmpProj;
function cpDoc(){
  const L=cpData(),tot=r=>sum(L,e=>e[r]);
  return docHtml({title:'مقارنة المشاريع',sub:'حتى '+iso(TODAY),land:true,body:cpHtml(L,true,pxOn('charts')),cover:pxOn('cover')?coverHtml({title:'مقارنة المشاريع',sub:'حتى '+iso(TODAY),kpis:[{l:'عدد المشاريع',v:L.length},{l:'الوحدات',v:fm(tot('units'))},{l:'الإشغال',v:rpPctS(rpPct(tot('rented'),tot('units')))},{l:'المتأخرات',v:fm(r2(tot('late')))},{l:'عقود عالية خطر التعثر',v:tot('hi')},{l:'طلبات صيانة مفتوحة',v:tot('mto')}]}):''});
}

/* ================= ربحية الوحدات والملاك ================= */
const pfY0=()=>iso(TODAY).slice(0,4)+'-01-01';
Object.assign(S,{pf:{from:pfY0(),to:iso(TODAY),mode:'owner',p:'',q:'',sort:'net'}});
function pfData(){
  const E=S.pf,ok=rpScope(),inR=d=>{const s=String(d||'').slice(0,10);return s&&(!E.from||s>=E.from)&&(!E.to||s<=E.to)};
  const U={};
  const U_=(pid,unit,owner)=>{const k=pid+'|'+normU(unit);return U[k]=U[k]||{pid,pn:pname(pid),unit,owner:owner||'',key:nzs(owner||'—')||'—',col:0,ded:0,net:0,mc:0,fee:0,an:0}};
  for(const x of rows()){if(!ok(x.pid)||x.ext||!MS(E.p,x.pid))continue;const u=U_(x.pid,x.c.unit,x.c.owner);if(!u.owner&&x.c.owner){u.owner=x.c.owner;u.key=nzs(x.c.owner)};for(const p of x.c.payments||[])if(inR(p.date))u.col+=+p.amount||0}
  for(const a of N_()){if(!ok(a.pid)||!MS(E.p,a.pid)||!inR(a.date))continue;const u=U_(a.pid,a.unit,a.owner),k=anaFor(a);u.ded+=k.totalDed;u.net+=k.netOwner;u.an++}
  for(const m of MT()){if(!ok(m.pid)||!MS(E.p,m.pid)||m.status==='cancel'||m.payer!=='owner'||!inR(m.date))continue;U_(m.pid,m.unit,m.owner).mc+=mtCost(m)}
  for(const s of SV()){if(!ok(s.pid)||!MS(E.p,s.pid)||s.party!=='owner')continue;const r=svRem(s);if(r>0.005)U_(s.pid,s.unit,s.name).fee+=r}
  let L=Object.values(U).filter(u=>u.col||u.ded||u.net||u.mc||u.fee);
  const q=(E.q||'').toLowerCase();if(q)L=L.filter(u=>smartHit(u.unit+' '+u.owner+' '+u.pn,q));
  for(const u of L){u.fin=r2(u.net-u.mc);u.pct=rpPct(u.fin,u.col)}
  if(E.mode==='owner'){
    const G={};for(const u of L){const g=G[u.key]=G[u.key]||{owner:u.owner||'— بلا مالك —',units:0,col:0,ded:0,net:0,mc:0,fee:0,pns:new Set()};g.units++;g.col+=u.col;g.ded+=u.ded;g.net+=u.net;g.mc+=u.mc;g.fee+=u.fee;g.pns.add(u.pn)}
    L=Object.values(G).map(g=>({...g,pn:[...g.pns].join('، '),fin:r2(g.net-g.mc),pct:rpPct(g.net-g.mc,g.col)}));
  }
  const key={net:'fin',col:'col',ded:'ded'}[E.sort]||'fin';L.sort((a,b)=>b[key]-a[key]);
  return L;
}
function pfHtml(L,print,withCharts){
  const E=S.pf,T_=k=>r2(sum(L,u=>u[k])),own=E.mode==='owner';
  const head=own?['المالك','المشاريع','الوحدات']:['المشروع','الوحدة','المالك'];
  const rws=L.map((u,i)=>[ (i+1),...(own?[esc(u.owner),esc(u.pn),u.units]:[esc(u.pn),esc(u.unit),esc(u.owner||'—')]),fm(r2(u.col)),fm(r2(u.ded)),fm(r2(u.net)),u.mc?fm(r2(u.mc)):'—','<b>'+fm(u.fin)+'</b>',rpPctS(u.pct),u.fee?fm(r2(u.fee)):'—']);
  const tbl=rpT(['#',...head,'المحصَّل','الاستقطاعات','صافي التحاليل','صيانة على المالك','الصافي النهائي','الصافي ÷ المحصَّل','رسوم مستحقة (رصيد)'],rws,['','الإجمالي','','',fm(T_('col')),fm(T_('ded')),fm(T_('net')),fm(T_('mc')),fm(r2(T_('net')-T_('mc'))),rpPctS(rpPct(T_('net')-T_('mc'),T_('col'))),fm(T_('fee'))],print);
  const top=L.slice(0,10),nameOf=u=>own?u.owner:(u.unit+' — '+u.pn);
  const ch=withCharts&&L.length?chWrap([chHBars(own?'أعلى 10 ملاك صافيًا':'أعلى 10 وحدات صافيًا',top.map(u=>({l:nameOf(u),v:Math.max(0,u.fin),c:CH.green}))),
    chDonut('توزيع المحصَّل',[{l:'صافي المالك النهائي',v:Math.max(0,T_('net')-T_('mc')),c:CH.green},{l:'استقطاعات (إدارة وخدمات وضريبة…)',v:Math.max(0,T_('ded')),c:CH.gold},{l:'صيانة على المالك',v:T_('mc'),c:CH.red}],{center:chShort(T_('col')),sub:'المحصَّل'})]):'';
  return rpSum([['المحصَّل',fm(T_('col'))],['الاستقطاعات',fm(T_('ded'))],['صافي التحاليل',fm(T_('net'))],['صيانة على المالك',fm(T_('mc'))],['الصافي النهائي',fm(r2(T_('net')-T_('mc'))),'g'],[own?'عدد الملاك':'عدد الوحدات',L.length]])+ch+(L.length?tbl:'<p class="empty">لا بيانات ضمن الفترة والفلاتر.</p>')
   +'<p class="mut" style="font-size:12px">الاستقطاعات وصافي المالك محسوبة من التحاليل المالية المسجَّلة ضمن الفترة؛ والدفعات غير المحلَّلة تظهر في «المحصَّل» دون استقطاعات. الصيانة على المالك: الطلبات التي يتحمّلها (تُخصم إضافة إلى التحليل). الرسوم المستحقة رصيد حالي لا يتأثر بالفترة.</p>';
}
function vProfit(){
  const E=S.pf,L=pfData();
  return `<h1>ربحية الوحدات والملاك</h1><p class="sub">صافي دخل المالك بعد استقطاعات الإدارة والخدمات والضريبة والصيانة، مرتّبًا من الأعلى إلى الأدنى، لكل مالك أو لكل وحدة ضمن الفترة التي تختارها.</p>
<div class="bar"><label>من <input type="date" id="pf_f" value="${esc(E.from)}"></label><label>إلى <input type="date" id="pf_t" value="${esc(E.to)}"></label>${msel('pf.p',PL(),'كل المشاريع')}<select id="pf_m"><option value="owner"${E.mode==='owner'?' selected':''}>لكل مالك</option><option value="unit"${E.mode==='unit'?' selected':''}>لكل وحدة</option></select><select id="pf_s"><option value="net"${E.sort==='net'?' selected':''}>الترتيب: الصافي</option><option value="col"${E.sort==='col'?' selected':''}>الترتيب: المحصَّل</option><option value="ded"${E.sort==='ded'?' selected':''}>الترتيب: الاستقطاعات</option></select><input type="search" id="pf_q" placeholder="بحث: وحدة أو مالك" value="${esc(E.q)}">${rpTools("profit")}</div>${pfHtml(L,false,true)}`;
}
VF.profit=vProfit;
document.addEventListener('change',e=>{const m={pf_f:'from',pf_t:'to',pf_m:'mode',pf_s:'sort'}[e.target.id];if(m){S.pf[m]=e.target.value;render()}});
document.addEventListener('input',e=>{if(e.target.id==='pf_q'){S.pf.q=e.target.value;render();const i=document.getElementById('pf_q');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}}});
function pfDoc(){
  const L=pfData(),E=S.pf,T_=k=>r2(sum(L,u=>u[k])),sub='الفترة: '+E.from+' إلى '+E.to+' — '+(E.mode==='owner'?'لكل مالك':'لكل وحدة');
  return docHtml({title:'ربحية الوحدات والملاك',sub,land:true,body:pfHtml(L,true,pxOn('charts')),cover:pxOn('cover')?coverHtml({title:'ربحية الوحدات والملاك',sub,kpis:[{l:'المحصَّل',v:fm(T_('col'))},{l:'الاستقطاعات',v:fm(T_('ded'))},{l:'صافي التحاليل',v:fm(T_('net'))},{l:'صيانة على المالك',v:fm(T_('mc'))},{l:'الصافي النهائي',v:fm(r2(T_('net')-T_('mc')))},{l:E.mode==='owner'?'عدد الملاك':'عدد الوحدات',v:L.length}]}):''});
}


/* ================= أدوات موحَّدة: معاينة · طباعة · PDF · Excel · CSV ================= */
const osDoc=()=>{const D=osData();return docHtml({title:'كشف حساب المالك',sub:esc(S.os.o)+' — شهر '+S.os.m,body:osHtml(D,true),pid:D.pids[0],cover:pxOn('cover')?coverHtml({title:'كشف حساب المالك',sub:esc(S.os.o)+' — شهر '+S.os.m,pid:D.pids[0]}):''})};
const RPR={mgmtrep:['تقرير الإدارة الشهري',()=>mrDoc()],cmpproj:['مقارنة المشاريع',()=>cpDoc()],profit:['ربحية الوحدات والملاك',()=>pfDoc()],ownstmt:['كشف حساب المالك',osDoc]};
const rpTools=k=>`${pxOpts()}<span class="xgrp"><button class="btn" data-a="rpPv" data-k="${k}">معاينة</button><button class="btn" data-a="rpPrint" data-k="${k}">طباعة</button><button class="btn" data-a="rpPdf" data-k="${k}">حفظ PDF</button><button class="btn" data-a="rpXlsx" data-k="${k}">تصدير Excel</button><button class="btn" data-a="rpCsv" data-k="${k}">تصدير CSV</button></span>`;
const rpName=k=>fname(plain(RPR[k][0]),iso(TODAY));
/* جداول المستند → أوراق Excel (الملخص + كل جدول بعنوانه) */
function rpSheets(html,title){
  const d=new DOMParser().parseFromString('<body>'+html+'</body>','text/html');
  d.querySelectorAll('.cover,style,.pframe,.pf,.lh,figure,button').forEach(e=>e.remove());
  const num=t=>/^-?\d[\d,]*(\.\d+)?$/.test(t)?Number(t.replace(/,/g,'')):t,txt=e=>tr((e.textContent||'').replace(/\s+/g,' ').trim()),used=new Set(),out=[];
  const nm=(t,i)=>{let n=(t||('ورقة '+i)).replace(/[\[\]:*?\/\\]/g,' ').slice(0,28).trim()||'ورقة '+i;while(used.has(n))n=n.slice(0,25)+' '+(used.size+1);used.add(n);return n};
  const sums=[...d.querySelectorAll('.sum > div')];
  if(sums.length)out.push({name:nm('الملخص',0),title:tr(title),sub:'',cols:[{h:tr('المؤشر'),k:'t'},{h:tr('القيمة'),k:'t'}],rows:sums.map(x=>({cells:[txt(x.querySelector('span')||x),txt(x.querySelector('b')||x)]})),foot:null});
  [...d.querySelectorAll('table')].forEach((t,i)=>{
    const h=[...t.querySelectorAll('thead th')].map(txt);if(!h.length)return;
    let ttl='',e=t.previousElementSibling;while(e&&!ttl){if(/^H[1-4]$/.test(e.tagName))ttl=txt(e);e=e.previousElementSibling}
    const body=[...t.querySelectorAll('tbody tr')].map(r=>({cells:[...r.children].map(c=>num(txt(c))),late:r.classList.contains('late')}));
    const foot=t.querySelector('tfoot tr');
    const cols=h.map((x,j)=>({h:x,k:body.length&&body.every(r=>r.cells[j]===''||r.cells[j]==null||typeof r.cells[j]==='number')?'n':'t'}));
    out.push({name:nm(ttl||title,i+1),title:ttl||tr(title),sub:'',cols,rows:body,foot:foot?[...foot.children].map(c=>num(txt(c))):null});
  });
  return out;
}
async function rpXlsx(k){
  const [t,f]=RPR[k],sh=rpSheets(f(),t);if(!sh.length){toast('لا بيانات للتصدير');return}
  let b=null;try{b=await native.xlsxBuild(await xlDress({sheets:sh},{title:t,sub:'',kpis:[]}))}catch(e){console.error('xl',e);try{b=await native.xlsxBuild({sheets:sh})}catch{}}
  if(b){const r=await native.saveFile(rpName(k)+'.xlsx',new Uint8Array(b));if(r)toast('تم الحفظ');return}
  const wb=XLSX.utils.book_new();sh.forEach(x=>XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([[x.title],[],x.cols.map(c=>c.h),...x.rows.map(r=>r.cells),...(x.foot?[x.foot]:[])]),x.name));wb.Workbook={Views:[{RTL:true}]};
  await saveWb(rpName(k)+'.xlsx',wb);
}
async function rpCsv(k){
  const [t,f]=RPR[k],sh=rpSheets(f(),t);if(!sh.length){toast('لا بيانات للتصدير');return}
  const L=[];sh.forEach(x=>{L.push(csvq(x.title));L.push(x.cols.map(c=>csvq(c.h)).join(','));x.rows.forEach(r=>L.push(r.cells.map(csvq).join(',')));if(x.foot)L.push(x.foot.map(csvq).join(','));L.push('')});
  await saveText(rpName(k)+'.csv',L.join('\r\n'));
}
function pmCsvSave(){
  if(!S.pm){toast('لا يوجد تقرير لتصديره');return}
  const m=pmGroup(S.pm),cols=m.cols.filter(c=>c.k!=='ac'),L=[csvq(plain(m.title)),cols.map(c=>csvq(plain(c.h))).join(',')];
  for(const r of m.rows){if((r.cls||'').includes('grp')){if(m.keepGrp||r.hdr)L.push(csvq(plain(r.cells[0])));continue}L.push(r.cells.slice(0,cols.length).map(c=>csvq(plain(c))).join(','))}
  if(m.foot)L.push(m.foot.map(c=>csvq(plain(c))).join(','));
  saveText(fname(plain(m.title),iso(TODAY))+'.csv',L.join('\r\n'));
}
/* أي شاشة تقرير (لها S.pm) بلا أزرار تصدير: تُضاف تلقائيًا */
function rpAuto(v){
  rpCharts(v);
  if(!S.pm||v.querySelector('.xgrp'))return;
  let b=v.querySelector('.bar');if(!b){b=document.createElement('div');b.className='bar';const h=v.querySelector('p.sub')||v.querySelector('h1');h?h.after(b):v.prepend(b)}
  b.insertAdjacentHTML('beforeend',pbtn('list'));
}
Object.assign(act,{rpPv:b=>{const k=b.dataset.k;docPv(RPR[k][1](),RPR[k][0],rpName(k)+'.pdf')},rpPrint:b=>printArea(RPR[b.dataset.k][1](),null,rpName(b.dataset.k)),rpPdf:b=>{const k=b.dataset.k;printArea(RPR[k][1](),rpName(k)+'.pdf')},rpXlsx:b=>rpXlsx(b.dataset.k),rpCsv:b=>rpCsv(b.dataset.k)});

/* ================= رسوم بيانية للتقارير القائمة ================= */
const byP=(L,f,g)=>{const M=new Map();for(const x of L){const k=g(x);M.set(k,(M.get(k)||0)+f(x))}return[...M].sort((a,b)=>b[1]-a[1])};
const topH=(t,A,c,o)=>chHBars(t,A.slice(0,8).map(([l,v])=>({l,v:r2(v),c})),o);
const mKey=t=>t==null?null:iso(t).slice(0,7);
const CHB={
 contracts(all){
   const L=sorted(all.filter(x=>passC(x)));if(L.length<2)return[];
   const late=L.filter(x=>x.r.late_n).length,soon=L.filter(x=>!x.r.late_n&&x.r.soon).length;
   const P_=byP(L,x=>x.r.paid||0,x=>x.pn).slice(0,8),tt=Object.fromEntries(byP(L,x=>x.r.total||0,x=>x.pn));
   return[chDonut('حالة العقود',[{l:'عليها متأخرات',v:late,c:CH.red},{l:'قسط قريب الاستحقاق',v:soon,c:CH.amber},{l:'منتظمة',v:L.length-late-soon,c:CH.green}],{center:L.length,sub:'عقد',fmt:v=>v}),
     chBars('قيمة العقود مقابل المسدَّد — حسب المشروع',P_.map(a=>a[0]),[{n:'قيمة العقود',c:CH.navy,v:P_.map(a=>tt[a[0]])},{n:'المسدَّد',c:CH.green,v:P_.map(a=>a[1])}]),
     topH('المتأخرات حسب المشروع',byP(L,x=>x.r.late>0?x.r.late:0,x=>x.pn).filter(a=>a[1]>0),CH.red)];
 },
 due(all){
   const L=(S.pm&&S.pm.L)||dueList(rowsI(),S.due);if(!L||L.length<2)return[];
   const paid=sum(L,o=>o.paid||0),due=sum(L,o=>o.due||0);
   const M=new Map();for(const o of L){const k=mKey(o.t);if(!k)continue;const e=M.get(k)||{d:0,p:0};e.d+=o.due||0;e.p+=o.paid||0;M.set(k,e)}
   const ms=[...M.keys()].sort().slice(-12);
   return[chDonut('المسدَّد مقابل غير المسدَّد',[{l:'مسدَّد',v:paid,c:CH.green},{l:'غير مسدَّد',v:due,c:CH.red}],{center:chShort(paid+due),sub:'الإجمالي'}),
     ms.length>1?chBars('الاستحقاق حسب الشهر',ms.map(m=>m.slice(2)),[{n:'غير مسدَّد',c:CH.red,v:ms.map(m=>M.get(m).d)},{n:'مسدَّد',c:CH.green,v:ms.map(m=>M.get(m).p)}]):'',
     topH('غير المسدَّد حسب المشروع',byP(L,o=>o.due||0,o=>o.x.pn).filter(a=>a[1]>0),CH.red)].filter(Boolean);
 },
 ended(all){
   const L=endedList(all);if(L.length<2)return[];
   const M=new Map();for(const x of L){const k=mKey(pd(x.c.end));if(k)M.set(k,(M.get(k)||0)+1)}const ms=[...M.keys()].sort().slice(-12);
   return[topH('العقود المنتهية حسب المشروع',byP(L,()=>1,x=>x.pn),CH.navy,{fmt:v=>v}),
     ms.length>1?chBars('العقود المنتهية حسب شهر الانتهاء',ms.map(m=>m.slice(2)),[{n:'عدد',c:CH.gold,v:ms.map(m=>M.get(m))}]):'',
     topH('المتبقي على العقود المنتهية',byP(L,x=>x.r.rem>0?x.r.rem:0,x=>x.pn).filter(a=>a[1]>0),CH.red)].filter(Boolean);
 },
 renew(all){
   const L=renList(all);if(L.length<2)return[];
   const b=[0,0,0,0];for(const x of L){const d=x.days;b[d<0?0:d<=30?1:d<=60?2:3]++}
   return[chDonut('العقود بانتظار قرار',[{l:'منتهية',v:b[0],c:CH.red},{l:'خلال 30 يومًا',v:b[1],c:CH.amber},{l:'31–60 يومًا',v:b[2],c:CH.blue},{l:'أكثر من 60',v:b[3],c:CH.gray}],{center:L.length,sub:'عقد',fmt:v=>v}),
     topH('بانتظار قرار حسب المشروع',byP(L,()=>1,x=>x.pn),CH.navy,{fmt:v=>v})];
 },
 risk(){
   const R=S.pmRk;if(!R||R.length<2)return[];
   const c=g=>R.filter(m=>m.k.g===g).length;
   return[chDonut('مستويات الخطر',[{l:'مرتفع',v:c('hi'),c:CH.red},{l:'متوسط',v:c('md'),c:CH.amber},{l:'منخفض',v:c('lo'),c:CH.green}],{center:R.length,sub:'عقد',fmt:v=>v}),
     topH('متأخرات العقود عالية الخطر حسب المشروع',byP(R.filter(m=>m.k.g==='hi'),m=>m.x.r.late>0?m.x.r.late:0,m=>m.x.pn).filter(a=>a[1]>0),CH.red),
     topH('عقود عالية الخطر حسب المشروع',byP(R.filter(m=>m.k.g==='hi'),()=>1,m=>m.x.pn),CH.amber,{fmt:v=>v})].filter(Boolean);
 },
 tscore(){
   const R=S.pmTs;if(!R||R.length<2)return[];
   const c=g=>R.filter(m=>m.k.g===g).length;
   return[chDonut('التزام المستأجرين',[{l:'ملتزم',v:c('good'),c:CH.green},{l:'يتأخر أحيانًا',v:c('mid'),c:CH.amber},{l:'متعثر',v:c('bad'),c:CH.red},{l:'جديد',v:c('new'),c:CH.gray}],{center:R.length,sub:'مستأجر',fmt:v=>v}),
     topH('أعلى المتأخرات حسب المستأجر',R.slice().sort((a,b)=>b.late-a.late).filter(m=>m.late>0.005).map(m=>[m.t,m.late]),CH.red)].filter(Boolean);
 }
};

CHB.coll=function(all){
  const A=coModel(all).all;if(!A||A.length<2)return[];
  const b=[0,0,0,0];for(const o of A){const d=o.oldest||0;b[d<=30?0:d<=60?1:d<=90?2:3]+=o.late}
  const c=f=>A.filter(f).length;
  return[chDonut('أعمار المتأخرات',['حتى 30 يومًا','31–60 يومًا','61–90 يومًا','أكثر من 90'].map((l,i)=>({l,v:b[i],c:[CH.amber,'#e8833a',CH.red,'#8b1e1e'][i]})),{center:chShort(sum(A,o=>o.late)),sub:'إجمالي المتأخر'}),
    chDonut('حالة الوعود',[{l:'وعد منتهٍ',v:c(o=>o.pst==='broken'),c:CH.red},{l:'وعد اليوم',v:c(o=>o.pst==='today'),c:CH.amber},{l:'وعد قادم',v:c(o=>o.pst==='future'),c:CH.green},{l:'بلا وعد',v:c(o=>!o.pst),c:CH.gray}],{center:A.length,sub:'مستأجر',fmt:v=>v}),
    topH('أعلى المتأخرين',A.slice().sort((x,y)=>y.late-x.late).map(o=>[o.name,o.late]),CH.red)];
};
const partyCh=ow=>function(){
  const L=S.pmL;if(!L||L.length<2)return[];
  const t=k=>sum(L,o=>o[k]||0);
  return[chDonut(ow?'المحصَّل مقابل المتبقي (للمُلّاك)':'المسدَّد مقابل المتبقي',[{l:'المحصَّل',v:t('paid'),c:CH.green},{l:'المتبقي (غير المتأخر)',v:Math.max(0,t('rem')-t('late')),c:CH.blue},{l:'متأخر',v:t('late'),c:CH.red}],{center:chShort(t('total')),sub:'إجمالي الإيجار'}),
    topH(ow?'أعلى الملاك تحصيلًا':'أعلى المستأجرين سدادًا',L.slice().sort((a,b)=>b.paid-a.paid).map(o=>[o.name,o.paid]),CH.navy),
    topH('أعلى المتأخرات',L.slice().sort((a,b)=>b.late-a.late).filter(o=>o.late>0.005).map(o=>[o.name,o.late]),CH.red)].filter(Boolean);
};
CHB.rep=()=>S.pmCh||[];
CHB.owners=partyCh(true);CHB.tenants=partyCh(false);
function rpCharts(v){
  const f=CHB[S.view];if(!f)return;
  let ch=[];try{ch=f(rows().filter(x=>!x.ext))||[]}catch(e){console.error('charts',e)}
  S.pmCh=ch;if(!ch.length)return;
  let open='1';try{open=localStorage.getItem('kth_chd')==='0'?'':'1'}catch{}
  const h=`<details class="chd" ${open?'open':''}><summary>📊 الرسوم البيانية <small>(تُضاف للمطبوع من خيار «رسوم بيانية»)</small></summary>${chWrap(ch)}</details>`;
  const k=v.querySelector('.kpis'),b=v.querySelector('.bar');(k||b)?(k||b).insertAdjacentHTML('afterend',h):v.insertAdjacentHTML('beforeend',h);
}
document.addEventListener('toggle',e=>{if(e.target.classList&&e.target.classList.contains('chd')){try{localStorage.setItem('kth_chd',e.target.open?'1':'0')}catch{}}},true);
