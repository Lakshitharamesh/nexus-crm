import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShieldCheck, Mail, Lock, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../utils/formatters';

const DEMO_ACCOUNTS = [
  { label: 'Super Admin', email: 'alex.mercer@nexuscrm.io' },
  { label: 'CRM Admin', email: 'priya.nair@nexuscrm.io' },
  { label: 'Sales Manager', email: 'marcus.vance@nexuscrm.io' },
  { label: 'Sales Rep', email: 'elena.rostova@nexuscrm.io' },
  { label: 'Support Exec', email: 'sophia.patel@nexuscrm.io' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.email.trim() || !form.password) {
      setError('Please enter both email and password.');
      return;
    }
    setSubmitting(true);
    try {
      const user = await login(form);
      showToast(`Welcome back, ${user.fullName}`, 'success');
      navigate('/dashboard');
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid credentials. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (email) => {
    setForm({ email, password: 'Password@123' });
    setError('');
  };

  return (
    <div className="min-h-screen bg-warm flex items-center justify-center p-4">
      <div className="w-full max-w-5xl grid lg:grid-cols-2 bg-white rounded-3xl border border-slate-200/80 shadow-elevated overflow-hidden">
        {/* Left Brand Panel */}
        <div className="hidden lg:flex flex-col justify-between bg-navy-900 text-white p-10 relative overflow-hidden">
          <div className="relative z-10">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center">
                <ShieldCheck className="h-5 w-5 text-teal-300" />
              </div>
              <span className="text-lg font-bold tracking-tight">NEXUS CRM</span>
            </div>
            <h1 className="mt-12 text-3xl font-semibold leading-tight tracking-tight">
              Revenue intelligence and customer relationships, unified.
            </h1>
            <p className="mt-4 text-sm text-slate-300 leading-relaxed">
              Manage your enterprise pipeline, high-intent leads, customer accounts, and team performance from one calm, high-clarity workspace.
            </p>
          </div>

          <div className="relative z-10 space-y-3">
            <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
              <p className="text-xs font-medium text-teal-300 uppercase tracking-wider">Enterprise Security</p>
              <p className="text-xs text-slate-300 mt-1">
                Role-based access control across 5 enterprise tiers with JWT authentication and full audit logging.
              </p>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-8 sm:p-10 flex flex-col justify-center"
        >
          <div className="mb-7">
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Sign in to NEXUS</h2>
            <p className="text-sm text-slate-500 mt-1">Enter your workspace credentials to continue</p>
          </div>

          {error && (
            <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Work Email</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  className="crm-input pl-10"
                  placeholder="name@company.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-medium text-slate-700">Password</label>
                <Link to="/forgot-password" className="text-xs font-medium text-navy-700 hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="crm-input pl-10 pr-10"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={submitting} className="crm-btn-primary w-full py-2.5">
              {submitting ? 'Signing in...' : 'Sign In'}
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100">
            <p className="text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-2.5">
              Quick Demo Credentials (Password@123)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => fillDemo(acc.email)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-navy-500 hover:bg-navy-50 hover:text-navy-800 transition"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-slate-500">
            New to NEXUS CRM?{' '}
            <Link to="/register" className="font-semibold text-navy-800 hover:underline">
              Create an account
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
