"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import jsPDF from "jspdf"

interface TeacherTimetableProps {
  schedule: any
  collegeName: string
}

const dayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

export default function TeacherTimetable({ schedule, collegeName }: TeacherTimetableProps) {
  const [selectedTeacher, setSelectedTeacher] = useState<string>("")

  if (!schedule) {
    return (
      <Card className="p-8 text-center">
        <p className="text-slate-600">No timetable data available. Please generate a schedule first.</p>
      </Card>
    )
  }

  const { schedule: scheduleData, metadata, periods } = schedule

  if (!scheduleData || !periods) {
    return (
      <Card className="p-8 text-center">
        <p className="text-slate-600">Invalid timetable data. Please regenerate the schedule.</p>
      </Card>
    )
  }

  // Extract all unique faculty members
  const allTeachers = new Set<string>()
  Object.values(scheduleData).forEach((classSchedule: any) => {
    if (Array.isArray(classSchedule)) {
      classSchedule.forEach((day: any) => {
        if (Array.isArray(day)) {
          day.forEach((slot: any) => {
            if (slot?.fac && slot.type === "class") {
              allTeachers.add(slot.fac)
            }
          })
        }
      })
    }
  })

  const teachers = Array.from(allTeachers).sort()

  // Build teacher schedule
  const buildTeacherSchedule = (teacherName: string) => {
    const numDays = 6
    const numPeriods = periods.length
    const teacherSchedule: any[] = Array(numDays)
      .fill(0)
      .map(() => Array(numPeriods).fill(null))

    Object.entries(scheduleData).forEach(([classId, classSchedule]: [string, any]) => {
      if (Array.isArray(classSchedule)) {
        classSchedule.forEach((day: any, dayIdx: number) => {
          if (Array.isArray(day)) {
            day.forEach((slot: any, periodIdx: number) => {
              if (slot?.fac === teacherName && slot.type === "class") {
                teacherSchedule[dayIdx][periodIdx] = {
                  ...slot,
                  classId,
                }
              }
            })
          }
        })
      }
    })

    return teacherSchedule
  }

  const downloadTeacherPDF = (teacherName: string) => {
    try {
      const doc = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4",
      })

      doc.setFont("Times New Roman")
      const pageWidth = doc.internal.pageSize.getWidth()
      const pageHeight = doc.internal.pageSize.getHeight()
      let yPos = 15

      doc.setFontSize(18)
      doc.setFont("Times New Roman", "bold")
      doc.text(metadata?.collegeName || "BMS College of Engineering", pageWidth / 2, yPos, { align: "center" })

      yPos += 8
      doc.setFontSize(12)
      doc.setFont("Times New Roman", "normal")
      if (metadata?.academicYear) {
        doc.text(`${metadata.academicYear}`, pageWidth / 2, yPos, { align: "center" })
        yPos += 6
      }

      doc.setFontSize(14)
      doc.setFont("Times New Roman", "bold")
      yPos += 2
      doc.text(`Faculty Timetable - ${teacherName}`, pageWidth / 2, yPos, { align: "center" })

      yPos += 12

      const teacherSchedule = buildTeacherSchedule(teacherName)
      const numDays = teacherSchedule.length
      const numPeriods = teacherSchedule[0].length

      const cellWidth = (pageWidth - 20) / (numPeriods + 1)
      const cellHeight = 14
      const startX = 10

      doc.setFont("Times New Roman", "bold")
      doc.setFontSize(9)
      doc.rect(startX, yPos, cellWidth, cellHeight)
      doc.text("Day", startX + cellWidth / 2, yPos + cellHeight / 2, {
        align: "center",
        baseline: "middle",
      })

      for (let p = 0; p < numPeriods; p++) {
        const period = periods[p]
        const x = startX + (p + 1) * cellWidth
        doc.rect(x, yPos, cellWidth, cellHeight)
        doc.setFontSize(8)
        const periodName = period?.name || `P${p + 1}`
        const timeRange = `${period?.startTime}-${period?.endTime}`
        doc.text([periodName, timeRange], x + cellWidth / 2, yPos + cellHeight / 2 - 2, {
          align: "center",
          baseline: "middle",
        })
      }

      yPos += cellHeight

      doc.setFont("Times New Roman", "normal")
      doc.setFontSize(8)
      for (let d = 0; d < numDays; d++) {
        doc.rect(startX, yPos, cellWidth, cellHeight)
        doc.text(dayNames[d], startX + cellWidth / 2, yPos + cellHeight / 2, {
          align: "center",
          baseline: "middle",
        })

        for (let p = 0; p < numPeriods; p++) {
          const slot = teacherSchedule[d][p]
          const x = startX + (p + 1) * cellWidth
          doc.rect(x, yPos, cellWidth, cellHeight)

          if (!slot) {
            doc.text("-", x + cellWidth / 2, yPos + cellHeight / 2, {
              align: "center",
              baseline: "middle",
            })
          } else if (slot.type === "break") {
            doc.setFont("Times New Roman", "bold")
            doc.text("BREAK", x + cellWidth / 2, yPos + cellHeight / 2, {
              align: "center",
              baseline: "middle",
            })
            doc.setFont("Times New Roman", "normal")
          } else {
            const lines = [slot.sub, slot.className, `Room: ${slot.room}${slot.isLab ? " (Lab)" : ""}`]
            doc.setFontSize(7)
            const lineHeight = 3
            const totalHeight = lines.length * lineHeight
            const startYOffset = (cellHeight - totalHeight) / 2

            lines.forEach((line, idx) => {
              doc.text(line, x + cellWidth / 2, yPos + startYOffset + idx * lineHeight, {
                align: "center",
                baseline: "top",
                maxWidth: cellWidth - 1,
              })
            })
          }
        }

        yPos += cellHeight
      }

      doc.save(`${teacherName}_Timetable.pdf`)
    } catch (error) {
      console.log("[v0] PDF generation error:", error)
      alert("Error generating PDF. Please try again.")
    }
  }

  const teacherSchedule = selectedTeacher ? buildTeacherSchedule(selectedTeacher) : null
  const numDays = teacherSchedule?.length || 0
  const numPeriods = teacherSchedule?.[0]?.length || 0

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <h3 className="text-lg font-bold text-slate-900 mb-4">Select Faculty Member</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
          {teachers.map((teacher) => (
            <Button
              key={teacher}
              onClick={() => setSelectedTeacher(teacher)}
              variant={selectedTeacher === teacher ? "default" : "outline"}
              className={selectedTeacher === teacher ? "bg-slate-900 hover:bg-slate-800" : ""}
            >
              {teacher}
            </Button>
          ))}
        </div>
      </Card>

      {teachers.length > 0 && (
        <Button
          onClick={() => {
            teachers.forEach((teacher) => {
              downloadTeacherPDF(teacher)
            })
          }}
          className="w-full bg-slate-900 hover:bg-slate-800 mt-6"
        >
          Download All Faculty Timetables as PDF
        </Button>
      )}

      {selectedTeacher && teacherSchedule && (
        <>
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">{selectedTeacher} - Timetable</h3>
              <Button
                onClick={() => downloadTeacherPDF(selectedTeacher)}
                className="bg-slate-900 hover:bg-slate-800"
                size="sm"
              >
                Download PDF
              </Button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-100 border-b-2 border-slate-300">
                    <th className="border border-slate-200 p-2 text-left font-bold">Day</th>
                    {Array(numPeriods)
                      .fill(0)
                      .map((_, p) => {
                        const period = periods[p]
                        return (
                          <th key={p} className="border border-slate-200 p-2 text-center font-bold text-xs">
                            <div>P{p + 1}</div>
                            <div className="text-xs text-slate-600">
                              {period?.startTime}-{period?.endTime}
                            </div>
                          </th>
                        )
                      })}
                  </tr>
                </thead>
                <tbody>
                  {Array(numDays)
                    .fill(0)
                    .map((_, d) => (
                      <tr key={d} className="border-b border-slate-200 hover:bg-slate-50">
                        <td className="border border-slate-200 p-2 font-semibold bg-slate-50">{dayNames[d]}</td>
                        {Array(numPeriods)
                          .fill(0)
                          .map((_, p) => {
                            const slot = teacherSchedule[d][p]
                            return (
                              <td
                                key={p}
                                className={`border border-slate-200 p-2 text-center text-xs ${
                                  slot?.isLab ? "bg-pink-50" : ""
                                }`}
                              >
                                {!slot ? (
                                  "-"
                                ) : (
                                  <div className="space-y-1">
                                    <div className="font-bold text-slate-900">{slot.sub}</div>
                                    <div className="text-slate-600 text-xs">{slot.className}</div>
                                    <div className="text-slate-500">{slot.room}</div>
                                    {slot.isLab && <div className="text-pink-600 font-semibold">LAB</div>}
                                  </div>
                                )}
                              </td>
                            )
                          })}
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {teachers.length === 0 && (
        <Card className="p-8 text-center">
          <p className="text-slate-600">No faculty members found in the timetable.</p>
        </Card>
      )}
    </div>
  )
}
