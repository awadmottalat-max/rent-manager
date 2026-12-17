/* لمسات سحرية: الانتقال السريع (Ctrl+J) · المفضلة ⭐ · عدّاد الأرقام · احتفال عند السداد · مؤثرات قابلة للإيقاف */
'use strict';
(function(){
  const LS=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v}catch{return d}};
  const SS=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
  const fxOn=()=>LS('kth_fx','1')!=='0'&&!matchMedia('(prefers-reduced-motion:reduce)').matches;
  const nz=s=>String(s==null?'':s).toLowerCase().replace(/[ً-ٟـ]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').trim();
  const favs=()=>{try{const a=JSON.parse(LS('kth_fav','[]'));return Array.isArray(a)?a:[]}catch{return[]}};
  const recs=()=>{try{const a=JSON.parse(LS('kth_rec','[]'));return Array.isArray(a)?a:[]}catch{return[]}};
  const vname=k=>{const v=VIEWS.find(x=>x[0]===k);return v?v[1]:''};

  /* ---------- المفضلة + المشاهدة الأخيرة + عدّاد الأرقام بعد كل رسم ---------- */
  let lastKey='',busy=false;
  function post(){
    if(busy)return;busy=true;
    try{
      const v=document.getElementById('view'),k=S.view;if(!v||!k)return;
      const h=v.querySelector('h1');
      if(h&&!h.querySelector('.fav')&&VIEWS.some(x=>x[0]===k)){
        const b=document.createElement('button');b.className='fav';b.type='button';b.dataset.k=k;
        const on=favs().includes(k);b.textContent=on?'★':'☆';b.title=on?'إزالة من المفضلة':'إضافة إلى المفضلة';b.classList.toggle('on',on);h.appendChild(b);
      }
      if(k!==lastKey){
        lastKey=k;const r=recs().filter(x=>x!==k);r.unshift(k);SS('kth_rec',JSON.stringify(r.slice(0,8)));
        if(fxOn())countUp(v);
      }
    }finally{busy=false}
  }
  function countUp(root){
    const els=[...root.querySelectorAll('.kp b,.kpis b,.sum b')].slice(0,40);
    for(const el of els){
      if(el.children.length)continue;const t=el.textContent.trim();
      const m=/^(-?)(\d{1,3}(?:,\d{3})*|\d+)(?:\.(\d+))?$/.exec(t);if(!m)continue;
      const dec=m[3]?m[3].length:0,comma=t.includes(','),end=parseFloat(t.replace(/,/g,''));if(!isFinite(end)||Math.abs(end)<10)continue;
      const t0=performance.now(),D=650;
      const fmt=n=>{const s=Math.abs(n).toFixed(dec);let[a,b]=s.split('.');if(comma)a=a.replace(/\B(?=(\d{3})+(?!\d))/g,',');return(n<0?'-':'')+a+(b?'.'+b:'')};
      const step=now=>{const p=Math.min(1,(now-t0)/D),e=1-Math.pow(1-p,3);el.textContent=p>=1?t:fmt(end*e);if(p<1)requestAnimationFrame(step)};
      el.textContent=fmt(0);requestAnimationFrame(step);
    }
  }
  const view=document.getElementById('view');
  if(view){let tm;new MutationObserver(()=>{clearTimeout(tm);tm=setTimeout(post,30)}).observe(view,{childList:true})}
  document.addEventListener('click',e=>{
    const b=e.target.closest&&e.target.closest('.fav');if(!b)return;e.preventDefault();e.stopPropagation();
    const k=b.dataset.k,a=favs(),i=a.indexOf(k);if(i>=0)a.splice(i,1);else a.unshift(k);SS('kth_fav',JSON.stringify(a));
    b.classList.toggle('on',i<0);b.textContent=i<0?'★':'☆';b.title=i<0?'إزالة من المفضلة':'إضافة إلى المفضلة';
    toast(i<0?'أُضيفت «'+vname(k)+'» إلى المفضلة — تجدها أولًا في الانتقال السريع (Ctrl+J)':'أُزيلت من المفضلة');
    if(i<0)burst(e.clientX,e.clientY,18,true);
  },true);

  /* ---------- احتفال بسيط (قصاصات ذهبية وكحلية) ---------- */
  function burst(x,y,n,small){
    if(!fxOn())return;
    const c=document.createElement('canvas');c.className='fxc';c.width=innerWidth;c.height=innerHeight;document.body.appendChild(c);
    const g=c.getContext('2d'),cols=['#b8935a','#e9d9bb','#1d3470','#2f7d4f','#d9b66b'];
    if(x==null){x=innerWidth/2;y=innerHeight*.3}
    const P=Array.from({length:n||70},()=>({x,y,vx:(Math.random()-.5)*(small?7:13),vy:-(Math.random()*(small?6:11))-2,r:Math.random()*6.2,w:4+Math.random()*5,h:6+Math.random()*7,c:cols[Math.random()*cols.length|0],a:1}));
    const t0=performance.now();
    (function f(now){const t=now-t0;g.clearRect(0,0,c.width,c.height);
      for(const p of P){p.vy+=.38;p.x+=p.vx;p.y+=p.vy;p.vx*=.992;p.r+=.2;p.a=Math.max(0,1-t/1500);g.save();g.globalAlpha=p.a;g.translate(p.x,p.y);g.rotate(p.r);g.fillStyle=p.c;g.fillRect(-p.w/2,-p.h/2,p.w,p.h);g.restore()}
      if(t<1500)requestAnimationFrame(f);else c.remove()})(t0);
  }
  window.fxBurst=burst;
  const tEl=document.getElementById('toast');
  if(tEl)new MutationObserver(()=>{if(/^تم تسجيل (السداد|الدفعة|سداد)|^تم تسجيل الدفعة/.test(tEl.textContent||''))burst()}).observe(tEl,{childList:true,characterData:true,subtree:true});

  /* ---------- الانتقال السريع Ctrl+J ---------- */
  let box=null,sel=0,list=[];
  const COM=()=>{
    const A=[];const add=(t,s,fn,ic)=>A.push({t,s,fn,ic});
    if(typeof navOk==='function'){
      const Qs=[['عقد إيجار جديد','contracts',()=>contractForm(false),'file-text'],['مشروع جديد','props',()=>projForm(null),'building'],['مالك جديد','owners',()=>partyForm('owners',''),'user-round'],['مستأجر جديد','tenants',()=>partyForm('tenants',''),'contact-round'],['طلب صيانة','maint',()=>mtForm(),'wrench']];
      for(const q of Qs){try{if(navOk(q[1])&&!(S.cl&&S.cl.ro))add(q[0],'إجراء سريع',q[2],q[3])}catch{}}
    }
    add('تراجع عن آخر تغيير','إجراء',()=>{window.unLast&&unLast()},'undo-2');
    add('تغيير الهوية اللونية (كحلي ← زمردي ← رمادي)','إعداد',()=>{const o=['navy','emerald','slate'];skSet(o[(o.indexOf(skGet())+1)%3])},'palette');
    add('كثافة الجداول (مريحة / مضغوطة)','إعداد',()=>{dnSet(dnGet()==='compact'?'cozy':'compact')},'settings');
    add('تبديل المؤثرات (الاحتفال والعدّادات)','إعداد',()=>{SS('kth_fx',LS('kth_fx','1')==='0'?'1':'0');toast(LS('kth_fx','1')==='0'?'أُوقفت المؤثرات':'فُعّلت المؤثرات');if(LS('kth_fx','1')!=='0')burst()},'sparkles');
    add('تبديل الوضع الليلي','إعداد',()=>{const t=document.documentElement.dataset.theme==='dark'?'light':'dark';if(typeof thSet==='function')thSet(t)},'settings');
    add('تبديل اللغة (عربي / English)','إعداد',()=>{const b=document.getElementById('lg');b&&b.click()},'settings');
    return A;
  };
  function items(q){
    const fv=favs(),rc=recs(),out=[];
    let V=VIEWS.filter(v=>{try{return navOk(v[0])}catch{return false}}).map(v=>({k:v[0],t:v[1],s:fv.includes(v[0])?'★ مفضلة':'شاشة',fn:()=>go(v[0]),ic:(typeof VICO!=='undefined'&&VICO[v[0]])||'layout-dashboard',w:fv.includes(v[0])?0:rc.includes(v[0])?1:2}));
    const C=COM().map(c=>({...c,w:q?2:3}));
    let all=[...V,...C];
    if(q){const ts=nz(q).split(/\s+/).filter(Boolean);all=all.filter(x=>{const h=nz(x.t+' '+x.s);return ts.every(t=>h.includes(t))});all.sort((a,b)=>(nz(a.t).startsWith(nz(q))?0:1)-(nz(b.t).startsWith(nz(q))?0:1)||a.w-b.w)}
    else{all.sort((a,b)=>a.w-b.w||(a.w===1?rc.indexOf(a.k)-rc.indexOf(b.k):0))}
    return all.slice(0,40);
  }
  function paint(q){
    list=items(q);sel=0;const L=box.querySelector('.cmdl');
    L.innerHTML=list.length?list.map((x,i)=>`<button data-i="${i}" class="${i===0?'on':''}">${typeof ico==='function'?ico(x.ic):''}<span>${esc(x.t)}</span><small>${esc(x.s)}</small></button>`).join(''):'<p class="empty">لا نتائج</p>';
  }
  function open(){
    if(box){close();return}
    box=document.createElement('div');box.id='cmdk';
    box.innerHTML='<div class="cmdb"><input type="search" id="cmdq" placeholder="انتقل إلى أي شاشة أو نفّذ إجراءً… (Ctrl+J)" autocomplete="off"><div class="cmdl"></div><div class="cmdh">↑↓ للتنقل · Enter للفتح · Esc للإغلاق · ★ بجانب عنوان أي شاشة لتثبيتها في المفضلة</div></div>';
    document.body.appendChild(box);paint('');const q=box.querySelector('#cmdq');q.focus();
    q.addEventListener('input',()=>paint(q.value));
    const mv=d=>{const bs=[...box.querySelectorAll('.cmdl button')];if(!bs.length)return;bs[sel]&&bs[sel].classList.remove('on');sel=(sel+d+bs.length)%bs.length;bs[sel].classList.add('on');bs[sel].scrollIntoView({block:'nearest'})};
    q.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();mv(1)}else if(e.key==='ArrowUp'){e.preventDefault();mv(-1)}else if(e.key==='Enter'){e.preventDefault();run(sel)}else if(e.key==='Escape'){e.preventDefault();close()}});
    box.addEventListener('click',e=>{const b=e.target.closest('.cmdl button');if(b)run(+b.dataset.i);else if(e.target===box)close()});
  }
  function close(){if(box){box.remove();box=null}}
  function run(i){const x=list[i];close();if(x)setTimeout(()=>x.fn(),30)}
  document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&(e.key==='j'||e.key==='J'||e.key==='ت')){e.preventDefault();open()}});
  window.cmdOpen=open;
})();
