import React from 'react';
import { useNavigate } from 'react-router-dom';
import { memberService } from '../services/member.service';
import { CreateMemberPayload } from '../types/member.types';
import { MemberForm } from '../components/members/MemberForm';
import { ArrowLeft, UserPlus } from 'lucide-react';

export const RegisterMemberPage: React.FC = () => {
  const navigate = useNavigate();

  const handleRegister = async (values: CreateMemberPayload) => {
    const res = await memberService.registerMember(values);
    navigate(`/members/${res.data.member.id}`);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Top Navigation */}
      <button
        type="button"
        onClick={() => navigate('/members')}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Member Directory</span>
      </button>

      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
            <UserPlus className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Register New Member
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Add a new tenant to your PG property. Bed allocation can be completed upon registration.
            </p>
          </div>
        </div>
      </div>

      {/* Registration Form */}
      <MemberForm
        onSubmit={handleRegister as any}
        onCancel={() => navigate('/members')}
        submitButtonText="Register Member"
      />
    </div>
  );
};
