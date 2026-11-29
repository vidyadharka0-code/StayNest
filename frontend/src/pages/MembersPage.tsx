import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { memberService } from '../services/member.service';
import { 
  MemberListItemDto, 
  MemberFilterType, 
  MemberStatus 
} from '../types/member.types';
import { MemberTable } from '../components/members/MemberTable';
import { MemberSearch } from '../components/members/MemberSearch';
import { MemberFilters } from '../components/members/MemberFilters';
import { MemberStatusDialog } from '../components/members/MemberStatusDialog';
import { MemberAccountDialog } from '../components/members/MemberAccountDialog';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorState } from '../components/common/ErrorState';
import { EmptyState } from '../components/common/EmptyState';
import { 
  Users, 
  UserPlus, 
  UserCheck, 
  UserX, 
  Bed, 
  CheckCircle2, 
  AlertCircle 
} from 'lucide-react';

export const MembersPage: React.FC = () => {
  const navigate = useNavigate();

  const [members, setMembers] = useState<MemberListItemDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState<MemberFilterType>('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const pageSize = 10;

  // Aggregate stats across all members
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    assigned: 0,
    unassigned: 0,
  });

  // Status dialog state
  const [selectedMemberForStatus, setSelectedMemberForStatus] = useState<MemberListItemDto | null>(null);
  const [isStatusDialogOpen, setIsStatusDialogOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Account management dialog state
  const [selectedMemberForAccount, setSelectedMemberForAccount] = useState<MemberListItemDto | null>(null);
  const [isAccountDialogOpen, setIsAccountDialogOpen] = useState(false);

  // Fetch summary stats across entire directory
  const fetchStats = useCallback(async () => {
    try {
      // Query up to 100 members to calculate accurate directory aggregates
      const res = await memberService.getMembers({ limit: 100 });
      const allList = res.data.members;

      const activeCount = allList.filter((m) => m.status === 'ACTIVE').length;
      const inactiveCount = allList.filter((m) => m.status === 'INACTIVE').length;
      const assignedCount = allList.filter((m) => !!m.currentAssignment).length;
      const unassignedCount = allList.filter((m) => !m.currentAssignment).length;

      setStats({
        total: res.data.total,
        active: activeCount,
        inactive: inactiveCount,
        assigned: assignedCount,
        unassigned: unassignedCount,
      });
    } catch {
      // Non-blocking for summary stats
    }
  }, []);

  // Fetch paginated & filtered member list
  const fetchMembers = useCallback(async () => {
    try {
      setIsLoading(true);
      setErrorMessage(null);

      // Determine status parameter for backend API
      let statusParam: MemberStatus | undefined = undefined;
      if (activeFilter === 'ACTIVE') statusParam = 'ACTIVE';
      if (activeFilter === 'INACTIVE') statusParam = 'INACTIVE';

      const res = await memberService.getMembers({
        page: currentPage,
        limit: pageSize,
        search: searchTerm.trim() || undefined,
        status: statusParam,
      });

      let items = res.data.members;

      // Handle client-side occupancy filtering when ASSIGNED or UNASSIGNED is chosen
      if (activeFilter === 'ASSIGNED') {
        items = items.filter((m) => !!m.currentAssignment);
      } else if (activeFilter === 'UNASSIGNED') {
        items = items.filter((m) => !m.currentAssignment);
      }

      setMembers(items);
      setTotalPages(res.data.totalPages || 1);
      setTotalCount(res.data.total);
    } catch (err: any) {
      setErrorMessage(
        err.response?.data?.message || err.message || 'Failed to load member directory'
      );
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, activeFilter, searchTerm]);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const handleFilterChange = (filter: MemberFilterType) => {
    setActiveFilter(filter);
    setCurrentPage(1);
  };

  const handleSearchChange = (term: string) => {
    setSearchTerm(term);
    setCurrentPage(1);
  };

  const handleStatusChangeClick = (member: MemberListItemDto) => {
    setSelectedMemberForStatus(member);
    setIsStatusDialogOpen(true);
  };

  const handleStatusSuccess = () => {
    setToastMessage('Member status updated successfully.');
    fetchMembers();
    fetchStats();
    setTimeout(() => setToastMessage(null), 4000);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 p-4 rounded-xl bg-emerald-600 text-white shadow-xl flex items-center gap-2.5 text-xs font-semibold animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="w-4 h-4 text-emerald-200" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                Tenant Administration
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-0.5">
              Member Management
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Manage registrations, member profiles and occupancy information for your property.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/members/new')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition-all outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <UserPlus className="w-4 h-4" />
            <span>Register New Member</span>
          </button>
        </div>
      </div>

      {/* Summary Metrics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        {/* Total Members */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-2">{stats.total}</p>
          <span className="text-[11px] text-slate-500">Registered members</span>
        </div>

        {/* Active Members */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-emerald-600 uppercase tracking-wider">Active</span>
            <UserCheck className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-extrabold text-emerald-700 mt-2">{stats.active}</p>
          <span className="text-[11px] text-slate-500">Eligible status</span>
        </div>

        {/* Inactive Members */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Inactive</span>
            <UserX className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-2xl font-extrabold text-slate-700 mt-2">{stats.inactive}</p>
          <span className="text-[11px] text-slate-500">Deactivated</span>
        </div>

        {/* Currently Staying */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-blue-600 uppercase tracking-wider">Staying</span>
            <Bed className="w-4 h-4 text-blue-500" />
          </div>
          <p className="text-2xl font-extrabold text-blue-700 mt-2">{stats.assigned}</p>
          <span className="text-[11px] text-slate-500">Bed assigned</span>
        </div>

        {/* Not Assigned */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-sm col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-amber-600 uppercase tracking-wider">Unassigned</span>
            <AlertCircle className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-extrabold text-amber-700 mt-2">{stats.unassigned}</p>
          <span className="text-[11px] text-slate-500">Awaiting allocation</span>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <MemberSearch
          value={searchTerm}
          onChange={handleSearchChange}
          onClear={() => handleSearchChange('')}
        />
        <MemberFilters
          activeFilter={activeFilter}
          onSelectFilter={handleFilterChange}
          counts={{
            all: stats.total,
            active: stats.active,
            inactive: stats.inactive,
            assigned: stats.assigned,
            unassigned: stats.unassigned,
          }}
        />
      </div>

      {/* Directory Content Table / State */}
      {isLoading ? (
        <div className="py-20 text-center">
          <LoadingSpinner size="lg" message="Loading member directory..." />
        </div>
      ) : errorMessage ? (
        <ErrorState
          title="Failed to Load Member Directory"
          message={errorMessage}
          onRetry={fetchMembers}
        />
      ) : members.length === 0 ? (
        searchTerm ? (
          <EmptyState
            title="No matching members found"
            description={`No member records match "${searchTerm}". Try a different name, phone number, or clear the search.`}
            actionText="Clear Search"
            onAction={() => handleSearchChange('')}
          />
        ) : stats.total === 0 ? (
          <EmptyState
            title="No members registered yet"
            description="Your PG property currently has zero registered members. Add your first member to begin bed allocations and tenancy operations."
            actionText="Register First Member"
            onAction={() => navigate('/members/new')}
          />
        ) : (
          <EmptyState
            title="No members under this filter"
            description={`There are currently no members matching the "${activeFilter}" filter.`}
            actionText="Show All Members"
            onAction={() => handleFilterChange('ALL')}
          />
        )
      ) : (
        <MemberTable
          members={members}
          currentPage={currentPage}
          totalPages={totalPages}
          totalMembers={totalCount}
          pageSize={pageSize}
          onPageChange={(page) => setCurrentPage(page)}
          onStatusChangeClick={handleStatusChangeClick}
          onAccountClick={(member) => {
            setSelectedMemberForAccount(member);
            setIsAccountDialogOpen(true);
          }}
        />
      )}

      {/* Status Transition Dialog */}
      {selectedMemberForStatus && (
        <MemberStatusDialog
          isOpen={isStatusDialogOpen}
          onClose={() => {
            setIsStatusDialogOpen(false);
            setSelectedMemberForStatus(null);
          }}
          member={selectedMemberForStatus}
          onSuccess={handleStatusSuccess}
        />
      )}

      {/* Account Lifecycle Dialog */}
      {selectedMemberForAccount && (
        <MemberAccountDialog
          isOpen={isAccountDialogOpen}
          member={selectedMemberForAccount}
          onClose={() => {
            setIsAccountDialogOpen(false);
            setSelectedMemberForAccount(null);
          }}
          onSuccess={(msg) => {
            setToastMessage(msg);
            fetchMembers();
            setTimeout(() => setToastMessage(null), 5000);
          }}
        />
      )}
    </div>
  );
};
