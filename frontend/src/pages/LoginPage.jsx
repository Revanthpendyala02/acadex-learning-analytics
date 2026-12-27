import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import api from '../api/client';
import {
  GraduationCap,
  Lock,
  Mail,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  BookOpenCheck,
  LineChart,
  Sun,
  Moon,
  X,
  CheckCircle2,
} from 'lucide-react';

export default function LoginPage() {
  const { login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Forgot password modal state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [fpStep, setFpStep] = useState(1);
  const [fpEmail, setFpEmail] = useState('');
  const [fpCode, setFpCode] = useState('');
  const [fpServerCode, setFpServerCode] = useState('');
  const [fpNewPassword, setFpNewPassword] = useState('');
  const [fpMsg, setFpMsg] = useState({ text: '', isError: false });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      navigate(`/${user.role}`);
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Login failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotStep1 = async (e) => {
    e.preventDefault();
    setFpMsg({ text: '', isError: false });
    try {
      const res = await api.post('/api/auth/forgot-password', { email: fpEmail });
      setFpServerCode(res.data.verification_code);
      setFpStep(2);
      setFpMsg({ text: res.data.message, isError: false });
    } catch (err) {
      setFpMsg({ text: err.response?.data?.detail || 'Could not initiate reset', isError: true });
    }
  };

  const handleForgotStep2 = async (e) => {
    e.preventDefault();
    setFpMsg({ text: '', isError: false });
    try {
      const res = await api.post('/api/auth/reset-password', {
        email: fpEmail,
        reset_code: fpCode,
        new_password: fpNewPassword,
      });
      setFpMsg({ text: res.data.message, isError: false });
      setTimeout(() => {
        setForgotOpen(false);
        setFpStep(1);
        setEmail(fpEmail);
      }, 1500);
    } catch (err) {
      setFpMsg({ text: err.response?.data?.detail || 'Reset failed', isError: true });
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden flex items-center justify-center p-4 sm:p-6">
      <button
        onClick={toggleTheme}
        className="fixed top-5 right-5 z-20 p-2.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 transition cursor-pointer"
        title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
      >
        {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-300" /> : <Moon className="h-4 w-4 text-indigo-600" />}
      </button>

      <div className="relative z-10 max-w-5xl w-full grid lg:grid-cols-2 rounded-3xl dark-panel overflow-hidden animate-fade-up">
        {/* Left Academic Showcase */}
        <div className="hidden lg:flex flex-col justify-between p-10 hero-obsidian text-white relative overflow-hidden">
          <svg className="absolute -right-8 -top-8 opacity-20 pointer-events-none" width="260" height="260" viewBox="0 0 260 260" fill="none">
            <circle cx="170" cy="90" r="95" stroke="#818CF8" strokeWidth="1" strokeDasharray="4 4" />
            <circle cx="170" cy="90" r="60" stroke="#22D3EE" strokeWidth="1" />
            <circle cx="170" cy="90" r="24" fill="#6366F1" fillOpacity="0.25" />
          </svg>

          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-indigo-200 text-xs font-bold mb-8">
              Academic Learning &amp; Analytics Platform
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight leading-[1.12] text-white">
              Precision Assessment &amp; Mastery Tracking
            </h1>
            <p className="text-slate-300 text-sm mt-4 leading-relaxed">
              Dynamic multi-topic assessments, scheduled deadlines with instant recovery controls, automated grading, and personalized study pathways.
            </p>
          </div>

          <div className="relative z-10 space-y-3 pt-8">
            {[
              { icon: BookOpenCheck, title: 'Multi-Topic Dynamic Assessments', desc: 'Questions are generated and randomized across selected topics and difficulty levels.' },
              { icon: ShieldCheck, title: 'Controlled Result Publishing', desc: 'Instructors control assessment schedules, revocations, and result release.' },
              { icon: LineChart, title: 'Topic-Wise Performance Telemetry', desc: 'Real-time analytics and targeted study recommendations.' },
            ].map((item) => (
              <div key={item.title} className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
                <div className="h-9 w-9 rounded-xl bg-indigo-500/20 border border-indigo-400/20 flex items-center justify-center shrink-0">
                  <item.icon className="h-5 w-5 text-indigo-300" />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">{item.title}</p>
                  <p className="text-xs text-slate-300 mt-0.5">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Sign-In Form */}
        <div className="p-6 sm:p-10 flex flex-col justify-center">
          <div className="flex items-center gap-3 mb-7">
            <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white shadow-lg">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-2xl font-extrabold text-white tracking-tight">Acadex</h2>
              <p className="text-xs text-slate-400 font-medium">Sign in with your institutional credentials</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="flex items-center gap-2 p-3.5 rounded-xl bg-red-500/10 border border-red-400/30 text-red-400 text-sm font-medium">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-slate-500 absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@institution.edu"
                  className="dark-input w-full pl-10 pr-4 py-3 rounded-xl text-sm transition"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">Password</label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotOpen(true);
                    setFpStep(1);
                    setFpMsg({ text: '', isError: false });
                  }}
                  className="text-xs font-bold text-indigo-400 hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-500 absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="dark-input w-full pl-10 pr-4 py-3 rounded-xl text-sm transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-xl shimmer-btn text-white font-bold text-sm transition shadow-lg flex items-center justify-center gap-2 cursor-pointer"
            >
              {submitting ? 'Signing in...' : 'Sign In'}
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {forgotOpen && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="dark-panel rounded-3xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-lg text-white">Reset Password</h3>
              <button onClick={() => setForgotOpen(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            {fpMsg.text && (
              <div
                className={`flex items-center gap-2 p-3 rounded-xl text-xs font-bold border ${
                  fpMsg.isError
                    ? 'bg-red-500/15 border-red-400/25 text-red-300'
                    : 'bg-emerald-500/15 border-emerald-400/25 text-emerald-300'
                }`}
              >
                {fpMsg.isError ? <AlertCircle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                <span>{fpMsg.text}</span>
              </div>
            )}

            {fpStep === 1 ? (
              <form onSubmit={handleForgotStep1} className="space-y-3">
                <p className="text-xs text-slate-400">Enter your registered institutional email to receive a 6-digit verification code.</p>
                <input
                  type="email"
                  required
                  value={fpEmail}
                  onChange={(e) => setFpEmail(e.target.value)}
                  placeholder="you@digitit.edu"
                  className="dark-input w-full px-3.5 py-2.5 rounded-xl text-sm"
                />
                <button type="submit" className="w-full py-2.5 rounded-xl shimmer-btn text-white text-sm font-bold cursor-pointer">
                  Send Verification Code
                </button>
              </form>
            ) : (
              <form onSubmit={handleForgotStep2} className="space-y-3">
                {fpServerCode && (
                  <div className="p-3 rounded-xl bg-indigo-500/15 border border-indigo-400/25 text-xs text-indigo-300">
                    Your verification code: <strong className="font-mono text-sm">{fpServerCode}</strong>
                  </div>
                )}
                <input
                  required
                  value={fpCode}
                  onChange={(e) => setFpCode(e.target.value)}
                  placeholder="6-digit verification code"
                  className="dark-input w-full px-3.5 py-2.5 rounded-xl text-sm"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={fpNewPassword}
                  onChange={(e) => setFpNewPassword(e.target.value)}
                  placeholder="New Password (min 6 chars)"
                  className="dark-input w-full px-3.5 py-2.5 rounded-xl text-sm"
                />
                <button type="submit" className="w-full py-2.5 rounded-xl shimmer-btn text-white text-sm font-bold cursor-pointer">
                  Reset Password
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
