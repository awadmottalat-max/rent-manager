'use strict';
/* واجهة أخف: شريط عنوان رفيع · قائمة تصدير بأيقونات · أرقام مصغّرة · شريط «يحتاج انتباهك» في الرئيسية */
const U2_IC=[[/معاينة/,'eye'],[/طباعة/,'printer'],[/PDF/i,'file-down'],[/Excel/i,'table-2'],[/CSV/i,'sheet']];
const u2ic=t=>(U2_IC.find(([r])=>r.test(t))||[0,'download'])[1];
function uiCompact(v){
  if(S.view==='dash'||!v.firstElementChild)return;
  v.classList.remove('hq-open');
  /* 1) العنوان: الوصف الطويل يصير أيقونة ⓘ */
  const h=v.firstElementChild,sb=h&&h.nextElementSibling;
  if(h&&h.tagName==='H1'&&sb&&sb.tagName==='P'&&sb.classList.contains('sub')){
    sb.classList.add('hsub');
    h.insertAdjacentHTML('beforeend',`<button class="hq" data-a="hqToggle" title="${esc((sb.textContent||'').trim().slice(0,260))}" aria-label="عن هذه الشاشة">${luIco('info')}</button>`);
  }
  /* 2) دمج صف الأزرار في صف الفلاتر */
  const bars=[...v.children].filter(e=>e.classList&&e.classList.contains('bar'));
  const b1=bars.find(b=>!b.classList.contains('bar2')),b2=bars.find(b=>b.classList.contains('bar2'));
  const tgt=b1||b2;if(!tgt)return;
  if(b1&&b2&&b1.nextElementSibling===b2){[...b2.children].forEach(c=>b1.appendChild(c));b2.remove()}
  /* 3) قائمة التصدير */
  const xg=v.querySelector('.xgrp');if(!xg||xg.closest('.xmenu'))return;
  const px=v.querySelector('.pxo'),btns=[...xg.querySelectorAll('button')];
  btns.forEach(b=>{const t=b.textContent.trim();b.classList.add('xmi');b.innerHTML=luIco(u2ic(t))+'<span>'+esc(t)+'</span>'});
  const det=document.createElement('details');det.className='xmenu';
  det.innerHTML=`<summary class="btn" title="معاينة · طباعة · PDF · Excel · CSV">${luIco('download')}<span>تصدير</span>${luIco('chevron-down')}</summary><div class="xm"></div>`;
  const box=det.querySelector('.xm');btns.forEach(b=>box.appendChild(b));
  if(px){const hr=document.createElement('hr');box.appendChild(hr);box.appendChild(px)}
  const host=xg.closest('.bar')||tgt;xg.replaceWith(det);if(!host.contains(det))tgt.appendChild(det);
}
document.addEventListener('click',e=>{document.querySelectorAll('details.xmenu[open]').forEach(d=>{if(!d.contains(e.target)||e.target.closest('button.xmi'))d.removeAttribute('open')})},true);
Object.assign(act,{hqToggle:()=>{$('#view').classList.toggle('hq-open')}});

/* ---------- الرئيسية: يحتاج انتباهك الآن ---------- */
function homeAttention(all){
  const L=[],td=iso(TODAY);
  const add=(ic,n,lb,k,cls)=>{if(n>0)L.push(`<button class="att ${cls||''}" data-a="attGo" data-k="${k}" title="${esc(lb)}">${luIco(ic)}<b>${n}</b><span>${lb}</span></button>`)};
  try{
    add('calendar-clock',all.filter(x=>x.r.inst.some(i=>i.status!=='paid'&&i.date!=null&&iso(i.date)===td)).length,'أقساط اليوم','due','warn');
    add('bell-ring',all.filter(x=>x.r.late_n).length,'متأخرون','late','bad');
    if(typeof coModel==='function')add('phone',coModel(all).all.filter(o=>o.pst==='broken').length,'وعود منتهية','promise','bad');
    if(typeof renewalsOpen==='function')add('refresh-cw',renewalsOpen(all,30).filter(x=>x.days>=0).length,'تنتهي خلال 30 يومًا','renew','warn');
    if(typeof appPend==='function')add('badge-check',appPend('admin'),'موافقات','appr','info');
    add('wrench',MT().filter(m=>!['done','cancel'].includes(m.status)).length,'صيانة مفتوحة','maint','info');
    if(typeof stkLow==='function')add('package',stkLow().length,'يلزم شراؤه','stock','warn');
  }catch(e){}
  return `<section class="atts" aria-label="يحتاج انتباهك">${L.length?L.join(''):`<div class="att ok" style="cursor:default">${luIco('badge-check')}<span>لا شيء عاجل اليوم</span></div>`}</section>`;
}
Object.assign(act,{attGo:b=>{const k=b.dataset.k;
  if(k==='due'){Object.assign(S.due,{p:'',cs:'',mode:'exp',s:'open',from:iso(TODAY),to:iso(TODAY),m:'',g:'month',q:''});appOpen('rent');go('due')}
  else if(k==='late'){appOpen('rent');J.late()}
  else if(k==='promise'){appOpen('rent');S.co.f='broken';go('coll')}
  else if(k==='renew'){appOpen('rent');go('renew')}
  else if(k==='appr')appOpen('admin');else if(k==='maint')appOpen('maint');else if(k==='stock')appOpen('stock')}});
