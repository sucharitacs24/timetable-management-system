"use client"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import jsPDF from "jspdf"

interface ClassroomTimetableProps {
  schedule: any
  collegeName: string
}

const dayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

export default function ClassroomTimetable({ schedule, collegeName }: ClassroomTimetableProps) {
  const { schedule: scheduleData, courseDetails, metadata, periods } = schedule

  if (!scheduleData || typeof scheduleData !== "object" || Object.keys(scheduleData).length === 0) {
    return (
      <Card className="p-8 text-center">
        <p className="text-slate-600">Invalid timetable data. Please regenerate the schedule.</p>
      </Card>
    )
  }

  const classroomMap: any = {}
  const classroomDetailsMap: any = {}

  Object.entries(scheduleData).forEach(([classId, daySchedule]: [string, any]) => {
    daySchedule.forEach((daySlots: any[], dayIdx: number) => {
      daySlots.forEach((slot: any) => {
        if (slot && slot.type === "class" && slot.room) {
          if (!classroomMap[slot.room]) {
            classroomMap[slot.room] = Array.from({ length: daySchedule.length }, () =>
              Array(daySlots.length).fill(null),
            )
            classroomDetailsMap[slot.room] = []
          }

          classroomMap[slot.room][dayIdx].forEach((_, periodIdx: number) => {
            if (daySlots[periodIdx] && daySlots[periodIdx].room === slot.room) {
              classroomMap[slot.room][dayIdx][periodIdx] = daySlots[periodIdx]
            }
          })

          const classSchedule = scheduleData[classId]
          classSchedule.forEach((days: any[], d: number) => {
            days.forEach((s: any, p: number) => {
              if (s && s.type === "class" && s.room === slot.room) {
                classroomMap[slot.room][d][p] = s
              }
            })
          })
        }
      })
    })
  })

  const downloadPDF = (classroom: string) => {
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
      doc.text(`Classroom Timetable - ${classroom}`, pageWidth / 2, yPos, { align: "center" })

      yPos += 12

      const classSchedule = classroomMap[classroom]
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
            const lines = [slot.sub, slot.className, `Faculty: ${slot.fac || "TBA"}`]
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

      doc.save(`${classroom}_Timetable.pdf`)
    } catch (error) {
      console.error("[v0] PDF generation error:", error)
      alert("Error generating PDF. Please try again.")
    }
  }

  const classroomNames = Object.keys(classroomMap).sort()

  return (
    <div className="space-y-6">
      {classroomNames.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-slate-600">No classrooms found in the generated schedule.</p>
        </Card>
      ) : (
        <>
          {classroomNames.map((classroom) => {
            const classSchedule = classroomMap[classroom]
            const numDays = classSchedule.length
            const numPeriods = classSchedule[0].length

            return (
              <Card key={classroom} className="p-6">
                <div className="mb-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-slate-900">Classroom: {classroom}</h3>
                    <Button
                      onClick={() => downloadPDF(classroom)}
                      className="bg-slate-900 hover:bg-slate-800"
                      size="sm"
                    >
                      Download PDF
                    </Button>
                  </div>
                </div>

                {/* Timetable */}
                <div className="overflow-x-auto mb-6">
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
                                const slot = classSchedule[d][p]
                                return (
                                  <td
                                    key={p}
                                    className={`border border-slate-200 p-2 text-center text-xs ${
                                      slot?.type === "break" ? "bg-orange-50" : slot?.isLab ? "bg-pink-50" : ""
                                    }`}
                                  >
                                    {!slot ? (
                                      "-"
                                    ) : slot.type === "break" ? (
                                      <span className="font-bold text-orange-700">BREAK</span>
                                    ) : (
                                      <div className="space-y-1">
                                        <div className="font-bold text-slate-900">{slot.sub}</div>
                                        <div className="text-slate-600 text-xs">{slot.className}</div>
                                        <div className="text-slate-600">{slot.fac || "TBA"}</div>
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

                {/* Classroom Usage Details */}
                <div className="border-t pt-6">
                  <h4 className="text-md font-bold text-slate-900 mb-4">Classes Using This Room</h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm border-collapse">
                      <thead>
                        <tr className="bg-slate-100 border-b-2 border-slate-300">
                          <th className="border border-slate-200 p-2 text-left font-bold">Class</th>
                          <th className="border border-slate-200 p-2 text-left font-bold">Subject</th>
                          <th className="border border-slate-200 p-2 text-left font-bold">Faculty</th>
                          <th className="border border-slate-200 p-2 text-left font-bold">Type</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Array.from(
                          new Set(
                            classSchedule
                              .flat()
                              .filter((slot: any) => slot && slot.type === "class")
                              .map((slot: any) => `${slot.className}|${slot.sub}|${slot.fac}|${slot.isLab}`),
                          ),
                        ).map((key: string, idx: number) => {
                          const [className, subject, faculty, isLab] = key.split("|")
                          return (
                            <tr key={idx} className="border-b border-slate-200 hover:bg-slate-50">
                              <td className="border border-slate-200 p-2 font-semibold">{className}</td>
                              <td className="border border-slate-200 p-2">{subject}</td>
                              <td className="border border-slate-200 p-2">{faculty || "TBA"}</td>
                              <td className="border border-slate-200 p-2">
                                {isLab === "true" ? (
                                  <span className="bg-pink-100 text-pink-800 px-2 py-1 rounded text-xs font-bold">
                                    LAB
                                  </span>
                                ) : (
                                  <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-bold">
                                    CLASS
                                  </span>
                                )}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </Card>
            )
          })}

          <div className="flex gap-4 mt-8">
            <Button onClick={() => window.print()} variant="outline" className="flex-1">
              Print All Classroom Timetables
            </Button>
            <Button
              onClick={() => {
                classroomNames.forEach((classroom) => {
                  downloadPDF(classroom)
                })
              }}
              className="flex-1 bg-slate-900 hover:bg-slate-800"
            >
              Download All Classroom Timetables as PDF
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
