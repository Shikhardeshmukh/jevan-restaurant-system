import React, { useState } from 'react';
import {
  Building2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Store,
} from 'lucide-react';
import {
  AuthSession,
  LoginPortal,
} from '../data/authConfig';
import { apiRequest, setToken } from '../services/api';

interface LoginPageProps {
  initialPortal?: LoginPortal;
  onLoginSuccess: (session: AuthSession) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  initialPortal = 'outlets',
  onLoginSuccess,
}) => {
  const [activePortal, setActivePortal] = useState<LoginPortal>(initialPortal);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [showHelpHint, setShowHelpHint] = useState(false);

  const isManagerOption = activePortal === 'jevan-store';

  const handleSelectOption = (next: LoginPortal) => {
    setActivePortal(next);
    setError('');
    setShowHelpHint(false);
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{
        token: string;
        user: {
          username: string;
          displayName: string;
          role: 'owner' | 'store-manager';
          initials: string;
          loggedInPortal: LoginPortal;
        };
      }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password, portal: activePortal }),
      });
      setToken(res.token);
      setError('');
      onLoginSuccess({
        username: res.user.username,
        displayName: res.user.displayName,
        role: res.user.role,
        initials: res.user.initials,
        loggedInPortal: res.user.loggedInPortal || activePortal,
      });
      return;
    } catch (err: any) {
      setError(err.message || 'Invalid username or password.');
    }
  };

  const handleQuickFill = (
    portal: LoginPortal,
    demoUser: string,
    demoPass: string
  ) => {
    setActivePortal(portal);
    setUsername(demoUser);
    setPassword(demoPass);
    setError('');
    setShowHelpHint(false);
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center bg-[#FBF7F1] px-4 py-8 text-[#1F1210]">
      {/* Subtle warm ambient background matching the software */}
      <div
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -top-24 right-[-6%] h-[400px] w-[400px] rounded-full bg-[#D94B38]/[0.08] blur-[110px]" />
        <div className="absolute top-[38%] left-[12%] h-[360px] w-[360px] rounded-full bg-[#681D1C]/[0.07] blur-[120px]" />
        <div className="absolute -bottom-24 right-[15%] h-[340px] w-[340px] rounded-full bg-[#E6C39C]/[0.24] blur-[110px]" />
      </div>

      {/* Centered Clean Minimal Card */}
      <div className="relative z-10 w-full max-w-sm rounded-3xl border border-[#681D1C]/15 bg-gradient-to-b from-[#FAF3EA]/95 to-[#FFFDF9] p-7 sm:p-8 shadow-[0_18px_45px_rgba(104,29,28,0.12)] flex flex-col items-center">
        {/* Top Centered Logo (Emblem + जेवणू Wordmark stacked as shown in reference) */}
        <div className="w-full flex flex-col items-center justify-center mb-5">
          <img
            src="/assets/jevan-store-emblem.png"
            alt="Jevan Emblem"
            className="h-14 w-auto max-w-[140px] object-contain"
          />
          <img
            src="/assets/jevan-store-wordmark.png"
            alt="जेवणू फॅमिली रेस्टॉरंट"
            className="mt-1.5 h-9 w-auto max-w-[180px] object-contain"
          />
        </div>

        {/* Heading & Subtitle */}
        <h1 className="font-display text-xl sm:text-2xl font-bold text-[#1F1210] text-center">
          {isManagerOption ? 'Manager Sign In' : 'Owner Sign In'}
        </h1>
        <p className="mt-1 mb-5 text-xs sm:text-[13px] text-[#5A4B46] text-center leading-relaxed">
          {isManagerOption
            ? 'Sign in to access Jevan Store management panel.'
            : 'Sign in to access All Outlets & Individual Outlets.'}
        </p>

        {/* Two Login Options: Owner & Manager */}
        <div
          className="w-full grid grid-cols-2 gap-1.5 rounded-xl bg-[#F3E9DC] p-1 border border-[#681D1C]/12 mb-4"
          role="tablist"
          aria-label="Login role option"
        >
          <button
            type="button"
            role="tab"
            aria-selected={!isManagerOption}
            onClick={() => handleSelectOption('outlets')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-all cursor-pointer ${
              !isManagerOption
                ? 'bg-[#681D1C] text-white shadow-xs'
                : 'text-[#5A4B46] hover:text-[#1F1210]'
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            <span>Owner</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={isManagerOption}
            onClick={() => handleSelectOption('jevan-store')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-all cursor-pointer ${
              isManagerOption
                ? 'bg-[#681D1C] text-white shadow-xs'
                : 'text-[#5A4B46] hover:text-[#1F1210]'
            }`}
          >
            <Store className="h-3.5 w-3.5" />
            <span>Manager</span>
          </button>
        </div>

        {/* Email / Username & Password Form */}
        <form onSubmit={handleSignIn} className="w-full flex flex-col gap-3">
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#681D1C]/65">
              <Mail className="h-4 w-4" />
            </span>
            <input
              aria-label="Username or Email"
              placeholder={
                isManagerOption
                  ? 'Username (manager or owner)'
                  : 'Username or Email (owner)'
              }
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-xl border border-[#681D1C]/18 bg-[#FAF6F0] pl-10 pr-3 py-2.5 text-sm text-[#1F1210] placeholder:text-[#8E7D77] focus:border-[#681D1C] focus:outline-none focus:ring-2 focus:ring-[#681D1C]/18"
            />
          </div>

          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#681D1C]/65">
              <Lock className="h-4 w-4" />
            </span>
            <input
              aria-label="Password"
              placeholder="Password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-[#681D1C]/18 bg-[#FAF6F0] pl-10 pr-10 py-2.5 text-sm text-[#1F1210] placeholder:text-[#8E7D77] focus:border-[#681D1C] focus:outline-none focus:ring-2 focus:ring-[#681D1C]/18"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7F6F69] hover:text-[#681D1C] cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>

          {/* Error & Forgot password row */}
          <div className="flex items-start justify-between gap-2 min-h-[18px]">
            <div className="text-xs font-medium text-[#DC4545] text-left">
              {error}
            </div>
            <button
              type="button"
              onClick={() => setShowHelpHint((prev) => !prev)}
              className="shrink-0 text-xs font-semibold text-[#681D1C] hover:underline cursor-pointer"
            >
              Forgot password?
            </button>
          </div>

          {showHelpHint && (
            <div className="rounded-xl border border-[#681D1C]/15 bg-[#F7EAE0]/70 px-3 py-2 text-[11px] text-[#521413]">
              Demo access — <strong>Owner:</strong> owner / owner123 •{' '}
              <strong>Manager:</strong> manager / manager123 (Jevan Store only)
            </div>
          )}

          <button
            type="submit"
            className="mt-1 w-full rounded-xl bg-gradient-to-b from-[#7E2423] to-[#521413] py-2.5 text-sm font-semibold text-white shadow-md hover:brightness-110 transition cursor-pointer"
          >
            {isManagerOption ? 'Sign In to Jevan Store' : 'Sign In'}
          </button>
        </form>

        {/* Dashed Divider + Quick Login Info */}
        <div className="flex items-center w-full my-4">
          <div className="flex-grow border-t border-dashed border-[#681D1C]/20" />
          <span className="mx-2.5 text-[11px] font-medium text-[#7F6F69]">
            Demo Login Info
          </span>
          <div className="flex-grow border-t border-dashed border-[#681D1C]/20" />
        </div>

        <div className="grid grid-cols-2 gap-2.5 w-full">
          <button
            type="button"
            onClick={() => handleQuickFill('outlets', 'owner', 'owner123')}
            className="flex flex-col items-center justify-center rounded-xl border border-[#681D1C]/15 bg-white/90 px-3 py-2 hover:bg-[#F7EAE0]/65 transition cursor-pointer"
          >
            <span className="text-xs font-bold text-[#681D1C]">Owner</span>
            <span className="text-[10.5px] text-[#5A4B46]">
              owner / owner123
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              handleQuickFill('jevan-store', 'manager', 'manager123')
            }
            className="flex flex-col items-center justify-center rounded-xl border border-[#681D1C]/15 bg-white/90 px-3 py-2 hover:bg-[#F7EAE0]/65 transition cursor-pointer"
          >
            <span className="text-xs font-bold text-[#681D1C]">
              Store Manager
            </span>
            <span className="text-[10.5px] text-[#5A4B46]">
              manager / manager123
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
