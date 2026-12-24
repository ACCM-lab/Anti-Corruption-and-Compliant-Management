"use client";

import { DashboardLayout } from "@/app/components/dashboard-layout";
import { AuthGuard } from "@/app/components/auth-guard";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getCurrentUserPrimaryRole } from "@/app/lib/auth";
import { Card, CardContent } from "@/app/components/ui/card";
import { Button } from "@/app/components/ui/button";
import { ArrowLeft, CheckCircle, FileText, Gavel } from "lucide-react";
import { API_ORIGIN } from "@/app/lib/api";

export default function OrgHeadEthicsPage() {
  const router = useRouter();
  const [closedReports, setClosedReports] = useState<any[]>([]);
  const [submittedInvestigations, setSubmittedInvestigations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [decisionTexts, setDecisionTexts] = useState<Record<string, string>>({});
  const [decisionLoading, setDecisionLoading] = useState<string | null>(null);

  const handleFinalDecision = async (investigationId: string, action: 'approve' | 'reject') => {
    setDecisionLoading(investigationId);
    try {
      const token = getToken();
      const newStatus = action === 'approve' ? 'Approved' : 'Returned for Further Investigation';
      const response = await fetch(`${API_BASE}/api/ethics/investigations/${investigationId}`, {
        method: 'PATCH',
        credentials: "include",
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: newStatus,
          decision: decisionTexts[investigationId] || undefined,
        }),
      });
      if (!response.ok) {
        throw new Error('Failed to submit final decision');
      }
      setSubmittedInvestigations(prev => prev.filter(inv => inv.id !== investigationId));
      setDecisionTexts(prev => { const next = { ...prev }; delete next[investigationId]; return next; });
    } catch (error) {
      console.error('Error submitting final decision:', error);
      alert('Failed to submit final decision. Please try again.');
    } finally {
      setDecisionLoading(null);
    }
  };

  function getToken() {
    try {
      return (
        localStorage.getItem("accessToken") ||
        localStorage.getItem("jwt") ||
        localStorage.getItem("token")
      );
    } catch (error) {
      return null;
    }
  }

  const API_BASE = (process.env.NEXT_PUBLIC_API_URL || API_ORIGIN).replace(/\/$/, "");

  useEffect(() => {
    const role = getCurrentUserPrimaryRole();
    // Allow access to orghead role
    if (role !== "orghead" && role !== "admin") {
      router.replace("/dashboard/OrgHead");
    }
  }, [router]);

  useEffect(() => {
    const abortController = new AbortController();

    async function fetchClosedReports() {
      try {
        const token = getToken();
        if (!token) {
          console.error('No token available');
          setLoading(false);
          return;
        }
        
        const headers: HeadersInit = {
          Authorization: `Bearer ${token}`
        };

        // Fetch ethics reports
        const reportsRes = await fetch(`${API_BASE}/api/ethics/anticorruption/reports`, { credentials: "include", 
          headers,
          signal: abortController.signal
        });
        if (reportsRes.status === 401) {
          console.error('Unauthorized: Token may be expired');
          setLoading(false);
          return;
        }
        const reportsData = reportsRes.ok ? await reportsRes.json() : [];
        const reportsArray = Array.isArray(reportsData) ? reportsData : (reportsData.reports || []);
        
        console.log('=== ETHICS REPORTS DEBUG ===');
        console.log('Raw reports response:', reportsData);
        console.log('Reports array length:', reportsArray.length);
        console.log('All reports:', reportsArray.map((r: any) => ({ 
          id: r.id,
          reportNumber: r.reportNumber, 
          status: r.status 
        })));
        
        // Filter for closed/resolved reports
        const closedData = reportsArray.filter((r: any) => 
          r.status === 'Resolved' || r.status === 'Closed'
        );
        
        console.log('Closed/Resolved reports:', closedData.map((r: any) => ({ 
          reportNumber: r.reportNumber, 
          status: r.status 
        })));
        console.log('Closed/Resolved count:', closedData.length);
        console.log('=== END ETHICS DEBUG ===');
        
        setClosedReports(closedData);

        // Fetch submitted investigation reports
        const invRes = await fetch(`${API_BASE}/api/ethics/investigations?bypassUserFilter=true`, { credentials: "include",
          headers,
          signal: abortController.signal
        });
        if (invRes.ok) {
          const invData = await invRes.json();
          const invArray = Array.isArray(invData) ? invData : (invData.investigations || invData.data || []);
          const submittedStatuses = [
            'Report Submitted', 'Under Review', 'Returned for Further Investigation',
            'Pending Decision', 'Referred', 'Closed', 'Reopened', 'Approved'
          ];
          const submitted = invArray.filter((inv: any) => submittedStatuses.includes(inv.status));
          setSubmittedInvestigations(submitted);
        }
      } catch (error) {
        if (error instanceof Error && error.name !== 'AbortError') {
          console.error('Failed to fetch closed reports:', error);
        }
      } finally {
        setLoading(false);
      }
    }

    fetchClosedReports();

    return () => {
      abortController.abort();
    };
  }, []);

  return (
    <AuthGuard>
      <DashboardLayout>
        <div className="p-6">
          <Button variant="ghost" onClick={() => router.push("/dashboard/OrgHead")} className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>

          {/* Pending Final Decision */}
          {submittedInvestigations.filter(inv => inv.status === 'Pending Decision').length > 0 && (
            <div className="bg-white rounded-xl shadow-sm border p-6 mb-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Gavel className="w-5 h-5" />
                Pending Final Decision
              </h2>
              <div className="space-y-4">
                {submittedInvestigations.filter(inv => inv.status === 'Pending Decision').map((inv) => (
                  <div key={inv.id} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <p className="font-semibold text-gray-900">{inv.caseNumber || inv.id}</p>
                        <p className="text-sm text-gray-500">{inv.category || ''}</p>
                      </div>
                      <span className="inline-block px-2 py-1 text-xs font-medium rounded-full bg-purple-100 text-purple-800">
                        {inv.status}
                      </span>
                    </div>
                    <textarea
                      className="w-full px-3 py-2 border rounded-lg text-sm leading-relaxed mb-3"
                      rows={3}
                      value={decisionTexts[inv.id] || ''}
                      onChange={(e) => setDecisionTexts(prev => ({ ...prev, [inv.id]: e.target.value }))}
                      placeholder="Enter final decision..."
                    />
                    <div className="flex gap-2 justify-end">
                      <Button
                        variant="outline"
                        className="text-red-600 border-red-300 hover:bg-red-50"
                        onClick={() => handleFinalDecision(inv.id, 'reject')}
                        disabled={decisionLoading === inv.id}
                      >
                        {decisionLoading === inv.id ? 'Processing...' : 'Reject'}
                      </Button>
                      <Button
                        className="bg-green-600 hover:bg-green-700"
                        onClick={() => handleFinalDecision(inv.id, 'approve')}
                        disabled={decisionLoading === inv.id}
                      >
                        {decisionLoading === inv.id ? 'Processing...' : 'Approve'}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Submitted Investigation Reports */}
          <div className="bg-white rounded-xl shadow-sm border p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Submitted Investigation Reports</h2>
            {submittedInvestigations.length === 0 ? (
              <div className="p-8 text-center">
                <FileText className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-600">No investigation reports have been submitted yet.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {submittedInvestigations.map((inv) => (
                  <Card
                    key={inv.id}
                    className="cursor-pointer hover:shadow-lg transition-shadow"
                    onClick={() => router.push(`/ethics/investigations/${inv.id}`)}
                  >
                    <CardContent className="p-6 text-center">
                      <p className="text-lg font-semibold text-blue-600">
                        {inv.caseNumber || inv.id}
                      </p>
                      <p className="text-sm text-gray-500 mt-1">{inv.category || ''}</p>
                      <span className="inline-block mt-2 px-2 py-1 text-xs font-medium rounded-full bg-yellow-100 text-yellow-800">
                        {inv.status}
                      </span>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

          {/* Closed Reports Grid */}
          <div className="bg-white rounded-xl shadow-sm border p-6">
            {loading ? (
              <div className="text-center py-12">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                <p className="mt-4 text-gray-600">Loading approved reports...</p>
              </div>
            ) : closedReports.length === 0 ? (
              <div className="p-12 text-center">
                <CheckCircle className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">No approved reports found</h3>
                <p className="text-gray-600">No ethics reports have been approved yet.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {closedReports.map((report) => (
                  <Card
                    key={report.id}
                    className="cursor-pointer hover:shadow-lg transition-shadow"
                    onClick={() => router.push(`/ethics/complaints/${report.id}`)}
                  >
                    <CardContent className="p-6 text-center">
                      <p className="text-lg font-semibold text-green-600">
                        {report.reportNumber || report.id}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </DashboardLayout>
    </AuthGuard>
  );
}
