'use strict';
/* مصنّف Excel منسّق (يعمل في العملية الرئيسية): عنوان، رأس ملوّن، تظليل متناوب، تجميد، أرقام، إجماليات */
const ExcelJS=require('exceljs');
const ACC='FF14234B',GOLD='FFB8975A',ZEB='FFF3F6FB',GRP='FFE4ECF7',LATE='FFFDECEC';
async function build(model){
  const wb=new ExcelJS.Workbook();wb.creator='Kathib';wb.created=new Date();
  for(const sh of model.sheets){
    const ws=wb.addWorksheet(String(sh.name||'تقرير').replace(/[\\\/?*\[\]:]/g,' ').slice(0,31),{properties:{tabColor:{argb:'FFB8975A'}},views:[{rightToLeft:true,state:'frozen',ySplit:4,showGridLines:false}],
      pageSetup:{orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0,paperSize:9,horizontalCentered:true,margins:{left:.55,right:.55,top:.7,bottom:.75,header:.3,footer:.3}},
      headerFooter:{oddFooter:'&Rكثيب لإدارة الأملاك والمرافق&Cصفحة &P من &N&L&D'}});
    const cols=sh.cols,N=Math.max(1,cols.length);
    const t=ws.addRow([sh.title||'']);
    t.getCell(1).value=sh.title||'';ws.mergeCells(1,1,1,N);t.getCell(1).font={bold:true,size:16,color:{argb:ACC}};t.getCell(1).alignment={horizontal:'right',vertical:'middle'};t.height=28;
    const s=ws.addRow([sh.sub||'']);ws.mergeCells(2,1,2,N);s.getCell(1).font={size:10,color:{argb:'FF56637E'}};s.getCell(1).alignment={horizontal:'right',wrapText:true,vertical:'middle'};s.height=sh.sub&&sh.sub.length>110?30:18;
    const mrow=ws.addRow(['كثيب لإدارة الأملاك والمرافق — صدر بتاريخ '+new Date().toISOString().slice(0,16).replace('T',' ')]);ws.mergeCells(3,1,3,N);mrow.getCell(1).font={size:9,italic:true,color:{argb:'FF8794AD'}};mrow.getCell(1).alignment={horizontal:'right'};mrow.height=15;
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
