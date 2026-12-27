// No runtime dependencies. Pass a server-authorized meeting with the two private arrays selected.
function zip(entries){
 const encoder=new TextEncoder(), body=[], directory=[];
 let offset=0, size=0;
 function header(...values){
   const a=[];
   for(const [n,length] of values) for(let i=0;i<length;i++)a.push(n>>>(8*i)&255);
   return Uint8Array.from(a);
 }
 const table=Uint32Array.from({length:256},(_,i)=>{
   for(let k=0;k<8;k++)i=(i>>>1)^((i&1)?0xedb88320:0);
   return i;
 });
 for(const [name,xml] of Object.entries(entries)){
   const filename=encoder.encode(name), bytes=encoder.encode(xml);
   let crc=-1;
   for(const b of bytes)crc=(crc>>>8)^table[(crc^b)&255];
   const meta=[[20,2],[0,2],[0,2],[0,2],[33,2],[~crc,4],[bytes.length,4],[bytes.length,4],[filename.length,2],[0,2]];
   const local=header([0x04034b50,4],...meta);
   const central=header([0x02014b50,4],[20,2],...meta,[0,2],[0,2],[0,2],[0,4],[offset,4]);
   body.push(local,filename,bytes);directory.push(central,filename);
   offset+=local.length+filename.length+bytes.length;
   size+=central.length+filename.length;
 }
 const count=directory.length/2;
 const out=new Uint8Array(offset+size+22);
 let i=0;
 for(const chunk of [...body,...directory,header([0x06054b50,4],[0,4],[count,2],[count,2],[size,4],[offset,4],[0,2])]){
  out.set(chunk,i);i+=chunk.length;
 }
 return out;
}
const escapeXML=s=>String(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const base='http://schemas.openxmlformats.org/package/2006/';
const font=(color,bold=false,size=11)=>'<font>'+(bold?'<b/>':'')+'<sz val="'+size+'"/><color rgb="FF'+color+'"/><name val="Calibri"/></font>';
const fills=['none','gray125','F0F1F3'];
const formats=['ddd"," dd mmm yyyy','hh:mm:ss AM/PM','[h]:mm:ss','0.00%','dd mmm yyyy hh:mm:ss'];
const styles='<styleSheet xmlns="'+ns+'"><numFmts count="5">'+formats.map((v,i)=>'<numFmt numFmtId="'+(164+i)+'" formatCode="'+v.replaceAll('"','&quot;')+'"/>').join('')+'</numFmts><fonts count="4">'+font('222222')+font('222222',true,16)+font('222222',true)+font('595959',false,10)+'</fonts><fills count="3">'+fills.map((c,i)=>'<fill><patternFill patternType="'+(i<2?c+'"/>':'solid"><fgColor rgb="FF'+c+'"/><bgColor indexed="64"/></patternFill>')+'</fill>').join('')+'</fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="13">'+
 [[0,0],[1,0],[2,2],[0,0],[0,0],[0,0],[0,0],[0,0,164],[0,0,165],[0,0,166],[0,0,167],[0,0,168],[3,0]].map(([f,b,n=0])=>'<xf numFmtId="'+n+'" fontId="'+f+'" fillId="'+b+'" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1" applyNumberFormat="1"><alignment vertical="center" horizontal="center" wrapText="1"/></xf>').join('')+'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
const dayMS=86400000;
function stamp(t){
 const ms=new Date(t).getTime();
 if(!t||!Number.isFinite(ms))throw Error('Missing session time');
 return ms;
}
function local(t){return (stamp(t)+18000000)/dayMS+25569}
export function attendanceWorkbook(m){
 const rows=m.attendanceResults;
 if(m.active||!m.endedAt)throw Error('Attendance is available after the session ends.');
 if(!rows?.length)throw Error('No saved attendance for this session.');
 const duration=stamp(m.endedAt)-stamp(m.startedAt);
 const names=new Map();
 const present=rows.filter(r=>r.status==='present').length;
 const periods=new Map();
 for(const s of m.studentAttendance||[]){
   const k=String(s.studentId);
   if(!periods.has(k))periods.set(k,[]);
   periods.get(k).push(s);
 }
 const roster=[], log=[];
 for(const r of rows){
   const id=String(r.studentId);
   if(!r.studentId||names.has(id)||duration<=0||!Number.isSafeInteger(r.connectedMs)||r.connectedMs<0||r.connectedMs>duration||
     r.durationMs!==duration||r.status!==(r.connectedMs*4>=duration*3?'present':'absent'))throw Error('Check stored attendance before exporting.');
   names.set(id,r.name);
   const list=(periods.get(id)||[]).sort((a,b)=>stamp(a.joinedAt)-stamp(b.joinedAt));
   let last=stamp(m.startedAt),sum=0;
   for(const [i,s] of list.entries()){
     const a=stamp(s.joinedAt),b=stamp(s.leftAt);
     if(a<last||b<a||b>stamp(m.endedAt))throw Error('Check saved attendance periods.');
     log.push([r.name,String(r.rollNumber||'—'),i+1,[local(a),11],[local(b),11],[(b-a)/dayMS,9],id]);
     last=b;sum+=b-a;
   }
   if(list.length&&sum!==r.connectedMs)throw Error('Connected time differs from saved periods.');
   const ok=r.status==='present';
   roster.push([roster.length+1,r.name,String(r.rollNumber||'—'),list.length?[local(list[0].joinedAt),8]:'—',
     list.length?[local(list.at(-1).leftAt),8]:'—',[r.connectedMs/dayMS,9],[Math.floor(10000*r.connectedMs/duration)/10000,10],
     [ok?'Present':'Absent',ok?5:6],ok?'—':'Connected for less than 75% of class time']);
 }
 function sheet(title,cols,widths,data){
  const letter=i=>String.fromCharCode(65+i),end=letter(cols.length-1);
  const merges=[];
  let content='';
  function row(n,values,h=28,style=4){
   content+='<row r="'+n+'" ht="'+h+'" customHeight="1">';
   values.forEach((cell,i)=>{
    if(cell===null)return;
    const [v,s]=Array.isArray(cell)?cell:[cell,style];
    content+='<c r="'+letter(i)+n+'" s="'+s+'" '+(typeof v==='number'?'t="n"><v>'+v+'</v>':'t="inlineStr"><is><t>'+escapeXML(v??'—')+'</t></is>')+'</c>';
   });
   content+='</row>';
  }
  const line=(n,v,s)=>{row(n,[v],n===1?34:21,s);merges.push('A'+n+':'+end+n)};
  line(1,m.title,1);
  const date=new Date(stamp(m.startedAt)+18000000);
  line(2,date.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})+'     ·     Host: '+m.teacherName+'     ·     Code: '+m.code,3);
  const clock=t=>new Date(stamp(t)+18000000).toISOString().slice(11,19);
  const seconds=Math.floor(duration/1000);
  const elapsed=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(x=>String(x).padStart(2,'0')).join(':');
  line(3,'Start  '+clock(m.startedAt)+'     ·     End  '+clock(m.endedAt)+' PKT     ·     Duration  '+elapsed,12);
  line(4,rows.length+' joined     /     '+present+' present     /     '+(rows.length-present)+' absent     ·     Present at 75% or more of class time',3);
  row(5,cols,27,2);data.forEach((v,i)=>row(i+6,v,30));
  if(!data.length)line(6,'No connection periods were saved.',12);
  return '<worksheet xmlns="'+ns+'"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane ySplit="5" topLeftCell="A6" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+widths.map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('')+'</cols><sheetData>'+content+'</sheetData><autoFilter ref="A5:'+end+(5+data.length)+'"/><mergeCells count="'+merges.length+'">'+merges.map(ref=>'<mergeCell ref="'+ref+'"/>').join('')+'</mergeCells><pageMargins left="0.25" right="0.25" top="0.45" bottom="0.45" header="0.2" footer="0.2"/><pageSetup orientation="landscape" paperSize="9" fitToWidth="1" fitToHeight="0"/></worksheet>';
 }
 const rels=items=>'<Relationships xmlns="'+base+'relationships">'+items.map(([type,target],i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rel+'/'+type+'" Target="'+target+'"/>').join('')+'</Relationships>';
 return zip({
 '[Content_Types].xml':'<Types xmlns="'+base+'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+['workbook','styles','worksheets/sheet1','worksheets/sheet2'].map((p,i)=>'<Override PartName="/xl/'+p+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.'+(['sheet','styles','worksheet','worksheet'][i])+'.main+xml"/>').join('')+'</Types>',
 '_rels/.rels':rels([['officeDocument','xl/workbook.xml']]),
 'xl/workbook.xml':'<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets><sheet name="Attendance" sheetId="1" r:id="rId1"/><sheet name="Connection log" sheetId="2" r:id="rId2"/></sheets></workbook>',
 'xl/_rels/workbook.xml.rels':rels([['worksheet','worksheets/sheet1.xml'],['worksheet','worksheets/sheet2.xml'],['styles','styles.xml']]),
 'xl/styles.xml':styles,
 'xl/worksheets/sheet1.xml':sheet('Attendance',['No.','Student name','Roll number','First join','Last leave','Connected','Attendance','Status','Reason for absence'],[9,25,17,17,17,16,17,14,30],roster),
 'xl/worksheets/sheet2.xml':sheet('Connection log',['Student name','Roll number','Period','Joined','Left','Connected','Student ID'],[26,24,15,26,26,21,32],log)
 });
}

export function attendanceFilename(m) {
 const subject = Array.from(String(m.title || '').trim()
   .replace(/[<>:"/\\|?*]/g, ' ')
   .replace(/\s+/g, ' ')).slice(0, 85).join('').trim().replace(/[. ]+$/, '') || 'Attendance';
 const date = new Date(stamp(m.startedAt) + 18000000).toISOString().slice(0, 10);
 return subject + '_' + date + '.xlsx';
}
