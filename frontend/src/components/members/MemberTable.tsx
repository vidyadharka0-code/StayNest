import React from 'react';
import { useNavigate } from 'react-router-dom';
import { MemberListItemDto } from '../../types/member.types';
import { MemberStatusBadge, OccupancyBadge, AccountStatusBadge } from './MemberStatusBadge';
import { 
  Eye, 
  Edit3, 
  ToggleLeft, 
  ToggleRight, 
  ChevronLeft, 
  ChevronRight, 
  DoorOpen, 
  Bed, 
  Phone, 
  Mail,
  KeyRound
} from 'lucide-react';

interface MemberTableProps {
  members: MemberListItemDto[];
  currentPage: number;
  totalPages: number;
  totalMembers: number;
  pageSize: number;
  onPageChange: (newPage: number) => void;
  onStatusChangeClick: (member: MemberListItemDto) => void;
  onAccountClick?: (member: MemberListItemDto) => void;
}

export const MemberTable: React.FC<MemberTableProps> = ({
  members,
  currentPage,
  totalPages,
  totalMembers,
  pageSize,
  onPageChange,
  onStatusChangeClick,
  onAccountClick,
}) => {
  const navigate = useNavigate();

  const startIndex = (currentPage - 1) * pageSize + 1;
  const endIndex = Math.min(currentPage * pageSize, totalMembers);

  return (
    <div className="space-y-4">
      {/* Desktop Table View */}
      <div className="hidden md:block bg-white rounded-xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Member ID</th>
                <th className="py-3 px-4">Member Name</th>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-4">Occupancy</th>
                <th className="py-3 px-4">Room & Bed</th>
                <th className="py-3 px-4">Monthly Rent</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Portal Account</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {members.map((member) => {
                const assignment = member.currentAssignment;
                const isAssigned = !!assignment;

                return (
                  <tr
                    key={member.id}
                    className="hover:bg-slate-50/60 transition-colors group cursor-pointer"
                    onClick={() => navigate(`/members/${member.id}`)}
                  >
                    {/* ID */}
                    <td className="py-3.5 px-4 font-mono font-semibold text-slate-500">
                      #{member.id}
                    </td>

                    {/* Full Name & Avatar */}
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs flex-shrink-0">
                          {member.fullName.charAt(0).toUpperCase()}
                        </div>
                        <span className="group-hover:text-indigo-600 transition-colors">
                          {member.fullName}
                        </span>
                      </div>
                    </td>

                    {/* Contact info */}
                    <td className="py-3.5 px-4 text-slate-600">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1 font-medium">
                          <Phone className="w-3 h-3 text-slate-400" />
                          <span>{member.phone}</span>
                        </div>
                        {member.email && (
                          <div className="flex items-center gap-1 text-[11px] text-slate-400">
                            <Mail className="w-3 h-3 text-slate-400" />
                            <span className="truncate max-w-[140px]">{member.email}</span>
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Occupancy Badge */}
                    <td className="py-3.5 px-4">
                      <OccupancyBadge isAssigned={isAssigned} size="sm" />
                    </td>

                    {/* Room & Bed */}
                    <td className="py-3.5 px-4">
                      {isAssigned ? (
                        <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                          <DoorOpen className="w-3.5 h-3.5 text-indigo-600" />
                          <span>Room {assignment.roomNumber}</span>
                          <span className="text-slate-300">•</span>
                          <Bed className="w-3.5 h-3.5 text-blue-600" />
                          <span className="text-blue-700 font-bold">{assignment.bedCode}</span>
                        </div>
                      ) : (
                        <span className="text-slate-400 text-xs italic">Not Assigned</span>
                      )}
                    </td>

                    {/* Monthly Rent */}
                    <td className="py-3.5 px-4">
                      {isAssigned ? (
                        <span className="font-bold text-emerald-700">
                          ₹{assignment.agreedMonthlyRent.toLocaleString('en-IN')}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>

                    {/* Member Status */}
                    <td className="py-3.5 px-4">
                      <MemberStatusBadge status={member.status} size="sm" />
                    </td>

                    {/* Portal Account Status */}
                    <td className="py-3.5 px-4">
                      <AccountStatusBadge status={member.accountStatus} size="sm" />
                    </td>

                    {/* Action buttons */}
                    <td
                      className="py-3.5 px-4 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onAccountClick?.(member)}
                          title="Manage Portal Account"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-sky-600 hover:bg-sky-50 transition-colors"
                        >
                          <KeyRound className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/members/${member.id}`)}
                          title="View Profile"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/members/${member.id}/edit`)}
                          title="Edit Member"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onStatusChangeClick(member)}
                          title={member.status === 'ACTIVE' ? 'Deactivate Member' : 'Reactivate Member'}
                          className={`p-1.5 rounded-lg transition-colors ${
                            member.status === 'ACTIVE'
                              ? 'text-slate-400 hover:text-amber-600 hover:bg-amber-50'
                              : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50'
                          }`}
                        >
                          {member.status === 'ACTIVE' ? (
                            <ToggleRight className="w-4 h-4 text-emerald-600" />
                          ) : (
                            <ToggleLeft className="w-4 h-4 text-slate-400" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Card List View (md:hidden) */}
      <div className="md:hidden space-y-3">
        {members.map((member) => {
          const assignment = member.currentAssignment;
          const isAssigned = !!assignment;

          return (
            <div
              key={member.id}
              onClick={() => navigate(`/members/${member.id}`)}
              className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:border-indigo-300 transition-all cursor-pointer space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-sm">
                    {member.fullName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{member.fullName}</h3>
                    <span className="text-[11px] text-slate-400 font-mono">#{member.id}</span>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <div className="flex items-center gap-1.5">
                    <MemberStatusBadge status={member.status} size="sm" />
                    <OccupancyBadge isAssigned={isAssigned} size="sm" />
                  </div>
                  <AccountStatusBadge status={member.accountStatus} size="sm" />
                </div>
              </div>

              {/* Details grid */}
              <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-slate-100">
                <div>
                  <span className="text-[10px] text-slate-400 block">Phone</span>
                  <span className="font-medium text-slate-700">{member.phone}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Current Bed</span>
                  {isAssigned ? (
                    <span className="font-bold text-slate-800">
                      R-{assignment.roomNumber} • {assignment.bedCode}
                    </span>
                  ) : (
                    <span className="text-slate-400 italic">Unassigned</span>
                  )}
                </div>
              </div>

              {/* Card Footer with actions */}
              <div
                className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs"
                onClick={(e) => e.stopPropagation()}
              >
                <div>
                  {isAssigned && (
                    <span className="font-bold text-emerald-700 text-sm">
                      ₹{assignment.agreedMonthlyRent.toLocaleString('en-IN')}{' '}
                      <span className="text-[10px] text-slate-400 font-normal">/ mo</span>
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onAccountClick?.(member)}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold text-sky-600 bg-sky-50 hover:bg-sky-100"
                  >
                    Account
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/members/${member.id}`)}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100"
                  >
                    View
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/members/${member.id}/edit`)}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200"
                  >
                    Edit
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Pagination Bar */}
      <div className="bg-white rounded-xl border border-slate-200/90 px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="text-slate-500">
          Showing <span className="font-bold text-slate-800">{totalMembers > 0 ? startIndex : 0}</span> to{' '}
          <span className="font-bold text-slate-800">{endIndex}</span> of{' '}
          <span className="font-bold text-slate-800">{totalMembers}</span> members
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(currentPage - 1)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Previous</span>
          </button>
          <span className="px-2 font-semibold text-slate-700">
            Page {currentPage} of {Math.max(totalPages, 1)}
          </span>
          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(currentPage + 1)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
          >
            <span>Next</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
