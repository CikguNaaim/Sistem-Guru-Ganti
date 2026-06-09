import { rawAnalisisCsv, rawTimetablesCsv } from "./rawCsvData";
import { Teacher, TeacherTimetable, DailyTeachingCounts, TimetableSlot } from "../types";

// Dropdown names requested by user
export const dropdownTeachers = [
  "ZAFREE BIN HJ SHAHIRIN",
  "SALMAH BINTI AHMAD",
  "DARYATI BINTI SAMSUDIN",
  "DAWIS BIN GHANI",
  "ROSMADI BIN AHMAD",
  "MASTIAH BINTI MADALI",
  "DAYANG ZULIANAH BINTI SALEH",
  "SITI NORZAMAH BINTI ABDUL",
  "SITI NURHALIZAH BINTI RAZLAN",
  "MUHD NASRUN BIN MD SALEH",
  "MOHD ZAKY RIDHWAN BIN KAMAROLZAMAN",
  "NUR ASILAH BINTI ABDUL NAIN",
  "MUHD KHAIRUL NAA’IM BIN PENCHARI",
  "AIZA HUSNA BINTI A RAHIM",
  "JUMIATI BINTI SULTA",
  "MOHD SYAKIRIN SHAMSUDIN"
];

// Mapping from Dropdown to Analisis CSV row prefix
const dropdownToAnalisisPrefix: Record<string, string> = {
  "ZAFREE BIN HJ SHAHIRIN": "1,ZEFREE",
  "SALMAH BINTI AHMAD": "2,SALMAH BINTI AHMAD",
  "DAWIS BIN GHANI": "3,DAWIS BIN GHANI",
  "DARYATI BINTI SAMSUDIN": "4,DARYATI BINTI SAMSUDIN",
  "ROSMADI BIN AHMAD": "6,ROSMADI BIN AHMAD",
  "MASTIAH BINTI MADALI": "7,MASTIAH BINTI MADALI",
  "DAYANG ZULIANAH BINTI SALEH": "8,DAYANG ZULIANAH BINTI SALEH",
  "SITI NORZAMAH BINTI ABDUL": "9,SITI NORZAMAH BINTI ABDUL",
  "SITI NURHALIZAH BINTI RAZLAN": "10,SITI NURHALIZAH BINTI RAZLAN",
  "MUHD NASRUN BIN MD SALEH": "13,MUHD NASRUN BIN SALEH",
  "MOHD ZAKY RIDHWAN BIN KAMAROLZAMAN": "14,MOHD ZAKY RIDHWAN BIN KAMAROLZAMAN",
  "NUR ASILAH BINTI ABDUL NAIN": "12,NUR ASILAH BINTI ABDUL NAIN",
  "MUHD KHAIRUL NAA’IM BIN PENCHARI": "11,MUHD KHAIRUL NAIM B PENCHARI",
  "AIZA HUSNA BINTI A RAHIM": "15,AIZA HUSNA BINRI A RAHIM",
  "JUMIATI BINTI SULTA": "16,JUMIATI BINTI SULTA",
  "MOHD SYAKIRIN SHAMSUDIN": "5,MOHD SYAKIRIN "
};

// Mapping from Dropdown to Timetable CSV Header identifier
const dropdownToTimetableHeader: Record<string, string> = {
  "ZAFREE BIN HJ SHAHIRIN": "GB : ZEFREE",
  "SALMAH BINTI AHMAD": "GPK 1 : SALMAH AHMAD",
  "DAWIS BIN GHANI": "GPK HEM : ASDIAH,DAWIS GHANI",
  "DARYATI BINTI SAMSUDIN": "GPK KOKUM : DARYATI,DARYATI SAMSUDIN",
  "ROSMADI BIN AHMAD": "GURU : ROSMADI AHMAD",
  "MASTIAH BINTI MADALI": "GURU : MASTIAH MADALI",
  "DAYANG ZULIANAH BINTI SALEH": "GURU : DAYANG ZULIANAH ZULKIFLI",
  "SITI NORZAMAH BINTI ABDUL": "GURU : SITI NORZAMAH ABDUL",
  "SITI NURHALIZAH BINTI RAZLAN": "GURU : SITI NURHALIZA RAZLAN",
  "MUHD NASRUN BIN MD SALEH": "GURU : MUHD NASRUN MD SALEH",
  "MOHD ZAKY RIDHWAN BIN KAMAROLZAMAN": "GURU : M ZAKY RIDHWAN KAMAROLZAMAN",
  "NUR ASILAH BINTI ABDUL NAIN": "GURU : NUR ASILAH NAIN",
  "MUHD KHAIRUL NAA’IM BIN PENCHARI": "GURU : MUHD KHAIRUL NAA'IM PENCHARI",
  "AIZA HUSNA BINTI A RAHIM": "GURU : AIZA",
  "JUMIATI BINTI SULTA": "GURU: JUMIATI",
  "MOHD SYAKIRIN SHAMSUDIN": "GURU : MOHD SYAKIRIN SHAMSUDIN"
};

// Excluded list: AIZA, JUMIATI, ZEFREE
const excludedTeachers = [
  "ZAFREE BIN HJ SHAHIRIN",
  "AIZA HUSNA BINTI A RAHIM",
  "JUMIATI BINTI SULTA"
];

// Special GPK limits (30-min per day only): SALMAH (GPK 1), DAWIS (GPK HEM), DARYATI (GPK KOKO), MUHD KHAIRUL NAA’IM
const gpkTeachers = [
  "SALMAH BINTI AHMAD",
  "DAWIS BIN GHANI",
  "DARYATI BINTI SAMSUDIN",
  "MUHD KHAIRUL NAA’IM BIN PENCHARI"
];

// Parsed lists cached
let teachersCache: Teacher[] | null = null;

export function getTeachers(): Teacher[] {
  if (teachersCache) {
    return teachersCache;
  }

  // Parse Analisis counts first
  const analysisCounts: Record<string, DailyTeachingCounts> = {};
  const analysisLines = rawAnalisisCsv.split("\n");

  for (const officialName of dropdownTeachers) {
    const prefix = dropdownToAnalisisPrefix[officialName];
    // Find line starting with prefix
    const line = analysisLines.find(l => l.startsWith(prefix));
    if (line) {
      const parts = line.split(",");
      // parts[2]: Isnin, parts[3]: Selasa, parts[4]: Rabu, parts[5]: Khamis, parts[6]: Jumaat
      // Let's sanitize them to numbers
      analysisCounts[officialName] = {
        ISNIN: parseInt(parts[2]) || 0,
        SELASA: parseInt(parts[3]) || 0,
        RABU: parseInt(parts[4]) || 0,
        KHAMIS: parseInt(parts[5]) || 0,
        JUMAAT: parseInt(parts[6]) || 0,
      };
    } else {
      // For Pre-schools who have text "GURU PRA SEKOLAH"
      if (officialName === "AIZA HUSNA BINTI A RAHIM" || officialName === "JUMIATI BINTI SULTA") {
        analysisCounts[officialName] = {
          ISNIN: 6, // default busy
          SELASA: 6,
          RABU: 6,
          KHAMIS: 6,
          JUMAAT: 6,
        };
      } else {
        analysisCounts[officialName] = { ISNIN: 0, SELASA: 0, RABU: 0, KHAMIS: 0, JUMAAT: 0 };
      }
    }
  }

  // Parse Raw Timetables CSV
  const timetablesLines = rawTimetablesCsv.split("\n");
  const teacherBlocks: Record<string, string[]> = {};

  let currentTeacherHeader: string | null = null;
  for (const line of timetablesLines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    // Check if line is a header for one of our teachers
    const foundHeader = Object.values(dropdownToTimetableHeader).find(h => {
      // Match starts with or exact
      return trimmed.toUpperCase().startsWith(h.toUpperCase()) || trimmed.replace(/\s+/g, "").toUpperCase().startsWith(h.replace(/\s+/g, "").toUpperCase());
    });

    if (foundHeader) {
      // Find which dropdown name this header matches
      const matchedDropdown = Object.keys(dropdownToTimetableHeader).find(
        key => dropdownToTimetableHeader[key].toUpperCase() === foundHeader.toUpperCase()
      );
      if (matchedDropdown) {
        currentTeacherHeader = matchedDropdown;
        teacherBlocks[currentTeacherHeader] = [];
      }
    } else if (currentTeacherHeader) {
      // Add line to block if it's not a spacer separator
      if (!trimmed.startsWith(",,,,,") && !trimmed.startsWith("GB :") && !trimmed.startsWith("GPK ") && !trimmed.startsWith("GURU :") && !trimmed.startsWith("GURU:")) {
        teacherBlocks[currentTeacherHeader].push(line);
      }
    }
  }

  // Process rows of each teacher block
  const teachers: Teacher[] = [];

  for (const officialName of dropdownTeachers) {
    const block = teacherBlocks[officialName] || [];
    const counts = analysisCounts[officialName] || { ISNIN: 0, SELASA: 0, RABU: 0, KHAMIS: 0, JUMAAT: 0 };

    const timetable: TeacherTimetable = {
      ISNIN: [],
      SELASA: [],
      RABU: [],
      KHAMIS: [],
      JUMAAT: []
    };

    // Filter block lines that contain actual slots
    // Columns: [MonThuTime, ISNIN, SELASA, RABU, KHAMIS, JumaatTime, JUMAAT]
    // Header line is like: ",ISNIN,SELASA,RABU,KHAMIS,,JUMAAT" which has empty col 0
    const slotLines = block.filter(line => {
      const parts = line.split(",");
      const firstCol = parts[0]?.trim();
      return firstCol && /^\d/.test(firstCol); // starts with number (e.g. 6.50, 7.20, 10.10, etc.)
    });

    for (const line of slotLines) {
      const parts = line.split(",").map(p => p.trim());
      const monThuTime = parts[0] || "";
      const classIsnin = parts[1] || "";
      const classSelasa = parts[2] || "";
      const classRabu = parts[3] || "";
      const classKhamis = parts[4] || "";
      // parts[5] is Jumaat time
      const jumaatTime = parts[5] || "";
      const classJumaat = parts[6] || "";

      // Add to Isnin
      if (monThuTime && monThuTime !== "09.50-10.10") {
        timetable.ISNIN.push({ time: monThuTime, subject: classIsnin });
        timetable.SELASA.push({ time: monThuTime, subject: classSelasa });
        timetable.RABU.push({ time: monThuTime, subject: classRabu });
        timetable.KHAMIS.push({ time: monThuTime, subject: classKhamis });
      }

      // Add to Jumaat
      if (jumaatTime && jumaatTime !== "09.40-10.10") {
        timetable.JUMAAT.push({ time: jumaatTime, subject: classJumaat });
      }
    }

    // Sort timetable arrays chronologically
    // A helper to compare times "6.50-7.20" vs "11.10-11.40"
    const compareTimes = (a: string, b: string) => {
      const getMinutes = (tStr: string) => {
        const firstPart = tStr.split("-")[0].trim();
        const [h, m] = firstPart.split(".").map(Number);
        return (h || 0) * 60 + (m || 0);
      };
      return getMinutes(a) - getMinutes(b);
    };

    const days: (keyof TeacherTimetable)[] = ["ISNIN", "SELASA", "RABU", "KHAMIS", "JUMAAT"];
    for (const day of days) {
      timetable[day].sort((a, b) => compareTimes(a.time, b.time));
    }

    // Special fallback: Pre-schools AIZA and JUMIATI are mostly busy with PRA classes
    if (officialName === "AIZA HUSNA BINTI A RAHIM" || officialName === "JUMIATI BINTI SULTA") {
      // Ensure they have classes generated for PRA to keep them fully occupied
      const praSubject = "PRA2\nPRA";
      const standardMonThuTimes = [
        "6.50-7.20", "7.20-7.50", "7.50-8.20", "8.20-8.50", "8.50-9.20", "9.20-09.50",
        "10.10-10.40", "10.40-11.10", "11.10-11.40"
      ];
      const standardJumaatTimes = [
        "6.50-7.10", "7.10-7.40", "7.40-8.10", "8.10-8.40", "8.40-9.10", "10.10-10.30", "10.30-11.00", "11.00-11.30"
      ];

      for (const mtDay of ["ISNIN", "SELASA", "RABU", "KHAMIS"] as const) {
        timetable[mtDay] = standardMonThuTimes.map(time => ({
          time,
          subject: (officialName === "JUMIATI BINTI SULTA" && (time === "7.50-8.20" || time === "8.20-8.50") && mtDay === "SELASA") ? "" : praSubject
        }));
      }
      timetable.JUMAAT = standardJumaatTimes.map(time => ({
        time,
        subject: praSubject
      }));
    }

    teachers.push({
      id: officialName,
      name: officialName,
      shortName: dropdownToTimetableHeader[officialName] || officialName,
      teachingCounts: counts,
      timetable,
      isExcluded: excludedTeachers.includes(officialName),
      isGPK: gpkTeachers.includes(officialName)
    });
  }

  teachersCache = teachers;
  return teachers;
}
