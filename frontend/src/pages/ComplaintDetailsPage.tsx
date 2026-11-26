import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ComplaintDto,
  ComplaintStatus,
  UpdateComplaintStatusPayload,
} from '../types/complaint.types';
import { complaintService } from '../services/complaint.service';
import { ComplaintStatusBadge } from '../components/complaints/ComplaintStatusBadge';
import { ComplaintPriorityBadge } from '../components/complaints/ComplaintPriorityBadge';
import { ComplaintCategoryBadge } from '../components/complaints/ComplaintCategoryBadge';
import { ComplaintTimeline } from '../components/complaints/ComplaintTimeline';
import {
  ArrowLeft,
  User,
  Home,
  Send,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Phone,
  Mail,
  ShieldCheck,
} from 'lucide-react';

export const ComplaintDetailsPage: React.FC = () => {
  const { complaintId } = useParams<{ complaintId: string }>();
  const navigate = useNavigate();

  const [complaint, setComplaint] = useState<ComplaintDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Status & Note update form state
  const [newStatus, setNewStatus] = useState<ComplaintStatus | ''>('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fetchComplaint = async () => {
    if (!complaintId) return;
    try {
      setIsLoading(true);
      setError(null);
      const res = await complaintService.getComplaintById(Number(complaintId));
      setComplaint(res.data.complaint);
      setNewStatus(res.data.complaint.status);
    } catch (err: any) {
      console.error('Failed to load complaint details:', err);
      setError(err?.response?.data?.message || err?.message || 'Failed to load complaint details');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaint();
  }, [complaintId]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaintId || !complaint) return;

    if (!notes.trim()) {
      setSubmitError('Please enter update notes or comments.');
      return;
    }

    try {
      setIsSubmitting(true);
      setSubmitError(null);
      setSuccessMsg(null);

      const targetStatus = (newStatus || complaint.status) as ComplaintStatus;
      const payload: UpdateComplaintStatusPayload = {
        status: targetStatus,
        comment: notes.trim(),
      };

      const res = await complaintService.updateStatus(Number(complaintId), payload);
      setComplaint(res.data);
      setNotes('');
      setSuccessMsg('Complaint status updated successfully!');
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      console.error('Failed to update complaint:', err);
      setSubmitError(err?.response?.data?.message || err?.message || 'Failed to update complaint');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return 'N/A';
    try {
      return new Date(dateStr).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
    } catch {
      return dateStr;
    }
  };

  if (isLoading) {
    return (
      <div className="p-12 text-center text-slate-500 space-y-3">
        <div className="w-8 h-8 border-3 border-sky-500 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-sm font-medium">Loading ticket details...</p>
      </div>
    );
  }

  if (error || !complaint) {
    return (
      <div className="p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-slate-800">Complaint Not Found</h2>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          {error || 'The requested complaint ticket could not be located.'}
        </p>
        <button
          onClick={() => navigate('/complaints')}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Complaints</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Top back navigation */}
      <div>
        <Link
          to="/complaints"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Complaints Directory</span>
        </Link>
      </div>

      {/* Main Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                TICKET #{String(complaint.id).padStart(4, '0')}
              </span>
              <ComplaintStatusBadge status={complaint.status} />
              <ComplaintPriorityBadge priority={complaint.priority} />
              <ComplaintCategoryBadge category={complaint.category} />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">{complaint.title}</h1>
          </div>

          <div className="text-right text-xs text-slate-500">
            <div>
              Opened: <span className="font-semibold text-slate-700">{formatDate(complaint.createdAt)}</span>
            </div>
            {complaint.resolvedAt && (
              <div className="text-emerald-700 font-medium mt-0.5">
                Resolved: <span>{formatDate(complaint.resolvedAt)}</span>
              </div>
            )}
          </div>
        </div>

        {/* Member & Location Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-2">
            <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold uppercase tracking-wider">
              <User className="w-4 h-4 text-sky-600" />
              <span>Resident Information</span>
            </div>
            <div>
              <p className="text-base font-bold text-slate-900">
                {complaint.member?.fullName || 'Unknown Member'}
              </p>
              <div className="mt-1 space-y-1 text-xs text-slate-600">
                {complaint.member?.phone && (
                  <div className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>{complaint.member.phone}</span>
                  </div>
                )}
                {complaint.member?.email && (
                  <div className="flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    <span>{complaint.member.email}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-2">
            <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold uppercase tracking-wider">
              <Home className="w-4 h-4 text-indigo-600" />
              <span>Room Location</span>
            </div>
            <div>
              <p className="text-base font-bold text-slate-900">
                Room {complaint.room?.roomNumber || 'N/A'}
              </p>
              <div className="mt-1 space-y-1 text-xs text-slate-600">
                <div>
                  Floor:{' '}
                  <span className="font-semibold text-slate-800">
                    Floor {complaint.room?.floorNumber ?? 'N/A'}
                  </span>
                </div>
                {complaint.room?.category && (
                  <div>
                    Category:{' '}
                    <span className="font-semibold text-slate-800">
                      {complaint.room.category}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Issue Description */}
        <div className="pt-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
            Issue Description
          </h3>
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 text-sm text-slate-800 leading-relaxed whitespace-pre-line">
            {complaint.description}
          </div>
        </div>
      </div>

      {/* Two Column Layout: Update Action Box & Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Audit Timeline */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h3 className="font-bold text-slate-900 text-base">
            Investigation & Audit Timeline ({complaint.updates?.length || 0})
          </h3>
          <ComplaintTimeline
            updates={complaint.updates || []}
            createdAt={complaint.createdAt}
            creatorName={complaint.member?.fullName}
          />
        </div>

        {/* Right Col: Update Status / Add Notes Form */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4 h-fit">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <ShieldCheck className="w-5 h-5 text-indigo-600" />
            <h3 className="font-bold text-slate-900 text-base">Owner Actions</h3>
          </div>

          {successMsg && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {submitError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          <form onSubmit={handleUpdate} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Set Status
              </label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as ComplaintStatus)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
              >
                <option value={ComplaintStatus.OPEN}>Open</option>
                <option value={ComplaintStatus.IN_PROGRESS}>In Progress</option>
                <option value={ComplaintStatus.RESOLVED}>Resolved</option>
                <option value={ComplaintStatus.CLOSED}>Closed</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Investigation / Action Notes <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Record technician visit, replacement parts, or resident communication..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 bg-sky-600 hover:bg-sky-700 text-white rounded-lg font-semibold text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isSubmitting ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span>Post Update</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
