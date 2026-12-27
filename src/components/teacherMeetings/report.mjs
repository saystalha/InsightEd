export function buildReport(m, classes, students, users) {
  const end = m.endedAt ? +new Date(m.endedAt) : Infinity;
  const complete = r => r.intervalEnd && +new Date(r.intervalEnd) <= end;
  const intervals = classes.filter(r => r.finalizedAt && complete(r));
  const roster = new Map();
  const names = new Map(users.map(u => [String(u._id), u]));
  function entry(id) {
    const key = String(id);
    const u = names.get(key);
    if (!roster.has(key)) roster.set(key, {
      id:key, name:[u?.firstName,u?.lastName].filter(Boolean).join(' ') || u?.name || 'Student …'+key.slice(-5),
      rollNumber:u?.rollNumber, reports:[], attendance:null,
    });
    return roster.get(key);
  }
  for (const a of m.attendanceResults || []) {
    const p = entry(a.studentId);
    p.name = a.name || p.name;
    p.rollNumber = a.rollNumber || p.rollNumber;
    p.attendance = {percentage:a.percentage, connectedMs:a.connectedMs, status:a.status};
  }
  for (const a of m.studentAttendance || []) entry(a.studentId);
  for (const r of intervals) for (const id of r.eligibleStudentIds || []) entry(id);
  for (const r of students.filter(s => s.intervalEnd ? complete(s) : intervals.some(r => r.intervalIndex === s.intervalIndex))) {
    const p = entry(r.studentId);
    if (!p.reports.some(x => x.intervalIndex === r.intervalIndex)) p.reports.push({
      intervalIndex:r.intervalIndex, active:r.activePredictions, inactive:r.notActivePredictions,
      percentage:r.activityPercentage, status:r.status,
    });
  }
  const expected = m.startedAt && m.endedAt ? Math.max(0, Math.floor((end-new Date(m.startedAt))/300000)) : null;
  return {
    code:m.code,title:m.title,teacherName:m.teacherName,startedAt:m.startedAt,endedAt:m.endedAt,
    threshold:m.threshold, cfi:m.activitySummary?.overallActivityPercentage ?? null,expected,
    intervals:intervals.map(r=>({
      index:r.intervalIndex,start:r.intervalStart,end:r.intervalEnd,cfi:r.activityPercentage,
      active:r.activeStudents,inactive:r.notActiveStudents,unknown:r.undeterminedStudents,
      received:r.receivedReports,total:r.totalStudents,low:r.belowThreshold,
    })),
    roster:[...roster.values()],messages:(m.messages||[]).map(({sender,msg,time})=>({sender,msg,time})),
    topics:(m.topicMarkers||[]).map(({label,time})=>({label,time})),
  };
}
