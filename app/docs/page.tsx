"use client"

import { DashboardLayout } from "@/app/components/dashboard-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/app/components/ui/card"
import { Button } from "@/app/components/ui/button"
import { FileText, BookOpen, Download, ExternalLink } from "lucide-react"
import Link from "next/link"

export default function DocsPage() {
  const documents = [
    {
      title: "System Requirements",
      description: "Comprehensive system requirements document covering all modules, functional requirements, and technical specifications.",
      path: "/docs/SYSTEM_REQUIREMENTS.md",
      icon: <FileText className="w-6 h-6" />,
      color: "bg-blue-50"
    },
    {
      title: "User Manual",
      description: "Role-based user manual with detailed instructions for all 15 user roles including workflows and common tasks.",
      path: "/docs/USER_MANUAL.md",
      icon: <BookOpen className="w-6 h-6" />,
      color: "bg-green-50"
    }
  ]

  return (
    <DashboardLayout showHeading={false}>
      <div className="space-y-6 pt-8 md:pt-12">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-primary">
            Documentation
          </h1>
          <p className="text-muted-foreground mt-2">
            System requirements and user manuals for the Anti-Corruption and Complaint Management System
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {documents.map((doc) => (
            <Card key={doc.path} className={`${doc.color} border-0`}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white rounded-lg shadow-sm">
                      {doc.icon}
                    </div>
                    <CardTitle className="text-lg">{doc.title}</CardTitle>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-700 mb-4">
                  {doc.description}
                </p>
                <div className="flex gap-2">
                  <Link href={doc.path} target="_blank" className="flex-1">
                    <Button variant="default" className="w-full gap-2">
                      <ExternalLink className="w-4 h-4" />
                      View
                    </Button>
                  </Link>
                  <Button 
                    variant="outline" 
                    className="gap-2"
                    onClick={() => {
                      const link = document.createElement('a')
                      link.href = doc.path
                      link.download = doc.path.split('/').pop() || 'document.md'
                      link.click()
                    }}
                  >
                    <Download className="w-4 h-4" />
                    Download
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="bg-gray-50 border-0">
          <CardHeader>
            <CardTitle className="text-base">Quick Links</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-4 text-sm">
              <Link href="/users" className="text-blue-600 hover:underline flex items-center gap-2">
                <ExternalLink className="w-4 h-4" />
                User Management
              </Link>
              <Link href="/admin" className="text-blue-600 hover:underline flex items-center gap-2">
                <ExternalLink className="w-4 h-4" />
                Admin Dashboard
              </Link>
              <Link href="/departments" className="text-blue-600 hover:underline flex items-center gap-2">
                <ExternalLink className="w-4 h-4" />
                Department Management
              </Link>
              <Link href="/admin/settings" className="text-blue-600 hover:underline flex items-center gap-2">
                <ExternalLink className="w-4 h-4" />
                System Settings
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
