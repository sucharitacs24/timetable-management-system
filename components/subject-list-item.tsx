"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"

interface SubjectListItemProps {
  subject: any
  onEdit: (id: string, data: { name?: string; faculty: string[]; labRooms: string[]; credits?: any }) => void
  onDelete: () => void
}

export default function SubjectListItem({ subject, onEdit, onDelete }: SubjectListItemProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [name, setName] = useState(subject.name)
  const [creditsLec, setCreditsLec] = useState(subject.credits.lecture.toString())
  const [creditsTut, setCreditsTut] = useState(subject.credits.tutorial.toString())
  const [creditsPrac, setCreditsPrac] = useState(subject.credits.practical.toString())
  const [faculty, setFaculty] = useState(subject.faculty.join(", "))
  const [labRooms, setLabRooms] = useState(subject.labRooms.join(", "))

  const handleSave = () => {
    onEdit(subject.id, {
      name,
      faculty: faculty
        .split(",")
        .map((f) => f.trim())
        .filter((f) => f),
      labRooms: labRooms
        .split(",")
        .map((r) => r.trim())
        .filter((r) => r),
      credits: {
        lecture: Number.parseInt(creditsLec),
        tutorial: Number.parseInt(creditsTut),
        practical: Number.parseInt(creditsPrac),
      },
    })
    setIsEditing(false)
  }

  if (isEditing) {
    return (
      <Card className="p-4 bg-blue-50 border-blue-200">
        <div className="space-y-3">
          <div>
            <label className="text-xs font-bold text-slate-600">Subject Name</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Subject Name" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-600">Lecture Credits</label>
              <Input type="number" value={creditsLec} onChange={(e) => setCreditsLec(e.target.value)} min="0" />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600">Tutorial Credits</label>
              <Input type="number" value={creditsTut} onChange={(e) => setCreditsTut(e.target.value)} min="0" />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600">Practical Credits</label>
              <Input type="number" value={creditsPrac} onChange={(e) => setCreditsPrac(e.target.value)} min="0" />
            </div>
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600">Faculty (Comma-separated)</label>
            <Input value={faculty} onChange={(e) => setFaculty(e.target.value)} placeholder="Dr. John, Dr. Jane" />
          </div>
          {subject.isLab && (
            <div>
              <label className="text-xs font-bold text-slate-600">Lab Rooms (Comma-separated)</label>
              <Input value={labRooms} onChange={(e) => setLabRooms(e.target.value)} placeholder="Lab 101, Lab 102" />
            </div>
          )}
          <div className="flex gap-2">
            <Button onClick={handleSave} className="bg-green-600 flex-1">
              Save
            </Button>
            <Button onClick={() => setIsEditing(false)} variant="outline" className="flex-1">
              Cancel
            </Button>
          </div>
        </div>
      </Card>
    )
  }

  return (
    <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200">
      <div>
        <span className="font-semibold">{subject.name}</span>
        <div className="text-slate-500 text-sm mt-1">
          {subject.fullName} | Sem {subject.semester} | Credits: {subject.credits.total} (L:{subject.credits.lecture} T:
          {subject.credits.tutorial} P:{subject.credits.practical})
        </div>
        <div className="text-slate-600 text-sm">
          Faculty: {subject.faculty.length > 0 ? subject.faculty.join(", ") : "Not assigned"}
        </div>
        {subject.labRooms && subject.labRooms.length > 0 && subject.labRooms[0] !== "" && (
          <div className="text-slate-600 text-sm">Lab Rooms: {subject.labRooms.join(", ")}</div>
        )}
      </div>
      <div className="flex gap-2">
        <Button onClick={() => setIsEditing(true)} variant="outline" size="sm">
          Edit
        </Button>
        <Button onClick={onDelete} variant="destructive" size="sm">
          Remove
        </Button>
      </div>
    </div>
  )
}
