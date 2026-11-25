import React, { useState } from 'react';
import { 
  CreateMemberPayload, 
  UpdateMemberPayload, 
  IdProofType 
} from '../../types/member.types';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { 
  User, 
  Phone, 
  Mail, 
  ShieldCheck, 
  Users, 
  AlertCircle, 
  CheckCircle2 
} from 'lucide-react';

interface MemberFormProps {
  initialValues?: Partial<CreateMemberPayload> & { idProofNumberMasked?: string };
  isEditing?: boolean;
  onSubmit: (values: CreateMemberPayload | UpdateMemberPayload) => Promise<void>;
  onCancel: () => void;
  submitButtonText?: string;
}

export const MemberForm: React.FC<MemberFormProps> = ({
  initialValues,
  isEditing = false,
  onSubmit,
  onCancel,
  submitButtonText = isEditing ? 'Save Changes' : 'Register Member',
}) => {
  const [fullName, setFullName] = useState(initialValues?.fullName || '');
  const [phone, setPhone] = useState(initialValues?.phone || '');
  const [email, setEmail] = useState(initialValues?.email || '');
  const [idProofType, setIdProofType] = useState<IdProofType>(
    initialValues?.idProofType || 'Aadhaar'
  );
  const [idProofNumber, setIdProofNumber] = useState(
    initialValues?.idProofNumber || ''
  );
  const [emergencyContactName, setEmergencyContactName] = useState(
    initialValues?.emergencyContactName || ''
  );
  const [emergencyContactRelation, setEmergencyContactRelation] = useState(
    initialValues?.emergencyContactRelation || ''
  );
  const [emergencyContactPhone, setEmergencyContactPhone] = useState(
    initialValues?.emergencyContactPhone || ''
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const idTypes: IdProofType[] = [
    'Aadhaar',
    'PAN',
    'Passport',
    'Driving License',
    'Voter ID',
    'Other',
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    // Basic validation
    if (!fullName.trim() || fullName.trim().length < 2) {
      setErrorMessage('Full name must be at least 2 characters.');
      return;
    }

    const cleanPhone = phone.replace(/[\s\-\(\)]/g, '');
    if (!/^[6-9]\d{9}$/.test(cleanPhone.startsWith('+91') ? cleanPhone.slice(3) : cleanPhone)) {
      setErrorMessage('Please provide a valid 10-digit Indian mobile number.');
      return;
    }

    const cleanEmergencyPhone = emergencyContactPhone.replace(/[\s\-\(\)]/g, '');
    if (!/^[6-9]\d{9}$/.test(cleanEmergencyPhone.startsWith('+91') ? cleanEmergencyPhone.slice(3) : cleanEmergencyPhone)) {
      setErrorMessage('Please provide a valid 10-digit mobile number for emergency contact.');
      return;
    }

    if (!isEditing && (!idProofNumber.trim() || idProofNumber.trim().length < 4)) {
      setErrorMessage('ID proof number must be at least 4 characters.');
      return;
    }

    if (!emergencyContactName.trim() || !emergencyContactRelation.trim()) {
      setErrorMessage('Emergency contact name and relation are required.');
      return;
    }

    try {
      setIsSubmitting(true);
      if (isEditing) {
        await onSubmit({
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim() || null,
          emergencyContactName: emergencyContactName.trim(),
          emergencyContactRelation: emergencyContactRelation.trim(),
          emergencyContactPhone: emergencyContactPhone.trim(),
        });
      } else {
        await onSubmit({
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim() || null,
          idProofType,
          idProofNumber: idProofNumber.trim(),
          emergencyContactName: emergencyContactName.trim(),
          emergencyContactRelation: emergencyContactRelation.trim(),
          emergencyContactPhone: emergencyContactPhone.trim(),
        });
      }
    } catch (err: any) {
      const serverMsg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        'Failed to save member details.';
      setErrorMessage(serverMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-6">
      {/* Error Alert Box */}
      {errorMessage && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-600 mt-0.5 flex-shrink-0" />
          <span className="font-semibold">{errorMessage}</span>
        </div>
      )}

      {/* Section 1: Personal Information */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <User className="w-5 h-5 text-indigo-600" />
          <div>
            <h2 className="text-sm font-bold text-slate-900">Personal Information</h2>
            <p className="text-xs text-slate-500">Member contact details and identification</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Full Name */}
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Full Legal Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={150}
              placeholder="e.g. Aarav Sharma"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
            />
          </div>

          {/* Phone Number */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
              <Phone className="w-3.5 h-3.5 text-slate-400" />
              <span>Mobile Phone <span className="text-rose-500">*</span></span>
            </label>
            <input
              type="tel"
              required
              placeholder="e.g. 9876543210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
            />
            <p className="text-[11px] text-slate-400 mt-0.5">10-digit Indian mobile number</p>
          </div>

          {/* Email Address */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
              <Mail className="w-3.5 h-3.5 text-slate-400" />
              <span>Email Address (Optional)</span>
            </label>
            <input
              type="email"
              placeholder="e.g. aarav.sharma@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
            />
          </div>
        </div>
      </div>

      {/* Section 2: Identification & KYC */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <ShieldCheck className="w-5 h-5 text-indigo-600" />
          <div>
            <h2 className="text-sm font-bold text-slate-900">Identification & KYC</h2>
            <p className="text-xs text-slate-500">Government identity reference for property records</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* ID Proof Type */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              ID Proof Type {isEditing ? <span className="text-slate-400 font-normal">(Immutable)</span> : <span className="text-rose-500">*</span>}
            </label>
            <select
              disabled={isEditing}
              value={idProofType}
              onChange={(e) => setIdProofType(e.target.value as IdProofType)}
              className={`w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 font-medium ${
                isEditing
                  ? 'bg-slate-50 text-slate-500 cursor-not-allowed border-slate-200'
                  : 'bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500'
              }`}
            >
              {idTypes.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          {/* ID Proof Number */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              ID Proof Document Number {isEditing ? <span className="text-slate-400 font-normal">(Immutable)</span> : <span className="text-rose-500">*</span>}
            </label>
            <input
              type="text"
              required={!isEditing}
              disabled={isEditing}
              readOnly={isEditing}
              minLength={4}
              maxLength={50}
              placeholder="e.g. 12-digit Aadhaar / PAN"
              value={isEditing ? (initialValues?.idProofNumberMasked || '••••••••') : idProofNumber}
              onChange={(e) => setIdProofNumber(e.target.value)}
              className={`w-full px-3.5 py-2 text-sm rounded-xl border font-medium font-mono ${
                isEditing
                  ? 'bg-slate-50 text-slate-500 cursor-not-allowed border-slate-200'
                  : 'border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500'
              }`}
            />
            {isEditing ? (
              <p className="text-[11px] text-amber-700 font-medium mt-1">
                🔒 KYC proof is verified & immutable. For corrections, contact property management.
              </p>
            ) : (
              <p className="text-[11px] text-slate-400 mt-0.5">
                Securely stored; masked as XXXXXXXX1234 in public UI
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Section 3: Emergency Contact Details */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <Users className="w-5 h-5 text-indigo-600" />
          <div>
            <h2 className="text-sm font-bold text-slate-900">Emergency Contact</h2>
            <p className="text-xs text-slate-500">Primary family or guardian contact for emergencies</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Contact Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Contact Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={150}
              placeholder="e.g. Suresh Sharma"
              value={emergencyContactName}
              onChange={(e) => setEmergencyContactName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
            />
          </div>

          {/* Contact Relation */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Relationship <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={50}
              placeholder="e.g. Father, Mother, Guardian"
              value={emergencyContactRelation}
              onChange={(e) => setEmergencyContactRelation(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
            />
          </div>

          {/* Contact Phone */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
              <Phone className="w-3.5 h-3.5 text-slate-400" />
              <span>Contact Mobile <span className="text-rose-500">*</span></span>
            </label>
            <input
              type="tel"
              required
              placeholder="e.g. 9876543211"
              value={emergencyContactPhone}
              onChange={(e) => setEmergencyContactPhone(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
            />
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
        >
          {isSubmitting ? (
            <>
              <LoadingSpinner size="sm" />
              <span>Saving...</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4" />
              <span>{submitButtonText}</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
};
