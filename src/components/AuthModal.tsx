import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  User as UserIcon,
  Eye,
  EyeOff,
  X,
  ShieldCheck,
  AlertCircle,
  UserPlus,
  LogIn,
  CheckCircle2,
  KeyRound,
  ArrowLeft
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import {
  signInWithFirebase,
  signUpWithFirebase,
  sendFirebasePasswordReset,
  signInWithGoogle,
  isAuthorizedAdmin
} from '../lib/authService';

type AuthTab = 'signin' | 'signup' | 'forgot';

export default function AuthModal() {
  const { isAuthModalOpen, setAuthModalOpen, setUser, setAuthSuccessMessage, authError, setAuthError } = useAuthStore();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<AuthTab>('signin');

  // Form fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [agreeTerms, setAgreeTerms] = useState(false);

  // Password visibility toggles
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Status & Feedback
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetSuccess, setResetSuccess] = useState(false);
  const [signUpSuccessMsg, setSignUpSuccessMsg] = useState(false);

  if (!isAuthModalOpen) return null;

  const isOwnerEmail = isAuthorizedAdmin(email);
  const displayError = error || authError;

  const formatAuthError = (err: any): string => {
    const fbCode = err?.code || 'auth/unknown';
    const fbMsg = err?.message || String(err || 'Authentication failed.');
    return `[${fbCode}] ${fbMsg}`;
  };

  const resetFormState = () => {
    setError(null);
    setAuthError(null);
    setResetSuccess(false);
    setSignUpSuccessMsg(false);
  };

  const switchTab = (tab: AuthTab) => {
    resetFormState();
    setActiveTab(tab);
  };

  const handleClose = () => {
    if (isLoading) return;
    resetFormState();
    setAuthModalOpen(false);
  };

  // 1. Handle Sign In
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setAuthError(null);

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError('[auth/invalid-email] Please enter your email address.');
      return;
    }
    if (!password) {
      setError('[auth/missing-password] Please enter your password.');
      return;
    }

    setIsLoading(true);
    try {
      const user = await signInWithFirebase(cleanEmail, password);
      setUser(user);

      const isOwner = user.role === 'owner' || isAuthorizedAdmin(user.email);
      const welcomeText = isOwner
        ? 'Welcome back, Studio Owner! Admin access activated.'
        : `Welcome back, ${user.displayName || user.name || 'Anime Fan'}!`;

      setAuthSuccessMessage(welcomeText);
      setAuthModalOpen(false);
      setEmail('');
      setPassword('');
      navigate('/', { replace: true });
    } catch (err: any) {
      console.error('[Firebase Auth Error - Sign In]', err);
      setError(formatAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  // 2. Handle Sign Up
  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setAuthError(null);

    const cleanName = fullName.trim();
    const cleanEmail = email.trim();

    if (!cleanName) {
      setError('[auth/invalid-display-name] Please enter your Full Name.');
      return;
    }
    if (!cleanEmail) {
      setError('[auth/invalid-email] Please enter your email address.');
      return;
    }
    if (!password) {
      setError('[auth/missing-password] Please enter a password.');
      return;
    }
    if (password.length < 6) {
      setError('[auth/weak-password] Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('[auth/password-mismatch] Passwords do not match.');
      return;
    }
    if (!agreeTerms) {
      setError('[auth/terms-required] You must agree to the Terms & Privacy Policy to create an account.');
      return;
    }

    setIsLoading(true);
    try {
      const user = await signUpWithFirebase(cleanEmail, password, cleanName);
      setUser(user);
      setSignUpSuccessMsg(true);

      const isOwner = user.role === 'owner' || isAuthorizedAdmin(user.email);
      const welcomeText = isOwner
        ? 'Owner account created successfully with full administrative access.'
        : `Account created successfully! A verification email has been sent to ${cleanEmail}.`;

      setAuthSuccessMessage(welcomeText);
      setTimeout(() => {
        setAuthModalOpen(false);
        navigate('/', { replace: true });
      }, 1500);
    } catch (err: any) {
      console.error('[Firebase Auth Error - Sign Up]', err);
      setError(formatAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  // 3. Handle Forgot Password
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setAuthError(null);
    setResetSuccess(false);

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError('[auth/invalid-email] Please enter your email address to receive reset instructions.');
      return;
    }

    setIsLoading(true);
    try {
      await sendFirebasePasswordReset(cleanEmail);
      setResetSuccess(true);
    } catch (err: any) {
      console.error('[Firebase Auth Error - Forgot Password]', err);
      setError(formatAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  // 4. Handle Google Sign-In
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
      const currentDomain = typeof window !== 'undefined' ? window.location.hostname : '';
      if (fbCode === 'auth/unauthorized-domain' || fbMsg.includes('unauthorized-domain') || fbMsg.includes('unauthorized domain')) {
        setError(`Domain not authorized for Google Sign-In (${currentDomain}). Please add this domain in Firebase Console -> Authentication -> Settings -> Authorized domains, or use Email / Password sign in.`);
      } else if (fbCode === 'auth/popup-closed-by-user') {
        setError('Sign-in popup was closed before completing. Please try again.');
      } else if (fbCode === 'auth/popup-blocked') {
        setError('Pop-up blocked by browser. Please allow pop-ups for this site.');
      } else {
        setError(`[${fbCode}] ${fbMsg}`);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/85 backdrop-blur-md transition-opacity" onClick={handleClose} />

      {/* Cyber Auth Card */}
      <div className="relative w-full max-w-md bg-[#070b14] border border-[#00e5ff]/30 rounded-3xl p-6 sm:p-8 shadow-[0_0_50px_rgba(0,229,255,0.25)] z-10 overflow-hidden animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto custom-scrollbar">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-72 h-36 bg-[#00e5ff]/15 rounded-full blur-[80px] pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10 relative z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#00e5ff]/15 border border-[#00e5ff]/40 flex items-center justify-center text-[#00e5ff] shadow-[0_0_15px_rgba(0,229,255,0.35)]">
              {activeTab === 'forgot' ? (
                <KeyRound className="w-5 h-5" />
              ) : activeTab === 'signup' ? (
                <UserPlus className="w-5 h-5" />
              ) : (
                <LogIn className="w-5 h-5" />
              )}
            </div>
            <div>
              <h3 className="text-lg font-black text-white tracking-tight flex items-center gap-1.5">
                ZK Voice Hub
                <span className="w-2 h-2 rounded-full bg-[#00e5ff] shadow-[0_0_8px_#00e5ff]" />
              </h3>
              <p className="text-[11px] text-white/50 uppercase tracking-widest font-bold">
                Cyberpunk Anime Portal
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

        {/* Auth Tabs Switcher */}
        {activeTab !== 'forgot' && (
          <div className="mt-5 grid grid-cols-2 p-1 rounded-2xl bg-white/5 border border-white/10 relative z-10">
            <button
              type="button"
              onClick={() => switchTab('signin')}
              className={`py-2.5 text-xs font-black uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${
                activeTab === 'signin'
                  ? 'bg-gradient-to-r from-[#00e5ff] to-[#00b4d8] text-black shadow-[0_0_15px_rgba(0,229,255,0.4)]'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Login</span>
            </button>

            <button
              type="button"
              onClick={() => switchTab('signup')}
              className={`py-2.5 text-xs font-black uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${
                activeTab === 'signup'
                  ? 'bg-gradient-to-r from-[#00e5ff] to-[#00b4d8] text-black shadow-[0_0_15px_rgba(0,229,255,0.4)]'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Sign Up</span>
            </button>
          </div>
        )}

        {/* Owner Account Notice */}
        {isOwnerEmail && activeTab !== 'forgot' && (
          <div className="mt-4 p-3 rounded-xl bg-[#00e5ff]/15 border border-[#00e5ff]/40 text-[#00e5ff] text-xs flex items-center gap-2.5 relative z-10">
            <ShieldCheck className="w-4 h-4 shrink-0 text-[#00e5ff]" />
            <div>
              <span className="font-black uppercase tracking-wider block text-[10px]">Studio Owner Account</span>
              <span className="text-white/80 text-[11px]">Authorized email unlocks Admin Panel privileges.</span>
            </div>
          </div>
        )}

        {/* Error Alert */}
        {displayError && (
          <div className="mt-4 p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs flex items-start gap-2.5 relative z-10">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
            <div className="flex-1 leading-relaxed">{displayError}</div>
          </div>
        )}

        {/* Success Alert */}
        {signUpSuccessMsg && (
          <div className="mt-4 p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-start gap-2.5 relative z-10">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
            <div className="flex-1 leading-relaxed">
              Account created successfully! A verification email has been sent.
            </div>
          </div>
        )}

        {/* ----------------- LOGIN TAB ----------------- */}
        {activeTab === 'signin' && (
          <form onSubmit={handleSignIn} className="mt-5 space-y-4 relative z-10">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-white/80 uppercase tracking-wider">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white/40">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  required
                  autoComplete="email"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/30 text-sm focus:outline-none focus:border-[#00e5ff] focus:ring-1 focus:ring-[#00e5ff] transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-white/80 uppercase tracking-wider">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => switchTab('forgot')}
                  className="text-[11px] text-[#00e5ff] hover:text-[#38bdf8] transition-colors cursor-pointer font-semibold"
                >
                  Forgot Password?
                </button>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white/40">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  autoComplete="current-password"
                  className="w-full pl-10 pr-10 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/30 text-sm focus:outline-none focus:border-[#00e5ff] focus:ring-1 focus:ring-[#00e5ff] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-white/40 hover:text-white transition-colors cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me Checkbox */}
            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 cursor-pointer text-white/70 hover:text-white">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded bg-white/10 border-white/20 text-[#00e5ff] focus:ring-0 cursor-pointer"
                />
                <span>Remember Me</span>
              </label>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-[#00e5ff] to-[#00b4d8] text-black font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(0,229,255,0.4)] hover:shadow-[0_0_30px_rgba(0,229,255,0.6)] transition-all cursor-pointer disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                    <span>Logging In...</span>
                  </>
                ) : (
                  <>
                    <LogIn className="w-4 h-4" />
                    <span>Login</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* ----------------- SIGN UP TAB ----------------- */}
        {activeTab === 'signup' && (
          <form onSubmit={handleSignUp} className="mt-5 space-y-3.5 relative z-10">
            <div className="space-y-1">
              <label className="block text-xs font-bold text-white/80 uppercase tracking-wider">
                Full Name
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white/40">
                  <UserIcon className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  required
                  autoComplete="name"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/30 text-sm focus:outline-none focus:border-[#00e5ff] focus:ring-1 focus:ring-[#00e5ff] transition-all"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-white/80 uppercase tracking-wider">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white/40">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  required
                  autoComplete="email"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/30 text-sm focus:outline-none focus:border-[#00e5ff] focus:ring-1 focus:ring-[#00e5ff] transition-all"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-white/80 uppercase tracking-wider">
                Password (Min 6 chars)
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white/40">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/30 text-sm focus:outline-none focus:border-[#00e5ff] focus:ring-1 focus:ring-[#00e5ff] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-white/40 hover:text-white transition-colors cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-white/80 uppercase tracking-wider">
                Confirm Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white/40">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  required
                  autoComplete="new-password"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/30 text-sm focus:outline-none focus:border-[#00e5ff] focus:ring-1 focus:ring-[#00e5ff] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-white/40 hover:text-white transition-colors cursor-pointer"
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Terms & Privacy Checkbox */}
            <div className="flex items-start gap-2 pt-1 text-xs">
              <input
                type="checkbox"
                id="terms"
                checked={agreeTerms}
                onChange={(e) => setAgreeTerms(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded bg-white/10 border-white/20 text-[#00e5ff] focus:ring-0 cursor-pointer"
                required
              />
              <label htmlFor="terms" className="text-white/70 leading-relaxed cursor-pointer">
                I agree to the <span className="text-[#00e5ff] font-bold">Terms of Service</span> &amp; <span className="text-[#00e5ff] font-bold">Privacy Policy</span> (required)
              </label>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-[#00e5ff] to-[#00b4d8] text-black font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(0,229,255,0.4)] hover:shadow-[0_0_30px_rgba(0,229,255,0.6)] transition-all cursor-pointer disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                    <span>Creating Account...</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>Create Account</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* ----------------- FORGOT PASSWORD TAB ----------------- */}
        {activeTab === 'forgot' && (
          <form onSubmit={handleForgotPassword} className="mt-5 space-y-4 relative z-10">
            <div>
              <button
                type="button"
                onClick={() => switchTab('signin')}
                className="inline-flex items-center gap-1.5 text-xs text-[#00e5ff] hover:text-[#38bdf8] font-semibold cursor-pointer mb-2"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Login</span>
              </button>
              <h4 className="text-sm font-bold text-white">Reset Your Password</h4>
              <p className="text-xs text-white/50 mt-1 leading-relaxed">
                Enter your registered email address and we'll send you a password reset link.
              </p>
            </div>

            {resetSuccess && (
              <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
                <div className="leading-relaxed">
                  Password reset link sent! Check your email inbox.
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-white/80 uppercase tracking-wider">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white/40">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  required
                  autoComplete="email"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/30 text-sm focus:outline-none focus:border-[#00e5ff] focus:ring-1 focus:ring-[#00e5ff] transition-all"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-[#00e5ff] to-[#00b4d8] text-black font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(0,229,255,0.4)] transition-all cursor-pointer disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                    <span>Sending...</span>
                  </>
                ) : (
                  <>
                    <Mail className="w-4 h-4" />
                    <span>Send Reset Email</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* ----------------- GOOGLE LOGIN BUTTON (Below Form) ----------------- */}
        {activeTab !== 'forgot' && (
          <div className="mt-6 pt-5 border-t border-white/10 relative z-10 text-center space-y-3">
            <div className="relative flex py-items items-center justify-center">
              <div className="flex-grow border-t border-white/10"></div>
              <span className="flex-shrink mx-4 text-[11px] text-white/40 uppercase tracking-wider font-bold">Or continue with</span>
              <div className="flex-grow border-t border-white/10"></div>
            </div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isLoading}
              className="w-full py-3 px-4 rounded-xl bg-white hover:bg-gray-100 text-black font-extrabold text-xs sm:text-sm flex items-center justify-center gap-3 shadow-[0_0_20px_rgba(255,255,255,0.2)] transition-all transform hover:scale-[1.02] active:scale-[0.98] cursor-pointer disabled:opacity-50"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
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
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
