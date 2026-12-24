'use strict';
const {pd,iso,edate,r2,normU,calc,renewals,ownerStatements,DAY}=Core;
const {parseWb,applyImp,ensureUnit,buildWorkbook,uid}=Importer;
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const fm=n=>n==null||n===''||isNaN(n)?'—':window.__hideAmt?'•••':Number(n).toLocaleString('en-US',{maximumFractionDigits:2});
const fd=t=>t==null?'—':'<bdi>'+iso(t)+'</bdi>';
const fs_=s=>s?'<bdi>'+esc(s)+'</bdi>':'—';
const todayNow=()=>{const d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())};
let TODAY=todayNow();
window.addEventListener('focus',()=>{const t=todayNow();if(t!==TODAY){TODAY=t;render()}});
const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0);
const S={setTab:'g',db:{v:1,projects:{},settings:{mode:'total'}},view:'dash',f:{p:'',s:'',q:''},due:{p:'',cs:'',mode:'exp',s:'open',from:'',to:'',m:'',g:'tenant',q:''},flow:{p:'',cs:'',mode:'exp',s:'all',from:'',to:'',m:'',g:'month',q:''},av:{p:'',q:'',s:'avail'},en:{p:'',q:''},rc:null,ren:{p:'',win:'u90',q:''},ow:{q:''},pr:{q:''},cur:null,ed:null,imp:null,dir:'',pm:null};
let tt;const ERR_RE=/أدخل|يلزم|غير |تعذّر|تعذر|إلزامية|لا يمكن|خطأ|اختر|مطلوب|يوجد|لا توجد|اكتب|ناقص|أكّد|مكرر/;
const toast=m=>{if(S&&S._roBlk&&Date.now()-S._roBlk<900&&!/صلاحية|الموافقات|مرفق|سلسلة|الاعتماد/.test(String(m)))return;const t=$('#toast');t.textContent=m;t.classList.toggle('err',ERR_RE.test(String(m)));t.style.display='block';
  try{if(!t.hasAttribute('popover'))t.setAttribute('popover','manual');if(t.matches(':popover-open'))t.hidePopover();t.showPopover()}catch(e){}
  clearTimeout(tt);tt=setTimeout(()=>{try{t.hidePopover()}catch(e){}t.style.display='none'},t.classList.contains('err')?5200:3200)};
function arm(b,fn){if(b.dataset.armed){fn();return}b.dataset.t=b.textContent;b.dataset.armed=1;b.textContent='اضغط للتأكيد';setTimeout(()=>{if(b.isConnected){delete b.dataset.armed;b.textContent=b.dataset.t}},3000)}

/* ---------- التخزين ---------- */
let dirty=false,st=null;
let lastFlush=0;
const SAVE_MS=()=>{const m=Number(S.db?.settings?.saveEvery);return(isFinite(m)&&m>=0?m:5)*60e3};
function persist(){if(S.cl&&S.cl.ro){S._roBlk=Date.now();toast('حسابك لا يملك صلاحية التعديل المباشر: لم تُحفظ هذه العملية');if(S.cl.base&&!S._ropt){S.db=normalize(structuredClone(S.cl.base));setTimeout(render,0)}return}try{auRun()}catch(e){window.__auErr=String(e.stack)}dirty=true;clearTimeout(st);const w=Math.max(250,lastFlush+SAVE_MS()-Date.now());st=setTimeout(flush,w)}
async function flush(){if(!dirty)return;dirty=false;lastFlush=Date.now();try{await native.save(S.db)}catch(e){dirty=true;toast('تعذّر الحفظ على القرص: '+(e.message||e))}
  if(S.cl&&S.cl.on&&!S.cl.ro&&S.cl.base)await clPush()}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&dirty){clearTimeout(st);flush()}});
window.addEventListener('beforeunload',()=>{if(dirty){clearTimeout(st);native.saveSync(S.db);dirty=false}});
/* نطاق المشاريع: الدور المقيَّد أو من أُسندت له مشاريع يرى مشاريعه فقط */
const scopeSet=()=>{const c=S.cl;if(!c||!c.on||!c.role||c.role==='admin')return null;const o=typeof clRole==='function'?clRole(c.role):null,mine=(S.ap&&S.ap.me&&S.ap.me.projects)||[];return(o&&o.scoped)||mine.length?new Set(mine):null};
let _ps=null;
const P=()=>{const s=scopeSet(),pr=S.db.projects;if(!s)return pr;const k=[...s].join('|');if(_ps&&_ps.src===pr&&_ps.k===k)return _ps.v;const v={};for(const id in pr)if(s.has(id))v[id]=pr[id];_ps={src:pr,k,v};return v};
function mutate(pid,fn){const p=structuredClone(P()[pid]);fn(p);P()[pid]=p;persist();render()}

/* ---------- بيانات مشتقة ---------- */
const MODE=()=>S.db.settings.mode||'total';
function rows(){const o=[];for(const[pid,p]of Object.entries(P()))for(const c of p.contracts||[])o.push({pid,pn:p.name,c,ext:c.kind==='ext',r:calc(c,MODE(),TODAY)});for(const x of o)if(x.ext)x.f=Core.feeCalc(x.c,x.r,TODAY);return o}
const rowsI=()=>rows().filter(x=>!x.ext);
const key=x=>x.r.late_n?0:x.r.soon?1:2;
const sorted=a=>a.sort((a,b)=>key(a)-key(b)||((a.r.next?.date??9e15)-(b.r.next?.date??9e15))||a.pn.localeCompare(b.pn,'ar')||String(a.c.unit).localeCompare(String(b.c.unit),'ar',{numeric:true}));
const projOpts=(sel,all)=>(all?'<option value="">كل المشاريع</option>':'')+Object.entries(P()).sort((a,b)=>a[1].name.localeCompare(b[1].name,'ar')).map(([k,p])=>`<option value="${esc(k)}"${k===sel?' selected':''}>${esc(p.name)}</option>`).join('');
const pname=id=>Array.isArray(id)?id.map(i=>P()[i]?.name||'').join('، '):(P()[id]?.name||'');
/* ===== فلاتر متعددة الاختيار ===== */
const MSV=v=>Array.isArray(v)?v:(v===''||v==null?[]:[v]);
const MS=(v,x)=>{const a=MSV(v);return !a.length||a.includes(x)};
const MSgp=k=>k.split('.').reduce((o,i)=>o&&o[i],S),MSsp=(k,v)=>{const a=k.split('.'),l=a.pop(),o=a.reduce((o,i)=>o[i],S);o[l]=v};
const PL=()=>Object.entries(P()).sort((a,b)=>a[1].name.localeCompare(b[1].name,'ar')).map(([k,p])=>[k,p.name]);
function msel(k,opts,all){
  const cur=MSV(MSgp(k)).filter(v=>opts.some(o=>String(o[0])===String(v))),open=S._ms===k;
  const lab=cur.length===0?all:cur.length===1?(opts.find(o=>String(o[0])===String(cur[0]))||[0,cur[0]])[1]:all.replace(/^كل\s+/,'')+' ('+cur.length+')';
  return `<div class="ms${open?' open':''}${cur.length?' on':''}" data-k="${k}"><button type="button" class="msb" data-a="msOpen" data-k="${k}">${esc(lab)}<i>▾</i></button><div class="msp">${opts.length>8?'<input class="mss" type="search" placeholder="بحث…" data-noi18n>':''}<div class="msl">${opts.map(([v,l])=>`<label><input type="checkbox" class="msc" data-k="${k}" value="${esc(v)}"${cur.some(c=>String(c)===String(v))?' checked':''}><span>${esc(l)}</span></label>`).join('')}</div><div class="msf"><button type="button" class="btn sm" data-a="msClr" data-k="${k}">مسح التحديد</button></div></div></div>`;
}

/* بطاقة رقم تعمل كفلتر: الضغط يحدد الصفوف، وبطاقة «الكل» تُلغي. raw=1 لقيمة نصية (وضع) بدل مصفوفة */
function kpf(l,v,k,val,o){o=o||{};const cur=MSgp(k),on=o.on!=null?o.on:o.raw?cur===val:(val===''?!MSV(cur).length:(MSV(cur).length===1&&MSV(cur)[0]===val));
  return `<button type="button" class="kp kf${on?' on':''} ${o.cls||''}" data-a="kpf" data-k="${k}" data-v="${esc(val)}" data-raw="${o.raw?1:0}" data-def="${esc(o.def||'')}" aria-pressed="${on}"><span>${l}</span><b>${v}</b><i>${o.i||''}</i></button>`}
const AO=(v,fn)=>{const a=MSV(v);return !a.length||a.some(fn)};
const MSopts=o=>Object.entries(o).filter(([k])=>k!=='').map(([k,l])=>[k,l]);
var txt=(...a)=>a.join(' ').toLowerCase();
function passC(x,sx){
  const s0=sx===undefined?S.f.s:sx,sa=MSV(s0);if(sa.length>1)return sa.some(z=>passC(x,z));
  const{p,q}=S.f,s=sa.length?sa[0]:'',r=x.r;
  if(!MS(p,x.pid))return false;if(s==='avail')return false;if(!MS(S.f.u,x.c.usage==='com'?'com':'res'))return false;
  if(s==='late'&&!r.late_n)return false;if(s==='soon'&&!r.soon)return false;
  if(s==='active'&&r.st!=='ساري')return false;if(s==='ended'&&!(r.st==='منتهي'&&endState(x.pid,x.c)==='pend'))return false;if(s==='archive'&&!(r.st==='منتهي'&&endState(x.pid,x.c)!=='pend'))return false;if(s===''&&!q&&r.st==='منتهي'&&endState(x.pid,x.c)!=='pend')return false;if(s==='future'&&r.st!=='لم يبدأ')return false;
    if(s==='issues'&&!r.iss.length)return false;if(s==='open'&&!(r.rem>0.005))return false;if(s==='notdue'&&!(r.rem>0.005&&!r.late_n))return false;
  if(q&&!txt(x.c.unit,x.c.tenant,x.c.owner,x.pn,x.c.sap,x.c.ejar).includes(q.toLowerCase()))return false;
  return true;
}
const chip=i=>i.status==='paid'?'<span class="ch ok">مسدد</span>':i.late?'<span class="ch late">متأخر</span>':i.soon?'<span class="ch warn">خلال 30 يومًا</span>':i.status==='partial'?'<span class="ch warn">جزئي</span>':i.date==null?'<span class="ch">بلا تاريخ</span>':'<span class="ch">قادم</span>';
const stChip=x=>{const r=x.r;return r.late_n?`<span class="ch late">متأخر ${r.late_n}${r.st==='منتهي'?' · منتهي':''}</span>`:`<span class="ch ${r.st==='ساري'?'ok':r.st==='منتهي'||r.st==='لم يبدأ'?'':'warn'}">${r.st}</span>`};
const pu=x=>[esc(x.pn),'<b>'+(esc(x.c.unit)||'—')+'</b>'];

/* ---------- جدول موحّد: كل عنوان بنفس محاذاة بياناته ---------- */
/* cols: {h,k:'t'|'n'|'d'|'x'} ; rows: {cls,attrs,span,cells} */
function T(cols,rws,o={}){
  const pr=o.print,cs=pr?cols.filter(c=>c.k!=='ac'):cols,N=cs.length;
  const cell=(c,h,i)=>`<td class="${c.k||''}">${h}</td>`;
  let zi=0;
  const body=rws.map(r=>{
    let cells=r.cells;const grp=(r.cls||'').includes('grp');if(grp)zi=0;const zc=grp?'':(zi++%2?' zb':' zw');const sp=r.span||0;
    if(pr)cells=cells.slice(0,N-(sp?sp-1:0));
    const out=cells.map((h,i)=>sp&&i===0?`<td colspan="${sp}">${h}</td>`:cell(cs[i+(sp?sp-1:0)],h,i)).join('');
    return `<tr class="${(r.cls||'')+zc}"${pr?'':(r.attrs||'')}>${out}</tr>`}).join('');
  const fsp=o.footSpan?o.footSpan-1:0,fcells=o.foot?(pr?o.foot.slice(0,N-fsp):o.foot.concat(Array(Math.max(0,N-fsp-o.foot.length)).fill(''))):null;
  const foot=o.foot?`<tfoot><tr>${fcells.map((h,i)=>o.footSpan&&i===0?`<td colspan="${o.footSpan}">${h}</td>`:`<td class="${cs[i+(o.footSpan?o.footSpan-1:0)]?.k||''}">${h}</td>`).join('')}</tr></tfoot>`:'';
  return `<div class="${pr?'':'tw'}"><table${pr&&N>=9?' class="wide"':''}><thead><tr>${cs.map(c=>`<th class="${c.k||''}">${c.h}</th>`).join('')}</tr></thead><tbody>${rws.length?body:`<tr><td colspan="${N}" class="empty">لا توجد بيانات مطابقة.</td></tr>`}</tbody>${foot}</table></div>`;
}
const open_=x=>` data-a="open" data-p="${esc(x.pid)}" data-c="${esc(x.c.id)}"`;

/* ---------- الطباعة بالشعار ---------- */
const PLOGO={bludar:/بلودار|blu?e?dar/i,lamar:/لمار|لامار|lamar|حوط|بني تميم|hawta|howta/i,marbella:/ماربيلا|marbella/i,sakenah:/سكينة|sakin|sakenah/i};
function projLogo(pid){const p=(P()||{})[pid]||{};if(p.logo)return p.logo;const n=String(p.name||'');for(const[k,re]of Object.entries(PLOGO))if(re.test(n))return 'assets/proj/'+k+'.png';return 'assets/logo.svg'}
const COMM_RE=/معرض|محل|مكتب|تجاري|مستودع|كشك|صالة|عيادة/;
function leaseFeeDef(pid,unit){const p=(P()||{})[pid]||{},k=normU(unit||''),u=(p.units||[]).find(u=>normU(u.no)===k),c=(p.contracts||[]).find(c=>normU(c.unit)===k);return COMM_RE.test(String((u&&u.type)||(c&&c.type)||'')+' '+String(unit||''))?200:125}
const LFEE_MSG=(pid,unit)=>{const d=leaseFeeDef(pid,unit);return `<div class="admsg"><span class="ai">!</span><div><b>تنبيه إداري — رسوم عقد الإيجار</b><br>لا تنسَ إدخال رسوم عقد الإيجار: <b>125 ريال</b> للعقد السكني، <b>200 ريال</b> للعقد التجاري (سنويًا)، وتُخصم من كل عقد جديد أو مجدد${unit?'. المقترح لوحدة «'+esc(unit)+'»: <b>'+d+' ريال</b>':''}. أدخلها في خانة «رسوم عقد الإيجار» أو عدّلها يدويًا.</div></div>`};
function leaseFeeMissing(pid,c){
  if(!c)return false;const st=pd(c.start);if(st==null)return false;const now=+TODAY;if(st<now-90*864e5)return false;
  if(c.kind==='ext')return !(+c.cfee>0);
  const A=(S.db.agreements||[]).filter(a=>a.pid===pid&&(a.cid===c.id||normU(a.unit)===normU(c.unit)));if(A.some(a=>+(a.fee&&a.fee.amount)>0))return false;
  const N=(S.db.analyses||[]).filter(a=>a.pid===pid&&(a.cid===c.id||normU(a.unit)===normU(c.unit)));if(N.some(a=>+a.contract>0))return false;
  return true}
const PCODE=[[/سكينة.*(مكة|مكه)/,'SMK'],[/سكينة/,'SMD'],[/بلودار.*134/,'B134'],[/بلودار.*129/,'B129'],[/أريس|اريس/,'AR132'],[/ماربيلا/,'MR'],[/حوط|لمار|لامار|بني تميم/,'HO']];
function pcode(pid){const p=(P()||{})[pid]||{};if(p.code)return String(p.code).toUpperCase();const n=p.name||'';for(const[re,c]of PCODE)if(re.test(n))return c;return 'PR'}
const lgPair=pid=>`<span class="lg2"><img src="assets/logo.svg" alt="كثيب"><img class="pl" src="${esc(projLogo(pid))}" alt=""></span>`;
function docHtml({title,sub,body,land,pid,co,cover}){
  const now=new Date(),dt=iso(todayNow())+' '+String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
  const hs=(typeof pxHs==='function'?pxHs():'classic'),sg=(typeof pxOn==='function'&&pxOn('sign')&&!/class="(rcv|lease)/.test(body))?`<div class="sgb"><div><span>أعدّه</span><b>${esc((typeof rpWho==='function'&&rpWho())||'')}</b><i></i></div><div><span>راجعه</span><i></i></div><div><span>اعتمده</span><i></i></div><div class="stp"><span>الختم</span></div></div>`:'';
  return `<div class="doc hs-${hs} ${land?'land':''}"><div class="pframe" aria-hidden="true"></div>${cover||''}<div class="lh"><img src="assets/logo.svg" alt="كثيب"><div class="tt"><div class="co">${co||'شركة كثيب للتشغيل والصيانة'}</div><h1>${title}</h1>${sub&&!pid?`<p>${sub}</p>`:''}</div>${pid?`<img class="plogo" src="${esc(projLogo(pid))}" alt="">`:''}</div>${pid&&P()[pid]&&P()[pid].img?`<div class="pjband" style="background-image:url(${P()[pid].img})"></div>`:''}${body}${sg}<div class="pf"><i></i><span>كثيب — الإدارة عن كثب · ${dt}</span><i></i></div>${typeof rpPageStyle==='function'?rpPageStyle(rpRef(plain(title)),rpWho()):''}</div>`;
}
async function printArea(html,pdfName,tName){
  const t0=document.title,nm=String(pdfName||tName||'').replace(/\.pdf$/i,'');if(nm)document.title=nm;
  const done=()=>{document.body.classList.remove('pr');$('#printarea').innerHTML='';document.title=t0};
  const pa=$('#printarea');pa.toggleAttribute('data-noi18n',/class="(rcv|lease)/.test(html));pa.innerHTML=html;document.body.classList.add('pr');if(window.i18nApply)i18nApply(pa);
  if(pdfName){try{const f=await native.pdf(pdfName,!/class="(rcv|lease)/.test(html));if(f)toast('تم الحفظ')}finally{done()}}
  else if(html.includes('class="rcv"')){try{await native.print(true,nm)}finally{done()}}
  else{window.addEventListener('afterprint',done,{once:true});setTimeout(done,180000);await native.print(false)}
}
const safe=s=>String(s).replace(/[\\/:*?"<>|]/g,'_');
/* اسم ملف عربي وصفي: أجزاء مفصولة بـ « - » (نوع المستند، المستأجر/المالك، الوحدة…) */
const fname=(...p)=>safe(p.map(x=>String(x==null?'':x).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim()).filter(Boolean).join(' - ')).slice(0,120);
const funit=u=>u?'وحدة '+u:'';
const pbtn=(k,csv,xl,ex)=>`${typeof pxOpts==='function'?pxOpts():''}<span class="xgrp"><button class="btn" data-a="pv" data-k="${k}">معاينة</button><button class="btn" data-a="print" data-k="${k}">طباعة</button><button class="btn" data-a="pdf" data-k="${k}">حفظ PDF</button>${xl?`<button class="btn" data-a="${xl}">تصدير Excel</button>`:k==='list'?'<button class="btn" data-a="xlsx">تصدير Excel</button>':''}${csv?`<button class="btn" data-a="${csv}"${ex?' '+ex:''}>تصدير CSV</button>`:k==='list'?'<button class="btn" data-a="pmCsv">تصدير CSV</button>':''}</span>`;
/* فصل التقرير حسب المشروع: عنوان المشروع ثم صفوفه ثم إجماليه، لكل المشاريع المختارة (للطباعة وPDF وExcel) */
function pmGroup(m){
  try{
    if(!m||!m.cols||!m.rows||m.noGrp)return m;
    const idx=m.cols.findIndex(c=>c.k!=='ac'&&typeof plain==='function'&&plain(c.h)==='المشروع');if(idx<0)return m;
    if(m.rows.some(r=>(r.cls||'').includes('grp')||r.span))return m;
    const nm=r=>plain(r.cells[idx]);const names=[...new Set(m.rows.map(nm).filter(Boolean))];if(names.length<2)return m;
    names.sort((a,b)=>a.localeCompare(b,'ar'));
    const cols=m.cols.filter((_,i)=>i!==idx),N=cols.filter(c=>c.k!=='ac').length;
    const drop=cells=>cells.filter((_,i)=>i!==idx);
    const num=h=>{const t=plain(h).replace(/[,٬\s]/g,'');return t!==''&&/^-?\d+(\.\d+)?$/.test(t)?+t:null};
    let foot=m.foot;if(foot){if(idx===0){const f=foot.slice(1);if(!String(f[0]??'').trim())f[0]=foot[0];foot=f}else foot=drop(foot)}
    const sumCols=[];if(foot)cols.forEach((c,i)=>{if(c.k==='n'&&num(foot[i])!==null)sumCols.push(i)});
    const rows=[];
    for(const n of names){
      const L=m.rows.filter(r=>nm(r)===n);
      rows.push({cls:'grp pj',hdr:1,span:N,ctx:[{h:'المشروع',v:n}],cells:['<b>المشروع: '+esc(n)+'</b> <small>— '+L.length+(L.length===1?' سجل':' سجلًّا')+'</small>']});
      L.forEach(r=>rows.push({...r,cells:drop(r.cells)}));
      if(sumCols.length&&L.length>1){
        const cells=Array(N).fill('');cells[0]='إجمالي '+esc(n)+' ('+L.length+')';
        let ok=false;sumCols.forEach(i=>{let t=0,good=true;L.forEach(r=>{const c=drop(r.cells)[i];if(c===''||c==null)return;const v=num(c);if(v===null)good=false;else t+=v});if(good){cells[i]=fm(Math.round(t*100)/100);ok=true}});
        const f0=sumCols[0];if(ok)rows.push(f0>=2?{cls:'grp sub',hdr:1,sub:1,span:f0,cells:[cells[0],...cells.slice(f0)]}:{cls:'grp sub',hdr:1,sub:1,cells})}
    }
    return{...m,sub:String(m.sub||'').replace(/المشروع:[^—]*—\s*/,'').replace(/\s*—?\s*المشروع:[^—]*$/,'').trim(),cols,rows,foot,footSpan:foot&&idx===0&&m.footSpan?0:m.footSpan,grouped:true};
  }catch(e){return m}
}
function listDoc(){const m=pmGroup(S.pm);return typeof listDocX==='function'?listDocX(m):docHtml({title:m.title,sub:m.sub,land:true,body:(m.pre||'')+T(m.cols,m.rows,{print:true,foot:m.foot,footSpan:m.footSpan})+(m.post||'')})}

/* ---------- أيقونات ---------- */
const IC={
  tool:'<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.4 2.4-2.1-.6-.6-2.1z"/>',
  ext:'<path d="M14 3h7v7"/><path d="M21 3l-9 9"/><path d="M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5"/>',
  bell:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
dash:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
key:'<circle cx="8" cy="15" r="4"/><path d="M10.8 12.2 20 3M16 7l3 3M14 9l2 2"/>',
file:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
filex:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9.5 12.5l5 5M14.5 12.5l-5 5"/>',
wallet:'<path d="M3 7a2 2 0 0 1 2-2h13v4"/><path d="M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2z"/><circle cx="16.5" cy="14.5" r="1"/>',
trend:'<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
refresh:'<path d="M21 12a9 9 0 0 0-15-6.7L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 15 6.7L21 16"/><path d="M21 21v-5h-5"/>',
building:'<rect x="4" y="3" width="16" height="18" rx="1.5"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M10 21v-5h4v5"/>',
users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6"/>',
sign:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M8.5 16c1.5-2.5 2.5-2.5 3 0s1.5 1.5 3.5-1"/>',
calc:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/>',
chart:'<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
db:'<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
alert:'<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5h.01"/>',
clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'};
let ico=(k,c)=>`<svg class="ic ${c||''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]||''}</svg>`;
const NAVIC={approvals:'wallet',audit:'file',alerts:'bell',dash:'dash',avail:'key',contracts:'file',ext:'ext',maint:'tool',svc:'calc',inv:'db',ended:'filex',due:'wallet',flow:'trend',renew:'refresh',props:'building',owners:'users',tenants:'users',agr:'sign',fin:'calc',rep:'chart',settings:'db',help:'file'};

/* ---------- التنقل ---------- */
const VIEWS=[['dash','لوحة التحكم'],['alerts','التنبيهات'],['avail','الشقق المتاحة'],['contracts','العقود'],['ext','العقود الخارجية'],['ended','العقود المنتهية'],['due','المستحقات'],['dueproj','المستحقات حسب المشروع'],['ownstmt','كشف حساب المالك'],['tscore','التزام المستأجرين'],['flow','التدفقات النقدية'],['renew','التجديدات'],['props','المشاريع والوحدات'],['owners','الملاك'],['tenants','المستأجرون'],['agr','اتفاقيات التأجير'],['fin','التحليل المالي'],['quote','عروض الأسعار'],['pmplan','الصيانة الدورية'],['mtkpi','مؤشرات الأداء'],['stk','المخزون'],['stkmv','حركة المخزون'],['stkbuy','قائمة الشراء والاستهلاك'],['maint','الصيانة والنظافة'],['svc','رسوم الخدمات والمياه'],['inv','حصر الوحدات والملاك'],['rep','التقارير'],['approvals','الموافقات'],['audit','سجل التعديلات'],['dq','مراجعة جودة البيانات'],['docexp','تنبيه انتهاء المستندات'],['lock','إقفال الفترات'],['risk','تقرير التعثر المبكر'],['heat','خريطة الوحدات'],['hub','الأقسام'],['projects','المشاريع'],['desk','الاستقبال'],['rcpt','شاشة الاستقبال'],['projfile','ملف المشروع'],['chances','سجل الوعود والفرص'],['unit360','ملف الوحدة'],['mgmtrep','تقرير الإدارة الشهري'],['cmpproj','مقارنة المشاريع'],['profit','ربحية الوحدات والملاك'],['help','دليل الاستخدام'],['settings','الإعدادات']];
const VF={};
function go(v){S.view=v;if(typeof appSync==='function')appSync(v);render();$('main').scrollTop=0}
function rpNav(r){const o=typeof clRole==='function'?clRole(r):null;if(o&&Array.isArray(o.nav))return o.nav;return VIEWS.map(v=>v[0]).filter(k=>k!=='audit'&&k!=='approvals'&&k!=='help'&&(k!=='settings'||r==='editor'))}
function navOk(k){const c=S.cl;if(k==='rcpt')return !!(c&&c.on&&(c.role==='reception'||c.role==='admin'));if(!c||!c.on)return k!=='approvals';
  if(k==='approvals'||k==='help')return true;if(k==='projfile'||k==='projects'||k==='desk')return navOk('props')||navOk('contracts');if(k==='audit'||k==='lock')return c.role==='admin';if(window.__hideAmt&&['fin','flow','kpi','mtkpi','ownstmt','dueproj','mgmtrep','cmpproj','profit','unit360'].includes(k))return false;
  if(k==='wat'||k==='fee')return navOk('svc');
  if(k==='coll'||k==='chances')return navOk('due');if(k==='kpi')return navOk('fin')||navOk('due');
  if(k==='people')return['contracts','owners','tenants'].some(navOk);
  if(c.role==='admin')return true;
  return rpNav(c.role).includes(k)}
function renderNav(all){
  const late=all.filter(x=>x.r.late_n).length,ren=renewalsOpen(all,90).length;
  const pendN=all.filter(x=>x.r.st==='منتهي'&&endState(x.pid,x.c)==='pend').length;
  const bd={docexp:(()=>{const n=typeof dxAlertN==='function'?dxAlertN():0;return n?`<span class="bd">${n}</span>`:''})(),coll:(()=>{const n=typeof coBadge==='function'?coBadge():0;return n?`<span class="bd">${n}</span>`:''})(),approvals:(()=>{const n=typeof apPendingMe==='function'?apPendingMe().length:0;return n?`<span class="bd">${n}</span>`:''})(),stk:(()=>{const n=typeof stkLow==='function'?stkLow().length:0;return n?`<span class="bd">${n}</span>`:''})(),pmplan:(()=>{const n=typeof pmDue==='function'?pmDue().length:0;return n?`<span class="bd">${n}</span>`:''})(),svc:(()=>{const n=(S.db.svc||[]).filter(x=>typeof svLate==='function'&&svLate(x)&&svDom(x)==='svc').length;return n?`<span class="bd">${n}</span>`:''})(),wat:(()=>{const n=(S.db.svc||[]).filter(x=>typeof svLate==='function'&&svLate(x)&&svDom(x)==='wat').length;return n?`<span class="bd">${n}</span>`:''})(),maint:(()=>{const n=(S.db.mreq||[]).filter(x=>x.status==='new'||x.status==='wait').length;return n?`<span class="bd">${n}</span>`:''})(),ext:(()=>{const n=rows().filter(x=>x.ext&&x.f.late_n).length;return n?`<span class="bd">${n}</span>`:''})(),alerts:(()=>{const n=typeof alertCount==='function'?alertCount(all):0;return n?`<span class="bd">${n}</span>`:''})(),ended:pendN?`<span class="bd">${pendN}</span>`:'',due:late?`<span class="bd">${late}</span>`:'',renew:ren?`<span class="bd">${ren}</span>`:''};
  $('#nav').innerHTML=navHtml(bd)+(S.cl&&S.cl.on?`${clWho()}<button data-a="clLogout" class="lo" title="${esc(S.cl.email||'')}"><span>تسجيل الخروج</span></button>`:'');
}
/* توحيد شريط الأدوات في كل الشاشات: صف الفلاتر والبحث، ثم صف الأزرار (إضافة/إجراءات) والطباعة في آخره */
function uniBars(v){
  for(const b of [...v.children]){
    if(!b.classList||!b.classList.contains('bar')||b.classList.contains('bar2'))continue;
    const bt=[...b.children].filter(c=>(c.matches('button.btn,.xgrp,.seg')));
    if(!bt.length)continue;
    const rest=b.children.length-bt.length;
    if(!rest){b.classList.add('bar2');continue}
    const r=document.createElement('div');r.className='bar bar2';
    bt.sort((x,y)=>(x.classList.contains('xgrp')?1:0)-(y.classList.contains('xgrp')?1:0)||(y.classList.contains('seg')?1:0)-(x.classList.contains('seg')?1:0));
    bt.forEach(c=>r.appendChild(c));b.after(r);
  }
}
function render(){
  window.__rendered=1;
  if(S.cl&&S.cl.on&&S.cl.role&&S.ap&&!S.ap.applying&&typeof clIsRO==='function')S.cl.ro=clIsRO(S.cl.role);if(typeof hdCalc==='function')hdCalc();
  if(!navOk(S.view)&&S.view!=='dash'){const f=VIEWS.find(([k])=>navOk(k)&&k!=='dash');S.view=f?f[0]:'dash'}
  if(S.view!=='dash'&&typeof appOfView==='function'){const ak=appOfView(S.view);if(ak&&typeof appVisible==='function'&&!appVisible(ak)){S.view='dash';S.app='home'}}
  if(typeof appSync==='function')appSync(S.view);
  const allX=rows(),all=allX.filter(x=>!x.ext);renderNav(all);if(typeof renderAppBar==='function')renderAppBar();if(window.qmRefresh)window.qmRefresh();
  const v=$('#view'),kf=document.activeElement&&document.activeElement.id;
  S.pm=null;S.pmCh=null;
  v.innerHTML=(VF[S.view]||vDash)(S.view==='ext'?allX.filter(x=>x.ext):all);
  uniBars(v);if(typeof rpAuto==='function')rpAuto(v);if(typeof uiLinks==='function')uiLinks(v);if(typeof fnMark==='function')fnMark(v);
  if(kf){const el=document.getElementById(kf);if(el&&el.matches('input[type=search]')){el.focus();const l=el.value.length;try{el.setSelectionRange(l,l)}catch{}}}
  if(S.cur&&$('#det').open)fillDet();
  if(S.view==='settings'&&native.backupExtra)native.backupExtra('get').then(d=>{const e=$('#bkxdir');if(e)e.textContent=d||'غير مفعّل'}).catch(()=>{});
  if(S.view==='settings')native.getIcon().then(u=>{if(u&&$('#iconprev'))$('#iconprev').src=u}).catch(()=>{});
}
Object.assign(VF,{ended:vEnded,dash:vDash,avail:vAvail,contracts:vContracts,due:vDues,flow:vFlow,renew:vRenew,props:vProps,owners:vOwners,settings:vSettings});
const J={
  agrReset:()=>{S.agr={p:'',q:'',s:'',o:'',m:''};render()},
  avail:()=>{S.av={p:'',q:'',s:'avail',t:''};go('avail')},
  active:()=>{S.f={p:'',q:'',s:'active'};go('contracts')},ended:()=>{S.en={p:'',q:'',r:''};go('ended')},
  open:()=>{S.f={p:'',q:'',s:'open'};go('contracts')},issues:()=>{S.f={p:'',q:'',s:'issues'};go('contracts')},
  late:()=>{Object.assign(S.due,{p:'',cs:'',mode:'exp',s:'late',from:'',to:'',m:'',g:'month',q:''});go('due')},
  soon:()=>{Object.assign(S.due,{p:'',cs:'',mode:'exp',s:'open',from:iso(TODAY),to:iso(TODAY+30*DAY),m:'',g:'day',q:''});go('due')},
  exp:()=>{Object.assign(S.ren,{p:'',q:'',win:'u90'});go('renew')},endedR:()=>{S.en={p:'',q:'',r:''};go('ended')}
};

/* ---------- لوحة التحكم ---------- */
const TOP=8;
const avL=(m,s,v)=>`<button class="lk" data-a="availProj" data-p="${esc(m.pid)}" data-s="${s}">${v}</button>`;
function more(j,n,shown){return n>shown?`<button class="link" data-a="jump" data-j="${j}">عرض الكل (${n}) ←</button>`:`<button class="link" data-a="jump" data-j="${j}">فتح التفاصيل ←</button>`}
function secDash(title,j,n,body){return `<div class="sec"><div class="sech"><h3>${title}</h3>${more(j,n,TOP)}</div>${body}</div>`}
const RCOLS=[{h:'المشروع',k:'t'},{h:'الوحدة',k:'t'},{h:'المالك',k:'t'},{h:'المستأجر',k:'t'},{h:'بداية الإيجار',k:'d'},{h:'نهاية الإيجار',k:'d'},{h:'الموقف',k:'d'},{h:'إجمالي العقد',k:'n'},{h:'المتبقي',k:'n'}];
const rRow=x=>({attrs:open_(x),cells:[...pu(x),esc(x.c.owner)||'—',esc(x.c.tenant)||'—',fs_(x.c.start),fs_(x.c.end),x.days<0?`<span class="ch late">انتهى منذ ${-x.days} يوم</span>`:`<span class="ch warn">بعد ${x.days} يوم</span>`,fm(x.r.total),fm(x.r.rem>0?x.r.rem:0)]});
function vDash(all){
  const late=sum(all,x=>x.r.late),soon=sum(all,x=>sum(x.r.inst.filter(i=>i.soon),i=>i.due));
  const rn=renewalsOpen(all,90),exp=rn.filter(x=>x.days>=0),endd=rn.filter(x=>x.days<0).sort((a,b)=>b.endT-a.endT);
  const endedAll=all.filter(x=>x.r.st==='منتهي'&&endState(x.pid,x.c)==='pend').length;
  const KI={active:'file-text',avail:'key-round',ended:'file-x',open:'wallet',late:'bell-ring',soon:'calendar-clock',exp:'refresh-cw',issues:'bell-ring'};
  const kp=(cls,j,l,v,i)=>`<button class="kp ${cls}" data-a="jump" data-j="${j}"><em class="kic">${ico(KI[j])}</em><span>${l}</span><b>${v}</b><i>${i}</i></button>`;
  const US=unitsSummary();
  const byP=Object.entries(P()).map(([pid,p])=>{const rs=all.filter(x=>x.pid===pid);return{n:p.name,tot:sum(rs,x=>x.r.total||0),paid:sum(rs,x=>x.r.paid||0),rem:sum(rs,x=>x.r.rem>0?x.r.rem:0),late:sum(rs,x=>x.r.late)}}).sort((a,b)=>b.tot-a.tot);
  const maxT=Math.max(1,...byP.map(x=>x.tot));
  const lateList=all.filter(x=>x.r.late_n).sort((a,b)=>b.r.late-a.r.late);
  const upc=[];for(const x of all)for(const i of x.r.inst)if(i.soon)upc.push({x,i});upc.sort((a,b)=>a.i.date-b.i.date);
  const lateT=T([{h:'المشروع',k:'t'},{h:'الوحدة',k:'t'},{h:'المالك',k:'t'},{h:'المستأجر',k:'t'},{h:'أقدم استحقاق متأخر',k:'d'},{h:'الأقساط المتأخرة',k:'d'},{h:'المبلغ المتأخر',k:'n'},{h:'المتبقي الكلي',k:'n'}],
    lateList.slice(0,TOP).map(x=>({cls:'late',attrs:open_(x),cells:[...pu(x),esc(x.c.owner)||'—',esc(x.c.tenant)||'—',fd(x.r.inst.find(i=>i.late)?.date),x.r.late_n,'<b>'+fm(x.r.late)+'</b>',fm(x.r.rem)]})));
  const upT=T([{h:'تاريخ الاستحقاق',k:'d'},{h:'المشروع',k:'t'},{h:'الوحدة',k:'t'},{h:'المالك',k:'t'},{h:'المستأجر',k:'t'},{h:'القسط',k:'d'},{h:'المبلغ',k:'n'}],
    upc.slice(0,TOP).map(({x,i})=>({attrs:open_(x),cells:[fd(i.date),...pu(x),esc(x.c.owner)||'—',esc(x.c.tenant)||'—',i.n+' / '+x.r.k,'<b>'+fm(i.due)+'</b>']})));
  const hr=new Date().getHours(),TT=sum(all,x=>x.r.total||0),PP=sum(all,x=>x.r.paid||0);
  return `<div class="hero"><div class="hl"><small>${hr<12?'صباح الخير':'مساء الخير'}</small><h1>لوحة التحكم</h1><p>${all.length} عقدًا في ${Object.keys(P()).length} مشاريع — اضغط على أي بطاقة أو «عرض الكل» لفتح التفاصيل.</p></div><div class="hk"><div><span>إجمالي قيمة العقود</span><b>${fm(TT)}</b></div><div><span>المحصَّل</span><b>${fm(PP)}</b></div><div><span>نسبة التحصيل</span><b>${TT?Math.round(PP/TT*100):0}%</b></div></div></div>
<div class="kpis dk">
${kp('','active','عقود سارية',all.filter(x=>x.r.st==='ساري').length,'من '+all.length)}
${kp('g','avail','شقق متاحة للإيجار',US.reduce((a,x)=>a+x.avail,0),'من '+US.reduce((a,x)=>a+x.total,0)+' وحدة')}
${kp('','ended','عقود منتهية (بانتظار قرار)',endedAll,'تجديد أو إنهاء')}
${kp('','open','إجمالي المتبقي',fm(sum(all,x=>x.r.rem>0?x.r.rem:0)),'على العقود المكتملة البيانات')}
${kp('l','late','متأخر',fm(late),all.filter(x=>x.r.late_n).length+' عقدًا')}
${kp('','soon','يستحق خلال 30 يومًا',fm(soon),all.filter(x=>x.r.soon).length+' عقدًا')}
${kp('','exp','تنتهي خلال 90 يومًا',exp.length,'تحتاج متابعة التجديد')}
${kp('','issues','بيانات ناقصة',all.filter(x=>x.r.iss.length).length,'تحتاج استكمالًا')}
</div>
<div class="sec"><div class="sech"><h3>الشقق المتاحة للإيجار حسب المشروع</h3><button class="link" data-a="jump" data-j="avail">عرض الكل ←</button></div>${T([{h:'المشروع',k:'t'},{h:'إجمالي الوحدات',k:'n'},{h:'مؤجرة',k:'n'},{h:'متاحة للإيجار',k:'n'},{h:'منتهية بانتظار القرار',k:'n'},{h:'غير متاحة',k:'n'},{h:'الإشغال',k:'n'}],
  US.map(m=>({attrs:` data-a="availProj" data-p="${esc(m.pid)}"`,cells:['<b>'+esc(m.name)+'</b>',avL(m,'all',m.total),avL(m,'rented',m.rented),avL(m,'avail','<b style="color:var(--acc)">'+m.avail+'</b>'),avL(m,'pend',m.pend),avL(m,'unavail',m.unavail),m.total?Math.round(m.rented/m.total*100)+'%':'—']})),
  {foot:['الإجمالي',sum(US,m=>m.total),sum(US,m=>m.rented),sum(US,m=>m.avail),sum(US,m=>m.pend),sum(US,m=>m.unavail),''],})}</div>
${secDash('أكبر المتأخرات','late',lateList.length,lateList.length?lateT:'<div class="card empty">لا توجد متأخرات.</div>')}
${secDash('أقساط الـ 30 يومًا القادمة','soon',upc.length,upc.length?upT:'<div class="card empty">لا أقساط قادمة.</div>')}
${secDash('عقود تنتهي خلال 90 يومًا','exp',exp.length,exp.length?T(RCOLS,exp.slice(0,TOP).map(rRow)):'<div class="card empty">لا عقود تنتهي قريبًا.</div>')}
${secDash('العقود المنتهية (بلا تجديد)','endedR',endd.length,endd.length?T(RCOLS,endd.slice(0,TOP).map(rRow)):'<div class="card empty">لا توجد عقود منتهية بلا تجديد.</div>')}
<div class="card"><h3>التحصيل حسب المشروع</h3>${byP.length?byP.map(p=>`<div class="pr-row"><div class="t"><b>${esc(p.n)}</b><span class="num">${fm(p.paid)} / ${fm(p.tot)}</span></div><div class="pb"><i style="width:${p.tot?Math.min(100,p.paid/p.tot*100):0}%"></i></div><small>المتبقي <bdi>${fm(p.rem)}</bdi>${p.late?' · متأخر <bdi>'+fm(p.late)+'</bdi>':''}</small></div>`).join(''):'<p class="empty">لا توجد بيانات. استورد ملف Excel من «البيانات والنسخ الاحتياطي».</p>'}</div>`;
}

/* ---------- العقود ---------- */
const CCOLS=[{h:'المشروع',k:'t'},{h:'الوحدة',k:'t'},{h:'المالك',k:'t'},{h:'المستأجر',k:'t'},{h:'بداية الإيجار',k:'d'},{h:'نهاية الإيجار',k:'d'},{h:'إجمالي العقد',k:'n'},{h:'المسدد',k:'n'},{h:'المتبقي',k:'n'},{h:'إجمالي المتأخر',k:'n'},{h:'القسط القادم',k:'d'},{h:'الحالة',k:'t'}];
const SLAB={'':'كل العقود الحالية',late:'متأخرة (حلّ موعد دفعتها ولم تُسدَّد كاملة)',soon:'تستحق خلال 30 يومًا',open:'بقي عليها من قيمة العقد (مستحق وغير مستحق)',notdue:'متبقيها لم يحلّ موعده بعد',active:'سارية',ended:'منتهية (بانتظار قرار)',future:'لم تبدأ',issues:'بياناتها ناقصة',archive:'الأرشيف (مجددة / مُنهاة)',avail:'متاحة للإيجار (وحدات بلا عقد)'};
const CT_ADJ={late:'المتأخرة',soon:'المستحقة خلال 30 يومًا',open:'التي بقي عليها من قيمة العقد',notdue:'التي متبقيها لم يحل موعده',active:'السارية',ended:'المنتهية (بانتظار قرار)',future:'التي لم تبدأ',issues:'ناقصة البيانات',archive:'المؤرشفة',avail:'المتاحة للإيجار'};
const ctTitle=sel=>{const a=(sel||[]).filter(k=>CT_ADJ[k]).map(k=>CT_ADJ[k]);return 'قائمة العقود'+(a.length?' '+a.join(' و'):' الحالية')};
function vContracts(all){
  const sf1=MSV(S.f.s),AV=sf1.length===1&&sf1[0]==='avail'?availList({p:S.f.p,q:S.f.q||'',s:'avail',t:''}):null,avN=availList({p:S.f.p,q:S.f.q||'',s:'avail',t:''}).length;
  const list=AV?[]:sorted(all.filter(x=>passC(x)));
  const rws=list.map(x=>{const{c,r}=x;return{cls:r.late_n?'late':r.soon?'soon':'',attrs:open_(x),cells:[...pu(x),esc(c.owner)||'—',esc(c.tenant)||'—',fs_(c.start),fs_(c.end),fm(r.total),fm(r.paid),'<b>'+fm(r.rem)+'</b>',r.late>0.005?'<b class="lt">'+fm(r.late)+'</b>':'—',r.next?fd(r.next.date)+'<small class="num">'+fm(r.next.due)+'</small>':'—',stChip(x)+(c.usage==='com'?' <span class="ch" title="عقد تجاري — ضريبة قيمة مضافة">تجاري</span>':'')+endBtns(x)+(r.iss.length?` <span class="ch warn" title="${esc(r.iss.join('، '))}">ناقص</span>`:'')]}});
    S.pm={title:ctTitle(MSV(S.f.s)),sub:'المشروع: '+(MSV(S.f.p).length?esc(pname(S.f.p)):'الكل')+(S.f.q?' — بحث: '+esc(S.f.q):''),cols:CCOLS,rows:rws};
  S.pm.foot=[list.length+' عقدًا','','','','','',fm(sum(list,x=>x.r.total||0)),fm(sum(list,x=>x.r.paid||0)),fm(sum(list,x=>x.r.rem>0?x.r.rem:0)),fm(sum(list,x=>x.r.late>0?x.r.late:0)),'',''];S.pm.footSpan=0;
  const avRows=AV?AV.map(o=>{const l=o.i.last;return{cells:['<b>'+esc(o.p.name)+'</b>','<b>'+esc(o.u.no)+'</b>',esc(o.u.owner)||'—',l?esc(l.c.tenant)||'—':'لم تؤجَّر بعد','—',l?fs_(l.c.end):'—','—','—','—','—','—',`<span class="ch">متاحة</span> <button class="btn sm p" data-a="rentUnit" data-p="${esc(o.pid)}" data-i="${esc(o.u.id)}">تأجير</button>`]}}):null;
  if(AV){S.pm={title:'الوحدات المتاحة',sub:'المشروع: '+(MSV(S.f.p).length?esc(pname(S.f.p)):'الكل'),cols:CCOLS,rows:avRows,foot:[AV.length+' وحدة','','','','','','','','','','',''],footSpan:0}}
  return `<h1>العقود</h1><p class="sub">انقر على أي عقد لعرض ملفه الكامل وأقساطه ودفعاته. يُخصَّص المسدد للأقساط الأقدم أولًا.</p>
<div class="bar">${msel('f.p',PL(),'كل المشاريع')}
${msel('f.s',MSopts(SLAB),'كل الحالات')}
${msel('f.u',[['res','سكني'],['com','تجاري']],'كل التصنيفات')}
<input type="search" id="fq" placeholder="بحث: وحدة، مستأجر، مالك" value="${esc(S.f.q)}" aria-label="بحث">
<button class="btn p" data-a="new">+ عقد جديد</button><button class="btn" data-a="usgBulk">تصنيف العقود (سكني / تجاري)</button>${pbtn('list','csv')}</div>
<div class="kpis sm">${Object.entries(SLAB).map(([k,l])=>`<button class="kp${(MSV(S.f.s).length===1&&MSV(S.f.s)[0]===k)||(k===''&&!MSV(S.f.s).length)?' on':''}" data-a="cSt" data-s="${k}"><span>${l}</span><b>${k==='avail'?avN:all.filter(x=>passC(x,k)).length}</b></button>`).join('')}</div>
${AV?T(CCOLS,avRows,{foot:S.pm.foot}):T(CCOLS,rws,{foot:S.pm.foot})}`;
}
const endBtns=x=>{if(x.r.st==='ساري'||x.r.st==='لم يبدأ')return x.c.exit?` <span class="ch warn">ينتهي ${fs_(x.c.exit.date)}</span>`:` <span class="eb"><button class="btn sm dng" data-a="endExit" data-p="${esc(x.pid)}" data-c="${esc(x.c.id)}">إنهاء</button></span>`;
  if(x.r.st!=='منتهي')return'';const e=endState(x.pid,x.c);
  if(e==='renewed')return' <span class="ch ok">مجدد</span>';if(e==='term')return' <span class="ch">انتهى الإيجار</span>';
  return `<span class="eb"><button class="btn sm p" data-a="endRenew" data-p="${esc(x.pid)}" data-c="${esc(x.c.id)}">تجديد</button><button class="btn sm dng" data-a="endExit" data-p="${esc(x.pid)}" data-c="${esc(x.c.id)}">إنهاء</button></span>`};
const cur=()=>{const p=P()[S.cur?.pid];const c=p?.contracts.find(c=>c.id===S.cur.cid);return c?{pid:S.cur.pid,pn:p.name,c,ext:c.kind==='ext',r:calc(c,MODE(),TODAY)}:null};
const curX=()=>{const x=cur();if(x&&x.ext)x.f=Core.feeCalc(x.c,x.r,TODAY);return x};
function infoGrid(x){
  const{c,r}=x,i=(l,v)=>`<div><span>${l}</span><b>${v||'—'}</b></div>`;
  return `<div class="info">${i('المشروع',esc(x.pn))}${i('رقم الوحدة',esc(c.unit))}${i('المالك',esc(c.owner))}${i('المستأجر',esc(c.tenant))}${i('التزام السداد',tsChip(c,r))}${i('بداية الإيجار',fs_(c.start))}${i('نهاية الإيجار',fs_(c.end))}
${i('مدة العقد',r.m?r.m+' شهرًا':esc(c.period))}${i('قيمة الإيجار المسجلة',fm(c.rent))}${i('عدد الأقساط',r.k?r.k+' قسطًا':esc(c.count))}${i('رسوم الأملاك',fm(c.fee))}${c.ejar?i('رقم عقد إيجار',esc(c.ejar)):''}${c.sap?i('رقم ساب SAP',esc(c.sap)):''}${x.ext?'':i('المتبقي المسجل قبل التعديل',fm(c.prevRemaining))}${i('الحالة',!x.ext&&r.late_n?'متأخر ('+r.late_n+' قسط)':r.st)}</div>`;
}
function instTable(x,print){
  const r=x.r;
  return T([{h:'#',k:'d'},{h:'الاستحقاق',k:'d'},{h:'المبلغ',k:'n'},{h:'المسدد',k:'n'},{h:'المتبقي',k:'n'},{h:'الحالة',k:'t'}],
    r.inst.map(i=>({cls:i.late?'late':i.soon?'soon':'',cells:[i.n,fd(i.date),fm(i.amount),fm(i.paid),fm(i.status==='paid'?0:i.due),chip(i)]})),{print});
}
function payTable(c,print,del){
  const ps=[...(c.payments||[])].sort((a,b)=>String(a.date||'').localeCompare(String(b.date||'')));
  return T([{h:'سند',k:'d'},{h:'تاريخ التحصيل',k:'d'},{h:'المبلغ',k:'n'},{h:'استحقاق من',k:'d'},{h:'استحقاق إلى',k:'d'},{h:'رقم القيد',k:'t'},{h:'ملاحظة',k:'t'},...(del?[{h:'',k:'ac'}]:[])],ps.map(p=>({cells:[p.rno?String(p.rno).padStart(5,'0'):'—',p.date?fs_(p.date):'غير محدد',fm(p.amount),fs_(p.from),fs_(p.to),esc(p.sap)||'—',esc([p.method,p.note].filter(Boolean).join(' — '))||'—',...(del?[(p.rno?`<button class="btn sm" data-a="rcOne" data-i="${esc(p.id)}">سند</button> `:`<button class="btn sm" data-a="rcOne" data-i="${esc(p.id)}">سند</button> `)+`<button class="btn sm" data-a="payAtt" data-i="${esc(p.id)}" title="مرفقات الدفعة">📎${(p.files||[]).length?' '+p.files.length:''}</button> <button class="btn dng sm" data-a="delPay" data-i="${esc(p.id)}">حذف</button>`]:[])]})),{print,foot:['','الإجمالي',fm(sum(ps,p=>+p.amount||0)+(+c.extra||0)),'','','',+c.extra?'يشمل سداد إضافي '+fm(c.extra):'',...(del?['']:[])]});
}
function attSummary(c){
  const g=[['العقد',c.files||[]],...(c.payments||[]).filter(p=>(p.files||[]).length).map(p=>['دفعة '+(p.rno?String(p.rno).padStart(5,'0'):''),p.files]),...(c.exit?.files||[]).length?[['الإنهاء',c.exit.files]]:[]];
  const n=g.reduce((s,x)=>s+x[1].length,0);
  return `<div class="attbar"><button class="btn sm p" data-a="conAtt">+ إدارة مرفقات العقد</button><small>${n?n+' مرفق':'لا توجد مرفقات'}</small></div>`+(n?g.filter(x=>x[1].length).map(([l,L])=>`<div class="attbar"><b style="min-width:70px">${l}</b><div class="achs">${L.map(f=>`<span class="ach"><button type="button" class="al" data-a="attOpen" data-f="${esc(f.f)}">📎 ${esc(f.name)} <small>${fsz(f.size||0)}</small></button></span>`).join('')}</div></div>`).join(''):'');
}
/* تفصيل قيمة العقد التجاري: قبل الضريبة / الضريبة / الإجمالي */
function comBox(r){const g=Number(r.total)||0,rt=VATP(),nt=r2(g/(1+rt/100));return `<div class="sum"><div><span>تصنيف العقد</span><b>تجاري</b></div><div><span>قيمة العقد قبل الضريبة</span><b>${fm(nt)}</b></div><div><span>الضريبة (${rt}%)</span><b>${fm(r2(g-nt))}</b></div><div><span>إجمالي العقد شامل الضريبة</span><b>${fm(g)}</b></div></div>`}
function fillDet(){
  const x=curX();if(!x){$('#det').close();return}
  const{c,r,pn}=x;
  $('#det').innerHTML=`<div class="dh"><div><h2>الوحدة ${esc(c.unit)||'—'} <small style="display:inline">— ${esc(pn)}</small></h2><p>المستأجر: ${esc(c.tenant)||'—'} · المالك: ${esc(c.owner)||'—'}</p></div><button class="x" data-a="close" aria-label="إغلاق">✕</button></div>
<div class="db">${x.ext?`<p class="warnbox" style="background:var(--soft,#eef3fb);border-color:#b9cbe8">عقد خارجي — يُسدَّد الإيجار من المستأجر إلى المالك مباشرة ولا يدخل في إجماليات الإيجارات؛ المتابعة هنا لرسوم إدارة الأملاك.</p><div class="sum"><div><span>قيمة الإيجار</span><b>${fm(r.total)}</b></div><div><span>رسوم الإدارة</span><b>${fm(x.f.total)}</b></div><div><span>المسدد منها</span><b>${fm(x.f.paid)}</b></div><div><span>المتبقي</span><b>${fm(x.f.rem)}</b></div><div><span>المتأخر</span><b>${fm(x.f.late)}</b></div></div>`:`<div class="sum"><div><span>إجمالي العقد</span><b>${fm(r.total)}</b></div><div><span>المسدد</span><b>${fm(r.paid)}</b></div>
<div><span>المتبقي</span><b>${fm(r.rem)}</b></div><div><span>المتأخر</span><b>${fm(r.late)}</b></div><div><span>الأقساط</span><b>${r.k?r.k+' × '+fm(r.M):'—'}</b></div></div>`}
${c.exit?`<p class="warnbox"><button class="btn sm" style="float:left" data-a="endUndo" data-p="${esc(x.pid)}" data-c="${esc(c.id)}">تراجع عن الإنهاء</button>${r.waived?'أُنهي العقد بتسوية — أُسقط المتبقي '+fm(r.waived)+' · ':'أُنهي العقد · '}${c.exit.date>iso(TODAY)?'ينتهي بتاريخ ':'بتاريخ '}${fs_(c.exit.date)}${c.exit.reason?' — '+esc(c.exit.reason):''}</p>`:''}${r.iss.length?'<p class="warnbox">يلزم استكمال: '+r.iss.map(esc).join('، ')+'</p>':''}
<div class="acts">${(S.cl&&S.cl.ro)?'':'<button class="btn" data-a="edit">تعديل بيانات العقد</button>'}<button class="btn" data-a="renewC">تجديد العقد</button>${(S.cl&&S.cl.ro)?'':`${r.st==='منتهي'&&endState(x.pid,c)==='pend'?`<button class="btn dng" data-a="endExit" data-p="${esc(x.pid)}" data-c="${esc(c.id)}">انتهاء الإيجار (خروج المستأجر)</button>`:''}${!c.exit&&(r.st==='ساري'||r.st==='لم يبدأ')?`<button class="btn dng" data-a="endExit" data-p="${esc(x.pid)}" data-c="${esc(c.id)}">إنهاء العقد</button>`:''}${c.exit?`<button class="btn" data-a="endUndo" data-p="${esc(x.pid)}" data-c="${esc(c.id)}">إلغاء الإنهاء</button>`:''}`}<button class="btn p" data-a="print" data-k="contract">طباعة ملف العقد</button><button class="btn" data-a="pdf" data-k="contract">حفظ PDF</button>${(S.cl&&S.cl.ro)?'':'<button class="btn dng" data-a="delC">حذف العقد</button>'}</div>
${leaseFeeMissing(x.pid,c)?LFEE_MSG(x.pid,c.unit).replace('تذكير إداري:','تذكير إداري — لا توجد رسوم عقد إيجار مسجلة لهذا العقد الجديد/المجدد:'):''}<h3>بيانات العقد</h3>${infoGrid(x)}${c.notes?`<p style="margin:6px 0;font-size:13.5px"><b>ملاحظات:</b> ${esc(c.notes)}</p>`:''}
${(c.oldDates||[]).length?`<small>تواريخ مسجلة سابقًا: ${c.oldDates.map(d=>'<bdi>'+esc(d)+'</bdi>').join('، ')}</small>`:''}
${x.ext?extFeeDetail(x):''}${c.usage==='com'?comBox(r):''}<h3>${x.ext?'جدول أقساط الإيجار (للمتابعة فقط)':'جدول الأقساط'}</h3>${r.inst.length?(x.ext?extInstTable(x):instTable(x)):'<p class="empty">يظهر الجدول بعد استكمال القيمة والتواريخ وعدد الأقساط.</p>'}
<h3>المرفقات</h3>${attSummary(c)}
${x.ext?'':`<h3>الدفعات المسجلة</h3>
<div class="acts"><button class="btn p" data-a="addPay" data-v="${r.next?r.next.due:''}">+ تسجيل دفعة</button><button class="btn" data-a="claimRent">مطالبة مالية للمستأجر</button><button class="btn" data-a="claimLog">سجل المطالبات</button></div>
${(c.payments||[]).length||+c.extra?payTable(c,false,true):'<div class="tw"><p class="empty">لا توجد دفعات مسجلة.</p></div>'}`}</div>`;
}
function openDet(pid,cid){S.cur={pid,cid};fillDet();if(!$('#det').open)$('#det').showModal()}
function contractDoc(x){return leaseDoc(x)}

/* ---------- نموذج عام ---------- */
const UT=['شقة','استديو شقة','فيلا','معرض'];
function unitTypes(){const x=new Set(UT);for(const p of Object.values(P()))for(const u of p.units||[]){const t=String(u.type||'').trim();if(t)x.add(t)}return[...x]}
const PCF={k:null,t:'',ed:false};
const lessAsk=(o,a,due)=>(due>0&&a>=due-0.005&&!o._ok)?{ask:'هل تم سداد <b>كامل المستحق '+fm(due)+'</b>؟ إن كان السداد جزئيًا فعدّل المبلغ، وإلا اضغط «نعم، سجّل».'}:null;
function formDlg({title,fields,vals={},save,onSave}){PCF.k=null;PCF.ed=false;setTimeout(()=>{const a=document.getElementById('ff_amount');if(a)a.addEventListener('input',()=>{PCF.ed=true})},0);
  const RQ=new Set();{const src=String(onSave||'');for(const m of src.matchAll(/!o\.(\w+)\)\s*return/g))RQ.add(m[1]);for(const m of src.matchAll(/!\(o\.(\w+)\|\|\[\]\)\.length\)\s*return/g))RQ.add(m[1]);for(const m of src.matchAll(/!\(\+?o\.(\w+)>0\)\)\s*return/g))RQ.add(m[1])}
  const fl=f=>{const v=vals[f.k]??f.def??'';let el;
    if(f.t==='utype'||f.t==='osel'){const L=f.t==='osel'?f.list:unitTypes(),own=L.includes(v);el=`<select data-ts="${f.k}">${f.t==='osel'?'':`<option value=""${!v?' selected':''}>— غير محدد —</option>`}${L.map(t=>`<option value="${esc(t)}"${t===v?' selected':''}>${esc(t)}</option>`).join('')}<option value="__o"${v&&!own?' selected':''}>${f.t==='osel'?'أخرى (اكتب يدويًا)':'أخرى (اكتب المسمى)'}</option></select><input id="ff_${f.k}" value="${esc(v)}" placeholder="${f.t==='osel'?'اكتب التصنيف يدويًا':'اكتب المسمى الجديد'}" style="margin-top:6px;${v&&!own?'':'display:none'}">`;return `<label>${f.l}${el}</label>`}
    if(f.t==='info')return `<div class="full remi">${f.html}</div>`;
    if(f.t==='img')return `<div class="full"><span class="fl">${f.l}</span><div class="logoup"><input type="hidden" id="ff_${f.k}" value="${esc(v)}"><img id="lgp_${f.k}" src="${esc(v||'assets/logo.svg')}" alt=""><div><input type="file" accept="image/*" data-lgf="${f.k}"><button type="button" class="btn" data-lgx="${f.k}">إزالة (يعود للشعار الافتراضي)</button><small>يظهر يسار المستندات وشعار كثيب يمينها</small></div></div></div>`;
    if(f.t==='select')el=`<select id="ff_${f.k}">${f.opts.map(([a,b])=>`<option value="${esc(a)}"${String(a)===String(v)?' selected':''}>${esc(b)}</option>`).join('')}</select>`;
    else if(f.t==='date')el=dateField('ff_'+f.k,v);
    else if(f.t==='files')el=attField('ff_'+f.k,vals[f.k]);
    else if(f.t==='area')el=`<textarea id="ff_${f.k}" rows="2">${esc(v)}</textarea>`;
    else el=`<input id="ff_${f.k}" type="${f.t||'text'}" ${f.t==='number'?'step="0.01"':''} value="${esc(v)}" ${f.ph?`placeholder="${esc(f.ph)}"`:''} ${f.dl?`list="dl_${f.k}" autocomplete="off"`:''}>${f.dl?`<datalist id="dl_${f.k}">${f.dl.map(o=>`<option value="${esc(o)}">`).join('')}</datalist>`:''}`;
    let L_=String(f.l||'').replace(/\s*\*\s*$/,m=>'<i class="rq">*</i>');if(RQ.has(f.k)&&!/class="rq"/.test(L_))L_+='<i class="rq">*</i>';return f.t==='files'?`<div class="full"><span class="fl">${L_}</span>${el}</div>`:`<label class="${f.full?'full':''}">${L_}${el}</label>`};
  $('#frm').innerHTML=`<div class="dh"><h2>${title}</h2><button class="x" data-a="fclose" aria-label="إغلاق">✕</button></div><div class="fg">${fields.map(fl).join('')}</div><div class="ft"><button class="btn p" id="fsave">${save||'حفظ'}</button><button class="btn" data-a="fclose">إلغاء</button></div>`;
  $('#frm').querySelectorAll('input[data-lgf]').forEach(inp=>inp.onchange=()=>{const fl=inp.files[0];if(!fl)return;const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const m=Math.min(1,420/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*m);c.height=Math.round(im.height*m);c.getContext('2d').drawImage(im,0,0,c.width,c.height);const u=c.toDataURL('image/png');document.getElementById('ff_'+inp.dataset.lgf).value=u;document.getElementById('lgp_'+inp.dataset.lgf).src=u};im.src=r.result};r.readAsDataURL(fl)});
  $('#frm').querySelectorAll('button[data-lgx]').forEach(b=>b.onclick=()=>{document.getElementById('ff_'+b.dataset.lgx).value='';document.getElementById('lgp_'+b.dataset.lgx).src=projLogo(null)});
  $('#frm').querySelectorAll('select[data-ts]').forEach(sel=>sel.onchange=()=>{const i=document.getElementById('ff_'+sel.dataset.ts);if(sel.value==='__o'){i.style.display='';i.value='';i.focus()}else{i.style.display='none';i.value=sel.value}});
  $('#fsave').onclick=()=>{const o={};for(const f of fields){if(f.t==='info')continue;o[f.k]=f.t==='files'?attGet('ff_'+f.k):document.getElementById('ff_'+f.k).value.trim()}
    document.querySelectorAll('#frm .bad').forEach(e=>e.classList.remove('bad'));
    if(PCF.ed||(PCF.k!==null&&PCF.k===o.amount))o._ok=true;
    const err=onSave(o);if(err&&err.ask){const bx=$('#frm');let n=bx.querySelector('.pcf');if(!n){n=document.createElement('div');n.className='pcf';bx.querySelector('.ft').before(n)}n.innerHTML=err.ask;PCF.k=o.amount;PCF.t=$('#fsave').textContent;$('#fsave').textContent='نعم، سجّل';const am=document.getElementById('ff_amount');if(am)am.addEventListener('input',()=>{PCF.k=null;n.remove();$('#fsave').textContent=PCF.t},{once:true});return}
    if(err){toast(err);const m=fields.find(f=>f.l&&err.includes(f.l.replace(/[ *].*$/,'').slice(0,6)));const el=document.getElementById('ff_'+(m?.k||(fields.find(f=>f.l)||fields[0]).k));if(el){(el.type==='hidden'?el.closest('.dtf'):el).classList.add('bad');(el.closest('.dtf')?.querySelector('.dtd')||el).focus()}}else{attCommit();$('#frm').close()}};
  $('#frm').onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();$('#fsave')?.click()}};
  if(!$('#frm').open)$('#frm').showModal();
  setTimeout(()=>{const f=$('#frm .fg input:not([type=hidden]):not(.dtd):not(.dty),#frm .fg select:not(.dtm)');if(f&&!f.value)f.focus()},60);
}
const numOk=s=>s===''||!isNaN(Number(s));
function renewForm(pid,c){
  const m=Core.months(c)||12,s=c.end?iso(pd(c.end)+DAY):iso(TODAY);
  contractForm(false,{pid,unit:c.unit,tenant:c.tenant,owner:c.owner,fee:c.fee,kind:c.kind,rent:c.rent,count:c.count,start:s,end:iso(edate(pd(s),m)-DAY),period:c.period,notes:''});
}
function payForm(pid,cid,amount,instNo){
  const c=P()[pid]?.contracts.find(c=>c.id===cid);if(!c)return;
  const r=calc(c,MODE(),TODAY),I=r.inst;
  const per=k=>{const it=I[k];if(!it||it.date==null)return{from:'',to:''};const nx=I[k+1];return{from:iso(it.date),to:nx&&nx.date!=null?iso(nx.date-DAY):(c.end||'')}};
  const dueOf=k=>I[k]?(I[k].status==='paid'?I[k].amount:I[k].due):'';
  let idx=instNo?I.findIndex(i=>String(i.n)===String(instNo)):I.findIndex(i=>i.status!=='paid');
  const lastTo=(c.payments||[]).filter(p=>p.to).map(p=>p.to).sort().pop();
  const d0=idx>=0?per(idx):{from:lastTo?iso(pd(lastTo)+DAY):(c.start||''),to:''};
  const opts=[['','— دفعة خارج الجدول (أدخل الفترة يدويًا) —'],...I.map((it,k)=>[String(k),'الدفعة '+it.n+' — '+(it.date!=null?iso(it.date):'—')+' — '+(it.status==='paid'?'مسددة':it.status==='partial'?'المتبقي '+fm(it.due):'مستحقة '+fm(it.amount))])];
  formDlg({title:'تسجيل دفعة — '+esc(c.unit)+' / '+esc(c.tenant),save:'تسجيل الدفعة',vals:{inst:idx>=0?String(idx):'',date:iso(TODAY),amount:(amount!==undefined&&amount!==null&&amount!=='')?amount:(idx>=0?dueOf(idx):''),from:d0.from,to:d0.to},
    fields:[...(I.length?[{k:'inst',l:'الدفعة المستحقة (تُعبّأ الفترة والمبلغ منها تلقائيًا)',t:'select',opts,full:1}]:[]),{k:'date',l:'تاريخ التحصيل',t:'date'},{k:'amount',l:'المبلغ',t:'number'},{k:'from',l:'استحقاق الدفعة من',t:'date'},{k:'to',l:'استحقاق الدفعة إلى',t:'date'},
      {k:'method',l:'طريقة الدفع',t:'select',opts:[['','—'],['نقدًا','نقدًا'],['حوالة بنكية','حوالة بنكية'],['شيك','شيك'],['شبكة','شبكة / بطاقة'],['منصة إيجار','منصة إيجار']]},{k:'note',l:'رقم الحوالة / ملاحظة'},SAPF,
      {...attF(),l:attReq()?'المرفقات (إلزامية: إيصال الحوالة، صورة الشيك…)':'المرفقات (اختيارية للمدير)'}],
    onSave:o=>{const a=+o.amount;if(!(a>0))return 'أدخل مبلغًا صحيحًا';if(!o.date)return 'أدخل تاريخ التحصيل';
      if(o.from&&o.to&&o.to<o.from)return 'نهاية فترة الاستحقاق قبل بدايتها';
      {const kk=o.inst===''||o.inst==null?null:+o.inst,it=kk!=null?I[kk]:null;const q=it&&it.status!=='paid'?lessAsk(o,a,it.status==='partial'?it.due:it.amount):null;if(q)return q}
      if(attReq()&&!(o.files||[]).length)return 'المرفقات إلزامية: أرفق إيصال الحوالة أو صورة الشيك';
      if(apprMode('rent_pay')){if(!(o.files||[]).length)return 'المرفقات إلزامية: أرفق إيصال الحوالة أو صورة الشيك';
        const k0=o.inst===''||o.inst==null?null:+o.inst;
        apSubmit('rent_pay',pid,'دفعة إيجار — وحدة '+c.unit+' / '+c.tenant,a,{pid,cid,pay:{id:'i'+uid(),date:o.date,amount:a,from:o.from,to:o.to,method:o.method,note:o.note,sap:o.sap,inst:k0!=null&&I[k0]?I[k0].n:undefined}},o.files);return}
      const rno=S.db.settings.nextReceipt||1;S.db.settings.nextReceipt=rno+1;
      const id='i'+uid(),k=o.inst===''||o.inst==null?null:+o.inst;
      mutate(pid,p=>p.contracts.find(c=>c.id===cid).payments.push({id,date:o.date,amount:a,from:o.from,to:o.to,method:o.method,note:o.note,sap:o.sap,rno,inst:k!=null&&I[k]?I[k].n:undefined,files:o.files}));
      toast('تم تسجيل الدفعة — سند القبض رقم '+rno);setTimeout(()=>askReceipt(pid,cid,id),120)}});
  const sel=$('#ff_inst');
  if(sel)sel.onchange=()=>{const k=sel.value===''?-1:+sel.value;if(k<0)return;const pp=per(k);setDate('ff_from',pp.from);setDate('ff_to',pp.to);const d=dueOf(k);if(d!=='')$('#ff_amount').value=d};
  setTimeout(()=>$('#ff_amount')?.focus(),90);
}
const quickPay=payForm;
function rcChoose(gen){
  S.rc={gen};
  $('#frm').innerHTML=`<div class="dh"><h2>سند القبض</h2><button class="x" data-a="fclose" aria-label="إغلاق">✕</button></div><p style="padding:6px 4px">اختر طريقة إخراج السند:</p><div class="ft"><button class="btn p" data-a="rcPrint">طباعة السند</button><button class="btn" data-a="rcPdf">حفظ PDF</button><button class="btn" data-a="fclose">إغلاق</button></div>`;
  if(!$('#frm').open)$('#frm').showModal();
}
function askReceipt(pid,cid,payId,gen){
  S.rc={pid,cid,payId,gen};
  $('#frm').innerHTML=`<div class="dh"><h2>تم تسجيل الدفعة</h2><button class="x" data-a="fclose" aria-label="إغلاق">✕</button></div><p style="padding:6px 4px">هل تريد طباعة سند القبض الآن؟</p><div class="ft"><button class="btn p" data-a="rcPrint">طباعة سند القبض</button><button class="btn" data-a="rcPdf">حفظ PDF</button><button class="btn" data-a="fclose">لاحقًا</button></div>`;
  if(!$('#frm').open)$('#frm').showModal();
}
const CO={name:'شركة كثيب للتشغيل والصيانة',addr:'الرياض - حي القيروان - ص.ب 911 الرياض 11322',vat:'311175458400003',cr:'1010773989',phone:'+966 53 0900 930',mail:'info@kathib.com.sa'};
function hijriStr(isoD){
  const t=pd(isoD);if(t==null)return'';
  try{const o={};for(const x of new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'UTC'}).formatToParts(new Date(t)))o[x.type]=x.value;return o.day+' / '+o.month+' / '+String(o.year).replace(/\D/g,'')}catch{return''}
}
const nextRno=()=>{const n=S.db.settings.nextReceipt||1;S.db.settings.nextReceipt=n+1;return n};
const ensureRno=pm=>{if(!pm.rno&&!(S.cl&&S.cl.ro)){pm.rno=nextRno();persist()}};
function rcvDoc(pm,from,forTxt,how,pid,unit){const from0=from;
  from=String(from||'').trim();if(from&&!/^(السيد|السادة|السيدة|شركة|مؤسسة|المؤسسة|الشركة|مستشفى|المستشفى|مجموعة|بنك|هيئة|وزارة|جمعية|مكتب|معهد|مصنع|مركز|مدارس|مدرسة)/.test(from))from='السيد / '+from;
  const rno=pm.rno?String(pm.rno).padStart(5,'0'):'',g=String(pm.date||'').split('-'),gd=g.length===3?[g[2],g[1],g[0]]:['','',''];
  const hj=hijriStr(pm.date).split(' / ');
  const html=`<div class="rcv"><div class="rcv-in">
<div class="rc-lgs"><img src="assets/logo.svg" alt="كثيب"><h2>سـنـد قبض <small>Receipt Voucher</small></h2><img class="pl" src="${esc(projLogo(pid))}" alt=""></div>
<div class="rc-top">
<div class="rc-amt"><div class="bx"><b>${fm(pm.amount)}</b><span>ريال</span></div>${rno?`<div class="rno">سند رقم <bdi>${rno}</bdi></div>`:''}</div>
<div class="rc-logo"></div>
<div class="rc-dates"><div class="bx"><span>التاريخ</span><b class="dd"><i>${esc(hj[0]||'')}</i> / <i>${esc(hj[1]||'')}</i> / <i>${esc(hj[2]||'')}</i> هـ</b></div><div class="bx"><b class="dd"><i>${gd[0]}</i> / <i>${gd[1]}</i> / <i>${gd[2]}</i></b><span class="en">Date</span></div></div></div>
<div class="rl"><span class="lb">استلمت من</span><span class="ln hw">${esc(from)||''}</span><span class="en">Received from /</span></div>
<div class="rl"><span class="lb">مبلغ وقدره</span><span class="ln box hw">${esc(Fin.tafqeet(pm.amount))}</span><span class="en">The Sum of</span></div>
<div class="rl"><span class="lb">نقدًا / تحويل / شيك رقم</span><span class="ln hw">${how}</span><span class="en">cash/cheque</span><span class="lb">على بنك</span><span class="ln s"></span><span class="en">Bank</span><span class="lb">تاريخ</span><span class="ln s"></span><span class="en">Date</span></div>
<div class="rl"><span class="lb">وذلك مقابل</span><span class="ln hw">${esc(forTxt)}</span><span class="en">For</span></div>
<div class="rl"><span class="ln"></span></div>
<div class="rc-sign"><div><span>المدير <i>Manager</i></span><u></u></div><div><span>المحاسب <i>Accountant</i></span><u></u></div><div><span>المستلم <i>Receiver</i></span><u></u></div></div>
<div class="rc-foot"><div>المقر الرئيسي: ${esc(S.db.settings.operator||CO.name)}<br>${esc(CO.addr)}</div><div>رقم ضريبة القيمة المضافة:<br><bdi>${CO.vat}</bdi></div><div>س.ت: <bdi>${CO.cr}</bdi><br><bdi>${CO.phone}</bdi></div><div class="em"><bdi>${CO.mail}</bdi></div></div>
</div></div>`;
  return{html,name:fname('سند قبض',from0,funit(unit),rno)+'.pdf'};
}
function receiptDoc(pid,cid,payId){
  const p=P()[pid],c=p?.contracts.find(c=>c.id===cid),pm=c?.payments.find(x=>x.id===payId);if(!pm)return null;
  const r=calc(c,MODE(),TODAY),full=r.total!=null&&(+pm.amount)>=r.total-0.01;
  const forTxt=(full?'إيجار شقة ':'دفعة من إيجار شقة ')+(c.unit||'')+' مشروع '+(p.name||'');
  const m=pm.method||'نقدًا';
  return rcvDoc(pm,c.tenant,forTxt,esc(m)+(pm.note?' — '+esc(pm.note):''),pid,c.unit);
}
/* سندات قبض لبقية التطبيق: رسوم الخدمات والمياه، رسوم الإدارة، سداد الصيانة */
const rcHow=pm=>[(pm.method&&!/ترحيل/.test(pm.method))?pm.method:'',(pm.note&&!/حسب ملف الاستيراد|ترحيل/.test(pm.note))?pm.note:''].filter(Boolean).map(esc).join(' ');
const rcPre=(full,settle)=>full?'':settle?'متبقي ':'دفعة من ';
function svReceipt(id,qid){
  const x=svById(id),pm=x&&(x.pays||[]).find(z=>z.id===qid);if(!pm)return null;ensureRno(pm);
  const ps=[...(x.pays||[])].sort((a,b)=>String(a.date).localeCompare(String(b.date))),i=ps.findIndex(z=>z.id===qid),cum=r2(ps.slice(0,i+1).reduce((s,z)=>s+(+z.amount||0),0)),tot=+x.total||0,full=(+pm.amount)>=tot-0.01,rem=r2(tot-cum);
  const pr=(P()[x.pid]||{}).name||'',cx=mtCtx(x.pid,x.unit),from=pm.by==='tenant'?((cx.tenant||'المستأجر')+' نيابةً عن المالك '+(x.name||'')):(x.name||'');
  const forTxt=(full?'سداد ':rcPre(false,cum>=tot-0.01))+svLab(x)+(x.unit===SV_CO_UNIT?'':' شقة '+x.unit)+' مشروع '+pr;
  return rcvDoc(pm,from,forTxt,rcHow(pm),x.pid,x.unit===SV_CO_UNIT?'':x.unit);
}
function feeReceipt(pid,cid,payId){
  const p=P()[pid],c=p?.contracts.find(z=>z.id===cid);if(!c)return null;
  const L=(c.cfeePays||[]).some(z=>z.id===payId),arr=L?c.cfeePays:c.feePays,pm=(arr||[]).find(z=>z.id===payId);if(!pm)return null;ensureRno(pm);
  let f=null;try{f=Core.feeCalc(c,calc(c,MODE(),TODAY),TODAY)[L?'ls':'mg']}catch{}const tot=f?+f.total||0:0;
  const ps=[...arr].sort((a,b)=>String(a.date||'').localeCompare(String(b.date||''))),i=ps.findIndex(z=>z.id===payId),cum=r2(ps.slice(0,i+1).reduce((s,z)=>s+(+z.amount||0),0)),full=tot>0&&(+pm.amount)>=tot-0.01,rem=r2(tot-cum);
  const forTxt=rcPre(full,tot>0&&cum>=tot-0.01)+(L?'رسوم عقد الإيجار':'رسوم إدارة الأملاك')+' شقة '+(c.unit||'')+' بمشروع '+(p.name||'');
  return rcvDoc(pm,c.owner||c.tenant,forTxt,rcHow(pm),pid,c.unit);
}
function mtReceipt(id,qid){
  const x=mtById(id),pm=x&&(x.pays||[]).find(z=>z.id===qid);if(!pm)return null;ensureRno(pm);
  const ps=[...(x.pays||[])].sort((a,b)=>String(a.date).localeCompare(String(b.date))),i=ps.findIndex(z=>z.id===qid),cum=r2(ps.slice(0,i+1).reduce((s,z)=>s+(+z.amount||0),0)),tot=+mtCost(x)||0,full=tot>0&&(+pm.amount)>=tot-0.01,rem=r2(tot-cum);
  const pr=(P()[x.pid]||{}).name||'',cx=mtCtx(x.pid,x.unit);
  const forTxt=rcPre(full,tot>0&&cum>=tot-0.01)+'تكلفة '+mtKindL(x)+' طلب رقم '+x.no+' شقة '+x.unit+' بمشروع '+pr;
  return rcvDoc(pm,cx.tenant||'المستأجر',forTxt,rcHow(pm),x.pid,x.unit);
}

/* ---------- المستحقات والتدفقات النقدية ---------- */
const mEnd=m=>{const[y,mo]=m.split('-').map(Number);return iso(Date.UTC(y,mo,0))};
function dueList(all,D){
  D=D||S.due;const from=pd(D.from),to=pd(D.to),q=D.q.toLowerCase(),L=[];
  const inR=t=>(from==null||(t!=null&&t>=from))&&(to==null||(t!=null&&t<=to));
  for(const x of all){
    if(!MS(D.p,x.pid))continue;
    if(!AO(D.cs,c=>c==='active'?x.r.st==='ساري':c==='ended'?x.r.st==='منتهي':c==='future'?x.r.st==='لم يبدأ':true))continue;
    if(q&&!txt(x.c.unit,x.c.tenant,x.c.owner,x.pn).includes(q))continue;
    if(D.mode==='act'){
      for(const pm of x.c.payments||[]){const t=pd(pm.date);if(t==null&&(from!=null||to!=null))continue;if(inR(t))L.push({x,t,pm,amount:+pm.amount||0,paid:+pm.amount||0,due:0,note:pm.note,n:''})}
    }else{
      for(const i of x.r.inst){
        const ok=AO(D.s,z=>z==='late'?i.late:z==='open'?i.status!=='paid':z==='paid'?i.status==='paid':true);
        if(ok&&inR(i.date))L.push({x,i,t:i.date,amount:i.amount,paid:i.paid,due:i.status==='paid'?0:i.due,n:i.n+' / '+x.r.k})
      }
    }
  }
  L.sort((a,b)=>(a.t??9e15)-(b.t??9e15)||a.x.pn.localeCompare(b.x.pn,'ar')||String(a.x.c.unit).localeCompare(String(b.x.c.unit),'ar',{numeric:true}));return L;
}
const DS_LAB={late:'أقساط متأخرة',open:'كل غير المسدد',paid:'المسددة',all:'كل الأقساط'},DCS_LAB={'':'كل حالات العقد',active:'عقود سارية',ended:'عقود منتهية',future:'لم تبدأ'};
function dueModel(all,D){
  D=D||S.due;const L=dueList(all,D),act=D.mode==='act';
  const cols=act?[{h:'تاريخ التحصيل',k:'d'},{h:'المشروع',k:'t'},{h:'الوحدة',k:'t'},{h:'المالك',k:'t'},{h:'المستأجر',k:'t'},{h:'المبلغ',k:'n'},{h:'استحقاق من',k:'d'},{h:'استحقاق إلى',k:'d'},{h:'سند',k:'d'},{h:'ملاحظة',k:'t'}]
   :[{h:'الاستحقاق',k:'d'},{h:'المشروع',k:'t'},{h:'الوحدة',k:'t'},{h:'المالك',k:'t'},{h:'المستأجر',k:'t'},{h:'القسط',k:'d'},{h:'مبلغ القسط',k:'n'},{h:'المسدد',k:'n'},{h:'المتبقي',k:'n'},{h:'الحالة',k:'t'},{h:'',k:'ac'}];
  if(D.g==='tenant'&&!act){
    const tcols=[{h:'الاستحقاق',k:'d'},{h:'القسط',k:'d'},{h:'الحالة',k:'t'},{h:'مبلغ القسط',k:'n'},{h:'المسدد',k:'n'},{h:'المتبقي',k:'n'},{h:'',k:'ac'}];
    const GM=new Map();for(const o of L){const k=o.x.pid+'|'+o.x.c.id;let g=GM.get(k);if(!g){g={x:o.x,items:[],amount:0,paid:0,due:0,late:0,open:0};GM.set(k,g)}g.items.push(o);g.amount+=o.amount;g.paid+=o.paid;g.due+=o.due;if(o.i.late)g.late++;if(o.i.status!=='paid')g.open++}
    const arr=[...GM.values()].sort((p,q)=>String(p.x.c.tenant||'').localeCompare(String(q.x.c.tenant||''),'ar')||p.x.pn.localeCompare(q.x.pn,'ar')||String(p.x.c.unit).localeCompare(String(q.x.c.unit),'ar',{numeric:true}));
    const rows=[],lim=D.print?1e9:(D.lim||150);let shown=0,trunc=false;
    for(const g of arr){
      if(shown>=lim){trunc=true;break}
      const st=g.late?'متأخر ('+g.late+')':g.open?'مستحق ('+g.open+')':'مسدد';
      rows.push({cls:'grp'+(g.late?' late':''),span:3,hdr:1,ctx:[{h:'المستأجر',v:g.x.c.tenant||'—'},{h:'الوحدة',v:g.x.c.unit||'—'},{h:'المشروع',v:g.x.pn},{h:'المالك',v:g.x.c.owner||'—'}],cells:[`<b>${esc(g.x.c.tenant)||'—'}</b> — وحدة <bdi>${esc(g.x.c.unit)||'—'}</bdi> — ${esc(g.x.pn)} — المالك: ${esc(g.x.c.owner)||'—'} — <b>${st}</b>`,'<b>'+fm(g.amount)+'</b>','<b>'+fm(g.paid)+'</b>','<b>'+fm(g.due)+'</b>','']});
      for(const o of g.items){if(shown>=lim){trunc=true;break}
        rows.push({cls:o.i.late?'late':o.i.soon?'soon':'',attrs:open_(o.x),cells:[fd(o.t),o.n,chip(o.i),fm(o.amount),fm(o.paid),'<b>'+fm(o.due)+'</b>',o.i.status!=='paid'?`<button class="btn sm p" data-a="qpay" data-p="${esc(o.x.pid)}" data-c="${esc(o.x.c.id)}" data-v="${o.due}" data-n="${o.n}">دفعة</button>`+(o.i.late||o.i.soon?` <button class="btn sm" data-a="remind" data-p="${esc(o.x.pid)}" data-c="${esc(o.x.c.id)}" data-n="${o.n}">تذكير</button>`:''):'']});shown++}
    }
    const nl=sum(arr,g=>g.late);
    return{L,cols:tcols,rows,foot:['الإجمالي ('+arr.length+' مستأجرًا — '+L.length+' قسطًا'+(nl?' — '+nl+' متأخر':'')+')',fm(sum(L,o=>o.amount)),fm(sum(L,o=>o.paid)),fm(sum(L,o=>o.due)),''],footSpan:3,tenantGrp:1,truncated:trunc,
      title:'تقرير المستحقات',sub:(D.p?'المشروع: '+esc(pname(D.p))+' — ':'')+(MSV(D.cs).map(k=>DCS_LAB[k]).join('، ')||DCS_LAB[''])+' — '+(MSV(D.s).map(k=>DS_LAB[k]).join('، ')||DS_LAB.all)+' — مجمّعة حسب المستأجر والوحدة'+(D.from||D.to?' — الفترة: '+(D.from||'…')+' إلى '+(D.to||'…'):'')};
  }
  const gk=o=>o.t==null?'بلا تاريخ':D.g==='month'?iso(o.t).slice(0,7):D.g==='day'?iso(o.t):'';
  const rws=[],lim=D.print?1e9:(D.lim||150);let last=null,gi=null,shown=0;const G=[];
  const lineRow=o=>{const x=o.x,u=`<td></td>`;
    return act?{attrs:open_(x),cells:[o.t==null?'بلا تاريخ':fd(o.t),...pu(x),esc(x.c.owner)||'—',esc(x.c.tenant)||'—','<b>'+fm(o.amount)+'</b>',fs_(o.pm.from),fs_(o.pm.to),o.pm.rno?String(o.pm.rno).padStart(5,'0'):'—',esc(o.note)||'—']}
    :{cls:o.i.late?'late':o.i.soon?'soon':'',attrs:open_(x),cells:[fd(o.t),...pu(x),esc(x.c.owner)||'—',esc(x.c.tenant)||'—',o.n,fm(o.amount),fm(o.paid),'<b>'+fm(o.due)+'</b>',chip(o.i),o.i.status!=='paid'?`<button class="btn sm p" data-a="qpay" data-p="${esc(x.pid)}" data-c="${esc(x.c.id)}" data-v="${o.due}" data-n="${o.n}">دفعة</button>`+(o.i.late||o.i.soon?` <button class="btn sm" data-a="remind" data-p="${esc(x.pid)}" data-c="${esc(x.c.id)}" title="تذكير بالسداد عبر واتساب">تذكير</button>`:''):'']}};
  if(D.g!=='none'){for(const o of L){const k=gk(o);if(k!==last){gi={k,n:0,amount:0,paid:0,due:0};G.push(gi);last=k}gi.n++;gi.amount+=o.amount;gi.paid+=o.paid;gi.due+=o.due}
    let idx=-1;last=null;
    for(const o of L){if(shown>=lim)break;const k=gk(o);if(k!==last){idx++;const g=G[idx];last=k;
      rws.push({cls:'grp',span:5,cells:[`${D.g==='month'?'شهر':'يوم'} <bdi>${g.k}</bdi> — ${g.n} بندًا`,...(act?[fm(g.amount),'','','','']:['',fm(g.amount),fm(g.paid),fm(g.due),'',''])]})}
      rws.push(lineRow(o));shown++}
  }else for(const o of L){if(shown>=lim)break;rws.push(lineRow(o));shown++}
  const lab='الإجمالي ('+L.length+' بندًا)',foot=act?[lab,fm(sum(L,o=>o.amount)),'','','','']:[lab,'',fm(sum(L,o=>o.amount)),fm(sum(L,o=>o.paid)),fm(sum(L,o=>o.due)),'',''];
  const period=D.from||D.to?' — الفترة: '+(D.from||'…')+' إلى '+(D.to||'…'):'';
  return{L,cols,rows:rws,foot,footSpan:5,title:D===S.flow?(act?'تقرير التدفقات النقدية — المحصَّل فعليًا':'تقرير التدفقات النقدية — المتوقع'):'تقرير المستحقات',sub:(D.p?'المشروع: '+esc(pname(D.p))+' — ':'')+(MSV(D.cs).map(k=>DCS_LAB[k]).join('، ')||DCS_LAB[''])+(act?'':' — '+(MSV(D.s).map(k=>DS_LAB[k]).join('، ')||DS_LAB.all))+period,truncated:shown<L.length};
}
const selH=(id,arr,v)=>`<select id="${id}">${arr.map(([a,b])=>`<option value="${a}"${String(v)===String(a)?' selected':''}>${b}</option>`).join('')}</select>`;
const rangeBar=(sc,D,extra)=>`<div class="bar"><label>الشهر <input type="month" id="${sc}_m" value="${esc(D.m)}"></label>
<label>من ${dateField(sc+'_from',D.from)}</label><label>إلى ${dateField(sc+'_to',D.to)}</label>
${selH(sc+'_g',[...(sc==='due'?[['tenant','حسب المستأجر والوحدة']]:[]),['month','تجميع شهري'],['day','تجميع يومي'],['none','بدون تجميع']],D.g)}
<button class="btn" data-a="dueClear" data-d="${sc}">مسح التاريخ</button>${pbtn('list','dueCsv',0,`data-d="${sc}"`)}${extra||''}</div>`;
function dueTenantModel(m,D){
  const G=new Map();
  for(const o of m.L){const k=o.x.pid+'|'+o.x.c.id;let g=G.get(k);if(!g){g={x:o.x,late:[],all:[],amount:0,paid:0,due:0,open:0};G.set(k,g)}
    g.all.push(o);g.amount+=o.amount;g.paid+=o.paid;g.due+=o.due;if(o.i&&o.i.status!=='paid')g.open++;if(o.i&&o.i.late)g.late.push(o)}
  const arr=[...G.values()].sort((a,b)=>String(a.x.c.tenant||'').localeCompare(String(b.x.c.tenant||''),'ar')||a.x.pn.localeCompare(b.x.pn,'ar')||String(a.x.c.unit).localeCompare(String(b.x.c.unit),'ar',{numeric:true}));
  const cols=[{h:'المستأجر',k:'t',max:34},{h:'المشروع',k:'t'},{h:'الوحدة',k:'t'},{h:'المالك',k:'t',max:30},{h:'الحالة',k:'t'},{h:'تواريخ الاستحقاق',k:'t',max:44},{h:'مبلغ الأقساط',k:'n'},{h:'المسدد',k:'n'},{h:'المتبقي',k:'n'}];
  const dates=g=>(g.late.length?g.late:g.all).map(o=>'<bdi>'+iso(o.t)+'</bdi>').join('، ');
  const rows=arr.map(g=>{const n=g.late.length,st=n?'متأخر ('+n+')':g.open?'مستحق ('+g.open+')':'مسدد';
    return{cls:n?'late':'',cells:['<b>'+(esc(g.x.c.tenant)||'—')+'</b>',esc(g.x.pn),esc(g.x.c.unit)||'—',esc(g.x.c.owner)||'—',st,dates(g),fm(g.amount),fm(g.paid),'<b>'+fm(g.due)+'</b>']}});
  const nl=sum(arr,g=>g.late.length);
  return{cols,rows,foot:['الإجمالي ('+arr.length+' مستأجرًا — '+nl+' دفعة متأخرة)',fm(sum(arr,g=>g.amount)),fm(sum(arr,g=>g.paid)),fm(sum(arr,g=>g.due))],footSpan:6,
    sub:m.sub+' — الرقم بين القوسين في «الحالة» = عدد الدفعات المتأخرة'};
}
function vDues(all){
  const D=S.due;D.mode='exp';const m=dueModel(all,D),L=m.L,L0=MSV(D.s).length?dueModel(all,{...D,s:''}).L:L;S.pm=m.tenantGrp?m:{...m,...dueTenantModel(m,D)};
  return `<h1>المستحقات</h1><p class="sub">الأقساط المستحقة على المستأجرين حسب تاريخ الاستحقاق، مع المشروع والوحدة والمالك والمستأجر لكل سطر. زر «دفعة» يقيّد السداد ويطبع سند القبض.</p>
<div class="bar">${msel('due.p',PL(),'كل المشاريع')}${msel('due.cs',MSopts(DCS_LAB),'كل حالات العقد')}${msel('due.s',MSopts(DS_LAB).filter(o=>o[0]!=='all'),'كل الأقساط')}
<input type="search" id="due_q" placeholder="بحث: وحدة، مستأجر، مالك" value="${esc(D.q)}"></div>${rangeBar('due',D)}
<div class="kpis">${kpf('عدد الأقساط',L0.length,'due.s','',{i:'اضغط لعرض الكل'})}${kpf('إجمالي الأقساط',fm(sum(L0,o=>o.amount)),'due.s','',{on:false})}
${kpf('المسدد منها',fm(sum(L0,o=>o.paid)),'due.s','paid',{i:'الأقساط المسددة بالكامل'})}${kpf('المستحق غير المسدد',fm(sum(L0,o=>o.due)),'due.s','open',{cls:'l',i:'كل غير المسدد'})}</div>
${T(m.cols,m.rows,{foot:m.foot,footSpan:m.footSpan})}${m.truncated?`<div class="acts" style="margin-top:10px"><span class="sub">يُعرض ${m.rows.filter(r=>!(r.cls||'').includes('grp')).length} من ${m.L.length} بندًا (الإجماليات تشمل الكل)</span><button class="btn" data-a="moreRows" data-d="${D===S.flow?'fl':'du'}">عرض 200 إضافية</button><button class="btn" data-a="moreRows" data-d="${D===S.flow?'fl':'du'}" data-all="1">عرض الكل</button></div>`:''}`;
}
function flowSummary(all,D){
  const from=pd(D.from),to=pd(D.to),q=D.q.toLowerCase(),M={};
  const inR=t=>t!=null&&(from==null||t>=from)&&(to==null||t<=to);
  const key=t=>D.g==='day'?iso(t):iso(t).slice(0,7);
  const g_=k=>M[k]=M[k]||{k,exp:0,col:0};
  for(const x of all){
    if(!MS(D.p,x.pid))continue;
    if(!AO(D.cs,c=>c==='active'?x.r.st==='ساري':c==='ended'?x.r.st==='منتهي':c==='future'?x.r.st==='لم يبدأ':true))continue;
    if(q&&!txt(x.c.unit,x.c.tenant,x.c.owner,x.pn).includes(q))continue;
    for(const i of x.r.inst)if(inR(i.date))g_(key(i.date)).exp+=i.amount;
    for(const pm of x.c.payments||[]){const t=pd(pm.collected||pm.date);if(inR(t))g_(key(t)).col+=+pm.amount||0}
  }
  return Object.values(M).sort((a,b)=>a.k.localeCompare(b.k));
}
function vFlow(all){
  const D=S.flow;if(D.g==='none')D.g='month';
  const m=dueModel(all,D),act=D.mode==='act',FS=flowSummary(all,D);S.pm={...m};
  const tE=sum(FS,g=>g.exp),tC=sum(FS,g=>g.col);
  const sumRows=FS.filter(g=>D.neg!=='1'||g.col<g.exp).map(g=>({cells:['<b><bdi>'+g.k+'</bdi></b>',fm(g.exp),fm(g.col),fm(g.col-g.exp)]}));
  return `<h1>التدفقات النقدية</h1><p class="sub">المتوقع حسب تاريخ استحقاق الأقساط مقابل المحصَّل فعليًا حسب تاريخ التحصيل، لكل شهر أو يوم.</p>
<div class="bar">${msel('flow.p',PL(),'كل المشاريع')}${msel('flow.cs',MSopts(DCS_LAB),'كل حالات العقد')}
${selH('fl_mode',[['exp','تفاصيل المتوقع (الأقساط)'],['act','تفاصيل المحصَّل فعليًا (الدفعات)']],D.mode)}${act?'':msel('flow.s',MSopts(DS_LAB).filter(o=>o[0]!=='all'),'كل الأقساط')}
<input type="search" id="fl_q" placeholder="بحث: وحدة، مستأجر، مالك" value="${esc(D.q)}"></div>${rangeBar('fl',D)}
<div class="kpis">${kpf('المتوقع في الفترة',fm(tE),'flow.mode','exp',{raw:1,def:'exp',i:'عرض تفاصيل الأقساط'})}${kpf('المحصَّل فعليًا',fm(tC),'flow.mode','act',{raw:1,def:'exp',i:'عرض تفاصيل الدفعات'})}${kpf('الفرق',fm(tC-tE),'flow.neg','1',{raw:1,def:'',cls:tC<tE?'l':'',i:'الأشهر التي فيها عجز'})}</div>
<h3>ملخص الفترات</h3>${T([{h:D.g==='day'?'اليوم':'الشهر',k:'d'},{h:'المتوقع',k:'n'},{h:'المحصَّل فعليًا',k:'n'},{h:'الفرق',k:'n'}],sumRows,{foot:['الإجمالي',fm(tE),fm(tC),fm(tC-tE)]})}
<h3>${act?'تفاصيل المحصَّل فعليًا':'تفاصيل المتوقع'}</h3>${T(m.cols,m.rows,{foot:m.foot,footSpan:m.footSpan})}${m.truncated?`<div class="acts" style="margin-top:10px"><span class="sub">يُعرض ${m.rows.filter(r=>!(r.cls||'').includes('grp')).length} من ${m.L.length} بندًا (الإجماليات تشمل الكل)</span><button class="btn" data-a="moreRows" data-d="${D===S.flow?'fl':'du'}">عرض 200 إضافية</button><button class="btn" data-a="moreRows" data-d="${D===S.flow?'fl':'du'}" data-all="1">عرض الكل</button></div>`:''}`;
}

/* ---------- العقود المنتهية ---------- */
const EN_LAB={all:'كل المنتهية',pend:'بانتظار القرار',renewed:'مجددة',term:'انتهى الإيجار (خروج المستأجر)'};
function exitForm(pid,cid){
  const c=P()[pid]?.contracts.find(c=>c.id===cid);if(!c)return;
  const r=calc(c,MODE(),TODAY),early=r.st==='ساري'||r.st==='لم يبدأ';
  const RS=['اتفاق الطرفين على إنهاء العقد','انتهاء المدة وعدم الرغبة بالتجديد','رغبة المالك','رغبة المستأجر','إخلاء لعدم السداد','تأجير الوحدة لمستأجر آخر قبل انتهاء العقد','أخرى'];
  formDlg({title:(early?'إنهاء العقد — ':'انتهاء الإيجار — ')+esc(c.unit)+' / '+esc(c.tenant),save:early?'تأكيد إنهاء العقد':'تأكيد انتهاء الإيجار',
    vals:{date:early?iso(TODAY):(c.end||iso(TODAY)),rem:'keep',reason:'',note:'',files:c.exit?.files||[]},
    fields:[{k:'date',l:early?'تاريخ انتهاء العقد (يمكن أن يكون مستقبليًا)':'تاريخ خروج المستأجر',t:'date'},{k:'reason',l:'السبب',t:'select',opts:[['','—'],...RS.map(x=>[x,x])]},
      {k:'rem',l:'المبلغ المتبقي على المستأجر',t:'select',full:1,opts:[['keep','يبقى مستحقًا (يُحصَّل لاحقًا)'],['waive','يُسقط — تسوية بالاتفاق (يُعتبر إجمالي العقد = المسدد)']]},
      {k:'note',l:'ملاحظات',t:'area',full:1},{k:'files',l:'المرفقات (محضر الإنهاء، مخالصة، إخلاء…)',t:'files'}],
    onSave:o=>{if(!o.date)return 'أدخل تاريخ الانتهاء';if(c.start&&o.date<c.start)return 'تاريخ الانتهاء قبل بداية العقد';
      mutate(pid,p=>{p.contracts.find(x=>x.id===cid).exit={date:o.date,reason:o.reason,note:o.note,waive:o.rem==='waive',files:o.files}});
      toast(o.date>iso(TODAY)?'سينتهي العقد بتاريخ '+o.date:'انتهى العقد — الوحدة '+c.unit+' صارت متاحة للإيجار')}});
}
function endedList(all,noRem){
  const E=S.en,q=E.q.toLowerCase();
  return all.filter(x=>x.r.st==='منتهي'&&endState(x.pid,x.c)==='pend'&&(MS(E.p,x.pid))&&(noRem||E.r!=='1'||x.r.rem>0)&&(!q||txt(x.c.unit,x.c.tenant,x.c.owner,x.pn).includes(q))).map(x=>({...x,es:'pend'}))
    .sort((a,b)=>(pd(b.c.end)||0)-(pd(a.c.end)||0));
}
function vEnded(all){
  const E=S.en,L=endedList(all),eAll=endedList(all,1);
  const cols=[{h:'المشروع',k:'t'},{h:'الوحدة',k:'t'},{h:'المالك',k:'t'},{h:'المستأجر',k:'t'},{h:'بداية',k:'d'},{h:'نهاية',k:'d'},{h:'منذ (يوم)',k:'n'},{h:'المتبقي',k:'n'},{h:'الإجراء',k:'ac'}];
  const rws=L.map(x=>({attrs:open_(x),cells:[...pu(x),esc(x.c.owner)||'—',esc(x.c.tenant)||'—',fs_(x.c.start),fs_(x.c.end),Math.max(0,Math.round((TODAY-(pd(x.c.end)||TODAY))/DAY)),fm(x.r.rem>0?x.r.rem:0),endBtns(x)]}));
  const pc=cols.filter(c=>c.k!=='ac');
  S.pm={title:'قائمة العقود المنتهية',sub:'بانتظار قرار (تجديد أو إنهاء)'+(E.p?' — المشروع: '+esc(pname(E.p)):''),cols:pc,rows:rws.map(r=>({...r,cells:r.cells.slice(0,pc.length)})),foot:[L.length+' عقدًا','','','','','','',fm(sum(L,x=>x.r.rem>0?x.r.rem:0))]};
  return `<h1>العقود المنتهية</h1><p class="sub">هنا فقط العقود المنتهية التي لم يُتخذ فيها قرار. اضغط <b>تجديد</b> فيصبح لها عقد ساري جديد، أو <b>إنهاء</b> فتتحول الوحدة إلى «الشقق المتاحة». وبمجرد اتخاذ القرار يختفي العقد من هذه الصفحة ويُحفظ في «أرشيف» العقود.</p>
<div class="bar">${msel('en.p',PL(),'كل المشاريع')}<input type="search" id="en_q" placeholder="بحث: وحدة، مستأجر، مالك" value="${esc(E.q)}">${pbtn('list')}</div>
<div class="kpis">${kpf('منتهية بانتظار القرار',eAll.length,'en.r','',{raw:1,i:'اضغط لعرض الكل'})}${kpf('المتبقي عليها',fm(sum(eAll,x=>x.r.rem>0?x.r.rem:0)),'en.r','1',{raw:1,cls:'l',i:eAll.filter(x=>x.r.rem>0).length+' عقدًا عليها متبقٍ'})}</div>
${T(cols,rws,{foot:S.pm.foot.concat([''])})}`;
}

/* ---------- التجديدات ---------- */
const RW=[['all90','منتهية + تنتهي خلال 90 يومًا'],['ended','المنتهية فقط'],['u30','تنتهي خلال 30 يومًا'],['u60','تنتهي خلال 60 يومًا'],['u90','تنتهي خلال 90 يومًا'],['u180','تنتهي خلال 180 يومًا']];
function renList(all){
  const R=S.ren,w=R.win,days=w==='ended'?0:w==='all90'?90:+w.slice(1);
  return renewalsOpen(all,days).filter(x=>(w==='ended'?x.days<0:w[0]==='u'?x.days>=0:true)&&(MS(R.p,x.pid))&&(!R.q||txt(x.c.unit,x.c.tenant,x.c.owner,x.pn).includes(R.q.toLowerCase())));
}
function vRenew(all){
  const R=S.ren,list=renList(all);
  const cols=[...RCOLS,{h:'',k:'ac'}];
  const rws=list.map(x=>{const r=rRow(x);r.cls=x.days<0?'':'soon';r.cells.push(`<button class="btn sm p" data-a="renewQ" data-p="${esc(x.pid)}" data-c="${esc(x.c.id)}">تجديد</button>`);return r});
  S.pm={title:'تقرير التجديدات',sub:(R.p?'المشروع: '+esc(pname(R.p))+' — ':'')+RW.find(o=>o[0]===R.win)[1],cols,rows:rws};
  return `<h1>التجديدات</h1><p class="sub">العقود التي لم يُتخذ فيها قرار بعد (لا تجديد ولا إنهاء). بمجرد تجديد العقد أو إنهائه يختفي من هذه الصفحة. الأقدم انتهاءً ستجده أيضًا في «العقود المنتهية».</p>
<div class="bar">${msel('ren.p',PL(),'كل المشاريع')}
<select id="rw">${RW.map(([v,l])=>`<option value="${v}"${R.win===v?' selected':''}>${l}</option>`).join('')}</select>
<input type="search" id="rq" placeholder="بحث: وحدة، مستأجر، مالك" value="${esc(R.q)}">${pbtn('list')}</div>
${T(cols,rws)}`;
}

/* ---------- المشاريع والوحدات ---------- */
function endState(pid,c){
  if(c.exit)return'term';
  const e=pd(c.end),s=pd(c.start),k=normU(c.unit);
  if(k&&(P()[pid].contracts||[]).some(o=>o!==c&&normU(o.unit)===k&&((e!=null&&(pd(o.end)||0)>e)||(s!=null&&(pd(o.start)||0)>s))))return'renewed';
  return'pend';
}
const renewalsOpen=(all,win)=>renewals(all,TODAY,win).filter(x=>endState(x.pid,x.c)==='pend');
function unitInfo(p,u){
  const pid=Object.keys(P()).find(k=>P()[k]===p),k=normU(u.no),cs=(p.contracts||[]).filter(c=>normU(c.unit)===k).map(c=>({c,r:calc(c,MODE(),TODAY)}));
  const act=cs.find(o=>o.r.st==='ساري')||cs.find(o=>o.r.st==='لم يبدأ');
  const last=[...cs].sort((a,b)=>(pd(b.c.end)||0)-(pd(a.c.end)||0))[0];
  let st='avail';
  if(act)st='rented';else if(u.avail==='no')st='unavail';
  else if(last&&last.r.st==='منتهي'&&endState(pid,last.c)==='pend')st='pend';
  return{st,act,last};
}
function unitsSummary(){
  return Object.entries(P()).map(([pid,p])=>{let t=0,r=0,a=0,n=0,w=0;for(const u of p.units||[]){t++;const i=unitInfo(p,u).st;if(i==='rented')r++;else if(i==='avail')a++;else if(i==='pend')w++;else n++}return{pid,name:p.name,total:r+w+a,all:t,rented:r+w,avail:a,unavail:n,pend:w}}).sort((x,y)=>y.avail-x.avail||x.name.localeCompare(y.name,'ar'));
}
const AVST={avail:'متاحة للإيجار',rented:'مؤجرة',pend:'منتهية بانتظار القرار',unavail:'خارج الإيجار (مستلمة من المالك)',all:'كل الوحدات'};
function availList(A0){
  const A=A0||S.av,q=A.q.toLowerCase(),s=A.s||'avail',L=[];
  for(const[pid,p]of Object.entries(P())){if(!MS(A.p,pid))continue;
    for(const u of p.units||[]){const i=unitInfo(p,u);if(s!=='all'&&i.st!==s)continue;if(!AO(A.t,t=>nm(u.type)===nm(t)))continue;
      if(q&&!txt(u.no,u.owner,u.type,p.name,i.act?.c.tenant,i.last?.c.tenant).includes(q))continue;L.push({pid,p,u,i})}}
  return L.sort((a,b)=>a.p.name.localeCompare(b.p.name,'ar')||String(a.u.no).localeCompare(String(b.u.no),'ar',{numeric:true}));
}
function vAvail(){
  const A=S.av,s=A.s||'avail',L=availList(),sm=unitsSummary().filter(x=>MS(A.p,x.pid));
  const B=[{h:'المشروع',k:'t'},{h:'الوحدة',k:'t'},{h:'المالك',k:'t'}],bc=o=>['<b>'+esc(o.p.name)+'</b>','<b>'+esc(o.u.no)+'</b>',esc(o.u.owner)||'—'];
  const xo=o=>({pid:o.pid,pn:o.p.name,c:o.i.last?.c,r:o.i.last?.r});
  let cols,rws;
  if(s==='avail'){
    cols=[...B,{h:'النوع',k:'t'},{h:'المساحة',k:'t'},{h:'الغرف',k:'d'},{h:'الإيجار المطلوب',k:'n'},{h:'آخر مستأجر',k:'t'},{h:'انتهى العقد',k:'d'},{h:'شاغرة منذ',k:'d'},{h:'',k:'ac'}];
    rws=L.map(o=>{const l=o.i.last,e=l?pd(l.c.end):null,days=e!=null&&e<TODAY?Math.round((TODAY-e)/DAY):null,d=` data-p="${esc(o.pid)}" data-i="${esc(o.u.id)}"`;
      return{cells:[...bc(o),esc(o.u.type)||'—',esc(o.u.area)||'—',esc(o.u.rooms)||'—',o.u.askRent?fm(o.u.askRent):'—',l?esc(l.c.tenant)||'—':'لم تؤجَّر بعد',l?fs_(l.c.end):'—',days!=null?days+' يوم':'—',
        `<button class="btn sm p" data-a="rentUnit"${d}>تأجير</button> <button class="btn sm" data-a="editUnit2"${d}>تعديل</button> <button class="btn sm dng" data-a="unitOff"${d} title="الوحدة استلمها المالك أو لا يرغب بتأجيرها">إزالة</button>`]}});
  }else if(s==='rented'){
    cols=[...B,{h:'المستأجر',k:'t'},{h:'بداية',k:'d'},{h:'نهاية',k:'d'},{h:'إجمالي العقد',k:'n'},{h:'المتبقي',k:'n'},{h:'القسط القادم',k:'d'}];
    rws=L.map(o=>{const a=o.i.act;return{attrs:open_({pid:o.pid,c:a.c}),cells:[...bc(o),esc(a.c.tenant)||'—',fs_(a.c.start),fs_(a.c.end),fm(a.r.total),fm(a.r.rem>0?a.r.rem:0),a.r.next?fd(a.r.next.date):'—']}});
  }else if(s==='pend'){
    cols=[...B,{h:'آخر مستأجر',k:'t'},{h:'نهاية العقد',k:'d'},{h:'منذ (يوم)',k:'n'},{h:'المتبقي',k:'n'},{h:'الإجراء',k:'ac'}];
    rws=L.map(o=>{const x=xo(o),l=o.i.last;return{attrs:l?open_(x):'',cells:[...bc(o),esc(l.c.tenant)||'—',fs_(l.c.end),Math.max(0,Math.round((TODAY-(pd(l.c.end)||TODAY))/DAY)),fm(l.r.rem>0?l.r.rem:0),endBtns(x)]}});
  }else if(s==='unavail'){
    cols=[...B,{h:'النوع',k:'t'},{h:'السبب',k:'t'},{h:'تاريخ الإزالة',k:'d'},{h:'ملاحظات',k:'t'},{h:'',k:'ac'}];
    rws=L.map(o=>{const f=o.u.off||{},d=` data-p="${esc(o.pid)}" data-i="${esc(o.u.id)}"`;return{cells:[...bc(o),esc(o.u.type)||'—',esc(f.reason||o.u.availNote)||'—',f.date?fs_(f.date):'—',esc(f.note)||'—',
      `<button class="btn sm p" data-a="unitOn"${d}>إعادة للمتاحة</button> <button class="btn sm" data-a="editUnit2"${d}>تعديل</button>`]}});
  }else{
    const ST={rented:'مؤجرة',avail:'متاحة للإيجار',pend:'بانتظار القرار',unavail:'خارج الإيجار'};
    cols=[...B,{h:'النوع',k:'t'},{h:'الحالة',k:'t'},{h:'المستأجر الحالي',k:'t'},{h:'نهاية العقد',k:'d'}];
    rws=L.map(o=>({attrs:o.i.act?open_({pid:o.pid,c:o.i.act.c}):` data-a="projOpen" data-p="${esc(o.pid)}"`,cells:[...bc(o),esc(o.u.type)||'—',`<span class="ch ${o.i.st==='rented'?'ok':o.i.st==='avail'?'':'warn'}">${ST[o.i.st]}</span>`,o.i.act?esc(o.i.act.c.tenant)||'—':'—',o.i.act?fs_(o.i.act.c.end):'—']}));
  }
  const pc=cols.filter(c=>c.k!=='ac'),foot=['الإجمالي: '+L.length+' وحدة',...pc.slice(1).map(()=>'')];
  S.pm={title:'الوحدات — '+AVST[s],sub:(A.p?'المشروع: '+esc(pname(A.p)):'كل المشاريع')+' — الحالة: '+AVST[s],cols:pc,rows:rws.map(r=>({...r,cells:r.cells.slice(0,pc.length)})),foot,footSpan:0};
  const hint={avail:'الوحدة المتاحة لا عقد ساريًا أو قادمًا لها، وانتهى إيجارها رسميًا أو لم تؤجَّر بعد. «تأجير» يفتح عقدًا جديدًا مملوءًا ببيانات الوحدة، و«إزالة» لوحدة استلمها مالكها أو لا يرغب بتأجيرها فتختفي من القائمة (تجدها في «إجمالي الوحدات»).',rented:'الوحدات التي عليها عقد ساري أو قادم. انقر على الصف لفتح العقد.',pend:'وحدات انتهى عقدها ولم يُتخذ قرار: جدِّد العقد أو اضغط «إنهاء» لتتحول إلى المتاحة.',unavail:'وحدات أُزيلت من المتاحة (استلمها المالك أو لن تؤجَّر). «إعادة للمتاحة» تُرجعها عند طلب المالك.',all:'كل وحدات المشاريع بحالتها الحالية.'}[s];
  const kp=(k,l,n)=>`<button class="kp${s===k?' on':''}" data-a="avSt" data-s="${k}"><span>${l}</span><b>${n}</b></button>`;
  return `<h1>الشقق والوحدات</h1><p class="sub">${hint}</p>
<div class="bar">${msel('av.p',PL(),'كل المشاريع')}${msel('av.t',unitTypes().map(t=>[t,t]),'كل الأنواع')}<input type="search" id="av_q" placeholder="بحث: وحدة، مالك، نوع، مستأجر" value="${esc(A.q)}"><button class="btn p" data-a="availAdd">+ إضافة وحدة</button>${pbtn('list','availCsv')}</div>
<div class="kpis">${kp('avail','متاحة للإيجار',sum(sm,x=>x.avail))}${kp('rented','مؤجرة',sum(sm,x=>x.rented))}${kp('pend','منتهية بانتظار القرار',sum(sm,x=>x.pend))}${kp('all','إجمالي الوحدات',sum(sm,x=>x.total))}</div>
${T(cols,rws,{foot})}`;
}
const propsTabs=()=>`<div class="tabs"><button data-a="prTab" data-t="proj" class="${S.pr.tab!=='units'?'on':''}">المشاريع</button><button data-a="prTab" data-t="units" class="${S.pr.tab==='units'?'on':''}">الوحدات (بفلاتر)</button></div>`;
function vUnitsTab(){
  const F=S.pr,q=(F.uq||'').toLowerCase(),ST={rented:'مؤجرة',avail:'متاحة للإيجار',pend:'منتهية بانتظار القرار',unavail:'خارج الإيجار (مستلمة من المالك)'};
  const all=[];for(const[pid,p]of Object.entries(P()))for(const u of p.units||[])all.push({pid,p,u,i:unitInfo(p,u)});
  const owners=[...new Set(all.map(o=>o.u.owner).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ar')),types=[...new Set(all.map(o=>o.u.type).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ar'));
  const L=all.filter(o=>(MS(F.up,o.pid))&&AO(F.us,z=>o.i.st===z)&&AO(F.uo,z=>o.u.owner===z)&&AO(F.ut,z=>o.u.type===z)&&(!q||txt(o.u.no,o.u.owner,o.u.type,o.p.name,o.i.act?.c.tenant).includes(q)))
    .sort((a,b)=>a.p.name.localeCompare(b.p.name,'ar')||String(a.u.no).localeCompare(String(b.u.no),'ar',{numeric:true}));
  const cols=[{h:'المشروع',k:'t'},{h:'الوحدة',k:'t'},{h:'المالك',k:'t'},{h:'النوع',k:'t'},{h:'المساحة',k:'t'},{h:'الغرف',k:'d'},{h:'الإيجار المطلوب',k:'n'},{h:'الحالة',k:'t'},{h:'المستأجر الحالي',k:'t'},{h:'نهاية العقد',k:'d'},{h:'',k:'ac'}];
  const rws=L.map(o=>({attrs:` data-a="pfOpen" data-p="${esc(o.pid)}"`,cells:['<b>'+esc(o.p.name)+'</b>','<b>'+esc(o.u.no)+'</b>',esc(o.u.owner)||'—',esc(o.u.type)||'—',esc(o.u.area)||'—',esc(o.u.rooms)||'—',o.u.askRent?fm(o.u.askRent):'—',`<span class="ch ${o.i.st==='rented'?'ok':o.i.st==='avail'?'':'warn'}">${ST[o.i.st]}</span>`,o.i.act?esc(o.i.act.c.tenant)||'—':'—',o.i.act?fs_(o.i.act.c.end):'—',(S.cl&&S.cl.ro)?'':`<button class="btn sm" data-a="editUnit2" data-p="${esc(o.pid)}" data-i="${esc(o.u.id)}">تعديل</button>`+(o.i.st==='avail'?` <button class="btn sm p" data-a="rentUnit" data-p="${esc(o.pid)}" data-i="${esc(o.u.id)}">تأجير</button>`:'')]}));
  const pc=cols.filter(c=>c.k!=='ac');S.pm={title:'سجل الوحدات',sub:'عدد الوحدات: '+L.length,cols:pc,rows:rws.map(r=>({...r,cells:r.cells.slice(0,pc.length)})),foot:['الإجمالي: '+L.length,'','','','','','','','']};
  const o_=(v,arr)=>'<option value="">الكل</option>'+arr.map(x=>`<option${x===v?' selected':''}>${esc(x)}</option>`).join('');
  return `<h1>المشاريع والوحدات</h1><p class="sub">كل الوحدات المرفوعة بكل المشاريع مع فلاتر الحالة والمالك والنوع والمشروع.</p>${propsTabs()}
<div class="bar">${msel('pr.up',PL(),'كل المشاريع')}${msel('pr.us',Object.entries(ST),'كل الحالات')}${msel('pr.uo',owners.map(o=>[o,o]),'كل الملاك')}${msel('pr.ut',types.map(o=>[o,o]),'كل الأنواع')}
<input type="search" id="pu_q" placeholder="بحث: وحدة، مالك، مستأجر" value="${esc(F.uq||'')}">${pbtn('list')}<button class="btn" data-a="pu_clear">مسح الفلاتر</button></div>
<div class="kpis">${Object.entries(ST).map(([k,l])=>`<button class="kp${MSV(F.us).length===1&&MSV(F.us)[0]===k?' on':''}" data-a="puSt" data-s="${k}"><span>${l}</span><b>${all.filter(o=>(MS(F.up,o.pid))&&o.i.st===k).length}</b></button>`).join('')}<button class="kp${!MSV(F.us).length?' on':''}" data-a="puSt" data-s=""><span>الكل (المعروض ${L.length})</span><b>${all.filter(o=>MS(F.up,o.pid)).length}</b></button></div>${T(cols,rws,{foot:[...S.pm.foot,'']})}`;
}
function vProps(all){
  if(S.pr.tab==='units')return vUnitsTab();
  const q=S.pr.q.toLowerCase(),sm=Object.fromEntries(unitsSummary().map(x=>[x.pid,x]));
  const list=Object.entries(P()).filter(([,p])=>!q||txt(p.name,p.no,p.address,(p.units||[]).map(u=>u.no+' '+(u.owner||'')).join(' ')).includes(q)).sort((a,b)=>a[1].name.localeCompare(b[1].name,'ar')).map(([pid,p])=>{
    const rs=all.filter(x=>x.pid===pid),m=sm[pid];
    return{pid,p,units:m.total,occ:m.rented,av:m.avail,pd:m.pend,un:m.unavail,act:rs.filter(x=>x.r.st==='ساري').length,tot:sum(rs,x=>x.r.total||0),rem:sum(rs,x=>x.r.rem>0?x.r.rem:0),late:sum(rs,x=>x.r.late)}});
  const cols=[{h:'المشروع',k:'t'},{h:'رقم المشروع',k:'d'},{h:'الوحدات',k:'n'},{h:'مؤجرة',k:'n'},{h:'متاحة',k:'n'},{h:'بانتظار القرار',k:'n'},{h:'غير متاحة',k:'n'},{h:'الإشغال',k:'n'},{h:'عقود سارية',k:'n'},{h:'إجمالي العقود',k:'n'},{h:'المتبقي',k:'n'},{h:'المتأخر',k:'n'}];
  const rws=list.map(o=>({attrs:` data-a="pfOpen" data-p="${esc(o.pid)}"`,cells:['<b>'+esc(o.p.name)+'</b>'+(o.p.address?`<small>${esc(o.p.address)}</small>`:''),esc(o.p.no)||'—',avL({pid:o.pid},'all',o.units),avL({pid:o.pid},'rented',o.occ),avL({pid:o.pid},'avail','<b>'+o.av+'</b>'),avL({pid:o.pid},'pend',o.pd),avL({pid:o.pid},'unavail',o.un),o.units?Math.round(o.occ/o.units*100)+'%':'—',o.act,fm(o.tot),fm(o.rem),o.late?fm(o.late):'—']}));
  const foot=['الإجمالي ('+list.length+')','',sum(list,o=>o.units),sum(list,o=>o.occ),sum(list,o=>o.av),sum(list,o=>o.pd),sum(list,o=>o.un),'',sum(list,o=>o.act),fm(sum(list,o=>o.tot)),fm(sum(list,o=>o.rem)),fm(sum(list,o=>o.late))];
  S.pm={title:'تقرير المشاريع والوحدات',sub:'حالة الإشغال والوحدات المتاحة والتحصيل',cols,rows:rws,foot};
  return `<h1>المشاريع والوحدات</h1><p class="sub">سجل الأملاك: المشاريع ووحداتها وحالة الإشغال. تُضاف الوحدات تلقائيًا من العقود، ويمكنك إضافة وحدات متاحة يدويًا.</p>${propsTabs()}
<div class="bar"><button class="btn p" data-a="newProj">+ مشروع جديد</button><input type="search" id="pq" placeholder="بحث باسم المشروع أو رقم الوحدة أو المالك" value="${esc(S.pr.q)}">${pbtn('list')}</div>${T(cols,rws,{foot})}`;
}
function projUnits(pid,print){
  const p=P()[pid],us=[...(p.units||[])].sort((a,b)=>String(a.no).localeCompare(String(b.no),'ar',{numeric:true}));
  return T([{h:'الوحدة',k:'t'},{h:'المالك',k:'t'},{h:'النوع',k:'t'},{h:'المساحة',k:'t'},{h:'الغرف',k:'d'},{h:'الإيجار المطلوب',k:'n'},{h:'الحالة',k:'t'},{h:'المستأجر الحالي',k:'t'},{h:'نهاية العقد',k:'d'},{h:'',k:'ac'}],
    us.map(u=>{const i=unitInfo(p,u);return{cells:['<b>'+esc(u.no)+'</b>',esc(u.owner)||'—',esc(u.type)||'—',esc(u.area)||'—',esc(u.rooms)||'—',u.askRent?fm(u.askRent):'—',i.st==='rented'?'<span class="ch ok">مؤجرة</span>':i.st==='pend'?'<span class="ch warn">منتهية — بانتظار القرار</span>':i.st==='unavail'?'<span class="ch warn">غير متاحة</span>'+(u.availNote?`<small>${esc(u.availNote)}</small>`:''):'<span class="ch">متاحة للإيجار</span>',i.act?esc(i.act.c.tenant):'—',i.act?fs_(i.act.c.end):'—',`${i.st==='avail'?`<button class="btn sm p" data-a="rentUnit" data-p="${esc(pid)}" data-i="${esc(u.id)}">تأجير</button> `:''}<button class="btn sm" data-a="editUnit" data-i="${esc(u.id)}">تعديل</button> <button class="btn sm dng" data-a="delUnit" data-i="${esc(u.id)}">حذف</button>`]}}),{print});
}
function projDlg(pid){
  $('#stm').dataset.ou='';S.pj=pid;const p=P()[pid];if(!p){$('#stm').close();return}
  $('#stm').innerHTML=`<div class="dh"><div><h2>${esc(p.name)}</h2><p>${esc(p.address||'')} ${p.notes?'· '+esc(p.notes):''}</p></div><button class="x" data-a="sclose" aria-label="إغلاق">✕</button></div>
<div class="db"><div class="acts"><button class="btn p" data-a="newUnit">+ وحدة</button><button class="btn" data-a="editProj">تعديل المشروع</button><button class="btn" data-a="unitClean">تنظيف الوحدات</button>${pbtn('proj')}<button class="btn dng" data-a="delProj">حذف المشروع وكل عقوده</button></div>${projUnits(pid)}</div>`;
  if(!$('#stm').open)$('#stm').showModal();
}
function projForm(pid){
  const p=pid?P()[pid]:{};
  formDlg({title:pid?'تعديل المشروع':'مشروع جديد',vals:p,fields:[{k:'name',l:'اسم المشروع'},{k:'no',l:'رقم المشروع'},{k:'address',l:'الموقع / العنوان',full:1},{k:'notes',l:'ملاحظات',t:'area',full:1},{k:'code',l:'رمز المشروع (لترقيم التحاليل) — يُحدَّد تلقائيًا إن تُرك فارغًا',ph:'مثال: B129'},{k:'logo',l:'شعار المشروع',t:'img'},{k:'files',l:'المرفقات (صك، مخطط، رخصة…)',t:'files'}],
    onSave:o=>{if(!o.name)return 'أدخل اسم المشروع';
      if(Object.entries(P()).some(([k,q])=>k!==pid&&q.name===o.name))return 'يوجد مشروع بنفس الاسم';
      if(pid)mutate(pid,q=>Object.assign(q,{name:o.name,no:o.no,address:o.address,notes:o.notes,files:o.files,logo:o.logo||'',code:o.code||''}));
      else{const id='p'+uid();P()[id]={name:o.name,no:o.no,address:o.address,notes:o.notes,files:o.files,logo:o.logo||'',code:o.code||'',contracts:[],units:[]};persist();render()}
      if(pid&&$('#stm').open)projDlg(pid)}});
}
function unitForm(pid,uid_){
  const p=P()[pid],u=uid_?p.units.find(u=>u.id===uid_):{avail:'auto',...(S.uPre||{})};S.uPre=null;
  formDlg({title:uid_?'تعديل الوحدة':'وحدة جديدة',vals:u,fields:[{k:'no',l:'رقم الوحدة'},{k:'owner',l:'المالك'},{k:'type',l:'نوع الوحدة',t:'utype'},{k:'area',l:'المساحة'},{k:'rooms',l:'عدد الغرف'},{k:'askRent',l:'الإيجار المطلوب (سنويًا)',t:'number'},
    {k:'avail',l:'الإتاحة للإيجار',t:'select',opts:[['auto','تلقائي: متاحة إن لم يكن لها عقد ساري'],['no','غير متاحة (صيانة، محجوزة، مباعة…)']],def:'auto'},{k:'availNote',l:'سبب عدم الإتاحة'},{k:'notes',l:'ملاحظات',t:'area',full:1},{k:'files',l:'المرفقات (صك الوحدة، مخطط، صور…)',t:'files'}],
    onSave:o=>{if(!o.no)return 'أدخل رقم الوحدة';if(!numOk(o.askRent))return 'الإيجار المطلوب غير صحيح';
      if((p.units||[]).some(x=>x.id!==uid_&&normU(x.no)===normU(o.no)))return 'الوحدة موجودة مسبقًا';
      o.askRent=o.askRent===''?'':Number(o.askRent);
      mutate(pid,q=>{q.units=q.units||[];if(uid_)Object.assign(q.units.find(x=>x.id===uid_),o);else q.units.push({id:'u'+uid(),...o})});if($('#stm').open){const on=$('#stm').dataset.ou;if(on&&typeof ownUnitsDlg==='function')ownUnitsDlg(on);else projDlg(pid)}}});
}

/* ---------- الملاك ---------- */
function vOwners(all){
  const q=S.ow.q.toLowerCase(),list=ownerStatements(all).filter(o=>!q||txt(o.name).includes(q));
  const cols=[{h:'المالك',k:'t'},{h:'المشاريع',k:'t'},{h:'وحدات',k:'n'},{h:'عقود',k:'n'},{h:'إجمالي الإيجار',k:'n'},{h:'المحصَّل',k:'n'},{h:'المتبقي',k:'n'},{h:'المتأخر',k:'n'},{h:'رسوم الأملاك',k:'n'},{h:'صافي المحصَّل',k:'n'}];
  const rws=list.map(o=>({attrs:` data-a="ownOpen" data-n="${esc(o.name)}"`,cells:['<b>'+esc(o.name)+'</b>',esc(o.projects.join('، ')),o.units,o.contracts,fm(o.total),fm(o.paid),fm(o.rem),o.late?fm(o.late):'—',fm(o.fees),'<b>'+fm(o.net)+'</b>']}));
  const foot=['الإجمالي ('+list.length+' مالكًا)','','','',fm(sum(list,o=>o.total)),fm(sum(list,o=>o.paid)),fm(sum(list,o=>o.rem)),fm(sum(list,o=>o.late)),fm(sum(list,o=>o.fees)),fm(sum(list,o=>o.net))];
  S.pm={title:'تقرير الملاك',sub:'المحصَّل ورسوم الأملاك وصافي المحصَّل لكل مالك',cols,rows:rws,foot,footSpan:0};
  return `<h1>الملاك</h1><p class="sub">كشف حساب لكل مالك: المحصَّل من الإيجارات ناقصًا رسوم الأملاك. انقر على المالك لعرض الكشف وطباعته.</p>
<div class="bar"><input type="search" id="oq" placeholder="بحث باسم المالك" value="${esc(S.ow.q)}">${pbtn('list')}</div>${T(cols,rws,{foot})}`;
}
const ownerRows=name=>rowsI().filter(x=>(String(x.c.owner||'').trim()||'(بدون مالك)')===name).sort((a,b)=>a.pn.localeCompare(b.pn,'ar')||String(a.c.unit).localeCompare(String(b.c.unit),'ar',{numeric:true}));
function ownerBody(name,print){
  const all=ownerRows(name),o=ownerStatements(all)[0]||{total:0,paid:0,rem:0,late:0,fees:0,net:0};
  return `<div class="sum"><div><span>إجمالي الإيجار</span><b>${fm(o.total)}</b></div><div><span>المحصَّل</span><b>${fm(o.paid)}</b></div><div><span>المتبقي</span><b>${fm(o.rem)}</b></div><div><span>المتأخر</span><b>${fm(o.late)}</b></div><div><span>رسوم الأملاك</span><b>${fm(o.fees)}</b></div><div><span>صافي المحصَّل</span><b>${fm(o.net)}</b></div></div>
<h3>عقود المالك</h3>${T([{h:'المشروع',k:'t'},{h:'الوحدة',k:'t'},{h:'المستأجر',k:'t'},{h:'بداية الإيجار',k:'d'},{h:'نهاية الإيجار',k:'d'},{h:'الإجمالي',k:'n'},{h:'المسدد',k:'n'},{h:'المتبقي',k:'n'},{h:'الرسوم',k:'n'}],
  all.map(x=>({attrs:'',cells:[esc(x.pn),'<b>'+esc(x.c.unit)+'</b>',esc(x.c.tenant)||'—',fs_(x.c.start),fs_(x.c.end),fm(x.r.total),fm(x.r.paid),fm(x.r.rem),fm(x.c.fee)]})),{print,foot:['الإجمالي','','','','',fm(sum(all,x=>x.r.total||0)),fm(sum(all,x=>x.r.paid||0)),fm(sum(all,x=>x.r.rem>0?x.r.rem:0)),fm(sum(all,x=>+x.c.fee||0))],footSpan:0})}${typeof svOwnerSec==='function'?svOwnerSec(name,print):''}${typeof mtOwnerSec==='function'?mtOwnerSec(name,print):''}`;
}
function ownerDlg(name){
  S.on=name;
  $('#stm').innerHTML=`<div class="dh"><div><h2>${esc(name)}</h2><p>كشف حساب مالك</p></div><button class="x" data-a="sclose" aria-label="إغلاق">✕</button></div><div class="db"><div class="acts">${pbtn('owner',0,'xlsOwner')}</div>${ownerBody(name)}</div>`;
  if(!$('#stm').open)$('#stm').showModal();
}

/* ---------- الإعدادات ---------- */
function vSettings(){
  return `<h1>الإعدادات</h1><p class="sub">تُحفظ البيانات تلقائيًا بعد كل تعديل داخل التطبيق على هذا الجهاز.</p>
<div class="tabs">${[['g','عامة'],['d','البيانات والاستيراد'],['c','السحابة والمستخدمون']].map(([k,l])=>`<button class="btn sm${S.setTab===k?' p':''}" data-a="setTab" data-t="${k}">${l}</button>`).join('')}</div>
<div class="set" data-tab="${S.setTab}">
<div class="card" data-t="d"><h3>الاستيراد والتصدير (Excel)</h3><p>كل عمليات الاستيراد في مكان واحد. قبل أي استيراد تُؤخذ نسخة احتياطية تلقائيًا، وتظهر شاشة مراجعة قبل التطبيق.</p>
<div class="imps">
<div class="ib"><b>العقود</b><span>يقبل «قالب الاستيراد» الفارغ أو ورقة «ورقه المعالجة». التصدير بنفس التخطيط مع ورقة «الدفعات».</span><div class="row"><button class="btn p" data-a="imp">استيراد عقود من Excel</button><button class="btn" data-a="tpl">تنزيل قالب العقود الفارغ</button><button class="btn" data-a="expX">تصدير كل العقود (Excel)</button></div></div>
<div class="ib"><b>الرسوم والخدمات</b><span>وحدات وملاك ورسوم سنوية (الكهرباء، المياه، اتحاد الملاك…).</span><div class="row"><button class="btn p" data-a="svImp">استيراد وحدات وملاك ورسوم (Excel)</button><button class="btn" data-a="svTpl">تنزيل قالب الرسوم</button></div></div>
<div class="ib"><b>تصدير كل البيانات</b><span>ملف Excel واحد بأوراق منفصلة لكل قسم: العقود، الأقساط والمستحقات، الدفعات، العقود الخارجية، المشاريع والوحدات، الملاك، المستأجرون، الصيانة، الرسوم والخدمات.</span><div class="row"><button class="btn p" data-a="expAll">تصدير كل البيانات (Excel)</button></div></div>
<div class="ib"><b>حصر الوحدات والملاك</b><span>عدد الوحدات لكل مشروع ومالك، المباعة وغير المباعة.</span><div class="row"><button class="btn p" data-a="ivImp">استيراد حصر (Excel)</button></div></div>
</div></div>
<div class="card" data-t="g"><h3>طريقة احتساب العقود التي تزيد مدتها عن سنة</h3><div class="row"><label>قيمة الإيجار تمثل <select id="mode"><option value="total"${MODE()==='total'?' selected':''}>إجمالي قيمة العقد</option><option value="annual"${MODE()==='annual'?' selected':''}>إيجار سنة واحدة</option></select></label></div></div>
<div class="card" data-t="g"><h3>الإعدادات المالية</h3><div class="row"><label>ضريبة القيمة المضافة % <input type="number" id="set_vat" step="0.01" value="${esc(S.db.settings.vat)}" style="width:90px"></label><label>اسم المشغّل <input id="set_op" value="${esc(S.db.settings.operator)}" style="min-width:260px"></label></div></div>
<div class="card" data-t="d"><h3>النسخ الاحتياطي</h3><p>تؤخذ نسخة تلقائية كل 24 ساعة عند الحفظ، ونسخة قبل كل استيراد أو استعادة.</p>
<div class="row"><button class="btn p" data-a="bkNow">نسخة احتياطية الآن</button><button class="btn" data-a="bkList">استعادة من نسخة سابقة</button></div><p class="sub" style="margin-top:10px"><b>نسخة إضافية في مكان آخر:</b> اختر مجلدًا خارج الجهاز الحالي (OneDrive أو Google Drive أو فلاش) وتُنسخ إليه كل نسخة احتياطية تلقائيًا (آخر 45 نسخة)، لحمايتك من تلف الجهاز.</p><div class="row"><span id="bkxdir" class="ch">…</span><button class="btn" data-a="bkxSet">اختيار المجلد…</button><button class="btn" data-a="bkxClr">إيقاف</button></div><div id="bklist"></div></div>
<div class="card" data-t="g"><h3>أيقونة التطبيق (سطح المكتب وشريط المهام)</h3><p>الأيقونة الافتراضية هي شعار كثيب. يمكنك رفع صورة أخرى (PNG أو JPG، يفضَّل مربعة وبحجم 256 بكسل فأكثر). قد يحتاج ويندوز لبضع ثوانٍ أو لإعادة تحميل سطح المكتب (F5) ليُظهر الأيقونة الجديدة.</p>
<div class="row"><img id="iconprev" alt="" style="width:56px;height:56px;border:1px solid var(--line);border-radius:10px;object-fit:contain;background:#fff" src="assets/logo.svg"><button class="btn p" data-a="icoSet">رفع صورة الأيقونة…</button><button class="btn" data-a="icoReset">استعادة شعار كثيب</button></div></div>
${auditCard().replace('<div class="card">','<div class="card" data-t="d">')}
${typeof schedCard==='function'?schedCard():''}
<div class="card" data-t="g"><h3 data-noi18n>اللغة / Language</h3><div class="row"><select id="set_lang" data-noi18n><option value="ar"${window.LANG==='ar'?' selected':''}>العربية</option><option value="en"${window.LANG==='en'?' selected':''}>English</option></select></div></div>
<div class="card" data-t="d"><h3>تكرار الحفظ على القرص</h3><p>لتقليل مزامنة الملف (مثل OneDrive) يُكتب الملف على القرص مرة كل المدة المختارة بحد أقصى، ويُحفظ فورًا عند إغلاق التطبيق أو تصغيره أو الاستيراد والتحديث.</p><div class="row"><label>الحفظ كل <select id="set_save">${[[0,'فورًا بعد كل تعديل'],[1,'دقيقة'],[5,'5 دقائق (الافتراضي)'],[15,'15 دقيقة']].map(([v,l])=>`<option value="${v}"${(S.db.settings.saveEvery??5)==v?' selected':''}>${l}</option>`).join('')}</select></label></div></div>
<div class="card" data-t="g"><h3>إصدار التطبيق</h3><p>التاريخ المعتمد: <b class="num">${iso(TODAY)}</b></p><p>الإصدار الحالي: <b class="num">${esc(S.ver||'')}</b> — يتحقق التطبيق من التحديثات تلقائيًا عند التشغيل.</p><div class="row"><button class="btn" data-a="chkUpd">التحقق من التحديثات الآن</button></div></div>
<div class="card" data-t="c"><h3>قاعدة البيانات السحابية</h3><p class="sub">ربط التطبيق بقاعدة Supabase لمشاركة البيانات بين المستخدمين والأجهزة.</p><div class="row"><button class="btn p" data-a="clOpen">إعداد السحابة</button>${S.cl&&S.cl.on&&S.cl.role==='admin'?'<button class="btn" data-a="clUsers">إدارة المستخدمين</button>':''}</div></div>
<div class="card" data-t="d"><h3>موقع التخزين</h3><p class="num" id="dirp" style="direction:ltr;text-align:end">${esc(S.dir)}</p><div class="row"><button class="btn" data-a="openDir">فتح المجلد</button><button class="btn" data-a="chDir">تغيير المجلد (مثلًا OneDrive أو مجلد مشترك)</button></div></div>
</div>`;
}

/* ---------- الاستيراد ---------- */
function impStats(){
  const I=S.imp;if(!I)return'';const m=$('#imode').value;let hit=0;
  if(m==='merge'){hit=applyImp(P(),I,'merge').stats.updated}
  const uq=I.un?' عدد الوحدات المتاحة في الملف: '+I.un+' (تُضاف الوحدات غير الموجودة ولا تتكرر الموجودة).':'';
  if(!I.n)return 'الورقة المقروءة: «'+esc(I.sn)+'».'+uq;
  return uq+'الورقة المقروءة: «'+esc(I.sn)+'». عدد العقود: '+I.n+' في '+Object.keys(I.P).length+' مشاريع.'+(I.authN?' (ملف مُصدَّر من التطبيق: الدفعات بتواريخها ستُستعاد).':'')+(m==='merge'?' سيُحدَّث '+hit+' عقدًا مطابقًا وتُضاف '+(I.n-hit)+' عقدًا جديدًا. الدفعات المسجلة داخل التطبيق بتواريخها تبقى ولا تتكرر.':' ستُحذف عقود المشاريع الحالية ويُستبدل بها محتوى الملف.');
}
function openImp(){
  S.imp=null;
  $('#imp').innerHTML=`<div class="dh"><h2>استيراد من ملف Excel</h2><button class="x" data-a="iclose" aria-label="إغلاق">✕</button></div>
<div class="fg"><div class="full"><p style="margin:0 0 8px;color:var(--mut);font-size:13.5px">اختر ملفًا بنفس تنسيق ورقة «ورقه المعالجة» والعقود في الصفوف.</p><button class="btn" data-a="ipick">اختيار ملف…</button> <span id="iname"></span></div>
<label class="full">طريقة الاستيراد<select id="imode"><option value="merge">دمج: تحديث العقود المطابقة (الوحدة + المستأجر + البداية) وإضافة الجديد</option><option value="replace">استبدال كل بيانات العقود الحالية</option></select></label>
<div class="full" id="ipv" style="font-size:13.5px"></div></div>
<div class="ft"><button class="btn p" id="iapply" data-a="iapply" disabled>تطبيق الاستيراد</button><button class="btn" data-a="iclose">إلغاء</button></div>`;
  $('#imode').onchange=()=>{$('#ipv').innerHTML=impStats()};
  $('#imp').showModal();
}
async function pickImp(){
  const f=await native.openFile([{name:'Excel',extensions:['xlsx','xlsm','xls']}]);if(!f)return;
  try{S.imp=parseWb(XLSX,XLSX.read(f.bytes,{type:'array'}))}catch(x){S.imp=null;toast('تعذّرت قراءة الملف')}
  $('#iname').textContent=f.name;
  $('#ipv').innerHTML=S.imp&&(S.imp.n||S.imp.un)?impStats():'<span class="warnbox" style="display:block">لم أجد عقودًا في الملف. تأكد أن الأعمدة بنفس ترتيب ورقة المعالجة.</span>';
  $('#iapply').disabled=!(S.imp&&(S.imp.n||S.imp.un));
}
async function applyBtn(b){
  const mode=S.imp&&!S.imp.n?'merge':$('#imode').value;
  const run=async()=>{
    await flush();await native.backupPre('import');
    const{next,stats}=applyImp(P(),S.imp,mode);
    S.db.projects=next;S.imp=null;persist();$('#imp').close();render();
    toast('تم الاستيراد: '+(mode==='merge'?stats.updated+' محدَّث، '+stats.added+' جديد':stats.added+' عقدًا')+(stats.units?'، '+stats.units+' وحدة':''));
  };
  mode==='replace'?arm(b,run):run();
}

/* ---------- التصدير ---------- */
const csvq=s=>'"'+String(s??'').replace(/"/g,'""')+'"';
async function saveText(name,txt){const f=await native.saveFile(name,new TextEncoder().encode('﻿'+txt));if(f)toast('تم الحفظ')}
async function saveWb(name,wb){const b=XLSX.write(wb,{type:'array',bookType:'xlsx'});const f=await native.saveFile(name,new Uint8Array(b));if(f)toast('تم الحفظ')}
function contractsCsv(){
  const h=['المشروع','الوحدة','المالك','المستأجر','بداية الإيجار','نهاية الإيجار','إجمالي العقد','المسدد','المتبقي','الاستحقاق القادم','مبلغ القادم','المتأخر','الحالة'];
  const l=sorted(rowsI().filter(x=>passC(x))).map(({pn,c,r})=>[pn,c.unit,c.owner,c.tenant,c.start,c.end,r.total,r.paid,r.rem,r.next?iso(r.next.date):'',r.next?r.next.due:'',r.late,r.st].map(csvq).join(','));
  return[h.map(csvq).join(','),...l].join('\r\n');
}
function docFor(k){
  let html,name,title;
  if(k==='list'){if(S.view==='due'||S.view==='flow'){const D=S.view==='due'?S.due:S.flow;D.print=true;S.pm=dueModel(rowsI(),D);D.print=false}html=listDoc();title=S.pm.title;name=fname(plain(S.pm.title),iso(TODAY))+'.pdf'}
  else if(k==='contract'){const x=cur();if(!x)return;html=contractDoc(x);title='عقد '+x.c.unit;name=fname('عقد إيجار',x.c.tenant,funit(x.c.unit))+'.pdf'}
  else if(k==='owner'){html=docHtml({title:'كشف حساب مالك: '+esc(S.on),sub:'بتاريخ '+iso(TODAY),body:ownerBody(S.on,true)});title='كشف حساب مالك';name=fname('كشف حساب مالك',S.on)+'.pdf'}
  else if(k==='proj'){const p=P()[S.pj];html=docHtml({title:'وحدات مشروع: '+esc(p.name),sub:esc(p.address||''),land:true,pid:S.pj,body:projUnits(S.pj,true)});title='وحدات مشروع';name=fname('وحدات مشروع',p.name)+'.pdf'}
  return html?{html,name,title}:null;
}
function printDoc(k,pdf){const d=docFor(k);if(d)printArea(d.html,pdf?d.name:null,d.name)}

/* ---------- الأحداث ---------- */
const act={
  lang:()=>setLang(window.LANG==='en'?'ar':'en'),go:b=>go(b.dataset.v),jump:b=>J[b.dataset.j](),
  open:b=>openDet(b.dataset.p,b.dataset.c),close:()=>$('#det').close(),fclose:()=>$('#frm').close(),sclose:()=>$('#stm').close(),
  new:()=>contractForm(false),edit:()=>contractForm(true),
  renewC:()=>{const x=cur();if(x)renewForm(x.pid,x.c)},renewQ:b=>{const c=P()[b.dataset.p].contracts.find(c=>c.id===b.dataset.c);renewForm(b.dataset.p,c)},
  qpay:b=>payForm(b.dataset.p,b.dataset.c,b.dataset.v,b.dataset.n),
  rentUnit:b=>{const p=P()[b.dataset.p],u=p.units.find(u=>u.id===b.dataset.i);contractForm(false,{pid:b.dataset.p,unit:u.no,owner:u.owner,fee:'',rent:u.askRent||''})},
  editUnit2:b=>{S.pj=b.dataset.p;unitForm(b.dataset.p,b.dataset.i)},
  kpf:b=>{const k=b.dataset.k,v=b.dataset.v,cur=MSgp(k);if(b.dataset.raw==='1')MSsp(k,cur===v?b.dataset.def:v);else MSsp(k,v===''||(MSV(cur).length===1&&MSV(cur)[0]===v)?'':[v]);render()},
  msOpen:b=>{const w=b.closest('.ms'),was=w.classList.contains('open');document.querySelectorAll('.ms.open').forEach(x=>x.classList.remove('open'));if(!was){w.classList.add('open');S._ms=b.dataset.k;const i=w.querySelector('.mss');if(i)setTimeout(()=>i.focus(),30)}else S._ms=''},
  msClr:b=>{MSsp(b.dataset.k,'');S._ms=b.dataset.k;render()},
  cSt:b=>{S.f.s=b.dataset.s;render()},puSt:b=>{S.pr.us=b.dataset.s;render()},
  availProj:b=>{S.av={p:b.dataset.p,q:'',t:'',s:b.dataset.s||'avail'};go('avail')},avSt:b=>{S.av.s=b.dataset.s;render()},
  availCsv:()=>{const L=availList(),o=[['المشروع','الوحدة','المالك','النوع','المساحة','الغرف','الإيجار المطلوب'].map(csvq).join(','),...L.map(x=>[x.p.name,x.u.no,x.u.owner,x.u.type,x.u.area,x.u.rooms,x.u.askRent].map(csvq).join(','))];saveText(fname('الوحدات المتاحة',iso(TODAY))+'.csv',o.join('\r\n'))},
  print:b=>printDoc(b.dataset.k,false),pdf:b=>printDoc(b.dataset.k,true),pv:b=>{const d=docFor(b.dataset.k);if(d)docPv(d.html,d.title,d.name)},
  pmCsv:()=>pmCsvSave(),
  csv:()=>saveText(fname('عقود الإيجار',iso(TODAY))+'.csv',contractsCsv()),
  dueCsv:b=>{const D=b.dataset.d==='fl'?S.flow:S.due,act=D.mode==='act',L=dueList(rowsI(),D);
    const h=act?['التاريخ','المشروع','الوحدة','المالك','المستأجر','المبلغ','ملاحظة']:['الاستحقاق','المشروع','الوحدة','المالك','المستأجر','القسط','مبلغ القسط','المسدد','المتبقي'];
    const out=[h.map(csvq).join(','),...L.map(o=>(act?[o.t?iso(o.t):'',o.x.pn,o.x.c.unit,o.x.c.owner,o.x.c.tenant,o.amount,o.note]:[o.t?iso(o.t):'',o.x.pn,o.x.c.unit,o.x.c.owner,o.x.c.tenant,o.n,o.amount,o.paid,o.due]).map(csvq).join(','))];
    saveText(fname('التدفق النقدي',iso(TODAY))+'.csv',out.join('\r\n'))},
  moreRows:b=>{const D=b.dataset.d==='fl'?S.flow:S.due,sc=$('main').scrollTop;D.lim=b.dataset.all?1e9:(D.lim||150)+200;render();$('main').scrollTop=sc},
  dueClear:b=>{Object.assign(b.dataset.d==='fl'?S.flow:S.due,{from:'',to:'',m:''});render()},
  delC:b=>arm(b,()=>{const{pid,cid}=S.cur;$('#det').close();mutate(pid,p=>{p.contracts=p.contracts.filter(c=>c.id!==cid)})}),
  prTab:b=>{S.pr.tab=b.dataset.t;render()},pu_clear:()=>{Object.assign(S.pr,{up:'',us:'',uo:'',ut:'',uq:''});render()},
  endRenew:b=>{const x=P()[b.dataset.p]?.contracts.find(c=>c.id===b.dataset.c);if(x){S.cur={pid:b.dataset.p,cid:x.id};renewForm(b.dataset.p,x)}},
  endExit:b=>exitForm(b.dataset.p,b.dataset.c),
  endUndo:b=>{mutate(b.dataset.p,p=>{const c=p.contracts.find(c=>c.id===b.dataset.c);delete c.exit});if($('#det').open&&cur())fillDet();toast('أُلغي الإنهاء')},
  endCsv:()=>exportXlsx(S.pm?.title||'عقود منتهية',S.pm),
  addPay:b=>payForm(S.cur.pid,S.cur.cid,b.dataset.v),
  svRc:b=>{const i=b.dataset.i,q=b.dataset.q;rcChoose(()=>svReceipt(i,q))},feeRc:b=>{const pid=S.cur.pid,cid=S.cur.cid,id=b.dataset.i;rcChoose(()=>feeReceipt(pid,cid,id))},mtRc:b=>{const i=b.dataset.i,q=b.dataset.q;rcChoose(()=>mtReceipt(i,q))},
  rcOne:b=>{const pid=S.cur.pid,cid=S.cur.cid,id=b.dataset.i;rcChoose(()=>receiptDoc(pid,cid,id))},
  rcPrint:()=>{const r=S.rc.gen?S.rc.gen():receiptDoc(S.rc.pid,S.rc.cid,S.rc.payId);$('#frm').close();if(r)printArea(r.html,null,r.name)},
  rcPdf:()=>{const r=S.rc.gen?S.rc.gen():receiptDoc(S.rc.pid,S.rc.cid,S.rc.payId);$('#frm').close();if(r)printArea(r.html,r.name)},
  delPay:b=>arm(b,()=>mutate(S.cur.pid,pr=>{const c=pr.contracts.find(c=>c.id===S.cur.cid);c.payments=c.payments.filter(p=>p.id!==b.dataset.i)})),
  newProj:()=>projForm(null),projOpen:b=>projDlg(b.dataset.p),editProj:()=>projForm(S.pj),
  delProj:b=>arm(b,()=>{delete P()[S.pj];persist();$('#stm').close();render()}),
  newUnit:()=>unitForm(S.pj,null),editUnit:b=>unitForm(S.pj,b.dataset.i),
  delUnit:b=>arm(b,()=>{mutate(S.pj,p=>{p.units=p.units.filter(u=>u.id!==b.dataset.i)});projDlg(S.pj)}),
  ownOpen:b=>ownerDlg(b.dataset.n),
  xlsOwner:()=>{const all=ownerRows(S.on);
    const aoa=[['المشروع','الوحدة','المستأجر','بداية الإيجار','نهاية الإيجار','الإجمالي','المسدد','المتبقي','الرسوم'],...all.map(x=>[x.pn,x.c.unit,x.c.tenant,x.c.start,x.c.end,x.r.total,x.r.paid,x.r.rem,x.c.fee])];
    const wb=XLSX.utils.book_new(),ws=XLSX.utils.aoa_to_sheet(aoa);ws['!views']=[{rightToLeft:true}];XLSX.utils.book_append_sheet(wb,ws,'كشف الحساب');saveWb(fname('كشف حساب مالك',S.on,iso(TODAY))+'.xlsx',wb)},
  imp:openImp,iclose:()=>$('#imp').close(),ipick:pickImp,iapply:applyBtn,
  setTab:b=>{S.setTab=b.dataset.t;render()},
  expX:()=>saveWb(fname('تصدير عقود الإيجار',iso(TODAY))+'.xlsx',buildWorkbook(XLSX,P(),MODE(),TODAY)),
  tpl:async()=>{const f=await native.saveTemplate();if(f)toast('تم حفظ القالب')},
  bkxSet:async()=>{const d=await native.backupExtra('set');if(d){toast('سيُنسخ كل نسخ احتياطي أيضًا إلى: '+d);const e=$('#bkxdir');if(e)e.textContent=d}},
  bkxClr:async()=>{await native.backupExtra('clear');const e=$('#bkxdir');if(e)e.textContent='غير مفعّل';toast('أُوقفت النسخة الإضافية')},
  bkNow:async()=>{await flush();const f=await native.backupNow();toast(f?'تم إنشاء نسخة احتياطية':'لا توجد بيانات بعد')},
  bkList:async()=>{const l=await native.backups();$('#bklist').innerHTML=l.length?'<div class="tw it" style="margin-top:8px;max-height:260px"><table><tbody>'+l.map(b=>`<tr><td class="n">${esc(b.name)}</td><td class="n">${Math.round(b.size/1024)} KB</td><td class="ac"><button class="btn sm" data-a="restore" data-n="${esc(b.name)}">استعادة</button></td></tr>`).join('')+'</tbody></table></div>':'<p>لا توجد نسخ.</p>'},
  restore:b=>arm(b,async()=>{await flush();await native.backupPre('restore');try{const d=await native.readBackup(b.dataset.n);normalize(d);S.db=d;persist();auNote('استعادة نسخة احتياطية: '+b.dataset.n);persist();render();toast('تمت الاستعادة')}catch{toast('تعذّرت الاستعادة')}}),
  icoSet:async()=>{
    const f=await native.openFile([{name:'صور',extensions:['png','jpg','jpeg','ico','bmp','webp']}]);if(!f)return;
    try{
      const ext=f.name.split('.').pop().toLowerCase(),mime=ext==='ico'?'image/x-icon':ext==='jpg'?'image/jpeg':'image/'+ext;
      const bm=await createImageBitmap(new Blob([f.bytes],{type:mime}));
      const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.clearRect(0,0,256,256);
      const k=Math.min(256/bm.width,256/bm.height),w=bm.width*k,h=bm.height*k;g.drawImage(bm,(256-w)/2,(256-h)/2,w,h);
      const png=new Uint8Array(await new Promise(r=>c.toBlob(b=>b.arrayBuffer().then(r),'image/png')));
      const r=await native.setIcon(png);const u=await native.getIcon();if(u)$('#iconprev').src=u;
      toast(r.shortcuts?'تم تغيير الأيقونة واختصارات سطح المكتب':'تم تغيير أيقونة النافذة. تُحدَّث اختصارات سطح المكتب في النسخة المثبّتة');
    }catch(e){toast('تعذّر استخدام الصورة')}
  },
  icoReset:async()=>{await native.resetIcon();$('#iconprev').src='assets/logo.svg';toast('عادت أيقونة كثيب')},
  chkUpd:async()=>{const r=await native.checkUpdate();toast(r.dev?'التحديث التلقائي يعمل في النسخة المثبّتة فقط':r.err?'تعذّر التحقق: '+r.err:(r.v&&r.v!==S.ver?'يوجد إصدار جديد '+r.v+' وجارٍ تنزيله':'أنت على أحدث إصدار'))},
  openDir:()=>native.openDir(),
  chDir:async()=>{const d=await native.changeDir();if(!d)return;S.dir=d;const r=await native.load();if(r.data){normalize(r.data);S.db=r.data}else persist();render();toast('تم تغيير موقع التخزين')}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||!act[b.dataset.a])return;if(b.tagName==='TR'&&e.target.closest('button'))return;act[b.dataset.a](b)});
document.addEventListener('input',e=>{
  const id=e.target.id,v=e.target.value;
  if(id==='fq'){S.f.q=v;render()}else if(id==='en_q'){S.en.q=v;render()}else if(id==='pu_q'){S.pr.uq=v;render()}else if(id==='due_q'){S.due.q=v;render()}else if(id==='fl_q'){S.flow.q=v;render()}else if(id==='av_q'){S.av.q=v;render()}else if(id==='rq'){S.ren.q=v;render()}
  else if(id==='oq'){S.ow.q=v;render()}else if(id==='pq'){S.pr.q=v;render()}
});
document.addEventListener('change',e=>{
  const id=e.target.id,v=e.target.value;
  if(id==='fp'){S.f.p=v;render()}else if(id==='fs'){S.f.s=v;render()}
  else if(id==='due_p'){S.due.p=v;render()}else if(id==='due_s'){S.due.s=v;render()}else if(id==='due_cs'){S.due.cs=v;render()}else if(id==='due_mode'){S.due.mode=v;render()}else if(id==='due_g'){S.due.g=v;render()}
  else if(id==='due_from'){S.due.from=v;S.due.m='';render()}else if(id==='due_to'){S.due.to=v;S.due.m='';render()}
  else if(id==='due_m'){S.due.m=v;S.due.from=v?v+'-01':'';S.due.to=v?mEnd(v):'';render()}
  else if(id==='fl_p'){S.flow.p=v;render()}else if(id==='fl_s'){S.flow.s=v;render()}else if(id==='fl_cs'){S.flow.cs=v;render()}else if(id==='fl_mode'){S.flow.mode=v;render()}else if(id==='fl_g'){S.flow.g=v;render()}
  else if(id==='fl_from'){S.flow.from=v;S.flow.m='';render()}else if(id==='fl_to'){S.flow.to=v;S.flow.m='';render()}
  else if(id==='fl_m'){S.flow.m=v;S.flow.from=v?v+'-01':'';S.flow.to=v?mEnd(v):'';render()}
  else if(id==='av_p'){S.av.p=v;render()}else if(id==='av_t'){S.av.t=v;render()}else if(id==='pu_p'){S.pr.up=v;render()}else if(id==='pu_s'){S.pr.us=v;render()}else if(id==='pu_o'){S.pr.uo=v;render()}else if(id==='pu_t'){S.pr.ut=v;render()}else if(id==='en_p'){S.en.p=v;render()}
  else if(id==='set_lang'){setLang(v)}else if(id==='set_save'){S.db.settings.saveEvery=Number(v);persist();toast('تم حفظ الإعداد')}else if(id==='set_vat'){const n=Number(v);if(isFinite(n)&&n>=0&&n<=100){S.db.settings.vat=n;persist();toast('تم حفظ الإعداد')}}else if(id==='set_op'){S.db.settings.operator=v.trim();persist();toast('تم حفظ الإعداد')}
  else if(id==='rp'){S.ren.p=v;render()}else if(id==='rw'){S.ren.win=v;render()}
  else if(id==='mode'){S.db.settings.mode=v;persist();render();toast('تم حفظ الإعداد')}
});
function normalize(d){d.projects=d.projects||{};d.claims=Array.isArray(d.claims)?d.claims:[];if(typeof anFixLegacy==='function'){const _p=S.db;S.db=d;try{anFixLegacy(d)}catch(e){}S.db=_p}delete d.maint;d.mreq=Array.isArray(d.mreq)?d.mreq:[];d.svc=Array.isArray(d.svc)?d.svc:[];d.feeUnits=Array.isArray(d.feeUnits)?d.feeUnits:[];d.settings=d.settings||{mode:'total'};d.settings.vat=d.settings.vat??15;d.settings.nextReceipt=d.settings.nextReceipt||1;d.settings.operator=d.settings.operator||'شركة كثيب للتشغيل والصيانة';d.agreements=d.agreements||[];d.contacts=Array.isArray(d.contacts)?d.contacts:[];d.parties=d.parties||{owners:[],tenants:[]};d.parties.owners=d.parties.owners||[];d.parties.tenants=d.parties.tenants||[];d.analyses=d.analyses||[];d.quotes=Array.isArray(d.quotes)?d.quotes:[];d.pmp=Array.isArray(d.pmp)?d.pmp:[];d.stk=Array.isArray(d.stk)?d.stk:[];d.stkm=Array.isArray(d.stkm)?d.stkm:[];d.audit=Array.isArray(d.audit)?d.audit:[];d.docs=Array.isArray(d.docs)?d.docs:[];d.v=1;
  for(const p of Object.values(d.projects)){p.contracts=p.contracts||[];p.units=p.units||[];for(const u of p.units){const t=String(u.type||'').trim();if(t==='شقه')u.type='شقة';else if(t==='ستديو'||t==='استديو')u.type='استديو شقة'}for(const c of p.contracts){c.payments=c.payments||[];ensureUnit(p,c)}}return d}
native.onUpdate(d=>{
  const b=$('#upd');if(!b)return;
  if(d.t==='available'){b.hidden=false;b.textContent='جارٍ تنزيل التحديث '+d.v+'…'}
  else if(d.t==='progress'){b.hidden=false;b.textContent='تنزيل التحديث '+d.pct+'%'}
  else if(d.t==='error'){toast('تعذّر التحقق من التحديث: '+String(d.m).slice(0,120))}
  else if(d.t==='ready'){b.hidden=false;b.innerHTML='تحديث جاهز ('+d.v+') — <b>اضغط لإعادة التشغيل والتثبيت</b>';b.onclick=async()=>{await flush();native.installUpdate()}}
});
(async()=>{
  try{S.ver=await native.version()}catch{}
  try{const r=await native.load();S.dir=r.dir;
    if(r.data){S.db=normalize(r.data);if(r.recovered)toast('الملف الرئيسي تالف، استُعيدت آخر نسخة سليمة: '+r.recovered)}}
  catch(e){toast('تعذّر تحميل البيانات')}
  if(document.readyState!=='complete')await new Promise(r=>addEventListener('load',r,{once:true}));
  try{await clBoot()}catch(e){toast('تعذّر الاتصال بالسحابة: '+(e.message||e))}
  render();
  try{const u=await native.getIcon();if(u&&$('#iconprev'))$('#iconprev').src=u}catch{}
})();

/* ===== فلاتر متعددة الاختيار: الأحداث ===== */
document.addEventListener('change',e=>{
  const c=e.target;if(!c.classList||!c.classList.contains('msc'))return;
  const k=c.dataset.k,sc=c.closest('.msl')?.scrollTop||0,vals=[...document.querySelectorAll('.msc[data-k="'+k+'"]:checked')].map(i=>i.value);
  MSsp(k,vals.length?vals:'');S._ms=k;render();const nb=document.querySelector('.ms.open .msl');if(nb)nb.scrollTop=sc;
});
document.addEventListener('click',e=>{if(S._ms&&!e.target.closest('.ms')){S._ms='';document.querySelectorAll('.ms.open').forEach(x=>x.classList.remove('open'))}});
document.addEventListener('input',e=>{const i=e.target;if(!i.classList||!i.classList.contains('mss'))return;const q=i.value.trim().toLowerCase();i.closest('.msp').querySelectorAll('.msl label').forEach(l=>l.style.display=!q||smartHit(l.textContent,q)?'':'none')});

;(function(){const A=document.querySelector('.app');if(!A)return;
const set=m=>{A.classList.toggle('nosb',m===1);A.classList.toggle('mini',m===2);try{localStorage.setItem('kathib.sb',String(m))}catch{}};
const cur=()=>A.classList.contains('nosb')?1:A.classList.contains('mini')?2:0;
try{const m=+localStorage.getItem('kathib.sb')||0;if(m===1)A.classList.add('nosb');if(m===2)A.classList.add('mini')}catch{}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#sbtg'))set({0:2,2:1,1:0}[cur()])});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&(e.key==='b'||e.key==='B'||e.key==='ذ')){e.preventDefault();set({0:2,2:1,1:0}[cur()])}});
})();
