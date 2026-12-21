import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Users,
  UserPlus,
  Sparkles,
  Briefcase,
  DollarSign,
  TrendingUp,
  Clock,
  Award,
  Calendar,
  Activity as ActivityIcon,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  Cell,
} from 'recharts';
import { dashboardApi } from '../../api/dashboard';
import { formatCurrency, formatDateTime, getErrorMessage } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';
import { Skeleton } from '../../components/ui/Skeleton';
import Badge from '../../components/ui/Badge';

const KPI_CARDS = [
  { key: 'totalCustomers', label: 'Total Customers', icon: Users, accent: 'bg-navy-50 text-navy-800', format: (v) => v },
  { key: 'totalLeads', label: 'Total Leads', icon: UserPlus, accent: 'bg-lavender-50 text-lavender-600', format: (v) => v },
  { key: 'newLeadsThisMonth', label: 'New Leads (Month)', icon: Sparkles, accent: 'bg-tealaccent-50 text-tealaccent-700', format: (v) => v },
  { key: 'activeDeals', label: 'Active Deals', icon: Briefcase, accent: 'bg-navy-50 text-navy-700', format: (v) => v },
  { key: 'totalRevenue', label: 'Total Revenue', icon: DollarSign, accent: 'bg-emerald-50 text-emerald-700', format: formatCurrency },
  { key: 'conversionRate', label: 'Conversion Rate', icon: TrendingUp, accent: 'bg-tealaccent-50 text-tealaccent-700', format: (v) => `${v}%` },
  { key: 'pendingFollowUps', label: 'Pending Follow-Ups', icon: Clock, accent: 'bg-amber-50 text-amber-700', format: (v) => v },
  { key: 'salesPerformance', label: 'Target Attainment', icon: Award, accent: 'bg-lavender-50 text-lavender-600', format: (v) => `${v}%` },
];

export default function DashboardPage() {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await dashboardApi.get();
        setData(res);
      } catch (err) {
        showToast(getErrorMessage(err, 'Failed to load dashboard analytics'), 'error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [showToast]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="crm-card p-5 space-y-3">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-32" />
            </div>
          ))}
        </div>
        <div className="grid lg:grid-cols-3 gap-6">
          <Skeleton className="h-80 lg:col-span-2 rounded-2xl" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      </div>
    );
  }

  const kpis = data?.kpis || {};

  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">Executive Overview</h1>
        <p className="text-xs text-slate-500 mt-0.5">Live revenue, pipeline velocity, and team execution metrics</p>
      </div>

      {/* 8 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {KPI_CARDS.map((card) => {
          const Icon = card.icon;
          const val = kpis[card.key] ?? 0;
          return (
            <div key={card.key} className="crm-card p-5 flex items-center justify-between hover:shadow-elevated transition">
              <div>
                <p className="text-xs font-medium text-slate-500">{card.label}</p>
                <p className="text-2xl font-bold text-slate-900 mt-1.5 tracking-tight">{card.format(val)}</p>
              </div>
              <div className={`h-11 w-11 rounded-2xl flex items-center justify-center ${card.accent}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Revenue Trend + Lead Conversion Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="crm-card p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Revenue Trend (Last 6 Months)</h3>
              <p className="text-xs text-slate-500">Closed Won deal revenue from database</p>
            </div>
            <Badge variant="teal">Live Data</Badge>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.revenueTrend || []}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1E3A5F" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#1E3A5F" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v / 1000}k`} />
                <Tooltip
                  formatter={(value) => [formatCurrency(value), 'Revenue']}
                  contentStyle={{ borderRadius: 12, borderColor: '#E2E8F0', fontSize: 12 }}
                />
                <Area type="monotone" dataKey="revenue" stroke="#1E3A5F" strokeWidth={2.5} fill="url(#revGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="crm-card p-6">
          <div className="mb-5">
            <h3 className="text-sm font-semibold text-slate-900">Lead Conversion Funnel</h3>
            <p className="text-xs text-slate-500">Distribution across lifecycle stages</p>
          </div>
          <div className="space-y-3">
            {(data?.leadFunnel || []).map((stage) => {
              const max = Math.max(...(data?.leadFunnel || []).map((s) => s.count), 1);
              const pct = Math.round((stage.count / max) * 100);
              return (
                <div key={stage.status}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-slate-700">{stage.status}</span>
                    <span className="font-semibold text-slate-900">{stage.count}</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${Math.max(pct, 4)}%`, backgroundColor: stage.color || '#3B6699' }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Sales Pipeline Chart + Top Representatives */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="crm-card p-6 lg:col-span-2">
          <div className="mb-5">
            <h3 className="text-sm font-semibold text-slate-900">Sales Pipeline by Stage</h3>
            <p className="text-xs text-slate-500">Total deal value across pipeline stages</p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.salesPipeline || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v / 1000}k`} />
                <Tooltip
                  formatter={(value) => [formatCurrency(value), 'Pipeline Value']}
                  contentStyle={{ borderRadius: 12, borderColor: '#E2E8F0', fontSize: 12 }}
                />
                <Bar dataKey="totalValue" radius={[8, 8, 0, 0]}>
                  {(data?.salesPipeline || []).map((entry, idx) => (
                    <Cell key={idx} fill={entry.color || '#3B6699'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="crm-card p-6">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900">Top Sales Representatives</h3>
            <p className="text-xs text-slate-500">Ranked by Closed Won revenue</p>
          </div>
          <div className="space-y-3.5">
            {(data?.topRepresentatives || []).map((rep, idx) => (
              <div key={rep.employeeId} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50/80 border border-slate-100">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="h-7 w-7 rounded-lg bg-navy-800 text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-800 truncate">{rep.name}</p>
                    <p className="text-[11px] text-slate-500 truncate">{rep.dealsWon} deals won · {rep.targetAttainment}% target</p>
                  </div>
                </div>
                <span className="text-xs font-bold text-tealaccent-700 shrink-0">{formatCurrency(rep.revenueGenerated)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Activities + Upcoming Meetings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="crm-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <ActivityIcon className="h-4 w-4 text-navy-700" />
            <h3 className="text-sm font-semibold text-slate-900">Recent Activities</h3>
          </div>
          <div className="divide-y divide-slate-100">
            {(data?.recentActivities || []).map((act) => (
              <div key={act.id} className="py-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge variant="navy">{act.type}</Badge>
                    <p className="text-xs font-semibold text-slate-800 truncate">{act.subject}</p>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 truncate">
                    {act.relatedEntityName} · by {act.performedByName}
                  </p>
                </div>
                <span className="text-[11px] text-slate-400 shrink-0">{formatDateTime(act.activityDate)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="crm-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <Calendar className="h-4 w-4 text-tealaccent-600" />
            <h3 className="text-sm font-semibold text-slate-900">Upcoming Meetings</h3>
          </div>
          <div className="divide-y divide-slate-100">
            {(data?.upcomingMeetings || []).length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No upcoming meetings scheduled.</p>
            ) : (
              (data?.upcomingMeetings || []).map((m) => (
                <div key={m.id} className="py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-800 truncate">{m.subject}</p>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {m.relatedEntityName} · Host: {m.performedByName}
                    </p>
                  </div>
                  <Badge variant="teal">{formatDateTime(m.activityDate)}</Badge>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
