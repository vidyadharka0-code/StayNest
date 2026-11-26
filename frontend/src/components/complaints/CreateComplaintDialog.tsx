import React, { useState, useEffect } from 'react';
import {
  ComplaintDto,
  ComplaintCategory,
  ComplaintPriority,
  CreateComplaintPayload,
  MAINTENANCE_CATEGORIES,
} from '../../types/complaint.types';
import { complaintService } from '../../services/complaint.service';
import { memberService } from '../../services/member.service';
import { floorService } from '../../services/floor.service';
import { MemberListItemDto } from '../../types/member.types';
import { X, RefreshCw, AlertCircle, PlusCircle, Check } from 'lucide-react';

interface CreateComplaintDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (complaint: ComplaintDto) => void;
}

interface RoomOption {
  id: number;
  roomNumber: string;
  floorNumber: number;
}

export const CreateComplaintDialog: React.FC<CreateComplaintDialogProps> = ({
  isOpen,
  onClose,
  onCreated,
}) => {
  const [members, setMembers] = useState<MemberListItemDto[]>([]);
  const [rooms, setRooms] = useState<RoomOption[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(false);

  // Form State
  const [selectedMemberId, setSelectedMemberId] = useState<string>('');
  const [selectedRoomId, setSelectedRoomId] = useState<string>('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ComplaintCategory>(MAINTENANCE_CATEGORIES[0]);
  const [priority, setPriority] = useState<ComplaintPriority>(ComplaintPriority.MEDIUM);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load active members and all rooms
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    const fetchData = async () => {
      try {
        setIsLoadingData(true);
        setError(null);

        // Fetch active members
        const membersRes = await memberService.getMembers({ limit: 100, status: 'ACTIVE' });
        const memberList = membersRes.data?.members || [];
        if (isMounted) setMembers(memberList);

        // Fetch all floors and rooms
        const floorsRes = await floorService.getAllFloors();
        const floorsList = floorsRes.data?.floors || [];
        
        const allRooms: RoomOption[] = [];
        for (const f of floorsList) {
          try {
            const floorRoomsRes = await floorService.getFloorRooms(f.id);
            const rList = floorRoomsRes.data?.rooms || [];
            rList.forEach((r: any) => {
              allRooms.push({
                id: r.id,
                roomNumber: r.roomNumber,
                floorNumber: f.floorNumber,
              });
            });
          } catch (e) {
            console.error(`Failed to load rooms for floor ${f.id}:`, e);
          }
        }

        allRooms.sort((a, b) => a.roomNumber.localeCompare(b.roomNumber, undefined, { numeric: true }));
        if (isMounted) setRooms(allRooms);
      } catch (err: any) {
        console.error('Failed to load dialog options:', err);
        if (isMounted) setError('Failed to load members or rooms. Please try again.');
      } finally {
        if (isMounted) setIsLoadingData(false);
      }
    };

    fetchData();

    setSelectedMemberId('');
    setSelectedRoomId('');
    setTitle('');
    setDescription('');
    setCategory(ComplaintCategory.PLUMBING);
    setPriority(ComplaintPriority.MEDIUM);

    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  const handleMemberChange = (memberId: string) => {
    setSelectedMemberId(memberId);
    if (!memberId) return;

    const member = members.find((m) => m.id === Number(memberId));
    if (member?.currentAssignment?.roomId) {
      setSelectedRoomId(String(member.currentAssignment.roomId));
    }
  };

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedMemberId) {
      setError('Please select a member.');
      return;
    }
    if (!selectedRoomId) {
      setError('Please select a room.');
      return;
    }
    if (!title.trim()) {
      setError('Please provide a complaint title.');
      return;
    }
    if (!description.trim()) {
      setError('Please provide a detailed description.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);

      const payload: CreateComplaintPayload = {
        memberId: Number(selectedMemberId),
        roomId: Number(selectedRoomId),
        title: title.trim(),
        description: description.trim(),
        category,
        priority,
      };

      const res = await complaintService.createComplaint(payload);
      onCreated(res.data);
      onClose();
    } catch (err: any) {
      console.error('Failed to create complaint:', err);
      setError(err?.response?.data?.message || err?.message || 'Failed to create complaint ticket');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div
        className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center">
              <PlusCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Register New Complaint</h3>
              <p className="text-xs text-slate-500">Record a tenant or facility issue</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 flex items-start gap-2 text-rose-700 text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Member & Room Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Select Member <span className="text-rose-500">*</span>
              </label>
              <select
                value={selectedMemberId}
                onChange={(e) => handleMemberChange(e.target.value)}
                disabled={isLoadingData}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 disabled:bg-slate-100"
              >
                <option value="">-- Choose Member --</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.fullName} {m.currentAssignment ? `(Room ${m.currentAssignment.roomNumber})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Select Room <span className="text-rose-500">*</span>
              </label>
              <select
                value={selectedRoomId}
                onChange={(e) => setSelectedRoomId(e.target.value)}
                disabled={isLoadingData}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 disabled:bg-slate-100"
              >
                <option value="">-- Choose Room --</option>
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    Room {r.roomNumber} (Floor {r.floorNumber})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Category & Priority */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Category <span className="text-rose-500">*</span>
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ComplaintCategory)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
              >
                <option value={ComplaintCategory.PLUMBING}>Plumbing</option>
                <option value={ComplaintCategory.ELECTRICAL}>Electrical</option>
                <option value={ComplaintCategory.WIFI}>Wi-Fi</option>
                <option value={ComplaintCategory.CLEANING}>Cleaning</option>
                <option value={ComplaintCategory.CARPENTRY}>Carpentry</option>
                <option value={ComplaintCategory.FOOD}>Food / Mess</option>
                <option value={ComplaintCategory.OTHER}>Other</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Priority <span className="text-rose-500">*</span>
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as ComplaintPriority)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
              >
                <option value={ComplaintPriority.LOW}>Low</option>
                <option value={ComplaintPriority.MEDIUM}>Medium</option>
                <option value={ComplaintPriority.HIGH}>High</option>
                <option value={ComplaintPriority.URGENT}>Urgent</option>
              </select>
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
              Title / Subject <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Geyser leaking in bathroom 204"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
              Detailed Description <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide exact details of the issue..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
            />
          </div>

          {/* Footer actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              {isSubmitting ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Check className="w-4 h-4" />
              )}
              <span>Create Ticket</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
