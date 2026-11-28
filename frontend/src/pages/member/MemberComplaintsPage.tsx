import React, { useEffect, useState } from "react";
import { memberPortalService } from "../../services/memberPortal.service";
import {
  MemberComplaintDto,
  MemberComplaintDetailDto,
} from "../../types/memberPortal.types";
import { ComplaintCategory } from "../../types/complaint.types";
import { LoadingSpinner } from "../../components/common/LoadingSpinner";
import { ErrorState } from "../../components/common/ErrorState";
import { EmptyState } from "../../components/common/EmptyState";
import { ComplaintStatusBadge } from "../../components/complaints/ComplaintStatusBadge";
import { ComplaintCategoryBadge } from "../../components/complaints/ComplaintCategoryBadge";
import {
  MessageSquareWarning,
  PlusCircle,
  Filter,
  Calendar,
  X,
  Send,
  Loader2,
  UserCheck,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export const MemberComplaintsPage: React.FC = () => {
  const [complaints, setComplaints] = useState<MemberComplaintDto[]>([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [categoryFilter, setCategoryFilter] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // New Complaint Dialog State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createCategory, setCreateCategory] = useState<string>(ComplaintCategory.PLUMBING);
  const [createTitle, setCreateTitle] = useState("");
  const [createDescription, setCreateDescription] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // View Details Modal State
  const [selectedComplaint, setSelectedComplaint] = useState<MemberComplaintDetailDto | null>(null);

  const fetchComplaints = async (page = 1) => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await memberPortalService.getComplaints({
        status: statusFilter || undefined,
        category: categoryFilter || undefined,
        page,
        limit: pagination.limit,
      });
      setComplaints(res.data.records);
      setPagination(res.data.pagination);
    } catch (err: any) {
      setError(err.message || "Failed to load complaints");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints(1);
  }, [statusFilter, categoryFilter]);

  const handleOpenDetails = async (id: number) => {
    try {
      const res = await memberPortalService.getComplaintById(id);
      setSelectedComplaint(res.data);
    } catch (err: any) {
      alert(err.message || "Failed to load complaint details");
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);

    if (createTitle.trim().length < 3) {
      setCreateError("Title must be at least 3 characters");
      return;
    }
    if (createDescription.trim().length < 5) {
      setCreateError("Description must be at least 5 characters");
      return;
    }

    try {
      setIsSubmitting(true);
      await memberPortalService.createComplaint({
        category: createCategory,
        title: createTitle.trim(),
        description: createDescription.trim(),
      });
      setShowCreateModal(false);
      setCreateTitle("");
      setCreateDescription("");
      fetchComplaints(1);
    } catch (err: any) {
      setCreateError(err.message || "Could not submit complaint");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Maintenance & Complaints</h1>
          <p className="text-sm text-slate-500 mt-1">
            Submit service requests for your room and track resolution status in real time.
          </p>
        </div>

        <button
          onClick={() => {
            setShowCreateModal(true);
            setCreateError(null);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-sky-600 hover:bg-sky-500 text-white font-semibold rounded-lg text-sm transition-colors shadow-sm self-start sm:self-auto"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Raise New Ticket</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
            <Filter className="w-4 h-4 text-slate-400" />
            <span>Filters:</span>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            <option value="">All Statuses</option>
            <option value="OPEN">Open</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="RESOLVED">Resolved</option>
            <option value="CLOSED">Closed</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            <option value="">All Categories</option>
            <option value="ELECTRICAL">Electrical</option>
            <option value="PLUMBING">Plumbing</option>
            <option value="WIFI">WiFi & Internet</option>
            <option value="CLEANING">Housekeeping</option>
            <option value="CARPENTRY">Carpentry</option>
            <option value="FOOD">Food & Dining</option>
            <option value="OTHER">Other Issues</option>
          </select>

          {(statusFilter || categoryFilter) && (
            <button
              onClick={() => {
                setStatusFilter("");
                setCategoryFilter("");
              }}
              className="text-xs text-sky-600 hover:text-sky-700 font-medium underline"
            >
              Clear filters
            </button>
          )}
        </div>

        <div className="text-xs text-slate-500 font-medium">
          Showing {complaints.length} of {pagination.total} tickets
        </div>
      </div>

      {/* Complaints List */}
      {isLoading ? (
        <div className="min-h-[40vh] flex items-center justify-center">
          <LoadingSpinner size="lg" message="Loading tickets..." />
        </div>
      ) : error ? (
        <ErrorState
          title="Could Not Load Complaints"
          message={error}
          onRetry={() => fetchComplaints(pagination.page)}
        />
      ) : complaints.length === 0 ? (
        <EmptyState
          icon={MessageSquareWarning}
          title="No Complaints Found"
          description="You have no active or historical maintenance tickets matching the criteria."
        />
      ) : (
        <div className="space-y-3">
          {complaints.map((c) => (
            <div
              key={c.id}
              className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:border-slate-300 transition-all space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <ComplaintCategoryBadge category={c.category as any} />
                  <h3 className="font-bold text-slate-900 text-base">{c.title}</h3>
                  <span className="text-xs text-slate-500">· Room {c.roomNumber}</span>
                </div>
                <div className="flex items-center gap-2">
                  <ComplaintStatusBadge status={c.status as any} />
                  <button
                    onClick={() => handleOpenDetails(c.id)}
                    className="text-xs font-semibold text-sky-600 hover:text-sky-700 px-2.5 py-1 rounded-md bg-sky-50 border border-sky-100"
                  >
                    View Details
                  </button>
                </div>
              </div>

              <p className="text-sm text-slate-600 line-clamp-2">{c.description}</p>

              {c.latestUpdate && (
                <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100 text-xs text-slate-600 flex items-start gap-2">
                  <UserCheck className="w-4 h-4 text-sky-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-slate-800">
                      Latest Management Update ({c.latestUpdate.authorRole}):
                    </span>{" "}
                    {c.latestUpdate.comment}
                  </div>
                </div>
              )}

              <div className="text-[11px] text-slate-400 flex items-center gap-3 pt-1 border-t border-slate-100">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Filed on {new Date(c.createdAt).toLocaleDateString("en-IN")}</span>
                </span>
                {c.resolvedAt && (
                  <span className="text-emerald-600 font-medium">
                    Resolved on {new Date(c.resolvedAt).toLocaleDateString("en-IN")}
                  </span>
                )}
              </div>
            </div>
          ))}

          {/* Pagination Footer */}
          {pagination.totalPages > 1 && (
            <div className="p-4 bg-white rounded-xl border border-slate-200 flex items-center justify-between text-xs text-slate-600">
              <button
                disabled={pagination.page <= 1}
                onClick={() => fetchComplaints(pagination.page - 1)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>

              <span>
                Page {pagination.page} of {pagination.totalPages}
              </span>

              <button
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => fetchComplaints(pagination.page + 1)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* New Complaint Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">Raise Maintenance Ticket</h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {createError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Issue Category *
                </label>
                <select
                  value={createCategory}
                  onChange={(e) => setCreateCategory(e.target.value)}
                  className="w-full text-sm bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  <option value={ComplaintCategory.PLUMBING}>Plumbing (Water, tap, leakage)</option>
                  <option value={ComplaintCategory.ELECTRICAL}>
                    Electrical (Lights, fan, socket)
                  </option>
                  <option value={ComplaintCategory.WIFI}>WiFi & Internet Connectivity</option>
                  <option value={ComplaintCategory.CLEANING}>Room Housekeeping & Dusting</option>
                  <option value={ComplaintCategory.CARPENTRY}>Carpentry (Door, bed, cupboard)</option>
                  <option value={ComplaintCategory.FOOD}>Food & Dining</option>
                  <option value={ComplaintCategory.OTHER}>Other Issues</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Brief Title *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Bathroom shower tap leaking"
                  value={createTitle}
                  onChange={(e) => setCreateTitle(e.target.value)}
                  className="w-full text-sm bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Detailed Description *
                </label>
                <textarea
                  rows={4}
                  placeholder="Describe the issue, location in room, and when it started..."
                  value={createDescription}
                  onChange={(e) => setCreateDescription(e.target.value)}
                  className="w-full text-sm bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 rounded-lg border border-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-500 rounded-lg shadow-sm disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Submit Ticket</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Complaint Details Modal */}
      {selectedComplaint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <ComplaintCategoryBadge category={selectedComplaint.category as any} />
                <ComplaintStatusBadge status={selectedComplaint.status as any} />
              </div>
              <button
                onClick={() => setSelectedComplaint(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <h2 className="text-xl font-bold text-slate-900">{selectedComplaint.title}</h2>
              <p className="text-xs text-slate-500 mt-1">
                Room {selectedComplaint.roomNumber} · Filed on{" "}
                {new Date(selectedComplaint.createdAt).toLocaleString("en-IN")}
              </p>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-sm text-slate-700 whitespace-pre-wrap">
              {selectedComplaint.description}
            </div>

            {/* Timeline updates */}
            <div className="space-y-3 pt-2">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Status History & Timeline
              </h3>
              {selectedComplaint.updates.length === 0 ? (
                <p className="text-xs text-slate-400 italic">No updates recorded yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {selectedComplaint.updates.map((u) => (
                    <div
                      key={u.id}
                      className="p-3 rounded-lg border border-slate-100 bg-slate-50/50 text-xs text-slate-700 space-y-1"
                    >
                      <div className="flex items-center justify-between text-slate-500">
                        <span className="font-semibold text-slate-800">
                          {u.author.name} ({u.author.role})
                        </span>
                        <span>{new Date(u.createdAt).toLocaleString("en-IN")}</span>
                      </div>
                      <p className="text-slate-700">{u.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setSelectedComplaint(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
