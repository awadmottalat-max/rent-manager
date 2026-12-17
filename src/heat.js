/* خريطة الوحدات الحرارية: كل مشروع بوحداته ملوّنة حسب الحالة */
'use strict';
Object.assign(S,{ht:{p:'',s:''}});
const HT_ST=[['ok','سداد منتظم','#2f9e6a'],['late','متأخرة','#d64545'],['end','ينتهي خلال 90 يومًا','#e0a030'],['soon','عقد لم يبدأ','#5b8bd9'],['pend','بانتظار القرار','#8e6bbf'],['avail','شاغرة','#cfd6e4'],['off','خارج الإيجار','#9aa3b5']];
function htState(p,u){
  const i=unitInfo(p,u);
  if(i.act){
    const r=i.act.r;
    if(i.act.c&&r.st==='لم يبدأ')return{k:'soon',i};
    if(r.late>0.005)return{k:'late',i};
    if(r.daysToEnd!=null&&r.daysToEnd<=90)return{k:'end',i};
    return{k:'ok',i};
  }
  return{k:i.st==='pend'?'pend':i.st==='unavail'?'off':'avail',i};
}
function vHeat(){
  const E=S.ht,mt=MT().filter(mtOpenQ),cards=[],tot={};HT_ST.forEach(h=>tot[h[0]]=0);
  const sc=typeof scopeSet==='function'?scopeSet():null;
  for(const[pid,p]of Object.entries(P())){
    if(!MS(E.p,pid)||(sc&&!sc.has(pid)))continue;
    const us=[...(p.units||[])].sort((a,b)=>String(a.no).localeCompare(String(b.no),'ar',{numeric:true}));if(!us.length)continue;
    const cnt={},tiles=[];let late=0,rented=0;HT_ST.forEach(h=>cnt[h[0]]=0);
    for(const u of us){
      const s=htState(p,u),h=HT_ST.find(x=>x[0]===s.k),r=s.i.act&&s.i.act.r,c=s.i.act&&s.i.act.c;
      cnt[s.k]++;tot[s.k]++;if(r&&r.late>0.005)late+=r.late;if(s.i.act)rented++;
      if(E.s&&!MS(E.s,s.k))continue;
      const mw=mt.some(x=>x.pid===pid&&normU(x.unit)===normU(u.no));
      const tip=[ 'وحدة '+u.no+(u.type?' — '+u.type:''),h[1],c?c.tenant:'',c&&r?'الإيجار: '+fm(c.rent)+(r.late>0.005?' · متأخر: '+fm(r2(r.late)):'')+' · ينتهي '+(c.end||''):'',u.owner?'المالك: '+u.owner:'',mw?'🔧 طلب صيانة مفتوح':''].filter(Boolean).join('\n');
      const at=s.i.act?open_({pid,c}):` data-a="projOpen" data-p="${esc(pid)}"`;
      tiles.push(`<button class="htl ht-${s.k}" style="--hc:${h[2]}" title="${esc(tip)}"${at}><b>${esc(u.no)}</b>${mw?'<i>🔧</i>':''}</button>`);
    }
    const occ=us.length?Math.round(100*rented/us.length):0;
    cards.push(`<div class="card htc"><div class="htc-h"><h3>${esc(p.name)}</h3><span class="mut">${us.length} وحدة · إشغال <b>${occ}%</b>${late>0.005?' · متأخرات <b class="l">'+fm(r2(late))+'</b>':''}</span></div><div class="htbar">${HT_ST.filter(h=>cnt[h[0]]).map(h=>`<span style="flex:${cnt[h[0]]};background:${h[2]}" title="${h[1]}: ${cnt[h[0]]}"></span>`).join('')}</div><div class="htg">${tiles.join('')||'<span class="mut">لا وحدات بهذا الفلتر</span>'}</div></div>`);
  }
  const lg=HT_ST.map(h=>`<button class="htk${E.s&&MS(E.s,h[0])?' on':''}" data-a="htF" data-s="${h[0]}" style="--hc:${h[2]}"><i></i>${h[1]} <b>${tot[h[0]]}</b></button>`).join('');
  return `<h1>خريطة الوحدات</h1><p class="sub">صورة عامة لكل مشروع: كل مربع وحدة ملوّنة بحالتها. مرّر المؤشر لرؤية التفاصيل، وانقر لفتح العقد (أو المشروع للوحدات الشاغرة). 🔧 تعني طلب صيانة مفتوحًا. اضغط على أي حالة في المفتاح لعرضها وحدها.</p>
<div class="bar">${msel('ht.p',PL(),'كل المشاريع')}${E.s?'<button class="btn sm" data-a="htF" data-s="">إلغاء فلتر الحالة</button>':''}</div>
<div class="htkey">${lg}</div>${cards.join('')||'<p class="empty">لا توجد وحدات مسجّلة.</p>'}`;
}
VF.heat=vHeat;
Object.assign(act,{htF:b=>{const s=b.dataset.s;S.ht.s=!s?'':(S.ht.s&&MS(S.ht.s,s)?'':s);render()}});
