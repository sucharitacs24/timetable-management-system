"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import ConfigurationForm from "./configuration-form"
import TimetableView from "./timetable-view"
import TeacherTimetable from "./teacher-timetable"
import ClassroomTimetable from "./classroom-timetable"

interface DashboardProps {
  onLogout: () => void
}

export default function Dashboard({ onLogout }: DashboardProps) {
  const [collegeName, setCollegeName] = useState("BMS College of Engineering")
  const [activeTab, setActiveTab] = useState("config")
  const [schedule, setSchedule] = useState<any>(null)

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" })
    onLogout()
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Timetable Generator</h1>
            <p className="text-sm text-slate-600">{collegeName}</p>
          </div>
          <Button
            onClick={handleLogout}
            variant="outline"
            className="text-slate-700 border-slate-300 hover:bg-slate-50 bg-transparent"
          >
            Logout
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4 mb-8">
            <TabsTrigger value="config">Configuration</TabsTrigger>
            <TabsTrigger value="class-timetable">Class Timetable</TabsTrigger>
            <TabsTrigger value="teacher-timetable">Teacher Timetable</TabsTrigger>
            <TabsTrigger value="classroom-timetable">Classroom Timetable</TabsTrigger>
          </TabsList>

          <TabsContent value="config">
            <ConfigurationForm
              collegeName={collegeName}
              onCollegeNameChange={setCollegeName}
              onGenerate={(data) => {
                setSchedule(data)
                setActiveTab("class-timetable")
              }}
            />
          </TabsContent>

          <TabsContent value="class-timetable">
            {schedule ? (
              <TimetableView schedule={schedule} collegeName={collegeName} viewType="class" />
            ) : (
              <Card className="p-8 text-center">
                <p className="text-slate-600">Generate a timetable first to view it here.</p>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="teacher-timetable">
            {schedule ? (
              <TeacherTimetable schedule={schedule} collegeName={collegeName} />
            ) : (
              <Card className="p-8 text-center">
                <p className="text-slate-600">Generate a timetable first to view it here.</p>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="classroom-timetable">
            {schedule ? (
              <ClassroomTimetable schedule={schedule} collegeName={collegeName} />
            ) : (
              <Card className="p-8 text-center">
                <p className="text-slate-600">Generate a timetable first to view it here.</p>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}
