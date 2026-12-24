"use client";

import { DashboardLayout } from "@/app/components/dashboard-layout";
import { AuthGuard } from "@/app/components/auth-guard";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FileText, Download, Search, ArrowLeft, Printer } from "lucide-react";
import { Button } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";
import { Textarea } from "@/app/components/ui/textarea";
import { readToken, getCurrentUserRoles } from "@/app/lib/auth";
import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } from "docx";
import { API_ORIGIN } from "@/app/lib/api";

interface Investigation {
  id: string;
  caseNumber: string;
  complaintId: string;
  complaintReference: string;
  category: string;
  status: string;
  priority: string;
  assignedInvestigator?: string | { id: string; firstName: string; lastName: string; email: string };
  assignedSupervisor?: string;
  startDate: string;
  targetCompletionDate: string;
  actualCompletionDate?: string;
  findings?: string;
  recommendation?: string;
  decision?: string;
  outcome?: string;
  complaint?: {
    complainantName?: string;
    complainantEmail?: string;
    description?: string;
    subject?: string;
    category?: string;
    incidentDate?: string;
    incidentLocation?: string;
  };
  report?: {
    id: string;
    referenceNumber: string;
    complainantName?: string;
    complainantEmail?: string;
    description?: string;
    subject?: string;
    category?: string;
    incidentDate?: string;
    incidentLocation?: string;
  };
}

interface ReportFormData {
  institutionName: string;
  departmentName: string;
  recordNumber: string;
  reportDate: string;
  reportTo: string;
  executiveSummary: string;
  allegationDate: string;
  accusedPerson: string;
  allegationDescription: string;
  documentsExamined: string;
  witnessesCount: string;
  accusedResponse: string;
  findings1: string;
  findings2: string;
  accusedDefense: string;
  conclusion: string;
  recommendation1: string;
  recommendation2: string;
  attachments: string;
  preparedBy: string;
  signature: string;
  date: string;
}

const statusColors: Record<string, string> = {
  "Under Investigation": "bg-orange-100 text-orange-800",
  "Report Submitted": "bg-yellow-100 text-yellow-800",
  "Under Review": "bg-indigo-100 text-indigo-800",
  "Returned for Further Investigation": "bg-red-100 text-red-800",
  "Pending Decision": "bg-purple-100 text-purple-800",
  "Referred": "bg-teal-100 text-teal-800",
  "Closed": "bg-gray-100 text-gray-800",
  "Reopened": "bg-pink-100 text-pink-800",
};

export default function EthicsReportsPage() {
  const router = useRouter();
  
  const [investigations, setInvestigations] = useState<Investigation[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("Closed");
  const [selectedInvestigation, setSelectedInvestigation] = useState<Investigation | null>(null);
  const [showReportForm, setShowReportForm] = useState(false);
  const [userRoles, setUserRoles] = useState<string[]>([]);
  const [currentUserName, setCurrentUserName] = useState("");
  
  const [formData, setFormData] = useState<ReportFormData>({
    institutionName: "",
    departmentName: "የስነ-ምግባር መከታተያ ክፍል",
    recordNumber: "",
    reportDate: new Date().toISOString().split('T')[0],
    reportTo: "",
    executiveSummary: "",
    allegationDate: "",
    accusedPerson: "",
    allegationDescription: "",
    documentsExamined: "",
    witnessesCount: "",
    accusedResponse: "",
    findings1: "",
    findings2: "",
    accusedDefense: "",
    conclusion: "",
    recommendation1: "",
    recommendation2: "",
    attachments: "",
    preparedBy: "",
    signature: "",
    date: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    const roles = getCurrentUserRoles();
    setUserRoles(roles);
    
    // Get current user name
    try {
      const token = readToken();
      if (token) {
        const payload = JSON.parse(atob(token.split('.')[1]));
        setCurrentUserName(`${payload.firstName || ''} ${payload.lastName || ''}`.trim());
      }
    } catch (e) {
      console.error('Error decoding token:', e);
    }

    const fetchInvestigations = async () => {
      try {
        const token = readToken();
        const response = await fetch(`${API_ORIGIN}/api/ethics/investigations`, { credentials: "include",
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });
        if (!response.ok) {
          if (response.status === 404) {
            console.warn('Investigations API endpoint not found. Using empty data.');
            setInvestigations([]);
            return;
          }
          throw new Error(`Failed to fetch investigations: ${response.status}`);
        }
        const data = await response.json();
        setInvestigations(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error('Error fetching investigations:', error);
        setInvestigations([]);
      } finally {
        setLoading(false);
      }
    };

    fetchInvestigations();
  }, []);

  const isEthicsUser = () => {
    return userRoles.some(role => role === 'ethics_anti_corruption' || role === 'admin');
  };

  const isAntiCorruptionManager = () => {
    return userRoles.includes('ethics_anti_corruption') && !userRoles.includes('admin') && !userRoles.includes('ethics_officer');
  };

  const filteredInvestigations = investigations.filter((inv) => {
    const matchesSearch = inv.caseNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         inv.complaintReference?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         inv.category?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = statusFilter === "all" || inv.status === statusFilter;
    return matchesSearch && matchesFilter;
  });

  const handleSelectInvestigation = (inv: Investigation) => {
    setSelectedInvestigation(inv);
    setShowReportForm(true);
    
    // Pre-fill form data with investigation details
    const investigatorName = typeof inv.assignedInvestigator === 'object' 
      ? `${inv.assignedInvestigator.firstName} ${inv.assignedInvestigator.lastName}` 
      : inv.assignedInvestigator || '';
    
    setFormData({
      ...formData,
      recordNumber: inv.caseNumber || '',
      reportDate: new Date().toISOString().split('T')[0],
      allegationDate: inv.startDate ? new Date(inv.startDate).toISOString().split('T')[0] : '',
      accusedPerson: inv.complaint?.complainantName || inv.report?.complainantName || '',
      allegationDescription: inv.complaint?.description || inv.report?.description || '',
      preparedBy: investigatorName || currentUserName,
      date: new Date().toISOString().split('T')[0],
    });
  };

  const handleBack = () => {
    setShowReportForm(false);
    setSelectedInvestigation(null);
  };

  const handleInputChange = (field: keyof ReportFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleDownloadWord = async () => {
    if (!selectedInvestigation) return;

    const docChildren: any[] = [
      new Paragraph({
        text: "የመጨረሻ ሪፖርት ማቅረቢያ ናሙና (Template)",
        heading: HeadingLevel.HEADING_1,
        alignment: AlignmentType.CENTER,
        spacing: { after: 200 }
      }),
      new Paragraph({
        text: formData.institutionName || "[የተቋሙ ስም]",
        alignment: AlignmentType.CENTER,
        spacing: { after: 100 }
      }),
      new Paragraph({
        text: formData.departmentName,
        alignment: AlignmentType.CENTER,
        spacing: { after: 100 }
      }),
      new Paragraph({
        text: "ጥብቅ ሚስጥር (CONFIDENTIAL)",
        alignment: AlignmentType.CENTER,
        spacing: { after: 200 }
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "መዝገብ ቁጥር፡- ", bold: true }),
          new TextRun(formData.recordNumber || "___________")
        ],
        spacing: { after: 100 }
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "ሪፖርቱ የቀረበበት ቀን፡- ", bold: true }),
          new TextRun(formData.reportDate || "___________")
        ],
        spacing: { after: 100 }
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "ለ፡- ", bold: true }),
          new TextRun(formData.reportTo || "[የተቋሙ ዋና ስራ አስፈፃሚ / የበላይ አመራር]")
        ],
        spacing: { after: 400 }
      }),

      // 1. Executive Summary
      new Paragraph({
        text: "1. አጭር መግቢያ (Executive Summary)",
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 400, after: 200 }
      }),
      new Paragraph({
        text: formData.executiveSummary || "[የአጭር መግቢያ ጽሑፍ እዚህ ይጻፋል]",
        spacing: { after: 400 }
      }),

      // 2. Summary of Allegation
      ...(isAntiCorruptionManager() ? [] : [
      new Paragraph({
        text: "2. የጥቆማው ዝርዝር (Summary of Allegation)",
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 400, after: 200 }
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "ጥቆማው የቀረበበት ቀን፡- ", bold: true }),
          new TextRun(formData.allegationDate || "___________")
        ],
        spacing: { after: 100 }
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "ተጠርጣሪው ግለሰብ/ክፍል፡- ", bold: true }),
          new TextRun(formData.accusedPerson || "___________")
        ],
        spacing: { after: 100 }
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "የቀረበው ክስ፡- ", bold: true }),
          new TextRun(formData.allegationDescription || "(ጥቆማው ምን እንደሚል በአጭሩ ይገለፅ)")
        ],
        spacing: { after: 400 }
      }),
      ]),

      // 3. Methodology
      ...(isAntiCorruptionManager() ? [] : [
      new Paragraph({
        text: "3. የተከናወኑ የምርመራ ሂደቶች (Methodology)",
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 400, after: 200 }
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "የተመረመሩ ሰነዶች ዝርዝር፡- ", bold: true }),
          new TextRun(formData.documentsExamined || "[የሰነዶች ዝርዝር]")
        ],
        spacing: { after: 100 }
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "ቃላቸውን የሰጡ ምስክሮች ብዛት፡- ", bold: true }),
          new TextRun(formData.witnessesCount || "___________")
        ],
        spacing: { after: 100 }
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "ተጠርጣሪው የሰጠው ምላሽ እና ማስተባበያ፡- ", bold: true }),
          new TextRun(formData.accusedResponse || "[የተጠርጣሪው ምላሽ]")
        ],
        spacing: { after: 400 }
      }),
      ]),

      // 4. Findings
      ...(isAntiCorruptionManager() ? [] : [
      new Paragraph({
        text: "4. የምርመራው ግኝቶች (Findings)",
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 400, after: 200 }
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "ግኝት 1፡- ", bold: true }),
          new TextRun(formData.findings1 || "[የመጀመሪያ ግኝት]")
        ],
        spacing: { after: 100 }
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "ግኝት 2፡- ", bold: true }),
          new TextRun(formData.findings2 || "[ተጨማሪ ግኝት ካለ]")
        ],
        spacing: { after: 100 }
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "የተጠርጣሪው መከላከያ፡- ", bold: true }),
          new TextRun(formData.accusedDefense || "[የተጠርጣሪው መከላከያ]")
        ],
        spacing: { after: 400 }
      }),
      ]),

      // 5. Conclusion
      new Paragraph({
        text: "5. ማጠቃለያ (Conclusion)",
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 400, after: 200 }
      }),
      new Paragraph({
        text: formData.conclusion || "[የማጠቃለያ ጽሑፍ]",
        spacing: { after: 400 }
      }),

      // 6. Recommendations
      new Paragraph({
        text: "6. የውሳኔ ሀሳቦች (Recommendations)",
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 400, after: 200 }
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "እርምጃ 1 (በግለሰቡ ላይ)፡- ", bold: true }),
          new TextRun(formData.recommendation1 || "[የመጀመሪያ እርምጃ]")
        ],
        spacing: { after: 100 }
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "እርምጃ 2 (በአሰራር ላይ)፡- ", bold: true }),
          new TextRun(formData.recommendation2 || "[ሁለተኛ እርምጃ]")
        ],
        spacing: { after: 400 }
      }),

      // 7. Attachments
      new Paragraph({
        text: "7. አባሪዎች (Attachments)",
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 400, after: 200 }
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "አባሪ ሀ፡- ", bold: true }),
          new TextRun("ኮፒ የተደረጉ የሰነድ ማስረጃዎች")
        ],
        spacing: { after: 100 }
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "አባሪ ለ፡- ", bold: true }),
          new TextRun("የተጠርጣሪው የምርመራ ቃል")
        ],
        spacing: { after: 400 }
      }),

      // Signature section
      new Paragraph({
        text: "ሪፖርቱን ያዘጋጀው ኃላፊ/ባለሙያ ስም፡- ___________________",
        spacing: { before: 400, after: 100 }
      }),
      new Paragraph({
        text: "ፊርማ፡- _______________ ቀን፡- _______________",
        spacing: { after: 200 }
      }),
    ];

    const doc = new Document({
      sections: [{
        properties: {},
        children: docChildren
      }]
    });

    const blob = await Packer.toBlob(doc);
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Investigation_Report_${selectedInvestigation.caseNumber}_${new Date().toISOString().split('T')[0]}.docx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <AuthGuard>
        <DashboardLayout>
          <div className="flex items-center justify-center h-64">
            <div className="text-gray-500">Loading investigations...</div>
          </div>
        </DashboardLayout>
      </AuthGuard>
    );
  }

  if (!isEthicsUser()) {
    return (
      <AuthGuard>
        <DashboardLayout>
          <div className="flex items-center justify-center h-64">
            <div className="text-red-500">Access denied. You don't have permission to view this page.</div>
          </div>
        </DashboardLayout>
      </AuthGuard>
    );
  }

  return (
    <AuthGuard>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Closed Investigation Reports</h1>
              <p className="text-gray-600 mt-1">Generate and download reports for closed investigations based on Ethiopian anti-corruption template</p>
            </div>
            {showReportForm && (
              <Button onClick={handleBack} variant="outline" className="gap-2">
                <ArrowLeft className="w-4 h-4" />
                Back to List
              </Button>
            )}
          </div>

          {!showReportForm ? (
            <>
              {/* Search and Filter */}
              <div className="flex gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    placeholder="Search by case number, reference, or category..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-4 py-2 border rounded-lg bg-white"
                >
                  <option value="Closed">Closed</option>
                  <option value="all">All Status</option>
                  <option value="Under Investigation">Under Investigation</option>
                  <option value="Report Submitted">Report Submitted</option>
                  <option value="Under Review">Under Review</option>
                </select>
              </div>

              {/* Investigations Table */}
              <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
                {filteredInvestigations.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">
                    <FileText className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                    <p>No closed investigations found</p>
                    <p className="text-sm mt-1">Closed investigations will appear here for report generation</p>
                    {investigations.length === 0 && (
                      <p className="text-xs mt-2 text-orange-600">Note: Unable to load investigations data. Please check your connection or contact support.</p>
                    )}
                  </div>
                ) : (
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Case Number</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Reference</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Category</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Status</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Priority</th>
                        <th className="px-6 py-3 text-right text-xs font-semibold text-gray-600 uppercase">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {filteredInvestigations.map((inv) => (
                        <tr key={inv.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 font-medium text-gray-900">{inv.caseNumber}</td>
                          <td className="px-6 py-4 text-sm text-gray-600">{inv.complaintReference}</td>
                          <td className="px-6 py-4 text-sm text-gray-600">{inv.category}</td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusColors[inv.status] || 'bg-gray-100 text-gray-800'}`}>
                              {inv.status}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${inv.priority === 'Urgent' ? 'bg-red-100 text-red-800' : inv.priority === 'High' ? 'bg-orange-100 text-orange-800' : 'bg-green-100 text-green-800'}`}>
                              {inv.priority}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="gap-1"
                              onClick={() => handleSelectInvestigation(inv)}
                            >
                              <FileText className="w-4 h-4" />
                              Generate Report
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          ) : (
            <div className="bg-white rounded-xl shadow-sm border p-6">
              <div className="mb-6 pb-4 border-b">
                <h2 className="text-xl font-semibold text-gray-900">Report for Case: {selectedInvestigation?.caseNumber}</h2>
                <p className="text-sm text-gray-600 mt-1">Fill in the report details below</p>
              </div>

              <div className="space-y-6">
                {/* Header Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">የተቋሙ ስም (Institution Name)</label>
                    <Input
                      value={formData.institutionName}
                      onChange={(e) => handleInputChange('institutionName', e.target.value)}
                      placeholder="Enter institution name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">የስነ-ምግባር መከታተያ ክፍል (Department)</label>
                    <Input
                      value={formData.departmentName}
                      onChange={(e) => handleInputChange('departmentName', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">መዝገብ ቁጥር (Record Number)</label>
                    <Input
                      value={formData.recordNumber}
                      onChange={(e) => handleInputChange('recordNumber', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">ሪፖርቱ የቀረበበት ቀን (Report Date)</label>
                    <Input
                      type="date"
                      value={formData.reportDate}
                      onChange={(e) => handleInputChange('reportDate', e.target.value)}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">ለ፡- (Report To)</label>
                    <Input
                      value={formData.reportTo}
                      onChange={(e) => handleInputChange('reportTo', e.target.value)}
                      placeholder="[የተቋሙ ዋና ስራ አስፈፃሚ / የበላይ አመራር]"
                    />
                  </div>
                </div>

                {/* 1. Executive Summary */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">1. አጭር መግቢያ (Executive Summary)</label>
                  <Textarea
                    value={formData.executiveSummary}
                    onChange={(e) => handleInputChange('executiveSummary', e.target.value)}
                    rows={4}
                    placeholder="Enter executive summary..."
                  />
                </div>

                {/* 2. Summary of Allegation - hidden from anti-corruption manager */}
                {!isAntiCorruptionManager() && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">ጥቆማው የቀረበበት ቀን (Allegation Date)</label>
                    <Input
                      type="date"
                      value={formData.allegationDate}
                      onChange={(e) => handleInputChange('allegationDate', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">ተጠርጣሪው ግለሰብ/ክፍል (Accused Person/Department)</label>
                    <Input
                      value={formData.accusedPerson}
                      onChange={(e) => handleInputChange('accusedPerson', e.target.value)}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">የቀረበው ክስ (Allegation Description)</label>
                    <Textarea
                      value={formData.allegationDescription}
                      onChange={(e) => handleInputChange('allegationDescription', e.target.value)}
                      rows={3}
                      placeholder="(ጥቆማው ምን እንደሚል በአጭሩ ይገለፅ)"
                    />
                  </div>
                </div>
                )}

                {/* 3. Methodology - hidden from anti-corruption manager */}
                {!isAntiCorruptionManager() && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">የተመረመሩ ሰነዶች ዝርዝር (Documents Examined)</label>
                    <Textarea
                      value={formData.documentsExamined}
                      onChange={(e) => handleInputChange('documentsExamined', e.target.value)}
                      rows={3}
                      placeholder="[የሰነዶች ዝርዝር]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">ቃላቸውን የሰጡ ምስክሮች ብዛት (Witnesses Count)</label>
                    <Input
                      value={formData.witnessesCount}
                      onChange={(e) => handleInputChange('witnessesCount', e.target.value)}
                      placeholder="___________"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">ተጠርጣሪው የሰጠው ምላሽ እና ማስተባበያ (Accused Response)</label>
                    <Textarea
                      value={formData.accusedResponse}
                      onChange={(e) => handleInputChange('accusedResponse', e.target.value)}
                      rows={3}
                      placeholder="[የተጠርጣሪው ምላሽ]"
                    />
                  </div>
                </div>
                )}

                {/* 4. Findings - hidden from anti-corruption manager */}
                {!isAntiCorruptionManager() && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">ግኝት 1 (Finding 1)</label>
                    <Textarea
                      value={formData.findings1}
                      onChange={(e) => handleInputChange('findings1', e.target.value)}
                      rows={3}
                      placeholder="[የመጀመሪያ ግኝት]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">ግኝት 2 (Finding 2)</label>
                    <Textarea
                      value={formData.findings2}
                      onChange={(e) => handleInputChange('findings2', e.target.value)}
                      rows={3}
                      placeholder="[ተጨማሪ ግኝት ካለ]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">የተጠርጣሪው መከላከያ (Accused Defense)</label>
                    <Textarea
                      value={formData.accusedDefense}
                      onChange={(e) => handleInputChange('accusedDefense', e.target.value)}
                      rows={3}
                      placeholder="[የተጠርጣሪው መከላከያ]"
                    />
                  </div>
                </div>
                )}

                {/* 5. Conclusion */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">5. ማጠቃለያ (Conclusion)</label>
                  <Textarea
                    value={formData.conclusion}
                    onChange={(e) => handleInputChange('conclusion', e.target.value)}
                    rows={4}
                    placeholder="[የማጠቃለያ ጽሑፍ]"
                  />
                </div>

                {/* 6. Recommendations */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">እርምጃ 1 (በግለሰቡ ላይ) (Recommendation 1 - Individual)</label>
                    <Textarea
                      value={formData.recommendation1}
                      onChange={(e) => handleInputChange('recommendation1', e.target.value)}
                      rows={3}
                      placeholder="[የመጀመሪያ እርምጃ]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">እርምጃ 2 (በአሰራር ላይ) (Recommendation 2 - Process)</label>
                    <Textarea
                      value={formData.recommendation2}
                      onChange={(e) => handleInputChange('recommendation2', e.target.value)}
                      rows={3}
                      placeholder="[ሁለተኛ እርምጃ]"
                    />
                  </div>
                </div>

                {/* 7. Attachments */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">7. አባሪዎች (Attachments)</label>
                  <div className="space-y-2 text-sm text-gray-600">
                    <div>አባሪ ሀ፡- ኮፒ የተደረጉ የሰነድ ማስረጃዎች</div>
                    <div>አባሪ ለ፡- የተጠርጣሪው የምርመራ ቃል</div>
                  </div>
                </div>

                {/* Signature Section */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">ሪፖርቱን ያዘጋጀው ኃላፊ/ባለሙያ ስም (Prepared By)</label>
                    <Input
                      value={formData.preparedBy}
                      onChange={(e) => handleInputChange('preparedBy', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">ፊርማ (Signature)</label>
                    <Input
                      value={formData.signature}
                      onChange={(e) => handleInputChange('signature', e.target.value)}
                      placeholder="___________________"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">ቀን (Date)</label>
                    <Input
                      type="date"
                      value={formData.date}
                      onChange={(e) => handleInputChange('date', e.target.value)}
                    />
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-4 pt-6 border-t">
                  <Button onClick={handleDownloadWord} className="gap-2 bg-blue-600 hover:bg-blue-700">
                    <Download className="w-4 h-4" />
                    Download Word Document
                  </Button>
                  <Button onClick={handlePrint} variant="outline" className="gap-2">
                    <Printer className="w-4 h-4" />
                    Print Report
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </DashboardLayout>
    </AuthGuard>
  );
}
