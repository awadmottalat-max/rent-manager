'use strict';
/* مصنّف Excel منسّق (يعمل في العملية الرئيسية): عنوان، رأس ملوّن، تظليل متناوب، تجميد، أرقام، إجماليات */
const ExcelJS=require('exceljs');
const ACC='FF14234B',GOLD='FFB8975A',ZEB='FFF3F6FB',GRP='FFE4ECF7',LATE='FFFDECEC';

const fillC=a=>({type:'pattern',pattern:'solid',fgColor:{argb:a}});
const wsNew=(wb,name,tab)=>wb.addWorksheet(String(name||'ورقة').replace(/[\\\/?*\[\]:]/g,' ').slice(0,31),{properties:{tabColor:{argb:tab||GOLD}},views:[{rightToLeft:true,showGridLines:false}],pageSetup:{orientation:'portrait',fitToPage:true,fitToWidth:1,fitToHeight:1,paperSize:9,horizontalCentered:true,margins:{left:.5,right:.5,top:.6,bottom:.6,header:.3,footer:.3}}});
/* غلاف التقرير: شعار، عنوان، مؤشرات، محتويات الملف، رقم مرجعي */
function coverSheet(wb,sh){
  const ws=wsNew(wb,sh.name||'الغلاف','FF14234B'),CREAM='FFFBF7EE',N=6,frm={style:'medium',color:{argb:GOLD}};
  for(let c=1;c<=N;c++)ws.getColumn(c).width=22;
  const R=34;for(let r=1;r<=R;r++){ws.getRow(r).height=20;for(let c=1;c<=N;c++)ws.getCell(r,c).fill=fillC(CREAM)}
  const mg=(r,txt,o)=>{ws.mergeCells(r,1,r,N);const c=ws.getCell(r,1);c.value=txt;c.font=o.font;c.alignment={horizontal:o.h||'center',vertical:'middle',wrapText:true};if(o.ht)ws.getRow(r).height=o.ht;return c};
  if(sh.logo){try{const id=wb.addImage({base64:'data:image/png;base64,'+sh.logo.b64,extension:'png'});const w=sh.logo.w||150,h=sh.logo.h||90;ws.addImage(id,{tl:{col:N/2-(w/2)/(22*7+5),row:1.2},ext:{width:w,height:h}})}catch{}}
  ws.getRow(2).height=26;for(let r=3;r<=5;r++)ws.getRow(r).height=22;
  mg(6,'شركة كثيب للتشغيل والصيانة',{font:{size:12,color:{argb:'FF8A6A2B'},bold:true},ht:22});
  mg(8,sh.title||'',{font:{size:28,bold:true,color:{argb:ACC}},ht:46});
  if(sh.sub)mg(9,sh.sub,{font:{size:12,color:{argb:'FF56637E'}},ht:24});
  for(let c=2;c<=N-1;c++)ws.getCell(10,c).border={bottom:{style:'thick',color:{argb:GOLD}}};
  const K=(sh.kpis||[]).slice(0,6);
  if(K.length){const r1=12,r2=13;ws.getRow(r1).height=22;ws.getRow(r2).height=34;
    const per=N/K.length;// عمود لكل مؤشر عند 6، وإلا نوزّع بالدمج
    K.forEach((k,i)=>{const c1=Math.floor(i*per)+1,c2=Math.floor((i+1)*per);
      if(c2>c1){ws.mergeCells(r1,c1,r1,c2);ws.mergeCells(r2,c1,r2,c2)}
      const a=ws.getCell(r1,c1),b=ws.getCell(r2,c1);a.value=k.l;a.font={size:10,color:{argb:'FF6B7690'}};a.alignment={horizontal:'center',vertical:'bottom'};
      b.value=k.v;b.font={size:18,bold:true,color:{argb:ACC}};b.alignment={horizontal:'center',vertical:'middle'};
      for(let c=c1;c<=c2;c++){ws.getCell(r1,c).fill=fillC('FFFFFFFF');ws.getCell(r2,c).fill=fillC('FFFFFFFF');ws.getCell(r1,c).border={top:{style:'medium',color:{argb:GOLD}},left:c===c1?{style:'thin',color:{argb:'FFD9DFEC'}}:undefined,right:c===c2?{style:'thin',color:{argb:'FFD9DFEC'}}:undefined};ws.getCell(r2,c).border={bottom:{style:'thin',color:{argb:'FFD9DFEC'}},left:c===c1?{style:'thin',color:{argb:'FFD9DFEC'}}:undefined,right:c===c2?{style:'thin',color:{argb:'FFD9DFEC'}}:undefined}}})}
  let r=K.length?16:13;
  if((sh.contents||[]).length){mg(r,'محتويات الملف',{font:{size:13,bold:true,color:{argb:ACC}},h:'right',ht:24});for(let c=1;c<=N;c++)ws.getCell(r,c).border={bottom:{style:'thin',color:{argb:GOLD}}};r++;
    sh.contents.forEach((n,i)=>{ws.mergeCells(r,1,r,N);const c=ws.getCell(r,1);c.value=(i+1)+'.  '+n;c.font={size:11,color:{argb:'FF33405E'}};c.alignment={horizontal:'right',vertical:'middle',indent:1};ws.getRow(r).height=19;r++})}
  const fr=Math.max(r+2,R-3);
  [['الرقم المرجعي',sh.ref],['تاريخ الإصدار',sh.date],['أصدره',sh.who]].filter(x=>x[1]).forEach((x,i,a)=>{const w=Math.floor(N/a.length),c1=i*w+1,c2=i===a.length-1?N:(i+1)*w;ws.mergeCells(fr,c1,fr,c2);ws.mergeCells(fr+1,c1,fr+1,c2);const a1=ws.getCell(fr,c1),b1=ws.getCell(fr+1,c1);a1.value=x[0];a1.font={size:9,color:{argb:'FF8794AD'}};a1.alignment={horizontal:'center'};b1.value=x[1];b1.font={size:11,bold:true,color:{argb:ACC}};b1.alignment={horizontal:'center'}});
  for(let rr=1;rr<=R;rr++)for(let c=1;c<=N;c++){const cell=ws.getCell(rr,c),b={...(cell.border||{})};if(rr===1)b.top=frm;if(rr===R)b.bottom=frm;if(c===1)b.left=frm;if(c===N)b.right=frm;cell.border=b}
  ws.pageSetup.printArea='A1:F'+R;
}
/* ورقة الرسوم البيانية: صور PNG مرتبة رأسيًا مع عنوان لكل رسم */
function chartsSheet(wb,sh){
  const ws=wsNew(wb,sh.name||'الرسوم البيانية');ws.pageSetup.fitToHeight=0;
  for(let c=1;c<=10;c++)ws.getColumn(c).width=14;
  ws.mergeCells(1,1,1,10);const t=ws.getCell(1,1);t.value=sh.title||'الرسوم البيانية';t.font={bold:true,size:16,color:{argb:ACC}};t.alignment={horizontal:'right',vertical:'middle'};ws.getRow(1).height=28;
  ws.mergeCells(2,1,2,10);const s=ws.getCell(2,1);s.value=sh.sub||'';s.font={size:10,color:{argb:'FF56637E'}};s.alignment={horizontal:'right'};
  for(let c=1;c<=10;c++){ws.getCell(1,c).fill=fillC('FFFBF7EE');ws.getCell(2,c).fill=fillC('FFFBF7EE');ws.getCell(2,c).border={bottom:{style:'medium',color:{argb:GOLD}}}}
  let r=4;
  for(const im of sh.images||[]){
    ws.mergeCells(r,1,r,10);const c=ws.getCell(r,1);c.value=im.cap||'';c.font={bold:true,size:12,color:{argb:ACC}};c.alignment={horizontal:'right',vertical:'middle'};c.border={bottom:{style:'thin',color:{argb:GOLD}}};ws.getRow(r).height=22;r++;
    try{const id=wb.addImage({base64:'data:image/png;base64,'+im.b64,extension:'png'});const w=Math.min(im.w||640,880),h=Math.round((im.h||300)*w/(im.w||640));ws.addImage(id,{tl:{col:0.1,row:r},ext:{width:w,height:h}});r+=Math.ceil(h/20)+2}catch{r+=2}
  }
  ws.pageSetup.printArea='A1:J'+Math.max(r,6);
}
async function build(model){
  const wb=new ExcelJS.Workbook();wb.creator='Kathib';wb.created=new Date();
  for(const sh of model.sheets){
    if(sh.kind==='cover'){coverSheet(wb,sh);continue}
    if(sh.kind==='charts'){chartsSheet(wb,sh);continue}
    const ws=wb.addWorksheet(String(sh.name||'تقرير').replace(/[\\\/?*\[\]:]/g,' ').slice(0,31),{properties:{tabColor:{argb:'FFB8975A'}},views:[{rightToLeft:true,state:'frozen',ySplit:4,showGridLines:false}],
      pageSetup:{orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0,paperSize:9,horizontalCentered:true,margins:{left:.55,right:.55,top:.7,bottom:.75,header:.3,footer:.3}},
      headerFooter:{oddFooter:'&Rكثيب — الإدارة عن كثب&Cصفحة &P من &N&L&D'}});
    const cols=sh.cols,N=Math.max(1,cols.length);
    const t=ws.addRow([sh.title||'']);
    t.getCell(1).value=sh.title||'';ws.mergeCells(1,1,1,N);t.getCell(1).font={bold:true,size:16,color:{argb:ACC}};t.getCell(1).alignment={horizontal:'right',vertical:'middle'};t.height=28;
    const s=ws.addRow([sh.sub||'']);ws.mergeCells(2,1,2,N);s.getCell(1).font={size:10,color:{argb:'FF56637E'}};s.getCell(1).alignment={horizontal:'right',wrapText:true,vertical:'middle'};s.height=sh.sub&&sh.sub.length>110?30:18;
    const mrow=ws.addRow(['كثيب — الإدارة عن كثب — صدر بتاريخ '+new Date().toISOString().slice(0,16).replace('T',' ')]);ws.mergeCells(3,1,3,N);mrow.getCell(1).font={size:9,italic:true,color:{argb:'FF8794AD'}};mrow.getCell(1).alignment={horizontal:'right'};mrow.height=15;
    const h=ws.addRow(cols.map(c=>c.h));h.height=24;
    h.eachCell(c=>{c.font={bold:true,color:{argb:'FFFFFFFF'},size:11};c.fill={type:'pattern',pattern:'solid',fgColor:{argb:ACC}};c.alignment={horizontal:'center',vertical:'middle',wrapText:true};c.border={bottom:{style:'medium',color:{argb:GOLD}}}});
    const thin={style:'thin',color:{argb:'FFDCE4F0'}};let z=0,hasGrp=false;
    const cvx=(v,k)=>(v&&typeof v==='object'&&!(v instanceof Date)&&v.f)?{formula:v.f,result:v.v}:asDate(v,k);
    const asDate=(v,k)=>(k==='d'&&typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v))?new Date(v+'T00:00:00Z'):v;
    for(const r of sh.rows){
      if(r.grp){hasGrp=true;z=0;const row=ws.addRow([r.cells[0]]);ws.mergeCells(row.number,1,row.number,N);const c=row.getCell(1);c.font={bold:true,color:{argb:ACC}};c.fill={type:'pattern',pattern:'solid',fgColor:{argb:GRP}};c.alignment={horizontal:'right',vertical:'middle'};row.height=20;continue}
      if(r.hdr){z=0;const row=ws.addRow(r.cells.map((v,i)=>cvx(v,(cols[i]||{}).k)));row.height=22;
        if(r.span>1)ws.mergeCells(row.number,1,row.number,r.span);
        row.eachCell({includeEmpty:true},(c,i)=>{const k=(cols[i-1]||{}).k;c.font={bold:true,color:{argb:r.late?'FF9B1C1C':ACC}};c.fill={type:'pattern',pattern:'solid',fgColor:{argb:GRP}};c.border={top:{style:'thin',color:{argb:ACC}},bottom:thin};c.alignment={vertical:'middle',wrapText:true,horizontal:k==='n'?'left':'right'};if(k==='n'&&(typeof c.value==='number'||(c.value&&c.value.formula)))c.numFmt='#,##0.00;[Red]-#,##0.00'});continue}
      const row=ws.addRow(r.cells.map((v,i)=>cvx(v,(cols[i]||{}).k)));row.height=r.h||18;
      row.eachCell({includeEmpty:true},(c,i)=>{const k=(cols[i-1]||{}).k;
        c.border={bottom:thin};c.alignment={vertical:'middle',wrapText:true,horizontal:k==='n'?'left':k==='d'?'center':'right'};
        if(k==='n'&&typeof c.value==='number')c.numFmt='#,##0.00;[Red]-#,##0.00';
        if(c.value instanceof Date)c.numFmt='yyyy-mm-dd';
        if(r.late)c.fill={type:'pattern',pattern:'solid',fgColor:{argb:LATE}};else if(z%2)c.fill={type:'pattern',pattern:'solid',fgColor:{argb:ZEB}}});
      z++;
    }
    if(sh.foot){const f=ws.addRow(sh.foot);f.height=22;f.eachCell({includeEmpty:true},(c,i)=>{const k=(cols[i-1]||{}).k;c.font={bold:true,color:{argb:ACC}};c.fill={type:'pattern',pattern:'solid',fgColor:{argb:GRP}};c.border={top:{style:'medium',color:{argb:ACC}}};c.alignment={vertical:'middle',horizontal:k==='n'?'left':'right'};if(k==='n'&&typeof c.value==='number')c.numFmt='#,##0.00;[Red]-#,##0.00'});}
    cols.forEach((c,i)=>{let w=String(c.h).length+4;for(const r of sh.rows){if(r.grp)continue;const v=r.cells[i];const l=typeof v==='number'?12:Math.min(60,String(v??'').split('\n').reduce((a,b)=>Math.max(a,b.length),0));if(l+3>w)w=l+3}ws.getColumn(i+1).width=Math.min(c.max||46,Math.max(c.min||9,w))});
    if(!hasGrp&&sh.rows.length)ws.autoFilter={from:{row:4,column:1},to:{row:4,column:N}};
    ws.headerFooter.oddHeader='';ws.pageSetup.printTitlesRow='4:4';
    /* لمسة الفخامة: خلفية عنوان كريمية، وإطار ذهبي (الورقة من اليمين لليسار فيُعكَس اتجاه اليمين/اليسار) */
    const last=ws.rowCount,CREAM='FFFBF7EE',frm={style:'medium',color:{argb:GOLD}};
    for(let r=1;r<=3;r++)for(let c=1;c<=N;c++){const cell=ws.getCell(r,c);cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:CREAM}}}
    for(let c=1;c<=N;c++){const cell=ws.getCell(3,c);cell.border={...(cell.border||{}),bottom:{style:'medium',color:{argb:GOLD}}}}
    for(let r=1;r<=last;r++)for(let c=1;c<=N;c++){const cell=ws.getCell(r,c),b={...(cell.border||{})};
      if(r===1)b.top=frm;if(r===last)b.bottom=frm;if(c===1)b.left=frm;if(c===N)b.right=frm;cell.border=b}
    ws.pageSetup.printArea=`A1:${ws.getColumn(N).letter}${last}`;
  }
  return Buffer.from(await wb.xlsx.writeBuffer());
}
module.exports={build};
