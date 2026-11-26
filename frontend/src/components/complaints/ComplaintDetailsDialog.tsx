import React from 'react';
import { ComplaintDto } from '../../types/complaint.types';
import { ComplaintStatusBadge } from './ComplaintStatusBadge';
import { ComplaintPriorityBadge } from './ComplaintPriorityBadge';
import { ComplaintCategoryBadge } from './ComplaintCategoryBadge';
import { ComplaintTimeline } from './ComplaintTimeline';
import {
  X,
  User,
  Home,
  Calendar,
  ExternalLink,
  Edit3,
  Phone,
  Mail,
  CheckCircle2,
} from 'lucide-react';
import { Link } from 'react-router-dom';

interface ComplaintDetailsDialogProps {
  complaint: ComplaintDto | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdateStatus: (complaint: ComplaintDto) => void;
}

export const ComplaintDetailsDialog: React.FC<ComplaintDetailsDialogProps> = ({
  complaint,
  isOpen,
  onClose,
  onUpdateStatus,
}) => {
  if (!isOpen || !complaint) return null;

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

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div
        className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-start justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                TICKET #{String(complaint.id).padStart(4, '0')}
              </span>
              <ComplaintStatusBadge status={complaint.status} />
              <ComplaintPriorityBadge priority={complaint.priority} />
              <ComplaintCategoryBadge category={complaint.category} />
            </div>
            <h2 className="text-xl font-bold text-slate-900">{complaint.title}</h2>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* Member & Location Info Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Member Info */}
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-2">
              <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold uppercase tracking-wider">
                <User className="w-4 h-4 text-sky-600" />
                <span>Reported By Member</span>
              </div>
              <div className="pt-1">
                <h4 className="text-base font-bold text-slate-900">
                  {complaint.member?.fullName || 'Unknown Member'}
                </h4>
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

            {/* Room / Location Info */}
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-2">
              <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold uppercase tracking-wider">
                <Home className="w-4 h-4 text-indigo-600" />
                <span>Room & Location</span>
              </div>
              <div className="pt-1">
                <h4 className="text-base font-bold text-slate-900">
                  Room {complaint.room?.roomNumber || 'N/A'}
                </h4>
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

          {/* Description */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Issue Description
            </h4>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800 leading-relaxed whitespace-pre-line">
              {complaint.description}
            </div>
          </div>

          {/* Timestamps */}
          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-500 border-y border-slate-200 py-3">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-slate-400" />
              <span>Reported on: </span>
              <strong className="text-slate-700">{formatDate(complaint.createdAt)}</strong>
            </div>
            {complaint.resolvedAt && (
              <div className="flex items-center gap-1.5 text-emerald-700">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Resolved on: </span>
                <strong className="text-emerald-800">{formatDate(complaint.resolvedAt)}</strong>
              </div>
            )}
          </div>

          {/* Timeline / Progress History */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-4">
              Investigation & Update Timeline ({complaint.updates?.length || 0})
            </h4>
            <ComplaintTimeline
              updates={complaint.updates || []}
              createdAt={complaint.createdAt}
              creatorName={complaint.member?.fullName}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <Link
            to={`/complaints/${complaint.id}`}
            className="text-xs font-semibold text-sky-600 hover:text-sky-700 flex items-center gap-1 hover:underline"
          >
            <span>Open Dedicated Ticket Page</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Close
            </button>
            <button
              onClick={() => onUpdateStatus(complaint)}
              className="px-4 py-2 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors flex items-center gap-2"
            >
              <Edit3 className="w-4 h-4" />
              <span>Update Status</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
