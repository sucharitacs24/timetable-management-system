"use client"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useState } from "react"
import jsPDF from "jspdf"
import Image from "next/image"

interface TimetableViewProps {
  schedule: any
  collegeName: string
  viewType?: "class" | "teacher"
}

const dayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

export default function TimetableView({ schedule, collegeName, viewType = "class" }: TimetableViewProps) {
  const [pdfOptions, setPdfOptions] = useState({
    showFaculty: true,
    showClassroom: true,
  })
  const [logoUrl, setLogoUrl] = useState("")

  if (!schedule || !schedule.schedule) {
    return (
      <Card className="p-8 text-center">
        <p className="text-slate-600">No timetable data available</p>
      </Card>
    )
  }

  const { schedule: scheduleData, courseDetails, metadata, unassigned, periods } = schedule

  const downloadPDF = (classId: string, className: string) => {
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

      if (logoUrl) {
        try {
          const img = new Image()
          img.onload = () => {
            const logoWidth = 12
            const logoHeight = 12
            doc.addImage(img, "PNG", 10, 10, logoWidth, logoHeight)
          }
          img.crossOrigin = "anonymous"
          img.src = logoUrl
        } catch (e) {
          console.log("[v0] Logo loading skipped")
        }
      }

      doc.setFontSize(18)
      doc.setFont("Times New Roman", "bold")
      doc.text(metadata.collegeName || "BMS College of Engineering", pageWidth / 2, yPos, { align: "center" })

      yPos += 8
      doc.setFontSize(12)
      doc.setFont("Times New Roman", "normal")
      if (metadata.department && metadata.department.trim()) {
        doc.text(`${metadata.department}`, pageWidth / 2, yPos, { align: "center" })
        yPos += 6
      }

      doc.text(`${metadata.academicYear || "2024-2025"}`, pageWidth / 2, yPos, { align: "center" })

      yPos += 8
      doc.setFontSize(14)
      doc.setFont("Times New Roman", "bold")
      doc.text(`Class Timetable - ${className}`, pageWidth / 2, yPos, { align: "center" })

      yPos += 12

      const classSchedule = scheduleData[classId]
      const numDays = classSchedule.length
      const numPeriods = classSchedule[0].length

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
          const slot = classSchedule[d][p]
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
            const lines = [slot.sub]
            if (pdfOptions.showFaculty) lines.push(slot.fac || "TBA")
            if (pdfOptions.showClassroom) lines.push(`Room: ${slot.room}${slot.isLab ? " (Lab)" : ""}`)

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

      yPos += 8
      if (courseDetails[classId] && courseDetails[classId].length > 0) {
        doc.setFontSize(10)
        doc.setFont("Times New Roman", "bold")
        doc.text("Course Details", startX, yPos)
        yPos += 8

        const courses = courseDetails[classId]
        const coursesPerSet = Math.ceil(courses.length / 3)
        const colWidth = (pageWidth - 20) / 2

        for (let setIdx = 0; setIdx < 3; setIdx++) {
          const startIdx = setIdx * coursesPerSet
          const endIdx = Math.min(startIdx + coursesPerSet, courses.length)

          if (startIdx >= courses.length) break

          const col1X = startX
          const col2X = startX + colWidth

          doc.setFont("Times New Roman", "bold")
          doc.setFontSize(7)

          for (let i = startIdx; i < endIdx; i++) {
            const course = courses[i]
            if (!course) continue

            doc.text(`${course.shortName}`, col1X, yPos)
            doc.setFont("Times New Roman", "normal")
            doc.setFontSize(6)
            doc.text(`[${course.fullName}]`, col1X, yPos + 3)
            doc.text(
              `(L: ${course.credits.lecture}, T: ${course.credits.tutorial}, P: ${course.credits.practical})`,
              col1X,
              yPos + 6,
            )

            doc.setFont("Times New Roman", "bold")
            doc.setFontSize(7)
            doc.text(`Faculty: ${course.faculty || "TBA"}`, col2X, yPos)

            doc.setFont("Times New Roman", "normal")
            doc.setFontSize(6)
            yPos += 10
          }

          yPos += 2
        }
      }

      doc.save(`${className}_Timetable.pdf`)
    } catch (error) {
      console.error("[v0] PDF error:", error)
      alert("Error generating PDF")
    }
  }

  return (
    <div className="space-y-6">
      {unassigned && unassigned.length > 0 && (
        <Card className="p-4 bg-red-50 border-red-200">
          <p className="text-red-800 font-semibold mb-2">
            Conflict Alert: {unassigned.length} lessons could not be placed
          </p>
        </Card>
      )}

      <Card className="p-4 bg-blue-50 border-blue-200">
        <h4 className="font-semibold mb-3">Institution Logo & PDF Options</h4>
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium">Logo URL (optional)</label>
            <input
              type="text"
              placeholder="https://example.com/logo.png"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              className="w-full mt-1 px-3 py-2 border border-slate-300 rounded text-sm"
            />
          </div>
          <div className="flex gap-6">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={pdfOptions.showFaculty}
                onChange={(e) => setPdfOptions((prev) => ({ ...prev, showFaculty: e.target.checked }))}
                className="rounded"
              />
              <span className="text-sm">Include Faculty</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={pdfOptions.showClassroom}
                onChange={(e) => setPdfOptions((prev) => ({ ...prev, showClassroom: e.target.checked }))}
                className="rounded"
              />
              <span className="text-sm">Include Classroom</span>
            </label>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-6">
        {Object.keys(scheduleData).map((classId) => {
          const classSchedule = scheduleData[classId]
          const sampleSlot = classSchedule.flat().find((slot: any) => slot?.className)
          const displayName = sampleSlot?.className || `Class ${classId.substring(0, 8)}`

          const classrooms = Array.from(
            new Set<string>(
              classSchedule
                .flat()
                .filter((slot: any) => slot?.room && slot.type === "class")
                .map((slot: any) => slot.room),
            ),
          ).sort()

          return (
            <Card key={classId} className="p-6">
              <div className="mb-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">{displayName}</h3>
                    {classrooms.length > 0 && (
                      <p className="text-sm text-slate-600 mt-1">
                        <span className="font-semibold">Classrooms:</span> {classrooms.join(", ")}
                      </p>
                    )}
                  </div>
                  <Button
                    onClick={() => downloadPDF(classId, displayName)}
                    className="bg-slate-900 hover:bg-slate-800"
                    size="sm"
                  >
                    Download PDF
                  </Button>
                </div>
              </div>

              <div className="space-y-6">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-100">
                        <th className="border p-2 font-bold">Day</th>
                        {periods.map((period: any, p: number) => (
                          <th key={p} className="border p-2 font-bold text-xs">
                            <div>{period.name || `P${p + 1}`}</div>
                            <div className="text-xs">
                              {period.startTime}-{period.endTime}
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {classSchedule.map((day: any, d: number) => (
                        <tr key={d} className="border-b hover:bg-slate-50">
                          <td className="border p-2 font-bold bg-slate-50">{dayNames[d]}</td>
                          {day.map((slot: any, p: number) => (
                            <td
                              key={p}
                              className={`border p-2 text-center text-xs ${
                                slot?.type === "break" ? "bg-orange-50" : slot?.isLab ? "bg-pink-50" : ""
                              }`}
                            >
                              {!slot ? (
                                "-"
                              ) : slot.type === "break" ? (
                                "BREAK"
                              ) : (
                                <div className="space-y-1">
                                  <div className="font-bold">{slot.sub}</div>
                                  <div className="text-slate-600">{slot.fac}</div>
                                  <div className="text-slate-500">{slot.room}</div>
                                </div>
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {courseDetails[classId] && courseDetails[classId].length > 0 && (
                  <div className="border-t pt-6">
                    <h4 className="font-bold mb-4">Course Details</h4>
                    <div className="grid grid-cols-2 gap-4">
                      {courseDetails[classId].map((course: any, idx: number) => (
                        <div key={idx} className="p-3 bg-slate-50 rounded border">
                          <div className="font-bold text-slate-900">{course.shortName}</div>
                          <div className="text-sm text-slate-600">[{course.fullName}]</div>
                          <div className="text-xs text-slate-500 mt-1">
                            L:{course.credits.lecture}, T:{course.credits.tutorial}, P:{course.credits.practical}
                          </div>
                          <div className="text-sm text-slate-700 mt-2">Faculty: {course.faculty}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </Card>
          )
        })}
      </div>

      <div className="mt-8">
        <Button
          onClick={() => {
            Object.keys(scheduleData).forEach((classId) => {
              const classSchedule = scheduleData[classId]
              const sampleSlot = classSchedule.flat().find((slot: any) => slot?.className)
              const displayName = sampleSlot?.className || `Class ${classId.substring(0, 8)}`
              downloadPDF(classId, displayName)
            })
          }}
          className="w-full bg-slate-900 hover:bg-slate-800"
        >
          Download All Class Timetables as PDF
        </Button>
      </div>
    </div>
  )
}
