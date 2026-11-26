import React from 'react';
import { ComplaintUpdateDto } from '../../types/complaint.types';
import { ComplaintStatusBadge } from './ComplaintStatusBadge';
import { MessageSquare, Clock, ShieldCheck } from 'lucide-react';

interface ComplaintTimelineProps {
  updates: ComplaintUpdateDto[];
  createdAt: string;
  creatorName?: string;
}

export const ComplaintTimeline: React.FC<ComplaintTimelineProps> = ({
  updates,
  createdAt,
  creatorName = 'Member',
}) => {
  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="flow-root">
      <ul className="-mb-8">
        {/* Initial Complaint Creation Event */}
        <li>
          <div className="relative pb-8">
            <span
              className="absolute left-4 top-4 -ml-px h-full w-0.5 bg-slate-200"
              aria-hidden="true"
            />
            <div className="relative flex space-x-3">
              <div>
                <span className="h-8 w-8 rounded-full bg-amber-500 flex items-center justify-center ring-8 ring-white text-white">
                  <Clock className="w-4 h-4" />
                </span>
              </div>
              <div className="flex min-w-0 flex-1 justify-between space-x-4 pt-1.5">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Complaint registered by <span className="text-sky-600">{creatorName}</span>
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">Status initialized to OPEN</p>
                </div>
                <div className="whitespace-nowrap text-right text-xs text-slate-500">
                  {formatDate(createdAt)}
                </div>
              </div>
            </div>
          </div>
        </li>

        {/* Subsequent updates */}
        {updates.map((update, index) => {
          const isLast = index === updates.length - 1;
          const author = update.author || update.authorUser;
          const isOwner = author?.role === 'OWNER';
          const status = update.statusTransition || update.status;
          const comment = update.comment || update.notes;

          return (
            <li key={update.id}>
              <div className="relative pb-8">
                {!isLast && (
                  <span
                    className="absolute left-4 top-4 -ml-px h-full w-0.5 bg-slate-200"
                    aria-hidden="true"
                  />
                )}
                <div className="relative flex space-x-3">
                  <div>
                    <span
                      className={`h-8 w-8 rounded-full flex items-center justify-center ring-8 ring-white text-white ${
                        isOwner ? 'bg-indigo-600' : 'bg-slate-500'
                      }`}
                    >
                      {isOwner ? (
                        <ShieldCheck className="w-4 h-4" />
                      ) : (
                        <MessageSquare className="w-4 h-4" />
                      )}
                    </span>
                  </div>
                  <div className="flex min-w-0 flex-1 justify-between space-x-4 pt-1.5">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-slate-900 flex items-center gap-1">
                          {author?.name || 'Staff / Owner'}
                        </span>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                            isOwner
                              ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {author?.role || 'Staff'}
                        </span>
                        {status && (
                          <div className="flex items-center gap-1">
                            <span className="text-xs text-slate-400">updated status to</span>
                            <ComplaintStatusBadge status={status} size="sm" />
                          </div>
                        )}
                      </div>
                      <div className="bg-slate-50 rounded-lg p-3 text-sm text-slate-700 border border-slate-200">
                        {comment}
                      </div>
                    </div>
                    <div className="whitespace-nowrap text-right text-xs text-slate-500">
                      {formatDate(update.createdAt)}
                    </div>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
