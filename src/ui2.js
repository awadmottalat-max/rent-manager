'use strict';
/* زر «ملف الوحدة» داخل جداول الوحدات */
function uiLinks(v){
  for(const t of v.querySelectorAll('table')){
    const ths=[...t.querySelectorAll('thead th')],ix=ths.findIndex(h=>h.textContent.trim()==='الوحدة');if(ix<0)continue;
    for(const tr of t.querySelectorAll('tbody tr[data-p][data-c]')){
      const td=tr.children[ix];if(!td||td.querySelector('.ulk'))continue;
      const p=P()[tr.dataset.p],c=p&&(p.contracts||[]).find(c=>c.id===tr.dataset.c);if(!c||!c.unit)continue;
      td.insertAdjacentHTML('beforeend',`<button class="ulk" data-a="unitFile" data-p="${esc(tr.dataset.p)}" data-u="${esc(c.unit)}" title="ملف الوحدة" aria-label="ملف الوحدة">${luIco('door-open')}</button>`);
    }
  }
}
