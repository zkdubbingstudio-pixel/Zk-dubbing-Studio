import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, AlertCircle, LogIn } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { signInWithGoogle, isAuthorizedAdmin } from '../lib/authService';

export default function AuthModal() {
  const { isAuthModalOpen, setAuthModalOpen, setUser, setAuthSuccessMessage, authError, setAuthError } = useAuthStore();
  const navigate = useNavigate();

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isAuthModalOpen) return null;

  const displayError = error || authError;

  const handleGoogleSignIn = async () => {
    setError(null);
    setAuthError(null);
    setIsLoading(true);

    try {
      const user = await signInWithGoogle();
      setUser(user);

      const isOwner = user.role === 'owner' || isAuthorizedAdmin(user.email);
      const welcomeText = isOwner
        ? 'Welcome back, Studio Owner! Admin access activated.'
        : `Welcome, ${user.displayName || user.name || 'Anime Fan'}!`;

      setAuthSuccessMessage(welcomeText);
      setAuthModalOpen(false);
      navigate('/', { replace: true });
    } catch (err: any) {
      const fbCode = err?.code || 'auth/unknown';
      const fbMsg = err?.message || String(err || '');
      console.error('[Google Sign-In Error]', { code: fbCode, message: fbMsg, err });

      if (fbCode === 'auth/popup-closed-by-user') {
        setError('Sign-in popup was closed before completing. Please try again.');
      } else if (fbCode === 'auth/popup-blocked') {
        setError('Pop-up blocked by browser. Please allow pop-ups for this site and try again.');
      } else if (fbCode === 'auth/network-request-failed') {
        setError('Network error during Google Sign-In. Please check your internet connection.');
      } else {
        setError(`[${fbCode}] ${fbMsg}`);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    if (isLoading) return;
    setError(null);
    setAuthError(null);
    setAuthModalOpen(false);
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/85 backdrop-blur-md transition-opacity" onClick={handleClose} />

      {/* Cyber Auth Card */}
      <div className="relative w-full max-w-sm bg-[#070b14] border border-[#00e5ff]/30 rounded-3xl p-6 sm:p-8 shadow-[0_0_50px_rgba(0,229,255,0.25)] z-10 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-32 bg-[#00e5ff]/15 rounded-full blur-[70px] pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10 relative z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#00e5ff]/15 border border-[#00e5ff]/40 flex items-center justify-center text-[#00e5ff] shadow-[0_0_15px_rgba(0,229,255,0.35)]">
              <LogIn className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-white tracking-tight flex items-center gap-1.5">
                ZK Voice Hub
                <span className="w-2 h-2 rounded-full bg-[#00e5ff] shadow-[0_0_8px_#00e5ff]" />
              </h3>
              <p className="text-[11px] text-white/50 uppercase tracking-widest font-bold">
                Google Authentication
              </p>
            </div>
          </div>

          <button
            onClick={handleClose}
            className="p-1.5 rounded-xl text-white/50 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Error Alert */}
        {displayError && (
          <div className="mt-4 p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs flex items-start gap-2.5 animate-in fade-in relative z-10">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
            <div className="flex-1 leading-relaxed">{displayError}</div>
          </div>
        )}

        {/* Google Sign In Body */}
        <div className="mt-6 space-y-5 relative z-10 text-center">
          <div className="space-y-2">
            <h4 className="text-base font-bold text-white">Sign in to your account</h4>
            <p className="text-xs text-white/60 leading-relaxed">
              Access continue watching, personalized favorites, and studio features securely with Google.
            </p>
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isLoading}
            className="w-full py-3.5 px-4 rounded-2xl bg-white hover:bg-gray-100 text-black font-extrabold text-xs sm:text-sm flex items-center justify-center gap-3 shadow-[0_0_25px_rgba(255,255,255,0.25)] transition-all transform hover:scale-[1.02] active:scale-[0.98] cursor-pointer disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <div className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin" />
                <span>Connecting to Google...</span>
              </>
            ) : (
              <>
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>Continue with Google</span>
              </>
            )}
          </button>

          <p className="text-[11px] text-white/40 pt-2">
            By signing in, you agree to secure Google OAuth authentication. Only <span className="text-cyan-300 font-mono">zkdubbingstudio@gmail.com</span> has admin access.
          </p>
        </div>
      </div>
    </div>
  );
}
