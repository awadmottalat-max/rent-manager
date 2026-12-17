/* زر «تراجع» بعد أي حذف أو تعديل (10 ثوانٍ) + Ctrl+Z — يعتمد لقطات من بيانات التطبيق بعد كل حفظ */
'use strict';
(function(){
  const UN={ref:null,cur:null,stack:[],ui:0,mode:'',tm:0,toast:{t:'',at:0}};
  const snap=()=>{try{const{audit,...r}=S.db||{};return JSON.stringify(r)}catch{return null}};
  const sync=()=>{if(S.db&&S.db!==UN.ref){UN.ref=S.db;UN.cur=snap();UN.stack=[];hide()}};
  setInterval(sync,700);setTimeout(sync,0);
  ['click','keydown','change','submit'].forEach(ev=>document.addEventListener(ev,()=>{UN.ui=Date.now()},true));
  const tEl=document.getElementById('toast');
  if(tEl)new MutationObserver(()=>{const t=(tEl.textContent||'').trim();if(t)UN.toast={t,at:Date.now()}}).observe(tEl,{childList:true,characterData:true,subtree:true});

  const _p=persist;
  persist=function(){
    sync();
    const r=_p.apply(this,arguments);
    try{
      if(S.db!==UN.ref||(S.cl&&S.cl.ro))return r;
      const now=snap(),before=UN.cur;if(!now||now===before)return r;
      UN.cur=now;
      if(before&&Date.now()-UN.ui<4000){
        const mode=UN.mode;UN.mode='';
        setTimeout(()=>{const lb=Date.now()-UN.toast.at<1200?UN.toast.t:'';
          UN.stack.push({before,label:lb});if(UN.stack.length>10)UN.stack.shift();show(lb,mode)},160);
      }else UN.mode='';
    }catch{}
    return r;
  };

  function show(label,mode){
    let b=document.getElementById('undobar');
    if(!b){b=document.createElement('div');b.id='undobar';document.body.appendChild(b);
      b.addEventListener('click',e=>{if(e.target.closest('[data-un]'))undo();else if(e.target.closest('[data-x]'))hide()})}
    const redo=mode==='undo';
    b.innerHTML=`<span class="un-t">${redo?'↶ تم التراجع':'✓ تم'}${label&&!redo?' — '+esc(label.slice(0,70)):''}</span><button data-un type="button">${redo?'↷ إعادة':'↶ تراجع'}</button><button data-x type="button" aria-label="إغلاق">×</button>`;
    b.classList.add('on');clearTimeout(UN.tm);UN.tm=setTimeout(hide,10000);
  }
  function hide(){const b=document.getElementById('undobar');if(b)b.classList.remove('on');clearTimeout(UN.tm)}

  function undo(){
    hide();
    const e=UN.stack.pop();if(!e){toast('لا يوجد ما يُتراجع عنه');return}
    if(S.cl&&S.cl.ro){toast('لا تملك صلاحية التعديل');return}
    try{
      const aud=(S.db&&S.db.audit)||[];const nd=normalize(JSON.parse(e.before));nd.audit=aud;
      nd.audit.push({t:new Date().toISOString(),u:(S.cl&&S.cl.me&&S.cl.me.name)||'',a:'edit',k:'undo',d:'تراجع'+(e.label?' عن: '+e.label:'')});
      const wasLocked=S.db.settings&&S.db.settings.lockTo;
      S.db=nd;UN.ref=nd;UN.mode='undo';UN.ui=Date.now();
      if(wasLocked&&!nd.settings.lockTo)nd.settings.lockTo=wasLocked; /* لا يُفتح الإقفال بالتراجع */
      persist();render();toast('تم التراجع');
    }catch(err){toast('تعذّر التراجع')}
  }
  window.unLast=undo;window.unCount=()=>UN.stack.length;
  document.addEventListener('keydown',e=>{
    if(!((e.ctrlKey||e.metaKey)&&!e.shiftKey&&(e.key==='z'||e.key==='Z'||e.key==='ئ')))return;
    const t=e.target;if(/INPUT|TEXTAREA|SELECT/.test(t.tagName)||t.isContentEditable||document.querySelector('dialog[open]'))return;
    if(!UN.stack.length)return;e.preventDefault();undo();
  });
})();
