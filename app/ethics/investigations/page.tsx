"use client";

import { DashboardLayout } from "@/app/components/dashboard-layout";
import { AuthGuard } from "@/app/components/auth-guard";
import { useRouter } from "next/navigation";
import { useEffect, useState, useRef } from "react";
import { Search, Filter, Download, Eye, Plus, AlertTriangle, Clock, CheckCircle, FileText, X } from "lucide-react";
import { Button } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/app/components/ui/select";
import { Badge } from "@/app/components/ui/badge";
import { readToken, getCurrentUserRoles, getCurrentUserId } from "@/app/lib/auth";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/app/components/ui/tabs";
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

const priorityColors: Record<string, string> = {
  "Low": "bg-green-100 text-green-800",
  "High": "bg-orange-100 text-orange-800",
  "Urgent": "bg-red-100 text-red-800",
};

export default function InvestigationsPage() {
  const router = useRouter();
  
  const [investigations, setInvestigations] = useState<Investigation[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [activeTab, setActiveTab] = useState("all");
  const [reportInvestigation, setReportInvestigation] = useState<any>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportMessages, setReportMessages] = useState<any[]>([]);
  const [newReportMessage, setNewReportMessage] = useState("");
  const [sendingReportMessage, setSendingReportMessage] = useState(false);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [sendingTemplate, setSendingTemplate] = useState(false);
  const templateRef = useRef<HTMLDivElement>(null);
  const userRoles = getCurrentUserRoles();
  const isEthicsOfficer = userRoles.includes('ethics_officer');
  const isAntiCorruptionManager = userRoles.includes('ethics_anti_corruption');

  const submittedStatuses = ['Report Submitted', 'Under Review', 'Returned for Further Investigation', 'Pending Decision', 'Referred', 'Closed', 'Reopened'];

  const collectTemplateFields = () => {
    if (!templateRef.current) return [] as { label: string; value: string }[];
    const fields: { label: string; value: string }[] = [];
    templateRef.current.querySelectorAll('input, textarea').forEach((el) => {
      const input = el as HTMLInputElement | HTMLTextAreaElement;
      const labelEl = input.closest('label');
      let label = labelEl ? (labelEl.textContent || '').replace(/\s+/g, ' ').trim() : '';
      if (!label) {
        const prev = input.previousElementSibling;
        label = prev?.textContent?.trim() || '';
      }
      fields.push({ label, value: input.value });
    });
    return fields;
  };

  const handleSaveTemplate = () => {
    const values = collectTemplateFields().map(f => f.value);
    localStorage.setItem('investigation_template', JSON.stringify(values));
    alert('Template saved successfully.');
  };

  const handleSendTemplateToOrgHead = async () => {
    const content = collectTemplateFields()
      .filter(f => f.value.trim())
      .map(f => `${f.label}: ${f.value}`)
      .join('\n');
    if (!content.trim()) {
      alert('Template is empty. Please fill in the fields first.');
      return;
    }
    setSendingTemplate(true);
    try {
      const token = readToken();
      const response = await fetch(`${API_ORIGIN}/api/ethics/investigations/template/send`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ content }),
      });
      if (response.ok) {
        alert('Template sent to Org Head successfully.');
      } else {
        alert('Failed to send template to Org Head.');
      }
    } catch (error) {
      console.error('Error sending template:', error);
      alert('Failed to send template to Org Head.');
    } finally {
      setSendingTemplate(false);
    }
  };

  useEffect(() => {
    if (!showTemplateModal) return;
    const saved = localStorage.getItem('investigation_template');
    if (saved && templateRef.current) {
      try {
        const values: string[] = JSON.parse(saved);
        const fields = templateRef.current.querySelectorAll('input, textarea');
        fields.forEach((el, i) => {
          const input = el as HTMLInputElement | HTMLTextAreaElement;
          if (values[i] !== undefined) input.value = values[i];
        });
      } catch {}
    }

    // Auto-fill sections 2-4 from the latest submitted investigation report
    const fillFromReport = async () => {
      try {
        const token = readToken();
        const listRes = await fetch(`${API_ORIGIN}/api/ethics/investigations?bypassUserFilter=true`, {
          headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!listRes.ok) return;
        const listData = await listRes.json();
        const list = Array.isArray(listData) ? listData : (listData.investigations || listData.data || []);
        const submitted = list
          .filter((i: any) => submittedStatuses.includes(i.status))
          .sort((a: any, b: any) => new Date(b.createdAt || b.startDate || 0).getTime() - new Date(a.createdAt || a.startDate || 0).getTime());
        if (!submitted.length) return;

        const detailRes = await fetch(`${API_ORIGIN}/api/ethics/investigations/${submitted[0].id}`, {
          headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!detailRes.ok) return;
        const inv = await detailRes.json();
        const fd = inv.formData
          ? (typeof inv.formData === 'string' ? JSON.parse(inv.formData) : inv.formData)
          : {};
        const report = inv.report || inv.complaint || {};

        const fields = templateRef.current?.querySelectorAll('input, textarea');
        if (!fields) return;
        const setVal = (idx: number, val: any) => {
          const el = fields[idx] as HTMLInputElement | HTMLTextAreaElement;
          if (el && val !== undefined && val !== null && String(val).trim() !== '') {
            el.value = String(val);
          }
        };
        const toDateInput = (d: any) => {
          if (!d) return '';
          const date = new Date(d);
          return isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
        };
        const typeLabels: Record<string, string> = {
          phone: 'የስልክ',
          letter: 'የመልክት መፃፃፍ',
          in_person: 'ቀጥታ በአካል',
          interview: 'በኢንተርቪው',
        };

        // Section 2: የጥቆማው ዝርዝር (indices 6,7,8)
        setVal(6, toDateInput(fd.complaintInfo?.reportDate || report.createdAt || inv.createdAt));
        const suspectNames = Array.isArray(fd.suspects)
          ? fd.suspects.map((s: any) => s?.name || s?.department || '').filter(Boolean).join(', ')
          : '';
        setVal(7, suspectNames || report.suspectName || report.suspect || '');
        setVal(8, fd.complaintInfo?.content || fd.complaintInfo?.description || report.description || '');

        // Section 3: የተከናወኑ የምርመራ ሂደቶች (index 9)
        const processes = Array.isArray(fd.processes) ? fd.processes : [];
        const methodologyParts = processes.map((p: any) =>
          `- ${typeLabels[p?.type] || p?.type || ''}${p?.date ? ` (${p.date})` : ''}: ${p?.info || ''}`.trim()
        );
        const witnessInfo = fd.witnesses || fd.witnessCount || fd.numWitnesses;
        if (witnessInfo) methodologyParts.push(`- ምስክሮች ብዛት: ${witnessInfo}`);
        const suspectResponse = fd.suspectResponse || fd.response || fd.suspectReply;
        if (suspectResponse) methodologyParts.push(`- የተጠርጣሪው ምላሽ: ${suspectResponse}`);
        setVal(9, methodologyParts.filter(Boolean).join('\n'));

        // Section 4: የምርመራው ግኝቶች (indices 10,11,12)
        setVal(10, fd.finding || '');
        setVal(11, fd.finding2 || '');
        setVal(12, fd.challenges || fd.defense || '');
      } catch (error) {
        console.error('Error auto-filling template from report:', error);
      }
    };
    fillFromReport();
  }, [showTemplateModal]);

  const openReport = async (id: string) => {
    setReportLoading(true);
    setReportMessages([]);
    try {
      const token = readToken();
      const response = await fetch(`${API_ORIGIN}/api/ethics/investigations/${id}`, { credentials: "include",
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setReportInvestigation(data);
        const reportId = data.reportId || data.report?.id || data.complaintId;
        if (reportId) {
          const msgResponse = await fetch(`${API_ORIGIN}/api/ethics/anticorruption/reports/${reportId}/messages`, { credentials: "include",
            headers: { 'Authorization': `Bearer ${token}` },
          });
          if (msgResponse.ok) {
            const messages = await msgResponse.json();
            setReportMessages(Array.isArray(messages) ? messages : []);
          }
        }
      }
    } catch (error) {
      console.error('Error fetching investigation report:', error);
    } finally {
      setReportLoading(false);
    }
  };

  const sendReportMessage = async () => {
    if (!reportInvestigation || !newReportMessage.trim()) return;
    setSendingReportMessage(true);
    try {
      const token = readToken();
      const reportId = reportInvestigation.reportId || reportInvestigation.report?.id || reportInvestigation.complaintId;
      const response = await fetch(`${API_ORIGIN}/api/ethics/anticorruption/reports/${reportId}/messages`, { credentials: "include",
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message: newReportMessage.trim(), visibility: 'INTERNAL_ONLY' }),
      });
      if (response.ok) {
        const data = await response.json();
        setNewReportMessage("");
        setReportMessages(prev => [...prev, data]);
      }
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setSendingReportMessage(false);
    }
  };

  const getReportFormData = () => {
    if (!reportInvestigation?.formData) return null;
    try {
      return typeof reportInvestigation.formData === 'string' ? JSON.parse(reportInvestigation.formData) : reportInvestigation.formData;
    } catch {
      return null;
    }
  };

  useEffect(() => {
    // Check URL parameters for filter
    const urlParams = new URLSearchParams(window.location.search);
    const filterParam = urlParams.get('filter');
    
    if (filterParam === 'closed') {
      setStatusFilter('Closed');
      setActiveTab('closed');
    }

    const checkSecretCodeStatus = async () => {
      try {
        // Check if user has verified secret code in this session
        const sessionVerified = sessionStorage.getItem('secretCodeVerified');
        if (sessionVerified === 'true') {
          console.log('[Investigations] Secret code already verified in this session, skipping check');
          return true;
        }

        const token = localStorage.getItem("accessToken") || localStorage.getItem("jwt") || localStorage.getItem("token") || "";
        const response = await fetch(`${API_ORIGIN}/api/secret-code/status`, { credentials: "include",
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });
        if (response.ok) {
          const data = await response.json();
          const status = data.status;
          
          if (status === 'NOT_CREATED' || status === 'RESET_REQUIRED') {
            // Store the current URL for redirect after secret code creation
            sessionStorage.setItem('secretCodeRedirectUrl', '/ethics/investigations');
            router.push('/secret-code/create-secret-code');
            return false;
          } else if (status === 'VERIFICATION_REQUIRED') {
            // Store the current URL for redirect after verification
            sessionStorage.setItem('secretCodeRedirectUrl', '/ethics/investigations');
            router.push('/secret-code/verify');
            return false;
          }
          // If status is 'VERIFIED', proceed to fetch investigations
          return true;
        }
      } catch (error) {
        console.error('Error checking secret code status:', error);
      }
      return true; // Proceed if status check fails
    };

    const fetchInvestigations = async () => {
      try {
        const token = localStorage.getItem("accessToken") || localStorage.getItem("jwt") || localStorage.getItem("token") || "";
        const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {};
        const response = await fetch(`${API_ORIGIN}/api/ethics/investigations?bypassUserFilter=true`, { credentials: "include", headers });
        if (!response.ok) {
          throw new Error('Failed to fetch investigations');
        }
        const data = await response.json();
        console.log('[Fetched Investigations]', data);
        console.log('[Investigation Statuses]', data.map((inv: any) => ({ caseNumber: inv.caseNumber, status: inv.status })));
        setInvestigations(data);
      } catch (error) {
        console.error('Error fetching investigations:', error);
        setInvestigations([]);
      } finally {
        setLoading(false);
      }
    };

    // Check secret code status first
    checkSecretCodeStatus().then((canProceed) => {
      // Only fetch investigations if secret code check passed
      if (canProceed) {
        fetchInvestigations();
      }
    });
  }, [router]);

  const filteredInvestigations = investigations.filter((investigation) => {
    const investigatorName = typeof investigation.assignedInvestigator === 'string'
      ? investigation.assignedInvestigator
      : investigation.assignedInvestigator
        ? `${investigation.assignedInvestigator.firstName} ${investigation.assignedInvestigator.lastName}`
        : '';

    const matchesSearch =
      investigation.caseNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      investigation.complaintReference.toLowerCase().includes(searchTerm.toLowerCase()) ||
      investigatorName.toLowerCase().includes(searchTerm.toLowerCase());

    // When closed tab is active, allow Closed, Approved, and Under Review statuses
    const matchesStatus = activeTab === "closed" 
      ? ["Closed", "Approved", "Under Review"].includes(investigation.status)
      : (statusFilter === "all" || investigation.status === statusFilter);
    
    const matchesCategory = categoryFilter === "all" || investigation.category === categoryFilter;
    const matchesPriority = priorityFilter === "all" || investigation.priority === priorityFilter;

    // Exclude Closed, Under Review, and Approved investigations from the main list
    // They should only appear if explicitly filtered via tab or status filter
    const excludeStatuses = ["Closed", "Under Review", "Approved"];
    const isExcluded = excludeStatuses.includes(investigation.status) && 
                      statusFilter === "all" && 
                      activeTab !== "closed";

    // Tab filtering
    let matchesTab = true;
    if (activeTab === "active") {
      matchesTab = ["Under Investigation", "Report Submitted", "Returned for Further Investigation", "Pending Decision"].includes(investigation.status);
    } else if (activeTab === "overdue") {
      const targetDate = new Date(investigation.targetCompletionDate);
      matchesTab = targetDate < new Date() && !investigation.actualCompletionDate;
    } else if (activeTab === "closed") {
      matchesTab = ["Closed", "Approved", "Under Review"].includes(investigation.status);
    }

    const result = matchesSearch && matchesStatus && matchesCategory && matchesPriority && matchesTab && !isExcluded;
    
    // Console log for debugging
    if (activeTab === "closed") {
      console.log('[Filtered Investigation]', {
        caseNumber: investigation.caseNumber,
        status: investigation.status,
        matchesSearch,
        matchesStatus,
        matchesCategory,
        matchesPriority,
        matchesTab,
        isExcluded,
        result
      });
    }

    return result;
  });

  // Console log for debugging filtered results
  console.log('[Filter Debug]', {
    activeTab,
    statusFilter,
    totalInvestigations: investigations.length,
    filteredCount: filteredInvestigations.length,
    closedCount: investigations.filter((i) => i.status === 'Closed').length,
    approvedCount: investigations.filter((i) => i.status === 'Approved').length
  });

  const handleExport = () => {
    // TODO: Implement export functionality
    console.log("Exporting investigations...");
  };

  const isOverdue = (investigation: Investigation) => {
    if (investigation.actualCompletionDate) return false;
    const targetDate = new Date(investigation.targetCompletionDate);
    return targetDate < new Date();
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toISOString().split('T')[0];
  };

  return (
    <AuthGuard>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                {statusFilter === 'Closed' ? 'Closed Cases' : 'Cases & Investigations'}
              </h1>
              <p className="text-gray-600 mt-1">
                {statusFilter === 'Closed' ? 'View all closed investigation cases' : 'Manage investigation lifecycle from assessment to closure'}
              </p>
            </div>
            <div className="flex gap-2">
              {!isEthicsOfficer && (
                <Button
                  variant="outline"
                  onClick={() => setShowTemplateModal(true)}
                  className="gap-2"
                >
                  <FileText className="w-4 h-4" />
                  የመጨረሻ ሪፖርት ማቅረቢያ ናሙና (Template)
                </Button>
              )}
              {statusFilter !== 'Closed' && (
                <Button
                  onClick={() => router.push("/ethics/investigations/new")}
                  className="gap-2"
                >
                  <Plus className="w-4 h-4" />
                  New Case
                </Button>
              )}
            </div>
          </div>

          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList>
              <TabsTrigger value="all">All Cases</TabsTrigger>
              <TabsTrigger value="active">Active</TabsTrigger>
              <TabsTrigger value="overdue">
                Overdue
                {investigations.filter((i) => isOverdue(i)).length > 0 && (
                  <Badge className="ml-2 bg-red-500">
                    {investigations.filter((i) => isOverdue(i)).length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="closed">የታዩ ጥቆማዎች / Closed</TabsTrigger>
            </TabsList>
          </Tabs>

          {/* Filters */}
          <div className="bg-white rounded-xl shadow-sm border p-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search by case number, reference, or investigator..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full md:w-48">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="Under Investigation">Under Investigation</SelectItem>
                  <SelectItem value="Report Submitted">Report Submitted</SelectItem>
                  <SelectItem value="Under Review">Under Review</SelectItem>
                  <SelectItem value="Returned for Further Investigation">Returned for Further Investigation</SelectItem>
                  <SelectItem value="Pending Decision">Pending Decision</SelectItem>
                  <SelectItem value="Referred">Referred</SelectItem>
                  <SelectItem value="Closed">Closed</SelectItem>
                </SelectContent>
              </Select>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-full md:w-48">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="Bribery">Bribery</SelectItem>
                  <SelectItem value="Fraud">Fraud</SelectItem>
                  <SelectItem value="Favoritism">Favoritism</SelectItem>
                  <SelectItem value="Abuse of Authority">Abuse of Authority</SelectItem>
                  <SelectItem value="Conflict of Interest">Conflict of Interest</SelectItem>
                </SelectContent>
              </Select>
              <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                <SelectTrigger className="w-full md:w-48">
                  <SelectValue placeholder="Priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priorities</SelectItem>
                  <SelectItem value="Low">Low</SelectItem>
                  <SelectItem value="High">High</SelectItem>
                  <SelectItem value="Urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" onClick={handleExport} className="gap-2">
                <Download className="w-4 h-4" />
                Export
              </Button>
            </div>
          </div>

          {/* Investigations Table */}
          <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
            {loading ? (
              <div className="p-8 text-center text-gray-500">Loading investigations...</div>
            ) : filteredInvestigations.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <AlertTriangle className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p>No investigations found</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Case Number
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Complaint Ref
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Category
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Priority
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Investigator
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Start Date
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Target Date
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {filteredInvestigations.map((investigation) => (
                      <tr key={investigation.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {investigation.caseNumber}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                          {investigation.complaintReference}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                          {investigation.category}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <Badge className={statusColors[investigation.status] || "bg-gray-100 text-gray-800"}>
                              {investigation.status}
                            </Badge>
                            {isOverdue(investigation) && (
                              <Clock className="w-4 h-4 text-red-500" />
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Badge className={priorityColors[investigation.priority] || "bg-gray-100 text-gray-800"}>
                            {investigation.priority}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                          {typeof investigation.assignedInvestigator === 'string'
                            ? investigation.assignedInvestigator || "-"
                            : investigation.assignedInvestigator
                              ? `${investigation.assignedInvestigator.firstName} ${investigation.assignedInvestigator.lastName}`
                              : "-"}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                          {formatDate(investigation.startDate)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                          {formatDate(investigation.targetCompletionDate)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                          <div className="flex items-center gap-1">
                            {submittedStatuses.includes(investigation.status) && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openReport(investigation.id)}
                                className="gap-1"
                                title="View Investigation Report"
                              >
                                <FileText className="w-4 h-4" />
                                Report
                              </Button>
                            )}
                            {!isEthicsOfficer && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => router.push(`/ethics/investigations/${investigation.id}`)}
                                className="gap-1"
                              >
                                <Eye className="w-4 h-4" />
                                View
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Investigation Report Template Modal */}
          {showTemplateModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-lg w-full max-w-4xl max-h-[90vh] overflow-y-auto p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                    <FileText className="w-5 h-5" />
                    የመጨረሻ ሪፖርት ማቅረቢያ ናሙና (Template)
                  </h2>
                  <Button variant="ghost" size="sm" onClick={() => setShowTemplateModal(false)}>
                    <X className="w-4 h-4" />
                  </Button>
                </div>
                <div className="space-y-6 text-gray-900" ref={templateRef}>
                  {/* Header */}
                  <div className="text-center border-b pb-4">
                    <input disabled={!isAntiCorruptionManager} className="text-xl font-bold text-center w-full bg-transparent border-b border-transparent focus:border-gray-400 outline-none" />
                    <input disabled={!isAntiCorruptionManager} className="text-lg font-semibold text-center w-full bg-transparent border-b border-transparent focus:border-gray-400 outline-none mt-1" />
                    <p className="text-sm font-bold text-red-700 mt-2">ጥብቅ ሚስጥር (CONFIDENTIAL)</p>
                    <div className="flex justify-between text-sm mt-4 gap-4">
                      <label className="flex items-center gap-2">መዝገብ ቁጥር፡- <input disabled={!isAntiCorruptionManager} className="bg-transparent border-b border-gray-400 outline-none w-32 text-center" /></label>
                      <label className="flex items-center gap-2">ሪፖርቱ የቀረበበት ቀን፡- <input disabled={!isAntiCorruptionManager} type="date" className="bg-transparent border-b border-gray-400 outline-none" /></label>
                    </div>
                    <label className="flex items-center gap-2 text-sm mt-2 justify-center">ለ፡- <input disabled={!isAntiCorruptionManager} className="bg-transparent border-b border-gray-400 outline-none flex-1 max-w-md text-center" /></label>
                  </div>

                  {/* 1. አጭር መግቢያ */}
                  <div>
                    <h3 className="text-md font-semibold border-b pb-2 mb-3">1. አጭር መግቢያ (Executive Summary)</h3>
                    <textarea disabled={!isAntiCorruptionManager} rows={4} className="w-full px-3 py-2 border rounded-lg bg-white text-sm leading-relaxed disabled:bg-gray-50 disabled:text-gray-500" />
                  </div>

                  {/* 2. የጥቆማው ዝርዝር */}
                  <div>
                    <h3 className="text-md font-semibold border-b pb-2 mb-3">2. የጥቆማው ዝርዝር (Summary of Allegation)</h3>
                    <div className="space-y-2">
                      <label className="flex items-center gap-2"><span className="font-medium whitespace-nowrap">ጥቆማው የቀረበበት ቀን፡-</span> <input disabled={!isAntiCorruptionManager} type="date" className="border-b border-gray-400 bg-transparent outline-none px-1 disabled:bg-gray-50" /></label>
                      <label className="flex items-center gap-2"><span className="font-medium whitespace-nowrap">ተጠርጣሪው ግለሰብ/ክፍል፡-</span> <input disabled={!isAntiCorruptionManager} className="border-b border-gray-400 bg-transparent outline-none px-1 flex-1 disabled:bg-gray-50" /></label>
                      <label className="flex items-start gap-2"><span className="font-medium whitespace-nowrap pt-1">የቀረበው ክስ፡-</span> <textarea disabled={!isAntiCorruptionManager} rows={2} className="border rounded-lg bg-white px-2 py-1 flex-1 text-sm disabled:bg-gray-50 disabled:text-gray-500" /></label>
                    </div>
                  </div>

                  {/* 3. የተከናወኑ የምርመራ ሂደቶች */}
                  <div>
                    <h3 className="text-md font-semibold border-b pb-2 mb-3">3. የተከናወኑ የምርመራ ሂደቶች (Methodology)</h3>
                    <ul className="list-disc list-inside space-y-2 text-gray-700">
                      <li>የተመረመሩ ሰነዶች ዝርዝር (ለምሳሌ፡ የግዥ ሰነዶች፣ ደረሰኞች፣ ቃለ-ጉባኤዎች)።</li>
                      <li>ቃላቸውን የሰጡ ምስክሮች ብዛት (ስማቸው በሚስጥር ኮድ ተተክቶ፣ ለምሳሌ፡ ምስክር 01፣ ምስክር 02)።</li>
                      <li>ተጠርጣሪው የሰጠው ምላሽ እና ማስተባበያ።</li>
                    </ul>
                    <textarea disabled={!isAntiCorruptionManager} rows={4} placeholder="የተመረመሩ ሰነዶችን፣ ምስክሮችን እና ተጠርጣሪውን ምላሽ ይመዝግቡ..." className="w-full mt-3 px-3 py-2 border rounded-lg bg-white text-sm disabled:bg-gray-50" />
                  </div>

                  {/* 4. የምርመራው ግኝቶች */}
                  <div>
                    <h3 className="text-md font-semibold border-b pb-2 mb-3">4. የምርመራው ግኝቶች (Findings)</h3>
                    <div className="space-y-2">
                      <label className="flex items-start gap-2"><span className="font-medium whitespace-nowrap pt-1">ግኝት 1፡-</span> <textarea disabled={!isAntiCorruptionManager} rows={2} className="border rounded-lg bg-white px-2 py-1 flex-1 text-sm disabled:bg-gray-50 disabled:text-gray-500" /></label>
                      <label className="flex items-start gap-2"><span className="font-medium whitespace-nowrap pt-1">ግኝት 2፡-</span> <textarea disabled={!isAntiCorruptionManager} rows={2} className="border rounded-lg bg-white px-2 py-1 flex-1 text-sm disabled:bg-gray-50 disabled:text-gray-500" /></label>
                      <label className="flex items-start gap-2"><span className="font-medium whitespace-nowrap pt-1">የተጠርጣሪው መከላከያ፡-</span> <textarea disabled={!isAntiCorruptionManager} rows={2} className="border rounded-lg bg-white px-2 py-1 flex-1 text-sm disabled:bg-gray-50 disabled:text-gray-500" /></label>
                    </div>
                  </div>

                  {/* 5. ማጠቃለያ */}
                  <div>
                    <h3 className="text-md font-semibold border-b pb-2 mb-3">5. ማጠቃለያ (Conclusion)</h3>
                    <textarea disabled={!isAntiCorruptionManager} rows={4} className="w-full px-3 py-2 border rounded-lg bg-white text-sm leading-relaxed disabled:bg-gray-50 disabled:text-gray-500" />
                  </div>

                  {/* 6. የውሳኔ ሀሳቦች */}
                  <div>
                    <h3 className="text-md font-semibold border-b pb-2 mb-3">6. የውሳኔ ሀሳቦች (Recommendations)</h3>
                    <div className="space-y-2">
                      <label className="flex items-start gap-2"><span className="font-medium whitespace-nowrap pt-1">እርምጃ 1 (በግለሰቡ ላይ)፡-</span> <textarea disabled={!isAntiCorruptionManager} rows={2} className="border rounded-lg bg-white px-2 py-1 flex-1 text-sm disabled:bg-gray-50 disabled:text-gray-500" /></label>
                      <label className="flex items-start gap-2"><span className="font-medium whitespace-nowrap pt-1">እርምጃ 2 (በአሰራር ላይ)፡-</span> <textarea disabled={!isAntiCorruptionManager} rows={2} className="border rounded-lg bg-white px-2 py-1 flex-1 text-sm disabled:bg-gray-50 disabled:text-gray-500" /></label>
                    </div>
                  </div>

                  {/* 7. አባሪዎች */}
                  <div>
                    <h3 className="text-md font-semibold border-b pb-2 mb-3">7. አባሪዎች (Attachments)</h3>
                    <div className="space-y-2">
                      <label className="flex items-center gap-2"><span className="font-medium whitespace-nowrap">አባሪ ሀ፡-</span> <input disabled={!isAntiCorruptionManager} className="border-b border-gray-400 bg-transparent outline-none px-1 flex-1 disabled:bg-gray-50" /></label>
                      <label className="flex items-center gap-2"><span className="font-medium whitespace-nowrap">አባሪ ለ፡-</span> <input disabled={!isAntiCorruptionManager} className="border-b border-gray-400 bg-transparent outline-none px-1 flex-1 disabled:bg-gray-50" /></label>
                    </div>
                  </div>

                  {/* Signature */}
                  <div className="border-t pt-6 mt-8">
                    <label className="flex items-center gap-2 text-gray-700"><span className="font-medium whitespace-nowrap">ሪፖርቱን ያዘጋጀው ኃላፊ/ባለሙያ ስም፡-</span> <input disabled={!isAntiCorruptionManager} className="border-b border-gray-400 bg-transparent outline-none px-1 flex-1 disabled:bg-gray-50" /></label>
                    <div className="flex gap-16 mt-4">
                      <label className="flex items-center gap-2 text-gray-700"><span className="font-medium">ፊርማ፡-</span> <input disabled={!isAntiCorruptionManager} className="border-b border-gray-400 bg-transparent outline-none px-1 w-40 disabled:bg-gray-50" /></label>
                      <label className="flex items-center gap-2 text-gray-700"><span className="font-medium">ቀን፡-</span> <input disabled={!isAntiCorruptionManager} type="date" className="border-b border-gray-400 bg-transparent outline-none disabled:bg-gray-50" /></label>
                    </div>
                  </div>
                </div>
                {isAntiCorruptionManager && (
                  <div className="flex justify-end gap-2 mt-6 pt-4 border-t">
                    <Button variant="outline" onClick={handleSaveTemplate}>
                      Save
                    </Button>
                    <Button onClick={handleSendTemplateToOrgHead} disabled={sendingTemplate}>
                      {sendingTemplate ? 'Sending...' : 'Send to Org Head'}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Investigation Report Modal */}
          {(reportInvestigation || reportLoading) && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-lg w-full max-w-4xl max-h-[90vh] overflow-y-auto p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                    <FileText className="w-5 h-5" />
                    Investigation Report
                  </h2>
                  <Button variant="ghost" size="sm" onClick={() => { setReportInvestigation(null); setReportLoading(false); }}>
                    <X className="w-4 h-4" />
                  </Button>
                </div>
                {reportLoading ? (
                  <div className="text-center py-8 text-gray-500">Loading report...</div>
                ) : reportInvestigation && (() => {
                  const formData = getReportFormData();
                  const inv = reportInvestigation;
                  const report = inv.report || inv.complaint || {};
                  const typeLabels: Record<string, string> = {
                    phone: 'የስልክ',
                    letter: 'የመልክት መፃፃፍ',
                    in_person: 'ቀጥታ በአካል',
                    interview: 'በኢንተርቪው',
                  };
                  return (
                    <div className="space-y-8">
                      {/* 1. የጥቆማ መረጃ */}
                      <div>
                        <h3 className="text-md font-semibold text-gray-900 mb-4 border-b pb-2">1. የጥቆማ መረጃ</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">የጥቆማው ዝርዝር</label>
                            <p className="text-gray-900">{report.description || 'N/A'}</p>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">ሪፖርቱ የቀረበበት ቀን</label>
                            <p className="text-gray-900">{inv.createdAt ? new Date(inv.createdAt).toLocaleDateString() : 'N/A'}</p>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">የጥቆማ ይዘት</label>
                            <p className="text-gray-900">{report.description || 'N/A'}</p>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">ጥቆማ የቀረበበት አካል</label>
                            <p className="text-gray-900">{report.institution || report.complainantDepartment || report.departmentName || 'N/A'}</p>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">የጥቆማው ዓይነት</label>
                            <p className="text-gray-900">{inv.category || report.category || 'N/A'}</p>
                          </div>
                        </div>
                      </div>

                      {/* 2. ተጠርጣሪው ግለሰብ/ክፍል */}
                      <div>
                        <h3 className="text-md font-semibold text-gray-900 mb-4 border-b pb-2">2. ተጠርጣሪው ግለሰብ/ክፍል</h3>
                        {formData?.suspects?.length > 0 ? (
                          <div className="space-y-3">
                            {formData.suspects.map((suspect: any, index: number) => (
                              <div key={index} className="border rounded-lg p-4 bg-gray-50">
                                <div className="flex items-start justify-between mb-2">
                                  <div>
                                    <h4 className="font-semibold text-gray-900">{suspect.name || `Suspect ${index + 1}`}</h4>
                                    <Badge className="bg-yellow-100 text-yellow-800 mt-1">
                                      {suspect.type === 'individual' ? 'Individual' : 'Department'}
                                    </Badge>
                                  </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4 text-sm">
                                  {suspect.department && (
                                    <div>
                                      <p className="text-gray-500">Department</p>
                                      <p className="text-gray-900">{suspect.department}</p>
                                    </div>
                                  )}
                                  {suspect.position && (
                                    <div>
                                      <p className="text-gray-500">Position</p>
                                      <p className="text-gray-900">{suspect.position}</p>
                                    </div>
                                  )}
                                  {suspect.reason && (
                                    <div className="col-span-2">
                                      <p className="text-gray-500">Reason for Suspicion</p>
                                      <p className="text-gray-900">{suspect.reason}</p>
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-gray-500">N/A</p>
                        )}
                      </div>

                      {/* 3. የምርመራ ሂደት */}
                      <div>
                        <h3 className="text-md font-semibold text-gray-900 mb-4 border-b pb-2">3. የምርመራ ሂደት</h3>
                        {formData?.processes?.length > 0 ? (
                          <div className="space-y-3">
                            {formData.processes.map((process: any, index: number) => (
                              <div key={index} className="border rounded-lg p-4 bg-gray-50">
                                <div className="flex items-center justify-between mb-2">
                                  <h4 className="font-semibold text-gray-900">
                                    ሂደት {index + 1}: {typeLabels[process.type] || process.type || 'N/A'}
                                  </h4>
                                  {process.date && (
                                    <span className="text-sm text-gray-500">{process.date}</span>
                                  )}
                                </div>
                                <div className="space-y-2 text-sm">
                                  {process.phoneNumber && (
                                    <div>
                                      <p className="text-gray-500">የስልክ ቁጥር</p>
                                      <p className="text-gray-900">{process.phoneNumber}</p>
                                    </div>
                                  )}
                                  {process.letterDetails && (
                                    <div>
                                      <p className="text-gray-500">የመልክት ዝርዝር</p>
                                      <p className="text-gray-900 whitespace-pre-wrap">{process.letterDetails}</p>
                                    </div>
                                  )}
                                  {process.inPersonDetails && (
                                    <div>
                                      <p className="text-gray-500">ዝርዝር</p>
                                      <p className="text-gray-900 whitespace-pre-wrap">{process.inPersonDetails}</p>
                                    </div>
                                  )}
                                  {process.interviewDetails && (
                                    <div>
                                      <p className="text-gray-500">የቃለ መጠይቅ ዝርዝር</p>
                                      <p className="text-gray-900 whitespace-pre-wrap">{process.interviewDetails}</p>
                                    </div>
                                  )}
                                  {process.summary && (
                                    <div>
                                      <p className="text-gray-500">የተገኘ መረጃ</p>
                                      <p className="text-gray-900 whitespace-pre-wrap">{process.summary}</p>
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-gray-500">N/A</p>
                        )}
                      </div>

                      {/* 4. የምርመራ ግኝት */}
                      <div>
                        <h3 className="text-md font-semibold text-gray-900 mb-4 border-b pb-2">4. የምርመራ ግኝት</h3>
                        <p className="text-gray-900 whitespace-pre-wrap">
                          {formData?.findingText || inv.findings || 'N/A'}
                        </p>
                      </div>

                      {/* 5. በምርመራ ወቅት ያጋጠሙ እንቅፋቶች */}
                      <div>
                        <h3 className="text-md font-semibold text-gray-900 mb-4 border-b pb-2">5. በምርመራ ወቅት ያጋጠሙ እንቅፋቶች</h3>
                        <p className="text-gray-900 whitespace-pre-wrap">
                          {formData?.conclusions?.conclusion || inv.decision || 'N/A'}
                        </p>
                      </div>

                      {/* 6. የባለሙያ አስተያየት */}
                      <div>
                        <h3 className="text-md font-semibold text-gray-900 mb-4 border-b pb-2">6. የባለሙያ አስተያየት</h3>
                        <p className="text-gray-900 whitespace-pre-wrap">
                          {formData?.conclusions?.recommendation1 || inv.recommendation || 'N/A'}
                        </p>
                      </div>

                      {/* Comments / Reply */}
                      <div className="border-t pt-6">
                        <h3 className="text-md font-semibold text-gray-900 mb-4">Comments / መልዕክት</h3>
                        {reportMessages.length === 0 ? (
                          <div className="text-center py-4 text-gray-500">No comments yet.</div>
                        ) : (
                          <div className="space-y-3 max-h-64 overflow-y-auto mb-4">
                            {reportMessages.map((message) => (
                              <div
                                key={message.id}
                                className={`flex ${message.senderType === 'COMPLAINANT' ? 'justify-end' : 'justify-start'}`}
                              >
                                <div
                                  className={`max-w-[70%] rounded-lg p-3 ${
                                    message.senderType === 'COMPLAINANT'
                                      ? 'bg-blue-500 text-white'
                                      : 'bg-gray-100 text-gray-900'
                                  }`}
                                >
                                  <div className="text-xs opacity-75 mb-1">
                                    {message.senderType === 'COMPLAINANT'
                                      ? 'Complainant'
                                      : `${message.sender?.firstName || ''} ${message.sender?.lastName || ''} (${message.senderRole || 'Ethics Officer'})`}
                                  </div>
                                  <div className="whitespace-pre-wrap">{message.message}</div>
                                  <div className="text-xs opacity-75 mt-1">
                                    {new Date(message.sentAt).toLocaleString()}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={newReportMessage}
                            onChange={(e) => setNewReportMessage(e.target.value)}
                            placeholder="Type your comment..."
                            className="flex-1 px-3 py-2 border rounded-lg"
                            onKeyDown={(e) => { if (e.key === 'Enter') sendReportMessage(); }}
                          />
                          <Button onClick={sendReportMessage} disabled={!newReportMessage.trim() || sendingReportMessage}>
                            {sendingReportMessage ? 'Sending...' : 'Send'}
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          )}
        </div>
      </DashboardLayout>
    </AuthGuard>
  );
}
