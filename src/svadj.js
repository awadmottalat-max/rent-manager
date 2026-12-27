/* تسوية / إعفاء / استثناء المتبقي من رسوم المياه والخدمات (للمالك فقط) — قيد موثّق يُخفض المتبقي ولا يُحسب تحصيلاً */
const ADJK={settle:'تسوية مبلغ بسيط',waive:'إعفاء',exc:'استثناء'};
const adjVis=()=>{const D=S.rp,dom=D.tab==='wt'?'wat':'svc',p=id=>(P()[id]||{}).name||'';return SV().filter(x=>svIn(x,dom)&&MS(D.p,x.pid)&&MS(D.ss,svRem(x)<=0.005?'paid':svLate(x)?'late':'open')&&(!D.q||hitQ(D.q,svOwnerOf(x),x.unit,p(x.pid))))};
Object.assign(act,{
  soMenu:()=>{S.rp.sm=!S.rp.sm;render()},
  rpSo:b=>{S.rp.so=b.dataset.v;S.rp.sm=false;render()},
  rpSel:b=>{const s=new Set(S.rp.sel||[]);b.checked?s.add(b.dataset.i):s.delete(b.dataset.i);S.rp.sel=[...s];render()},
  rpSelAll:()=>{S.rp.sel=adjVis().filter(x=>svRem(x)>0.005).map(x=>x.id);render()},
  rpSelClr:()=>{S.rp.sel=[];render()},
  rpSelLt:()=>{const v=document.getElementById('rp_th'),t=parseFloat(v&&v.value);if(!(t>0)){toast('أدخل حدًا أكبر من صفر');return}S.rp.th=t;S.rp.sel=adjVis().filter(x=>{const r=svRem(x);return r>0.005&&r<t}).map(x=>x.id);render()},
  adjGo:()=>{
    if(svRO()){toast('التسوية متاحة لحساب المالك فقط');return}
    const ids=new Set(S.rp.sel||[]),L=adjVis().filter(x=>ids.has(x.id)&&svRem(x)>0.005);if(!L.length){toast('حدّد بنودًا ذات متبقٍ أولًا');return}
    const tot=r2(L.reduce((a,x)=>a+svRem(x),0));
    formDlg({title:'تسوية / إعفاء المتبقي',save:'اعتماد التسوية',vals:{kind:'settle',reason:''},fields:[
      {t:'info',k:'i',html:`<b>${L.length}</b> بند — إجمالي المتبقي الذي سيُسوّى: <b>${fm(tot)}</b><br><small>يُسجَّل لكل بند قيد موثّق بالسبب والتاريخ، ويُخفض المتبقي دون أن يُحتسب تحصيلًا. يمكن التراجع عنه من «سجل التسويات».</small>`},
      {k:'kind',l:'نوع الإجراء',t:'select',opts:Object.entries(ADJK),full:1},
      {k:'reason',l:'السبب *',t:'area',full:1}],
    onSave:o=>{if(!o.reason)return 'اكتب سبب التسوية';
      const bid='b'+uid(),d=iso(TODAY),who=(typeof rpWho==='function'?rpWho():'')||'';
      for(const x of L){const a=svRem(x);if(a<=0.005)continue;(x.adj=x.adj||[]).push({id:'j'+uid(),date:d,amount:a,kind:o.kind,reason:o.reason,by:who,batch:bid});svLog(x,ADJK[o.kind]+': '+fm(a)+' — '+o.reason)}
      S.rp.sel=[];persist();render();toast('تمت التسوية: '+L.length+' بند — '+fm(tot))}})},
  adjLog:()=>{
    const B=new Map();for(const x of SV())for(const j of x.adj||[]){const b=B.get(j.batch)||{id:j.batch,date:j.date,kind:j.kind,reason:j.reason,by:j.by,n:0,t:0};b.n++;b.t=r2(b.t+(+j.amount||0));B.set(j.batch,b)}
    const L=[...B.values()].sort((a,b)=>String(b.date).localeCompare(String(a.date)));
    $('#frm').innerHTML=`<div class="dh"><h2>سجل التسويات والإعفاءات</h2><button class="x" data-a="fclose" aria-label="إغلاق">✕</button></div><div class="fg"><div class="full">${L.length?T([{h:'التاريخ',k:'d'},{h:'النوع',k:'t'},{h:'عدد البنود',k:'n'},{h:'المبلغ',k:'n'},{h:'السبب',k:'t'},{h:'بواسطة',k:'t'},{h:'',k:'ac'}],L.map(b=>({cells:[esc(b.date),esc(ADJK[b.kind]||b.kind),b.n,fm(b.t),esc(b.reason),esc(b.by)||'—',`<button class="btn" data-a="adjUndo" data-b="${esc(b.id)}">تراجع</button>`]}))):'<p class="empty">لا توجد تسويات مسجلة.</p>'}</div></div><div class="ft"><button class="btn" data-a="fclose">إغلاق</button></div>`;
    if(!$('#frm').open)$('#frm').showModal()},
  adjUndo:b=>arm(b,()=>{let n=0;for(const x of SV()){const k=(x.adj||[]).length;x.adj=(x.adj||[]).filter(j=>j.batch!==b.dataset.b);if(x.adj.length!==k){n++;svLog(x,'التراجع عن تسوية')}}persist();render();act.adjLog();toast('تم التراجع عن '+n+' بند')})
});
document.addEventListener('click',e=>{if(S.rp&&S.rp.sm&&!e.target.closest('.somw')){S.rp.sm=false;render()}});
