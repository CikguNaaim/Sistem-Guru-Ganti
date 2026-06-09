import { Teacher, GantiRow, AbsenceRecord } from "../types";
import { getTeachers } from "../data/timetableParser";

// Helper to convert date to Malay day name and English day key
export function getDayDetails(dateString: string): { dayKey: string; dayMalay: string } {
  if (!dateString) {
    return { dayKey: "ISNIN", dayMalay: "Isnin" };
  }
  const date = new Date(dateString);
  const daysEng = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
  const daysMalay = ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"];
  
  const dayIndex = date.getDay();
  const dayEng = daysEng[dayIndex];
  const dayMalay = daysMalay[dayIndex];

  // Map English days to Timetable keys
  let dayKey = "ISNIN";
  if (dayEng === "MONDAY") dayKey = "ISNIN";
  else if (dayEng === "TUESDAY") dayKey = "SELASA";
  else if (dayEng === "WEDNESDAY") dayKey = "RABU";
  else if (dayEng === "THURSDAY") dayKey = "KHAMIS";
  else if (dayEng === "FRIDAY") dayKey = "JUMAAT";
  else if (dayEng === "SATURDAY") dayKey = "SABTU";
  else if (dayEng === "SUNDAY") dayKey = "AHAD";

  return { dayKey, dayMalay };
}

// Generate the recommended substitute schedule
export function generateGantiSchedule(
  absences: AbsenceRecord[],
  chosenDate: string
): GantiRow[] {
  const teachers = getTeachers();
  const { dayKey } = getDayDetails(chosenDate);

  // If weekend, returns empty list
  if (dayKey === "SABTU" || dayKey === "AHAD") {
    return [];
  }

  // Find actual list of absent teachers names
  const absentTeacherNames = absences
    .filter(a => a.statusGanti === "Perlu diganti")
    .map(a => a.teacherName);

  // Keep track of how many substitute slots have been assigned to each teacher today
  const assignedCountsToday: Record<string, number> = {};
  for (const t of teachers) {
    assignedCountsToday[t.name] = 0;
  }

  const resultRows: GantiRow[] = [];

  // Iterate over each absence
  for (const abs of absences) {
    if (abs.statusGanti !== "Perlu diganti") continue;

    const absentTeacher = teachers.find(t => t.name === abs.teacherName);
    if (!absentTeacher) continue;

    // Get the absent teacher's scheduled classes on this day
    const daySlots = absentTeacher.timetable[dayKey] || [];
    const actualTeachingSlots = daySlots.filter(s => s.subject && s.subject.trim() !== "");

    for (const slot of actualTeachingSlots) {
      // Find all eligible substitute teachers for this slot
      const eligibleList: { name: string; teachCount: number }[] = [];

      for (const candidate of teachers) {
        // Rule 1: Excluded teachers cannot cover classes (Zefree, Aiza, Jumiati)
        if (candidate.isExcluded) continue;

        // Cannot be the absent teacher themselves
        if (candidate.name === absentTeacher.name) continue;

        // Cannot be another absent teacher who is ALSO absent on this date
        const isCandidateAlsoAbsent = absences.some(a => a.teacherName === candidate.name);
        if (isCandidateAlsoAbsent) continue;

        // Rule 4: Teachers with 8 or 9 periods on this day cannot do substitute teaching
        const candidateTeachingCountToday = candidate.teachingCounts[dayKey] || 0;
        if (candidateTeachingCountToday >= 8) continue;

        // Rule 2: GPKs & Khairul Naim can only do 30m (1 slot) per day
        if (candidate.isGPK) {
          const alreadyAssigned = assignedCountsToday[candidate.name] || 0;
          if (alreadyAssigned >= 1) {
            continue; // Already assigned their 30 mins
          }
        }

        // Rule 6: Single-teacher absence -> each substitute can cover at most 30 mins (1 slot) total today
        if (absences.length === 1) {
          const alreadyAssigned = assignedCountsToday[candidate.name] || 0;
          if (alreadyAssigned >= 1) {
            continue; // Limit to 1 slot (30m) total
          }
        }

        // Must be FREE during this specific time slot
        const candidateSlots = candidate.timetable[dayKey] || [];
        const candidateSlotAtTime = candidateSlots.find(s => s.time === slot.time);
        
        // Candidate is free if they don't have a class in this slot
        const isFree = !candidateSlotAtTime || !candidateSlotAtTime.subject || candidateSlotAtTime.subject.trim() === "";
        
        if (isFree) {
          eligibleList.push({
            name: candidate.name,
            teachCount: candidateTeachingCountToday
          });
        }
      }

      // Sort eligible candidates. Rule 5: "semakin sikit masa pada hari berkenaan semakin tinggi peluang dapat guru ganti"
      // Primary sort: actual teaching workload count on this day (ascending)
      // Secondary sort: number of backup slots already assigned on this day (ascending) to balance load
      eligibleList.sort((a, b) => {
        if (a.teachCount !== b.teachCount) {
          return a.teachCount - b.teachCount;
        }
        const assignedA = assignedCountsToday[a.name] || 0;
        const assignedB = assignedCountsToday[b.name] || 0;
        return assignedA - assignedB;
      });

      // Best recommendation is the first one
      const recommendedTeacher = eligibleList.length > 0 ? eligibleList[0].name : "";

      if (recommendedTeacher) {
        assignedCountsToday[recommendedTeacher] = (assignedCountsToday[recommendedTeacher] || 0) + 1;
      }

      resultRows.push({
        id: `${abs.id}-${slot.time}`,
        absenceId: abs.id,
        absentTeacherName: abs.teacherName,
        timeSlot: slot.time,
        subjectClass: slot.subject,
        assignedTeacherName: recommendedTeacher,
        eligibleTeachers: eligibleList
      });
    }
  }

  // Return sorted rows by time so it displays nicely
  const parseTimeToMin = (tStr: string) => {
    const firstPart = tStr.split("-")[0].trim();
    const [h, m] = firstPart.split(".").map(Number);
    return (h || 0) * 60 + (m || 0);
  };

  return resultRows.sort((a, b) => parseTimeToMin(a.timeSlot) - parseTimeToMin(b.timeSlot));
}
