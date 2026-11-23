"use client";

import { DashboardLayout } from "@/app/components/dashboard-layout";
import { AuthGuard } from "@/app/components/auth-guard";
import { useState, useEffect } from "react";
import { FileText, Download, Eye, Plus, Search, Filter, Heart, MessageSquare, Share2, X, Send, Trash2 } from "lucide-react";
import { Button } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/app/components/ui/select";
import { useSecretCodeCheck } from "@/app/hooks/use-secret-code-check";
import { readToken, getCurrentUserRoles } from "@/app/lib/auth";
import { useRouter } from "next/navigation";
import { API_ORIGIN } from "@/app/lib/api";

interface Policy {
  id: string;
  documentNumber: string;
  title: string;
  policyType: string;
  version: string;
  effectiveDate: string;
  status: string;
  description: string;
  filePath?: string;
  likeCount?: number;
  commentCount?: number;
  shareCount?: number;
}

interface PolicyComment {
  id: string;
  content: string;
  createdAt: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
}

export default function PoliciesPage() {
  const router = useRouter();
  
  // Check secret code status
  useSecretCodeCheck('/ethics/policies');
  
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [loading, setLoading] = useState(true);
  const [userRoles, setUserRoles] = useState<string[]>([]);
  const [likedPolicies, setLikedPolicies] = useState<Set<string>>(new Set());
  const [commentsModal, setCommentsModal] = useState<{ policyId: string; policyTitle: string } | null>(null);
  const [comments, setComments] = useState<PolicyComment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [loadingComments, setLoadingComments] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    const fetchPolicies = async () => {
      try {
        const token = readToken();
        const response = await fetch(`${API_ORIGIN}/api/ethics/anticorruption/policies`, { credentials: "include",
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });
        if (!response.ok) {
          throw new Error('Failed to fetch policies');
        }
        const data = await response.json();
        setPolicies(data);
      } catch (error) {
        console.error('Error fetching policies:', error);
        setPolicies([]);
      } finally {
        setLoading(false);
      }
    };

    // Get user roles
    const roles = getCurrentUserRoles();
    setUserRoles(roles);

    // Get current user ID
    try {
      const token = readToken();
      if (token) {
        const payload = JSON.parse(atob(token.split('.')[1]));
        setCurrentUserId(payload.sub || payload.id);
      }
    } catch (e) {
      console.error('Error decoding token:', e);
    }

    fetchPolicies();
  }, []);

  const isEthicsUser = () => {
    return userRoles.some(role => role === 'ethics_anti_corruption');
  };

  const filteredPolicies = policies.filter((policy) => {
    const matchesSearch = policy.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         policy.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterCategory === "all" || policy.policyType === filterCategory;
    return matchesSearch && matchesFilter;
  });

  const categories = ["all", ...new Set(policies.map((p) => p.policyType))];

  const handleDownload = async (policy: Policy) => {
    if (!policy.filePath) {
      alert('No file attached to this policy');
      return;
    }

    try {
      const token = readToken();
      const response = await fetch(`${API_ORIGIN}/api/ethics/anticorruption/policies/${policy.id}/download`, { credentials: "include",
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to download file');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = policy.filePath.split('/').pop() || 'policy.pdf';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Error downloading file:', error);
      alert('Failed to download file');
    }
  };

  const handleLike = async (policy: Policy) => {
    try {
      const token = readToken();
      const response = await fetch(`${API_ORIGIN}/api/ethics/anticorruption/policies/${policy.id}/like`, {
        method: 'POST',
        credentials: "include",
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) throw new Error('Failed to like policy');

      const result = await response.json();
      setPolicies(prev => prev.map(p =>
        p.id === policy.id ? { ...p, likeCount: result.likeCount } : p
      ));

      setLikedPolicies(prev => {
        const next = new Set(prev);
        if (result.liked) {
          next.add(policy.id);
        } else {
          next.delete(policy.id);
        }
        return next;
      });
    } catch (error) {
      console.error('Error liking policy:', error);
      alert('Failed to like policy');
    }
  };

  const handleShare = async (policy: Policy) => {
    try {
      const token = readToken();
      const response = await fetch(`${API_ORIGIN}/api/ethics/anticorruption/policies/${policy.id}/share`, {
        method: 'POST',
        credentials: "include",
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) throw new Error('Failed to share policy');

      const result = await response.json();
      setPolicies(prev => prev.map(p =>
        p.id === policy.id ? { ...p, shareCount: result.shareCount } : p
      ));

      // Copy link to clipboard
      const url = `${window.location.origin}/ethics/policies`;
      await navigator.clipboard.writeText(url);
      alert('Policy link copied to clipboard!');
    } catch (error) {
      console.error('Error sharing policy:', error);
      alert('Failed to share policy');
    }
  };

  const openComments = async (policy: Policy) => {
    setCommentsModal({ policyId: policy.id, policyTitle: policy.title });
    setLoadingComments(true);
    setNewComment("");
    try {
      const token = readToken();
      const response = await fetch(`${API_ORIGIN}/api/ethics/anticorruption/policies/${policy.id}/comments`, {
        credentials: "include",
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (!response.ok) throw new Error('Failed to fetch comments');
      const data = await response.json();
      setComments(data);
    } catch (error) {
      console.error('Error fetching comments:', error);
      setComments([]);
    } finally {
      setLoadingComments(false);
    }
  };

  const closeComments = () => {
    setCommentsModal(null);
    setComments([]);
    setNewComment("");
  };

  const handleAddComment = async () => {
    if (!commentsModal || !newComment.trim()) return;
    setSubmittingComment(true);
    try {
      const token = readToken();
      const response = await fetch(`${API_ORIGIN}/api/ethics/anticorruption/policies/${commentsModal.policyId}/comments`, {
        method: 'POST',
        credentials: "include",
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ content: newComment.trim() }),
      });

      if (!response.ok) throw new Error('Failed to add comment');

      const comment = await response.json();
      setComments(prev => [comment, ...prev]);
      setNewComment("");

      // Update comment count
      setPolicies(prev => prev.map(p =>
        p.id === commentsModal.policyId ? { ...p, commentCount: (p.commentCount || 0) + 1 } : p
      ));
    } catch (error) {
      console.error('Error adding comment:', error);
      alert('Failed to add comment');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!commentsModal) return;
    try {
      const token = readToken();
      const response = await fetch(`${API_ORIGIN}/api/ethics/anticorruption/policies/comments/${commentId}`, {
        method: 'DELETE',
        credentials: "include",
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error('Failed to delete comment');

      setComments(prev => prev.filter(c => c.id !== commentId));

      // Update comment count
      setPolicies(prev => prev.map(p =>
        p.id === commentsModal.policyId ? { ...p, commentCount: Math.max(0, (p.commentCount || 1) - 1) } : p
      ));
    } catch (error) {
      console.error('Error deleting comment:', error);
      alert('Failed to delete comment');
    }
  };

  const handleView = async (policy: Policy) => {
    if (!policy.filePath) {
      alert('No file attached to this policy');
      return;
    }

    try {
      const token = readToken();
      const response = await fetch(`${API_ORIGIN}/api/ethics/anticorruption/policies/${policy.id}/download`, { credentials: "include",
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to view file');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      window.open(url, '_blank');
    } catch (error) {
      console.error('Error viewing file:', error);
      alert('Failed to view file');
    }
  };

  return (
    <AuthGuard>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Ethics and Policies</h1>
              <p className="text-gray-600 mt-1">View and manage ethics-related policies and documents</p>
            </div>
            {isEthicsUser() && (
              <Button onClick={() => router.push("/ethics/policies/new")} className="gap-2">
                <Plus className="w-4 h-4" />
                Add New Policy
              </Button>
            )}
          </div>

          {/* Search and Filter */}
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search policies..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="px-4 py-2 border rounded-lg bg-white"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === "all" ? "All Categories" : cat}
                </option>
              ))}
            </select>
          </div>

          {/* Policies Table */}
          <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
            {loading ? (
              <div className="p-8 text-center text-gray-500">Loading policies...</div>
            ) : filteredPolicies.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <FileText className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p>No policies found</p>
              </div>
            ) : (
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Policy Title</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Category</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Version</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Effective Date</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Status</th>
                    <th className="px-6 py-3 text-right text-xs font-semibold text-gray-600 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredPolicies.map((policy) => (
                    <tr key={policy.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div>
                          <div className="font-medium text-gray-900">{policy.title}</div>
                          <div className="text-sm text-gray-500 mt-1">{policy.description}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">{policy.policyType}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{policy.version}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{policy.effectiveDate}</td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          {policy.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm" className="gap-1" onClick={() => handleLike(policy)} title="Like">
                            <Heart className={`w-4 h-4 ${likedPolicies.has(policy.id) ? 'fill-red-500 text-red-500' : 'text-gray-400'}`} />
                            <span className="text-xs">{policy.likeCount || 0}</span>
                          </Button>
                          <Button variant="ghost" size="sm" className="gap-1" onClick={() => openComments(policy)} title="Comments">
                            <MessageSquare className="w-4 h-4 text-gray-400" />
                            <span className="text-xs">{policy.commentCount || 0}</span>
                          </Button>
                          <Button variant="ghost" size="sm" className="gap-1" onClick={() => handleShare(policy)} title="Share">
                            <Share2 className="w-4 h-4 text-gray-400" />
                            <span className="text-xs">{policy.shareCount || 0}</span>
                          </Button>
                          <Button variant="ghost" size="sm" className="gap-1" onClick={() => handleView(policy)} title="View">
                            <Eye className="w-4 h-4" />
                            View
                          </Button>
                          <Button variant="ghost" size="sm" className="gap-1" onClick={() => handleDownload(policy)} title="Download">
                            <Download className="w-4 h-4" />
                            Download
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Comments Modal */}
        {commentsModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[80vh] flex flex-col">
              <div className="flex items-center justify-between p-4 border-b">
                <h3 className="text-lg font-semibold text-gray-900">Comments - {commentsModal.policyTitle}</h3>
                <button onClick={closeComments} className="text-gray-400 hover:text-gray-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {loadingComments ? (
                  <div className="text-center text-gray-500 py-8">Loading comments...</div>
                ) : comments.length === 0 ? (
                  <div className="text-center text-gray-500 py-8">No comments yet. Be the first to comment!</div>
                ) : (
                  comments.map((comment) => (
                    <div key={comment.id} className="bg-gray-50 rounded-lg p-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-medium text-sm text-gray-900">
                              {comment.user.firstName} {comment.user.lastName}
                            </span>
                            <span className="text-xs text-gray-500">
                              {new Date(comment.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="text-sm text-gray-700">{comment.content}</p>
                        </div>
                        {currentUserId === comment.user.id && (
                          <button
                            onClick={() => handleDeleteComment(comment.id)}
                            className="text-gray-400 hover:text-red-500 ml-2"
                            title="Delete comment"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
              <div className="p-4 border-t">
                <div className="flex gap-2">
                  <Input
                    placeholder="Write a comment..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddComment()}
                    disabled={submittingComment}
                  />
                  <Button onClick={handleAddComment} disabled={submittingComment || !newComment.trim()} size="sm">
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </DashboardLayout>
    </AuthGuard>
  );
}
