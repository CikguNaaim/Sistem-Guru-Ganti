export interface DailyTeachingCounts {
  ISNIN: number;
  SELASA: number;
  RABU: number;
  KHAMIS: number;
  JUMAAT: number;
  [key: string]: number;
}

export interface TimetableSlot {
  time: string; // e.g. "6.50-7.20"
  subject: string; // e.g. "SN (6P)" or empty ""
}

export interface TeacherTimetable {
  ISNIN: TimetableSlot[];
  SELASA: TimetableSlot[];
  RABU: TimetableSlot[];
  KHAMIS: TimetableSlot[];
  JUMAAT: TimetableSlot[];
  [key: string]: TimetableSlot[];
}

export interface Teacher {
  id: string;
  name: string; // e.g. "SALMAH BINTI AHMAD"
  shortName: string; // e.g. "SALMAH" or "SALMAH AHMAD" used to cross reference
  teachingCounts: DailyTeachingCounts;
  timetable: TeacherTimetable;
  isExcluded: boolean; // Zefree, Aiza, Jumiati
  isGPK: boolean; // Salmah, Dawis, Daryati, Muhd Khairul Naim (GPK or special 30 min constraint)
}

export interface AbsenceRecord {
  id: string;
  date: string; // YYYY-MM-DD
  dayName: string; // "ISNIN" | "SELASA" | "RABU" | "KHAMIS" | "JUMAAT"
  teacherName: string;
  reason: string;
  statusGanti: "Perlu diganti" | "Tidak Perlu diganti";
}

export interface GantiRow {
  id: string;
  absenceId: string;
  absentTeacherName: string;
  timeSlot: string;
  subjectClass: string; // e.g. "MT (4C)"
  assignedTeacherName: string; // Name of substitute teacher, or ""
  eligibleTeachers: { name: string; teachCount: number }[]; // Teachers free during this slot
}
