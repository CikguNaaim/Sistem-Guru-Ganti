import React, { useState, useMemo, useEffect } from "react";
import { getTeachers, dropdownTeachers } from "./data/timetableParser";
import { AbsenceRecord, GantiRow } from "./types";
import { generateGantiSchedule, getDayDetails } from "./utils/scheduler";
import { 
  Calendar, 
  User, 
  AlertCircle, 
  Trash2, 
  Plus, 
  Printer, 
  FileText, 
  UserCheck, 
  Clock, 
  BookOpen, 
  TrendingDown, 
  HelpCircle,
  CheckCircle2,
  Trash
} from "lucide-react";

export default function App() {
  // Available reasons as requested by user
  const reasonsDropdown = [
    "Cuti Rehat",
    "Cuti Rehat Khas",
    "Cuti Sakit",
    "Cuti Anak Sakit",
    "Cuti Umrah",
    "Cuti Haji",
    "Cuti Tanpa Rekod",
    "Mesyuarat",
    "Taklimat",
    "Kursus",
    "Seminar",
    "Bengkel",
    "Guru Pengiring Pertandingan",
    "Pegawai Sukan",
    "Petugas Rasmi",
    "Inovasi",
    "Penceramah",
    "Program"
  ];

  // State
  // Default to 29 August 2025 (Jumaat) as shown in user specimen format
  const [selectedDate, setSelectedDate] = useState<string>("2025-08-29");
  
  // Preload default absences on 2025-08-29 to immediately present a populated interactive environment
  const [absences, setAbsences] = useState<AbsenceRecord[]>([
    {
      id: "abs-1",
      date: "2025-08-29",
      dayName: "JUMAAT",
      teacherName: "MOHD SYAKIRIN SHAMSUDIN",
      reason: "Mesyuarat",
      statusGanti: "Perlu diganti"
    },
    {
      id: "abs-2",
      date: "2025-08-29",
      dayName: "JUMAAT",
      teacherName: "SITI NURHALIZAH BINTI RAZLAN",
      reason: "Cuti Sakit",
      statusGanti: "Perlu diganti"
    }
  ]);

  // Form input states
  const [formTeacher, setFormTeacher] = useState<string>(dropdownTeachers[0]);
  const [formReason, setFormReason] = useState<string>(reasonsDropdown[0]);
  const [formStatus, setFormStatus] = useState<"Perlu diganti" | "Tidak Perlu diganti">("Perlu diganti");

  // Keep track of user's custom overrides for substitute teachers
  // Key: `absenceId-timeSlot` -> Value: chosen replacement teacher's name
  const [customAssignments, setCustomAssignments] = useState<Record<string, string>>({});

  // Dynamic details of the day
  const { dayKey, dayMalay } = useMemo(() => getDayDetails(selectedDate), [selectedDate]);

  // List of active teachers parsed from CSV
  const teachers = useMemo(() => getTeachers(), []);

  // When date changes, reset the custom overrides to keep assignment search fresh
  useEffect(() => {
    setCustomAssignments({});
  }, [selectedDate]);

  // Add an absence record
  const handleAddAbsence = (e: React.FormEvent) => {
    e.preventDefault();

    // Prevent duplicate entries for the same teacher on the same date
    const exists = absences.some(
      a => a.teacherName === formTeacher && a.date === selectedDate
    );
    if (exists) {
      alert(`Rekod ketidakhadiran bagi ${formTeacher} pada tarikh ini sudah wujud.`);
      return;
    }

    const { dayKey: computedDay } = getDayDetails(selectedDate);

    const newRecord: AbsenceRecord = {
      id: `abs-${Date.now()}`,
      date: selectedDate,
      dayName: computedDay,
      teacherName: formTeacher,
      reason: formReason,
      statusGanti: formStatus
    };

    setAbsences([...absences, newRecord]);
  };

  // Remove an absence record
  const handleRemoveAbsence = (id: string, teacherName: string) => {
    setAbsences(absences.filter(a => a.id !== id));
    
    // Clear associated custom overrides
    const updatedCustoms = { ...customAssignments };
    Object.keys(updatedCustoms).forEach(key => {
      if (key.startsWith(`${id}-`)) {
        delete updatedCustoms[key];
      }
    });
    setCustomAssignments(updatedCustoms);
  };

  // Filter absences for currently selected date
  const selectedDateAbsences = useMemo(() => {
    return absences.filter(a => a.date === selectedDate);
  }, [absences, selectedDate]);

  // Auto-generate the raw substitute rows from the scheduler engine
  const baseGantiRows = useMemo(() => {
    return generateGantiSchedule(selectedDateAbsences, selectedDate);
  }, [selectedDateAbsences, selectedDate]);

  // Build the final ganti rows with user custom choices applied
  const finalGantiRows = useMemo(() => {
    return baseGantiRows.map(row => {
      const overrideKey = `${row.absenceId}-${row.timeSlot}`;
      const overridenTeacher = customAssignments[overrideKey];
      
      return {
        ...row,
        assignedTeacherName: overridenTeacher !== undefined ? overridenTeacher : row.assignedTeacherName
      };
    });
  }, [baseGantiRows, customAssignments]);

  // Handle dropdown selection (manual overrides)
  const handleOverrideTeacher = (rowId: string, absenceId: string, timeSlot: string, teacherName: string) => {
    const key = `${absenceId}-${timeSlot}`;
    setCustomAssignments(prev => ({
      ...prev,
      [key]: teacherName
    }));
  };

  // Clear/Padam ganti teacher for a row
  const handleClearGanti = (absenceId: string, timeSlot: string) => {
    const key = `${absenceId}-${timeSlot}`;
    setCustomAssignments(prev => ({
      ...prev,
      [key]: "" // Blank represents deleted/no cover
    }));
  };

  // Group final ganti rows by absent teacher for segregated presentation as requested
  const gantiByAbsentTeacher = useMemo(() => {
    const groups: Record<string, typeof finalGantiRows> = {};
    for (const record of selectedDateAbsences) {
      if (record.statusGanti === "Perlu diganti") {
        groups[record.teacherName] = [];
      }
    }
    for (const row of finalGantiRows) {
      if (groups[row.absentTeacherName]) {
        groups[row.absentTeacherName].push(row);
      }
    }
    return groups;
  }, [finalGantiRows, selectedDateAbsences]);

  // Format Malay Date elegantly for document headers
  const formattedDateMalay = useMemo(() => {
    if (!selectedDate) return "";
    const dateObj = new Date(selectedDate);
    const dayNum = dateObj.getDate();
    const months = [
      "Januari", "Februari", "Mac", "April", "Mei", "Jun", 
      "Julai", "Ogos", "September", "Oktober", "November", "Disember"
    ];
    const monthName = months[dateObj.getMonth()];
    const yearNum = dateObj.getFullYear();
    return `${dayNum} ${monthName} ${yearNum} (${dayMalay})`;
  }, [selectedDate, dayMalay]);

  // Print PDF triggers dynamic title matching for beautiful PDF naming on saving
  const handlePrint = () => {
    const formattedTitle = `Jadual Guru Ganti ${selectedDate.split("-").reverse().join(" ")}`;
    const originalTitle = document.title;
    
    // Set dynamic HTML page title during window.print so browser suggests this as the PDF filename!
    document.title = formattedTitle;
    window.print();
    // Restore
    document.title = originalTitle;
  };

  return (
    <div className="min-h-screen bg-[#fdfdfd] font-sans text-slate-800 flex flex-col justify-between">
      
      {/* 1. Royal Yellowish Glow Header (NO-PRINT layer) */}
      <header id="app-header" className="no-print flex items-center justify-between px-8 py-5 shadow-md bg-gradient-to-r from-white via-[#fff9e6] to-[#ffcc00] border-b-4 border-[#e6b800] gap-4">
        <div className="flex items-center gap-4">
          <img 
            src="https://i.postimg.cc/fb8r7nFB/Lencana-SKJB.png" 
            alt="Logo SKJB" 
            className="h-16 w-auto drop-shadow-sm"
            referrerPolicy="no-referrer"
          />
          <div>
            <h1 className="text-2xl font-bold text-[#4a3a00] uppercase tracking-tight">Sistem Guru Ganti</h1>
            <p className="text-xs font-semibold text-[#8a7a40] uppercase">Pengurusan Kurikulum • SK Jaya Baru Kinabatangan</p>
          </div>
        </div>
        <div className="text-right">
          <div className="text-sm font-bold text-[#4a3a00] uppercase tracking-wider">{dayKey || "HARI"}</div>
          <div className="text-lg font-bold text-[#6b5a1b]">{formattedDateMalay || "Tiada Tarikh"}</div>
        </div>
      </header>

      {/* Main Content Grid */}
      <main className="max-w-7xl w-full mx-auto p-4 md:p-6 flex-grow grid grid-cols-1 lg:grid-cols-12 gap-6 no-print">
        
        {/* LEFT COLUMN: Steps 1 (4 cols area in design grid) */}
        <section className="lg:col-span-5 flex flex-col gap-6">
          
          {/* Tarikh Operasi Card */}
          <div className="bg-white rounded-xl shadow-sm border border-yellow-250 overflow-hidden flex flex-col">
            <div className="bg-[#fff9e6] px-4 py-2.5 border-b border-yellow-250 flex items-center gap-2">
              <Calendar className="text-[#4a3a00] h-4.5 w-4.5" />
              <h3 className="font-bold text-[#4a3a00] text-xs uppercase tracking-wider">TETAPKAN TARIKH OPERASI</h3>
            </div>
            
            <div className="p-4 space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="date-picker-input" className="text-[10px] uppercase font-bold text-gray-500">Tarikh</label>
                  <input 
                    id="date-picker-input"
                    type="date" 
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="w-full text-xs border border-gray-300 rounded p-1.5 bg-gray-50 outline-none focus:ring-1 focus:ring-yellow-400 transition-all font-medium"
                  />
                </div>
                <div>
                  <label htmlFor="day-display-input" className="text-[10px] uppercase font-bold text-gray-500">Hari Persekolahan</label>
                  <input 
                    id="day-display-input"
                    type="text" 
                    value={dayMalay} 
                    readOnly 
                    className="w-full text-xs border border-gray-300 rounded p-1.5 bg-gray-200 text-gray-600 font-bold outline-none cursor-not-allowed"
                  />
                </div>
              </div>
              
              <div className="bg-[#fff9e6]/50 border border-yellow-200 rounded-lg p-3 flex items-start gap-2.5">
                <Clock className="text-[#8a7a40] h-4 w-4 shrink-0 mt-0.5" />
                <div className="text-xs text-[#6b5a1b] leading-relaxed">
                  Status operasi sistem: <strong className="font-bold text-[#4a3a00]">Aktif</strong> pada hari <span className="font-bold">{dayMalay}</span>.
                  {(dayKey === "SABTU" || dayKey === "AHAD") && (
                    <p className="text-red-650 font-bold mt-1">⚠️ Hari Minggu Terpilih! Sila tukar ke hari persekolahan (Isnin - Jumaat).</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Step 1: Maklumat Ketidakhadiran */}
          <div className="bg-white rounded-xl shadow-sm border border-yellow-200 overflow-hidden flex flex-col">
            <div className="bg-[#fff9e6] px-4 py-2.5 border-b border-yellow-200">
              <h2 className="text-xs font-bold text-[#4a3a00] flex items-center gap-2">
                <span className="bg-yellow-400 text-white w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-extrabold">1</span>
                MAKLUMAT KETIDAKHADIRAN
              </h2>
            </div>
            
            <form onSubmit={handleAddAbsence} className="p-4 space-y-3">
              <div>
                <label htmlFor="absent-teacher-select" className="text-[10px] uppercase font-bold text-gray-500 block mb-1">Nama Guru Tidak Hadir</label>
                <select 
                  id="absent-teacher-select"
                  value={formTeacher}
                  onChange={(e) => setFormTeacher(e.target.value)}
                  className="w-full text-xs border border-gray-350 rounded p-1.5 bg-gray-50 outline-none focus:border-yellow-400 transition-colors font-medium text-slate-900"
                >
                  {dropdownTeachers.map(name => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="absent-reason-select" className="text-[10px] uppercase font-bold text-gray-500 block mb-1">Sebab Ketidakhadiran</label>
                <select 
                  id="absent-reason-select"
                  value={formReason}
                  onChange={(e) => setFormReason(e.target.value)}
                  className="w-full text-xs border border-gray-350 rounded p-1.5 bg-gray-50 outline-none focus:border-yellow-400 transition-colors text-slate-800"
                >
                  {reasonsDropdown.map(r => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>

              <div className="flex gap-4 items-center">
                <span className="text-[10px] uppercase font-bold text-gray-500">Status:</span>
                <label className="flex items-center gap-1.5 text-xs text-slate-800 cursor-pointer font-bold select-none">
                  <input 
                    type="radio" 
                    checked={formStatus === "Perlu diganti"} 
                    onChange={() => setFormStatus("Perlu diganti")}
                    className="accent-yellow-600 h-3.5 w-3.5" 
                  /> 
                  Perlu Ganti
                </label>
                <label className="flex items-center gap-1.5 text-xs text-slate-500 cursor-pointer font-medium select-none">
                  <input 
                    type="radio" 
                    checked={formStatus === "Tidak Perlu diganti"} 
                    onChange={() => setFormStatus("Tidak Perlu diganti")}
                    className="accent-slate-550 h-3.5 w-3.5" 
                  /> 
                  Senyap / Tiada Gantian
                </label>
              </div>

              <button 
                type="submit"
                disabled={dayKey === "SABTU" || dayKey === "AHAD"}
                className="w-full bg-yellow-500 hover:bg-yellow-600 text-white font-bold py-2 rounded text-xs transition shadow-md uppercase tracking-wider flex items-center justify-center gap-1"
              >
                <Plus className="h-4 w-4" /> Tambah Rekod
              </button>
            </form>
          </div>

          {/* Keberadaan Guru List Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 flex flex-col">
            <div className="bg-gray-50 px-4 py-2 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-[10px] font-bold text-gray-600 uppercase tracking-widest">Keberadaan Guru ({selectedDateAbsences.length})</h2>
              <span className="text-[9px] font-mono text-slate-400 font-bold">{selectedDate}</span>
            </div>
            
            {selectedDateAbsences.length === 0 ? (
              <div className="p-6 text-center">
                <AlertCircle className="text-gray-300 mx-auto h-8 w-8 mb-1.5" />
                <p className="text-xs text-gray-450 italic">Tiada guru dilaporkan tidak hadir pada tarikh ini.</p>
              </div>
            ) : (
              <div className="p-2 overflow-y-auto max-h-56">
                <table className="w-full text-[10px] border-collapse table-fixed">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="p-1.5 text-left border border-gray-150 font-bold text-gray-600 w-[50%]">Guru</th>
                      <th className="p-1.5 text-left border border-gray-150 font-bold text-gray-600 w-[35%]">Sebab</th>
                      <th className="p-1.5 text-center border border-gray-150 font-bold text-gray-600 w-[15%]">Batal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedDateAbsences.map((rec) => (
                      <tr key={rec.id} className="bg-yellow-50/40 hover:bg-yellow-50 transition-colors">
                        <td className="p-1.5 border border-gray-150 font-medium text-slate-900 truncate">
                          {rec.teacherName}
                          {rec.statusGanti !== "Perlu diganti" && (
                            <span className="ml-1 text-[8px] bg-slate-200 text-slate-600 px-1 py-0.2 rounded font-normal">Tiada Ganti</span>
                          )}
                        </td>
                        <td className="p-1.5 border border-gray-150 italic text-slate-600 truncate">{rec.reason}</td>
                        <td className="p-1.5 border border-gray-150 text-center">
                          <button 
                            type="button" 
                            onClick={() => handleRemoveAbsence(rec.id, rec.teacherName)}
                            className="text-red-500 font-extrabold hover:text-red-700 hover:scale-110 transition-transform px-1.5"
                          >
                            ×
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>



        </section>

        {/* RIGHT COLUMN: Step 2: Generated Substitute Schedule & Draft (8 cols area in design grid) */}
        <section className="lg:col-span-7 flex flex-col gap-6">
          
          {/* Jadual Ganti Dicadangkan Card */}
          <div className="bg-white rounded-xl shadow-sm border border-yellow-200 overflow-hidden flex flex-col flex-1">
            <div className="bg-[#fff9e6] px-4 py-3 border-b border-yellow-200 flex justify-between items-center">
              <h2 className="text-sm font-bold text-[#4a3a00] flex items-center gap-2">
                <span className="bg-yellow-400 text-white w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-extrabold">2</span>
                JADUAL GANTI DICADANGKAN
              </h2>
              {dayKey !== "SABTU" && dayKey !== "AHAD" && selectedDateAbsences.some(a => a.statusGanti === "Perlu diganti") && (
                <button 
                  type="button" 
                  onClick={handlePrint}
                  className="bg-white border border-yellow-400 text-[#4a3a00] px-3 py-1 rounded text-[10px] font-bold hover:bg-yellow-50 shadow-sm transition-all"
                >
                  REGENERATE / CETAK
                </button>
              )}
            </div>
            
            <div className="p-4 flex flex-col gap-5 overflow-y-auto">
              
              {/* Holiday or Empty Conditions */}
              {(dayKey === "SABTU" || dayKey === "AHAD") ? (
                <div className="p-8 text-center bg-yellow-50/20 border border-yellow-100 rounded-xl">
                  <AlertCircle className="text-yellow-600 mx-auto h-10 w-10 mb-2" />
                  <h4 className="font-bold text-yellow-900 text-sm">Hujung Minggu Terpilih</h4>
                  <p className="text-xs text-yellow-850 mt-1 max-w-sm mx-auto">Sila pilih tarikh hari bekerja (Isnin hingga Jumaat) pada kalendar sebelah kiri untuk menguruskan jadual guru ganti.</p>
                </div>
              ) : selectedDateAbsences.filter(a => a.statusGanti === "Perlu diganti").length === 0 ? (
                <div className="p-8 text-center bg-gray-50 border border-dashed border-gray-200 rounded-xl">
                  <UserCheck className="text-gray-450 mx-auto h-12 w-12 mb-3" />
                  <h4 className="font-bold text-gray-750 text-sm">Semua Guru Hadir / Tiada Ganti Diperlukan</h4>
                  <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">Masukkan laporan ketidakhadiran guru dengan status "Perlu diganti" bagi memulakan agihan jadual pintar.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {Object.keys(gantiByAbsentTeacher).map(absentTeacherName => {
                    const rows = gantiByAbsentTeacher[absentTeacherName];
                    
                    return (
                      <div key={absentTeacherName} className="border rounded-lg overflow-hidden border-yellow-100 bg-white">
                        <div className="bg-yellow-50 px-3 py-2 flex justify-between items-center border-b border-yellow-100">
                          <span className="text-xs font-bold text-[#4a3a00] uppercase">GURU: {absentTeacherName}</span>
                          <span className="text-[10px] text-gray-550 uppercase font-semibold">Jadual Automatik (Slot 30 Minit)</span>
                        </div>
                        
                        {rows.length === 0 ? (
                          <div className="p-3 text-xs text-slate-500 italic text-center">
                            Tiada jadual mengajar aktif yang dilaporkan pada hari ini.
                          </div>
                        ) : (
                          <div className="overflow-x-auto">
                            <table className="w-full text-xs text-left border-collapse">
                              <thead className="bg-[#fcfbf7] text-[10px] uppercase text-[#6b5a1b]">
                                <tr>
                                  <th className="px-3 py-2 border-b border-yellow-100 w-[25%] font-bold">Waktu</th>
                                  <th className="px-3 py-2 border-b border-yellow-100 w-[25%] font-bold">Kelas/Subjek</th>
                                  <th className="px-3 py-2 border-b border-yellow-100 w-[35%] font-bold">Guru Ganti</th>
                                  <th className="px-3 py-2 border-b border-yellow-100 text-center w-[15%] font-bold">Beban</th>
                                  <th className="px-3 py-2 border-b border-yellow-100 text-center w-[10%] font-bold">Batal</th>
                                </tr>
                              </thead>
                              <tbody>
                                {rows.map((row) => {
                                  const overrideKey = `${row.absenceId}-${row.timeSlot}`;
                                  const isUserOverridden = customAssignments[overrideKey] !== undefined;

                                  // Check if assigned teacher is a GPK (Barisan Pentadbir)
                                  const isGPK = row.assignedTeacherName && [
                                    "SALMAH BINTI AHMAD", 
                                    "DAWIS BIN GHANI", 
                                    "DARYATI BINTI SAMSUDIN", 
                                    "KHAIRUL NAA'IM BIN MD JAAFAR"
                                  ].some(name => row.assignedTeacherName.toUpperCase().includes(name));

                                  return (
                                    <tr key={row.id} className="hover:bg-yellow-50/20 border-b border-yellow-50/60 font-sans transition-colors">
                                      <td className="px-3 py-2.5 font-mono text-xs text-slate-650">{row.timeSlot}</td>
                                      <td className="px-3 py-2.5 font-bold text-[#4a3a00]">{row.subjectClass || "-"}</td>
                                      <td className="px-3 py-1.5">
                                        {row.eligibleTeachers.length === 0 ? (
                                          <span className="text-[10px] text-red-500 font-bold uppercase">Tiada Guru Free</span>
                                        ) : (
                                          <select
                                            aria-label={`Ubah guru ganti kelas ${row.timeSlot}`}
                                            value={row.assignedTeacherName}
                                            onChange={(e) => handleOverrideTeacher(row.id, row.absenceId, row.timeSlot, e.target.value)}
                                            className={`w-full bg-transparent border-b border-dotted py-0.5 outline-none text-xs font-semibold ${
                                              isGPK 
                                                ? "text-blue-600 border-blue-300 font-bold" 
                                                : isUserOverridden && row.assignedTeacherName !== ""
                                                ? "text-yellow-600 border-yellow-400 font-bold"
                                                : "text-slate-800 border-[#e6b800]/50"
                                            }`}
                                          >
                                            <option value="">-- Kosong --</option>
                                            {row.eligibleTeachers.map(el => (
                                              <option key={el.name} value={el.name}>
                                                {el.name} ({el.teachCount} Masa) {el.name === row.eligibleTeachers[0].name ? " ★ CADANGAN" : ""}
                                              </option>
                                            ))}
                                          </select>
                                        )}
                                      </td>
                                      <td className="px-3 py-2.5 text-center">
                                        <span className={`text-[9px] px-1.5 py-0.2 rounded font-bold ${
                                          isGPK ? "bg-blue-50 text-blue-700" : "bg-gray-100 text-gray-500"
                                        }`}>
                                          {isGPK ? "GPK (Low)" : "Normal"}
                                        </span>
                                      </td>
                                      <td className="px-3 py-2.5 text-center">
                                        {row.assignedTeacherName && (
                                          <button 
                                            type="button"
                                            onClick={() => handleClearGanti(row.absenceId, row.timeSlot)}
                                            className="text-red-400 hover:text-red-600 text-xs font-bold"
                                            title="Batal tugasan slot ganti ini"
                                          >
                                            🗑️
                                          </button>
                                        )}
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Word-like Document Draf & Signatures Export block */}
              {dayKey !== "SABTU" && dayKey !== "AHAD" && selectedDateAbsences.some(a => a.statusGanti === "Perlu diganti") && (
                <div className="mt-4 pt-4 border-t border-gray-200 flex flex-col sm:flex-row justify-between items-end gap-6 text-xs text-gray-650">
                  <div className="space-y-4">
                    <div>
                      <p className="font-medium">Disediakan Oleh,</p>
                      <div className="mt-8">
                        <p className="font-bold underline">____________________________</p>
                        <p className="font-bold text-slate-800">(SALMAH BINTI AHMAD)</p>
                        <p className="text-[10px] font-medium text-gray-500">PENOLONG KANAN PENTADBIRAN</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2 w-full sm:w-auto">
                    <button 
                      type="button"
                      onClick={handlePrint}
                      className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-3 bg-[#e6b800] hover:bg-[#ffcc00] text-[#4a3a00] rounded-lg font-bold shadow-md transition active:scale-95 text-xs tracking-wider"
                    >
                      <span>📄</span> JANA PDF JADUAL GANTI
                    </button>
                    <button 
                      type="button"
                      onClick={() => window.print()} 
                      className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-3 bg-gray-800 text-white rounded-lg font-bold shadow-md hover:bg-black transition active:scale-95 text-xs tracking-wider"
                    >
                      <span>🖨️</span> CETAK TERUS
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Draf Paparan Cetakan Section (Resembles word layout) */}
          {dayKey !== "SABTU" && dayKey !== "AHAD" && selectedDateAbsences.some(a => a.statusGanti === "Perlu diganti") && (
            <div className="bg-slate-100 rounded-xl p-4 border border-slate-200 shadow-inner">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-yellow-600" />
                DRAF PAPARAN SEBELUM CETAKAN
              </p>

              <div 
                id="doc-preview" 
                className="bg-white border border-yellow-200 shadow-md p-6 sm:p-8 max-w-full overflow-hidden text-slate-950 text-xs font-sans rounded"
                style={{ minHeight: "230mm", position: "relative" }}
              >
                {/* School Letterhead */}
                <div className="flex items-center gap-4 border-b-2 border-[#e6b800] pb-4 mb-4">
                  <img 
                    src="https://i.postimg.cc/fb8r7nFB/Lencana-SKJB.png" 
                    alt="Logo" 
                    className="h-14 w-auto object-contain"
                  />
                  <div className="text-left">
                    <h2 className="text-xs sm:text-sm font-bold tracking-tight text-[#4a3a00]">SK JAYA BARU KINABATANGAN</h2>
                    <p className="text-[10px] text-gray-500">Peti Surat 79, 90200 Kinabatangan, Sabah</p>
                    <p className="text-[9px] font-bold text-[#8a7a40] uppercase">PENGURUSAN KURIKULUM • SISTEM GURU GANTI BERSEPADU</p>
                  </div>
                </div>

                {/* PDF Title */}
                <div className="text-center mb-6">
                  <h1 className="text-sm font-extrabold text-slate-900 uppercase tracking-wide">
                    JADUAL GURU GANTI SK JAYA BARU
                  </h1>
                  <p className="text-xs font-bold text-slate-600 mt-1">
                    Tarikh: {formattedDateMalay}
                  </p>
                </div>

                {/* Absent Teachers List */}
                <div className="mb-4 bg-[#fff9e6]/40 border border-yellow-250 p-3 rounded">
                  <p className="text-[10px] font-bold text-yellow-900 uppercase tracking-widest mb-1.5">SENARAI GURU TIDAK HADIR PERLU GANTI:</p>
                  <ul className="space-y-1 list-inside list-disc">
                    {selectedDateAbsences
                      .filter(a => a.statusGanti === "Perlu diganti")
                      .map((abs, idx) => (
                        <li key={abs.id} className="text-xs font-bold text-slate-800">
                          {idx + 1}. {abs.teacherName} (Sebab: {abs.reason})
                        </li>
                      ))
                    }
                  </ul>
                </div>

                {/* Combined Schedules separated by teacher */}
                <div className="space-y-6">
                  {Object.keys(gantiByAbsentTeacher).map(absentTeacherName => {
                    const rows = gantiByAbsentTeacher[absentTeacherName];
                    if (rows.length === 0) return null;

                    return (
                      <div key={absentTeacherName} className="space-y-2 border border-yellow-100 rounded p-3 bg-white">
                        <p className="text-xs font-extrabold text-[#4a3a00] border-b border-yellow-200 pb-1 flex items-center justify-between uppercase">
                          <span>JADUAL GURU GANTI BAGI: {absentTeacherName}</span>
                        </p>
                        <table className="w-full text-left text-xs border-collapse font-sans">
                          <thead>
                            <tr className="bg-yellow-50 text-[#4a3a00] font-bold border-b border-[#e6b800]">
                              <th className="py-1 px-2 border border-yellow-100 w-[25%] font-extrabold">WAKTU (SESI)</th>
                              <th className="py-1 px-2 border border-yellow-100 w-[30%] font-extrabold">SUBJEK / KELAS</th>
                              <th className="py-1 px-2 border border-yellow-100 w-[45%] font-extrabold">GURU PENGGANTI</th>
                            </tr>
                          </thead>
                          <tbody>
                            {rows.map(row => (
                              <tr key={row.id} className="border-b border-slate-200">
                                <td className="py-1.5 px-2 border border-slate-200 font-mono text-[11px] text-slate-800">{row.timeSlot}</td>
                                <td className="py-1.5 px-2 border border-slate-200 font-bold text-slate-900">{row.subjectClass}</td>
                                <td className="py-1.5 px-2 border border-slate-200">
                                  {row.assignedTeacherName ? (
                                    <span className="font-bold text-slate-950 uppercase">{row.assignedTeacherName}</span>
                                  ) : (
                                    <span className="text-slate-400 italic font-mono">- Kosong / Menunggu -</span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    );
                  })}
                </div>

                {/* Sign off inside mock Word container */}
                <div className="grid grid-cols-2 gap-4 mt-8 pt-6 border-t border-gray-200">
                  <div className="text-left font-sans text-[10px] space-y-9">
                    <div>
                      <p className="font-medium text-slate-700">Disediakan Oleh ,</p>
                    </div>
                    <div className="leading-tight">
                      <p className="font-extrabold text-slate-900 uppercase">____________________________</p>
                      <p className="font-bold text-slate-950 mt-1">(SALMAH BINTI AHMAD)</p>
                      <p className="text-slate-600 font-medium text-[9px]">PENOLONG KANAN PENTADBIRAN</p>
                    </div>
                  </div>

                  <div className="text-right flex flex-col justify-end">
                    <p className="text-[10px] text-slate-400 font-medium italic">© Pengurusan Kurikulum SK Jaya Baru Kinabatangan</p>
                    <p className="text-[9px] text-slate-400 font-semibold tracking-wider uppercase mt-0.5">Kegunaan Dalaman Sahaja</p>
                  </div>
                </div>

              </div>
            </div>
          )}

        </section>

      </main>

      {/* 2. PRINT-ONLY LAYER: High-fidelity document formatted exactly for printing (hides in browser view, displays in print) */}
      <div className="print-only hidden print:block bg-white text-black p-0 w-full" id="printable-area">
        {/* Letterhead */}
        <div className="flex items-center gap-4 border-b-4 border-black pb-4 mb-6">
          <img 
            src="https://i.postimg.cc/fb8r7nFB/Lencana-SKJB.png" 
            alt="Logo" 
            className="h-20 w-auto object-contain"
            referrerPolicy="no-referrer"
          />
          <div className="text-left">
            <h2 className="text-lg font-bold tracking-tight text-black">SK JAYA BARU KINABATANGAN</h2>
            <p className="text-xs text-stone-600">Peti Surat 79, 90200 Kinabatangan, Sabah</p>
            <p className="text-[10px] font-bold text-stone-700 uppercase tracking-widest mt-0.5">PENGURUSAN KURIKULUM | SISTEM GURU GANTI</p>
          </div>
        </div>

        {/* PDF Title */}
        <div className="text-center mb-8">
          <h1 className="text-xl font-bold uppercase tracking-wide text-black bg-stone-100 py-1 border border-black">
            JADUAL GURU GANTI SK JAYA BARU
          </h1>
          <p className="text-sm font-bold text-stone-800 mt-2">
            Tarikh Gantian: {formattedDateMalay}
          </p>
        </div>

        {/* Absent Teachers List */}
        <div className="mb-6 bg-stone-50 border border-stone-300 p-4 rounded text-xs leading-relaxed">
          <p className="font-bold text-black uppercase tracking-wider mb-2">Maklumat Guru Tidak Hadir:</p>
          <ul className="space-y-1 list-inside list-decimal">
            {selectedDateAbsences
              .filter(a => a.statusGanti === "Perlu diganti")
              .map((abs) => (
                <li key={abs.id} className="font-semibold text-stone-900 text-xs">
                  {abs.teacherName} — SEBAB: {abs.reason} ({abs.statusGanti})
                </li>
              ))
            }
          </ul>
        </div>

        {/* Combined Schedules separated by teacher */}
        <div className="space-y-8">
          {Object.keys(gantiByAbsentTeacher).map(absentTeacherName => {
            const rows = gantiByAbsentTeacher[absentTeacherName];
            if (rows.length === 0) return null;

            return (
              <div key={absentTeacherName} className="space-y-3">
                <p className="text-xs font-extrabold text-black uppercase border-b-2 border-black pb-1.5 tracking-wider">
                  JADUAL GANTI BAGI : {absentTeacherName}
                </p>
                <table className="w-full text-left text-xs border-collapse border border-black font-sans">
                  <thead>
                    <tr className="bg-stone-100 text-black font-bold border-b border-black">
                      <th className="py-1 px-2 border border-black w-[25%] font-extrabold uppercase">WAKTU (SESI)</th>
                      <th className="py-1 px-2 border border-black w-[30%] font-extrabold uppercase">KELAS &amp; SUBJEK</th>
                      <th className="py-1 px-2 border border-black w-[45%] font-extrabold uppercase">GURU GANTI MASUK</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map(row => (
                      <tr key={row.id} className="border-b border-stone-400">
                        <td className="py-1.5 px-2 border border-black font-mono font-bold text-stone-800">{row.timeSlot}</td>
                        <td className="py-1.5 px-2 border border-black font-extrabold text-stone-955">{row.subjectClass || "-"}</td>
                        <td className="py-1.5 px-2 border border-black font-bold uppercase">
                          {row.assignedTeacherName ? (
                            <span className="font-black text-black">{row.assignedTeacherName}</span>
                          ) : (
                            <span className="text-stone-450 italic">- TIADA GURU GANTI -</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })}
        </div>

        {/* Footer and Sign Off */}
        <div className="grid grid-cols-2 gap-4 mt-16 pt-8 border-t border-black">
          <div className="text-left font-sans text-xs space-y-12">
            <div>
              <p className="font-bold text-stone-850">Disediakan Oleh ,</p>
            </div>
            <div className="leading-tight">
              <p className="font-extrabold text-black">____________________________</p>
              <p className="font-bold text-black mt-2">(SALMAH BINTI AHMAD)</p>
              <p className="text-stone-600 font-bold text-xs uppercase">PENOLONG KANAN PENTADBIRAN</p>
            </div>
          </div>

          <div className="text-right flex flex-col justify-end text-stone-400 text-xs font-medium">
            <p className="italic">© Pengurusan Kurikulum SK Jaya Baru Kinabatangan</p>
            <p className="font-bold uppercase text-[10px] tracking-widest mt-0.5">Kegunaan Dalaman Sahaja</p>
          </div>
        </div>
      </div>

      {/* 3. Footer Bar */}
      <footer className="no-print bg-gray-100 border-t px-8 py-3 flex flex-col sm:flex-row justify-between items-center text-[10px] text-gray-500 gap-2">
        <p>© 2025 Pengurusan Kurikulum SK Jaya Baru Kinabatangan | Kegunaan Dalaman Sahaja</p>
        <p className="font-mono uppercase">SYSTEM_ID: GG-2025-08-29</p>
      </footer>

    </div>
  );
}
