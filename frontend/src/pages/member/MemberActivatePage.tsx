import React, { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { authService } from "../../services/auth.service";
import {
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Home,
  ShieldCheck,
  ArrowRight,
  UserCheck,
  XCircle,
} from "lucide-react";

export const MemberActivatePage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token") || "";

  const [isLoading, setIsLoading] = useState(true);
  const [tokenInfo, setTokenInfo] = useState<{
    email: string;
    maskedEmail: string;
    fullName: string;
  } | null>(null);
  const [tokenError, setTokenError] = useState<string | null>(null);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    async function verifyToken() {
      if (!token) {
        setTokenError("No activation token was provided. Please use the link sent in your invitation email.");
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        const data = await authService.validateActivationToken(token);
        setTokenInfo(data);
      } catch (err: any) {
        const msg =
          err.response?.data?.message ||
          err.message ||
          "This activation link is invalid, expired, or has already been used.";
        setTokenError(msg);
      } finally {
        setIsLoading(false);
      }
    }

    verifyToken();
  }, [token]);

  // Real-time password requirement checks
  const hasLength = password.length >= 8 && password.length <= 100;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);
  const isMatch = password.length > 0 && password === confirmPassword;
  const isPasswordValid = hasLength && hasUpper && hasLower && hasNumber && hasSpecial;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!isPasswordValid) {
      setFormError("Please satisfy all password complexity requirements before continuing.");
      return;
    }

    if (!isMatch) {
      setFormError("Passwords do not match. Please ensure both fields are identical.");
      return;
    }

    try {
      setIsSubmitting(true);
      await authService.activateMember({
        token,
        password,
        confirmPassword,
      });
      setIsSuccess(true);
    } catch (err: any) {
      const msg =
        err.response?.data?.message ||
        err.message ||
        "Failed to activate account. The invitation link may have expired.";
      setFormError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      {/* Brand Header */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-sky-500 text-slate-950 shadow-lg shadow-sky-500/20 mb-4">
          <Home className="w-8 h-8" />
        </div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">StayNest</h1>
        <p className="mt-1 text-sm text-sky-400 font-medium">Resident Account Activation · Bengaluru</p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-slate-800/90 py-8 px-6 sm:px-10 shadow-2xl rounded-2xl border border-slate-700/80 backdrop-blur-sm">
          {/* Loading State */}
          {isLoading && (
            <div className="py-12 text-center">
              <div className="w-10 h-10 border-3 border-sky-500/20 border-t-sky-500 rounded-full animate-spin mx-auto mb-4" />
              <p className="text-sm text-slate-300 font-medium">Validating your invitation link...</p>
            </div>
          )}

          {/* Invalid / Expired Token State */}
          {!isLoading && tokenError && (
            <div className="text-center py-6">
              <div className="w-12 h-12 bg-red-950/80 text-red-400 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-red-800/60">
                <XCircle className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-white mb-2">Invitation Link Invalid or Expired</h2>
              <p className="text-sm text-slate-400 leading-relaxed mb-6">{tokenError}</p>
              <div className="p-4 bg-slate-900/80 rounded-xl border border-slate-700/80 text-left mb-6">
                <p className="text-xs text-slate-300">
                  <span className="font-semibold text-white">Need a new link?</span> Contact your PG administrator or property management to request a fresh invitation link.
                </p>
              </div>
              <Link
                to="/member/login"
                className="w-full inline-flex justify-center items-center py-2.5 px-4 rounded-lg bg-sky-600 hover:bg-sky-500 text-sm font-semibold text-white transition-colors"
              >
                Go to Resident Login
              </Link>
            </div>
          )}

          {/* Successful Activation State */}
          {!isLoading && isSuccess && (
            <div className="text-center py-6">
              <div className="w-14 h-14 bg-emerald-950/80 text-emerald-400 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-emerald-800/60 shadow-lg shadow-emerald-900/30">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">Account Activated!</h2>
              <p className="text-sm text-slate-300 leading-relaxed mb-6">
                Your resident account has been successfully set up with your new password. You can now sign in to access your dashboard.
              </p>
              <button
                type="button"
                onClick={() => navigate("/member/login", { replace: true })}
                className="w-full inline-flex justify-center items-center gap-2 py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white transition-colors shadow-md"
              >
                Proceed to Member Login <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Active Token: Password Setup Form */}
          {!isLoading && !tokenError && !isSuccess && tokenInfo && (
            <div>
              <div className="mb-6">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-950/80 border border-sky-800 text-sky-300 text-xs font-semibold mb-3">
                  <UserCheck className="w-3.5 h-3.5" />
                  Invitation Verified
                </div>
                <h2 className="text-2xl font-bold text-white">Set Your Password</h2>
                <p className="text-sm text-slate-400 mt-1">
                  Welcome, <span className="text-white font-medium">{tokenInfo.fullName}</span>! Please create a strong password for your account ({tokenInfo.maskedEmail}).
                </p>
              </div>

              {formError && (
                <div className="mb-6 p-4 bg-red-950/60 border border-red-800/80 rounded-xl flex items-start gap-3" role="alert">
                  <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-red-200 font-medium leading-relaxed">{formError}</p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                {/* New Password */}
                <div>
                  <label htmlFor="activate-password" className="block text-sm font-semibold text-slate-200 mb-1.5">
                    Create Password
                  </label>
                  <div className="relative rounded-lg shadow-xs">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      id="activate-password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      disabled={isSubmitting}
                      placeholder="••••••••••••"
                      className="block w-full pl-10 pr-10 py-2.5 bg-slate-900 border border-slate-700 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 disabled:opacity-60 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-200 focus:outline-none"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Password Complexity Checklist */}
                <div className="p-3.5 bg-slate-900/80 rounded-xl border border-slate-700/60 space-y-1.5">
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Password Requirements</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                    <div className={`flex items-center gap-1.5 ${hasLength ? "text-emerald-400" : "text-slate-400"}`}>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>8+ characters</span>
                    </div>
                    <div className={`flex items-center gap-1.5 ${hasUpper ? "text-emerald-400" : "text-slate-400"}`}>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Uppercase letter (A-Z)</span>
                    </div>
                    <div className={`flex items-center gap-1.5 ${hasLower ? "text-emerald-400" : "text-slate-400"}`}>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Lowercase letter (a-z)</span>
                    </div>
                    <div className={`flex items-center gap-1.5 ${hasNumber ? "text-emerald-400" : "text-slate-400"}`}>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Number (0-9)</span>
                    </div>
                    <div className={`flex items-center gap-1.5 sm:col-span-2 ${hasSpecial ? "text-emerald-400" : "text-slate-400"}`}>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Special character (!@#$%^&*...)</span>
                    </div>
                  </div>
                </div>

                {/* Confirm Password */}
                <div>
                  <label htmlFor="activate-confirm-password" className="block text-sm font-semibold text-slate-200 mb-1.5">
                    Confirm Password
                  </label>
                  <div className="relative rounded-lg shadow-xs">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      id="activate-confirm-password"
                      type={showConfirmPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      disabled={isSubmitting}
                      placeholder="••••••••••••"
                      className="block w-full pl-10 pr-10 py-2.5 bg-slate-900 border border-slate-700 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 disabled:opacity-60 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-200 focus:outline-none"
                      aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {confirmPassword && !isMatch && (
                    <p className="mt-1.5 text-xs text-red-400">Passwords do not match.</p>
                  )}
                  {confirmPassword && isMatch && (
                    <p className="mt-1.5 text-xs text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Passwords match
                    </p>
                  )}
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isSubmitting || !isPasswordValid || !isMatch}
                  className="w-full flex justify-center items-center py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-sm font-semibold text-white bg-sky-600 hover:bg-sky-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-sky-500 disabled:opacity-50 transition-colors"
                >
                  {isSubmitting ? (
                    <span className="inline-flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                      Activating Account...
                    </span>
                  ) : (
                    "Activate Account & Continue"
                  )}
                </button>
              </form>
            </div>
          )}

          {/* Footer Back Link */}
          <div className="mt-6 pt-6 border-t border-slate-700/80 text-center">
            <Link
              to="/member/login"
              className="text-xs text-slate-400 hover:text-sky-300 font-medium transition-colors"
            >
              Already activated? Go to Resident Sign In
            </Link>
          </div>
        </div>

        {/* Security Footnote */}
        <div className="mt-6 text-center">
          <p className="text-xs text-slate-500 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Cryptographically verified single-use activation link</span>
          </p>
        </div>
      </div>
    </div>
  );
};
export default MemberActivatePage;
