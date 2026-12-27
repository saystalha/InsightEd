export function calculateClassroomActivity(
  reports,
  totalStudents,
  threshold
) {
  if (!Array.isArray(reports)) {
    throw new Error('Invalid student reports');
  }

  if (!Number.isSafeInteger(totalStudents) || totalStudents < 0) {
    throw new Error('Invalid student count');
  }

  if (
    !Number.isFinite(threshold) ||
    threshold < 0 ||
    threshold > 100
  ) {
    throw new Error('Invalid classroom threshold');
  }

  const uniqueStudents = new Set();

  let activeStudents = 0;
  let notActiveStudents = 0;

  for (const report of reports) {
    if (!report?.studentId) {
      throw new Error('Missing student ID');
    }

    const studentId = String(report.studentId);

    if (uniqueStudents.has(studentId)) {
      throw new Error('Duplicate student report');
    }

    uniqueStudents.add(studentId);

    if (report.status === 'active') {
      activeStudents += 1;
    } else if (report.status === 'not-active') {
      notActiveStudents += 1;
    } else if (report.status !== 'undetermined') {
      throw new Error('Invalid activity status');
    }
  }

  if (uniqueStudents.size > totalStudents) {
    throw new Error('Reports exceed eligible student count');
  }

  const validStudents =
    activeStudents + notActiveStudents;

  const undeterminedStudents =
    totalStudents - validStudents;

  const percentage = validStudents > 0
    ? (activeStudents / validStudents) * 100
    : null;

  return {
    totalStudents,
    activeStudents,
    notActiveStudents,
    undeterminedStudents,

    activityPercentage:
      percentage === null
        ? null
        : Number(percentage.toFixed(2)),

    threshold,

    belowThreshold:
      percentage === null
        ? null
        : percentage < threshold,
  };
}