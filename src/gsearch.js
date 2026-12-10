/* بحث شامل في أعلى التطبيق: عقود، وحدات، ملاك، مستأجرون، رسوم، صيانة */
'use strict';
(function(){
  const gs=document.getElementById('gs');if(!gs)return;
  const box=document.createElement('div');box.id='gsr';box.hidden=true;gs.parentElement.appendChild(box);
  const nz=s=>String(s==null?'':s).toLowerCase().replace(/[ً-ٟـ]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').trim();
  const has=(q,...f)=>smartHit(f.join(' '),q);
  function find(raw){
    const q=nz(raw);if(!q)return[];const G=[],GV={'الأشخاص (مالك / مستأجر)':'contracts','العقود':'contracts','الملاك':'owners','المستأجرون':'tenants','وحدات بلا عقود':'props','الرسوم والخدمات والمياه':'svc','رسوم المياه':'wat','الصيانة والنظافة':'maint','عروض الأسعار':'quote','المخزون':'stk','الصيانة الدورية':'pmplan','سندات القبض':'contracts'},push=(t,a)=>{if(a.length&&navOk(GV[t]||t))G.push([t,a])},lim=a=>a.slice(0,7);
    const R=rows(),c=R.filter(x=>has(q,x.c.unit,x.c.tenant,x.c.owner,x.pn)).map(x=>({l:'وحدة '+x.c.unit+' — '+(x.c.tenant||'بدون مستأجر'),s:x.pn+(x.ext?' · عقد خارجي':'')+' · '+x.r.st,a:'data-a="open" data-p="'+esc(x.pid)+'" data-c="'+esc(x.c.id)+'"'}));
    push('العقود',lim(c));
    const pe=peopleFindAll(raw,8).map(o=>({l:o.name,s:pSub(o),a:'data-a="personOpen" data-n="'+esc(o.name)+'"'}));
    if(pe.length&&navOk('contracts'))G.unshift(['الأشخاص (مالك / مستأجر)',pe]);
    const un=[];for(const[pid,p]of Object.entries(P()))for(const u of p.units||[])if(has(q,u.no,u.owner)&&!R.some(x=>x.pid===pid&&String(x.c.unit)===String(u.no)&&has(q,x.c.unit)))un.push({l:'وحدة '+u.no,s:p.name+' · '+(u.owner||'بدون مالك')+' · غير مؤجرة',a:'data-a="go" data-v="props"'});
    push('وحدات بلا عقود',lim(un));
    push('الرسوم والخدمات والمياه',lim((S.db.svc||[]).filter(x=>has(q,x.unit,x.name,x.type,x.no,x.year)).map(x=>({l:'وحدة '+x.unit+' — '+(x.type||'رسم'),s:((P()[x.pid]||{}).name||'')+' · '+(x.year||''),a:'data-a="svOpen" data-i="'+esc(x.id)+'"'}))));
    push('الصيانة والنظافة',lim((S.db.mreq||[]).filter(x=>has(q,x.unit,x.cat,x.no,x.vendor,x.owner,x.tenant,x.desc)).map(x=>({l:'وحدة '+x.unit+' — '+(x.cat||'طلب'),s:((P()[x.pid]||{}).name||'')+' · '+(MT_STL[x.status]||''),a:'data-a="mtOpen" data-i="'+esc(x.id)+'"'}))));
    const sc=typeof scopeSet==='function'?scopeSet():null,pk=pid=>!sc||sc.has(pid);
    if(navOk('quote'))push('عروض الأسعار',lim((S.db.quotes||[]).filter(x=>pk(x.pid)&&has(q,x.no,x.unit,x.name,(P()[x.pid]||{}).name)).map(x=>({l:'عرض '+x.no+' — '+(x.name||''),s:((P()[x.pid]||{}).name||'')+' · وحدة '+x.unit,a:'data-a="qtEdit" data-i="'+esc(x.id)+'"'}))));
    if(navOk('stk'))push('المخزون',lim((S.db.stk||[]).filter(x=>pk(x.pid)&&has(q,x.name,x.cat,x.vendor)).map(x=>({l:x.name,s:((P()[x.pid]||{}).name||'')+' · '+(x.cat||'')+(x.vendor?' · '+x.vendor:''),a:'data-a="stkHist" data-i="'+esc(x.id)+'"'}))));
    if(navOk('pmplan'))push('الصيانة الدورية',lim((S.db.pmp||[]).filter(x=>pk(x.pid)&&has(q,x.name,x.place,x.vendor)).map(x=>({l:x.name,s:((P()[x.pid]||{}).name||'')+(x.place?' · '+x.place:''),a:'data-a="pmEdit" data-i="'+esc(x.id)+'"'}))));
    const rc=[];for(const x of R){for(const p of x.c.payments||[])if(p.rno&&has(q,p.rno)&&String(q).length>=3)rc.push({l:'سند قبض '+p.rno+' — '+fm(p.amount),s:'وحدة '+x.c.unit+' · '+(x.c.tenant||'')+' · '+x.pn,a:'data-a="open" data-p="'+esc(x.pid)+'" data-c="'+esc(x.c.id)+'"'})}
    for(const x of S.db.svc||[])for(const p of x.pays||[])if(p.rno&&has(q,p.rno)&&String(q).length>=3)rc.push({l:'سند قبض '+p.rno+' — '+fm(p.amount),s:'وحدة '+x.unit+' · '+(x.type||'رسم')+' · '+((P()[x.pid]||{}).name||''),a:'data-a="svOpen" data-i="'+esc(x.id)+'"'});
    push('سندات القبض',lim(rc));
    return G;
  }
  function show(){
    const v=gs.value.trim();if(!v){box.hidden=true;return}
    const G=find(v);
    box.innerHTML=G.length?G.map(([t,a])=>'<h6>'+t+'</h6>'+a.map(i=>'<button '+i.a+'><b>'+esc(i.l)+'</b><span>'+esc(i.s)+'</span></button>').join('')).join(''):'<p>لا توجد نتائج</p>';
    box.hidden=false;
  }
  gs.addEventListener('input',show);gs.addEventListener('focus',show);
  gs.addEventListener('keydown',e=>{if(e.key==='Escape'){box.hidden=true;gs.blur()}else if(e.key==='Enter'){const b=box.querySelector('button');if(b&&!box.hidden){e.stopImmediatePropagation();b.click();gs.value='';box.hidden=true;gs.blur()}}},true);
  box.addEventListener('click',()=>{setTimeout(()=>{box.hidden=true;gs.value=''},0)});
  document.addEventListener('click',e=>{if(!e.target.closest('.gs'))box.hidden=true});
})();
