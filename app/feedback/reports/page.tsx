"use client";

import { DashboardLayout } from "@/app/components/dashboard-layout";
import { AuthGuard } from "@/app/components/auth-guard";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { getCurrentUserPrimaryRole, getCurrentUserRoles } from "@/app/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/app/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { API_ORIGIN } from "@/app/lib/api";

type Granularity = "daily" | "weekly" | "monthly" | "yearly";

const GRANULARITIES: { key: Granularity; label: string }[] = [
  { key: "daily", label: "Daily" },
  { key: "weekly", label: "Weekly" },
  { key: "monthly", label: "Monthly" },
  { key: "yearly", label: "Yearly" },
];

function getToken() {
  try {
    return (
      localStorage.getItem("accessToken") ||
      localStorage.getItem("jwt") ||
      localStorage.getItem("token") ||
      ""
    );
  } catch {
    return "";
  }
}

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function startOfWeek(d: Date) {
  const x = startOfDay(d);
  const day = x.getDay();
  const diff = (day + 6) % 7;
  x.setDate(x.getDate() - diff);
  return x;
}

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function startOfYear(d: Date) {
  return new Date(d.getFullYear(), 0, 1);
}

function bucketKey(date: Date, granularity: Granularity): string {
  if (granularity === "daily") {
    return date.toISOString().slice(0, 10);
  }
  if (granularity === "weekly") {
    const d = startOfWeek(date);
    return d.toISOString().slice(0, 10);
  }
  if (granularity === "monthly") {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
  }
  return `${date.getFullYear()}`;
}

function bucketLabel(key: string, granularity: Granularity): string {
  if (granularity === "daily") {
    const d = new Date(key + "T00:00:00");
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  }
  if (granularity === "weekly") {
    const d = new Date(key + "T00:00:00");
    return `Week of ${d.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`;
  }
  if (granularity === "monthly") {
    const [y, m] = key.split("-").map(Number);
    const d = new Date(y, m - 1, 1);
    return d.toLocaleDateString(undefined, { month: "short", year: "numeric" });
  }
  return key;
}

function bucketStart(date: Date, granularity: Granularity): Date {
  if (granularity === "daily") return startOfDay(date);
  if (granularity === "weekly") return startOfWeek(date);
  if (granularity === "monthly") return startOfMonth(date);
  return startOfYear(date);
}

export default function FeedbackComplaintsReportPage() {
  const router = useRouter();
  const [complaints, setComplaints] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [granularity, setGranularity] = useState<Granularity>("monthly");

  const API_BASE = (process.env.NEXT_PUBLIC_API_URL || API_ORIGIN).replace(/\/$/, "");

  useEffect(() => {
    const role = getCurrentUserPrimaryRole();
    const roles = getCurrentUserRoles().map((r) => String(r).toLowerCase());
    const allowed =
      role === "feedback_complaint_manager" ||
      role === "feedback_complaint_officer" ||
      role === "admin" ||
      roles.includes("admin");
    if (!allowed) {
      router.replace("/dashboard");
    }
  }, [router]);

  useEffect(() => {
    async function fetchComplaints() {
      try {
        const token = getToken();
        const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {};
        const res = await fetch(`${API_BASE}/api/feedback/complaints`, { credentials: "include", headers });
        const data = res.ok ? await res.json() : [];
        setComplaints(Array.isArray(data) ? data : []);
      } catch {
        setComplaints([]);
      } finally {
        setLoading(false);
      }
    }
    fetchComplaints();
  }, [API_BASE]);

  const windowSize = useMemo(() => {
    if (granularity === "daily") return 30;
    if (granularity === "weekly") return 12;
    if (granularity === "monthly") return 12;
    return 5;
  }, [granularity]);

  const { categories, rows, categoryTotals, grandTotal } = useMemo(() => {
    const now = new Date();
    const keys: string[] = [];
    const keySet = new Set<string>();

    const cursor = bucketStart(now, granularity);
    for (let i = windowSize - 1; i >= 0; i--) {
      const d = new Date(cursor);
      if (granularity === "daily") d.setDate(d.getDate() - i);
      else if (granularity === "weekly") d.setDate(d.getDate() - i * 7);
      else if (granularity === "monthly") d.setMonth(d.getMonth() - i);
      else d.setFullYear(d.getFullYear() - i);
      const k = bucketKey(d, granularity);
      if (!keySet.has(k)) {
        keySet.add(k);
        keys.push(k);
      }
    }
    keys.sort();

    const catSet = new Set<string>();
    complaints.forEach((c: any) => {
      catSet.add(c.category || "Uncategorized");
    });
    const categories = Array.from(catSet).sort();

    const matrix: Record<string, Record<string, number>> = {};
    keys.forEach((k) => {
      matrix[k] = {};
      categories.forEach((cat) => {
        matrix[k][cat] = 0;
      });
    });

    complaints.forEach((c: any) => {
      const raw = c.createdAt || c.submittedAt;
      if (!raw) return;
      const date = new Date(raw);
      if (isNaN(date.getTime())) return;
      const k = bucketKey(date, granularity);
      if (!matrix[k]) return;
      const cat = c.category || "Uncategorized";
      matrix[k][cat] = (matrix[k][cat] || 0) + 1;
    });

    const rows = keys.map((k) => {
      const row: any = { period: bucketLabel(k, granularity), key: k };
      let total = 0;
      categories.forEach((cat) => {
        const v = matrix[k][cat] || 0;
        row[cat] = v;
        total += v;
      });
      row.total = total;
      return row;
    });

    const categoryTotals: Record<string, number> = {};
    categories.forEach((cat) => {
      categoryTotals[cat] = rows.reduce((sum, r) => sum + (r[cat] || 0), 0);
    });
    const grandTotal = rows.reduce((sum, r) => sum + r.total, 0);

    return { categories, rows, categoryTotals, grandTotal };
  }, [complaints, granularity, windowSize]);

  const chartData = useMemo(() => {
    return categories.map((cat) => ({ name: cat, value: categoryTotals[cat] || 0 }));
  }, [categories, categoryTotals]);

  return (
    <AuthGuard>
      <DashboardLayout>
        <div className="space-y-6">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Feedback & Complaints Report</h1>
              <p className="text-gray-600 mt-1">Complaint activity by category</p>
            </div>
            <div className="flex items-center gap-2">
              {GRANULARITIES.map((g) => (
                <button
                  key={g.key}
                  onClick={() => setGranularity(g.key)}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    granularity === g.key
                      ? "bg-blue-600 text-white"
                      : "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50"
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-1">
              <CardHeader>
                <CardTitle className="text-base">Complaints by Category</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} layout="vertical" margin={{ left: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" allowDecimals={false} />
                      <YAxis type="category" dataKey="name" width={120} />
                      <Tooltip />
                      <Bar dataKey="value" fill="#6366f1" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-base">
                  {GRANULARITIES.find((g) => g.key === granularity)?.label} Breakdown
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-2 pr-4 font-semibold text-gray-700 sticky left-0 bg-white">Period</th>
                        {categories.map((cat) => (
                          <th key={cat} className="text-right py-2 px-2 font-semibold text-gray-700 whitespace-nowrap">
                            {cat}
                          </th>
                        ))}
                        <th className="text-right py-2 pl-2 font-semibold text-gray-900 whitespace-nowrap">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        <tr>
                          <td colSpan={categories.length + 2} className="py-6 text-center text-gray-500">
                            Loading
                          </td>
                        </tr>
                      ) : rows.length === 0 ? (
                        <tr>
                          <td colSpan={categories.length + 2} className="py-6 text-center text-gray-500">
                            No complaints found.
                          </td>
                        </tr>
                      ) : (
                        rows.map((r) => (
                          <tr key={r.key} className="border-b border-gray-100 hover:bg-gray-50">
                            <td className="py-2 pr-4 font-medium text-gray-800 sticky left-0 bg-white whitespace-nowrap">
                              {r.period}
                            </td>
                            {categories.map((cat) => (
                              <td key={cat} className="text-right py-2 px-2 text-gray-700">
                                {r[cat] || 0}
                              </td>
                            ))}
                            <td className="text-right py-2 pl-2 font-semibold text-gray-900">
                              {r.total}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                    {!loading && rows.length > 0 && (
                      <tfoot>
                        <tr className="border-t-2 border-gray-300 bg-gray-50">
                          <td className="py-2 pr-4 font-semibold text-gray-900 sticky left-0 bg-gray-50">
                            Total ({grandTotal})
                          </td>
                          {categories.map((cat) => (
                            <td key={cat} className="text-right py-2 px-2 font-semibold text-gray-900">
                              {categoryTotals[cat] || 0}
                            </td>
                          ))}
                          <td className="text-right py-2 pl-2 font-bold text-gray-900">
                            {grandTotal}
                          </td>
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </DashboardLayout>
    </AuthGuard>
  );
}
