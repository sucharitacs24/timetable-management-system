import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  const { periods, classes, subjects, daysCount, saturdayHalfDay, collegeName, department, academicYear } =
    await request.json()

  // ... validation code ...

  const days = daysCount
  const schedule: any = {}
  const facultySchedule: any = {}
  const roomMap: any = {}
  const courseDetails: any = {}

  classes.forEach((c: any) => {
    schedule[c.id] = Array.from({ length: days }, () => Array(periods.length).fill(null))
    courseDetails[c.id] = []
    periods.forEach((p: any, pIdx: number) => {
      if (p.isBreak) {
        for (let d = 0; d < days; d++) {
          schedule[c.id][d][pIdx] = { type: "break" }
        }
      }
    })
  })

  const queue: any = []

  subjects.forEach((s: any) => {
    const classesForSem = classes.filter((c: any) => c.sem === s.semester)

    classesForSem.forEach((c: any) => {
      const lectureCredits = s.credits?.lecture || 0
      const tutorialCredits = s.credits?.tutorial || 0
      const practicalCredits = s.credits?.practical || 0

      const selectedFaculty =
        s.faculty && s.faculty.length > 0 ? s.faculty[Math.floor(Math.random() * s.faculty.length)] : "TBA"

      courseDetails[c.id].push({
        shortName: s.name,
        fullName: s.fullName || s.name,
        credits: s.credits,
        faculty: selectedFaculty,
        semester: s.semester,
      })

      const classrooms = Array.isArray(c.rooms) ? c.rooms : c.room ? [c.room] : ["TBA"]
      const labRooms = s.labRooms && s.labRooms.length > 0 ? s.labRooms : classrooms

      for (let n = 0; n < lectureCredits; n++) {
        const assignedRoom = classrooms[n % classrooms.length]
        queue.push({
          classId: c.id,
          className: `${c.sem} - ${c.sec}`, // Removed "Sem" prefix
          subName: s.name,
          assignedFaculty: selectedFaculty,
          isLab: false,
          isBlock: false,
          room: assignedRoom,
          weight: 5 + (8 - (n % periods.length)),
          duration: 1,
          priority: 5,
        })
      }

      for (let n = 0; n < tutorialCredits; n++) {
        const assignedRoom = classrooms[n % classrooms.length]
        queue.push({
          classId: c.id,
          className: `${c.sem} - ${c.sec}`,
          subName: s.name + " (Tutorial)",
          assignedFaculty: selectedFaculty,
          isLab: false,
          isBlock: true,
          room: assignedRoom,
          weight: 10 + (8 - (n % periods.length)),
          duration: 2,
          priority: 4,
        })
      }

      for (let n = 0; n < practicalCredits; n++) {
        const assignedRoom = labRooms[n % labRooms.length]
        queue.push({
          classId: c.id,
          className: `${c.sem} - ${c.sec}`,
          subName: s.name + " (Lab)",
          assignedFaculty: selectedFaculty,
          isLab: true,
          isBlock: true,
          room: assignedRoom,
          weight: 15 + (8 - (n % periods.length)),
          duration: 2,
          priority: 3,
        })
      }
    })
  })

  queue.sort((a: any, b: any) => {
    return b.weight - a.weight
  })

  const unassigned: any = []

  queue.forEach((item: any) => {
    let placed = false
    let attempts = 0

    const periodOrder = Array.from({ length: periods.length }, (_, i) => i).sort((a, b) => {
      const periodA = periods[a]
      const periodB = periods[b]
      if (periodA.isBreak) return 1
      if (periodB.isBreak) return -1
      return periodA.startTime.localeCompare(periodB.startTime)
    })

    while (!placed && attempts < 300) {
      const d = Math.floor(Math.random() * days)
      const periodIdx = periodOrder[attempts % periodOrder.length]
      const p = periodIdx

      if (saturdayHalfDay && d === 5) {
        const lunchBreakPeriod = periods.findIndex((period: any) => period.isBreak && period.startTime >= "13:00")
        if (lunchBreakPeriod !== -1 && p > lunchBreakPeriod) {
          attempts++
          continue
        }
      }

      if (p + item.duration > periods.length) {
        attempts++
        continue
      }

      let canPlace = true

      for (let offset = 0; offset < item.duration; offset++) {
        if (schedule[item.classId][d][p + offset]) {
          canPlace = false
          break
        }
      }

      if (canPlace) {
        let facFree = true
        if (!facultySchedule[item.assignedFaculty]) facultySchedule[item.assignedFaculty] = {}
        if (!facultySchedule[item.assignedFaculty][d]) facultySchedule[item.assignedFaculty][d] = {}

        for (let offset = 0; offset < item.duration; offset++) {
          if (facultySchedule[item.assignedFaculty][d][p + offset]) {
            facFree = false
            break
          }
        }

        let roomFree = true
        if (item.room && item.room !== "TBA") {
          if (!roomMap[item.room]) roomMap[item.room] = {}
          if (!roomMap[item.room][d]) roomMap[item.room][d] = {}

          for (let offset = 0; offset < item.duration; offset++) {
            if (roomMap[item.room][d][p + offset]) {
              roomFree = false
              break
            }
          }
        }

        if (facFree && roomFree) {
          for (let offset = 0; offset < item.duration; offset++) {
            schedule[item.classId][d][p + offset] = {
              type: "class",
              sub: item.subName,
              fac: item.assignedFaculty,
              room: item.room,
              isLab: item.isLab,
              className: item.className,
            }

            facultySchedule[item.assignedFaculty][d][p + offset] = true
            if (item.room && item.room !== "TBA") roomMap[item.room][d][p + offset] = true
          }
          placed = true
        }
      }
      attempts++
    }
    if (!placed) unassigned.push(item)
  })

  const response = {
    schedule,
    courseDetails,
    unassigned,
    metadata: { collegeName, department, academicYear },
    periods,
  }

  return NextResponse.json(response)
}
