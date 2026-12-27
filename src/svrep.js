/* تقارير رسوم المياه والخدمات — تصميم مطبوع احترافي: المالك، الوحدة، تاريخ الاستلام (للمياه)، الاستحقاق، المستحق/المسدد/المتبقي، الحالة، إجماليات المشاريع والإجمالي الكلي */
const svHand=(pid,unit)=>{try{const k=normU(unit),f=(typeof FU==='function'?FU():[]).find(z=>z.pid===pid&&normU(z.no)===k),pu=((P()[pid]||{}).units||[]).find(z=>normU(z.no)===k);return(f&&f.hand)||(pu&&pu.hand)||''}catch{return ''}};
const svOwnerOf=x=>{try{return String(x.name||(typeof svPartyName==='function'?svPartyName(x.pid,x.unit,'owner'):'')||'').trim()}catch{return String(x.name||'')}};
function svRepRows(list,dom){
  const stt=x=>svRem(x)<=0.005?'paid':svLate(x)?'late':'open',SL={paid:'مسدد',late:'متأخر',open:'مستحق'};
  return list.map(x=>({id:x.id,adj:svAdj(x),pid:x.pid,pj:(P()[x.pid]||{}).name||'',owner:svOwnerOf(x),unit:String(x.unit||''),item:svLab(x),hand:dom==='wt'?svHand(x.pid,x.unit):'',due:x.due||'',tot:+x.total||0,paid:svPaid(x),rem:svRem(x),st:stt(x),stl:SL[stt(x)]}))
   .sort((a,b)=>a.pj.localeCompare(b.pj,'ar')||String(a.unit).localeCompare(String(b.unit),'ar',{numeric:true})||String(a.due).localeCompare(String(b.due)));
}
function svRepDoc(dom,R,meta){
  const wat=dom==='wt',n=v=>fm(Math.round(v*100)/100),sum=(L,k)=>L.reduce((a,r)=>a+(+r[k]||0),0);
  const items=new Set(R.map(r=>r.item)).size>1,pjs=[...new Set(R.map(r=>r.pj))];
  const HA=R.some(r=>r.adj>0.005),NT=HA?5:4,lead=2+(items?1:0)+(wat?1:0)+1; // مالك + وحدة [+بند] [+استلام] + استحقاق
  const heads=['المالك','الوحدة'].concat(items?['البند']:[]).concat(wat?['تاريخ استلام الوحدة']:[]).concat(['تاريخ الاستحقاق','المبلغ المستحق','المبلغ المسدد'].concat(HA?['تسوية / إعفاء']:[]).concat(['المبلغ المتبقي','الحالة']));
  const row=r=>`<tr class="${r.st}"><td class="svo">${esc(r.owner)||'<span class="svm">— بلا اسم —</span>'}</td><td class="svu">${esc(r.unit)}</td>${items?`<td class="svi">${esc(r.item)}</td>`:''}${wat?`<td class="svd">${r.hand?'<bdi>'+esc(r.hand)+'</bdi>':'<span class="svm">—</span>'}</td>`:''}<td class="svd">${r.due?'<bdi>'+esc(r.due)+'</bdi>':'—'}</td><td class="svn">${n(r.tot)}</td><td class="svn">${n(r.paid)}</td>${HA?`<td class="svn">${r.adj>0.005?n(r.adj):'—'}</td>`:''}<td class="svn svr2">${n(r.rem)}</td><td class="svs"><span class="svp ${r.st}">${r.stl}</span></td></tr>`;
  const totRow=(lab,L,cls)=>`<tr class="${cls}"><td colspan="${lead}">${lab}</td><td class="svn">${n(sum(L,'tot'))}</td><td class="svn">${n(sum(L,'paid'))}</td>${HA?`<td class="svn">${n(sum(L,'adj'))}</td>`:''}<td class="svn">${n(sum(L,'rem'))}</td><td class="svs">${sum(L,'tot')>0.005?Math.round(1000*sum(L,'paid')/sum(L,'tot'))/10+'%':''}</td></tr>`;
  let body='';
  for(const pj of pjs){const L=R.filter(r=>r.pj===pj);
    body+=`<tr class="svpj"><td colspan="${lead+NT}"><b><bdi>${esc(pj)||'—'}</bdi></b><span><bdi>${L.length}</bdi> بند</span></td></tr>`+L.map(row).join('');
    if(pjs.length>1)body+=totRow('إجمالي مشروع '+esc(pj)+' ('+L.length+' بند)',L,'svsub')}
  const T0=sum(R,'tot'),P0=sum(R,'paid'),M0=sum(R,'rem'),pc=T0>0.005?Math.round(1000*P0/T0)/10:0,late=R.filter(r=>r.st==='late').length;
  const css=`<style>.svr .svk{display:flex;gap:10px;margin:2px 0 14px}.svr .svk>div{flex:1;border:1px solid #d9dfec;border-top:3px solid #c9a24a;border-radius:8px;padding:8px 12px;background:#fbfcff}.svr .svk small{display:block;color:#6b7690;font-size:10.5px}.svr .svk b{font-size:16px;color:#14234b;font-variant-numeric:tabular-nums}.svr .svk .svrd b{color:#b42318}.svr .svk .svgn b{color:#067647}.svr .svk .svpp{margin-top:7px;padding-top:6px;border-top:1px dashed #cfd6e6}.svr .svk .svpp div{display:flex;justify-content:space-between;align-items:baseline;gap:8px;border:0;border-radius:0;padding:1px 0;background:none;font-size:10.5px;color:#55607a;border-top:0}.svr .svk .svpp span{white-space:nowrap}.svr .svk .svpp b{font-size:11.5px;font-weight:700;direction:ltr;white-space:nowrap}
.svr table{width:100%;border-collapse:collapse;font-size:11.5px}.svr thead th{background:#14234b;color:#fff;padding:8px 8px;font-weight:700;border-bottom:3px solid #c9a24a;text-align:center;white-space:nowrap}
.svr td{padding:6px 8px;border-bottom:1px solid #e6eaf3;vertical-align:middle}.svr tbody tr:nth-child(even):not(.svpj):not(.svsub){background:#f8f9fc}.svr td.svo{font-weight:600;color:#14234b}.svr td.svu{font-weight:700;text-align:center}.svr td.svi{color:#55607a}.svr td.svd{text-align:center;color:#33405e}.svr .svm{color:#9aa3b8}
.svr td.svn{text-align:left;direction:ltr;font-variant-numeric:tabular-nums;white-space:nowrap;font-weight:600}.svr td.svr2{color:#14234b}.svr tr.late td.svr2{color:#b42318}.svr tr.paid td.svr2{color:#067647}.svr td.svs{text-align:center}
.svr .svp{display:inline-block;padding:1px 10px;border-radius:999px;font-size:10.5px;font-weight:700;border:1px solid}.svr .svp.paid{background:#e8f7ee;color:#067647;border-color:#a6dfbd}.svr .svp.late{background:#fdecec;color:#b42318;border-color:#f3b4b0}.svr .svp.open{background:#fff6e0;color:#8a5a00;border-color:#efcf86}
.svr tr.svpj td{background:#e7ecf7;color:#14234b;padding:8px 10px;border-top:2px solid #14234b;font-size:12.5px}.svr tr.svpj span{margin-inline-start:10px;color:#55607a;font-size:10.5px;font-weight:400}
.svr tr.svsub td{background:#f1f4fb;font-weight:800;color:#14234b;border-top:1px solid #9aa8cc;border-bottom:2px solid #9aa8cc}.svr tr.svsub td.svs{font-size:10.5px}
.svr tfoot td{background:#14234b!important;color:#fff!important;font-weight:800;font-size:12.5px;padding:10px 8px;border-top:3px solid #c9a24a;opacity:1!important}.svr tfoot td.svn{color:#f3d58a!important;font-size:13.5px}.svr tfoot td.svs{color:#f3d58a!important}
.svr tr{break-inside:avoid}.svr thead{display:table-header-group}.svr tfoot{display:table-row-group}</style>`;
  const pp=f=>pjs.length>1?'<div class="svpp">'+pjs.map(pj=>{const L=R.filter(r=>r.pj===pj);return `<div><span><bdi>${esc(pj)||'—'}</bdi></span><b>${f(L)}</b></div>`}).join('')+'</div>':'';
  const pcOf=L=>{const a=sum(L,'tot');return a>0.005?Math.round(1000*sum(L,'paid')/a)/10+'%':'—'};
  const kp=`<div class="svk"><div><small>عدد البنود</small><b>${R.length}</b>${pp(L=>L.length+' بند')}</div><div><small>إجمالي المستحق</small><b>${n(T0)}</b>${pp(L=>n(sum(L,'tot')))}</div><div class="svgn"><small>إجمالي المسدد</small><b>${n(P0)}</b>${pp(L=>n(sum(L,'paid')))}</div><div class="svrd"><small>إجمالي المتبقي</small><b>${n(M0)}</b>${pp(L=>n(sum(L,'rem')))}</div><div><small>نسبة التحصيل${late?' · '+late+' متأخر':''}</small><b>${pc}%</b>${pp(pcOf)}</div></div>`;
  const tbl=`<table><thead><tr>${heads.map(h=>'<th>'+h+'</th>').join('')}</tr></thead><tbody>${body||`<tr><td colspan="${lead+NT}" style="text-align:center;padding:24px;color:#8a93a8">لا توجد بنود مطابقة.</td></tr>`}</tbody><tfoot>${totRow('الإجمالي الكلي'+(pjs.length>1?' — '+pjs.length+' مشاريع':'')+' ('+R.length+' بند)',R,'')}</tfoot></table>`;
  const ch=(typeof pxOn==='function'&&pxOn('charts')&&meta.ch&&meta.ch.length&&typeof chWrap==='function')?chWrap(meta.ch):'',cover=(typeof pxOn==='function'&&pxOn('cover')&&typeof coverHtml==='function'&&R.length)?coverHtml({title:meta.title,sub:meta.sub,kpis:meta.kpis}):'';
  return docHtml({title:meta.title,sub:meta.sub,land:true,cover,body:css+'<div class="svr">'+(R.length?kp:'')+ch+tbl+'</div>'});
}

/* تصدير Excel متكامل: ورقة ملخص بالمشاريع + «كل البنود» + ورقة مستقلة لكل مشروع (بنفس الأعمدة والإجماليات) */
function svRepXl(dom,R,meta){
  const wat=dom==='wt',r2=v=>Math.round((+v||0)*100)/100,sum=(L,k)=>r2(L.reduce((a,r)=>a+(+r[k]||0),0)),pc=L=>{const a=sum(L,'tot');return a>0.005?Math.round(1000*sum(L,'paid')/a)/10:0};
  const items=new Set(R.map(r=>r.item)).size>1,pjs=[...new Set(R.map(r=>r.pj))],used=new Set(),HA=R.some(r=>r.adj>0.005),NT=HA?5:4;
  const nm=s=>{let b=String(s||'مشروع').replace(/[\\\/?*\[\]:]/g,' ').trim().slice(0,28)||'مشروع',n=b,i=2;while(used.has(n)){n=b.slice(0,26)+' '+i++}used.add(n);return n};
  const cols=(withPj)=>(withPj?[{h:'المشروع',k:'t'}]:[]).concat([{h:'المالك',k:'t'},{h:'الوحدة',k:'t'}]).concat(items?[{h:'البند',k:'t'}]:[]).concat(wat?[{h:'تاريخ استلام الوحدة',k:'d'}]:[]).concat([{h:'تاريخ الاستحقاق',k:'d'},{h:'المبلغ المستحق',k:'n'},{h:'المبلغ المسدد',k:'n'}]).concat(HA?[{h:'تسوية / إعفاء',k:'n'}]:[]).concat([{h:'المبلغ المتبقي',k:'n'},{h:'الحالة',k:'t'}]);
  const row=(r,withPj)=>({late:r.st==='late',cells:(withPj?[r.pj]:[]).concat([r.owner||'—',r.unit]).concat(items?[r.item]:[]).concat(wat?[r.hand||'']:[]).concat([r.due||'',r2(r.tot),r2(r.paid)]).concat(HA?[r2(r.adj)]:[]).concat([r2(r.rem),r.stl])});
  const foot=(L,withPj,lab)=>{const c=cols(withPj),f=Array(c.length).fill(''),lead=c.length-NT;f[0]=lab;f[lead]=sum(L,'tot');f[lead+1]=sum(L,'paid');if(HA)f[lead+2]=sum(L,'adj');f[lead+NT-2]=sum(L,'rem');f[lead+NT-1]='تحصيل '+pc(L)+'%';return f};
  const sheets=[];
  const sumRows=pjs.map(pj=>{const L=R.filter(r=>r.pj===pj);return{cells:[pj,L.length,sum(L,'tot'),sum(L,'paid'),sum(L,'rem'),pc(L),L.filter(r=>r.st==='late').length]}});
  sheets.push({name:nm('ملخص'),title:meta.title+' — ملخص المشاريع',sub:meta.sub,cols:[{h:'المشروع',k:'t'},{h:'عدد البنود',k:'n'},{h:'المبلغ المستحق',k:'n'},{h:'المبلغ المسدد',k:'n'},{h:'المبلغ المتبقي',k:'n'},{h:'نسبة التحصيل %',k:'n'},{h:'بنود متأخرة',k:'n'}],rows:sumRows,foot:['الإجمالي الكلي ('+pjs.length+' مشروع)',R.length,sum(R,'tot'),sum(R,'paid'),sum(R,'rem'),pc(R),R.filter(r=>r.st==='late').length]});
  sheets.push({name:nm('كل البنود'),title:meta.title+' — كل البنود',sub:meta.sub,cols:cols(true),rows:R.map(r=>row(r,true)),foot:foot(R,true,'الإجمالي الكلي ('+R.length+' بند)')});
  for(const pj of pjs){const L=R.filter(r=>r.pj===pj);sheets.push({name:nm(pj),title:meta.title+' — '+pj,sub:L.length+' بند — نسبة التحصيل '+pc(L)+'%',cols:cols(false),rows:L.map(r=>row(r,false)),foot:foot(L,false,'إجمالي المشروع ('+L.length+' بند)')})}
  return{sheets};
}
