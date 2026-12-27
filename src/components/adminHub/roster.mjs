export const fields=['studentEmail','rollNumber','teacherEmail','subject','firstName','lastName','degreeBatch'];
export const key=v=>String(v??'').trim().replace(/\s+/g,' ').toLowerCase();
export const name=u=>[u?.firstName,u?.lastName].filter(Boolean).join(' ')||u?.email||'Unknown account';
export function parse(text){
  const lines=[];
  let row=[],cell='',open=false,closed=false;
  const raw=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')+'\n';
  for(let i=0;i<raw.length;i++){
    const c=raw[i];
    if(open){
      if(c!=='"')cell+=c;
      else if(raw[i+1]==='"'){cell+='"';i++}
      else{open=false;closed=true}
    }else if(c===','||c==='\n'){
      row.push(cell.trim());cell='';closed=false;
      if(c==='\n'){if(row.some(Boolean))lines.push(row);row=[]}
    }else if(!cell&&!closed&&c==='"')open=true;
    else if(closed||c==='"')throw Error('Invalid CSV quotes.');
    else cell+=c;
  }
  if(open)throw Error('Unclosed CSV quotes.');
  const head=lines.shift()||[];
  if(head.join(',')!==fields.join(','))throw Error('Use the column headings in the CSV template.');
  if(!lines.length||lines.length>500)throw Error('Choose 1–500 rows per file.');
  return lines.map((r,i)=>{
    if(r.length!==fields.length)throw Error('Check columns in row '+(i+2));
    return Object.fromEntries(fields.map((f,j)=>[f,r[j]]));
  });
}
export function merge(users,extras){
  const byId=new Map(users.map(u=>[String(u._id),u])),result=new Map();
  function add(s,t,subject,primary){
    if(s?.role!=='student'||t?.role!=='teacher')return;
    const id=t._id+':'+s._id+':'+key(subject);
    if(!result.has(id))result.set(id,{id,studentId:s._id,teacherId:t._id,subject:subject||'',primary,
      student:name(s),teacher:name(t),roll:s.rollNumber,email:s.email,teacherEmail:t.email});
  }
  for(const s of users)if(s.teacher)add(s,byId.get(String(s.teacher._id||s.teacher)),s.mappedSubject,true);
  for(const l of extras)add(byId.get(String(l.studentId)),byId.get(String(l.teacherId)),l.subject,false);
  return [...result.values()];
}
export function plan(rows,users,links){
  const emails=new Map(users.map(u=>[key(u.email),u]));
  const rolls=new Map(users.filter(u=>u.rollNumber).map(u=>[key(u.rollNumber),key(u.email)]));
  const taken=new Map(links.map(l=>[JSON.stringify([key(l.email),key(l.subject)]),key(l.teacherEmail)]));
  const fresh=new Map();
  return rows.map((raw,i)=>{
    const r=Object.fromEntries(fields.map(f=>[f,typeof raw?.[f]==='string'?raw[f].trim():'']));
    const email=key(r.studentEmail),roll=key(r.rollNumber),t=emails.get(key(r.teacherEmail)),s=emails.get(email);
    const subject=t?.subjects?.find(v=>key(v)===key(r.subject));
    const id=JSON.stringify([email,key(subject)]);
    const item={...r,studentEmail:email,row:i+2};
    const fail=error=>({...item,error});
    if(Object.values(r).some(v=>v.length>200||Array.from(v).some(c=>c.charCodeAt(0)<32)))return fail('Invalid or oversized field');
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||s&&s.role!=='student')return fail('Invalid student email or role');
    if(t?.role!=='teacher'||!subject||!key(subject))return fail('Unknown teacher or subject');
    if(s&&key(s.rollNumber)!==roll)return fail('Roll number does not match email');
    if(!s&&(!roll||!r.firstName||!r.lastName||!r.degreeBatch))return fail('New student needs name, roll and batch');
    if(rolls.has(roll)&&rolls.get(roll)!==email)return fail('Roll number belongs to someone else');
    const identity=JSON.stringify([roll,key(r.firstName),key(r.lastName),key(r.degreeBatch)]);
    if(fresh.has(email)&&fresh.get(email)!==identity)return fail('Inconsistent student details');
    if(taken.has(id))return taken.get(id)===key(t.email)?{...item,skip:true}:fail('Subject already linked to a different teacher');
    if(!s){fresh.set(email,identity);rolls.set(roll,email)}
    taken.set(id,key(t.email));
    return {...item,subject,teacherEmail:t.email,create:!s,teacherId:t._id,studentId:s?._id};
  });
}
