"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { uid } from "uid"
import SubjectListItem from "./subject-list-item"

interface ConfigurationFormProps {
  collegeName: string
  onCollegeNameChange: (name: string) => void
  onGenerate: (schedule: any) => void
}

export default function ConfigurationForm({ collegeName, onCollegeNameChange, onGenerate }: ConfigurationFormProps) {
  const [db, setDb] = useState({
    periods: [],
    classes: [],
    subjects: [],
    lessons: [],
  })

  const [forms, setForms] = useState({
    collegeInstitute: "BMS College of Engineering",
    department: "Computer Science",
    academicYear: "2024-2025",
    periodName: "",
    periodStart: "",
    periodEnd: "",
    isBreak: false,
    className: "",
    classSection: "",
    classRooms: "", // Changed to classRooms for multiple classroom support
    subName: "",
    subSem: "1",
    subCreditsLec: "0",
    subCreditsTut: "0",
    subCreditsPrac: "0",
    subFaculty: "",
    subLabRooms: "",
    editingSubjectId: null as string | null,
    saturdayHalfDay: false,
    daysCount: "5",
    periodsCount: "6",
    classSem: "1",
  })

  const [savedPreferences, setSavedPreferences] = useState<any>(null)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const response = await fetch("/api/data")
      if (response.ok) {
        const data = await response.json()
        setDb(data)
      }
    } catch (error) {
      console.log("[v0] Error loading data:", error)
    }
  }

  const loadSubjectsForSemester = async (semester: number) => {
    try {
      const response = await fetch("/api/data")
      if (response.ok) {
        const data = await response.json()
        const defaultSubjects = data.defaultSubjects || []
        const semesterSubjects = defaultSubjects.filter((s: any) => s.semester === semester)

        // Add subjects that don't already exist
        for (const subject of semesterSubjects) {
          if (!db.subjects.find((s: any) => s.name === subject.name)) {
            const newSubject = {
              ...subject,
              id: uid(),
              faculty: [],
              labRooms: [],
            }
            await fetch("/api/data", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "add_subject", data: newSubject }),
            })
            setDb((prev) => ({ ...prev, subjects: [...prev.subjects, newSubject] }))
          }
        }
        alert(`Loaded ${semesterSubjects.length} subjects for Semester ${semester}`)
      }
    } catch (error) {
      console.error("Error loading subjects:", error)
    }
  }

  const editSubjectDetails = async (subjectId: string, data: any) => {
    const subject = db.subjects.find((s: any) => s.id === subjectId)
    if (!subject) return

    // Updated to handle name and credits changes
    const updated = {
      ...subject,
      name: data.name || subject.name,
      faculty: data.faculty,
      labRooms: data.labRooms,
      credits: data.credits || subject.credits,
    }

    await fetch("/api/data", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update_subject", data: updated }),
    })

    setDb((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s: any) => (s.id === subjectId ? updated : s)),
    }))
  }

  const saveSchedulePreferences = async () => {
    const preferences = {
      periods: db.periods,
      subjects: db.subjects,
      timestamp: new Date().toISOString(),
    }
    setSavedPreferences(preferences)
    localStorage.setItem("timetablePreferences", JSON.stringify(preferences))
    alert("Preferences saved successfully!")
  }

  const loadPreferences = () => {
    const saved = localStorage.getItem("timetablePreferences")
    if (saved) {
      const preferences = JSON.parse(saved)
      setDb((prev) => ({
        ...prev,
        periods: preferences.periods,
        subjects: preferences.subjects,
      }))
      alert("Preferences loaded successfully!")
    } else {
      alert("No saved preferences found")
    }
  }

  const generatePeriods = async () => {
    const periodsCount = Number.parseInt(forms.periodsCount)
    const newPeriods = Array.from({ length: periodsCount }, (_, i) => ({
      id: uid(),
      num: i + 1,
      startTime: `${9 + Math.floor(i / 2)}:${i % 2 === 0 ? "00" : "30"}`,
      endTime: `${9 + Math.floor((i + 1) / 2)}:${(i + 1) % 2 === 0 ? "00" : "30"}`,
      isBreak: false,
      name: `Period ${i + 1}`,
    }))

    if (periodsCount >= 6) {
      newPeriods.splice(4, 0, {
        id: uid(),
        num: 0,
        startTime: "12:00",
        endTime: "13:00",
        isBreak: true,
        name: "Lunch Break",
      })
    }

    await fetch("/api/data", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update_periods", data: newPeriods }),
    })

    setDb((prev) => ({ ...prev, periods: newPeriods }))
  }

  const updatePeriodDetail = (id: string, key: string, value: any) => {
    setDb((prev) => ({
      ...prev,
      periods: prev.periods.map((p: any) =>
        p.id === id
          ? {
              ...p,
              [key]: value,
            }
          : p,
      ),
    }))
  }

  const handlePeriodTimeChange = (id: string, timeType: "startTime" | "endTime", timeValue: string) => {
    if (!timeValue) return

    setDb((prev) => ({
      ...prev,
      periods: prev.periods.map((p: any) =>
        p.id === id
          ? {
              ...p,
              [timeType]: timeValue,
            }
          : p,
      ),
    }))
  }

  const togglePeriodBreak = async (id: string) => {
    const updated = db.periods.map((p: any) => (p.id === id ? { ...p, isBreak: !p.isBreak } : p))
    await fetch("/api/data", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update_periods", data: updated }),
    })

    setDb((prev) => ({ ...prev, periods: updated }))
  }

  const deletePeriod = async (id: string) => {
    await fetch("/api/data", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "remove_period", data: id }),
    })

    setDb((prev) => ({ ...prev, periods: prev.periods.filter((p: any) => p.id !== id) }))
  }

  const addClass = async () => {
    if (!forms.classSection || forms.classRooms.trim() === "") {
      alert("Section and at least one classroom are required")
      return
    }

    const rooms = forms.classRooms
      .trim()
      .split(",")
      .map((r) => r.trim())

    const newClass = {
      id: uid(),
      sem: Number.parseInt(forms.classSem),
      sec: forms.classSection,
      room: rooms[0], // Keep for backward compatibility
      rooms: rooms, // Add rooms array for multiple classrooms
    }

    await fetch("/api/data", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "add_class", data: newClass }),
    })

    setDb((prev) => ({ ...prev, classes: [...prev.classes, newClass] }))
    setForms((prev) => ({
      ...prev,
      classSection: "",
      classRooms: "",
    }))
  }

  const deleteClass = async (id: string) => {
    await fetch("/api/data", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "remove_class", data: id }),
    })

    setDb((prev) => ({ ...prev, classes: prev.classes.filter((c: any) => c.id !== id) }))
  }

  const addSubject = async () => {
    if (!forms.subName || forms.subFaculty.trim() === "") {
      alert("Subject name and at least one faculty is required")
      return
    }

    if (
      Number.parseInt(forms.subCreditsLec) === 0 &&
      Number.parseInt(forms.subCreditsTut) === 0 &&
      Number.parseInt(forms.subCreditsPrac) === 0
    ) {
      alert("At least one credit type (lecture/tutorial/practical) must be assigned")
      return
    }

    const lectureCredits = Number.parseInt(forms.subCreditsLec)
    const tutorialCredits = Number.parseInt(forms.subCreditsTut)
    const practicalCredits = Number.parseInt(forms.subCreditsPrac)
    const totalCredits = lectureCredits + tutorialCredits + practicalCredits

    // Calculate classes per week
    const classesPerWeek = lectureCredits * 1 + (tutorialCredits > 0 ? 1 : 0) + (practicalCredits > 0 ? 1 : 0)

    const newSub = {
      id: uid(),
      name: forms.subName,
      semester: Number.parseInt(forms.subSem),
      credits: {
        lecture: lectureCredits,
        tutorial: tutorialCredits,
        practical: practicalCredits,
        total: totalCredits,
      },
      classesPerWeek,
      isLab: practicalCredits > 0,
      faculty: forms.subFaculty
        .trim()
        .split(",")
        .map((f) => f.trim()),
      labRooms: forms.subLabRooms
        .trim()
        .split(",")
        .map((r) => r.trim()),
    }

    await fetch("/api/data", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "add_subject", data: newSub }),
    })

    setDb((prev) => ({ ...prev, subjects: [...prev.subjects, newSub] }))
    setForms((prev) => ({
      ...prev,
      subName: "",
      subCreditsLec: "0",
      subCreditsTut: "0",
      subCreditsPrac: "0",
      subFaculty: "",
      subLabRooms: "",
      subSem: "1",
    }))
  }

  const deleteSubject = async (id: string) => {
    await fetch("/api/data", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "remove_subject", data: id }),
    })

    setDb((prev) => ({ ...prev, subjects: prev.subjects.filter((s: any) => s.id !== id) }))
  }

  const generateSchedule = async () => {
    if (db.classes.length === 0) {
      alert("Please add at least one class")
      return
    }
    if (db.subjects.length === 0) {
      alert("Please add at least one subject")
      return
    }

    // Pass Saturday half day setting to API
    const response = await fetch("/api/generate", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        periods: db.periods,
        classes: db.classes,
        subjects: db.subjects,
        daysCount: 6,
        saturdayHalfDay: forms.saturdayHalfDay,
        collegeName: forms.collegeInstitute,
        department: forms.department,
        academicYear: forms.academicYear,
      }),
    })

    const result = await response.json()
    console.log("[v0] Generated schedule result:", result)

    if (result && result.schedule) {
      onGenerate(result)
    } else {
      console.error("[v0] Invalid response from generate API:", result)
      alert("Error: Invalid response from server")
    }
  }

  // Calculate total credits for display
  const calculateTotalCredits = () => {
    return (
      Number.parseInt(forms.subCreditsLec) +
      Number.parseInt(forms.subCreditsTut) +
      Number.parseInt(forms.subCreditsPrac)
    )
  }

  return (
    <div className="space-y-6">
      <Card className="p-6 space-y-4 bg-blue-50 border-blue-200">
        <h3 className="text-lg font-semibold text-slate-900">Institution Details</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-2">INSTITUTION NAME</label>
            <Input
              value={forms.collegeInstitute}
              onChange={(e) => setForms((prev) => ({ ...prev, collegeInstitute: e.target.value }))}
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-2">DEPARTMENT</label>
            <Input
              value={forms.department}
              onChange={(e) => setForms((prev) => ({ ...prev, department: e.target.value }))}
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-2">ACADEMIC YEAR</label>
            <Input
              value={forms.academicYear}
              onChange={(e) => setForms((prev) => ({ ...prev, academicYear: e.target.value }))}
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-600 mb-2">WORKING DAYS PER WEEK</label>
          <select
            value={forms.daysCount}
            onChange={(e) => setForms((prev) => ({ ...prev, daysCount: e.target.value }))}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
          >
            {Array.from({ length: 6 }, (_, i) => 5 + i).map((n) => (
              <option key={n} value={n}>
                {n} Days
              </option>
            ))}
          </select>
        </div>
      </Card>

      <Tabs defaultValue="periods" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="periods">Bell Schedule</TabsTrigger>
          <TabsTrigger value="classes">Classes</TabsTrigger>
          <TabsTrigger value="subjects">Subjects</TabsTrigger>
          <TabsTrigger value="generate">Generate</TabsTrigger>
        </TabsList>

        {/* Bell Schedule */}
        <TabsContent value="periods">
          <Card className="p-6 space-y-4">
            <div className="flex items-center gap-2 mb-6">
              <input
                type="checkbox"
                id="saturdayHalfDay"
                checked={forms.saturdayHalfDay}
                onChange={(e) => setForms((prev) => ({ ...prev, saturdayHalfDay: e.target.checked }))}
                className="rounded border-slate-300"
              />
              <label htmlFor="saturdayHalfDay" className="text-sm font-semibold text-slate-700">
                Enable Saturday Half Day (No periods after lunch break)
              </label>
            </div>

            <div className="flex items-end gap-4">
              <div className="flex-1">
                <label className="block text-xs font-bold text-slate-600 mb-2">NUMBER OF PERIODS</label>
                <select
                  value={forms.periodsCount}
                  onChange={(e) => setForms((prev) => ({ ...prev, periodsCount: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                >
                  {Array.from({ length: 5 }, (_, i) => 6 + i).map((n) => (
                    <option key={n} value={n}>
                      {n} Periods
                    </option>
                  ))}
                </select>
              </div>
              <Button onClick={generatePeriods} className="bg-slate-900">
                Generate Schedule
              </Button>
            </div>

            <div className="space-y-3 mt-6">
              <h4 className="font-semibold text-slate-900">Current Schedule</h4>
              {db.periods.map((period: any) => (
                <div
                  key={period.id}
                  className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-200 gap-4"
                >
                  <div className="w-20">
                    <label className="text-xs font-bold text-slate-600">Period</label>
                    <Input
                      type="number"
                      value={period.num}
                      onChange={(e) => updatePeriodDetail(period.id, "num", Number(e.target.value))}
                      className="text-sm"
                      min="1"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="text-xs font-bold text-slate-600">Name</label>
                    <Input
                      value={period.name || `Period ${period.num}`}
                      onChange={(e) => updatePeriodDetail(period.id, "name", e.target.value)}
                      className="text-sm"
                    />
                  </div>
                  <div className="w-24">
                    <label className="text-xs font-bold text-slate-600">Start Time</label>
                    <Input
                      type="time"
                      value={period.startTime || "09:00"}
                      onChange={(e) => handlePeriodTimeChange(period.id, "startTime", e.target.value)}
                      className="text-sm"
                    />
                  </div>
                  <div className="w-24">
                    <label className="text-xs font-bold text-slate-600">End Time</label>
                    <Input
                      type="time"
                      value={period.endTime || "10:00"}
                      onChange={(e) => handlePeriodTimeChange(period.id, "endTime", e.target.value)}
                      className="text-sm"
                    />
                  </div>
                  <button
                    onClick={() => togglePeriodBreak(period.id)}
                    className={`px-3 py-2 rounded text-sm font-semibold h-10 self-end ${
                      period.isBreak ? "bg-red-100 text-red-900" : "bg-green-100 text-green-900"
                    }`}
                  >
                    {period.isBreak ? "Break" : "Class"}
                  </button>
                  <Button variant="outline" size="sm" onClick={() => deletePeriod(period.id)} className="h-10 self-end">
                    Delete
                  </Button>
                </div>
              ))}
            </div>

            <Button onClick={saveSchedulePreferences} className="bg-blue-600 w-full mt-4">
              Save Preferences
            </Button>
          </Card>
        </TabsContent>

        {/* Classes */}
        <TabsContent value="classes">
          <Card className="p-6 space-y-4">
            <h3 className="text-lg font-semibold text-slate-900">Classes & Sections</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-2">SEMESTER</label>
                <select
                  value={forms.classSem}
                  onChange={(e) => setForms((prev) => ({ ...prev, classSem: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                >
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-2">SECTION</label>
                <Input
                  placeholder="A, B, C..."
                  value={forms.classSection}
                  onChange={(e) => setForms((prev) => ({ ...prev, classSection: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-2">CLASSROOMS (Comma-separated)</label>
                <Input
                  placeholder="101, 102, 103"
                  value={forms.classRooms}
                  onChange={(e) => setForms((prev) => ({ ...prev, classRooms: e.target.value }))}
                />
                <p className="text-xs text-slate-500 mt-1">Max 4 classrooms</p>
              </div>
              <Button onClick={addClass} className="bg-slate-900 self-end">
                Add Class
              </Button>
            </div>

            <div className="space-y-2 mt-6">
              {db.classes.map((cls: any) => (
                <div
                  key={cls.id}
                  className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200"
                >
                  <div>
                    <span className="font-semibold">
                      {cls.sem} - {cls.sec}
                    </span>
                    <span className="text-slate-500 text-sm ml-2">
                      Rooms: {cls.rooms ? cls.rooms.join(", ") : cls.room}
                    </span>
                  </div>
                  <Button onClick={() => deleteClass(cls.id)} variant="destructive" size="sm">
                    Remove
                  </Button>
                </div>
              ))}
            </div>
          </Card>
        </TabsContent>

        {/* Subjects */}
        <TabsContent value="subjects">
          <Card className="p-6 space-y-4">
            <div className="flex items-end gap-4 mb-6">
              <div className="flex-1">
                <label className="block text-xs font-bold text-slate-600 mb-2">LOAD PRELOADED SUBJECTS</label>
                <select
                  onChange={(e) => {
                    if (e.target.value) {
                      loadSubjectsForSemester(Number.parseInt(e.target.value))
                      e.target.value = ""
                    }
                  }}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                >
                  <option value="">Select Semester to Load</option>
                  {Array.from({ length: 8 }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      Semester {n}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <h3 className="text-lg font-semibold text-slate-900 mt-8">Add Custom Subject</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-2">SEMESTER *</label>
                <select
                  value={forms.subSem}
                  onChange={(e) => setForms((prev) => ({ ...prev, subSem: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                >
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-2">SUBJECT NAME</label>
                <Input
                  placeholder="Subject Name"
                  value={forms.subName}
                  onChange={(e) => setForms((prev) => ({ ...prev, subName: e.target.value }))}
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-2">LECTURE CREDITS</label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={forms.subCreditsLec}
                    onChange={(e) => setForms((prev) => ({ ...prev, subCreditsLec: e.target.value }))}
                    min="0"
                    max="6"
                  />
                  <p className="text-xs text-slate-500 mt-1">1 hour per credit</p>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-2">TUTORIAL CREDITS</label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={forms.subCreditsTut}
                    onChange={(e) => setForms((prev) => ({ ...prev, subCreditsTut: e.target.value }))}
                    min="0"
                    max="6"
                  />
                  <p className="text-xs text-slate-500 mt-1">2-hour block</p>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-2">PRACTICAL CREDITS</label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={forms.subCreditsPrac}
                    onChange={(e) => setForms((prev) => ({ ...prev, subCreditsPrac: e.target.value }))}
                    min="0"
                    max="6"
                  />
                  <p className="text-xs text-slate-500 mt-1">2-hour block</p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-2">
                  FACULTY HANDLING COURSE (Comma-separated for multiple) *
                </label>
                <Input
                  placeholder="Dr. John Doe, Dr. Jane Smith"
                  value={forms.subFaculty}
                  onChange={(e) => setForms((prev) => ({ ...prev, subFaculty: e.target.value }))}
                />
                <p className="text-xs text-slate-500 mt-1">One faculty will be randomly assigned per section</p>
              </div>

              {Number.parseInt(forms.subCreditsPrac) > 0 && (
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-2">
                    LAB ROOMS (Comma-separated for multiple)
                  </label>
                  <Input
                    placeholder="Lab 101, Lab 102"
                    value={forms.subLabRooms}
                    onChange={(e) => setForms((prev) => ({ ...prev, subLabRooms: e.target.value }))}
                  />
                </div>
              )}

              <Button onClick={addSubject} className="bg-slate-900 w-full">
                Add Subject
              </Button>
            </div>

            <div className="space-y-2 mt-6">
              <h3 className="text-lg font-semibold text-slate-900 mb-4">Loaded Subjects</h3>
              {db.subjects.map((sub: any) => (
                <SubjectListItem
                  key={sub.id}
                  subject={sub}
                  onEdit={editSubjectDetails}
                  onDelete={() => deleteSubject(sub.id)}
                />
              ))}
            </div>
          </Card>
        </TabsContent>

        {/* Generate */}
        <TabsContent value="generate">
          <Card className="p-6 space-y-4">
            <h3 className="text-lg font-semibold text-slate-900">Generate Timetable</h3>
            <p className="text-sm text-slate-600">
              Ensure you have configured periods, classes, and subjects before generating the timetable.
            </p>

            <div className="bg-yellow-50 p-4 rounded border border-yellow-200">
              <p className="text-sm font-semibold text-yellow-800">
                ⚠ Configured: {db.periods.length} periods, {db.classes.length} classes, {db.subjects.length} subjects
              </p>
            </div>

            <Button onClick={generateSchedule} className="bg-green-600 hover:bg-green-700 w-full text-lg py-6">
              Generate Timetable
            </Button>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
