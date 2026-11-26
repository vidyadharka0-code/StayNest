import React, { useState, useEffect, useCallback } from 'react';
import {
  ComplaintDto,
  ComplaintSummaryDto,
  ComplaintStatus,
  ComplaintPriority,
  ComplaintCategory,
  ListComplaintsParams,
} from '../types/complaint.types';
import { complaintService } from '../services/complaint.service';
import { ComplaintSummaryCards } from '../components/complaints/ComplaintSummaryCards';
import { ComplaintFilters } from '../components/complaints/ComplaintFilters';
import { ComplaintsTable } from '../components/complaints/ComplaintsTable';
import { MaintenanceOverview } from '../components/complaints/MaintenanceOverview';
import { ComplaintDetailsDialog } from '../components/complaints/ComplaintDetailsDialog';
import { ComplaintUpdateDialog } from '../components/complaints/ComplaintUpdateDialog';
import { CreateComplaintDialog } from '../components/complaints/CreateComplaintDialog';
import { PlusCircle, Wrench, MessageSquareWarning, RefreshCw, AlertCircle } from 'lucide-react';

export const ComplaintsPage: React.FC = () => {
  // Active Tab
  const [activeTab, setActiveTab] = useState<'directory' | 'maintenance'>('directory');

  // Summary State
  const [summary, setSummary] = useState<ComplaintSummaryDto | null>(null);
  const [isLoadingSummary, setIsLoadingSummary] = useState(false);

  // Complaints Table State
  const [complaints, setComplaints] = useState<ComplaintDto[]>([]);
  const [totalComplaints, setTotalComplaints] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [isLoadingComplaints, setIsLoadingComplaints] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ComplaintStatus | ''>('');
  const [priorityFilter, setPriorityFilter] = useState<ComplaintPriority | ''>('');
  const [categoryFilter, setCategoryFilter] = useState<ComplaintCategory | ''>('');

  // Dialog States
  const [selectedComplaint, setSelectedComplaint] = useState<ComplaintDto | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isUpdateOpen, setIsUpdateOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // Success Notification banner
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // Fetch Summary
  const fetchSummary = useCallback(async () => {
    try {
      setIsLoadingSummary(true);
      const res = await complaintService.getSummary();
      setSummary(res.data);
    } catch (err: any) {
      console.error('Failed to load complaint summary:', err);
    } finally {
      setIsLoadingSummary(false);
    }
  }, []);

  // Fetch Complaints List
  const fetchComplaints = useCallback(async () => {
    try {
      setIsLoadingComplaints(true);
      setError(null);

      const params: ListComplaintsParams = {
        page,
        limit,
      };

      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (statusFilter) params.status = statusFilter;
      if (priorityFilter) params.priority = priorityFilter;
      if (categoryFilter) params.category = categoryFilter;

      const res = await complaintService.listComplaints(params);
      setComplaints(res.data.complaints);
      setTotalComplaints(res.data.total);
    } catch (err: any) {
      console.error('Failed to load complaints:', err);
      setError(err?.response?.data?.message || err?.message || 'Failed to fetch complaints');
    } finally {
      setIsLoadingComplaints(false);
    }
  }, [page, limit, searchQuery, statusFilter, priorityFilter, categoryFilter]);

  // Initial Load
  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  // Handlers for quick summary clicks
  const handleSummaryCardClick = (filterKey: string) => {
    setActiveTab('directory');
    setPage(1);
    if (filterKey === 'ALL') {
      setStatusFilter('');
      setPriorityFilter('');
      setCategoryFilter('');
      setSearchQuery('');
    } else if (filterKey === 'OPEN') {
      setStatusFilter(ComplaintStatus.OPEN);
      setPriorityFilter('');
      setCategoryFilter('');
    } else if (filterKey === 'IN_PROGRESS') {
      setStatusFilter(ComplaintStatus.IN_PROGRESS);
      setPriorityFilter('');
      setCategoryFilter('');
    } else if (filterKey === 'RESOLVED') {
      setStatusFilter(ComplaintStatus.RESOLVED);
      setPriorityFilter('');
      setCategoryFilter('');
    } else if (filterKey === 'URGENT_HIGH') {
      setStatusFilter('');
      setPriorityFilter(ComplaintPriority.URGENT);
      setCategoryFilter('');
    } else if (filterKey === 'MAINTENANCE') {
      setActiveTab('maintenance');
    }
  };

  // Reset Filters
  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('');
    setPriorityFilter('');
    setCategoryFilter('');
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    searchQuery || statusFilter || priorityFilter || categoryFilter
  );

  // Dialog actions
  const handleViewDetails = (c: ComplaintDto) => {
    setSelectedComplaint(c);
    setIsDetailsOpen(true);
  };

  const handleUpdateStatus = (c: ComplaintDto) => {
    setSelectedComplaint(c);
    setIsUpdateOpen(true);
  };

  const handleStatusUpdated = (updated: ComplaintDto) => {
    showToast(`Ticket #${String(updated.id).padStart(4, '0')} status successfully updated to ${updated.status}.`);
    fetchComplaints();
    fetchSummary();
    if (selectedComplaint && selectedComplaint.id === updated.id) {
      setSelectedComplaint(updated);
    }
  };

  const handleComplaintCreated = (created: ComplaintDto) => {
    showToast(`Complaint ticket #${String(created.id).padStart(4, '0')} registered successfully.`);
    fetchComplaints();
    fetchSummary();
  };

  return (
    <div className="space-y-6">
      {/* Toast Banner */}
      {toastMessage && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl flex items-center justify-between shadow-sm animate-in fade-in">
          <span className="text-sm font-semibold">{toastMessage}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="text-emerald-600 hover:text-emerald-800 text-xs font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Complaints & Maintenance
            </h1>
            <span className="bg-sky-100 text-sky-800 text-xs px-2.5 py-0.5 rounded-full font-semibold">
              Phase 7F
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Receive, investigate, track, and resolve resident complaints and property maintenance work orders.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              fetchSummary();
              fetchComplaints();
            }}
            disabled={isLoadingComplaints}
            className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition-colors"
            title="Refresh Complaints"
          >
            <RefreshCw className={`w-4 h-4 ${isLoadingComplaints ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm shadow-sm transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Register Complaint</span>
          </button>
        </div>
      </div>

      {/* Top Summary Cards */}
      <ComplaintSummaryCards
        summary={summary}
        isLoading={isLoadingSummary}
        onFilterClick={handleSummaryCardClick}
      />

      {/* Tab Navigation */}
      <div className="border-b border-slate-200">
        <nav className="flex space-x-6">
          <button
            onClick={() => setActiveTab('directory')}
            className={`py-3 px-1 font-semibold text-sm border-b-2 flex items-center gap-2 transition-colors ${
              activeTab === 'directory'
                ? 'border-sky-600 text-sky-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <MessageSquareWarning className="w-4 h-4" />
            <span>Complaint Directory</span>
            <span className="ml-1 text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
              {totalComplaints}
            </span>
          </button>
          <button
            onClick={() => setActiveTab('maintenance')}
            className={`py-3 px-1 font-semibold text-sm border-b-2 flex items-center gap-2 transition-colors ${
              activeTab === 'maintenance'
                ? 'border-sky-600 text-sky-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <Wrench className="w-4 h-4" />
            <span>Maintenance Tracker</span>
            <span className="ml-1 text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
              {summary?.maintenanceCount || 0}
            </span>
          </button>
        </nav>
      </div>

      {/* Main Tab Content */}
      {activeTab === 'directory' ? (
        <div className="space-y-4">
          {error && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4" />
              <span>{error}</span>
            </div>
          )}

          {/* Filter Bar */}
          <ComplaintFilters
            searchQuery={searchQuery}
            onSearchChange={(q) => {
              setSearchQuery(q);
              setPage(1);
            }}
            statusFilter={statusFilter}
            onStatusChange={(s) => {
              setStatusFilter(s);
              setPage(1);
            }}
            priorityFilter={priorityFilter}
            onPriorityChange={(p) => {
              setPriorityFilter(p);
              setPage(1);
            }}
            categoryFilter={categoryFilter}
            onCategoryChange={(c) => {
              setCategoryFilter(c);
              setPage(1);
            }}
            onReset={handleResetFilters}
            hasActiveFilters={hasActiveFilters}
          />

          {/* Table */}
          <ComplaintsTable
            complaints={complaints}
            total={totalComplaints}
            page={page}
            limit={limit}
            onPageChange={(p) => setPage(p)}
            onViewDetails={handleViewDetails}
            onUpdateStatus={handleUpdateStatus}
            isLoading={isLoadingComplaints}
          />
        </div>
      ) : (
        <MaintenanceOverview
          complaints={complaints}
          onSelectCategory={(cat) => {
            setCategoryFilter(cat);
            setActiveTab('directory');
          }}
          onViewTicket={handleViewDetails}
        />
      )}

      {/* Details Dialog */}
      <ComplaintDetailsDialog
        complaint={selectedComplaint}
        isOpen={isDetailsOpen}
        onClose={() => setIsDetailsOpen(false)}
        onUpdateStatus={(c) => {
          setIsDetailsOpen(false);
          handleUpdateStatus(c);
        }}
      />

      {/* Update Status Dialog */}
      <ComplaintUpdateDialog
        complaint={selectedComplaint}
        isOpen={isUpdateOpen}
        onClose={() => setIsUpdateOpen(false)}
        onSuccess={handleStatusUpdated}
      />

      {/* Create Complaint Dialog */}
      <CreateComplaintDialog
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreated={handleComplaintCreated}
      />
    </div>
  );
};
