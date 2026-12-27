import {fields,parse} from './roster.mjs';

const invalid=()=>{throw Error('Use a standard Excel workbook (.xlsx) or a UTF-8 CSV file.')};
const nodes=(root,name)=>Array.from(root.getElementsByTagNameNS('*',name));
const decode=bytes=>new TextDecoder('utf-8',{fatal:true}).decode(bytes);

// Read only the workbook metadata, first sheet and shared text. Never follow external links.
async function workbook(file){
  const buffer=await file.arrayBuffer(),view=new DataView(buffer);
  const short=i=>view.getUint16(i,true),long=i=>view.getUint32(i,true);
  let end=buffer.byteLength-22;
  while(end>=0&&long(end)!==0x06054b50)end--;
  if(end<0||short(end+10)>512)invalid();
  const entries=new Map();
  let i=long(end+16);
  for(let n=0;n<short(end+10);n++){
    if(long(i)!==0x02014b50||short(i+8)&1)invalid();
    const name=decode(new Uint8Array(buffer,i+46,short(i+28)));
    if(entries.has(name))invalid();
    entries.set(name,{offset:long(i+42),size:long(i+24),compressed:long(i+20),method:short(i+10)});
    i+=46+short(i+28)+short(i+30)+short(i+32);
  }
  let budget=6*1024*1024;
  async function xml(path){
    const entry=entries.get(path);
    if(!entry||entry.size>budget||![0,8].includes(entry.method))invalid();
    const {offset,size,compressed,method}=entry;
    if(long(offset)!==0x04034b50)invalid();
    const start=offset+30+short(offset+26)+short(offset+28);
    const bytes=new Uint8Array(buffer,start,compressed);
    let stream=new Blob([bytes]).stream();
    if(method===8)stream=stream.pipeThrough(new DecompressionStream('deflate-raw'));
    const reader=stream.getReader(),out=new Uint8Array(size);
    let count=0;
    while(true){
      const {value,done}=await reader.read();
      if(done)break;
      if(count+value.length>size){await reader.cancel();invalid()}
      out.set(value,count);count+=value.length;
    }
    if(count!==size)invalid();
    budget-=count;
    const text=decode(out);
    if(/<!DOCTYPE|<!ENTITY/i.test(text))invalid();
    const doc=new DOMParser().parseFromString(text,'application/xml');
    if(nodes(doc,'parsererror').length)invalid();
    return doc;
  }
  const sheet=nodes(await xml('xl/workbook.xml'),'sheet')[0];
  const id=sheet?.getAttribute('r:id');
  const rel=nodes(await xml('xl/_rels/workbook.xml.rels'),'Relationship').find(r=>id&&r.getAttribute('Id')===id);
  const target=rel?.getAttribute('Target')||'';
  const path=target.startsWith('/')?target.slice(1):'xl/'+target;
  if(!/^xl\/worksheets\/[\w.-]+\.xml$/.test(path))invalid();
  const content=n=>nodes(n,'t').map(t=>t.textContent).join('');
  const strings=entries.has('xl/sharedStrings.xml')?nodes(await xml('xl/sharedStrings.xml'),'si').map(content):[];
  const rows=[];
  for(const row of nodes(await xml(path),'row')){
    const cols=fields.map(()=> '');
    for(const cell of nodes(row,'c')){
      if(nodes(cell,'f').length)throw Error('Paste formulas as values before importing.');
      const type=cell.getAttribute('t'),ref=cell.getAttribute('r')||'';
      let value=nodes(cell,'v')[0]?.textContent??'';
      if(type==='inlineStr')value=content(cell);
      if(type==='s')value=strings[Number(value)];
      if(typeof value!=='string'||type==='e')invalid();
      if(!value.trim())continue;
      if(!/^[A-G]\d+$/.test(ref))throw Error('Use columns A–G from the template.');
      cols[ref.charCodeAt(0)-65]=value;
    }
    if(cols.some(Boolean))rows.push(cols.map(v=>'"'+v.replaceAll('"','""')+'"').join(','));
  }
  return rows.join('\n');
}
export async function readSheet(file){
  if(file.size>1024*1024)throw Error('Choose a file under 1 MB.');
  if(/\.csv$/i.test(file.name))return parse(await file.text());
  if(!/\.xlsx$/i.test(file.name))invalid();
  let csv;
  try{csv=await workbook(file)}catch(e){
    if(e instanceof TypeError||e instanceof RangeError)invalid();
    throw e;
  }
  return parse(csv);
}
