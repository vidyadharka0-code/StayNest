import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { memberService } from '../services/member.service';
import { MemberProfileDto, UpdateMemberPayload } from '../types/member.types';
import { MemberForm } from '../components/members/MemberForm';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorState } from '../components/common/ErrorState';
import { ArrowLeft, Edit3 } from 'lucide-react';

export const EditMemberPage: React.FC = () => {
  const { memberId } = useParams<{ memberId: string }>();
  const navigate = useNavigate();

  const [member, setMember] = useState<MemberProfileDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!memberId) return;

    let isMounted = true;
    const fetchMember = async () => {
      try {
        setIsLoading(true);
        setErrorMessage(null);
        const res = await memberService.getMemberById(Number(memberId));
        if (isMounted) {
          setMember(res.data.member);
        }
      } catch (err: any) {
        if (isMounted) {
          setErrorMessage(
            err.response?.data?.message || err.message || 'Failed to load member for editing'
          );
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchMember();

    return () => {
      isMounted = false;
    };
  }, [memberId]);

  const handleUpdate = async (values: UpdateMemberPayload) => {
    if (!memberId) return;
    await memberService.updateMember(Number(memberId), values);
    navigate(`/members/${memberId}`);
  };

  if (isLoading) {
    return (
      <div className="py-20 text-center">
        <LoadingSpinner size="lg" message="Loading member details for editing..." />
      </div>
    );
  }

  if (errorMessage || !member) {
    return (
      <div className="max-w-xl mx-auto py-10">
        <ErrorState
          title="Member Not Found"
          message={errorMessage || 'The requested member could not be retrieved.'}
          onRetry={() => window.location.reload()}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Top Navigation */}
      <button
        type="button"
        onClick={() => navigate(`/members/${member.id}`)}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to {member.fullName}&apos;s Profile</span>
      </button>

      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
            <Edit3 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Edit Member Profile
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Editing profile for #{member.id} • {member.fullName}
            </p>
          </div>
        </div>
      </div>

      {/* Form */}
      <MemberForm
        isEditing
        initialValues={{
          fullName: member.fullName,
          phone: member.phone,
          email: member.email,
          idProofType: member.idProofType as any,
          idProofNumber: '',
          idProofNumberMasked: member.idProofNumberMasked,
          emergencyContactName: member.emergencyContactName,
          emergencyContactRelation: member.emergencyContactRelation,
          emergencyContactPhone: member.emergencyContactPhone,
        }}
        onSubmit={handleUpdate}
        onCancel={() => navigate(`/members/${member.id}`)}
        submitButtonText="Save Changes"
      />
    </div>
  );
};
