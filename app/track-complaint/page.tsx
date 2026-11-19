"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { API_ORIGIN } from "@/app/lib/api";

export const dynamic = 'force-dynamic';

function TrackComplaintContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [trackingType, setTrackingType] = useState<'feedback' | 'anticorruption'>('anticorruption');
  const [trackingId, setTrackingId] = useState("");
  const [feedbackTrackingId, setFeedbackTrackingId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [complaint, setComplaint] = useState<any>(null);
  const [feedback, setFeedback] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);
  const [showDecisionModal, setShowDecisionModal] = useState(false);
  const [orgheadDecisionData, setOrgHeadDecisionData] = useState<any>(null);

  // Check for pre-filled tracking info from URL or sessionStorage
  useEffect(() => {
    if (typeof window !== "undefined") {
      const urlTrackingId = searchParams.get('trackingId');
      const storedTrackingId = sessionStorage.getItem('trackingId');
      
      const trackingIdToUse = urlTrackingId || storedTrackingId;
      
      if (trackingIdToUse) {
        setTrackingId(trackingIdToUse);
        // Automatically track the complaint
        handleAutoTrack(trackingIdToUse);
      }
    }
  }, [searchParams]);

  const handleAutoTrack = async (id: string) => {
    setLoading(true);
    setError("");
    setComplaint(null);
    setMessages([]);

    try {
      const res = await fetch(`${API_ORIGIN}/api/ethics/anticorruption/reports/track`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trackingId: id.trim(),
        }),
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(errorText || "Failed to track complaint");
      }

      const data = await res.json();
      setComplaint(data);
      // Load messages for this complaint
      loadMessages(data.id);
      // Clear sessionStorage after successful tracking
      sessionStorage.removeItem('trackingId');
    } catch (err: any) {
      setError(err.message || "Failed to track complaint");
    } finally {
      setLoading(false);
    }
  };

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setComplaint(null);
    setMessages([]);

    try {
      const res = await fetch(`${API_ORIGIN}/api/ethics/anticorruption/reports/track`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trackingId: trackingId.trim(),
        }),
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(errorText || "Failed to track complaint");
      }

      const data = await res.json();
      setComplaint(data);
      // Load messages for this complaint
      loadMessages(data.id);
      // Redirect to detail page
      router.push(`/guest-complaint/${trackingId.trim()}`);
    } catch (err: any) {
      setError(err.message || "Failed to track complaint");
    } finally {
      setLoading(false);
    }
  };

  const handleTrackFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setFeedback(null);
    setMessages([]);

    try {
      const res = await fetch(`${API_ORIGIN}/api/feedback/complaints/track`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trackingId: feedbackTrackingId.trim(),
        }),
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(errorText || "Failed to track feedback");
      }

      const data = await res.json();
      setFeedback(data);
      // Load messages for this feedback
      loadFeedbackMessages(data.id);
    } catch (err: any) {
      setError(err.message || "Failed to track feedback");
    } finally {
      setLoading(false);
    }
  };

  const loadFeedbackMessages = async (feedbackId: string) => {
    try {
      const res = await fetch(`${API_ORIGIN}/api/feedback/complaints/track/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trackingId: feedbackTrackingId.trim() }),
      });
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || data || []);
      }
    } catch (err) {
      console.error('Error loading messages:', err);
    }
  };

  const loadMessages = async (complaintId: string) => {
    try {
      const res = await fetch(`${API_ORIGIN}/api/ethics/anticorruption/reports/track/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trackingId: trackingId.trim() }),
      });
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || data || []);
      }
    } catch (err) {
      console.error('Error loading messages:', err);
    }
  };

  const loadOrgHeadDecision = async (petitionId: string) => {
    try {
      const res = await fetch(`${API_ORIGIN}/api/feedback/petitions/${petitionId}/orghead-decision`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      });
      if (res.ok) {
        const data = await res.json();
        setOrgHeadDecisionData(data);
        setShowDecisionModal(true);
      } else {
        alert('No orghead decision found for this petition');
      }
    } catch (err) {
      console.error('Error loading orghead decision:', err);
      alert('Failed to load orghead decision');
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    const isComplaint = !!complaint;
    const isFeedback = !!feedback;
    if (!isComplaint && !isFeedback) return;

    setSendingMessage(true);
    try {
      let res;
      let trackingIdToUse = '';
      
      if (isComplaint) {
        trackingIdToUse = trackingId.trim();
        res = await fetch(`${API_ORIGIN}/api/ethics/anticorruption/reports/track/messages/send`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            trackingId: trackingIdToUse,
            message: newMessage,
          }),
        });
      } else if (isFeedback) {
        trackingIdToUse = feedbackTrackingId.trim();
        res = await fetch(`${API_ORIGIN}/api/feedback/complaints/track/messages/send`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            trackingId: trackingIdToUse,
            message: newMessage,
          }),
        });
      }

      if (res && res.ok) {
        const data = await res.json();
        setMessages([...messages, data]);
        setNewMessage("");
        // Reload messages to get the full message with sender details
        if (isComplaint) {
          loadMessages(complaint.id);
        } else if (isFeedback) {
          loadFeedbackMessages(feedback.id);
        }
      } else if (res) {
        const errorText = await res.text();
        throw new Error(errorText || 'Failed to send message');
      }
    } catch (err: any) {
      console.error('Error sending message:', err);
      alert(err.message || 'Failed to send message. Please try again.');
    } finally {
      setSendingMessage(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
      }}
    >
      <div
        style={{
          background: "#fff",
          borderRadius: 16,
          boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
          maxWidth: 600,
          width: "100%",
          padding: "clamp(20px, 6vw, 40px)",
        }}
      >
        <button
          onClick={() => router.back()}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            background: "none",
            border: "none",
            cursor: "pointer",
            color: "#64748b",
            fontSize: 14,
            marginBottom: 24,
            padding: 0,
          }}
        >
          <ArrowLeft size={16} />
          Back
        </button>

        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div
            style={{
              width: 80,
              height: 80,
              borderRadius: 999,
              margin: "0 auto 16px",
              background: "linear-gradient(135deg,#667eea,#764ba2)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#fff",
              boxShadow: "0 10px 30px rgba(102,126,234,0.35)",
            }}
          >
            <span style={{ fontSize: 36 }}>🔍</span>
          </div>
          <div style={{ fontSize: "clamp(22px, 6vw, 28px)", fontWeight: 800, color: "#0f172a", marginBottom: 8 }}>
            Track Your Complaint
          </div>
          <div style={{ fontSize: 14, color: "#64748b" }}>
            Enter your tracking ID to check progress
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 24 }}>
          {/* Anti-Corruption Tracking Section */}
          <div style={{ padding: 20, borderRadius: 12, background: "#f8fafc", border: "2px solid #e5e7eb" }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#0f172a", marginBottom: 16, textAlign: "center" }}>
              ጥቆማዎን ይከታተሉ
            </div>
            {error && !feedback && (
              <div
                style={{
                  padding: 12,
                  borderRadius: 8,
                  background: "#fef2f2",
                  border: "1px solid #fecaca",
                  color: "#b91c1c",
                  fontSize: 13,
                  textAlign: "center",
                  marginBottom: 16,
                }}
              >
                {error}
              </div>
            )}
            {!complaint ? (
              <form onSubmit={handleTrack} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div>
                  <label
                    style={{ display: "block", fontSize: 13, color: "#475569", marginBottom: 6, fontWeight: 600 }}
                  >
                    Tracking ID
                  </label>
                  <input
                    type="text"
                    value={trackingId}
                    onChange={(e) => setTrackingId(e.target.value)}
                    required
                    placeholder="e.g., FCSC-2026-A8K7M2Q9"
                    style={{
                      width: "100%",
                      padding: "12px 16px",
                      borderRadius: 8,
                      border: "2px solid #e5e7eb",
                      background: "#f8fafc",
                      fontSize: 14,
                      fontFamily: "monospace",
                      transition: "all 0.2s",
                    }}
                    onFocus={(e) => {
                      e.currentTarget.style.borderColor = "#667eea";
                      e.currentTarget.style.background = "#fff";
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.borderColor = "#e5e7eb";
                      e.currentTarget.style.background = "#f8fafc";
                    }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    width: "100%",
                    padding: "14px",
                    borderRadius: 8,
                    border: "none",
                    background: loading ? "#a3a3a3" : "linear-gradient(135deg,#667eea,#764ba2)",
                    color: "#fff",
                    fontWeight: 800,
                    fontSize: 16,
                    cursor: loading ? "not-allowed" : "pointer",
                    boxShadow: "0 10px 25px rgba(102,126,234,0.35)",
                    transition: "all 0.2s",
                  }}
                >
                  {loading ? "Tracking..." : "Track Complaint"}
                </button>
              </form>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div
                  style={{
                    padding: 20,
                    borderRadius: 12,
                    background: "#f8fafc",
                    border: "2px solid #e5e7eb",
                  }}
                >
                  <div style={{ fontSize: 12, color: "#64748b", marginBottom: 4, fontWeight: 600 }}>
                    TRACKING ID
                  </div>
                  <div
                    style={{
                      fontSize: 18,
                      fontWeight: 800,
                      color: "#0f172a",
                      fontFamily: "monospace",
                      letterSpacing: 1,
                    }}
                  >
                    {complaint.trackingId}
                  </div>
                </div>

                <div
                  style={{
                    padding: 20,
                    borderRadius: 12,
                    background: "#f8fafc",
                    border: "2px solid #e5e7eb",
                  }}
                >
                  <div style={{ fontSize: 12, color: "#64748b", marginBottom: 4, fontWeight: 600 }}>
                    REFERENCE NUMBER
                  </div>
                  <div
                    style={{
                      fontSize: 18,
                      fontWeight: 800,
                      color: "#0f172a",
                      fontFamily: "monospace",
                      letterSpacing: 1,
                    }}
                  >
                    {complaint.referenceNumber}
                  </div>
                </div>

                <div
                  style={{
                    padding: 20,
                    borderRadius: 12,
                    background: "#f8fafc",
                    border: "2px solid #e5e7eb",
                  }}
                >
                  <div style={{ fontSize: 12, color: "#64748b", marginBottom: 4, fontWeight: 600 }}>
                    STATUS
                  </div>
                  <div
                    style={{
                      fontSize: 18,
                      fontWeight: 800,
                      color: getStatusColor(complaint.status),
                      padding: "4px 12px",
                      borderRadius: 6,
                      background: getStatusBackground(complaint.status),
                      display: "inline-block",
                    }}
                  >
                    {complaint.status}
                  </div>
                </div>

                <div
                  style={{
                    padding: 20,
                    borderRadius: 12,
                    background: "#f8fafc",
                    border: "2px solid #e5e7eb",
                  }}
                >
                  <div style={{ fontSize: 12, color: "#64748b", marginBottom: 8, fontWeight: 600 }}>
                    COMPLAINT DETAILS
                  </div>
                  <div style={{ fontSize: 14, color: "#475569", marginBottom: 4 }}>
                    <strong>Category:</strong> {complaint.category}
                  </div>
                  <div style={{ fontSize: 14, color: "#475569", marginBottom: 4 }}>
                    <strong>Subject:</strong> {complaint.subject}
                  </div>
                  <div style={{ fontSize: 14, color: "#475569", marginBottom: 4 }}>
                    <strong>Priority:</strong> {complaint.priority}
                  </div>
                  {complaint.incidentDate && (
                    <div style={{ fontSize: 14, color: "#475569", marginBottom: 4 }}>
                      <strong>Incident Date:</strong> {new Date(complaint.incidentDate).toLocaleDateString()}
                    </div>
                  )}
                  {complaint.incidentLocation && (
                    <div style={{ fontSize: 14, color: "#475569", marginBottom: 4 }}>
                      <strong>Incident Location:</strong> {complaint.incidentLocation}
                    </div>
                  )}
                  <div style={{ fontSize: 14, color: "#475569", marginBottom: 4 }}>
                    <strong>Submitted:</strong> {new Date(complaint.submittedAt).toLocaleDateString()}
                  </div>
                </div>

                <div
                  style={{
                    padding: 20,
                    borderRadius: 12,
                    background: "#f8fafc",
                    border: "2px solid #e5e7eb",
                  }}
                >
                  <div style={{ fontSize: 12, color: "#64748b", marginBottom: 8, fontWeight: 600 }}>
                    DESCRIPTION
                  </div>
                  <div style={{ fontSize: 14, color: "#475569", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
                    {complaint.description}
                  </div>
                </div>

                <div
                  style={{
                    padding: 20,
                    borderRadius: 12,
                    background: "#f8fafc",
                    border: "2px solid #e5e7eb",
                  }}
                >
                  <div style={{ fontSize: 12, color: "#64748b", marginBottom: 8, fontWeight: 600 }}>
                    COMPLAINANT INFORMATION
                  </div>
                  {complaint.complainantName && (
                    <div style={{ fontSize: 14, color: "#475569", marginBottom: 4 }}>
                      <strong>Name:</strong> {complaint.complainantName}
                    </div>
                  )}
                  {complaint.complainantEmail && (
                    <div style={{ fontSize: 14, color: "#475569", marginBottom: 4 }}>
                      <strong>Email:</strong> {complaint.complainantEmail}
                    </div>
                  )}
                  {complaint.complainantPhone && (
                    <div style={{ fontSize: 14, color: "#475569", marginBottom: 4 }}>
                      <strong>Phone:</strong> {complaint.complainantPhone}
                    </div>
                  )}
                </div>

                <div
                  style={{
                    padding: 20,
                    borderRadius: 12,
                    background: "#f8fafc",
                    border: "2px solid #e5e7eb",
                  }}
                >
                  <div style={{ fontSize: 12, color: "#64748b", marginBottom: 8, fontWeight: 600 }}>
                    PROGRESS TIMELINE
                  </div>
                  <div style={{ fontSize: 14, color: "#475569" }}>
                    {complaint.status === "Submitted" && (
                      <div>Your complaint has been received and is pending review.</div>
                    )}
                    {complaint.status === "Registered" && (
                      <div>Your complaint has been registered and assigned for investigation.</div>
                    )}
                    {complaint.status === "Under Investigation" && (
                      <div>Your complaint is currently under investigation.</div>
                    )}
                    {complaint.status === "Closed" && (
                      <div>Your complaint has been closed.</div>
                    )}
                    {complaint.screenedAt && (
                      <div style={{ marginTop: 8, fontSize: 12, color: "#64748b" }}>
                        Screened on: {new Date(complaint.screenedAt).toLocaleDateString()}
                      </div>
                    )}
                    {complaint.registeredAt && (
                      <div style={{ marginTop: 8, fontSize: 12, color: "#64748b" }}>
                        Registered on: {new Date(complaint.registeredAt).toLocaleDateString()}
                      </div>
                    )}
                    {complaint.closedAt && (
                      <div style={{ marginTop: 8, fontSize: 12, color: "#64748b" }}>
                        Closed on: {new Date(complaint.closedAt).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                </div>

                {/* Petition - Final Decision Section */}
                {complaint.petitionId && (
                  <div
                    style={{
                      padding: 20,
                      borderRadius: 12,
                      background: "#dbeafe",
                      border: "2px solid #3b82f6",
                    }}
                  >
                    <div style={{ fontSize: 12, color: "#1e40af", marginBottom: 12, fontWeight: 600 }}>
                      PETITION - FINAL DECISION
                    </div>
                    <button
                      onClick={() => loadOrgHeadDecision(complaint.petitionId)}
                      style={{
                        width: "100%",
                        padding: "12px 20px",
                        borderRadius: 8,
                        border: "none",
                        background: "linear-gradient(135deg,#3b82f6,#2563eb)",
                        color: "#fff",
                        fontWeight: 600,
                        fontSize: 14,
                        cursor: "pointer",
                      }}
                    >
                      View OrgHead Final Decision Details
                    </button>
                  </div>
                )}

                {/* Messages Section */}
                <div
                  style={{
                    padding: 20,
                    borderRadius: 12,
                    background: "#f8fafc",
                    border: "2px solid #e5e7eb",
                  }}
                >
                  <div style={{ fontSize: 12, color: "#64748b", marginBottom: 12, fontWeight: 600 }}>
                    MESSAGES
                  </div>
                  
                  {/* Messages Display */}
                  <div style={{ maxHeight: 300, overflowY: "auto", marginBottom: 16 }}>
                    {messages.length === 0 ? (
                      <div style={{ fontSize: 14, color: "#94a3b8", textAlign: "center", padding: 20 }}>
                        No messages yet
                      </div>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                        {messages.map((msg, index) => (
                          <div
                            key={index}
                            style={{
                              padding: 12,
                              borderRadius: 8,
                              background: msg.senderType === "complainant" ? "#dbeafe" : "#f1f5f9",
                              alignSelf: msg.senderType === "complainant" ? "flex-end" : "flex-start",
                              maxWidth: "80%",
                              marginLeft: msg.senderType === "complainant" ? "auto" : 0,
                            }}
                          >
                            <div style={{ fontSize: 12, color: "#64748b", marginBottom: 4, fontWeight: 600 }}>
                              {msg.senderType === "complainant" ? "You" : "Ethics Officer"}
                            </div>
                            <div style={{ fontSize: 14, color: "#334155", lineHeight: 1.5 }}>
                              {msg.message}
                            </div>
                            <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 4 }}>
                              {new Date(msg.createdAt).toLocaleString()}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Send Message Form */}
                  <form onSubmit={handleSendMessage} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <textarea
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      placeholder="Type your message here..."
                      rows={3}
                      style={{
                        width: "100%",
                        padding: 12,
                        borderRadius: 8,
                        border: "2px solid #e5e7eb",
                        background: "#fff",
                        fontSize: 14,
                        fontFamily: "inherit",
                        resize: "vertical",
                      }}
                    />
                    <button
                      type="submit"
                      disabled={sendingMessage || !newMessage.trim()}
                      style={{
                        padding: "10px 20px",
                        borderRadius: 8,
                        border: "none",
                        background: sendingMessage || !newMessage.trim() ? "#a3a3a3" : "linear-gradient(135deg,#667eea,#764ba2)",
                        color: "#fff",
                        fontWeight: 600,
                        fontSize: 14,
                        cursor: sendingMessage || !newMessage.trim() ? "not-allowed" : "pointer",
                        alignSelf: "flex-end",
                      }}
                    >
                      {sendingMessage ? "Sending..." : "Send Message"}
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>

          {/* Feedback Tracking Section */}
          <div style={{ padding: 20, borderRadius: 12, background: "#f8fafc", border: "2px solid #e5e7eb" }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#0f172a", marginBottom: 16, textAlign: "center" }}>
              Track Feedback
            </div>
            {error && !complaint && (
              <div
                style={{
                  padding: 12,
                  borderRadius: 8,
                  background: "#fef2f2",
                  border: "1px solid #fecaca",
                  color: "#b91c1c",
                  fontSize: 13,
                  textAlign: "center",
                  marginBottom: 16,
                }}
              >
                {error}
              </div>
            )}
            {!feedback ? (
              <form onSubmit={handleTrackFeedback} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div>
                  <label
                    style={{ display: "block", fontSize: 13, color: "#475569", marginBottom: 6, fontWeight: 600 }}
                  >
                    Tracking ID
                  </label>
                  <input
                    type="text"
                    value={feedbackTrackingId}
                    onChange={(e) => setFeedbackTrackingId(e.target.value)}
                    required
                    placeholder="Enter feedback tracking ID"
                    style={{
                      width: "100%",
                      padding: "12px 16px",
                      borderRadius: 8,
                      border: "2px solid #e5e7eb",
                      background: "#f8fafc",
                      fontSize: 14,
                      fontFamily: "monospace",
                      transition: "all 0.2s",
                    }}
                    onFocus={(e) => {
                      e.currentTarget.style.borderColor = "#667eea";
                      e.currentTarget.style.background = "#fff";
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.borderColor = "#e5e7eb";
                      e.currentTarget.style.background = "#f8fafc";
                    }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    width: "100%",
                    padding: "14px",
                    borderRadius: 8,
                    border: "none",
                    background: loading ? "#a3a3a3" : "linear-gradient(135deg,#667eea,#764ba2)",
                    color: "#fff",
                    fontWeight: 800,
                    fontSize: 16,
                    cursor: loading ? "not-allowed" : "pointer",
                    boxShadow: "0 10px 25px rgba(102,126,234,0.35)",
                    transition: "all 0.2s",
                  }}
                >
                  {loading ? "Tracking..." : "Track Feedback"}
                </button>
              </form>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div
                  style={{
                    padding: 20,
                    borderRadius: 12,
                    background: "#f8fafc",
                    border: "2px solid #e5e7eb",
                  }}
                >
                  <div style={{ fontSize: 12, color: "#64748b", marginBottom: 4, fontWeight: 600 }}>
                    TRACKING ID
                  </div>
                  <div
                    style={{
                      fontSize: 18,
                      fontWeight: 800,
                      color: "#0f172a",
                      fontFamily: "monospace",
                      letterSpacing: 1,
                    }}
                  >
                    {feedback.trackingId}
                  </div>
                </div>

                <div
                  style={{
                    padding: 20,
                    borderRadius: 12,
                    background: "#f8fafc",
                    border: "2px solid #e5e7eb",
                  }}
                >
                  <div style={{ fontSize: 12, color: "#64748b", marginBottom: 4, fontWeight: 600 }}>
                    STATUS
                  </div>
                  <div
                    style={{
                      fontSize: 18,
                      fontWeight: 800,
                      color: getStatusColor(feedback.status),
                      padding: "4px 12px",
                      borderRadius: 6,
                      background: getStatusBackground(feedback.status),
                      display: "inline-block",
                    }}
                  >
                    {feedback.status}
                  </div>
                </div>

                <div
                  style={{
                    padding: 20,
                    borderRadius: 12,
                    background: "#f8fafc",
                    border: "2px solid #e5e7eb",
                  }}
                >
                  <div style={{ fontSize: 12, color: "#64748b", marginBottom: 8, fontWeight: 600 }}>
                    FEEDBACK DETAILS
                  </div>
                  <div style={{ fontSize: 14, color: "#475569", marginBottom: 4 }}>
                    <strong>Category:</strong> {feedback.category}
                  </div>
                  <div style={{ fontSize: 14, color: "#475569", marginBottom: 4 }}>
                    <strong>Subject:</strong> {feedback.subject}
                  </div>
                  <div style={{ fontSize: 14, color: "#475569", marginBottom: 4 }}>
                    <strong>Priority:</strong> {feedback.priority}
                  </div>
                  <div style={{ fontSize: 14, color: "#475569", marginBottom: 4 }}>
                    <strong>Submitted:</strong> {new Date(feedback.createdAt).toLocaleDateString()}
                  </div>
                </div>

                <div
                  style={{
                    padding: 20,
                    borderRadius: 12,
                    background: "#f8fafc",
                    border: "2px solid #e5e7eb",
                  }}
                >
                  <div style={{ fontSize: 12, color: "#64748b", marginBottom: 8, fontWeight: 600 }}>
                    DESCRIPTION
                  </div>
                  <div style={{ fontSize: 14, color: "#475569", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
                    {feedback.description}
                  </div>
                </div>

                {feedback.response && (
                  <div
                    style={{
                      padding: 20,
                      borderRadius: 12,
                      background: "#f8fafc",
                      border: "2px solid #e5e7eb",
                    }}
                  >
                    <div style={{ fontSize: 12, color: "#64748b", marginBottom: 8, fontWeight: 600 }}>
                      RESPONSE
                    </div>
                    <div style={{ fontSize: 14, color: "#475569", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
                      {feedback.response}
                    </div>
                  </div>
                )}

                {/* Messages Section */}
                <div
                  style={{
                    padding: 20,
                    borderRadius: 12,
                    background: "#f8fafc",
                    border: "2px solid #e5e7eb",
                  }}
                >
                  <div style={{ fontSize: 12, color: "#64748b", marginBottom: 12, fontWeight: 600 }}>
                    MESSAGES
                  </div>
                  
                  {/* Messages Display */}
                  <div style={{ maxHeight: 300, overflowY: "auto", marginBottom: 16 }}>
                    {messages.length === 0 ? (
                      <div style={{ fontSize: 14, color: "#94a3b8", textAlign: "center", padding: 20 }}>
                        No messages yet
                      </div>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                        {messages.map((msg, index) => (
                          <div
                            key={index}
                            style={{
                              padding: 12,
                              borderRadius: 8,
                              background: msg.senderType === "COMPLAINANT" ? "#dbeafe" : "#f1f5f9",
                              alignSelf: msg.senderType === "COMPLAINANT" ? "flex-end" : "flex-start",
                              maxWidth: "80%",
                              marginLeft: msg.senderType === "COMPLAINANT" ? "auto" : 0,
                            }}
                          >
                            <div style={{ fontSize: 12, color: "#64748b", marginBottom: 4, fontWeight: 600 }}>
                              {msg.senderType === "COMPLAINANT" ? "You" : msg.senderRole}
                            </div>
                            <div style={{ fontSize: 14, color: "#334155", lineHeight: 1.5 }}>
                              {msg.message}
                            </div>
                            <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 4 }}>
                              {new Date(msg.createdAt).toLocaleString()}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Send Message Form */}
                  <form onSubmit={handleSendMessage} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <textarea
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      placeholder="Type your message here..."
                      rows={3}
                      style={{
                        width: "100%",
                        padding: 12,
                        borderRadius: 8,
                        border: "2px solid #e5e7eb",
                        background: "#fff",
                        fontSize: 14,
                        fontFamily: "inherit",
                        resize: "vertical",
                      }}
                    />
                    <button
                      type="submit"
                      disabled={sendingMessage || !newMessage.trim()}
                      style={{
                        padding: "10px 20px",
                        borderRadius: 8,
                        border: "none",
                        background: sendingMessage || !newMessage.trim() ? "#a3a3a3" : "linear-gradient(135deg,#667eea,#764ba2)",
                        color: "#fff",
                        fontWeight: 600,
                        fontSize: 14,
                        cursor: sendingMessage || !newMessage.trim() ? "not-allowed" : "pointer",
                        alignSelf: "flex-end",
                      }}
                    >
                      {sendingMessage ? "Sending..." : "Send Message"}
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* OrgHead Decision Modal */}
        {showDecisionModal && orgheadDecisionData && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "rgba(0,0,0,0.5)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 1000,
              padding: 20,
            }}
          >
            <div
              style={{
                background: "#fff",
                borderRadius: 16,
                maxWidth: 800,
                width: "100%",
                maxHeight: "90vh",
                overflowY: "auto",
                padding: "clamp(16px, 5vw, 32px)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 24 }}>
                <h2 style={{ fontSize: "clamp(18px, 5vw, 20px)", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                  Petition - Final Decision Details
                </h2>
                <button
                  onClick={() => setShowDecisionModal(false)}
                  style={{
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: "#64748b",
                    fontSize: 24,
                    padding: 0,
                  }}
                >
                  ×
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div
                  style={{
                    padding: 20,
                    borderRadius: 12,
                    background: "#eff6ff",
                    border: "2px solid #3b82f6",
                  }}
                >
                  <div style={{ fontSize: 14, color: "#1e40af", marginBottom: 16, fontWeight: 700 }}>
                    ORGHEAD FINAL DECISION
                  </div>

                  {orgheadDecisionData.orgheadDecision?.petitionSubject && (
                    <div style={{ marginBottom: 8 }}>
                      <strong>Petition Subject:</strong> {orgheadDecisionData.orgheadDecision.petitionSubject}
                    </div>
                  )}
                  {orgheadDecisionData.orgheadDecision?.petitionerName && (
                    <div style={{ marginBottom: 8 }}>
                      <strong>Petitioner Name:</strong> {orgheadDecisionData.orgheadDecision.petitionerName}
                    </div>
                  )}

                  <div style={{ fontSize: 14, color: "#1e40af", marginTop: 16, marginBottom: 8, fontWeight: 600 }}>
                    Investigation Summary:
                  </div>
                  {orgheadDecisionData.orgheadDecision?.summaryOfFindings && (
                    <div style={{ marginBottom: 4 }}>
                      • Summary of Findings: {orgheadDecisionData.orgheadDecision.summaryOfFindings}
                    </div>
                  )}
                  {orgheadDecisionData.orgheadDecision?.evidenceReviewed && (
                    <div style={{ marginBottom: 4 }}>
                      • Evidence Reviewed: {orgheadDecisionData.orgheadDecision.evidenceReviewed}
                    </div>
                  )}
                  {orgheadDecisionData.orgheadDecision?.investigatorRecommendation && (
                    <div style={{ marginBottom: 4 }}>
                      • Investigator Recommendation: {orgheadDecisionData.orgheadDecision.investigatorRecommendation}
                    </div>
                  )}

                  <div style={{ fontSize: 14, color: "#1e40af", marginTop: 16, marginBottom: 8, fontWeight: 600 }}>
                    OrgHead's Decision:
                  </div>
                  {orgheadDecisionData.orgheadDecision?.orgheadObservations && (
                    <div style={{ marginBottom: 4 }}>
                      • OrgHead's Observations: {orgheadDecisionData.orgheadDecision.orgheadObservations}
                    </div>
                  )}
                  {orgheadDecisionData.orgheadDecision?.legalPolicyBasis && (
                    <div style={{ marginBottom: 4 }}>
                      • Legal/Policy Basis: {orgheadDecisionData.orgheadDecision.legalPolicyBasis}
                    </div>
                  )}

                  <div style={{ fontSize: 14, color: "#1e40af", marginTop: 16, marginBottom: 8, fontWeight: 600 }}>
                    Decision Details:
                  </div>
                  <ul style={{ margin: 0, paddingLeft: 20 }}>
                    <li>Decision Type: {orgheadDecisionData.orgheadDecision?.decisionType || 'N/A'}</li>
                    <li>Disciplinary Action: {orgheadDecisionData.orgheadDecision?.disciplinaryAction || 'N/A'}</li>
                    <li>Responsible Department: {orgheadDecisionData.orgheadDecision?.responsibleDepartment || 'N/A'}</li>
                    <li>Implementation Deadline: {orgheadDecisionData.orgheadDecision?.implementationDeadline || 'N/A'}</li>
                  </ul>

                  {orgheadDecisionData.orgheadDecision?.finalDecisionSummary && (
                    <div style={{ marginTop: 16, marginBottom: 8 }}>
                      <strong>Final Decision Summary:</strong> {orgheadDecisionData.orgheadDecision.finalDecisionSummary}
                    </div>
                  )}

                  {orgheadDecisionData.orgheadDecision?.orgheadName && (
                    <div style={{ marginBottom: 8 }}>
                      <strong>OrgHead:</strong> {orgheadDecisionData.orgheadDecision.orgheadName}
                    </div>
                  )}
                  {orgheadDecisionData.orgheadDecision?.decisionDate && (
                    <div style={{ marginBottom: 8 }}>
                      <strong>Decision Date:</strong> {orgheadDecisionData.orgheadDecision.decisionDate}
                    </div>
                  )}

                  <div style={{ marginTop: 16, marginBottom: 8 }}>
                    <strong>Final Petition Status:</strong> {orgheadDecisionData.orgheadDecision?.finalPetitionStatus || 'Closed'}
                  </div>

                  {orgheadDecisionData.orgheadDecision?.closureRemarks && (
                    <div style={{ marginTop: 16 }}>
                      <strong>Closure Remarks:</strong> {orgheadDecisionData.orgheadDecision.closureRemarks}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function TrackComplaintPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <TrackComplaintContent />
    </Suspense>
  );
}

function getStatusColor(status: string): string {
  switch (status) {
    case "Submitted":
      return "#f59e0b";
    case "Registered":
      return "#3b82f6";
    case "Under Investigation":
      return "#8b5cf6";
    case "Closed":
      return "#10b981";
    default:
      return "#64748b";
  }
}

function getStatusBackground(status: string): string {
  switch (status) {
    case "Submitted":
      return "#fef3c7";
    case "Registered":
      return "#dbeafe";
    case "Under Investigation":
      return "#ede9fe";
    case "Closed":
      return "#d1fae5";
    default:
      return "#f1f5f9";
  }
}
