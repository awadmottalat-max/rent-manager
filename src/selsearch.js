'use strict';
/* قوائم منسدلة قابلة للبحث: أي قائمة (select) فيها 7 خيارات فأكثر تُفتح بنافذة فيها خانة بحث (تعمل في كل التطبيق ومنها النوافذ) */
(()=>{
const MIN=7,nzs=s=>String(s||'').toLowerCase().replace(/[ً-ْـ]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/\s+/g,' ').trim();
let pop=null,cur=null,act=-1;
const esc_=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function close(){if(pop){try{pop.hidePopover()}catch(e){}pop.remove();pop=null}if(cur){const s=cur;cur=null;try{s.focus({preventScroll:true})}catch(e){}}act=-1}
function items(sel){const out=[];for(const ch of sel.children){if(ch.tagName==='OPTGROUP'){out.push({g:ch.label});for(const o of ch.children)out.push({o})}else if(ch.tagName==='OPTION')out.push({o:ch})}return out}
function open(sel){
  close();cur=sel;const all=items(sel),r=sel.getBoundingClientRect();
  pop=document.createElement('div');pop.setAttribute('popover','manual');pop.className='sspop';pop.dir='rtl';
  const w=Math.max(r.width,260),vw=innerWidth,vh=innerHeight;let left=Math.min(Math.max(8,r.right-w),vw-w-8),below=vh-r.bottom,top=below>260?r.bottom+4:Math.max(8,r.top-Math.min(360,r.top-8)-4),mh=below>260?Math.min(360,below-12):Math.min(360,r.top-12);
  pop.style.cssText=`position:fixed;inset:auto;left:${left}px;top:${top}px;width:${w}px;max-height:${mh}px`;
  pop.innerHTML=`<input type="search" class="ssq" placeholder="ابحث في القائمة…" autocomplete="off"><div class="ssl"></div><div class="ssn">${all.filter(x=>x.o).length} خيار</div>`;
  (sel.closest("dialog")||document.body).appendChild(pop);pop.showPopover();
  const q=pop.querySelector('.ssq'),L=pop.querySelector('.ssl'),N=pop.querySelector('.ssn');
  const draw=()=>{const k=nzs(q.value);let n=0,html='',pg=null;
    for(const it of all){if(it.g!=null){pg=it.g;continue}const o=it.o,t=o.textContent;if(k&&!nzs(t).includes(k))continue;
      if(pg!=null){html+=`<div class="ssg">${esc_(pg)}</div>`;pg=null}
      html+=`<div class="sso${o.selected?' on':''}${o.disabled?' dis':''}" data-v="${esc_(o.value)}" data-i="${[...sel.options].indexOf(o)}">${esc_(t)||'&nbsp;'}</div>`;n++}
    L.innerHTML=html||'<div class="ssg">لا توجد نتائج مطابقة</div>';N.textContent=n+' من '+all.filter(x=>x.o).length+' خيار';act=n&&k?0:-1;mark();
    const on=L.querySelector('.on');if(on&&!k)on.scrollIntoView({block:'center'})};
  const mark=()=>{const a=[...L.querySelectorAll('.sso:not(.dis)')];a.forEach((e,i)=>e.classList.toggle('act',i===act));if(act>=0&&a[act])a[act].scrollIntoView({block:'nearest'})};
  const pick=el=>{if(!el||el.classList.contains('dis'))return;const i=+el.dataset.i;const s=sel;close();s.selectedIndex=i;s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}))};
  L.addEventListener('mousedown',e=>{e.preventDefault();pick(e.target.closest('.sso'))});
  q.addEventListener('input',draw);
  q.addEventListener('keydown',e=>{const a=[...L.querySelectorAll('.sso:not(.dis)')];
    if(e.key==='ArrowDown'){e.preventDefault();act=Math.min(a.length-1,act+1);mark()}else if(e.key==='ArrowUp'){e.preventDefault();act=Math.max(0,act-1);mark()}
    else if(e.key==='Enter'){e.preventDefault();pick(a[act>=0?act:0])}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}});
  draw();q.focus();
}
const ok=s=>s&&s.tagName==='SELECT'&&!s.multiple&&!s.disabled&&!s.dataset.nosearch&&s.options.length>=MIN&&!s.closest('.sspop');
document.addEventListener('mousedown',e=>{const s=e.target.closest&&e.target.closest('select');if(ok(s)&&e.button===0){e.preventDefault();open(s)}else if(pop&&!e.target.closest('.sspop'))close()},true);
document.addEventListener('keydown',e=>{const s=e.target;if(ok(s)&&(e.key==='Enter'||e.key===' '||e.key==='ArrowDown'&&e.altKey)){e.preventDefault();open(s)}},true);
addEventListener('resize',close);document.addEventListener('scroll',e=>{if(pop&&!e.target.closest?.('.sspop'))close()},true);
})();
