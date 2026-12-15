'use strict';
/* إدارة الأدوار وسلاسل الاعتماد من داخل التطبيق (للمالك) — تُخزَّن في السحابة ويفرضها الخادم */
const RC_KINDS=['contract','rent_pay','fee_pay','svc_pay','agreement','analysis','mt_quote','mt_close','mt_pay'];
const rcViews=()=>VIEWS.filter(([k])=>!['audit','approvals','help'].includes(k));
const rcErr=r=>({ROLE_IN_USE:'الدور مستخدم لدى مستخدمين: انقلهم لدور آخر أولًا',BUILTIN:'لا يمكن حذف دور أساسي',FORBIDDEN:'للمالك فقط'})[r.m&&String(r.m).match(/ROLE_IN_USE|BUILTIN|FORBIDDEN/)?.[0]]||r.m||'تعذّر الحفظ';
const rcMsg=(t,bad)=>{const e=$('#rcmsg');if(e){e.textContent=t;e.style.color=bad?'#c0392b':'#1f7a46'}};
async function rcSaveRole(r){const x=await native.cloud('roleSave',r.key,r.label,r.nav||null,!!r.direct,!!r.scoped);if(x.ok)rcMsg('✓ تم الحفظ');else rcMsg(rcErr(x),1);await clLoadRoles();return x.ok}
function clRolesDlg(msg){
  const ai=k=>{const i=APPS.findIndex(a=>a.views.includes(k));return i<0?-1:i};
  const R=clRoles(),V=rcViews().slice().sort((a,b)=>ai(a[0])-ai(b[0])),cols=R.filter(r=>r.key!=='admin');
  const rows=R.map(r=>({cells:[
    `<input class="rc-l" data-k="${esc(r.key)}" value="${esc(r.label)}" style="min-width:180px;width:100%">${r.builtin?'<small class="mut"> أساسي</small>':''}`,
    r.key==='admin'?'<span class="mut">شاملة</span>':`<label><input type="checkbox" class="rc-d" data-k="${esc(r.key)}"${r.key==='viewer'?' disabled':''}${r.direct?' checked':''}> يعدّل مباشرة</label>`,
    r.key==='admin'||r.key==='viewer'?'<span class="mut">—</span>':`<label title="يرى مشاريعه المسندة فقط"><input type="checkbox" class="rc-s" data-k="${esc(r.key)}"${r.scoped?' checked':''}> مقيَّد بمشاريعه</label>`,
    r.key==='admin'?'<span class="mut">—</span>':`<label title="يخفي المبالغ والأرباح ويمنع شاشات التحليل المالي عن هذا الدور"><input type="checkbox" class="rc-h" data-k="${esc(r.key)}"${hdRoles().includes(r.key)?' checked':''}> إخفاء المبالغ والأرباح</label>`,
    r.builtin?'':`<button class="btn sm dng" data-a="rcDel" data-k="${esc(r.key)}">حذف</button>`]}));
  const head=`<tr><th>القسم</th>${cols.map(r=>`<th>${esc(r.label.replace(/ \(.*\)/,''))}</th>`).join('')}</tr>`;
  const appOf=k=>{const a=APPS.find(a=>a.views.includes(k));return a?a.l:'عام'};let lastA='';
  const body=V.map(([k,l])=>{const ap=appOf(k);const g=ap!==lastA?`<tr class="grp"><td colspan="${cols.length+1}"><b>${esc(ap)}</b></td></tr>`:'';lastA=ap;return g+`<tr><td>${esc(l)}</td>${cols.map(r=>`<td class="d"><input type="checkbox" data-rn="${esc(r.key)}|${k}"${rpNav(r.key).includes(k)?' checked':''}></td>`).join('')}</tr>`}).join('');
  $('#stm').innerHTML=`<div class="dh"><div><h2>الأدوار والصلاحيات</h2><p>${R.length} دور</p></div><button class="x" data-a="sclose" aria-label="إغلاق">✕</button></div><div class="db">
<div class="acts"><button class="btn" data-a="clUsers">‹ المستخدمون</button><button class="btn p" data-a="rcAdd">+ إضافة دور</button><button class="btn" data-a="clChainsDlg">سلاسل الاعتماد</button></div><p class="sub" id="rcmsg" role="status">${msg?esc(msg):''}</p>
${T([{h:'اسم الدور',k:'t'},{h:'التعديل',k:'t'},{h:'نطاق المشاريع',k:'t'},{h:'المبالغ',k:'t'},{h:'',k:'ac'}],rows)}
<h3>الأقسام التي يراها كل دور</h3><p class="sub">«يعدّل مباشرة» = يحفظ تعديلاته دون موافقات (مثل المحرر). بدونها يقدّم طلبات اعتماد حسب «سلاسل الاعتماد». «مقيَّد بمشاريعه» = لا يرى إلا المشاريع المسندة له. أسند المشاريع من «المستخدمون ← المشاريع». التغييرات تُحفظ فورًا وتسري عند تحديث بيانات المستخدم.</p>
<div class="tw"><table class="rpm"><thead>${head}</thead><tbody>${body}</tbody></table></div></div>`;
  if(!$('#stm').open)$('#stm').showModal();
}
function clChainsDlg(msg){
  const subs=clRoles().filter(r=>!['admin','viewer'].includes(r.key));
  if(!S.rc2)S.rc2={role:''};if(!subs.some(r=>r.key===S.rc2.role))S.rc2.role=(subs[0]||{}).key||'';
  const role=S.rc2.role,CH=S.cl.chains||[],un=S.cl.unames||{};
  const opts=`<optgroup label="دور">${clRoles().filter(r=>r.key!=='viewer').map(r=>`<option value="${esc(r.key)}">${esc(r.label)}</option>`).join('')}</optgroup>`+(Object.keys(un).length?`<optgroup label="مستخدم محدد">${Object.entries(un).map(([id,n])=>`<option value="u:${esc(id)}">${esc(n)}</option>`).join('')}</optgroup>`:'');
  const cards=RC_KINDS.map(k=>{const c=CH.find(x=>x.kind===k&&x.role===role),st=c?c.steps:null;
    const flow=st?`<span class="ch dsh">${esc(clRoleL(role))} يقدّم الطلب</span>`+st.map((s,i)=>` ← <span class="ch ${i===st.length-1?'ok':'warn'}">${i+1}. ${esc(apRoleL(s))} <button class="btn sm" data-a="rcMv" data-k="${k}" data-i="${i}" data-d="-1" title="تقديم المرحلة" ${i===0?'disabled':''}>▲</button><button class="btn sm" data-a="rcMv" data-k="${k}" data-i="${i}" data-d="1" title="تأخير المرحلة" ${i===st.length-1?'disabled':''}>▼</button><button class="btn sm dng" data-a="rcRm" data-k="${k}" data-i="${i}" title="حذف المرحلة">✕</button></span>`).join(''):'<span class="mut">لا مسار: هذا الدور لا يستطيع تقديم هذه العملية (تُمنع).</span>';
    return `<div class="card"><h3>${esc(AP_KIND[k]||k)}</h3><div class="rc-flow">${flow}</div><div class="acts"><select id="rc_add_${k}">${opts}</select><button class="btn" data-a="rcPush" data-k="${k}">+ إضافة مرحلة</button>${st?`<button class="btn dng" data-a="rcClear" data-k="${k}">إلغاء المسار</button>`:''}</div></div>`}).join('');
  $('#stm').innerHTML=`<div class="dh"><div><h2>سلاسل الاعتماد</h2><p>لكل دور مسار لكل نوع عملية، بمراحل مرتبة</p></div><button class="x" data-a="sclose" aria-label="إغلاق">✕</button></div><div class="db">
<div class="acts"><button class="btn" data-a="clUsers">‹ المستخدمون</button><button class="btn" data-a="clRolesDlg">الأدوار والصلاحيات</button><label>الدور الذي يقدّم الطلب <select id="rc_role">${subs.map(r=>`<option value="${esc(r.key)}"${r.key===role?' selected':''}>${esc(r.label)}</option>`).join('')}</select></label></div>
<p class="sub" id="rcmsg" role="status">${msg?esc(msg):''}</p><p class="sub">تُطبَّق العملية بعد اعتماد آخر مرحلة. يستطيع المالك اعتماد أي مرحلة. لا يعتمد المستخدم طلبه بنفسه، ويقتصر المعتمد على مشاريعه المسندة. تسري التغييرات على الطلبات الجديدة فقط.</p>${cards}</div>`;
  if(!$('#stm').open)$('#stm').showModal();
}
async function rcSetChain(kind,steps){
  const role=S.rc2.role;let x;
  if(steps&&steps.length)x=await native.cloud('chainSave',kind,role,steps);else x=await native.cloud('chainDel',kind,role);
  if(!x.ok){clChainsDlg();rcMsg(x.m||'تعذّر الحفظ',1);return}
  const L=(S.cl.chains||[]).filter(c=>!(c.kind===kind&&c.role===role));if(steps&&steps.length)L.push({kind,role,steps});S.cl.chains=L;
  const sc=document.querySelector('#stm .db')?.scrollTop||0;clChainsDlg('✓ تم الحفظ');const d=document.querySelector('#stm .db');if(d)d.scrollTop=sc}
const rcSteps=k=>{const c=(S.cl.chains||[]).find(x=>x.kind===k&&x.role===S.rc2.role);return c?[...c.steps]:[]};
document.addEventListener('change',async e=>{
  const t=e.target;if(!t.classList)return;
  if(t.id==='rc_role'){S.rc2.role=t.value;clChainsDlg();return}
  if(t.classList.contains('rc-l')){const r=clRole(t.dataset.k);if(r&&t.value.trim()){r.label=t.value.trim();await rcSaveRole(r);clUMsgSafe()}return}
  if(t.classList.contains('rc-h')){const st=S.db.settings,a=new Set(Array.isArray(st.hideRoles)?st.hideRoles:[]);t.checked?a.add(t.dataset.k):a.delete(t.dataset.k);st.hideRoles=[...a];persist();rcMsg('✓ تم الحفظ');return}
  if(t.classList.contains('rc-d')||t.classList.contains('rc-s')){const r=clRole(t.dataset.k);if(!r)return;if(t.classList.contains('rc-d'))r.direct=t.checked;else r.scoped=t.checked;
    await rcSaveRole(r);if(S.cl.role===r.key){S.cl.ro=clIsRO(r.key)}return}
  if(t.dataset&&t.dataset.rn){const[k,v]=t.dataset.rn.split('|'),r=clRole(k);if(!r)return;const s=new Set(rpNav(k));t.checked?s.add(v):s.delete(v);r.nav=[...s];await rcSaveRole(r)}
});
const clUMsgSafe=()=>{};
Object.assign(act,{
  clRolesDlg:()=>clRolesDlg(),clChainsDlg:()=>clChainsDlg(),
  rcAdd:()=>formDlg({title:'إضافة دور',save:'إضافة',vals:{name:''},fields:[{k:'name',l:'اسم الدور (مثل: مدير عمليات، مراقب جودة)',t:'text',full:true}],
    onSave:o=>{const n=String(o.name||'').trim();if(!n)return 'أدخل اسم الدور';
      const key='r_'+Math.random().toString(36).replace(/[^a-z0-9]/g,'').slice(2,8).padEnd(4,'x');
      const nav=rcViews().map(v=>v[0]).filter(k=>k!=='settings');
      native.cloud('roleSave',key,n,nav,false,false).then(async r=>{await clLoadRoles();clRolesDlg(r.ok?'✓ أُضيف الدور «'+n+'». حدّد صلاحياته وسلاسله':rcErr(r))})}}),
  rcDel:b=>arm(b,async()=>{const r=await native.cloud('roleDel',b.dataset.k);await clLoadRoles();clRolesDlg(r.ok?'✓ حُذف الدور':rcErr(r))}),
  rcMv:b=>{const s=rcSteps(b.dataset.k),i=+b.dataset.i,d=+b.dataset.d,j=i+d;if(j<0||j>=s.length)return;[s[i],s[j]]=[s[j],s[i]];rcSetChain(b.dataset.k,s)},
  rcRm:b=>{const s=rcSteps(b.dataset.k);s.splice(+b.dataset.i,1);rcSetChain(b.dataset.k,s)},
  rcPush:b=>{const s=rcSteps(b.dataset.k),v=document.getElementById('rc_add_'+b.dataset.k).value;if(!v)return;s.push(v);rcSetChain(b.dataset.k,s)},
  rcClear:b=>arm(b,()=>rcSetChain(b.dataset.k,[]))
});
