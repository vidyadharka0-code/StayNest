import React, { useEffect, useState } from "react";
import { memberPortalService } from "../../services/memberPortal.service";
import { MemberProfileData } from "../../types/memberPortal.types";
import { LoadingSpinner } from "../../components/common/LoadingSpinner";
import { ErrorState } from "../../components/common/ErrorState";
import {
  User,
  Shield,
  Phone,
  Mail,
  Home,
  AlertCircle,
  Calendar,
  CheckCircle2,
  HeartHandshake,
} from "lucide-react";

export const MemberProfileViewPage: React.FC = () => {
  const [profile, setProfile] = useState<MemberProfileData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProfile = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await memberPortalService.getProfile();
      setProfile(res.data);
    } catch (err: any) {
      setError(err.message || "Failed to load resident profile");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <LoadingSpinner size="lg" message="Loading your profile details..." />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <ErrorState
          title="Could Not Load Profile"
          message={error || "Profile data not available."}
          onRetry={fetchProfile}
        />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-6">
      {/* Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center font-bold text-2xl border border-sky-200">
            {profile.fullName.charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900">{profile.fullName}</h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>{profile.status}</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>Joined: {profile.joiningDate}</span>
            </p>
          </div>
        </div>

        <div className="bg-slate-50 px-4 py-2 rounded-xl border border-slate-200 text-xs text-slate-600">
          <p className="font-semibold text-slate-800">StayNest Resident ID</p>
          <p className="font-mono text-slate-500">MEMBER-{profile.id.toString().padStart(4, "0")}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Contact Information */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <User className="w-5 h-5 text-sky-600" />
            <h2 className="text-base font-bold text-slate-900">Personal Contact</h2>
          </div>

          <div className="space-y-3 text-sm">
            <div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                Primary Phone Number
              </span>
              <div className="mt-1 flex items-center gap-2 text-slate-900 font-medium">
                <Phone className="w-4 h-4 text-slate-400" />
                <span>{profile.phone}</span>
              </div>
            </div>

            <div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                Email Address
              </span>
              <div className="mt-1 flex items-center gap-2 text-slate-900 font-medium">
                <Mail className="w-4 h-4 text-slate-400" />
                <span>{profile.email || "No email registered"}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Emergency Contact */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <HeartHandshake className="w-5 h-5 text-rose-600" />
            <h2 className="text-base font-bold text-slate-900">Emergency Contact</h2>
          </div>

          <div className="space-y-3 text-sm">
            <div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                Contact Person & Relationship
              </span>
              <p className="mt-1 text-slate-900 font-medium">
                {profile.emergencyContactName ? (
                  <span>
                    {profile.emergencyContactName}{" "}
                    {profile.emergencyContactRelation && (
                      <span className="text-slate-500 font-normal">
                        ({profile.emergencyContactRelation})
                      </span>
                    )}
                  </span>
                ) : (
                  <span className="text-slate-400 italic">Not provided</span>
                )}
              </p>
            </div>

            <div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                Emergency Phone Number
              </span>
              <div className="mt-1 flex items-center gap-2 text-slate-900 font-medium">
                <Phone className="w-4 h-4 text-slate-400" />
                <span>{profile.emergencyContactPhone || "Not provided"}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* KYC & Identity Protection Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <Shield className="w-5 h-5 text-indigo-600" />
          <h2 className="text-base font-bold text-slate-900">Identity Verification & KYC</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
              Identity Proof Type
            </span>
            <p className="mt-1 font-semibold text-slate-800">
              {profile.idProofType || "Government Issued ID"}
            </p>
          </div>

          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
              Protected ID Number
            </span>
            <p className="mt-1 font-mono font-bold text-slate-900 tracking-wider">
              {profile.idProofNumberMasked}
            </p>
          </div>
        </div>

        <div className="bg-indigo-50/70 rounded-lg p-3.5 border border-indigo-100 flex items-start gap-2.5 text-xs text-indigo-900">
          <AlertCircle className="w-4 h-4 text-indigo-600 flex-shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold">Privacy Protection Active:</span> In accordance with
            StayNest data confidentiality rules, your raw identification number is never exposed in
            the browser and remains securely masked in all client responses.
          </div>
        </div>
      </div>

      {/* Current Accommodation Assignment */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <Home className="w-5 h-5 text-emerald-600" />
          <h2 className="text-base font-bold text-slate-900">Current Room & Bed Allocation</h2>
        </div>

        {profile.currentRoom ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 pt-2">
            <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-100">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Floor
              </span>
              <p className="mt-1 text-sm font-bold text-slate-900">
                {profile.currentRoom.floorName}
              </p>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-100">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Room Number
              </span>
              <p className="mt-1 text-sm font-bold text-slate-900">
                Room {profile.currentRoom.roomNumber}
              </p>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-100">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Bed Allocation
              </span>
              <p className="mt-1 text-sm font-bold text-sky-700">
                Bed {profile.currentRoom.bedNumber}
              </p>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-100">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Room Type
              </span>
              <p className="mt-1 text-sm font-bold text-slate-900">
                {profile.currentRoom.sharingType}
              </p>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-100">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Agreed Rent
              </span>
              <p className="mt-1 text-sm font-bold text-emerald-700">
                ₹{profile.currentRoom.agreedMonthlyRent.toLocaleString("en-IN")}/mo
              </p>
            </div>
          </div>
        ) : (
          <div className="text-center py-6 text-sm text-slate-500">
            No active room assignment found. Contact property manager.
          </div>
        )}
      </div>
    </div>
  );
};
