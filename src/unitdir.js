'use strict';
/* دليل الوحدات: كل وحدة (سواء ضمن إدارة الأملاك أو رسوم مياه/خدمات فقط) — المشروع والوحدة والمالك والمستأجر — بضغطة زر (معاينة/طباعة/PDF/Excel/CSV) */
function udRows(){
  const out=[];
  for(const pid of Object.keys(P())){const p=P()[pid],pj=p.name||'';
    for(const u of mtUnits(pid)){
      const k=normU(u),c=mtCtx(pid,u),managed=(p.units||[]).some(x=>normU(x.no)===k)||(p.contracts||[]).some(x=>normU(x.unit)===k);
      let owner=c.owner;
      if(!owner){const s=SV().filter(x=>x.pid===pid&&normU(x.unit)===k&&x.party==='owner'&&x.name).sort((a,b)=>String(b.year).localeCompare(String(a.year)))[0];owner=s?s.name:''}
      out.push({pid,pj,unit:String(u),owner:owner||'',tenant:c.hasAct?c.tenant:'',rented:!!c.hasAct,managed,
        st:c.hasAct?'مؤجرة':managed?'غير مؤجرة':'خارج إدارة الأملاك'})}}
  return out.sort((a,b)=>a.pj.localeCompare(b.pj,'ar')||a.unit.localeCompare(b.unit,'ar',{numeric:true}));
}
function tabUd(){
  const D=S.rp,Q=String(D.q||'').trim();
  const ML={m:'ضمن إدارة الأملاك',o:'خارج إدارة الأملاك'},OL={rented:'مؤجرة',vacant:'غير مؤجرة'};
  const all=udRows(),L=all.filter(r=>MS(D.p,r.pid)&&MS(D.udm,r.managed?'m':'o')&&MS(D.udo,r.rented?'rented':'vacant')&&(!Q||hitQ(Q,r.unit,r.owner,r.tenant,r.pj)));
  const cols=[{h:'#',k:'n'},{h:'المشروع',k:'t'},{h:'الوحدة',k:'t'},{h:'المالك',k:'t'},{h:'المستأجر',k:'t'},{h:'الحالة',k:'t'}];
  const rows=L.map((r,i)=>({cells:[i+1,esc(r.pj),'<b>'+esc(r.unit)+'</b>',esc(r.owner)||'—',esc(r.tenant)||'—',esc(r.st)]}));
  const n=(f)=>L.filter(f).length,foot=['','الإجمالي ('+L.length+' وحدة)','','غير مؤجرة (ضمن الإدارة): '+n(r=>r.managed&&!r.rented),'مؤجرة: '+n(r=>r.rented),'خارج الإدارة: '+n(r=>!r.managed)];
  const sub=L.length+' وحدة'+(D.p?' — '+MSV(D.p).map(pname).join('، '):' — كل المشاريع');
  S.pm={title:'دليل الوحدات والملاك والمستأجرين',sub,cols,rows,foot,footSpan:0,noGrp:false,
    kpis:[{l:'عدد الوحدات',v:fm(L.length)},{l:'مؤجرة',v:fm(n(r=>r.rented))},{l:'غير مؤجرة',v:fm(n(r=>r.managed&&!r.rented))},{l:'خارج إدارة الأملاك',v:fm(n(r=>!r.managed))},{l:'بلا اسم مالك',v:fm(n(r=>!r.owner))}]};
  return `<div class="bar">${msel('rp.p',PL(),'كل المشاريع')}${msel('rp.udm',Object.entries(ML),'كل الوحدات')}${msel('rp.udo',Object.entries(OL),'كل الحالات')}${pbtn('list')}</div>
<p class="mut" style="margin:6px 2px">يشمل الدليل كل الوحدات: التي لها عقد أو ضمن إدارتنا، والتي لها رسوم مياه/خدمات فقط.</p>
${rows.length?T(cols,rows,{foot,footSpan:0}):'<p class="empty">لا توجد وحدات مطابقة.</p>'}`;
}
