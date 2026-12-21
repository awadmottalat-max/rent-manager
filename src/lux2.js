'use strict';
/* جماليات: صور المشاريع وبطاقاتها، كشف مالك فاخر، انتقالات ناعمة */
/* ---------- صور المشاريع ---------- */
function pjImgPick(pid){
  const i=document.createElement('input');i.type='file';i.accept='image/*';
  i.onchange=()=>{const f=i.files[0];if(!f)return;const rd=new FileReader();
    rd.onload=()=>{const im=new Image();im.onload=()=>{
      const W=720,H=405,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),s=Math.max(W/im.width,H/im.height),w=im.width*s,h=im.height*s;
      x.drawImage(im,(W-w)/2,(H-h)/2,w,h);const p=P()[pid];if(!p)return;p.img=c.toDataURL('image/jpeg',.82);
      persist();render();if(S.pj===pid&&$('#stm').open)projDlg(pid);toast('تم حفظ صورة المشروع')};
      im.onerror=()=>toast('تعذّر قراءة الصورة');im.src=rd.result};rd.readAsDataURL(f)};
  i.click();
}
const pjOwner=()=>!(S.cl&&S.cl.on&&S.cl.role!=='admin');
Object.assign(act,{pjImg:b=>pjOwner()&&pjImgPick(b.dataset.p),pjImgDel:b=>{const p=P()[b.dataset.p];if(p){delete p.img;persist();render();if($('#stm').open)projDlg(b.dataset.p)}}});
const pjSorted=()=>ordSort('proj',Object.entries(P()).sort((a,b)=>String(a[1].name).localeCompare(String(b[1].name),'ar')),e=>e[0]);
function pjStrip(all){
  const sm=Object.fromEntries(unitsSummary().map(x=>[x.pid,x])),L=pjSorted();
  if(!L.length)return'';
  return`<section class="pjs">${L.map(([pid,p])=>{
    const m=sm[pid]||{total:0,rented:0,avail:0},rs=all.filter(x=>x.pid===pid),late=sum(rs,x=>x.r.late||0),occ=m.total?Math.round(100*m.rented/m.total):0;
    return`<div class="pjc"${ordAttr('proj',pid)}><div data-a="pfOpen" data-p="${esc(pid)}" class="pjph${p.img?' has':''}" style="cursor:pointer${p.img?`;background-image:url(${p.img})`:''}">${p.img?'':`<span class="pji">${luIco('building-2')}</span>`}<span class="pjbd" title="الإشغال = الوحدات المؤجرة ÷ إجمالي الوحدات">${occ}% إشغال</span>${S.cl&&S.cl.on&&S.cl.role!=='admin'?'':`<button class="pjcam" data-a="pjImg" data-p="${esc(pid)}" title="${p.img?'تغيير':'إضافة'} صورة المشروع" aria-label="صورة المشروع">${luIco('image')}</button>`}</div>
<button class="pjo" data-a="pfOpen" data-p="${esc(pid)}"><b>${esc(p.name)}</b><small>${esc(p.address||'')}</small><div class="pjbar"><i style="width:${occ}%"></i></div><div class="pjst"><span><em>${m.total}</em>وحدة</span><span><em>${m.rented}</em>مؤجرة</span><span><em>${m.avail}</em>متاحة</span>${m.pend?`<span class="pjw" title="عقود منتهية بانتظار قرار التجديد أو الإخلاء"><em>${m.pend}</em>بانتظار قرار</span>`:''}${m.unavail?`<span title="وحدات مستلمة من المالك"><em>${m.unavail}</em>خارج الإيجار</span>`:''}<span class="${late>0?'lt':''}"><em>${fm(late)}</em>متأخر</span></div></button></div>`}).join('')}</section>`;
}
{const _p=VF.props;VF.props=function(...a){const h=_p.apply(this,a);if(S.pr&&S.pr.tab==='units')return h;const i=h.indexOf('<div class="bar">');return i<0?h:h.slice(0,i)+pjStrip(a[0]||rows())+h.slice(i)}}
{const _d=window.projDlg;if(typeof _d==='function'){projDlg=function(pid){_d(pid);const p=P()[pid];const a=document.querySelector('#stm .db .acts');if(a&&p&&pjOwner()&&!a.querySelector('[data-a=pjImg]'))a.insertAdjacentHTML('beforeend',`<button class="btn" data-a="pjImg" data-p="${esc(pid)}">${luIco('image')} ${p.img?'تغيير الصورة':'صورة المشروع'}</button>${p.img?`<button class="btn" data-a="pjImgDel" data-p="${esc(pid)}">إزالة الصورة</button>`:''}`)}}}
/* ---------- كشف حساب المالك الفاخر ---------- */
function osDoc2(){
  const D=osData(),E=S.os,pid=D.pids[0],P0=P()[pid]||{};
  const k=(l,v,c)=>`<div class="osk ${c||''}"><span>${l}</span><b>${v}</b></div>`;
  const hero=`<div class="osb"><div class="osb-t"><small>كشف حساب مالك</small><h2>${esc(E.o)}</h2><p>شهر ${esc(E.m)} · ${esc(P0.name||'')}</p></div><div class="osb-k">${k('الإيجار المحصَّل',fm(D.sp))}${k('الاستقطاعات',fm(D.ded))}${k('صافي المالك',fm(D.net),'g')}${k('رسوم مستحقة عليه',fm(D.fr),D.fr>0?'l':'')}</div></div>`;
  const ch=(typeof chDonut==='function'&&(D.net>0||D.ded>0))?`<div class="osc">${chDonut('توزيع المحصَّل',[{l:'صافي المالك',v:Math.max(0,D.net),c:'#c9a96a'},{l:'الاستقطاعات',v:Math.max(0,D.ded),c:'#14234b'},{l:'صيانة على حسابه',v:Math.max(0,D.mc),c:'#8793aa'}],{fmt:fm})}</div>`:'';
  return docHtml({title:'كشف حساب المالك',sub:esc(E.o)+' — شهر '+E.m,body:hero+ch+osHtml(D,true),pid,cover:pxOn('cover')?coverHtml({title:'كشف حساب المالك',sub:esc(E.o)+' — شهر '+E.m,pid}):''});
}
if(typeof RPR==='object'&&RPR.ownstmt)RPR.ownstmt[1]=osDoc2;
/* ---------- انتقالات ناعمة بين الأقسام ---------- */
{const _g=go;let busy=false;go=function(v){
  const ok=document.startViewTransition&&!busy&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&!document.querySelector('dialog[open]')&&v!==S.view;
  if(!ok)return _g(v);
  busy=true;try{document.startViewTransition(()=>{_g(v)}).finished.catch(()=>{}).finally(()=>{busy=false})}catch{busy=false;_g(v)}}}
