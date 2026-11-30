'use strict';
/* لمسات واقعية: شريط تمرير ظاهر، مؤشر «المزيد أسفل»، وزر العودة للأعلى */
(function(){
  const main=document.getElementById('main')||document.querySelector('main');if(!main)return;
  const hint=document.createElement('div');hint.id='moreHint';hint.setAttribute('aria-hidden','true');hint.innerHTML='<span>المزيد أسفل</span>';document.body.appendChild(hint);
  const top=document.createElement('button');top.id='toTop';top.type='button';top.title='للأعلى';top.setAttribute('aria-label','العودة للأعلى');top.innerHTML='↑';document.body.appendChild(top);
  top.addEventListener('click',()=>main.scrollTo({top:0,behavior:'smooth'}));
  hint.addEventListener('click',()=>main.scrollBy({top:Math.round(main.clientHeight*.85),behavior:'smooth'}));
  let raf=0;
  const upd=()=>{raf=0;const r=main.getBoundingClientRect(),more=main.scrollHeight-main.clientHeight-main.scrollTop>40,away=main.scrollTop>260;
    const L=r.left+'px',W=r.width+'px',B=(window.innerHeight-r.bottom)+'px';
    hint.style.left=L;hint.style.width=W;hint.style.bottom=B;hint.classList.toggle('on',more&&!document.querySelector('dialog[open]'));
    top.style.left=(r.left+16)+'px';top.style.bottom=(window.innerHeight-r.bottom+16)+'px';top.classList.toggle('on',away&&!document.querySelector('dialog[open]'))};
  const sched=()=>{if(!raf)raf=requestAnimationFrame(upd)};
  main.addEventListener('scroll',sched,{passive:true});window.addEventListener('resize',sched);
  new MutationObserver(sched).observe(main,{childList:true,subtree:true});
  setInterval(sched,1500);sched();
})();
