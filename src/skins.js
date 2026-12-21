/* سمات ألوان التطبيق (كحلي-ذهبي · زمردي · رمادي هادئ) وكثافة الجداول — تُولَّد من أوراق الأنماط الحالية عند الاختيار */
'use strict';
(function(){
  const K='kth_skin',KD='kth_dens';
  const LS=(k,d)=>{try{return localStorage.getItem(k)||d}catch{return d}};
  const SKINS={navy:{n:'كحلي وذهبي'},emerald:{n:'زمردي',nh:160,ns:.92,nl:-.01},slate:{n:'رمادي هادئ',nh:214,ns:.16,gh:206,gs:.30},burgundy:{n:'بورجندي وذهبي',nh:350,ns:.78,nl:-.02},petrol:{n:'أزرق نفطي',nh:192,ns:.9,nl:-.02},amethyst:{n:'أرجواني ملكي',nh:272,ns:.62},graphite:{n:'جرافيت وذهبي',nh:222,ns:.1,nl:-.01}};
  window.SKINS=SKINS;
  const h2=(h)=>{h=h.slice(1);if(h.length<=4)h=[...h].map(c=>c+c).join('');const r=parseInt(h.slice(0,2),16)/255,g=parseInt(h.slice(2,4),16)/255,b=parseInt(h.slice(4,6),16)/255,a=h.length===8?h.slice(6,8):'';return{r,g,b,a}};
  function toHsl({r,g,b}){const M=Math.max(r,g,b),m=Math.min(r,g,b),l=(M+m)/2;let h=0,s=0;if(M!==m){const d=M-m;s=l>.5?d/(2-M-m):d/(M+m);h=M===r?(g-b)/d+(g<b?6:0):M===g?(b-r)/d+2:(r-g)/d+4;h*=60}return{h,s,l}}
  function toHex(h,s,l,a){const f=n=>{const k=(n+h/30)%12,q=s*Math.min(l,1-l);const v=l-q*Math.max(-1,Math.min(k-3,9-k,1));return Math.round(Math.max(0,Math.min(1,v))*255).toString(16).padStart(2,'0')};return'#'+f(0)+f(8)+f(4)+(a||'')}
  function mapHex(tok,sk){
    let c;try{c=h2(tok)}catch{return tok}
    if(isNaN(c.r+c.g+c.b))return tok;
    const{h,s,l}=toHsl(c);if(s<.05)return tok;
    if(h>=190&&h<=265&&s<.72&&sk.nh!=null)return toHex(sk.nh,Math.min(1,s*sk.ns),Math.max(0,Math.min(1,l+(sk.nl||0))),c.a);
    if(h>=28&&h<=46&&s<.55&&sk.gh!=null)return toHex(sk.gh,s*sk.gs,l,c.a);
    return tok;
  }
  const HEX=/#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b|rgba?\([^)]*\)/g;
  function mapAny(tok,sk){
    if(tok[0]==='#')return mapHex(tok,sk);
    const n=tok.replace(/^rgba?\(|\)$/g,'').split(/[\s,\/]+/).filter(Boolean).map(x=>x.endsWith('%')?parseFloat(x)/100:parseFloat(x));
    if(n.length<3||n.some(isNaN))return tok;
    const a=n.length>3?n[3]:1,hx='#'+[n[0],n[1],n[2]].map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join('');
    const r=mapHex(hx,sk);if(r===hx)return tok;const c=h2(r);
    return a>=1?'rgb('+Math.round(c.r*255)+', '+Math.round(c.g*255)+', '+Math.round(c.b*255)+')':'rgba('+Math.round(c.r*255)+', '+Math.round(c.g*255)+', '+Math.round(c.b*255)+', '+a+')';
  }
  function build(key){
    const sk=SKINS[key];if(!sk||sk.nh==null)return'';
    const out=[],pre='html[data-skin="'+key+'"]';
    const selMap=sel=>sel.split(',').map(x=>{x=x.trim();if(/data-theme/.test(x))return null;if(x===':root'||x==='html')return pre;if(/^html\b/.test(x))return pre+x.slice(4);return pre+' '+x}).filter(Boolean).join(',');
    const walk=(rules,acc)=>{for(const r of rules){
      if(r.type===1){const tx=r.style.cssText;if(!HEX.test(tx)){HEX.lastIndex=0;continue}HEX.lastIndex=0;const nt=tx.replace(HEX,m=>mapAny(m,sk));if(nt===tx)continue;const sel=selMap(r.selectorText);if(sel)acc.push(sel+'{'+nt+'}')}
      else if(r.type===4||r.type===12){const sub=[];walk(r.cssRules,sub);if(sub.length)acc.push('@'+(r.type===4?'media ':'supports ')+(r.conditionText||r.media&&r.media.mediaText)+'{'+sub.join('')+'}')}
    }};
    for(const ss of document.styleSheets){if(ss.ownerNode&&ss.ownerNode.id==='skinCss')continue;try{walk(ss.cssRules,out)}catch{}}
    return out.join('\n');
  }
  const cache={};
  function skApply(){
    const k=LS(K,'navy'),d=LS(KD,'cozy'),de=document.documentElement;
    if(k!=='navy'&&!cache[k])cache[k]=build(k);
    let st=document.getElementById('skinCss');if(!st){st=document.createElement('style');st.id='skinCss';document.head.appendChild(st)}
    st.textContent=Object.keys(cache).map(x=>cache[x]).join('\n');
    de.dataset.skin=k;de.dataset.dens=d;
  }
  window.skApply=skApply;
  window.skSet=k=>{if(!SKINS[k])return;try{localStorage.setItem(K,k)}catch{}skApply()};
  window.dnSet=d=>{try{localStorage.setItem(KD,d)}catch{}skApply()};
  window.skGet=()=>LS(K,'navy');window.dnGet=()=>LS(KD,'cozy');
  if(document.readyState==='complete')skApply();else addEventListener('load',skApply);
})();
