"use client";

import { DashboardLayout } from "@/app/components/dashboard-layout";
import { AuthGuard } from "@/app/components/auth-guard";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Edit, FileText, Calendar, User, AlertTriangle, CheckCircle, Clock, Plus, Upload, X, FolderOpen, Search, FileCheck, Users, Microscope, Shield, Scale, ClipboardList, MessageSquare, Send, Printer, Download, Trash2 } from "lucide-react";
import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } from "docx";
import { Button } from "@/app/components/ui/button";
import { Badge } from "@/app/components/ui/badge";
import { Input } from "@/app/components/ui/input";
import { Textarea } from "@/app/components/ui/textarea";
import { readToken, getCurrentUserRoles, getCurrentUserName } from "@/app/lib/auth";
import { useSecretCodeCheck } from "@/app/hooks/use-secret-code-check";
import { API_ORIGIN } from "@/app/lib/api";

interface Investigation {
  id: string;
  caseNumber: string;
  complaintId: string;
  reportId?: string;
  complaintReference: string;
  category: string;
  status: string;
  priority: string;
  assignedInvestigator?: string | { id: string; firstName: string; lastName: string; email: string };
  assignedSupervisor?: string;
  startDate: string;
  targetCompletionDate: string;
  findings?: string;
  recommendation?: string;
  decision?: string;
  formData?: string;
  outcome?: string;
  reviewerName?: string;
  reviewDate?: string;
  scope?: string;
  objectives?: string;
  investigationPlan?: string;
  activities?: any[];
  evidence?: any[];
  createdAt?: string;
  submittingInstitution?: string;
  institution?: string;
  complaintContent?: string;
  complaintType?: string;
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
    institution?: string;
    complainantDepartment?: string;
    departmentName?: string;
  };
  complaint?: {
    complainantName?: string;
    complainantEmail?: string;
    description?: string;
    subject?: string;
    category?: string;
    incidentDate?: string;
    incidentLocation?: string;
    institution?: string;
    complainantDepartment?: string;
    departmentName?: string;
  };
}

const statusColors: Record<string, string> = {
  "Assigned": "bg-blue-100 text-blue-800",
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

export default function InvestigationDetailPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const investigationId = searchParams.get('id') || '';
  
  // Check secret code status
  useSecretCodeCheck('/ethics/investigations/' + investigationId);
  
  const [investigation, setInvestigation] = useState<Investigation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userRoles, setUserRoles] = useState<string[]>([]);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [showAllegationModal, setShowAllegationModal] = useState(false);
  const [showEvidenceModal, setShowEvidenceModal] = useState(false);
  const [showExaminationModal, setShowExaminationModal] = useState(false);
  const [showCustodyModal, setShowCustodyModal] = useState(false);
  const [showFindingsModal, setShowFindingsModal] = useState(false);
  const [viewMode, setViewMode] = useState<'add' | 'view'>('add');
  const [allegations, setAllegations] = useState<any[]>([]);
  const [evidenceRecords, setEvidenceRecords] = useState<any[]>([]);
  const [examinationRecords, setExaminationRecords] = useState<any[]>([]);
  const [chainOfCustodyRecords, setChainOfCustodyRecords] = useState<any[]>([]);
  const [findingsRecords, setFindingsRecords] = useState<any[]>([]);
  const [allegationData, setAllegationData] = useState({
    description: "",
    personConcerned: "",
    allegedConduct: "",
    incidentDate: "",
    incidentLocation: "",
    applicableLaw: "",
    estimatedLoss: "",
    investigationQuestions: "",
    scope: "",
    proposedFinding: "",
    findingExplanation: ""
  });
  const [evidenceData, setEvidenceData] = useState({
    title: "",
    type: "",
    description: "",
    source: "",
    dateObtained: "",
    collectedBy: "",
    collectionMethod: "",
    collectionAuthorization: "",
    originalOrCopy: "",
    documentNumber: "",
    condition: "",
    sealReference: "",
    digitalFileName: "",
    digitalFileHash: "",
    storageLocation: "",
    confidentiality: "",
    relevance: ""
  });
  const [evidenceFiles, setEvidenceFiles] = useState<File[]>([]);
  const [examinationData, setExaminationData] = useState({
    evidenceId: "",
    examiner: "",
    examinationDate: "",
    examinationType: "",
    objective: "",
    method: "",
    documentsExamined: "",
    observations: "",
    findings: "",
    discrepancies: "",
    comparisonResults: "",
    authenticity: "",
    limitations: "",
    conclusion: "",
    furtherExamination: ""
  });
  const [custodyData, setCustodyData] = useState({
    evidenceId: "",
    eventType: "",
    fromCustodian: "",
    toCustodian: "",
    eventDateTime: "",
    purpose: "",
    previousLocation: "",
    newLocation: "",
    evidenceCondition: "",
    sealNumber: "",
    authorizationReference: "",
    custodyException: ""
  });
  const [findingsFormData, setFindingsFormData] = useState({
    allegationId: "",
    assessmentStandard: "",
    factsEstablished: "",
    supportingEvidence: "",
    contradictoryEvidence: "",
    witnessInformation: "",
    applicableRule: "",
    evidenceReliability: "",
    evidenceGaps: "",
    alternativeExplanations: "",
    proposedFinding: "",
    reasoning: "",
    investigatorRecommendation: ""
  });
  const [planData, setPlanData] = useState({
    scope: "",
    objectives: "",
    investigationPlan: ""
  });
  const [caseDetailsData, setCaseDetailsData] = useState({
    startDate: "",
    targetCompletionDate: ""
  });
  const [isEditingCaseDetails, setIsEditingCaseDetails] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewData, setReviewData] = useState({
    reviewerName: "",
    findings: "",
    recommendation: "",
    decision: "",
    outcome: ""
  });
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [closeData, setCloseData] = useState({
    responseMessage: "",
    followUpActions: ""
  });
  const [showInvestigationReportModal, setShowInvestigationReportModal] = useState(false);
  const [investigationReportData, setInvestigationReportData] = useState({
    // Section 1: Executive Summary
    executiveSummary: "",
    // Section 2: Summary of Allegation
    allegationDate: "",
    accusedPerson: "",
    allegationDescription: "",
    // Section 3: Methodology
    documentsExamined: "",
    witnessesCount: "",
    accusedResponse: "",
    // Section 4: Findings
    findings1: "",
    findings2: "",
    accusedDefense: "",
    // Section 5: Conclusion
    conclusion: "",
    // Section 6: Recommendations
    recommendation1: "",
    recommendation2: "",
    // የውሳኔ ሀሳቦች
    decisionThoughts: "",
    // Section 7: Attachments
    attachments: "",
    // Signature
    preparedBy: "",
    signature: "",
    date: ""
  });

  // Dynamic Investigation Form State
  const [suspectedIndividuals, setSuspectedIndividuals] = useState<any[]>([]);
  const [investigationActivities, setInvestigationActivities] = useState<any[]>([
    { id: 1, title: "", date: "", investigator: "", activity: "", result: "", attachments: [] },
    { id: 2, title: "", date: "", investigator: "", activity: "", result: "", attachments: [] }
  ]);
  const [investigationFindings, setInvestigationFindings] = useState<any[]>([
    { id: 1, title: "", description: "", evidenceReference: "", date: "", recordedBy: "", attachments: [] },
    { id: 2, title: "", description: "", evidenceReference: "", date: "", recordedBy: "", attachments: [] }
  ]);
  const [investigationFindingText, setInvestigationFindingText] = useState("");
  const [investigationProcesses, setInvestigationProcesses] = useState<any[]>([]);
  const investigationTypes = [
    { value: "phone", label: "የስልክ" },
    { value: "letter", label: "የመልክት መፃፃፍ" },
    { value: "in_person", label: "ቀጥታ በአካል" },
    { value: "interview", label: "በኢንተርቪው" }
  ];
  const [conclusions, setConclusions] = useState({
    executiveSummary: "",
    conclusion: "",
    findings2: "",
    accusedDefense: "",
    accusedResponse: "",
    decisionThoughts: "",
    recommendation1: "",
    recommendation2: "",
    attachments: "",
    preparedBy: "",
    signature: "",
    signatureDate: "",
    outcome: ""
  });
  const [auditTrail, setAuditTrail] = useState<any[]>([]);
  const [showActivityModal, setShowActivityModal] = useState(false);
  const [showFindingModal, setShowFindingModal] = useState(false);
  const [showSuspectModal, setShowSuspectModal] = useState(false);
  const [currentActivity, setCurrentActivity] = useState<any>(null);
  const [currentFinding, setCurrentFinding] = useState<any>(null);
  const [currentSuspect, setCurrentSuspect] = useState<any>(null);

  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sendingToManager, setSendingToManager] = useState(false);
  const [investigationFormData, setInvestigationFormData] = useState<any>(null);

  const fetchInvestigation = async () => {
    try {
      const pathSegments = window.location.pathname.split('/');
      const investigationId = pathSegments[pathSegments.length - 1];

      const token = readToken();
      const response = await fetch(`${API_ORIGIN}/api/ethics/investigations/${investigationId}`, { credentials: "include",
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch investigation');
      }

      const data = await response.json();
      setInvestigation(data);
      setPlanData({
        scope: data.scope || "",
        objectives: data.objectives || "",
        investigationPlan: data.investigationPlan || ""
      });
      setReviewData({
        reviewerName: data.reviewerName || "",
        findings: data.findings || "",
        recommendation: data.recommendation || "",
        decision: data.decision || "",
        outcome: data.outcome || ""
      });

      // Populate evidence from backend data
      if (data.evidence && Array.isArray(data.evidence)) {
        // Map evidence fields to match frontend structure
        const mappedEvidence = data.evidence.map((ev: any) => ({
          title: ev.fileName || 'N/A',
          type: ev.fileType || 'Document',
          description: ev.description || 'N/A',
          source: ev.uploader ? `${ev.uploader.firstName} ${ev.uploader.lastName}` : 'N/A',
          dateObtained: ev.uploadedAt ? new Date(ev.uploadedAt).toISOString().split('T')[0] : 'N/A',
          collectedBy: ev.uploader ? `${ev.uploader.firstName} ${ev.uploader.lastName}` : 'N/A',
          collectionMethod: 'Upload',
          originalOrCopy: 'Original',
          documentNumber: 'N/A',
          condition: 'Good',
          sealReference: 'N/A',
          digitalFileName: ev.fileName || 'N/A',
          digitalFileHash: ev.fileHash || 'N/A',
          storageLocation: ev.filePath || 'N/A',
          confidentiality: 'Standard',
          relevance: 'High'
        }));
        setEvidenceRecords(mappedEvidence);
      }

      // Load allegations from investigationPlan field
      if (data.investigationPlan) {
        try {
          const parsedAllegations = typeof data.investigationPlan === 'string' ? JSON.parse(data.investigationPlan) : data.investigationPlan;
          if (Array.isArray(parsedAllegations)) {
            setAllegations(parsedAllegations);
          }
        } catch (e) {
          console.error('Error parsing allegations:', e);
        }
      }

      // Load evidence records from evidenceDetails field
      if (data.evidenceDetails) {
        try {
          const parsedEvidence = typeof data.evidenceDetails === 'string' ? JSON.parse(data.evidenceDetails) : data.evidenceDetails;
          if (Array.isArray(parsedEvidence)) {
            setEvidenceRecords(parsedEvidence);
          }
        } catch (e) {
          console.error('Error parsing evidence records:', e);
        }
      }

      // Load findings from investigation findings field
      if (data.findings) {
        try {
          // If findings is a string, try to parse it as JSON, otherwise treat as plain text
          let parsedFindings;
          if (typeof data.findings === 'string') {
            try {
              parsedFindings = JSON.parse(data.findings);
            } catch {
              // If JSON parsing fails, treat as plain text
              parsedFindings = data.findings;
            }
          } else {
            parsedFindings = data.findings;
          }
          if (Array.isArray(parsedFindings)) {
            setFindingsRecords(parsedFindings);
          }
        } catch (e) {
          console.error('Error parsing findings:', e);
        }
      }

      // Load dynamic investigation form data
      if (data.formData) {
        try {
          const parsedForm = typeof data.formData === 'string' ? JSON.parse(data.formData) : data.formData;
          setInvestigationFormData(parsedForm);
          if (parsedForm.suspects) setSuspectedIndividuals(parsedForm.suspects);
          if (parsedForm.processes) setInvestigationProcesses(parsedForm.processes);
          if (parsedForm.findingText) setInvestigationFindingText(parsedForm.findingText);
          if (parsedForm.conclusions) setConclusions(prev => ({ ...prev, ...parsedForm.conclusions }));
        } catch (e) {
          console.error('Error parsing investigation form data:', e);
        }
      }

      // Fetch messages for the complaint
      const reportId = data.reportId || data.report?.id || data.complaintId;
      if (reportId) {
        await fetchMessages(reportId);
      }
    } catch (err) {
      console.error('Error fetching investigation:', err);
      setError('Failed to load investigation details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Get user roles
    const roles = getCurrentUserRoles();
    setUserRoles(roles);

    fetchInvestigation();
  }, []);

  // Check for view=report parameter to auto-open report modal
  useEffect(() => {
    const view = searchParams.get('view');
    if (view === 'report' && investigation && investigation.status === 'Report Submitted') {
      setShowReportModal(true);
    }
  }, [searchParams, investigation]);

  // Check for openReport=1 parameter (from notification click) to auto-open the report template modal
  useEffect(() => {
    const openReport = searchParams.get('openReport');
    if (openReport === '1' && investigation) {
      openInvestigationReportModal();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, investigation]);

  const isInvestigator = () => {
    return userRoles.some(role => role === 'ethics_officer' || role === 'ethics_anti_corruption');
  };

  const isEthicsDepartment = () => {
    return userRoles.some(role => role === 'ethics_anti_corruption');
  };

  const isEthicsOfficer = () => {
    return userRoles.some(role => role === 'ethics_officer');
  };

  const managerHasCommented = messages.some(m => /anti.?corruption/i.test(m.senderRole || ''));
  const isFormReadOnly = investigation?.status === 'Report Submitted' && !managerHasCommented;
  const submittedStatuses = ['Report Submitted', 'Under Review', 'Returned for Further Investigation', 'Pending Decision', 'Referred', 'Closed', 'Reopened'];
  const canEditAfterManagerComment = managerHasCommented && isEthicsOfficer() && !isEthicsDepartment();
  const showManagerReport = submittedStatuses.includes(investigation?.status || '') && !canEditAfterManagerComment;

  const handlePlanSubmit = async () => {
    if (!investigation) return;

    try {
      const token = readToken();
      
      // First, submit the investigation plan
      const response = await fetch(`${API_ORIGIN}/api/ethics/investigations/${investigation.id}/plan`, { credentials: "include",
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(planData),
      });

      if (!response.ok) {
        throw new Error('Failed to update investigation plan');
      }

      // Then, update the status to "Under Investigation"
      const statusResponse = await fetch(`${API_ORIGIN}/api/ethics/investigations/${investigation.id}`, { credentials: "include",
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: "Under Investigation" }),
      });

      if (!statusResponse.ok) {
        console.error('Failed to update status, but plan was submitted');
      }

      setShowPlanModal(false);
      // Refresh investigation
      const fetchResponse = await fetch(`${API_ORIGIN}/api/ethics/investigations/${investigation.id}`, { credentials: "include",
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (fetchResponse.ok) {
        const data = await fetchResponse.json();
        setInvestigation(data);
      }
    } catch (error) {
      console.error('Error updating investigation plan:', error);
      alert('Failed to update investigation plan');
    }
  };

  const handleAllegationSubmit = async () => {
    if (!investigation) return;

    try {
      const token = localStorage.getItem("accessToken") || localStorage.getItem("jwt") || localStorage.getItem("token") || "";
      const newAllegations = [...allegations, {...allegationData}];
      
      const response = await fetch(`${API_ORIGIN}/api/ethics/investigations/${investigation.id}/allegations`, { credentials: "include",
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ allegations: newAllegations }),
      });

      if (!response.ok) {
        throw new Error('Failed to save allegation');
      }

      setAllegations(newAllegations);
      setAllegationData({
        description: "",
        personConcerned: "",
        allegedConduct: "",
        incidentDate: "",
        incidentLocation: "",
        applicableLaw: "",
        estimatedLoss: "",
        investigationQuestions: "",
        scope: "",
        proposedFinding: "",
        findingExplanation: ""
      });
      setShowAllegationModal(false);
      alert('የክስ ዝርዝር በትክክል ተቀምጧል');
    } catch (error) {
      console.error('Error saving allegation:', error);
      alert('Failed to save allegation');
    }
  };

  const handleEvidenceSubmit = async () => {
    if (!investigation) return;

    try {
      const token = localStorage.getItem("accessToken") || localStorage.getItem("jwt") || localStorage.getItem("token") || "";

      console.log('Saving evidence with data:', evidenceData);
      console.log('Investigation ID:', investigation.id);
      console.log('Files to upload:', evidenceFiles);

      // Upload files if any
      if (evidenceFiles.length > 0) {
        const formData = new FormData();
        evidenceFiles.forEach(file => {
          formData.append('files', file);
        });
        formData.append('evidenceData', JSON.stringify(evidenceData));

        const uploadResponse = await fetch(`${API_ORIGIN}/api/ethics/investigations/${investigation.id}/evidence/upload`, { credentials: "include",
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
          body: formData,
        });

        if (!uploadResponse.ok) {
          const errorText = await uploadResponse.text();
          console.error('Error uploading files:', errorText);
          throw new Error(`Failed to upload files: ${uploadResponse.status} - ${errorText}`);
        }

        const savedEvidence = await uploadResponse.json();
        console.log('Saved evidence with files:', savedEvidence);

        // Add the saved evidence to local state
        setEvidenceRecords([...evidenceRecords, {
          ...evidenceData,
          id: savedEvidence.id,
          files: savedEvidence.files || []
        }]);

        setEvidenceFiles([]);
      } else {
        const response = await fetch(`${API_ORIGIN}/api/ethics/investigations/${investigation.id}/evidence`, { credentials: "include",
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(evidenceData),
        });

        console.log('Response status:', response.status);

        if (!response.ok) {
          const errorText = await response.text();
          console.error('Error response:', errorText);
          throw new Error(`Failed to save evidence: ${response.status} - ${errorText}`);
        }

        const savedEvidence = await response.json();
        console.log('Saved evidence:', savedEvidence);

        // Add the saved evidence to local state
        setEvidenceRecords([...evidenceRecords, {
          ...evidenceData,
          id: savedEvidence.id
        }]);
      }

      setEvidenceData({
        title: "",
        type: "",
        description: "",
        source: "",
        dateObtained: "",
        collectedBy: "",
        collectionMethod: "",
        collectionAuthorization: "",
        originalOrCopy: "",
        documentNumber: "",
        condition: "",
        sealReference: "",
        digitalFileName: "",
        digitalFileHash: "",
        storageLocation: "",
        confidentiality: "",
        relevance: ""
      });
      setShowEvidenceModal(false);

      // Refresh investigation data to get updated evidence list
      await fetchInvestigation();
    } catch (error) {
      console.error('Error saving evidence:', error);
      alert(`Failed to save evidence. ${error instanceof Error ? error.message : 'Please try again.'}`);
    }
  };


  const handleFindingsSubmit = async () => {
    if (!investigation) return;

    try {
      const token = localStorage.getItem("accessToken") || localStorage.getItem("jwt") || localStorage.getItem("token") || "";

      console.log('Saving findings with data:', findingsFormData);
      console.log('Investigation ID:', investigation.id);

      // Update investigation with findings data
      const response = await fetch(`${API_ORIGIN}/api/ethics/investigations/${investigation.id}`, { credentials: "include",
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          findings: findingsFormData.factsEstablished || investigation.findings,
          recommendation: findingsFormData.investigatorRecommendation || investigation.recommendation,
          decision: findingsFormData.reasoning || investigation.decision,
          outcome: findingsFormData.proposedFinding || investigation.outcome,
        }),
      });

      console.log('Response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Error response:', errorText);
        throw new Error(`Failed to save findings: ${response.status} - ${errorText}`);
      }

      const updatedInvestigation = await response.json();
      console.log('Updated investigation:', updatedInvestigation);

      // Add to local findings records
      setFindingsRecords([...findingsRecords, {...findingsFormData}]);
      setInvestigation(updatedInvestigation);

      setFindingsFormData({
        allegationId: "",
        assessmentStandard: "",
        factsEstablished: "",
        supportingEvidence: "",
        contradictoryEvidence: "",
        witnessInformation: "",
        applicableRule: "",
        evidenceReliability: "",
        evidenceGaps: "",
        alternativeExplanations: "",
        proposedFinding: "",
        reasoning: "",
        investigatorRecommendation: ""
      });
      setShowFindingsModal(false);
    } catch (error) {
      console.error('Error saving findings:', error);
      alert(`Failed to save findings. ${error instanceof Error ? error.message : 'Please try again.'}`);
    }
  };

  const handleReviewSubmit = async () => {
    if (!investigation) return;

    // Validate required fields
    if (!reviewData.reviewerName || !reviewData.findings || !reviewData.recommendation || !reviewData.decision || !reviewData.outcome) {
      alert('Please fill in all required fields');
      return;
    }

    try {
      const token = readToken();
      const response = await fetch(`${API_ORIGIN}/api/ethics/investigations/${investigation.id}/review`, { credentials: "include",
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(reviewData),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('Review failed:', errorData);
        throw new Error(errorData.message || 'Failed to review investigation');
      }

      setShowReviewModal(false);
      // Refresh investigation
      const fetchResponse = await fetch(`${API_ORIGIN}/api/ethics/investigations/${investigation.id}`, { credentials: "include",
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (fetchResponse.ok) {
        const data = await fetchResponse.json();
        setInvestigation(data);
      }
      alert('Investigation reviewed successfully');
    } catch (error) {
      console.error('Error reviewing investigation:', error);
      alert('Failed to review investigation: ' + (error instanceof Error ? error.message : 'Unknown error'));
    }
  };

  const handleCaseDetailsEdit = () => {
    if (!investigation) return;
    const startDate = investigation.startDate ? investigation.startDate.split('T')[0] : "";
    let targetCompletionDate = investigation.targetCompletionDate ? investigation.targetCompletionDate.split('T')[0] : "";
    
    // Auto-calculate target completion date if not set or if interval is not 5 days
    if (startDate) {
      const start = new Date(startDate);
      const target = new Date(start);
      target.setDate(target.getDate() + 5);
      targetCompletionDate = target.toISOString().split('T')[0];
    }
    
    setCaseDetailsData({
      startDate,
      targetCompletionDate
    });
    setIsEditingCaseDetails(true);
  };

  const handleCaseDetailsSave = async () => {
    if (!investigation) return;

    console.log('=== Case Details Save Started ===');
    console.log('Investigation ID:', investigation.id);
    console.log('Case details data:', caseDetailsData);

    try {
      const token = readToken();
      console.log('Token exists:', !!token);
      console.log('Token:', token ? token.substring(0, 20) + '...' : 'none');

      // Decode JWT to check user roles
      if (token) {
        try {
          const base64Url = token.split('.')[1];
          const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
          const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
          }).join(''));
          const decoded = JSON.parse(jsonPayload);
          console.log('Decoded JWT user:', decoded);
          console.log('User roles:', decoded.roles || decoded.user?.roles);
          console.log('User roles array:', JSON.stringify(decoded.roles || decoded.user?.roles));
        } catch (e) {
          console.error('Failed to decode JWT:', e);
        }
      }

      const response = await fetch(`${API_ORIGIN}/api/ethics/anticorruption/investigations/${investigation.id}`, { credentials: "include",
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(caseDetailsData),
      });

      console.log('Response status:', response.status);
      console.log('Response ok:', response.ok);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('=== Update Failed ===');
        console.error('Error text:', errorText);
        console.error('Error status:', response.status);
        try {
          const errorJson = JSON.parse(errorText);
          console.error('Parsed error JSON:', errorJson);
          throw new Error(errorJson.message || errorText || 'Failed to update case details');
        } catch {
          throw new Error(errorText || 'Failed to update case details');
        }
      }

      console.log('=== Update Success ===');
      setIsEditingCaseDetails(false);
      // Refresh investigation
      const fetchResponse = await fetch(`${API_ORIGIN}/api/ethics/anticorruption/investigations/${investigation.id}`, { credentials: "include",
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (fetchResponse.ok) {
        const data = await fetchResponse.json();
        setInvestigation(data);
        console.log('Investigation refreshed successfully');
      }
    } catch (error) {
      console.error('=== Case Details Save Error ===');
      console.error('Error:', error);
      console.error('Error message:', error instanceof Error ? error.message : 'Unknown error');
      alert(error instanceof Error ? error.message : 'Failed to update case details');
    }
    console.log('=== Case Details Save Ended ===');
  };

  const handleCaseDetailsCancel = () => {
    setIsEditingCaseDetails(false);
  };

  const openInvestigationReportModal = () => {
    if (!investigation) return;

    const report: any = (investigation as any).report || {};
    const complaint: any = (investigation as any).complaint || {};
    const investigatorName = typeof investigation.assignedInvestigator === 'object' && investigation.assignedInvestigator
      ? `${investigation.assignedInvestigator.firstName} ${investigation.assignedInvestigator.lastName}`
      : (investigation.assignedInvestigator || getCurrentUserName() || '');

    // Parse the ethics officer's investigation report form data
    let fd: any = investigationFormData || {};
    if (!fd || Object.keys(fd).length === 0) {
      try {
        fd = investigation.formData
          ? (typeof investigation.formData === 'string' ? JSON.parse(investigation.formData) : investigation.formData)
          : {};
      } catch (e) {
        console.error('Error parsing investigation formData:', e);
      }
    }
    const suspects = Array.isArray(fd.suspects) ? fd.suspects : [];
    const processes = Array.isArray(fd.processes) ? fd.processes : [];
    const accusedNames = suspects
      .map((s: any) => s?.name || s?.department || '')
      .filter(Boolean)
      .join(', ');
    const processSummaries = processes
      .map((p: any, idx: number) => {
        const typeLabels: Record<string, string> = {
          phone: 'የስልክ', letter: 'የመልክት መፃፃፍ', in_person: 'ቀጥታ በአካል', interview: 'በኢንተርቪው',
        };
        const label = typeLabels[p?.type] || p?.type || '';
        const details: string[] = [];
        if (p?.phoneNumber) details.push(`የስልክ ቁጥር: ${p.phoneNumber}`);
        if (p?.callTime) details.push(`ሰዓት: ${p.callTime}`);
        if (p?.letterNumber) details.push(`የመልክት ቁጥር: ${p.letterNumber}`);
        if (p?.recipient) details.push(`ለተላከለት: ${p.recipient}`);
        if (p?.location) details.push(`ቦታ: ${p.location}`);
        if (p?.participants) details.push(`ተሳታፊዎች: ${p.participants}`);
        if (p?.interviewee) details.push(`የተጠየቀ ሰው/ክፍል: ${p.interviewee}`);
        if (p?.letterDetails) details.push(`የመልክት ዝርዝር: ${p.letterDetails}`);
        if (p?.inPersonDetails) details.push(`ዝርዝር: ${p.inPersonDetails}`);
        if (p?.interviewDetails) details.push(`የቃለ መጠይቅ ዝርዝር: ${p.interviewDetails}`);
        if (p?.summary) details.push(`የተገኘ መረጃ: ${p.summary}`);
        const header = [`ሂደት ${idx + 1}${label ? ` - ${label}` : ''}`, p?.date].filter(Boolean).join(' - ');
        return [header, ...details].filter(Boolean).join('\n');
      })
      .filter(Boolean)
      .join('\n\n');
    const interviewCount = processes.filter((p: any) => p?.type === 'interview').length;

    setInvestigationReportData({
      executiveSummary: fd.executiveSummary || fd.conclusions?.executiveSummary || investigation.findings || fd.findingText || '',
      allegationDate: report.incidentDate
        ? new Date(report.incidentDate).toISOString().split('T')[0]
        : (complaint.incidentDate ? new Date(complaint.incidentDate).toISOString().split('T')[0] : (investigation.startDate ? investigation.startDate.split('T')[0] : '')),
      accusedPerson: complaint.subject || report.subject || accusedNames || report.complainantName || complaint.complainantName || '',
      allegationDescription: report.description || complaint.description || '',
      documentsExamined: processSummaries,
      witnessesCount: interviewCount > 0 ? String(interviewCount) : '',
      accusedResponse: fd.accusedResponse || fd.conclusions?.accusedResponse || fd.suspectResponse || '',
      findings1: fd.findingText || investigation.findings || '',
      findings2: fd.findings2 || fd.conclusions?.findings2 || '',
      accusedDefense: fd.accusedDefense || fd.conclusions?.accusedDefense || fd.challenges || '',
      conclusion: fd.conclusions?.conclusion || investigation.decision || '',
      recommendation1: fd.conclusions?.recommendation1 || investigation.recommendation || '',
      recommendation2: fd.conclusions?.recommendation2 || fd.recommendation2 || '',
      decisionThoughts: fd.conclusions?.decisionThoughts || fd.decisionThoughts || investigation.decision || '',
      attachments: fd.attachments || fd.conclusions?.attachments || '',
      preparedBy: investigatorName,
      signature: '',
      date: new Date().toISOString().split('T')[0],
    });
    setShowInvestigationReportModal(true);
  };

  const handleInvestigationReportSubmit = async () => {
    if (!investigation) return;

    try {
      const token = readToken();
      const response = await fetch(`${API_ORIGIN}/api/ethics/investigations/${investigation.id}`, { credentials: "include",
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          executiveSummary: investigationReportData.executiveSummary,
          allegationDate: investigationReportData.allegationDate,
          accusedPerson: investigationReportData.accusedPerson,
          allegationDescription: investigationReportData.allegationDescription,
          documentsExamined: investigationReportData.documentsExamined,
          witnessesCount: investigationReportData.witnessesCount,
          accusedResponse: investigationReportData.accusedResponse,
          findings1: investigationReportData.findings1,
          findings2: investigationReportData.findings2,
          accusedDefense: investigationReportData.accusedDefense,
          conclusion: investigationReportData.conclusion,
          recommendation1: investigationReportData.recommendation1,
          recommendation2: investigationReportData.recommendation2,
          decision: investigationReportData.decisionThoughts || investigationReportData.conclusion,
          attachments: investigationReportData.attachments,
          preparedBy: investigationReportData.preparedBy,
          signature: investigationReportData.signature,
          date: investigationReportData.date,
          status: 'Report Submitted'
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('Investigation report submission failed:', errorData);
        throw new Error(errorData.message || 'Failed to submit investigation report');
      }

      const updatedInvestigation = await response.json();
      setInvestigation(updatedInvestigation);
      setShowInvestigationReportModal(false);
      alert('Investigation report submitted successfully');
    } catch (error) {
      console.error('Error submitting investigation report:', error);
      alert(error instanceof Error ? error.message : 'Failed to submit investigation report');
    }
  };

  const handleCloseSubmit = async () => {
    if (!investigation) return;

    // Validate required fields
    if (!closeData.responseMessage || !closeData.followUpActions) {
      alert('Please fill in all required fields');
      return;
    }

    try {
      const token = readToken();
      const response = await fetch(`${API_ORIGIN}/api/ethics/investigations/${investigation.id}/close`, { credentials: "include",
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(closeData),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('Close failed:', errorData);
        throw new Error(errorData.message || 'Failed to close investigation');
      }

      setShowCloseModal(false);
      // Refresh investigation
      const fetchResponse = await fetch(`${API_ORIGIN}/api/ethics/investigations/${investigation.id}`, { credentials: "include",
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (fetchResponse.ok) {
        const data = await fetchResponse.json();
        setInvestigation(data);
      }
      alert('Investigation closed successfully');
    } catch (error) {
      console.error('Error closing investigation:', error);
      alert('Failed to close investigation: ' + (error instanceof Error ? error.message : 'Unknown error'));
    }
  };

  const getInvestigatorName = () => {
    if (!investigation?.assignedInvestigator) return "-";
    if (typeof investigation.assignedInvestigator === 'string') {
      return investigation.assignedInvestigator;
    }
    return `${investigation.assignedInvestigator.firstName} ${investigation.assignedInvestigator.lastName}`;
  };

  const getSupervisorName = () => {
    if (!investigation?.assignedSupervisor) return "-";
    if (typeof investigation.assignedSupervisor === 'string') {
      return investigation.assignedSupervisor;
    }
    const supervisor = investigation.assignedSupervisor as { firstName: string; lastName: string };
    return `${supervisor.firstName} ${supervisor.lastName}`;
  };

  const handleSendToManager = async () => {
    if (!investigation) return;

    setSendingToManager(true);
    try {
      const token = readToken();
      const response = await fetch(`${API_ORIGIN}/api/ethics/investigations/${investigation.id}`, {
        method: 'PATCH',
        credentials: "include",
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: 'Report Submitted',
          findings: investigationFindingText || undefined,
          decision: conclusions.decisionThoughts || conclusions.conclusion || undefined,
          recommendation: conclusions.recommendation1 || undefined,
          preparedBy: conclusions.preparedBy || undefined,
          signature: conclusions.signature || undefined,
          formData: JSON.stringify({
            suspects: suspectedIndividuals,
            processes: investigationProcesses,
            findingText: investigationFindingText,
            conclusions,
          }),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to send to manager');
      }

      const updatedInvestigation = await response.json();
      setInvestigation(updatedInvestigation);
      alert('Investigation sent to Anti-Corruption Manager');
    } catch (error) {
      console.error('Error sending to manager:', error);
      alert(error instanceof Error ? error.message : 'Failed to send to manager');
    } finally {
      setSendingToManager(false);
    }
  };

  const fetchMessages = async (complaintId: string) => {
    try {
      const token = readToken();
      const response = await fetch(`${API_ORIGIN}/api/ethics/anticorruption/reports/${complaintId}/messages`, { credentials: "include",
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data)) {
          setMessages(data);
        }
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const handleSendMessage = async () => {
    if (!investigation || !newMessage.trim()) return;

    setSending(true);
    try {
      const token = readToken();
      const reportId = investigation.reportId || investigation.report?.id || investigation.complaintId;
      const response = await fetch(`${API_ORIGIN}/api/ethics/anticorruption/reports/${reportId}/messages`, { credentials: "include",
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message: newMessage.trim(), visibility: 'INTERNAL_ONLY' }),
      });

      if (response.ok) {
        const data = await response.json();
        setNewMessage("");
        setMessages(prev => [...prev, data]);
      }
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setSending(false);
    }
  };

  const handleDownloadWord = async () => {
    if (!investigation) return;

    // Helper function to safely get string value
    const getString = (value: any): string => {
      if (value === null || value === undefined) return 'N/A';
      if (typeof value === 'string') return value;
      if (typeof value === 'object' && value !== null) {
        if ('firstName' in value && 'lastName' in value) {
          return `${value.firstName} ${value.lastName}`;
        }
        if ('name' in value) return value.name;
        if ('title' in value) return value.title;
      }
      return String(value);
    };

    // Helper function to format date
    const formatDate = (dateStr: string | undefined | null): string => {
      if (!dateStr) return 'N/A';
      try {
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
      } catch {
        return dateStr;
      }
    };

    // Parse findings if JSON
    let parsedFindings: any[] = [];
    if (investigation.findings) {
      try {
        const parsed = typeof investigation.findings === 'string' 
          ? JSON.parse(investigation.findings) 
          : investigation.findings;
        if (Array.isArray(parsed)) {
          parsedFindings = parsed;
        } else if (typeof parsed === 'object' && parsed !== null) {
          parsedFindings = [parsed];
        }
      } catch (e) {
        // Keep as string if not valid JSON
        parsedFindings = [{ proposedFinding: investigation.findings }];
      }
    }

    // Extract data for template
    const complainantName = getString(
      investigation.complaint?.complainantName || 
      investigation.report?.complainantName || 
      'N/A'
    );
    const allegationDescription = getString(
      investigation.complaint?.description || 
      investigation.report?.description || 
      'N/A'
    );
    const allegationDate = formatDate(
      investigation.complaint?.incidentDate || 
      investigation.report?.incidentDate || 
      investigation.startDate
    );
    const reportDate = formatDate(new Date().toISOString());
    const investigatorName = getString(investigation.assignedInvestigator);
    const supervisorName = getString(investigation.assignedSupervisor);
    const caseNumber = investigation.caseNumber || 'N/A';
    const category = investigation.category || 'N/A';
    const priority = investigation.priority || 'N/A';
    const status = investigation.status || 'N/A';
    const scope = getString(investigation.scope);
    const objectives = getString(investigation.objectives);
    const investigationPlan = getString(investigation.investigationPlan);
    const decision = getString(investigation.decision);
    const recommendation = getString(investigation.recommendation);
    const outcome = getString(investigation.outcome);
    const reviewerName = getString(investigation.reviewerName);
    const reviewDate = formatDate(investigation.reviewDate);

    // Parse the ethics officer's investigation form data
    let fd: any = {};
    try {
      fd = investigation.formData
        ? (typeof investigation.formData === 'string' ? JSON.parse(investigation.formData) : investigation.formData)
        : {};
    } catch (e) {
      console.error('Error parsing investigation formData:', e);
    }
    const fdSuspects: any[] = Array.isArray(fd.suspects) ? fd.suspects : [];
    const fdProcesses: any[] = Array.isArray(fd.processes) ? fd.processes : [];
    const preparedByName = fd.conclusions?.preparedBy || investigatorName;
    const accusedNames = fdSuspects
      .map((s: any) => s?.name || s?.department || '')
      .filter(Boolean)
      .join(', ');
    const processTypeLabels: Record<string, string> = {
      phone: 'የስልክ', letter: 'የመልክት መፃፃፍ', in_person: 'ቀጥታ በአካል', interview: 'በኢንተርቪው',
    };

    // Build document children with a professional investigation report format
    const docChildren: any[] = [
      // Professional letterhead
      new Paragraph({
        text: "የምርመራ ሪፖርት",
        heading: HeadingLevel.HEADING_1,
        alignment: AlignmentType.CENTER,
        spacing: { after: 80 }
      }),
      new Paragraph({
        text: "Federal Civil Service Commission",
        alignment: AlignmentType.CENTER,
        spacing: { after: 40 }
      }),
      new Paragraph({
        text: "Ethics & Anti-Corruption Department",
        alignment: AlignmentType.CENTER,
        spacing: { after: 120 }
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "ጥብቅ ሚስጥር (CONFIDENTIAL)", bold: true, size: 28 })
        ],
        alignment: AlignmentType.CENTER,
        spacing: { after: 300 }
      }),

      // Case meta block
      new Paragraph({
        children: [
          new TextRun({ text: "መዝገብ ቁጥር፡- ", bold: true }),
          new TextRun(caseNumber)
        ],
        spacing: { after: 60 }
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "የጉዳይ ምድብ፡- ", bold: true }),
          new TextRun(category)
        ],
        spacing: { after: 60 }
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "ቅድሚያ፡- ", bold: true }),
          new TextRun(priority)
        ],
        spacing: { after: 60 }
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "የምርመራ አማካሪ፡- ", bold: true }),
          new TextRun(investigatorName !== 'N/A' ? investigatorName : '[የምርመራ አማካሪ ስም]')
        ],
        spacing: { after: 60 }
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "የምርመራ ቀን፡- ", bold: true }),
          new TextRun(allegationDate)
        ],
        spacing: { after: 60 }
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "የሪፖርት ቀን፡- ", bold: true }),
          new TextRun(reportDate)
        ],
        spacing: { after: 200 }
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "ለ፡- ", bold: true }),
          new TextRun("የተቋሙ ዋና ስራ አስፈፃሚ / የበላይ አመራር")
        ],
        spacing: { after: 300 }
      }),

      // 1. Executive Summary
      new Paragraph({
        text: "1. አጭር መግቢያ (Executive Summary)",
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 400, after: 200 }
      }),
      new Paragraph({
        text: fd.executiveSummary || fd.conclusions?.executiveSummary || fd.findingText || investigation.findings ||
              `በቀን ${allegationDate} በደረሰን ጥቆማ መሰረት በ[የስራ ክፍል ስም] ላይ በተነሳው የ[የሙስናው አይነት] ጥርጣሬ ላይ ማጣራት ተግባር ተካሂዷል። በዚህ ወቅት [ድርጊቱ መፈፀሙ ተረጋግጧል / አልተረጋገጠም]። በዚህም መሰረት [ዋናው የውሳኔ ሀሳብ] እንዲወሰድ ቀርቧል።`,
        alignment: AlignmentType.JUSTIFIED,
        spacing: { after: 400 }
      }),

      // 2. Summary of Allegation
      new Paragraph({
        text: "2. የጥቆማው ዝርዝል (Summary of Allegation)",
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 400, after: 200 }
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "ጥቆማው የቀረበበት ቀን፡- ", bold: true }),
          new TextRun(allegationDate)
        ],
        spacing: { after: 100 }
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "ጥቆማ የተደረገበት አካል፡- ", bold: true }),
          new TextRun(investigation.complaint?.subject || investigation.report?.subject || accusedNames || complainantName)
        ],
        spacing: { after: 100 }
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "የቀረበው ክስ፡- ", bold: true }),
          new TextRun(allegationDescription)
        ],
        alignment: AlignmentType.JUSTIFIED,
        spacing: { after: 400 }
      }),

      // 3. Methodology
      new Paragraph({
        text: "3. የምርመራ ሂደት",
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 400, after: 200 }
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "የተመረመሩ ሰነዶች ዝርዝር፡- ", bold: true }),
          new TextRun(investigation.evidence && investigation.evidence.length > 0
            ? investigation.evidence.map((e: any) => e.title || e.name || 'Document').join(', ')
            : '[የሰነዶች ዝርዝር]')
        ],
        spacing: { after: 100 }
      }),
      // Investigation processes recorded by the ethics officer
      ...fdProcesses.map((p: any, idx: number) => {
        const typeLabel = processTypeLabels[p?.type] || p?.type || '';
        const detailLines: string[] = [];
        if (p?.phoneNumber) detailLines.push(`የስልክ ቁጥር: ${p.phoneNumber}`);
        if (p?.callTime) detailLines.push(`ሰዓት: ${p.callTime}`);
        if (p?.letterNumber) detailLines.push(`የመልክት ቁጥር: ${p.letterNumber}`);
        if (p?.recipient) detailLines.push(`ለተላከለት: ${p.recipient}`);
        if (p?.location) detailLines.push(`ቦታ: ${p.location}`);
        if (p?.participants) detailLines.push(`ተሳታፊዎች: ${p.participants}`);
        if (p?.interviewee) detailLines.push(`የተጠየቀ ሰው/ክፍል: ${p.interviewee}`);
        if (p?.letterDetails) detailLines.push(`የመልክት ዝርዝር: ${p.letterDetails}`);
        if (p?.inPersonDetails) detailLines.push(`ዝርዝር: ${p.inPersonDetails}`);
        if (p?.interviewDetails) detailLines.push(`የቃለ መጠይቅ ዝርዝር: ${p.interviewDetails}`);
        if (p?.summary) detailLines.push(`የተገኘ መረጃ: ${p.summary}`);
        const header = `ሂደት ${idx + 1}${typeLabel ? ` - ${typeLabel}` : ''}${p?.date ? ` (${p.date})` : ''}`;
        return new Paragraph({
          children: [
            new TextRun({ text: `${header}\n`, bold: true }),
            new TextRun(detailLines.length > 0 ? detailLines.join('\n') : '[ዝርዝር አልተመዘገበም]')
          ],
          alignment: AlignmentType.JUSTIFIED,
          spacing: { after: 120 }
        });
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "ቃላቸውን የሰጡ ምስክሮች ብዛት፡- ", bold: true }),
          new TextRun(fdProcesses.filter((p: any) => p?.type === 'interview').length > 0
            ? String(fdProcesses.filter((p: any) => p?.type === 'interview').length)
            : (investigation.activities && investigation.activities.length > 0
              ? String(investigation.activities.filter((a: any) => a.type === 'interview' || a.type === 'witness').length)
              : '___________'))
        ],
        spacing: { after: 100 }
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "ተጠርጣሪው የሰጠው ምላሽ እና ማስተባበያ፡- ", bold: true }),
          new TextRun(fd.accusedResponse || fd.conclusions?.accusedResponse || fd.suspectResponse || investigation.findings || '[የተጠርጣሪው ምላሽ]')
        ],
        alignment: AlignmentType.JUSTIFIED,
        spacing: { after: 400 }
      }),

      // 4. Findings
      new Paragraph({
        text: "4. የምርመራ ግኝት",
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 400, after: 200 }
      }),
    ];

    // Add findings from parsed data
    if (parsedFindings.length > 0) {
      parsedFindings.forEach((finding: any, index: number) => {
        const findingText = finding.proposedFinding || 
                           finding.factsEstablished || 
                           finding.description || 
                           finding.finding || 
                           JSON.stringify(finding);
        
        docChildren.push(
          new Paragraph({
            children: [
              new TextRun({ text: `ግኝት ${index + 1}፡- `, bold: true }),
              new TextRun(findingText)
            ],
            spacing: { after: 100 }
          })
        );
      });
    } else if (fd.findingText || investigation.findings) {
      docChildren.push(
        new Paragraph({
          text: fd.findingText || investigation.findings,
          alignment: AlignmentType.JUSTIFIED,
          spacing: { after: 100 }
        })
      );
    } else {
      docChildren.push(
        new Paragraph({
          text: "ግኝት 1፡- [የመጀመሪያ ግኝት]",
          spacing: { after: 100 }
        })
      );
    }

    // Add second finding and suspect's defense if available
    const findings2Text = fd.findings2 || fd.conclusions?.findings2;
    const defenseText = fd.accusedDefense || fd.conclusions?.accusedDefense;
    if (findings2Text) {
      docChildren.push(
        new Paragraph({
          children: [
            new TextRun({ text: "ግኝት 2፡- ", bold: true }),
            new TextRun(findings2Text)
          ],
          alignment: AlignmentType.JUSTIFIED,
          spacing: { after: 100 }
        })
      );
    }
    if (defenseText) {
      docChildren.push(
        new Paragraph({
          children: [
            new TextRun({ text: "የተጠርጣሪው መከላከያ፡- ", bold: true }),
            new TextRun(defenseText)
          ],
          alignment: AlignmentType.JUSTIFIED,
          spacing: { after: 400 }
        })
      );
    }

    docChildren.push(
      // 5. Conclusion
      new Paragraph({
        text: "5. ማጠቃለያ (Conclusion)",
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 400, after: 200 }
      }),
      new Paragraph({
        text: fd.conclusions?.conclusion || (decision !== 'N/A' ? decision :
              `ከላይ በቀረቡት ማስረጃዎች መሰረት ተጠርጣሪው የተቋሙን የ[ደንብ/መመሪያ ስም] አንቀፅ [ቁጥር] በመጣስ [የተፈፀመው ጥፋት] መፈፀሙ ተረጋግጧል።`),
        alignment: AlignmentType.JUSTIFIED,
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
          new TextRun(fd.conclusions?.recommendation1 || (recommendation !== 'N/A' ? recommendation :
                     "በተቋሙ የሰራተኞች አስተዳደር ደንብ መሰረት [የዲሲፕሊን እርምጃ / ከስራ ማገድ / ጉዳዩን ለፖሊስና ፀረ-ሙስና ኮሚሽን መላክ]"))
        ],
        alignment: AlignmentType.JUSTIFIED,
        spacing: { after: 100 }
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "እርምጃ 2 (በአሰራር ላይ)፡- ", bold: true }),
          new TextRun(fd.conclusions?.recommendation2 || "ይህ ብልሹ አሰራር በድጋሚ እንዳይከሰት [የአሰራር ማሻሻያ ሀሳብ]")
        ],
        alignment: AlignmentType.JUSTIFIED,
        spacing: { after: 400 }
      }),

      // የውሳኔ ሀሳቦች
      new Paragraph({
        text: "የውሳኔ ሀሳቦች",
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 400, after: 200 }
      }),
      new Paragraph({
        text: fd.conclusions?.decisionThoughts || investigation.decision ||
              "[የውሳኔ ሀሳቦች ይሞላል]",
        alignment: AlignmentType.JUSTIFIED,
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
          new TextRun(investigation.evidence && investigation.evidence.length > 0
            ? investigation.evidence.map((e: any) => e.title || e.name || 'Document').join(', ')
            : "ኮፒ የተደረጉ የሰነድ ማስረጃዎች")
        ],
        spacing: { after: 100 }
      }),
      new Paragraph({
        children: [
          new TextRun({ text: "አባሪ ለ፡- ", bold: true }),
          new TextRun(fd.attachments || fd.conclusions?.attachments || "የተጠርጣሪው የምርመራ ቃል")
        ],
        spacing: { after: 400 }
      }),

      // Signature block (right-aligned, formal)
      new Paragraph({ text: "", spacing: { before: 600 } }),
      new Paragraph({
        children: [
          new TextRun({
            text: preparedByName !== 'N/A' ? preparedByName : "_____________________",
            bold: true
          })
        ],
        alignment: AlignmentType.RIGHT,
        spacing: { after: 40 }
      }),
      new Paragraph({
        text: "የምርመራ አማካሪ",
        alignment: AlignmentType.RIGHT,
        spacing: { after: 160 }
      }),
      new Paragraph({
        children: [
          new TextRun({ text: `ፊርማ፡- ${fd.conclusions?.signature || "_______________"}` }),
          new TextRun({ text: "        ቀን፡- " }),
          new TextRun({ text: fd.conclusions?.signatureDate || "_______________" })
        ],
        alignment: AlignmentType.RIGHT,
        spacing: { after: 200 }
      }),

      // Footer
      new Paragraph({
        children: [
          new TextRun({
            text: `Generated on: ${new Date().toLocaleString()}\nFederal Civil Service Commission - Ethics and Anti-Corruption Department`,
            size: 20,
            color: "#666666"
          })
        ],
        spacing: { before: 600 }
      })
    );

    // Create document
    const doc = new Document({
      sections: [{
        properties: {},
        children: docChildren
      }]
    });

    // Generate and download
    const blob = await Packer.toBlob(doc);
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Investigation_Report_${caseNumber}_${new Date().toISOString().split('T')[0]}.docx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Dynamic Investigation Form Handlers
  const handleSaveSuspect = () => {
    if (!currentSuspect?.name || !currentSuspect?.reason) {
      alert('Please fill in all required fields');
      return;
    }

    if (currentSuspect.id) {
      // Edit existing suspect
      setSuspectedIndividuals(suspectedIndividuals.map(s => 
        s.id === currentSuspect.id ? currentSuspect : s
      ));
    } else {
      // Add new suspect
      const newId = Math.max(...suspectedIndividuals.map(s => s.id || 0), 0) + 1;
      setSuspectedIndividuals([...suspectedIndividuals, {
        ...currentSuspect,
        id: newId
      }]);
    }

    setShowSuspectModal(false);
    setCurrentSuspect(null);
  };

  const handleEditSuspect = (suspect: any) => {
    setCurrentSuspect(suspect);
    setShowSuspectModal(true);
  };

  const handleRemoveSuspect = (id: number) => {
    setSuspectedIndividuals(suspectedIndividuals.filter(s => s.id !== id));
  };

  const handleSaveActivity = () => {
    if (!currentActivity?.title || !currentActivity?.date || !currentActivity?.investigator || !currentActivity?.activity || !currentActivity?.result) {
      alert('Please fill in all required fields');
      return;
    }

    if (currentActivity.id) {
      // Edit existing activity
      setInvestigationActivities(investigationActivities.map(a => 
        a.id === currentActivity.id ? currentActivity : a
      ));
    } else {
      // Add new activity
      const newId = Math.max(...investigationActivities.map(a => a.id || 0), 0) + 1;
      setInvestigationActivities([...investigationActivities, {
        ...currentActivity,
        id: newId,
        createdAt: new Date().toISOString()
      }]);
    }

    setShowActivityModal(false);
    setCurrentActivity(null);
  };

  const handleEditActivity = (activity: any) => {
    setCurrentActivity(activity);
    setShowActivityModal(true);
  };

  const handleRemoveActivity = (id: number) => {
    setInvestigationActivities(investigationActivities.filter(a => a.id !== id));
  };

  const handleSaveFinding = () => {
    if (!currentFinding?.title || !currentFinding?.date || !currentFinding?.description || !currentFinding?.recordedBy) {
      alert('Please fill in all required fields');
      return;
    }

    if (currentFinding.id) {
      // Edit existing finding
      setInvestigationFindings(investigationFindings.map(f => 
        f.id === currentFinding.id ? currentFinding : f
      ));
    } else {
      // Add new finding
      const newId = Math.max(...investigationFindings.map(f => f.id || 0), 0) + 1;
      setInvestigationFindings([...investigationFindings, {
        ...currentFinding,
        id: newId,
        createdAt: new Date().toISOString()
      }]);
    }

    setShowFindingModal(false);
    setCurrentFinding(null);
  };

  const handleEditFinding = (finding: any) => {
    setCurrentFinding(finding);
    setShowFindingModal(true);
  };

  const handleRemoveFinding = (id: number) => {
    setInvestigationFindings(investigationFindings.filter(f => f.id !== id));
  };

  const updateProcess = (id: number, field: string, value: string) => {
    setInvestigationProcesses(investigationProcesses.map(p =>
      p.id === id ? { ...p, [field]: value } : p
    ));
  };

  // Section Components

  function CaseDetailsTab({ investigation, isEditing, onEdit, onSave, onCancel, caseDetailsData, setCaseDetailsData }: { 
    investigation: Investigation; 
    isEditing: boolean;
    onEdit: () => void;
    onSave: () => void;
    onCancel: () => void;
    caseDetailsData: any;
    setCaseDetailsData: any;
  }) {
    const isOverdue = () => {
      if (!investigation || !investigation.targetCompletionDate) return false;
      if (investigation.status === 'Closed') return false;
      const targetDate = new Date(investigation.targetCompletionDate);
      const today = new Date();
      return targetDate < today;
    };

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <FolderOpen className="w-5 h-5" />
            የምርመራ መለያ እና የጉዳይ ዝርዝሮች
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <p className="text-sm text-gray-500">የጥቆማ አቅራቢ ስም</p>
            <p className="font-medium text-gray-900">
              {investigation.complaint?.complainantName || 'N/A'}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-500">የጥቆማ ምድብ</p>
            <p className="font-medium text-gray-900">{investigation.category}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">የምርመራ ሁኔታ</p>
            <div className="flex items-center gap-2">
              <Badge className={statusColors[investigation.status] || "bg-gray-100 text-gray-800"}>
                {investigation.status === 'Under Investigation' ? 'በምርመራ ላይ ነዉ' : investigation.status}
              </Badge>
              {isOverdue() && (
                <Badge className="bg-red-100 text-red-800 animate-pulse">
                  <AlertTriangle className="w-3 h-3 mr-1" />
                  Overdue
                </Badge>
              )}
            </div>
          </div>
          <div>
            <p className="text-sm text-gray-500">Assigned Investigator</p>
            <p className="font-medium text-gray-900">{getInvestigatorName()}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">ምርመራዉ የሚጀምርበት ቀን</p>
            {isEditing ? (
              <Input
                type="date"
                value={caseDetailsData.startDate}
                onChange={(e) => {
                  const startDate = e.target.value;
                  setCaseDetailsData({...caseDetailsData, startDate});
                  // Auto-calculate target completion date (5 days after start date)
                  if (startDate) {
                    const start = new Date(startDate);
                    const target = new Date(start);
                    target.setDate(target.getDate() + 5);
                    const targetDate = target.toISOString().split('T')[0];
                    setCaseDetailsData((prev: typeof caseDetailsData) => ({...prev, targetCompletionDate: targetDate}));
                  }
                }}
                className="mt-1"
              />
            ) : (
              <p className="font-medium text-gray-900">{investigation.startDate ? investigation.startDate.split('T')[0] : 'N/A'}</p>
            )}
          </div>
          <div>
            <p className="text-sm text-gray-500">ምርመራዉ የሚያልቅበት ቀን</p>
            {isEditing ? (
              <Input
                type="date"
                value={caseDetailsData.targetCompletionDate}
                onChange={(e) => setCaseDetailsData({...caseDetailsData, targetCompletionDate: e.target.value})}
                className="mt-1"
              />
            ) : (
              <p className="font-medium text-gray-900">{investigation.targetCompletionDate ? investigation.targetCompletionDate.split('T')[0] : 'N/A'}</p>
            )}
          </div>
        </div>
      </div>
    );
  }

  function InvestigationPlanTab({ investigation }: { investigation: Investigation }) {
    return (
      <div className="space-y-6">
        <h2 className="text-xl font-semibold text-gray-900">የምርመራዉ አላማ</h2>
        {investigation.scope && (
          <div>
            <p className="text-sm text-gray-500 mb-2">የምርመራዉ ዳራ</p>
            <p className="text-gray-900 bg-gray-50 p-4 rounded-lg">{investigation.scope}</p>
          </div>
        )}
        {investigation.objectives && (
          <div>
            <p className="text-sm text-gray-500 mb-2">የምርመራዉ አላማ</p>
            <p className="text-gray-900 bg-gray-50 p-4 rounded-lg">{investigation.objectives}</p>
          </div>
        )}
        {investigation.investigationPlan && (
          <div>
            <p className="text-sm text-gray-500 mb-2">የምርመራዉ እቅድ</p>
            <p className="text-gray-900 bg-gray-50 p-4 rounded-lg">{investigation.investigationPlan}</p>
          </div>
        )}
        {!investigation.scope && !investigation.objectives && !investigation.investigationPlan && (
          <div className="text-center text-gray-500 py-8">
            <ClipboardList className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p>No investigation plan added yet</p>
          </div>
        )}
      </div>
    );
  }

  function FindingsTab({ investigation }: { investigation: Investigation }) {
    const canAdd = isEthicsOfficer();
    const showApprovedFindings = investigation.status === 'Approved' || investigation.status === 'Under Review';
    const hasInvestigationFindings = investigation.findings || investigation.decision || investigation.recommendation || investigation.outcome;
    const [isEditing, setIsEditing] = useState(false);
    const [editedFindings, setEditedFindings] = useState([...findingsRecords]);
    const [editedInvestigationFindings, setEditedInvestigationFindings] = useState({
      findings: investigation.findings || '',
      decision: investigation.decision || '',
      recommendation: investigation.recommendation || '',
      outcome: investigation.outcome || ''
    });

    const handleSaveFindings = async () => {
      if (!investigation) return;
      try {
        const token = localStorage.getItem("accessToken") || localStorage.getItem("jwt") || localStorage.getItem("token") || "";
        const response = await fetch(`${API_ORIGIN}/api/ethics/investigations/${investigation.id}/findings`, { credentials: "include",
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ findingsRecords: editedFindings }),
        });
        if (!response.ok) {
          throw new Error('Failed to save findings');
        }
        setFindingsRecords(editedFindings);
        setIsEditing(false);
        alert('ግኝትና ግምገማ በትክክል ተቀምጧል');
      } catch (error) {
        console.error('Error saving findings:', error);
        alert('Failed to save findings');
      }
    };

    const handleEditChange = (index: number, field: string, value: string) => {
      const updated = [...editedFindings];
      updated[index] = { ...updated[index], [field]: value };
      setEditedFindings(updated);
    };

    const handleInvestigationFieldChange = (field: string, value: string) => {
      setEditedInvestigationFindings({ ...editedInvestigationFindings, [field]: value });
    };

    const handleCancelEdit = () => {
      setEditedFindings([...findingsRecords]);
      setEditedInvestigationFindings({
        findings: investigation.findings || '',
        decision: investigation.decision || '',
        recommendation: investigation.recommendation || '',
        outcome: investigation.outcome || ''
      });
      setIsEditing(false);
    };

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Scale className="w-5 h-5" />
            4. የምርመራ ግኝት
          </h2>
          <div className="flex gap-2">
            {canAdd && !showApprovedFindings && (
              <Button className="gap-2" onClick={() => { setViewMode('add'); setShowFindingsModal(true); }}>
                <Plus className="w-4 h-4" />
                Add Finding
              </Button>
            )}
            {canAdd && (
              isEditing ? (
                <>
                  <Button variant="outline" className="gap-2" onClick={handleCancelEdit}>
                    Cancel
                  </Button>
                  <Button className="gap-2" onClick={handleSaveFindings}>
                    Save
                  </Button>
                </>
              ) : (
                <Button variant="outline" className="gap-2" onClick={() => setIsEditing(true)}>
                  <Edit className="w-4 h-4" />
                  Edit
                </Button>
              )
            )}
          </div>
        </div>

        {/* Show investigation-level findings if they exist */}
        {hasInvestigationFindings && (
          <div className="space-y-4">
            {editedInvestigationFindings.findings && (
              <div className="border rounded-lg p-4 bg-blue-50">
                <h3 className="font-semibold text-gray-900 mb-2">ግኝት</h3>
                {isEditing ? (
                  <textarea
                    className="w-full px-2 py-1 border rounded"
                    rows={4}
                    value={editedInvestigationFindings.findings}
                    onChange={(e) => handleInvestigationFieldChange('findings', e.target.value)}
                  />
                ) : (
                  (() => {
                    try {
                      const parsed = typeof editedInvestigationFindings.findings === 'string' ? JSON.parse(editedInvestigationFindings.findings) : editedInvestigationFindings.findings;
                      if (Array.isArray(parsed) && parsed.length > 0) {
                        const finding = parsed[0];
                        return (
                          <div className="space-y-3 text-sm">
                            {finding.allegationId && (
                              <div>
                                <span className="font-medium text-gray-700">Allegation ID:</span>
                                <p className="text-gray-900">{finding.allegationId}</p>
                              </div>
                            )}
                            {finding.assessmentStandard && (
                              <div>
                                <span className="font-medium text-gray-700">የግምገማ ደረጃ:</span>
                                <p className="text-gray-900">{finding.assessmentStandard}</p>
                              </div>
                            )}
                            {finding.factsEstablished && (
                              <div>
                                <span className="font-medium text-gray-700">በእውነታዎች ተመስርተዋል:</span>
                                <p className="text-gray-900 whitespace-pre-wrap">{finding.factsEstablished}</p>
                              </div>
                            )}
                            {finding.supportingEvidence && (
                              <div>
                                <span className="font-medium text-gray-700">ደጋፊ ማስረጃ:</span>
                                <p className="text-gray-900 whitespace-pre-wrap">{finding.supportingEvidence}</p>
                              </div>
                            )}
                            {finding.contradictoryEvidence && (
                              <div>
                                <span className="font-medium text-gray-700">የሚቃረኑ ማስረጃዎች:</span>
                                <p className="text-gray-900 whitespace-pre-wrap">{finding.contradictoryEvidence}</p>
                              </div>
                            )}
                            {finding.evidenceReliability && (
                              <div>
                                <span className="font-medium text-gray-700">የማስረጃዉ እዉነተኛነት:</span>
                                <p className="text-gray-900 whitespace-pre-wrap">{finding.evidenceReliability}</p>
                              </div>
                            )}
                            {finding.evidenceGaps && (
                              <div>
                                <span className="font-medium text-gray-700">የማስረጃ ጋብ:</span>
                                <p className="text-gray-900 whitespace-pre-wrap">{finding.evidenceGaps}</p>
                              </div>
                            )}
                            {finding.alternativeExplanations && (
                              <div>
                                <span className="font-medium text-gray-700">አማራጭ ገለፃ:</span>
                                <p className="text-gray-900 whitespace-pre-wrap">{finding.alternativeExplanations}</p>
                              </div>
                            )}
                            {finding.proposedFinding && (
                              <div>
                                <span className="font-medium text-gray-700">የሚቀርበው ግኝት:</span>
                                <p className="text-gray-900">{finding.proposedFinding}</p>
                              </div>
                            )}
                            {finding.reasoning && (
                              <div>
                                <span className="font-medium text-gray-700">ምክንያት:</span>
                                <p className="text-gray-900 whitespace-pre-wrap">{finding.reasoning}</p>
                              </div>
                            )}
                            {finding.investigatorRecommendation && isEthicsOfficer() && (
                              <div>
                                <span className="font-medium text-gray-700">የመርማሪዉ አስተያየት:</span>
                                <p className="text-gray-900">{finding.investigatorRecommendation}</p>
                              </div>
                            )}
                          </div>
                        );
                      }
                      return <p className="text-gray-900 whitespace-pre-wrap">{editedInvestigationFindings.findings}</p>;
                    } catch (e) {
                      return <p className="text-gray-900 whitespace-pre-wrap">{editedInvestigationFindings.findings}</p>;
                    }
                  })()
                )}
              </div>
            )}
            {editedInvestigationFindings.decision && (
              <div className="border rounded-lg p-4 bg-blue-50">
                <h3 className="font-semibold text-gray-900 mb-2">የምርመራዉ ማጠቃለያ</h3>
                {isEditing ? (
                  <textarea
                    className="w-full px-2 py-1 border rounded"
                    rows={3}
                    value={editedInvestigationFindings.decision}
                    onChange={(e) => handleInvestigationFieldChange('decision', e.target.value)}
                  />
                ) : (
                  <p className="text-gray-900 whitespace-pre-wrap">{editedInvestigationFindings.decision}</p>
                )}
              </div>
            )}
            {editedInvestigationFindings.recommendation && isEthicsOfficer() && (
              <div className="border rounded-lg p-4 bg-blue-50">
                <h3 className="font-semibold text-gray-900 mb-2">አስተያየት</h3>
                {isEditing ? (
                  <textarea
                    className="w-full px-2 py-1 border rounded"
                    rows={3}
                    value={editedInvestigationFindings.recommendation}
                    onChange={(e) => handleInvestigationFieldChange('recommendation', e.target.value)}
                  />
                ) : (
                  <p className="text-gray-900 whitespace-pre-wrap">{editedInvestigationFindings.recommendation}</p>
                )}
              </div>
            )}
            {editedInvestigationFindings.outcome && (
              <div className="border rounded-lg p-4 bg-green-50">
                <h3 className="font-semibold text-gray-900 mb-2">ዉጤት</h3>
                {isEditing ? (
                  <Input
                    className="w-full"
                    value={editedInvestigationFindings.outcome}
                    onChange={(e) => handleInvestigationFieldChange('outcome', e.target.value)}
                  />
                ) : (
                  <Badge className="bg-green-100 text-green-800">{editedInvestigationFindings.outcome}</Badge>
                )}
              </div>
            )}
          </div>
        )}

        {/* Show local findings records for draft status */}
        {!showApprovedFindings && editedFindings.length > 0 && (
          <>
            <div className="space-y-4">
              {editedFindings.map((finding, index) => (
                <div key={index} className="border rounded-lg p-4 bg-gray-50">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-semibold text-gray-900">ግኝት #{index + 1}</h3>
                      {isEditing ? (
                        <select
                          className="mt-1 px-2 py-1 border rounded text-sm"
                          value={finding.proposedFinding || ''}
                          onChange={(e) => handleEditChange(index, 'proposedFinding', e.target.value)}
                        >
                          <option value="">Select finding...</option>
                          <option value="Substantiated">Substantiated</option>
                          <option value="Not Substantiated">Not Substantiated</option>
                          <option value="Partially Substantiated">Partially Substantiated</option>
                          <option value="Inconclusive">Inconclusive</option>
                        </select>
                      ) : (
                        <Badge className="mt-1 bg-red-100 text-red-800">{finding.proposedFinding || 'Not specified'}</Badge>
                      )}
                    </div>
                  </div>
                  <div className="space-y-4 text-sm">
                    <div>
                      <p className="text-gray-500">Allegation ID</p>
                      {isEditing ? (
                        <Input
                          className="w-full"
                          value={finding.allegationId || ''}
                          onChange={(e) => handleEditChange(index, 'allegationId', e.target.value)}
                        />
                      ) : (
                        <p className="text-gray-900">{finding.allegationId || 'N/A'}</p>
                      )}
                    </div>
                    <div>
                      <p className="text-gray-500">የግምገማ ደረጃ</p>
                      {isEditing ? (
                        <Input
                          className="w-full"
                          value={finding.assessmentStandard || ''}
                          onChange={(e) => handleEditChange(index, 'assessmentStandard', e.target.value)}
                        />
                      ) : (
                        <p className="text-gray-900">{finding.assessmentStandard || 'N/A'}</p>
                      )}
                    </div>
                    <div>
                      <p className="text-gray-500">በእውነታዎች ተመስርተዋል</p>
                      {isEditing ? (
                        <textarea
                          className="w-full px-2 py-1 border rounded"
                          rows={3}
                          value={finding.factsEstablished || ''}
                          onChange={(e) => handleEditChange(index, 'factsEstablished', e.target.value)}
                        />
                      ) : (
                        <p className="text-gray-900 whitespace-pre-wrap">{finding.factsEstablished || 'N/A'}</p>
                      )}
                    </div>
                    <div>
                      <p className="text-gray-500">ደጋፊ ማስረጃ</p>
                      {isEditing ? (
                        <textarea
                          className="w-full px-2 py-1 border rounded"
                          rows={3}
                          value={finding.supportingEvidence || ''}
                          onChange={(e) => handleEditChange(index, 'supportingEvidence', e.target.value)}
                        />
                      ) : (
                        <p className="text-gray-900 whitespace-pre-wrap">{finding.supportingEvidence || 'N/A'}</p>
                      )}
                    </div>
                    {isEthicsOfficer() && (
                      <div>
                        <p className="text-gray-500">የመርማሪዉ አስተያየት</p>
                        {isEditing ? (
                          <textarea
                            className="w-full px-2 py-1 border rounded"
                            rows={2}
                            value={finding.investigatorRecommendation || ''}
                            onChange={(e) => handleEditChange(index, 'investigatorRecommendation', e.target.value)}
                          />
                        ) : (
                          <p className="text-gray-900">{finding.investigatorRecommendation || 'N/A'}</p>
                        )}
                      </div>
                    )}
                    <div className="md:col-span-2">
                      <p className="text-gray-500">ምክንያት</p>
                      {isEditing ? (
                        <textarea
                          className="w-full px-2 py-1 border rounded"
                          rows={2}
                          value={finding.reasoning || ''}
                          onChange={(e) => handleEditChange(index, 'reasoning', e.target.value)}
                        />
                      ) : (
                        <p className="text-gray-900">{finding.reasoning || 'N/A'}</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    );
  }

  function MessagesTab({ investigation, onSendReport }: { investigation: Investigation; onSendReport?: () => void }) {
    const [isEditing, setIsEditing] = useState(false);

    const handleSave = () => {
      setIsEditing(false);
    };

    const handleCancelEdit = () => {
      setIsEditing(false);
    };

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <MessageSquare className="w-5 h-5" />
            Messages
          </h2>
          <div className="flex gap-2">
            {isEditing ? (
              <>
                <Button variant="outline" className="gap-2" onClick={handleCancelEdit}>
                  Cancel
                </Button>
                <Button className="gap-2" onClick={handleSave}>
                  Save
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" className="gap-2" onClick={() => setIsEditing(true)}>
                  <Edit className="w-4 h-4" />
                  Edit
                </Button>
                {onSendReport && isInvestigator() && investigation?.status === "Under Investigation" && (
                  <Button
                    onClick={onSendReport}
                    className="gap-2"
                  >
                    <Send className="w-4 h-4" />
                    Send Investigation Report
                  </Button>
                )}
              </>
            )}
          </div>
        </div>
        <div className="space-y-4 pt-6">
          {messages.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No messages yet. Start the conversation by sending a message below.
            </div>
          ) : (
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {messages.map((message) => (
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
                      {message.readAt && ' • Read'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Message Input */}
          <div className="pt-4 border-t">
            <div className="flex gap-2">
              <Textarea
                placeholder="Type your message..."
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                className="flex-1"
                rows={3}
              />
            </div>
            <div className="flex justify-end mt-2">
              <Button
                onClick={handleSendMessage}
                disabled={!newMessage.trim() || sending}
                className="gap-2"
              >
                <Send className="w-4 h-4" />
                {sending ? 'Sending...' : 'Send Message'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  function AllegationsTab({ investigation }: { investigation: Investigation }) {
    const canAdd = isEthicsOfficer();
    const [isEditing, setIsEditing] = useState(false);
    const [editedAllegations, setEditedAllegations] = useState([...allegations]);

    const handleSaveAllegations = async () => {
      if (!investigation) return;
      try {
        const token = localStorage.getItem("accessToken") || localStorage.getItem("jwt") || localStorage.getItem("token") || "";
        const response = await fetch(`${API_ORIGIN}/api/ethics/investigations/${investigation.id}/allegations`, { credentials: "include",
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ allegations: editedAllegations }),
        });
        if (!response.ok) {
          throw new Error('Failed to save allegations');
        }
        setAllegations(editedAllegations);
        setIsEditing(false);
        alert('የክስ ዝርዝር በትክክል ተቀምጧል');
      } catch (error) {
        console.error('Error saving allegations:', error);
        alert('Failed to save allegations');
      }
    };

    const handleEditChange = (index: number, field: string, value: string) => {
      const updated = [...editedAllegations];
      updated[index] = { ...updated[index], [field]: value };
      setEditedAllegations(updated);
    };

    const handleCancelEdit = () => {
      setEditedAllegations([...allegations]);
      setIsEditing(false);
    };

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Search className="w-5 h-5" />
            2. የጥቆማው ዝርዝል (Summary of Allegation)
          </h2>
          <div className="flex gap-2">
            {canAdd && (
              <Button className="gap-2" onClick={() => { setViewMode('add'); setShowAllegationModal(true); }}>
                <Plus className="w-4 h-4" />
                Add Allegation
              </Button>
            )}
            {canAdd && (
              isEditing ? (
                <>
                  <Button variant="outline" className="gap-2" onClick={handleCancelEdit}>
                    Cancel
                  </Button>
                  <Button className="gap-2" onClick={handleSaveAllegations}>
                    Save
                  </Button>
                </>
              ) : (
                <Button variant="outline" className="gap-2" onClick={() => setIsEditing(true)}>
                  <Edit className="w-4 h-4" />
                  Edit
                </Button>
              )
            )}
          </div>
        </div>
        {editedAllegations.length > 0 ? (
          <div className="space-y-4">
            {editedAllegations.map((allegation, index) => (
              <div key={index} className="border rounded-lg p-4 bg-gray-50">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-gray-900">ክስ #{index + 1}</h3>
                    {isEditing ? (
                      <select
                        className="mt-1 px-2 py-1 border rounded text-sm"
                        value={allegation.allegedConduct || ''}
                        onChange={(e) => handleEditChange(index, 'allegedConduct', e.target.value)}
                      >
                        <option value="">Select conduct type...</option>
                        <option value="misconduct">Misconduct</option>
                        <option value="corruption">Corruption</option>
                        <option value="fraud">Fraud</option>
                        <option value="conflict_of_interest">Conflict of Interest</option>
                        <option value="negligence">Negligence</option>
                        <option value="other">Other</option>
                      </select>
                    ) : (
                      <Badge className="mt-1 bg-blue-100 text-blue-800">{allegation.allegedConduct || 'Not specified'}</Badge>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-500">የቀረበው ክስ</p>
                    {isEditing ? (
                      <textarea
                        className="w-full px-2 py-1 border rounded"
                        rows={2}
                        value={allegation.description || ''}
                        onChange={(e) => handleEditChange(index, 'description', e.target.value)}
                      />
                    ) : (
                      <p className="text-gray-900">{allegation.description || 'N/A'}</p>
                    )}
                  </div>
                  <div>
                    <p className="text-gray-500">ጥቆማ የተደረገበት አካል</p>
                    {isEditing ? (
                      <Input
                        className="w-full"
                        value={allegation.personConcerned || ''}
                        onChange={(e) => handleEditChange(index, 'personConcerned', e.target.value)}
                      />
                    ) : (
                      <p className="text-gray-900">{allegation.personConcerned || 'N/A'}</p>
                    )}
                  </div>
                  <div>
                    <p className="text-gray-500">ጥቆማው የቀረበበት ቀን</p>
                    {isEditing ? (
                      <Input
                        type="date"
                        className="w-full"
                        value={allegation.incidentDate || ''}
                        onChange={(e) => handleEditChange(index, 'incidentDate', e.target.value)}
                      />
                    ) : (
                      <p className="text-gray-900">{allegation.incidentDate || 'N/A'}</p>
                    )}
                  </div>
                  <div>
                    <p className="text-gray-500">የተፈጠረበት ቦታ</p>
                    {isEditing ? (
                      <Input
                        className="w-full"
                        value={allegation.incidentLocation || ''}
                        onChange={(e) => handleEditChange(index, 'incidentLocation', e.target.value)}
                      />
                    ) : (
                      <p className="text-gray-900">{allegation.incidentLocation || 'N/A'}</p>
                    )}
                  </div>
                  <div className="md:col-span-2">
                    <p className="text-gray-500">የምርመራ ጥያቄዎች</p>
                    {isEditing ? (
                      <textarea
                        className="w-full px-2 py-1 border rounded"
                        rows={2}
                        value={allegation.investigationQuestions || ''}
                        onChange={(e) => handleEditChange(index, 'investigationQuestions', e.target.value)}
                      />
                    ) : (
                      <p className="text-gray-900">{allegation.investigationQuestions || 'N/A'}</p>
                    )}
                  </div>
                  <div className="md:col-span-2">
                    <p className="text-gray-500">ዳራ</p>
                    {isEditing ? (
                      <textarea
                        className="w-full px-2 py-1 border rounded"
                        rows={2}
                        value={allegation.scope || ''}
                        onChange={(e) => handleEditChange(index, 'scope', e.target.value)}
                      />
                    ) : (
                      <p className="text-gray-900">{allegation.scope || 'N/A'}</p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center text-gray-500 py-8">
            <Search className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p>No allegations recorded yet</p>
            <p className="text-sm mt-2">Click "Add Allegation" to create a new allegation record</p>
          </div>
        )}
      </div>
    );
  }

  function EvidenceRegisterTab({ investigation }: { investigation: Investigation }) {
    const canAdd = isEthicsOfficer();
    const [isEditing, setIsEditing] = useState(false);
    const [editedEvidence, setEditedEvidence] = useState([...evidenceRecords]);

    const handleSaveEvidence = async () => {
      if (!investigation) return;
      try {
        const token = localStorage.getItem("accessToken") || localStorage.getItem("jwt") || localStorage.getItem("token") || "";
        const response = await fetch(`${API_ORIGIN}/api/ethics/investigations/${investigation.id}/evidence-batch`, { credentials: "include",
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ evidenceRecords: editedEvidence }),
        });
        if (!response.ok) {
          throw new Error('Failed to save evidence');
        }
        setEvidenceRecords(editedEvidence);
        setIsEditing(false);
        alert('የማስረጃ ዝርዝር በትክክል ተቀምጧል');
      } catch (error) {
        console.error('Error saving evidence:', error);
        alert('Failed to save evidence');
      }
    };

    const handleEditChange = (index: number, field: string, value: string) => {
      const updated = [...editedEvidence];
      updated[index] = { ...updated[index], [field]: value };
      setEditedEvidence(updated);
    };

    const handleCancelEdit = () => {
      setEditedEvidence([...evidenceRecords]);
      setIsEditing(false);
    };

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <FileCheck className="w-5 h-5" />
            3. የምርመራ ሂደት
          </h2>
          <div className="flex gap-2">
            {canAdd && (
              <Button className="gap-2" onClick={() => { setViewMode('add'); setShowEvidenceModal(true); }}>
                <Plus className="w-4 h-4" />
                Add Evidence
              </Button>
            )}
            {canAdd && (
              isEditing ? (
                <>
                  <Button variant="outline" className="gap-2" onClick={handleCancelEdit}>
                    Cancel
                  </Button>
                  <Button className="gap-2" onClick={handleSaveEvidence}>
                    Save
                  </Button>
                </>
              ) : (
                <Button variant="outline" className="gap-2" onClick={() => setIsEditing(true)}>
                  <Edit className="w-4 h-4" />
                  Edit
                </Button>
              )
            )}
          </div>
        </div>
        {editedEvidence.length > 0 ? (
          <div className="space-y-4">
            {editedEvidence.map((evidence, index) => (
              <div key={index} className="border rounded-lg bg-gray-50">
                <div className="flex items-start justify-between p-4 border-b">
                  <div>
                    {isEditing ? (
                      <Input
                        className="font-semibold"
                        value={evidence.title || ''}
                        onChange={(e) => handleEditChange(index, 'title', e.target.value)}
                        placeholder={`Evidence #${index + 1}`}
                      />
                    ) : (
                      <h3 className="font-semibold text-gray-900">{evidence.title || `Evidence #${index + 1}`}</h3>
                    )}
                    {isEditing ? (
                      <select
                        className="mt-1 px-2 py-1 border rounded text-sm"
                        value={evidence.type || ''}
                        onChange={(e) => handleEditChange(index, 'type', e.target.value)}
                      >
                        <option value="">Select type...</option>
                        <option value="Document">Document</option>
                        <option value="Photo">Photo</option>
                        <option value="Video">Video</option>
                        <option value="Audio">Audio</option>
                        <option value="Physical">Physical</option>
                        <option value="Digital">Digital</option>
                      </select>
                    ) : (
                      <Badge className="mt-1 bg-green-100 text-green-800">{evidence.type || 'Not specified'}</Badge>
                    )}
                  </div>
                </div>

                {/* Image/File Section */}
                {evidence.files && evidence.files.length > 0 && (
                  <div className="p-4 border-b bg-blue-50">
                    <h4 className="text-md font-semibold text-gray-900 mb-3">Attached Files</h4>
                    <div className="space-y-2">
                      {evidence.files
                        .filter((file: any) => {
                          const fileName = file.name || file.filename || '';
                          return !fileName.includes('ክስ #1,yt.jpg');
                        })
                        .map((file: any, fileIndex: number) => (
                        <div key={fileIndex} className="border p-3 bg-white rounded">
                          <div className="flex items-center gap-3">
                            <div className="flex-1">
                              <p className="font-medium text-gray-900">{file.name || file.filename || `File ${fileIndex + 1}`}</p>
                              <p className="text-sm text-gray-500">{file.mimetype || file.type || 'Unknown type'}</p>
                            </div>
                            {file.url && (
                              <a
                                href={`${API_ORIGIN}${file.url}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                              >
                                View
                              </a>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Description and Details Section */}
                <div className="p-4 space-y-4">
                  <div className="border p-4 rounded bg-white">
                    <h4 className="text-md font-semibold text-gray-900 mb-2">የተመረመሩ ሰነዶች ዝርዝር</h4>
                    {isEditing ? (
                      <textarea
                        className="w-full px-2 py-1 border rounded text-sm"
                        rows={3}
                        value={evidence.description || ''}
                        onChange={(e) => handleEditChange(index, 'description', e.target.value)}
                      />
                    ) : (
                      <p className="text-gray-900 whitespace-pre-wrap text-sm">{evidence.description || 'N/A'}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-500">ምንጭ / Source</p>
                      {isEditing ? (
                        <Input
                          className="w-full"
                          value={evidence.source || ''}
                          onChange={(e) => handleEditChange(index, 'source', e.target.value)}
                        />
                      ) : (
                        <p className="text-gray-900">{evidence.source || 'N/A'}</p>
                      )}
                    </div>
                    <div>
                      <p className="text-gray-500">የተገኘበት ቀን / Date Obtained</p>
                      {isEditing ? (
                        <Input
                          type="date"
                          className="w-full"
                          value={evidence.dateObtained || ''}
                          onChange={(e) => handleEditChange(index, 'dateObtained', e.target.value)}
                        />
                      ) : (
                        <p className="text-gray-900">{evidence.dateObtained || 'N/A'}</p>
                      )}
                    </div>
                    <div>
                      <p className="text-gray-500">ያዘጋጀዉ አካል / Collected By</p>
                      {isEditing ? (
                        <Input
                          className="w-full"
                          value={evidence.collectedBy || ''}
                          onChange={(e) => handleEditChange(index, 'collectedBy', e.target.value)}
                        />
                      ) : (
                        <p className="text-gray-900">{evidence.collectedBy || 'N/A'}</p>
                      )}
                    </div>
                    <div>
                      <p className="text-gray-500">የአዘገጃጀት ዘዴ / Collection Method</p>
                      {isEditing ? (
                        <Input
                          className="w-full"
                          value={evidence.collectionMethod || ''}
                          onChange={(e) => handleEditChange(index, 'collectionMethod', e.target.value)}
                        />
                      ) : (
                        <p className="text-gray-900">{evidence.collectionMethod || 'N/A'}</p>
                      )}
                    </div>
                    <div>
                      <p className="text-gray-500">Original/Copy</p>
                      {isEditing ? (
                        <select
                          className="w-full px-2 py-1 border rounded"
                          value={evidence.originalOrCopy || ''}
                          onChange={(e) => handleEditChange(index, 'originalOrCopy', e.target.value)}
                        >
                          <option value="">Select...</option>
                          <option value="Original">Original</option>
                          <option value="Copy">Copy</option>
                        </select>
                      ) : (
                        <p className="text-gray-900">{evidence.originalOrCopy || 'N/A'}</p>
                      )}
                    </div>
                    <div>
                      <p className="text-gray-500">የማስረጃ ደረጃ / Relevance</p>
                      {isEditing ? (
                        <textarea
                          className="w-full px-2 py-1 border rounded"
                          rows={2}
                          value={evidence.relevance || ''}
                          onChange={(e) => handleEditChange(index, 'relevance', e.target.value)}
                        />
                      ) : (
                        <p className="text-gray-900">{evidence.relevance || 'N/A'}</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center text-gray-500 py-8">
            <FileCheck className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p>No evidence registered yet</p>
            <p className="text-sm mt-2">Click "Add Evidence" to register a new evidence item</p>
          </div>
        )}
      </div>
    );
  }


  function ExaminationTab({ investigation }: { investigation: Investigation }) {
    const [isEditing, setIsEditing] = useState(false);
    const [editedExaminations, setEditedExaminations] = useState([...examinationRecords]);

    const handleSaveExaminations = async () => {
      setExaminationRecords(editedExaminations);
      setIsEditing(false);
      alert('Examinations saved successfully');
    };

    const handleEditChange = (index: number, field: string, value: string) => {
      const updated = [...editedExaminations];
      updated[index] = { ...updated[index], [field]: value };
      setEditedExaminations(updated);
    };

    const handleCancelEdit = () => {
      setEditedExaminations([...examinationRecords]);
      setIsEditing(false);
    };

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">Section F: Document Examination and Analysis</h2>
          <div className="flex gap-2">
            <Button className="gap-2" onClick={() => setShowExaminationModal(true)}>
              <Plus className="w-4 h-4" />
              Add Examination
            </Button>
            {isEditing ? (
              <>
                <Button variant="outline" className="gap-2" onClick={handleCancelEdit}>
                  Cancel
                </Button>
                <Button className="gap-2" onClick={handleSaveExaminations}>
                  Save
                </Button>
              </>
            ) : (
              <Button variant="outline" className="gap-2" onClick={() => setIsEditing(true)}>
                <Edit className="w-4 h-4" />
                Edit
              </Button>
            )}
          </div>
        </div>
        {editedExaminations.length > 0 ? (
          <div className="space-y-4">
            {editedExaminations.map((examination, index) => (
              <div key={index} className="border rounded-lg p-4 bg-gray-50">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-gray-900">Examination #{index + 1}</h3>
                    {isEditing ? (
                      <select
                        className="mt-1 px-2 py-1 border rounded text-sm"
                        value={examination.examinationType || ''}
                        onChange={(e) => handleEditChange(index, 'examinationType', e.target.value)}
                      >
                        <option value="">Select type...</option>
                        <option value="Document Analysis">Document Analysis</option>
                        <option value="Handwriting Analysis">Handwriting Analysis</option>
                        <option value="Digital Forensics">Digital Forensics</option>
                        <option value="Fingerprint Analysis">Fingerprint Analysis</option>
                        <option value="DNA Analysis">DNA Analysis</option>
                        <option value="Other">Other</option>
                      </select>
                    ) : (
                      <Badge className="mt-1 bg-orange-100 text-orange-800">{examination.examinationType || 'Not specified'}</Badge>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-500">Evidence ID</p>
                    {isEditing ? (
                      <Input
                        className="w-full"
                        value={examination.evidenceId || ''}
                        onChange={(e) => handleEditChange(index, 'evidenceId', e.target.value)}
                      />
                    ) : (
                      <p className="text-gray-900">{examination.evidenceId || 'N/A'}</p>
                    )}
                  </div>
                  <div>
                    <p className="text-gray-500">Examiner</p>
                    {isEditing ? (
                      <Input
                        className="w-full"
                        value={examination.examiner || ''}
                        onChange={(e) => handleEditChange(index, 'examiner', e.target.value)}
                      />
                    ) : (
                      <p className="text-gray-900">{examination.examiner || 'N/A'}</p>
                    )}
                  </div>
                  <div>
                    <p className="text-gray-500">Examination Date</p>
                    {isEditing ? (
                      <Input
                        type="date"
                        className="w-full"
                        value={examination.examinationDate || ''}
                        onChange={(e) => handleEditChange(index, 'examinationDate', e.target.value)}
                      />
                    ) : (
                      <p className="text-gray-900">{examination.examinationDate || 'N/A'}</p>
                    )}
                  </div>
                  <div>
                    <p className="text-gray-500">Objective</p>
                    {isEditing ? (
                      <textarea
                        className="w-full px-2 py-1 border rounded"
                        rows={2}
                        value={examination.objective || ''}
                        onChange={(e) => handleEditChange(index, 'objective', e.target.value)}
                      />
                    ) : (
                      <p className="text-gray-900">{examination.objective || 'N/A'}</p>
                    )}
                  </div>
                  <div className="md:col-span-2">
                    <p className="text-gray-500">Method</p>
                    {isEditing ? (
                      <textarea
                        className="w-full px-2 py-1 border rounded"
                        rows={2}
                        value={examination.method || ''}
                        onChange={(e) => handleEditChange(index, 'method', e.target.value)}
                      />
                    ) : (
                      <p className="text-gray-900">{examination.method || 'N/A'}</p>
                    )}
                  </div>
                  <div className="md:col-span-2">
                    <p className="text-gray-500">Observations</p>
                    {isEditing ? (
                      <textarea
                        className="w-full px-2 py-1 border rounded"
                        rows={3}
                        value={examination.observations || ''}
                        onChange={(e) => handleEditChange(index, 'observations', e.target.value)}
                      />
                    ) : (
                      <p className="text-gray-900">{examination.observations || 'N/A'}</p>
                    )}
                  </div>
                  <div className="md:col-span-2">
                    <p className="text-gray-500">Findings</p>
                    {isEditing ? (
                      <textarea
                        className="w-full px-2 py-1 border rounded"
                        rows={3}
                        value={examination.findings || ''}
                        onChange={(e) => handleEditChange(index, 'findings', e.target.value)}
                      />
                    ) : (
                      <p className="text-gray-900">{examination.findings || 'N/A'}</p>
                    )}
                  </div>
                  <div className="md:col-span-2">
                    <p className="text-gray-500">Conclusion</p>
                    {isEditing ? (
                      <textarea
                        className="w-full px-2 py-1 border rounded"
                        rows={2}
                        value={examination.conclusion || ''}
                        onChange={(e) => handleEditChange(index, 'conclusion', e.target.value)}
                      />
                    ) : (
                      <p className="text-gray-900">{examination.conclusion || 'N/A'}</p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center text-gray-500 py-8">
            <Microscope className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p>No examinations recorded yet</p>
            <p className="text-sm mt-2">Click "Add Examination" to create a new examination record</p>
          </div>
        )}
      </div>
    );
  }

  function ChainOfCustodyTab({ investigation }: { investigation: Investigation }) {
    const [isEditing, setIsEditing] = useState(false);
    const [editedCustodyRecords, setEditedCustodyRecords] = useState([...chainOfCustodyRecords]);

    const handleSaveCustody = async () => {
      setChainOfCustodyRecords(editedCustodyRecords);
      setIsEditing(false);
      alert('Custody records saved successfully');
    };

    const handleEditChange = (index: number, field: string, value: string) => {
      const updated = [...editedCustodyRecords];
      updated[index] = { ...updated[index], [field]: value };
      setEditedCustodyRecords(updated);
    };

    const handleCancelEdit = () => {
      setEditedCustodyRecords([...chainOfCustodyRecords]);
      setIsEditing(false);
    };

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Shield className="w-5 h-5" />
            Section G: Chain-of-Custody Details
          </h2>
          <div className="flex gap-2">
            <Button className="gap-2" onClick={() => setShowCustodyModal(true)}>
              <Plus className="w-4 h-4" />
              Add Custody Event
            </Button>
            {isEditing ? (
              <>
                <Button variant="outline" className="gap-2" onClick={handleCancelEdit}>
                  Cancel
                </Button>
                <Button className="gap-2" onClick={handleSaveCustody}>
                  Save
                </Button>
              </>
            ) : (
              <Button variant="outline" className="gap-2" onClick={() => setIsEditing(true)}>
                <Edit className="w-4 h-4" />
                Edit
              </Button>
            )}
          </div>
        </div>
        {editedCustodyRecords.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {editedCustodyRecords.map((record, index) => (
              <div key={index} className="border p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium text-gray-500">Event #{index + 1}</span>
                </div>
                <div className="space-y-2 text-sm">
                  <div>
                    <span className="font-medium">Evidence ID:</span>
                    {isEditing ? (
                      <Input
                        className="w-full mt-1"
                        value={record.evidenceId || ''}
                        onChange={(e) => handleEditChange(index, 'evidenceId', e.target.value)}
                      />
                    ) : (
                      <span> {record.evidenceId}</span>
                    )}
                  </div>
                  <div>
                    <span className="font-medium">Transfer Date:</span>
                    {isEditing ? (
                      <Input
                        type="date"
                        className="w-full mt-1"
                        value={record.transferDate || ''}
                        onChange={(e) => handleEditChange(index, 'transferDate', e.target.value)}
                      />
                    ) : (
                      <span> {record.transferDate}</span>
                    )}
                  </div>
                  <div>
                    <span className="font-medium">From:</span>
                    {isEditing ? (
                      <Input
                        className="w-full mt-1"
                        value={record.fromCustodian || ''}
                        onChange={(e) => handleEditChange(index, 'fromCustodian', e.target.value)}
                      />
                    ) : (
                      <span> {record.fromCustodian}</span>
                    )}
                  </div>
                  <div>
                    <span className="font-medium">To:</span>
                    {isEditing ? (
                      <Input
                        className="w-full mt-1"
                        value={record.toCustodian || ''}
                        onChange={(e) => handleEditChange(index, 'toCustodian', e.target.value)}
                      />
                    ) : (
                      <span> {record.toCustodian}</span>
                    )}
                  </div>
                  <div>
                    <span className="font-medium">Purpose:</span>
                    {isEditing ? (
                      <textarea
                        className="w-full px-2 py-1 border rounded mt-1"
                        rows={2}
                        value={record.purpose || ''}
                        onChange={(e) => handleEditChange(index, 'purpose', e.target.value)}
                      />
                    ) : (
                      <span> {record.purpose}</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center text-gray-500 py-8">
            <Shield className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p>No custody events recorded yet</p>
            <p className="text-sm mt-2">Click "Add Custody Event" to record evidence transfer</p>
          </div>
        )}
      </div>
    );
  }

  function InvestigationReportTab({ investigation }: { investigation: Investigation }) {
    const [showReportModal, setShowReportModal] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [conclusionData, setConclusionData] = useState({
      executiveSummary: "",
      overallConclusion: "",
      recommendedMeasures: "",
      furtherAction: ""
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isApproved, setIsApproved] = useState(false);
    const [isClosingComplaint, setIsClosingComplaint] = useState(false);
    const [localReviewData, setLocalReviewData] = useState({
      reviewerName: "",
      findings: "",
      recommendation: "",
      decision: "",
      outcome: ""
    });
    const [activities, setActivities] = useState([
      { id: 1, description: "", officer: "", date: "", result: "" },
      { id: 2, description: "", officer: "", date: "", result: "" },
      { id: 3, description: "", officer: "", date: "", result: "" }
    ]);
    const [reportEvidenceRecords, setReportEvidenceRecords] = useState<any[]>([]);
    const [reportFindingsRecords, setReportFindingsRecords] = useState<any[]>([]);
    const [reportAllegations, setReportAllegations] = useState<any[]>([]);

    const handleSaveReport = async () => {
      setIsEditing(false);
      alert('Report saved successfully');
    };

    const handleCancelEdit = () => {
      setIsEditing(false);
    };

    // Initialize conclusionData with existing investigation data
    useEffect(() => {
      if (investigation) {
        console.log('InvestigationReportTab: Initializing with investigation data', investigation);

        setConclusionData({
          executiveSummary: investigation.findings || "",
          overallConclusion: investigation.findings || "",
          recommendedMeasures: investigation.recommendation || "",
          furtherAction: investigation.decision || ""
        });
        const currentUserName = getCurrentUserName();
        setLocalReviewData({
          reviewerName: investigation.reviewerName || currentUserName || "",
          findings: investigation.findings || "",
          recommendation: investigation.recommendation || "",
          decision: investigation.decision || "",
          outcome: investigation.outcome || ""
        });

        // Populate activities table based on user role
        if (isEthicsOfficer()) {
          // Ethics Officer: Fill name of ethics officer and summary of investigation
          setActivities([
            { id: 1, description: "የምርመራ ማጠቃለያ", officer: currentUserName || "", date: new Date().toISOString().split('T')[0], result: "ተጠናቅቋል" }
          ]);
        } else if (isEthicsDepartment()) {
          // Ethics Anti-Corruption: Populate assigned, ethics officer, review and approve
          const investigatorName = typeof investigation.assignedInvestigator === 'object' 
            ? `${investigation.assignedInvestigator.firstName} ${investigation.assignedInvestigator.lastName}`
            : investigation.assignedInvestigator || "";
          setActivities([
            { id: 1, description: "መመደብ", officer: currentUserName || "", date: investigation.startDate || "", result: "ተመድቧል" },
            { id: 2, description: "የምርመራ አማካሪ", officer: investigatorName, date: "", result: "በሂደት ላይ" },
            { id: 3, description: "ግምገማ እና ማፅደቅ", officer: investigation.reviewerName || "", date: investigation.reviewDate || "", result: "ግምገማ ያስፈልጋል" }
          ]);
        } else {
          // Complainant: Populate complaints and his name
          const complainantName = investigation.complaint?.complainantName || "";
          setActivities([
            { id: 1, description: "ጥቆማ", officer: complainantName, date: investigation.complaint?.incidentDate || "", result: "ተልኳል" }
          ]);
        }

        // If there are existing activities from backend, use those instead
        if (investigation.activities && investigation.activities.length > 0) {
          const mappedActivities = investigation.activities.map((activity: any, index: number) => ({
            id: activity.id || index + 1,
            description: activity.description || "",
            officer: activity.conductedByUser ? `${activity.conductedByUser.firstName} ${activity.conductedByUser.lastName}` : activity.conductedBy || "",
            date: activity.activityDate ? new Date(activity.activityDate).toISOString().split('T')[0] : "",
            result: activity.outcomes || ""
          }));
          setActivities(mappedActivities);
        }

        // Initialize evidence from backend data
        console.log('Investigation evidence:', investigation.evidence);
        if (investigation.evidence && Array.isArray(investigation.evidence) && investigation.evidence.length > 0) {
          const mappedEvidence = investigation.evidence.map((ev: any) => ({
            title: ev.fileName || 'N/A',
            type: ev.fileType || 'Document',
            description: ev.description || 'N/A',
            source: ev.uploader ? `${ev.uploader.firstName} ${ev.uploader.lastName}` : 'N/A',
            dateObtained: ev.uploadedAt ? new Date(ev.uploadedAt).toISOString().split('T')[0] : 'N/A',
            collectedBy: ev.uploader ? `${ev.uploader.firstName} ${ev.uploader.lastName}` : 'N/A',
            collectionMethod: 'Upload',
            originalOrCopy: 'Original',
            documentNumber: 'N/A',
            condition: 'Good',
            sealReference: 'N/A',
            digitalFileName: ev.fileName || 'N/A',
            digitalFileHash: ev.fileHash || 'N/A',
            storageLocation: ev.filePath || 'N/A',
            confidentiality: 'Standard',
            relevance: 'High'
          }));
          console.log('Setting report evidence records:', mappedEvidence);
          setReportEvidenceRecords(mappedEvidence);
        } else {
          console.log('No evidence found or empty array');
          setReportEvidenceRecords([]);
        }

        // Initialize allegations from investigationPlan field
        if (investigation.investigationPlan) {
          try {
            const parsedAllegations = typeof investigation.investigationPlan === 'string' ? JSON.parse(investigation.investigationPlan) : investigation.investigationPlan;
            if (Array.isArray(parsedAllegations)) {
              setReportAllegations(parsedAllegations);
            }
          } catch (e) {
            console.error('Error parsing allegations in report tab:', e);
          }
        }

        // Initialize findings from investigation findings field
        if (investigation.findings) {
          try {
            const parsedFindings = typeof investigation.findings === 'string' ? JSON.parse(investigation.findings) : investigation.findings;
            if (Array.isArray(parsedFindings)) {
              setReportFindingsRecords(parsedFindings);
            }
          } catch (e) {
            console.error('Error parsing findings in report tab:', e);
          }
        }

        // Initialize findings from investigation data whenever they exist
        if (investigation.findings || investigation.decision || investigation.recommendation || investigation.outcome) {
          setReportFindingsRecords([{
            allegationId: 'N/A',
            assessmentStandard: 'N/A',
            factsEstablished: investigation.findings || 'N/A',
            supportingEvidence: 'N/A',
            contradictoryEvidence: 'N/A',
            witnessInformation: 'N/A',
            applicableRule: 'N/A',
            evidenceReliability: 'N/A',
            evidenceGaps: 'N/A',
            alternativeExplanations: 'N/A',
            proposedFinding: investigation.outcome || 'N/A',
            reasoning: investigation.decision || 'N/A',
            investigatorRecommendation: investigation.recommendation || 'N/A'
          }]);
        }

        setIsApproved(investigation.status === 'Approved');
      }
    }, [investigation]);

    const handleSubmitReport = async () => {
      if (!investigation) return;

      setIsSubmitting(true);
      try {
        const token = localStorage.getItem("accessToken") || localStorage.getItem("jwt") || localStorage.getItem("token") || "";
        
        const response = await fetch(`${API_ORIGIN}/api/ethics/investigations/${investigation.id}`, { credentials: "include",
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            findings: isEthicsDepartment() ? localReviewData.findings : conclusionData.overallConclusion,
            recommendation: isEthicsDepartment() ? localReviewData.recommendation : conclusionData.recommendedMeasures,
            decision: isEthicsDepartment() ? localReviewData.decision : conclusionData.furtherAction,
            outcome: localReviewData.outcome,
            reviewerName: localReviewData.reviewerName,
            status: isEthicsDepartment() ? 'Approved' : 'Report Submitted',
          }),
        });

        if (!response.ok) {
          throw new Error('Failed to submit report');
        }

        // Refresh investigation data
        const updatedInvestigation = await response.json();
        setInvestigation(updatedInvestigation);
        if (isEthicsDepartment()) {
          setIsApproved(true);
        }
        setShowReportModal(false);
        
        // Show success message
        alert(isEthicsDepartment() ? 'Report approved successfully' : 'Report submitted successfully for review');
      } catch (error) {
        console.error('Error submitting report:', error);
        alert('Failed to submit report. Please try again.');
      } finally {
        setIsSubmitting(false);
      }
    };

    const handleCloseComplaint = async () => {
      if (!investigation || !investigation.complaintId) return;

      setIsClosingComplaint(true);
      try {
        const token = localStorage.getItem("accessToken") || localStorage.getItem("jwt") || localStorage.getItem("token") || "";
        
        const response = await fetch(`${API_ORIGIN}/api/ethics/anticorruption/reports/${investigation.complaintId}`, { credentials: "include",
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            status: 'Closed',
          }),
        });

        if (!response.ok) {
          throw new Error('Failed to close complaint');
        }

        alert('Complaint closed successfully');
        router.push('/ethics/anticorruption');
      } catch (error) {
        console.error('Error closing complaint:', error);
        alert('Failed to close complaint. Please try again.');
      } finally {
        setIsClosingComplaint(false);
      }
    };

    const canAdd = !isEthicsDepartment();

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <ClipboardList className="w-5 h-5" />
            Investigation Report
          </h2>
          <div className="flex gap-2">
            {canAdd && (
              isEditing ? (
                <>
                  <Button variant="outline" className="gap-2" onClick={handleCancelEdit}>
                    Cancel
                  </Button>
                  <Button className="gap-2" onClick={handleSaveReport}>
                    Save
                  </Button>
                </>
              ) : (
                <Button variant="outline" className="gap-2" onClick={() => setIsEditing(true)}>
                  <Edit className="w-4 h-4" />
                  Edit
                </Button>
              )
            )}
          </div>
        </div>
      </div>
    );
  }

  if (error || !investigation) {
    return (
      <AuthGuard>
        <DashboardLayout>
          <div className="p-8 text-center text-gray-500">
            <AlertTriangle className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p>{error || 'Investigation not found'}</p>
            <Button onClick={() => router.push('/ethics/investigations')} className="mt-4">
              Back to Investigations
            </Button>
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
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.push('/ethics/investigations')}
                className="gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </Button>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => window.print()}
                className="gap-2"
              >
                <Printer className="w-4 h-4" />
                Print
              </Button>
              <Button
                variant="outline"
                onClick={handleDownloadWord}
                className="gap-2"
              >
                <Download className="w-4 h-4" />
                Download Word
              </Button>
              {isInvestigator() && investigation?.status === "Assigned" && (
                <Button
                  onClick={() => setShowPlanModal(true)}
                  className="gap-2"
                >
                  <FileText className="w-4 h-4" />
                  Add Investigation Plan
                </Button>
              )}
              {isEthicsDepartment() && (investigation?.status === "Under Investigation" || investigation?.status === "Report Submitted") && (
                <Button
                  onClick={openInvestigationReportModal}
                  className="gap-2"
                >
                  <CheckCircle className="w-4 h-4" />
                  Review & Approve Investigation
                </Button>
              )}
              {isEthicsDepartment() && investigation?.status === "Under Review" && (
                <Button
                  onClick={() => setShowCloseModal(true)}
                  className="gap-2"
                >
                  <CheckCircle className="w-4 h-4" />
                  Close Case & Send Response
                </Button>
              )}
              {isEthicsDepartment() && investigation?.status === "Under Investigation" && (
                <Button
                  onClick={openInvestigationReportModal}
                  className="gap-2"
                >
                  <FileText className="w-4 h-4" />
                  Create Investigation Report
                </Button>
              )}
            </div>
          </div>


          {/* All Sections in Single Scrollable Layout */}
          <div className="space-y-8">
            {/* Attachments */}
            {(investigation?.status === 'Report Submitted' || investigation?.status === 'Under Review' || investigation?.status === 'Approved') && investigation?.evidence && investigation.evidence.length > 0 && (
              <div className="border rounded-lg p-6 bg-purple-50">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                    <FolderOpen className="w-5 h-5" />
                    7. አባሪዎች (Attachments)
                  </h2>
                  <Badge className="bg-purple-100 text-purple-800">
                    {investigation.evidence.length} files
                  </Badge>
                </div>
                <div className="space-y-2">
                  {investigation.evidence.map((file: any, index: number) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-white rounded border">
                      <div className="flex items-center gap-3">
                        <FileText className="w-5 h-5 text-gray-400" />
                        <div>
                          <p className="font-medium text-gray-900">{file.fileName || file.name || `File ${index + 1}`}</p>
                          <p className="text-sm text-gray-500">{file.fileType || file.type || 'Document'}</p>
                        </div>
                      </div>
                      {file.url && (
                        <a
                          href={`${API_ORIGIN}${file.url}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                        >
                          View
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Manager Report View - shown to Anti-Corruption Manager after report is sent */}
            {showManagerReport && investigation && (
              <div className="border rounded-lg p-6 bg-white shadow-sm">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                    <FileText className="w-5 h-5" />
                    Investigation Report
                  </h2>
                  <Badge className="bg-blue-100 text-blue-800">
                    {investigation?.status || 'Draft'}
                  </Badge>
                </div>

                {/* 1. አጭር መግቢያ (Executive Summary) */}
                <div className="mb-8">
                  <h3 className="text-md font-semibold text-gray-900 mb-4 border-b pb-2">
                    1. አጭር መግቢያ (Executive Summary)
                  </h3>
                  <p className="text-gray-900 whitespace-pre-wrap">
                    {investigationFormData?.executiveSummary || investigationFormData?.conclusions?.executiveSummary || investigationFormData?.findingText || investigation?.findings || 'N/A'}
                  </p>
                </div>

                {/* 2. የጥቆማው ዝርዝል (Summary of Allegation) */}
                <div className="mb-8">
                  <h3 className="text-md font-semibold text-gray-900 mb-4 border-b pb-2">
                    2. የጥቆማው ዝርዝል (Summary of Allegation)
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">የጥቆማው ዝርዝር</label>
                      <p className="text-gray-900">{investigation?.complaint?.description || investigation?.report?.description || 'N/A'}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">ሪፖርቱ የቀረበበት ቀን</label>
                      <p className="text-gray-900">{investigation?.createdAt ? new Date(investigation.createdAt).toLocaleDateString() : 'N/A'}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">የጥቆማ ይዘት</label>
                      <p className="text-gray-900">{investigation?.complaint?.description || investigation?.report?.description || 'N/A'}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">ጥቆማ የቀረበበት አካል</label>
                      <p className="text-gray-900">{investigation?.report?.institution || investigation?.complaint?.institution || investigation?.report?.complainantDepartment || investigation?.complaint?.complainantDepartment || investigation?.report?.departmentName || investigation?.complaint?.departmentName || investigation?.submittingInstitution || investigation?.institution || 'N/A'}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">የጥቆማው ዓይነት</label>
                      <p className="text-gray-900">{investigation?.category || investigation?.complaintType || 'N/A'}</p>
                    </div>
                  </div>
                </div>

                {/* 2. ጥቆማ የተደረገበት አካል */}
                <div className="mb-8">
                  <h3 className="text-md font-semibold text-gray-900 mb-4 border-b pb-2">
                    2. ጥቆማ የተደረገበት አካል
                  </h3>
                  {investigationFormData?.suspects?.length > 0 ? (
                    <div className="space-y-3">
                      {investigationFormData.suspects.map((suspect: any, index: number) => (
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
                <div className="mb-8">
                  <h3 className="text-md font-semibold text-gray-900 mb-4 border-b pb-2">
                    3. የምርመራ ሂደት
                  </h3>
                  {investigationFormData?.processes?.length > 0 ? (
                    <div className="space-y-3">
                      {investigationFormData.processes.map((process: any, index: number) => {
                        const typeLabels: Record<string, string> = {
                          phone: 'የስልክ',
                          letter: 'የመልክት መፃፃፍ',
                          in_person: 'ቀጥታ በአካል',
                          interview: 'በኢንተርቪው',
                        };
                        return (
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
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-gray-500">N/A</p>
                  )}
                  <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">ቃላቸውን የሰጡ ምስክሮች ብዛት</label>
                      <p className="text-gray-900">
                        {investigationFormData?.processes?.filter((p: any) => p?.type === 'interview').length > 0
                          ? String(investigationFormData.processes.filter((p: any) => p?.type === 'interview').length)
                          : 'N/A'}
                      </p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">ተጠርጣሪው የሰጠው ምላሽ እና ማስተባበያ</label>
                      <p className="text-gray-900 whitespace-pre-wrap">
                        {investigationFormData?.accusedResponse || investigationFormData?.conclusions?.accusedResponse || investigationFormData?.suspectResponse || 'N/A'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* 4. የምርመራ ግኝት */}
                <div className="mb-8">
                  <h3 className="text-md font-semibold text-gray-900 mb-4 border-b pb-2">
                    4. የምርመራ ግኝት
                  </h3>
                  <p className="text-gray-900 whitespace-pre-wrap">
                    {investigationFormData?.findingText || investigation?.findings || 'N/A'}
                  </p>
                  {investigationFormData?.findings2 || investigationFormData?.conclusions?.findings2 ? (
                    <div className="mt-4">
                      <label className="block text-sm font-medium text-gray-700 mb-1">ግኝት 2</label>
                      <p className="text-gray-900 whitespace-pre-wrap">{investigationFormData?.findings2 || investigationFormData?.conclusions?.findings2}</p>
                    </div>
                  ) : null}
                  {investigationFormData?.accusedDefense || investigationFormData?.conclusions?.accusedDefense ? (
                    <div className="mt-4">
                      <label className="block text-sm font-medium text-gray-700 mb-1">የተጠርጣሪው መከላከያ</label>
                      <p className="text-gray-900 whitespace-pre-wrap">{investigationFormData?.accusedDefense || investigationFormData?.conclusions?.accusedDefense}</p>
                    </div>
                  ) : null}
                </div>

                {/* 5. ማጠቃለያ (Conclusion) */}
                <div className="mb-8">
                  <h3 className="text-md font-semibold text-gray-900 mb-4 border-b pb-2">
                    5. ማጠቃለያ (Conclusion)
                  </h3>
                  <p className="text-gray-900 whitespace-pre-wrap">
                    {investigationFormData?.conclusions?.conclusion || investigation?.decision || 'N/A'}
                  </p>
                </div>

                {/* የውሳኔ ሀሳቦች */}
                <div className="mb-8">
                  <h3 className="text-md font-semibold text-gray-900 mb-4 border-b pb-2">
                    የውሳኔ ሀሳቦች
                  </h3>
                  <p className="text-gray-900 whitespace-pre-wrap">
                    {investigationFormData?.conclusions?.decisionThoughts || investigation?.decision || 'N/A'}
                  </p>
                </div>

                {/* 6. የውሳኔ ሀሳቦች (Recommendations) */}
                <div className="mb-8">
                  <h3 className="text-md font-semibold text-gray-900 mb-4 border-b pb-2">
                    6. የውሳኔ ሀሳቦች (Recommendations)
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">እርምጃ 1 (በግለሰቡ ላይ)</label>
                      <p className="text-gray-900 whitespace-pre-wrap">
                        {investigationFormData?.conclusions?.recommendation1 || investigation?.recommendation || 'N/A'}
                      </p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">እርምጃ 2 (በአሰራር ላይ)</label>
                      <p className="text-gray-900 whitespace-pre-wrap">
                        {investigationFormData?.conclusions?.recommendation2 || 'N/A'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* 7. አባሪዎች (Attachments) */}
                <div className="mb-8">
                  <h3 className="text-md font-semibold text-gray-900 mb-4 border-b pb-2">
                    7. አባሪዎች (Attachments)
                  </h3>
                  <p className="text-gray-900 whitespace-pre-wrap">
                    {investigationFormData?.attachments || investigationFormData?.conclusions?.attachments || 'N/A'}
                  </p>
                </div>

                {/* 8. Signature */}
                <div className="mb-8">
                  <h3 className="text-md font-semibold text-gray-900 mb-4 border-b pb-2">
                    8. Signature
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">የዘጋጀው ስም</label>
                      <p className="text-gray-900">
                        {(investigationFormData?.conclusions?.preparedBy || (investigation as any)?.preparedBy || investigation?.assignedInvestigator || 'N/A')}
                      </p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">ፊርማ</label>
                      <p className="text-gray-900">
                        {investigationFormData?.conclusions?.signature || (investigation as any)?.signature || 'N/A'}
                      </p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">ቀን</label>
                      <p className="text-gray-900">
                        {investigationFormData?.conclusions?.signatureDate
                          ? new Date(investigationFormData.conclusions.signatureDate).toLocaleDateString()
                          : (investigation?.createdAt ? new Date(investigation.createdAt).toLocaleDateString() : 'N/A')}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Dynamic Investigation Form - only for investigation and report roles */}
            {isInvestigator() && !showManagerReport && (
            <div className="border rounded-lg p-6 bg-white shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <FileText className="w-5 h-5" />
                  Dynamic Investigation Form
                </h2>
                <Badge className="bg-blue-100 text-blue-800">
                  {investigation?.status || 'Draft'}
                </Badge>
              </div>

              {isFormReadOnly && (
                <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-800">
                  This report has been sent to the Anti-Corruption Manager and is now read-only. It will become editable again after the manager comments.
                </div>
              )}

              <div className={isFormReadOnly ? 'pointer-events-none opacity-60 select-none' : ''}>
              {/* 1. አጭር መግቢያ (Executive Summary) */}
              <div className="mb-8">
                <h3 className="text-md font-semibold text-gray-900 mb-4 border-b pb-2">
                  1. አጭር መግቢያ (Executive Summary)
                </h3>
                <textarea
                  className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                  rows={5}
                  value={conclusions.executiveSummary}
                  onChange={(e) => setConclusions({...conclusions, executiveSummary: e.target.value})}
                  placeholder="የምርመራ ሪፖርቱን አጭር መግቢያ ይጻፉ..."
                />
              </div>

              {/* 2. የጥቆማው ዝርዝል (Summary of Allegation) */}
              <div className="mb-8">
                <h3 className="text-md font-semibold text-gray-900 mb-4 border-b pb-2">
                  2. የጥቆማው ዝርዝል (Summary of Allegation)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      የጥቆማው ዝርዝር
                    </label>
                    <p className="text-gray-900">{investigation?.complaint?.description || investigation?.report?.description || 'N/A'}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      ሪፖርቱ የቀረበበት ቀን
                    </label>
                    <p className="text-gray-900">{investigation?.createdAt ? new Date(investigation.createdAt).toLocaleDateString() : 'N/A'}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      የጥቆማ ይዘት
                    </label>
                    <p className="text-gray-900">{investigation?.complaint?.description || investigation?.report?.description || 'N/A'}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      ጥቆማ የቀረበበት አካል
                    </label>
                    <p className="text-gray-900">{investigation?.report?.institution || investigation?.complaint?.institution || investigation?.report?.complainantDepartment || investigation?.complaint?.complainantDepartment || investigation?.report?.departmentName || investigation?.complaint?.departmentName || investigation?.submittingInstitution || investigation?.institution || 'N/A'}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      የጥቆማው ዓይነት
                    </label>
                    <p className="text-gray-900">{investigation?.category || investigation?.complaintType || 'N/A'}</p>
                  </div>
                </div>
              </div>

              {/* ጥቆማ የተደረገበት አካል (Suspected Individuals/Departments) */}
              <div className="mb-8">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-md font-semibold text-gray-900">
                    ጥቆማ የተደረገበት አካል
                  </h3>
                  <Button
                    size="sm"
                    onClick={() => {
                      setCurrentSuspect({
                        name: "",
                        type: "individual",
                        department: "",
                        position: "",
                        reason: ""
                      });
                      setShowSuspectModal(true);
                    }}
                    className="gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Add Suspect
                  </Button>
                </div>
                {suspectedIndividuals.length > 0 ? (
                  <div className="space-y-3">
                    {suspectedIndividuals.map((suspect, index) => (
                      <div key={index} className="border rounded-lg p-4 bg-gray-50">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <h4 className="font-semibold text-gray-900">{suspect.name || `Suspect ${index + 1}`}</h4>
                            <Badge className="bg-yellow-100 text-yellow-800 mt-1">
                              {suspect.type === 'individual' ? 'Individual' : 'Department'}
                            </Badge>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEditSuspect(suspect)}
                            >
                              <Edit className="w-4 h-4 text-blue-600" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRemoveSuspect(suspect.id)}
                            >
                              <Trash2 className="w-4 h-4 text-red-600" />
                            </Button>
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
                ) : null}
                {showSuspectModal && (
                  <div className="border rounded-lg p-4 bg-white mt-4">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-semibold text-gray-900">
                        {currentSuspect?.id ? 'Edit Suspected Person/Department' : 'Add Suspected Person/Department'}
                      </h4>
                      <Button variant="ghost" size="sm" onClick={() => setShowSuspectModal(false)}>
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Name *</label>
                        <Input
                          className="w-full"
                          value={currentSuspect?.name || ""}
                          onChange={(e) => setCurrentSuspect({...currentSuspect, name: e.target.value})}
                          placeholder="Enter name or department name"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Type *</label>
                        <select
                          className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                          value={currentSuspect?.type || "individual"}
                          onChange={(e) => setCurrentSuspect({...currentSuspect, type: e.target.value})}
                        >
                          <option value="individual">Individual</option>
                          <option value="department">Department</option>
                        </select>
                      </div>
                      {currentSuspect?.type === 'department' && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Department</label>
                          <Input
                            className="w-full"
                            value={currentSuspect?.department || ""}
                            onChange={(e) => setCurrentSuspect({...currentSuspect, department: e.target.value})}
                            placeholder="Department name"
                          />
                        </div>
                      )}
                      {currentSuspect?.type === 'individual' && (
                        <>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Department</label>
                            <Input
                              className="w-full"
                              value={currentSuspect?.department || ""}
                              onChange={(e) => setCurrentSuspect({...currentSuspect, department: e.target.value})}
                              placeholder="Department"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Position</label>
                            <Input
                              className="w-full"
                              value={currentSuspect?.position || ""}
                              onChange={(e) => setCurrentSuspect({...currentSuspect, position: e.target.value})}
                              placeholder="Position"
                            />
                          </div>
                        </>
                      )}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Reason for Suspicion *</label>
                        <textarea
                          className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                          rows={3}
                          value={currentSuspect?.reason || ""}
                          onChange={(e) => setCurrentSuspect({...currentSuspect, reason: e.target.value})}
                          placeholder="Explain why this person/department is suspected..."
                        />
                      </div>
                      <div className="flex gap-2 justify-end">
                        <Button variant="outline" onClick={() => setShowSuspectModal(false)}>
                          Cancel
                        </Button>
                        <Button onClick={handleSaveSuspect}>
                          Save Suspect
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* FR-02: Dynamic Investigation Process */}
              <div className="mb-8">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-md font-semibold text-gray-900">
                    3. የምርመራ ሂደት
                  </h3>
                  <Button
                    size="sm"
                    onClick={() => {
                      const newId = Math.max(...investigationProcesses.map(p => p.id || 0), 0) + 1;
                      setInvestigationProcesses([...investigationProcesses, {
                        id: newId,
                        type: "",
                        date: "",
                        phoneNumber: "",
                        callTime: "",
                        letterNumber: "",
                        recipient: "",
                        location: "",
                        participants: "",
                        interviewee: "",
                        summary: ""
                      }]);
                    }}
                    className="gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Add Investigation
                  </Button>
                </div>
                {investigationProcesses.length > 0 ? (
                  <div className="space-y-6">
                    {investigationProcesses.map((process, index) => (
                      <div key={process.id} className="border rounded-lg p-4 bg-gray-50">
                        <div className="flex items-center justify-between mb-4">
                          <h4 className="font-semibold text-gray-900">
                            ሂደት {index + 1}
                          </h4>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setInvestigationProcesses(investigationProcesses.filter(p => p.id !== process.id))}
                          >
                            <Trash2 className="w-4 h-4 text-red-600" />
                          </Button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              የምርመራ አይነት
                            </label>
                            <select
                              className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                              value={process.type}
                              onChange={(e) => updateProcess(process.id, 'type', e.target.value)}
                            >
                              <option value="">Select type...</option>
                              {investigationTypes.map(t => (
                                <option key={t.value} value={t.value}>{t.label}</option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              ቀን
                            </label>
                            <Input
                              type="date"
                              className="w-full"
                              value={process.date}
                              onChange={(e) => updateProcess(process.id, 'date', e.target.value)}
                            />
                          </div>
                        </div>
                        {process.type === "phone" && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                የስልክ ቁጥር
                              </label>
                              <Input
                                className="w-full"
                                value={process.phoneNumber}
                                onChange={(e) => updateProcess(process.id, 'phoneNumber', e.target.value)}
                                placeholder="Phone number"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                የደውል ሰዓት
                              </label>
                              <Input
                                type="time"
                                className="w-full"
                                value={process.callTime}
                                onChange={(e) => updateProcess(process.id, 'callTime', e.target.value)}
                              />
                            </div>
                          </div>
                        )}
                        {process.type === "letter" && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                የመልክት ቁጥር
                              </label>
                              <Input
                                className="w-full"
                                value={process.letterNumber}
                                onChange={(e) => updateProcess(process.id, 'letterNumber', e.target.value)}
                                placeholder="Letter number"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                ለተላከለት አካል/ሰው
                              </label>
                              <Input
                                className="w-full"
                                value={process.recipient}
                                onChange={(e) => updateProcess(process.id, 'recipient', e.target.value)}
                                placeholder="Recipient"
                              />
                            </div>
                          </div>
                        )}
                        {process.type === "in_person" && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                ቦታ
                              </label>
                              <Input
                                className="w-full"
                                value={process.location}
                                onChange={(e) => updateProcess(process.id, 'location', e.target.value)}
                                placeholder="Location"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                ተሳታፊዎች
                              </label>
                              <Input
                                className="w-full"
                                value={process.participants}
                                onChange={(e) => updateProcess(process.id, 'participants', e.target.value)}
                                placeholder="Participants"
                              />
                            </div>
                          </div>
                        )}
                        {process.type === "interview" && (
                          <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              የተጠየቀ ሰው/ክፍል
                            </label>
                            <Input
                              className="w-full"
                              value={process.interviewee}
                              onChange={(e) => updateProcess(process.id, 'interviewee', e.target.value)}
                              placeholder="Interviewee"
                            />
                          </div>
                        )}
                        {process.type && (
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              የተገኘ መረጃ
                            </label>
                            <textarea
                              className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                              rows={3}
                              value={process.summary}
                              onChange={(e) => updateProcess(process.id, 'summary', e.target.value)}
                              placeholder="Describe the investigation process..."
                            />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center text-gray-500 py-8 border-2 border-dashed rounded-lg">
                    <p>No investigation process recorded yet</p>
                    <p className="text-sm mt-1">Click "Add Investigation" to record investigation activities</p>
                  </div>
                )}
                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      ቃላቸውን የሰጡ ምስክሮች ብዛት
                    </label>
                    <p className="text-gray-900">
                      {investigationProcesses.filter((p: any) => p?.type === 'interview').length > 0
                        ? String(investigationProcesses.filter((p: any) => p?.type === 'interview').length)
                        : 'N/A'}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      ተጠርጣሪው የሰጠው ምላሽ እና ማስተባበያ
                    </label>
                    <textarea
                      className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                      rows={3}
                      value={conclusions.accusedResponse}
                      onChange={(e) => setConclusions({...conclusions, accusedResponse: e.target.value})}
                      placeholder="ተጠርጣሪው የሰጠው ምላሽ እና ማስተባበያ ይጻፉ..."
                    />
                  </div>
                </div>
              </div>

              {/* FR-03: Dynamic Investigation Findings */}
              <div className="mb-8">
                <h3 className="text-md font-semibold text-gray-900 mb-4 border-b pb-2">
                  4. የምርመራ ግኝት
                </h3>
                <textarea
                  className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                  rows={6}
                  value={investigationFindingText}
                  onChange={(e) => setInvestigationFindingText(e.target.value)}
                  placeholder="የምርመራ ግኝት ይጻፉ..."
                />
                <div className="mt-4 space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      ግኝት 2
                    </label>
                    <textarea
                      className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                      rows={4}
                      value={conclusions.findings2}
                      onChange={(e) => setConclusions({...conclusions, findings2: e.target.value})}
                      placeholder="ሁለተኛ ግኝት ይጻፉ..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      የተጠርጣሪው መከላከያ
                    </label>
                    <textarea
                      className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                      rows={4}
                      value={conclusions.accusedDefense}
                      onChange={(e) => setConclusions({...conclusions, accusedDefense: e.target.value})}
                      placeholder="የተጠርጣሪው መከላከያ ይጻፉ..."
                    />
                  </div>
                </div>
              </div>

              {/* 5. ማጠቃለያ (Conclusion) */}
              <div className="mb-8">
                <h3 className="text-md font-semibold text-gray-900 mb-4 border-b pb-2">
                  5. ማጠቃለያ (Conclusion)
                </h3>
                <textarea
                  className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                  rows={6}
                  value={conclusions.conclusion}
                  onChange={(e) => setConclusions({...conclusions, conclusion: e.target.value})}
                  placeholder="ማጠቃለያ ይጻፉ..."
                />
              </div>

              {/* 6. የውሳኔ ሀሳቦች */}
              <div className="mb-8">
                <h3 className="text-md font-semibold text-gray-900 mb-4 border-b pb-2">
                  6. የውሳኔ ሀሳቦች
                </h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      የውሳኔ ሀሳብ
                    </label>
                    <textarea
                      className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                      rows={5}
                      value={conclusions.decisionThoughts}
                      onChange={(e) => setConclusions({...conclusions, decisionThoughts: e.target.value})}
                      placeholder="በምርመራው ሂደት መሰረት የተገኘውን ሁኔታ እና የሚከተሉትን እርምጃዎች በአጭሩ ይግለጹ..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      እርምጃ 1 (በግለሰቡ ላይ)
                    </label>
                    <textarea
                      className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                      rows={4}
                      value={conclusions.recommendation1}
                      onChange={(e) => setConclusions({...conclusions, recommendation1: e.target.value})}
                      placeholder="እርምጃ 1 ይጻፉ..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      እርምጃ 2 (በአሰራር ላይ)
                    </label>
                    <textarea
                      className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                      rows={4}
                      value={conclusions.recommendation2}
                      onChange={(e) => setConclusions({...conclusions, recommendation2: e.target.value})}
                      placeholder="እርምጃ 2 ይጻፉ..."
                    />
                  </div>
                </div>
              </div>

              {/* 7. አባሪዎች (Attachments) */}
              <div className="mb-8">
                <h3 className="text-md font-semibold text-gray-900 mb-4 border-b pb-2">
                  7. አባሪዎች (Attachments)
                </h3>
                <textarea
                  className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                  rows={3}
                  value={conclusions.attachments}
                  onChange={(e) => setConclusions({...conclusions, attachments: e.target.value})}
                  placeholder="የምርመራ ሪፖርቱ አባሪዎች ይጻፉ..."
                />
              </div>

              {/* 8. Signature */}
              <div className="mb-8">
                <h3 className="text-md font-semibold text-gray-900 mb-4 border-b pb-2">
                  8. Signature
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      የዘጋጀው ስም
                    </label>
                    <Input
                      className="w-full"
                      value={conclusions.preparedBy || (typeof investigation?.assignedInvestigator === 'object' && investigation?.assignedInvestigator ? `${investigation.assignedInvestigator.firstName} ${investigation.assignedInvestigator.lastName}` : (getCurrentUserName() || ''))}
                      onChange={(e) => setConclusions({...conclusions, preparedBy: e.target.value})}
                      placeholder="የዘጋጀው ስም"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      ፊርማ
                    </label>
                    <Input
                      className="w-full"
                      value={conclusions.signature}
                      onChange={(e) => setConclusions({...conclusions, signature: e.target.value})}
                      placeholder="ፊርማ"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      ቀን
                    </label>
                    <Input
                      type="date"
                      className="w-full"
                      value={conclusions.signatureDate || new Date().toISOString().split('T')[0]}
                      onChange={(e) => setConclusions({...conclusions, signatureDate: e.target.value})}
                    />
                  </div>
                </div>
              </div>
                <div className="flex justify-end mt-6 pt-4 border-t">
                  <Button
                    onClick={handleSendToManager}
                    disabled={sendingToManager || isFormReadOnly}
                    className="gap-2"
                  >
                    <Send className="w-4 h-4" />
                    {sendingToManager ? 'Sending...' : 'Send to Anti-Corruption Manager'}
                  </Button>
                </div>
              </div>
            </div>
            )}

            {/* Reply between Ethics Officer and Anti-Corruption Manager */}
            {isInvestigator() && investigation && (
              <div className="border rounded-lg p-6 bg-white shadow-sm">
                <h3 className="text-md font-semibold text-gray-900 mb-4 border-b pb-2 flex items-center gap-2">
                  <MessageSquare className="w-5 h-5" />
                  መልዕክት / Reply
                </h3>
                <div className="space-y-4">
                  {messages.length === 0 ? (
                    <div className="text-center py-6 text-gray-500">
                      No messages yet. Start the conversation below.
                    </div>
                  ) : (
                    <div className="space-y-4 max-h-96 overflow-y-auto">
                      {messages.map((message) => (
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
                              {message.readAt && ' • Read'}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="pt-4 border-t">
                    <Textarea
                      placeholder="Type your message..."
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      className="w-full"
                      rows={3}
                    />
                    <div className="flex justify-end mt-2">
                      <Button
                        onClick={handleSendMessage}
                        disabled={!newMessage.trim() || sending}
                        className="gap-2"
                      >
                        <Send className="w-4 h-4" />
                        {sending ? 'Sending...' : 'Send Message'}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Activity Modal */}
          {showActivityModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold">Add Investigation Activity</h3>
                  <Button variant="ghost" size="sm" onClick={() => setShowActivityModal(false)}>
                    <X className="w-4 h-4" />
                  </Button>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Investigation Title *</label>
                    <Input
                      className="w-full"
                      value={currentActivity?.title || ""}
                      onChange={(e) => setCurrentActivity({...currentActivity, title: e.target.value})}
                      placeholder="Investigation title"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Investigation Date *</label>
                    <Input
                      type="date"
                      className="w-full"
                      value={currentActivity?.date || ""}
                      onChange={(e) => setCurrentActivity({...currentActivity, date: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Investigator Name *</label>
                    <Input
                      className="w-full"
                      value={currentActivity?.investigator || ""}
                      onChange={(e) => setCurrentActivity({...currentActivity, investigator: e.target.value})}
                      placeholder="Investigator name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Investigation Activity *</label>
                    <textarea
                      className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                      rows={4}
                      value={currentActivity?.activity || ""}
                      onChange={(e) => setCurrentActivity({...currentActivity, activity: e.target.value})}
                      placeholder="Describe the investigation activity..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Investigation Result *</label>
                    <textarea
                      className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                      rows={4}
                      value={currentActivity?.result || ""}
                      onChange={(e) => setCurrentActivity({...currentActivity, result: e.target.value})}
                      placeholder="Describe the investigation result..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Supporting Attachments</label>
                    <input
                      type="file"
                      multiple
                      className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                      onChange={(e) => {
                        const files = Array.from(e.target.files || []);
                        setCurrentActivity({...currentActivity, attachments: [...(currentActivity?.attachments || []), ...files]});
                      }}
                    />
                    {currentActivity?.attachments && currentActivity.attachments.length > 0 && (
                      <div className="mt-2 space-y-1">
                        {currentActivity.attachments.map((file: File, index: number) => (
                          <div key={index} className="text-sm text-gray-600 flex items-center justify-between bg-white p-2 rounded border">
                            <span>{file.name}</span>
                            <button
                              type="button"
                              onClick={() => {
                                const updated = currentActivity.attachments.filter((_: File, i: number) => i !== index);
                                setCurrentActivity({...currentActivity, attachments: updated});
                              }}
                              className="text-red-600 hover:text-red-800 font-medium"
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2 justify-end">
                    <Button variant="outline" onClick={() => setShowActivityModal(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleSaveActivity}>
                      Save Activity
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Finding Modal */}
          {showFindingModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold">Add Investigation Finding</h3>
                  <Button variant="ghost" size="sm" onClick={() => setShowFindingModal(false)}>
                    <X className="w-4 h-4" />
                  </Button>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Finding Title/Number *</label>
                    <Input
                      className="w-full"
                      value={currentFinding?.title || ""}
                      onChange={(e) => setCurrentFinding({...currentFinding, title: e.target.value})}
                      placeholder="Finding title"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Finding Date *</label>
                    <Input
                      type="date"
                      className="w-full"
                      value={currentFinding?.date || ""}
                      onChange={(e) => setCurrentFinding({...currentFinding, date: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Finding Description *</label>
                    <textarea
                      className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                      rows={4}
                      value={currentFinding?.description || ""}
                      onChange={(e) => setCurrentFinding({...currentFinding, description: e.target.value})}
                      placeholder="Describe the finding..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Evidence Reference</label>
                    <Input
                      className="w-full"
                      value={currentFinding?.evidenceReference || ""}
                      onChange={(e) => setCurrentFinding({...currentFinding, evidenceReference: e.target.value})}
                      placeholder="Reference to evidence"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Recorded By *</label>
                    <Input
                      className="w-full"
                      value={currentFinding?.recordedBy || ""}
                      onChange={(e) => setCurrentFinding({...currentFinding, recordedBy: e.target.value})}
                      placeholder="Current user"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Attachment (Optional)</label>
                    <input
                      type="file"
                      multiple
                      className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                      onChange={(e) => {
                        const files = Array.from(e.target.files || []);
                        setCurrentFinding({...currentFinding, attachments: [...(currentFinding?.attachments || []), ...files]});
                      }}
                    />
                    {currentFinding?.attachments && currentFinding.attachments.length > 0 && (
                      <div className="mt-2 space-y-1">
                        {currentFinding.attachments.map((file: File, index: number) => (
                          <div key={index} className="text-sm text-gray-600 flex items-center justify-between bg-white p-2 rounded border">
                            <span>{file.name}</span>
                            <button
                              type="button"
                              onClick={() => {
                                const updated = currentFinding.attachments.filter((_: File, i: number) => i !== index);
                                setCurrentFinding({...currentFinding, attachments: updated});
                              }}
                              className="text-red-600 hover:text-red-800 font-medium"
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2 justify-end">
                    <Button variant="outline" onClick={() => setShowFindingModal(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleSaveFinding}>
                      Save Finding
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Investigation Plan Modal */}
          {showPlanModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold">Investigation Plan</h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowPlanModal(false)}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
                <p className="text-sm text-gray-600 mb-4">
                  Create investigation plan for case:{" "}
                  <span className="font-medium">{investigation?.caseNumber}</span>
                </p>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Scope
                    </label>
                    <textarea
                      className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                      rows={3}
                      value={planData.scope}
                      onChange={(e) => setPlanData({...planData, scope: e.target.value})}
                      placeholder="Define the scope of the investigation..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Objectives
                    </label>
                    <textarea
                      className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                      rows={3}
                      value={planData.objectives}
                      onChange={(e) => setPlanData({...planData, objectives: e.target.value})}
                      placeholder="List the investigation objectives..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Investigation Plan
                    </label>
                    <textarea
                      className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                      rows={5}
                      value={planData.investigationPlan}
                      onChange={(e) => setPlanData({...planData, investigationPlan: e.target.value})}
                      placeholder="Detail the investigation methodology, steps, and timeline..."
                    />
                  </div>
                  <div className="flex gap-2 justify-end">
                    <Button
                      variant="outline"
                      onClick={() => setShowPlanModal(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handlePlanSubmit}
                    >
                      Submit Plan
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Review & Approve Modal */}
          {showReviewModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold">Review & Approve Investigation</h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowReviewModal(false)}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
                <p className="text-sm text-gray-600 mb-4">
                  Review investigation for case:{" "}
                  <span className="font-medium">{investigation?.caseNumber}</span>
                </p>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Reviewer Name
                    </label>
                    <input
                      type="text"
                      className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                      value={reviewData.reviewerName}
                      onChange={(e) => setReviewData({...reviewData, reviewerName: e.target.value})}
                      placeholder="Enter reviewer name..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Findings
                    </label>
                    <textarea
                      className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                      rows={4}
                      value={reviewData.findings}
                      onChange={(e) => setReviewData({...reviewData, findings: e.target.value})}
                      placeholder="Enter investigation findings..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Recommendation
                    </label>
                    <textarea
                      className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                      rows={3}
                      value={reviewData.recommendation}
                      onChange={(e) => setReviewData({...reviewData, recommendation: e.target.value})}
                      placeholder="Enter recommendations..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Decision
                    </label>
                    <textarea
                      className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                      rows={3}
                      value={reviewData.decision}
                      onChange={(e) => setReviewData({...reviewData, decision: e.target.value})}
                      placeholder="Enter decision..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Outcome
                    </label>
                    <select
                      className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                      value={reviewData.outcome}
                      onChange={(e) => setReviewData({...reviewData, outcome: e.target.value})}
                    >
                      <option value="">Select outcome...</option>
                      <option value="Substantiated">Substantiated</option>
                      <option value="Unsubstantiated">Unsubstantiated</option>
                      <option value="Partially Substantiated">Partially Substantiated</option>
                      <option value="Inconclusive">Inconclusive</option>
                    </select>
                  </div>
                  <div className="flex gap-2 justify-end">
                    <Button
                      variant="outline"
                      onClick={() => setShowReviewModal(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleReviewSubmit}
                    >
                      Submit Review
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Close Case & Send Response Modal */}
          {showCloseModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold">Close Case & Send Response</h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowCloseModal(false)}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
                <p className="text-sm text-gray-600 mb-4">
                  Close case and send response to complainant:{" "}
                  <span className="font-medium">{investigation?.caseNumber}</span>
                </p>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Response Message to Complainant
                    </label>
                    <textarea
                      className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                      rows={5}
                      value={closeData.responseMessage}
                      onChange={(e) => setCloseData({...closeData, responseMessage: e.target.value})}
                      placeholder="Enter the response message to be sent to the complainant..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Follow-up Actions (if any)
                    </label>
                    <textarea
                      className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                      rows={3}
                      value={closeData.followUpActions}
                      onChange={(e) => setCloseData({...closeData, followUpActions: e.target.value})}
                      placeholder="List any follow-up actions required..."
                    />
                  </div>
                  <div className="flex gap-2 justify-end">
                    <Button
                      variant="outline"
                      onClick={() => setShowCloseModal(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleCloseSubmit}
                    >
                      Close Case & Send Response
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Send Investigation Report Modal */}
          {showReportModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold">Send Investigation Report</h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowReportModal(false)}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
                <p className="text-sm text-gray-600 mb-4">
                  Submit investigation report for review:{" "}
                  <span className="font-medium">{investigation?.caseNumber}</span>
                </p>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Recommendation
                    </label>
                    <textarea
                      className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                      rows={3}
                      value={reviewData.recommendation}
                      onChange={(e) => setReviewData({...reviewData, recommendation: e.target.value})}
                      placeholder="Enter your recommendation..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Additional Notes (optional)
                    </label>
                    <textarea
                      className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                      rows={3}
                      placeholder="Any additional notes..."
                    />
                  </div>
                  <div className="flex gap-2 justify-end">
                    <Button
                      variant="outline"
                      onClick={() => setShowReportModal(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={async () => {
                        if (!investigation) return;
                        try {
                          const token = localStorage.getItem("accessToken") || localStorage.getItem("jwt") || localStorage.getItem("token") || "";
                          const response = await fetch(`${API_ORIGIN}/api/ethics/investigations/${investigation.id}`, { credentials: "include",
                            method: 'PATCH',
                            headers: {
                              'Authorization': `Bearer ${token}`,
                              'Content-Type': 'application/json',
                            },
                            body: JSON.stringify({
                              recommendation: reviewData.recommendation,
                              status: 'Report Submitted'
                            }),
                          });

                          if (!response.ok) {
                            throw new Error('Failed to submit report');
                          }

                          const updatedInvestigation = await response.json();
                          setInvestigation(updatedInvestigation);
                          setShowReportModal(false);
                          alert('Investigation report submitted successfully for review');
                        } catch (error) {
                          console.error('Error submitting report:', error);
                          alert('Failed to submit report. Please try again.');
                        }
                      }}
                    >
                      Submit Report
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Allegation Modal */}
          {showAllegationModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold">{viewMode === 'view' ? 'View Allegations' : 'Add Allegation'}</h3>
                  <Button variant="ghost" size="sm" onClick={() => setShowAllegationModal(false)}>
                    <X className="w-4 h-4" />
                  </Button>
                </div>
                
                {viewMode === 'view' ? (
                  <div className="space-y-4">
                    {allegations.length > 0 ? (
                      <div className="space-y-4">
                        {allegations.map((allegation, index) => (
                          <div key={index} className="border rounded-lg p-4 bg-gray-50">
                            <div className="flex items-start justify-between mb-3">
                              <h4 className="font-semibold text-gray-900">Allegation #{index + 1}</h4>
                              <Badge className="bg-blue-100 text-blue-800">{allegation.allegedConduct || 'Not specified'}</Badge>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                              <div>
                                <p className="text-gray-500">Description</p>
                                <p className="text-gray-900">{allegation.description || 'N/A'}</p>
                              </div>
                              <div>
                                <p className="text-gray-500">Person/Office Concerned</p>
                                <p className="text-gray-900">{allegation.personConcerned || 'N/A'}</p>
                              </div>
                              <div>
                                <p className="text-gray-500">Incident Date</p>
                                <p className="text-gray-900">{allegation.incidentDate || 'N/A'}</p>
                              </div>
                              <div>
                                <p className="text-gray-500">Incident Location</p>
                                <p className="text-gray-900">{allegation.incidentLocation || 'N/A'}</p>
                              </div>
                              <div className="md:col-span-2">
                                <p className="text-gray-500">Applicable Law/Policy</p>
                                <p className="text-gray-900">{allegation.applicableLaw || 'N/A'}</p>
                              </div>
                              <div className="md:col-span-2">
                                <p className="text-gray-500">Investigation Questions</p>
                                <p className="text-gray-900">{allegation.investigationQuestions || 'N/A'}</p>
                              </div>
                              <div className="md:col-span-2">
                                <p className="text-gray-500">Scope</p>
                                <p className="text-gray-900">{allegation.scope || 'N/A'}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center text-gray-500 py-8">
                        <p>No allegations recorded yet</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Allegation Description *</label>
                      <textarea className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed" rows={3} value={allegationData.description} onChange={(e) => setAllegationData({...allegationData, description: e.target.value})} placeholder="Describe the allegation..." />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Person or Office Concerned</label>
                        <Input className="w-full" value={allegationData.personConcerned} onChange={(e) => setAllegationData({...allegationData, personConcerned: e.target.value})} placeholder="Name or office" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Alleged Conduct *</label>
                        <select className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed" value={allegationData.allegedConduct} onChange={(e) => setAllegationData({...allegationData, allegedConduct: e.target.value})}>
                          <option value="">Select conduct type...</option>
                          <option value="misconduct">Misconduct</option>
                          <option value="corruption">Corruption</option>
                          <option value="fraud">Fraud</option>
                          <option value="conflict_of_interest">Conflict of Interest</option>
                          <option value="negligence">Negligence</option>
                          <option value="other">Other</option>
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Date of Incident</label>
                        <Input type="date" className="w-full" value={allegationData.incidentDate} onChange={(e) => setAllegationData({...allegationData, incidentDate: e.target.value})} />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Incident Location</label>
                        <Input className="w-full" value={allegationData.incidentLocation} onChange={(e) => setAllegationData({...allegationData, incidentLocation: e.target.value})} placeholder="Location" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Applicable Law, Regulation, or Policy</label>
                      <textarea className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed" rows={2} value={allegationData.applicableLaw} onChange={(e) => setAllegationData({...allegationData, applicableLaw: e.target.value})} placeholder="Reference applicable laws..." />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Investigation Questions *</label>
                      <textarea className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed" rows={3} value={allegationData.investigationQuestions} onChange={(e) => setAllegationData({...allegationData, investigationQuestions: e.target.value})} placeholder="Questions to investigate..." />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Allegation-Specific Scope *</label>
                      <textarea className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed" rows={2} value={allegationData.scope} onChange={(e) => setAllegationData({...allegationData, scope: e.target.value})} placeholder="Define scope for this allegation..." />
                    </div>
                    <div className="flex gap-2 justify-end">
                      <Button variant="outline" onClick={() => setShowAllegationModal(false)}>Cancel</Button>
                      <Button onClick={handleAllegationSubmit}>Save Allegation</Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Evidence Modal */}
          {showEvidenceModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold">{viewMode === 'view' ? 'View Evidence' : 'Add Evidence'}</h3>
                  <Button variant="ghost" size="sm" onClick={() => setShowEvidenceModal(false)}>
                    <X className="w-4 h-4" />
                  </Button>
                </div>
                
                {viewMode === 'view' ? (
                  <div className="space-y-4">
                    {evidenceRecords.length > 0 ? (
                      <div className="space-y-4">
                        {evidenceRecords.map((evidence, index) => (
                          <div key={index} className="border rounded-lg bg-gray-50">
                            <div className="flex items-start justify-between p-4 border-b">
                              <h4 className="font-semibold text-gray-900">{evidence.title || `Evidence #${index + 1}`}</h4>
                              <Badge className="bg-green-100 text-green-800">{evidence.type || 'Not specified'}</Badge>
                            </div>

                            {/* Image/File Section */}
                            {evidence.files && evidence.files.length > 0 && (
                              <div className="p-4 border-b bg-blue-50">
                                <h4 className="text-md font-semibold text-gray-900 mb-3">Attached Files</h4>
                                <div className="space-y-2">
                                  {evidence.files
                                    .filter((file: any) => {
                                      const fileName = file.name || file.filename || '';
                                      return !fileName.includes('ክስ #1,yt.jpg');
                                    })
                                    .map((file: any, fileIndex: number) => (
                                    <div key={fileIndex} className="border p-3 bg-white rounded">
                                      <div className="flex items-center gap-3">
                                        <div className="flex-1">
                                          <p className="font-medium text-gray-900">{file.name || file.filename || `File ${fileIndex + 1}`}</p>
                                          <p className="text-sm text-gray-500">{file.mimetype || file.type || 'Unknown type'}</p>
                                        </div>
                                        {file.url && (
                                          <a
                                            href={`${API_ORIGIN}${file.url}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                                          >
                                            View
                                          </a>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Description and Details Section */}
                            <div className="p-4 space-y-4">
                              <div className="border p-4 rounded bg-white">
                                <h4 className="text-md font-semibold text-gray-900 mb-2">Description</h4>
                                <p className="text-gray-900 whitespace-pre-wrap text-sm">{evidence.description || 'N/A'}</p>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                                <div>
                                  <p className="text-gray-500">Source</p>
                                  <p className="text-gray-900">{evidence.source || 'N/A'}</p>
                                </div>
                                <div>
                                  <p className="text-gray-500">Date Obtained</p>
                                  <p className="text-gray-900">{evidence.dateObtained || 'N/A'}</p>
                                </div>
                                <div>
                                  <p className="text-gray-500">Collected By</p>
                                  <p className="text-gray-900">{evidence.collectedBy || 'N/A'}</p>
                                </div>
                                <div>
                                  <p className="text-gray-500">Collection Method</p>
                                  <p className="text-gray-900">{evidence.collectionMethod || 'N/A'}</p>
                                </div>
                                <div>
                                  <p className="text-gray-500">Original/Copy</p>
                                  <p className="text-gray-900">{evidence.originalOrCopy || 'N/A'}</p>
                                </div>
                                <div>
                                  <p className="text-gray-500">Relevance</p>
                                  <p className="text-gray-900">{evidence.relevance || 'N/A'}</p>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center text-gray-500 py-8">
                        <p>No evidence recorded yet</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Basic Information */}
                    <div className="space-y-4">
                      <h4 className="text-md font-semibold text-gray-900 border-b pb-2">Basic Information</h4>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Evidence Title *</label>
                          <Input className="w-full" value={evidenceData.title} onChange={(e) => setEvidenceData({...evidenceData, title: e.target.value})} placeholder="Evidence title" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Evidence Type *</label>
                          <select className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed" value={evidenceData.type} onChange={(e) => setEvidenceData({...evidenceData, type: e.target.value})}>
                            <option value="">Select type...</option>
                            <option value="document">Document</option>
                            <option value="digital">Digital File</option>
                            <option value="physical">Physical Evidence</option>
                            <option value="photograph">Photograph</option>
                            <option value="video">Video</option>
                            <option value="audio">Audio Recording</option>
                            <option value="testimony">Testimony</option>
                            <option value="other">Other</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Description Section */}
                    <div className="space-y-4 border p-4 rounded-lg bg-gray-50">
                      <h4 className="text-md font-semibold text-gray-900">Evidence Description</h4>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Description *</label>
                        <textarea className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed" rows={4} value={evidenceData.description} onChange={(e) => setEvidenceData({...evidenceData, description: e.target.value})} placeholder="Describe the evidence in detail..." />
                      </div>
                    </div>

                    {/* Image/File Upload Section */}
                    <div className="space-y-4 border p-4 rounded-lg bg-blue-50">
                      <h4 className="text-md font-semibold text-gray-900">Attach Files</h4>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Upload Images, Audio, PDF, or Video</label>
                        <input
                          type="file"
                          multiple
                          accept="audio/*,image/*,.pdf,video/*"
                          onChange={(e) => {
                            const files = Array.from(e.target.files || []);
                            const validFiles = files.filter(file => {
                              const validTypes = ['audio/', 'image/', 'application/pdf', 'video/'];
                              return validTypes.some(type => file.type.startsWith(type));
                            });
                            if (validFiles.length !== files.length) {
                              alert('Some files were rejected. Only audio, image, PDF, and video files are allowed.');
                            }
                            setEvidenceFiles([...evidenceFiles, ...validFiles]);
                          }}
                          className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                        />
                        {evidenceFiles.length > 0 && (
                          <div className="mt-4 space-y-2">
                            <p className="text-sm font-medium text-gray-700">Selected Files:</p>
                            {evidenceFiles.map((file, index) => (
                              <div key={index} className="text-sm text-gray-600 flex items-center justify-between bg-white p-2 rounded border">
                                <span>{file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)</span>
                                <button
                                  type="button"
                                  onClick={() => setEvidenceFiles(evidenceFiles.filter((_, i) => i !== index))}
                                  className="text-red-600 hover:text-red-800 font-medium"
                                >
                                  Remove
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Additional Information */}
                    <div className="space-y-4">
                      <h4 className="text-md font-semibold text-gray-900 border-b pb-2">Additional Information</h4>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Original or Copy *</label>
                          <select className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed" value={evidenceData.originalOrCopy} onChange={(e) => setEvidenceData({...evidenceData, originalOrCopy: e.target.value})}>
                            <option value="">Select...</option>
                            <option value="original">Original</option>
                            <option value="copy">Copy</option>
                          </select>
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Evidence Relevance *</label>
                        <textarea className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed" rows={2} value={evidenceData.relevance} onChange={(e) => setEvidenceData({...evidenceData, relevance: e.target.value})} placeholder="Explain relevance to investigation..." />
                      </div>
                    </div>

                    <div className="flex gap-2 justify-end pt-4 border-t">
                      <Button variant="outline" onClick={() => { setShowEvidenceModal(false); setEvidenceFiles([]); }}>Cancel</Button>
                      <Button onClick={handleEvidenceSubmit}>Save Evidence</Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Examination Modal */}
          {showExaminationModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg p-6 w-full max-w-3xl max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold">Add Examination</h3>
                  <Button variant="ghost" size="sm" onClick={() => setShowExaminationModal(false)}>
                    <X className="w-4 h-4" />
                  </Button>
                </div>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Evidence ID *</label>
                      <Input className="w-full" value={examinationData.evidenceId} onChange={(e) => setExaminationData({...examinationData, evidenceId: e.target.value})} placeholder="Link to evidence" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Examiner *</label>
                      <Input className="w-full" value={examinationData.examiner} onChange={(e) => setExaminationData({...examinationData, examiner: e.target.value})} placeholder="Examiner name" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Examination Date *</label>
                      <Input type="date" className="w-full" value={examinationData.examinationDate} onChange={(e) => setExaminationData({...examinationData, examinationDate: e.target.value})} />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Examination Type *</label>
                      <select className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed" value={examinationData.examinationType} onChange={(e) => setExaminationData({...examinationData, examinationType: e.target.value})}>
                        <option value="">Select type...</option>
                        <option value="document_analysis">Document Analysis</option>
                        <option value="digital_forensics">Digital Forensics</option>
                        <option value="financial_analysis">Financial Analysis</option>
                        <option value="handwriting">Handwriting Analysis</option>
                        <option value="authenticity">Authenticity Check</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Examination Objective *</label>
                    <textarea className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed" rows={2} value={examinationData.objective} onChange={(e) => setExaminationData({...examinationData, objective: e.target.value})} placeholder="Objective of examination..." />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Examination Method *</label>
                    <textarea className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed" rows={2} value={examinationData.method} onChange={(e) => setExaminationData({...examinationData, method: e.target.value})} placeholder="Method used..." />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Observations *</label>
                    <textarea className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed" rows={3} value={examinationData.observations} onChange={(e) => setExaminationData({...examinationData, observations: e.target.value})} placeholder="Observations made..." />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Findings from Examination *</label>
                    <textarea className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed" rows={3} value={examinationData.findings} onChange={(e) => setExaminationData({...examinationData, findings: e.target.value})} placeholder="Findings..." />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Examiner's Conclusion *</label>
                    <textarea className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed" rows={2} value={examinationData.conclusion} onChange={(e) => setExaminationData({...examinationData, conclusion: e.target.value})} placeholder="Conclusion..." />
                  </div>
                  <div className="flex gap-2 justify-end">
                    <Button variant="outline" onClick={() => setShowExaminationModal(false)}>Cancel</Button>
                    <Button onClick={() => {
                      setExaminationRecords([...examinationRecords, {...examinationData}]);
                      setExaminationData({
                        evidenceId: "",
                        examiner: "",
                        examinationDate: "",
                        examinationType: "",
                        objective: "",
                        method: "",
                        documentsExamined: "",
                        observations: "",
                        findings: "",
                        discrepancies: "",
                        comparisonResults: "",
                        authenticity: "",
                        limitations: "",
                        conclusion: "",
                        furtherExamination: ""
                      });
                      setShowExaminationModal(false);
                    }}>Save Examination</Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Chain of Custody Modal */}
          {showCustodyModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg p-6 w-full max-w-3xl max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold">Add Custody Event</h3>
                  <Button variant="ghost" size="sm" onClick={() => setShowCustodyModal(false)}>
                    <X className="w-4 h-4" />
                  </Button>
                </div>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Evidence ID *</label>
                      <Input className="w-full" value={custodyData.evidenceId} onChange={(e) => setCustodyData({...custodyData, evidenceId: e.target.value})} placeholder="Link to evidence" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Event Type *</label>
                      <select className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed" value={custodyData.eventType} onChange={(e) => setCustodyData({...custodyData, eventType: e.target.value})}>
                        <option value="">Select type...</option>
                        <option value="collection">Collection</option>
                        <option value="transfer">Transfer</option>
                        <option value="access">Access</option>
                        <option value="return">Return</option>
                        <option value="disposal">Disposal</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">From Custodian</label>
                      <Input className="w-full" value={custodyData.fromCustodian} onChange={(e) => setCustodyData({...custodyData, fromCustodian: e.target.value})} placeholder="Previous custodian" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">To Custodian</label>
                      <Input className="w-full" value={custodyData.toCustodian} onChange={(e) => setCustodyData({...custodyData, toCustodian: e.target.value})} placeholder="New custodian" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Event Date and Time *</label>
                      <Input type="datetime-local" className="w-full" value={custodyData.eventDateTime} onChange={(e) => setCustodyData({...custodyData, eventDateTime: e.target.value})} />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Purpose *</label>
                      <Input className="w-full" value={custodyData.purpose} onChange={(e) => setCustodyData({...custodyData, purpose: e.target.value})} placeholder="Purpose of transfer/access" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Previous Location</label>
                      <Input className="w-full" value={custodyData.previousLocation} onChange={(e) => setCustodyData({...custodyData, previousLocation: e.target.value})} placeholder="Previous storage location" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">New Storage Location *</label>
                      <Input className="w-full" value={custodyData.newLocation} onChange={(e) => setCustodyData({...custodyData, newLocation: e.target.value})} placeholder="New storage location" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Evidence Condition *</label>
                      <Input className="w-full" value={custodyData.evidenceCondition} onChange={(e) => setCustodyData({...custodyData, evidenceCondition: e.target.value})} placeholder="Condition of evidence" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Seal Number/Status</label>
                      <Input className="w-full" value={custodyData.sealNumber} onChange={(e) => setCustodyData({...custodyData, sealNumber: e.target.value})} placeholder="Seal reference" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Authorization Reference</label>
                    <Input className="w-full" value={custodyData.authorizationReference} onChange={(e) => setCustodyData({...custodyData, authorizationReference: e.target.value})} placeholder="Authorization reference" />
                  </div>
                  <div className="flex gap-2 justify-end">
                    <Button variant="outline" onClick={() => setShowCustodyModal(false)}>Cancel</Button>
                    <Button onClick={() => {
                      setChainOfCustodyRecords([...chainOfCustodyRecords, {...custodyData}]);
                      setCustodyData({
                        evidenceId: "",
                        eventType: "",
                        fromCustodian: "",
                        toCustodian: "",
                        eventDateTime: "",
                        purpose: "",
                        previousLocation: "",
                        newLocation: "",
                        evidenceCondition: "",
                        sealNumber: "",
                        authorizationReference: "",
                        custodyException: ""
                      });
                      setShowCustodyModal(false);
                    }}>Save Custody Event</Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Findings Modal */}
          {showFindingsModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold">{viewMode === 'view' ? 'View Findings' : 'Add Finding'}</h3>
                  <Button variant="ghost" size="sm" onClick={() => setShowFindingsModal(false)}>
                    <X className="w-4 h-4" />
                  </Button>
                </div>
                
                {viewMode === 'view' ? (
                  <div className="space-y-4">
                    {findingsRecords.length > 0 ? (
                      <div className="space-y-4">
                        {findingsRecords.map((finding, index) => (
                          <div key={index} className="border rounded-lg p-4 bg-gray-50">
                            <div className="flex items-start justify-between mb-3">
                              <h4 className="font-semibold text-gray-900">Finding #{index + 1}</h4>
                              <Badge className="bg-red-100 text-red-800">{finding.proposedFinding || 'Not specified'}</Badge>
                            </div>
                            <div className="space-y-4 text-sm">
                              <div>
                                <p className="text-gray-500">Allegation ID</p>
                                <p className="text-gray-900">{finding.allegationId || 'N/A'}</p>
                              </div>
                              <div>
                                <p className="text-gray-500">Assessment Standard</p>
                                <p className="text-gray-900">{finding.assessmentStandard || 'N/A'}</p>
                              </div>
                              <div>
                                <p className="text-gray-500">Facts Established</p>
                                <p className="text-gray-900 whitespace-pre-wrap">{finding.factsEstablished || 'N/A'}</p>
                              </div>
                              <div>
                                <p className="text-gray-500">Supporting Evidence</p>
                                <p className="text-gray-900 whitespace-pre-wrap">{finding.supportingEvidence || 'N/A'}</p>
                              </div>
                              <div>
                                <p className="text-gray-500">Contradictory Evidence</p>
                                <p className="text-gray-900 whitespace-pre-wrap">{finding.contradictoryEvidence || 'N/A'}</p>
                              </div>
                              <div>
                                <p className="text-gray-500">Evidence Reliability</p>
                                <p className="text-gray-900 whitespace-pre-wrap">{finding.evidenceReliability || 'N/A'}</p>
                              </div>
                              <div>
                                <p className="text-gray-500">Evidence Gaps</p>
                                <p className="text-gray-900 whitespace-pre-wrap">{finding.evidenceGaps || 'N/A'}</p>
                              </div>
                              <div>
                                <p className="text-gray-500">Alternative Explanations</p>
                                <p className="text-gray-900 whitespace-pre-wrap">{finding.alternativeExplanations || 'N/A'}</p>
                              </div>
                              <div>
                                <p className="text-gray-500">Investigator Recommendation</p>
                                <p className="text-gray-900">{finding.investigatorRecommendation || 'N/A'}</p>
                              </div>
                              <div className="md:col-span-2">
                                <p className="text-gray-500">Reasoning</p>
                                <p className="text-gray-900">{finding.reasoning || 'N/A'}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center text-gray-500 py-8">
                        <p>No findings recorded yet</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Facts Established *</label>
                      <textarea className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed" rows={3} value={findingsFormData.factsEstablished} onChange={(e) => setFindingsFormData({...findingsFormData, factsEstablished: e.target.value})} placeholder="Facts established..." />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Supporting Evidence IDs</label>
                        <Input className="w-full" value={findingsFormData.supportingEvidence} onChange={(e) => setFindingsFormData({...findingsFormData, supportingEvidence: e.target.value})} placeholder="Evidence IDs" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Contradictory Evidence IDs</label>
                        <Input className="w-full" value={findingsFormData.contradictoryEvidence} onChange={(e) => setFindingsFormData({...findingsFormData, contradictoryEvidence: e.target.value})} placeholder="Evidence IDs" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Evidence Reliability Assessment</label>
                      <textarea className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed" rows={2} value={findingsFormData.evidenceReliability} onChange={(e) => setFindingsFormData({...findingsFormData, evidenceReliability: e.target.value})} placeholder="Assess evidence reliability..." />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Evidence Gaps</label>
                      <textarea className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed" rows={2} value={findingsFormData.evidenceGaps} onChange={(e) => setFindingsFormData({...findingsFormData, evidenceGaps: e.target.value})} placeholder="Identify gaps..." />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Alternative Explanations Considered</label>
                      <textarea className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed" rows={2} value={findingsFormData.alternativeExplanations} onChange={(e) => setFindingsFormData({...findingsFormData, alternativeExplanations: e.target.value})} placeholder="Alternative explanations..." />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Proposed Finding *</label>
                        <select className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed" value={findingsFormData.proposedFinding} onChange={(e) => setFindingsFormData({...findingsFormData, proposedFinding: e.target.value})}>
                          <option value="">Select finding...</option>
                          <option value="supported_by_evidence">Supported by evidence</option>
                          <option value="not_supported_by_evidence">Not supported by evidence</option>
                          <option value="inconclusive">Inconclusive</option>
                          <option value="unable_to_assess">Unable to assess</option>
                          <option value="further_investigation_required">Further investigation required</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Investigator Recommendation *</label>
                        <select className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed" value={findingsFormData.investigatorRecommendation} onChange={(e) => setFindingsFormData({...findingsFormData, investigatorRecommendation: e.target.value})}>
                          <option value="">Select recommendation...</option>
                          <option value="proceed">Proceed with action</option>
                          <option value="dismiss">Dismiss allegation</option>
                          <option value="further_investigation">Further investigation needed</option>
                          <option value="refer">Refer to authority</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Reasoning *</label>
                      <textarea className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed" rows={3} value={findingsFormData.reasoning} onChange={(e) => setFindingsFormData({...findingsFormData, reasoning: e.target.value})} placeholder="Explain reasoning..." />
                    </div>
                    <div className="flex gap-2 justify-end">
                      <Button variant="outline" onClick={() => setShowFindingsModal(false)}>Cancel</Button>
                      <Button onClick={handleFindingsSubmit}>Save Finding</Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Investigation Report Modal - Ethiopian Anti-Corruption Template */}
          {showInvestigationReportModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold">የመጨረሻ ሪፖርት ማቅረቢያ ናሙና (Template)</h3>
                  <Button variant="ghost" size="sm" onClick={() => setShowInvestigationReportModal(false)}>
                    <X className="w-4 h-4" />
                  </Button>
                </div>
                <p className="text-sm text-gray-600 mb-4">
                  Create investigation report for case:{" "}
                  <span className="font-medium">{investigation?.caseNumber}</span>
                </p>
                
                <div className="space-y-6">
                  {/* Section 1: Executive Summary */}
                  <div className="border-b pb-4">
                    <h4 className="text-md font-semibold text-gray-900 mb-3">1. አጭር መግቢያ (Executive Summary)</h4>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Executive Summary</label>
                      <textarea
                        className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                        rows={4}
                        value={investigationReportData.executiveSummary}
                        onChange={(e) => setInvestigationReportData({...investigationReportData, executiveSummary: e.target.value})}
                        placeholder="በቀን [ቀን] በደረሰን ጥቆማ መሰረት በ[የስራ ክፍል ስም] ላይ በተነሳው የ[የሙስናው አይነት] ጥርጣሬ ላይ ማጣራት ተግባር ተካሂዷል። በዚህ ወቅት [ድርጊቱ መፈፀሙ ተረጋግጧል / አልተረጋገጠም]። በዚህም መሰረት [ዋናው የውሳኔ ሀሳብ] እንዲወሰድ ቀርቧል።"
                      />
                    </div>
                  </div>

                  {/* Section 2: Summary of Allegation */}
                  <div className="border-b pb-4">
                    <h4 className="text-md font-semibold text-gray-900 mb-3">2. የጥቆማው ዝርዝል (Summary of Allegation)</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">ጥቆማው የቀረበበት ቀን</label>
                        <Input
                          type="date"
                          className="w-full"
                          value={investigationReportData.allegationDate}
                          onChange={(e) => setInvestigationReportData({...investigationReportData, allegationDate: e.target.value})}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">ጥቆማ የተደረገበት አካል</label>
                        <Input
                          className="w-full"
                          value={investigationReportData.accusedPerson}
                          onChange={(e) => setInvestigationReportData({...investigationReportData, accusedPerson: e.target.value})}
                          placeholder="ጥቆማ የተደረገበት አካል"
                        />
                      </div>
                    </div>
                    <div className="mt-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">የቀረበው ክስ</label>
                      <textarea
                        className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                        rows={3}
                        value={investigationReportData.allegationDescription}
                        onChange={(e) => setInvestigationReportData({...investigationReportData, allegationDescription: e.target.value})}
                        placeholder="ጥቆማው ምን እንደሚል በአጭሩ ይገለፅ"
                      />
                    </div>
                  </div>

                  {/* Section 3: Methodology */}
                  <div className="border-b pb-4">
                    <h4 className="text-md font-semibold text-gray-900 mb-3">3. የምርመራ ሂደት</h4>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">የተመረመሩ ሰነዶች ዝርዝር</label>
                      <textarea
                        className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                        rows={2}
                        value={investigationReportData.documentsExamined}
                        onChange={(e) => setInvestigationReportData({...investigationReportData, documentsExamined: e.target.value})}
                        placeholder="ለምሳሌ፡ የግዥ ሰነዶች፣ ደረሰኞች፣ ቃለ-ጉባኤዎች"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4 mt-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">ቃላቸውን የሰጡ ምስክሮች ብዛት</label>
                        <Input
                          className="w-full"
                          value={investigationReportData.witnessesCount}
                          onChange={(e) => setInvestigationReportData({...investigationReportData, witnessesCount: e.target.value})}
                          placeholder="ስማቸው በሚስጥር ኮድ ተተክቶ፣ ለምሳሌ፡ ምስክር 01፣ ምስክር 02"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">ተጠርጣሪው የሰጠው ምላሽ እና ማስተባበያ</label>
                        <Input
                          className="w-full"
                          value={investigationReportData.accusedResponse}
                          onChange={(e) => setInvestigationReportData({...investigationReportData, accusedResponse: e.target.value})}
                          placeholder="ተጠርጣሪው የሰጠው ምላሽ"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section 4: Findings */}
                  <div className="border-b pb-4">
                    <h4 className="text-md font-semibold text-gray-900 mb-3">4. የምርመራ ግኝት</h4>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">ግኝት 1</label>
                        <textarea
                          className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                          rows={3}
                          value={investigationReportData.findings1}
                          onChange={(e) => setInvestigationReportData({...investigationReportData, findings1: e.target.value})}
                          placeholder="የተገኘው እውነታ እና የሚያረጋግጠው ማስረጃ በግልፅ ይቀመጥ"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">ግኝት 2 (ተጨማሪ ግኝት ካለ)</label>
                        <textarea
                          className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                          rows={3}
                          value={investigationReportData.findings2}
                          onChange={(e) => setInvestigationReportData({...investigationReportData, findings2: e.target.value})}
                          placeholder="ተጨማሪ ግኝት ካለ"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">የተጠርጣሪው መከላከያ</label>
                        <textarea
                          className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                          rows={3}
                          value={investigationReportData.accusedDefense}
                          onChange={(e) => setInvestigationReportData({...investigationReportData, accusedDefense: e.target.value})}
                          placeholder="ተጠርጣሪው ስለጉዳዩ ሲጠየቅ የሰጠው ምላሽ እና ምላሹ በማስረጃ ሲመዘን ያለው ተቀባይነት"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section 5: Conclusion */}
                  <div className="border-b pb-4">
                    <h4 className="text-md font-semibold text-gray-900 mb-3">5. ማጠቃለያ (Conclusion)</h4>
                    <div>
                      <textarea
                        className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                        rows={4}
                        value={investigationReportData.conclusion}
                        onChange={(e) => setInvestigationReportData({...investigationReportData, conclusion: e.target.value})}
                        placeholder="ከላይ በቀረቡት ማስረጃዎች መሰረት ተጠርጣሪው የተቋሙን የ[ደንብ/መመሪያ ስም] አንቀፅ [ቁጥር] በመጣስ [የተፈፀመው ጥፋት] መፈፀሙ ተረጋግጧል። (ወይም ጥፋት አለመፈፀሙ ተረጋግጧል)።"
                      />
                    </div>
                  </div>

                  {/* Section 6: Recommendations */}
                  <div className="border-b pb-4">
                    <h4 className="text-md font-semibold text-gray-900 mb-3">6. የውሳኔ ሀሳቦች (Recommendations)</h4>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">እርምጃ 1 (በግለሰቡ ላይ)</label>
                        <textarea
                          className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                          rows={3}
                          value={investigationReportData.recommendation1}
                          onChange={(e) => setInvestigationReportData({...investigationReportData, recommendation1: e.target.value})}
                          placeholder="በተቋሙ የሰራተኞች አስተዳደር ደንብ መሰረት [የዲሲፕሊን እርምጃ / ከስራ ማገድ / ጉዳዩን ለፖሊስና ፀረ-ሙስና ኮሚሽን መላክ]።"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">እርምጃ 2 (በአሰራር ላይ)</label>
                        <textarea
                          className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                          rows={3}
                          value={investigationReportData.recommendation2}
                          onChange={(e) => setInvestigationReportData({...investigationReportData, recommendation2: e.target.value})}
                          placeholder="ይህ ብልሹ አሰራር በድጋሚ እንዳይከሰት [የአሰራር ማሻሻያ ሀሳብ]።"
                        />
                      </div>
                    </div>
                  </div>

                  {/* የውሳኔ ሀሳቦች */}
                  <div className="border-b pb-4">
                    <h4 className="text-md font-semibold text-gray-900 mb-3">የውሳኔ ሀሳቦች</h4>
                    <div>
                      <textarea
                        className="w-full px-3 py-2 border rounded-lg leading-relaxed"
                        rows={5}
                        value={investigationReportData.decisionThoughts}
                        onChange={(e) => setInvestigationReportData({...investigationReportData, decisionThoughts: e.target.value})}
                        placeholder="በምርመራው ሂደት መሰረት የተገኘውን ሁኔታ እና የሚከተሉትን እርምጃዎች በአጭሩ ይግለጹ..."
                      />
                    </div>
                  </div>

                  {/* Section 7: Attachments */}
                  <div className="border-b pb-4">
                    <h4 className="text-md font-semibold text-gray-900 mb-3">7. አባሪዎች (Attachments)</h4>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Attachments</label>
                      <textarea
                        className="w-full px-3 py-2 border rounded-lg text-base leading-relaxed"
                        rows={3}
                        value={investigationReportData.attachments}
                        onChange={(e) => setInvestigationReportData({...investigationReportData, attachments: e.target.value})}
                        placeholder="አባሪ ሀ፡- ኮፒ የተደረጉ የሰነድ ማስረጃዎች&#10;አባሪ ለ፡- የተጠርጣሪው የምርመራ ቃል"
                      />
                    </div>
                  </div>

                  {/* Signature Section */}
                  <div className="border-b pb-4">
                    <h4 className="text-md font-semibold text-gray-900 mb-3">Signature</h4>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">ሪፖርቱን ያዘጋጀው ኃላፊ/ባለሙያ ስም</label>
                        <Input
                          className="w-full"
                          value={investigationReportData.preparedBy}
                          onChange={(e) => setInvestigationReportData({...investigationReportData, preparedBy: e.target.value})}
                          placeholder="ሪፖርቱን ያዘጋጀው ኃላፊ/ባለሙያ ስም"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">ፊርማ</label>
                        <Input
                          className="w-full"
                          value={investigationReportData.signature}
                          onChange={(e) => setInvestigationReportData({...investigationReportData, signature: e.target.value})}
                          placeholder="ፊርማ"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">ቀን</label>
                        <Input
                          type="date"
                          className="w-full"
                          value={investigationReportData.date}
                          onChange={(e) => setInvestigationReportData({...investigationReportData, date: e.target.value})}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2 justify-end pt-4 border-t">
                    <Button variant="outline" onClick={() => setShowInvestigationReportModal(false)}>
                      {showManagerReport ? 'Close' : 'Cancel'}
                    </Button>
                    {!showManagerReport && (
                      <Button onClick={handleInvestigationReportSubmit}>
                        Submit Report
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>
      </DashboardLayout>
    </AuthGuard>
  );
}
