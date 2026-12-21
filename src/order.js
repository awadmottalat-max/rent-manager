'use strict';
/* ترتيب بالسحب والإفلات: التطبيقات في الشريط العلوي، أقسام إيجار في القائمة الجانبية، والمشاريع. يُحفظ على هذا الجهاز لكل مستخدم. */
const ORD_KEY='kathib.ord.'+((typeof S!=='undefined'&&S.cl&&S.cl.email)||'');
let ORD={};try{ORD=JSON.parse(localStorage.getItem('kathib.ord')||'{}')||{}}catch{ORD={}}
const ordSave=()=>{try{localStorage.setItem('kathib.ord',JSON.stringify(ORD))}catch{}};
function ordSort(key,arr,idf){const o=ORD[key];if(!o||!o.length)return arr;const ix=id=>{const i=o.indexOf(id);return i<0?1e6:i};return arr.map((x,i)=>[x,i]).sort((a,b)=>ix(idf(a[0]))-ix(idf(b[0]))||a[1]-b[1]).map(z=>z[0])}
const ordAttr=(key,id)=>` draggable="true" data-ord="${key}" data-oid="${String(id).replace(/"/g,'&quot;')}"`;
{let drag=null;
 document.addEventListener('dragstart',e=>{const t=e.target.closest&&e.target.closest('[data-ord]');if(!t)return;drag=t;t.classList.add('ordg');try{e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',t.dataset.oid)}catch{}});
 document.addEventListener('dragend',()=>{document.querySelectorAll('.ordg,.ordo').forEach(x=>x.classList.remove('ordg','ordo'));drag=null});
 document.addEventListener('dragover',e=>{if(!drag)return;const t=e.target.closest&&e.target.closest('[data-ord="'+drag.dataset.ord+'"]');if(!t||t===drag)return;e.preventDefault();document.querySelectorAll('.ordo').forEach(x=>x.classList.remove('ordo'));t.classList.add('ordo')});
 document.addEventListener('drop',e=>{if(!drag)return;const t=e.target.closest&&e.target.closest('[data-ord="'+drag.dataset.ord+'"]');if(!t||t===drag)return;e.preventDefault();
  const key=drag.dataset.ord,r=t.getBoundingClientRect(),d=drag.getBoundingClientRect(),rtl=document.documentElement.dir==='rtl';
  const sameRow=Math.abs((r.top+r.height/2)-(d.top+d.height/2))<Math.max(r.height,d.height)*.6;
  const before=sameRow&&r.width>r.height*.9&&Math.abs(r.width-d.width)<4?(rtl?e.clientX>r.left+r.width/2:e.clientX<r.left+r.width/2):(sameRow&&Math.abs(r.width-d.width)<4&&r.height<60?(rtl?e.clientX>r.left+r.width/2:e.clientX<r.left+r.width/2):e.clientY<r.top+r.height/2);
  const ids=[...document.querySelectorAll('[data-ord="'+key+'"]')].map(x=>x.dataset.oid).filter(x=>x!==drag.dataset.oid);
  const at=ids.indexOf(t.dataset.oid);ids.splice(before?at:at+1,0,drag.dataset.oid);
  const old=(ORD[key]||[]).filter(x=>!ids.includes(x));ORD[key]=[...ids,...old];ordSave();drag=null;render()});
}
Object.assign(act,{ordReset:()=>{ORD={};ordSave();render();toast('أُعيد الترتيب الافتراضي')}});
