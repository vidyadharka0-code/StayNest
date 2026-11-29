import React, { useState } from "react";
import { Link } from "react-router-dom";
import { authService } from "../../services/auth.service";
import {
  Mail,
  AlertCircle,
  Home,
  ShieldCheck,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";

export const MemberForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [devPreviewUrl, setDevPreviewUrl] = useState<string | undefined>(undefined);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!email.trim()) {
      setErrorMessage("Please enter your registered resident email address.");
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await authService.requestPasswordReset(email.trim());
      setFeedbackMessage(
        res.message || "If an eligible account exists for this email, password reset instructions will be sent."
      );
      if (res.devPreviewUrl) {
        setDevPreviewUrl(res.devPreviewUrl);
      }
      setSubmitted(true);
    } catch (err: any) {
      // In case of unexpected network or rate limiting error
      const msg =
        err.response?.data?.message ||
        err.message ||
        "An unexpected error occurred while requesting password reset. Please try again.";
      setErrorMessage(msg);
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
        <p className="mt-1 text-sm text-sky-400 font-medium">Resident Password Recovery · Bengaluru</p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-slate-800/90 py-8 px-6 sm:px-10 shadow-2xl rounded-2xl border border-slate-700/80 backdrop-blur-sm">
          {!submitted ? (
            <div>
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-white">Forgot Password?</h2>
                <p className="text-sm text-slate-400 mt-1">
                  Enter your registered resident email address and we'll send you instructions to reset your password.
                </p>
              </div>

              {errorMessage && (
                <div
                  className="mb-6 p-4 bg-red-950/60 border border-red-800/80 rounded-xl flex items-start gap-3"
                  role="alert"
                >
                  <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-red-200 font-medium leading-relaxed">{errorMessage}</p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                <div>
                  <label htmlFor="forgot-email" className="block text-sm font-semibold text-slate-200 mb-1.5">
                    Resident Email Address
                  </label>
                  <div className="relative rounded-lg shadow-xs">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Mail className="w-4 h-4" />
                    </div>
                    <input
                      id="forgot-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="resident@example.com"
                      disabled={isSubmitting}
                      className="block w-full pl-10 pr-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 disabled:opacity-60 transition-colors"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full flex justify-center items-center py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-sm font-semibold text-white bg-sky-600 hover:bg-sky-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-sky-500 disabled:opacity-50 transition-colors"
                >
                  {isSubmitting ? (
                    <span className="inline-flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                      Sending Instructions...
                    </span>
                  ) : (
                    "Send Reset Instructions"
                  )}
                </button>
              </form>
            </div>
          ) : (
            <div className="text-center py-4">
              <div className="w-14 h-14 bg-emerald-950/80 text-emerald-400 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-emerald-800/60 shadow-lg shadow-emerald-900/30">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">Check Your Inbox</h2>
              <p className="text-sm text-slate-300 leading-relaxed mb-6">{feedbackMessage}</p>

              <div className="p-4 bg-slate-900/80 rounded-xl border border-slate-700/80 text-left mb-6 text-xs text-slate-400 space-y-2">
                <p>
                  • If the email exists in our system, you will receive an email with a 30-minute password reset link.
                </p>
                <p>• Be sure to check your spam or junk folder if you don't see it within a couple minutes.</p>
              </div>

              {devPreviewUrl && (
                <div className="p-3 bg-amber-950/40 border border-amber-800/60 rounded-xl text-left mb-6">
                  <p className="text-xs font-semibold text-amber-300 mb-1 flex items-center gap-1.5">
                    <ExternalLink className="w-3.5 h-3.5" />
                    Dev Preview URL (Dev/Test Mode Only)
                  </p>
                  <a
                    href={devPreviewUrl}
                    className="text-xs text-amber-400 hover:underline break-all font-mono"
                  >
                    {devPreviewUrl}
                  </a>
                </div>
              )}

              <Link
                to="/member/login"
                className="w-full inline-flex justify-center items-center gap-2 py-2.5 px-4 rounded-lg bg-slate-700 hover:bg-slate-600 text-sm font-semibold text-white transition-colors"
              >
                <ArrowLeft className="w-4 h-4" /> Return to Resident Login
              </Link>
            </div>
          )}

          {/* Footer Back Link */}
          {!submitted && (
            <div className="mt-6 pt-6 border-t border-slate-700/80 text-center">
              <Link
                to="/member/login"
                className="text-xs text-slate-400 hover:text-sky-300 font-medium transition-colors inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Resident Login
              </Link>
            </div>
          )}
        </div>

        {/* Security Notice */}
        <div className="mt-6 text-center">
          <p className="text-xs text-slate-500 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Anti-enumeration protected password recovery system</span>
          </p>
        </div>
      </div>
    </div>
  );
};
export default MemberForgotPasswordPage;
