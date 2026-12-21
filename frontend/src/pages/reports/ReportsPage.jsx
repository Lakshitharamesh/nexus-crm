import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Download, Filter, TrendingUp, Award, Users } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { reportsApi } from '../../api/reports';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, getErrorMessage } from '../../utils/formatters';
import { Skeleton } from '../../components/ui/Skeleton';
import Badge from '../../components/ui/Badge';

export default function ReportsPage() {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const res = await reportsApi.get({
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      setData(res);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, showToast]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleExport = async () => {
    try {
      const blob = await reportsApi.exportCsv({
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      const url = window.URL.createObjectURL(new Blob([blob]));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'nexus-analytics-report.csv';
      a.click();
      window.URL.revokeObjectURL(url);
      showToast('Report exported to CSV', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 rounded-2xl" />
        <div className="grid lg:grid-cols-2 gap-6">
          <Skeleton className="h-80 rounded-2xl" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      </div>
    );
  }

  const wl = data?.winLossAnalysis || {};

  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Reports & Analytics</h1>
          <p className="text-xs text-slate-500 mt-0.5">Revenue forecasting, lead source ROI, win/loss analysis, and rep performance</p>
        </div>
        <button onClick={handleExport} className="crm-btn-primary">
          <Download className="h-4 w-4" /> Export Report CSV
        </button>
      </div>

      {/* Date Range Filter */}
      <div className="crm-card p-4 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
          <Filter className="h-4 w-4" /> Date Range:
        </div>
        <input type="date" className="crm-input w-auto" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        <span className="text-xs text-slate-400">to</span>
        <input type="date" className="crm-input w-auto" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        {(startDate || endDate) && (
          <button onClick={() => { setStartDate(''); setEndDate(''); }} className="crm-btn-secondary text-xs py-2">
            Clear
          </button>
        )}
      </div>

      {/* Win/Loss & Conversion Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="crm-card p-5">
          <p className="text-xs text-slate-500">Closed Won Deals</p>
          <p className="text-xl font-bold text-tealaccent-700 mt-1">{formatCurrency(wl.wonValue)}</p>
          <p className="text-xs text-slate-400 mt-1">{wl.wonCount || 0} deals won</p>
        </div>
        <div className="crm-card p-5">
          <p className="text-xs text-slate-500">Closed Lost Deals</p>
          <p className="text-xl font-bold text-rose-600 mt-1">{formatCurrency(wl.lostValue)}</p>
          <p className="text-xs text-slate-400 mt-1">{wl.lostCount || 0} deals lost</p>
        </div>
        <div className="crm-card p-5">
          <p className="text-xs text-slate-500">Open Weighted Forecast</p>
          <p className="text-xl font-bold text-navy-800 mt-1">{formatCurrency(wl.openWeightedForecast)}</p>
          <p className="text-xs text-slate-400 mt-1">{wl.openCount || 0} active deals</p>
        </div>
        <div className="crm-card p-5">
          <p className="text-xs text-slate-500">Overall Lead Conversion</p>
          <p className="text-xl font-bold text-lavender-600 mt-1">{data?.overallConversionRate ?? 0}%</p>
          <p className="text-xs text-slate-400 mt-1">Qualified to Customer</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="crm-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="h-4 w-4 text-navy-700" />
            <h3 className="text-sm font-semibold text-slate-900">Monthly Revenue vs. Sales Forecast</h3>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.monthlyRevenueAndAcquisition || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v / 1000}k`} />
                <Tooltip formatter={(val) => formatCurrency(val)} contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="revenue" name="Closed Revenue" fill="#1E3A5F" radius={[6, 6, 0, 0]} />
                <Bar dataKey="forecast" name="Weighted Forecast" fill="#7C6EC4" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="crm-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <Users className="h-4 w-4 text-tealaccent-600" />
            <h3 className="text-sm font-semibold text-slate-900">Lead Source Analysis</h3>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.leadSourceAnalysis || []} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis dataKey="source" type="category" width={110} tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="totalLeads" name="Total Leads" fill="#3B6699" radius={[0, 6, 6, 0]} />
                <Bar dataKey="convertedLeads" name="Converted" fill="#0D9488" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Customer Acquisition Trend */}
      <div className="crm-card p-6">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">Customer Acquisition Trend</h3>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data?.monthlyRevenueAndAcquisition || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
              <Line type="monotone" dataKey="newCustomers" name="New Customers" stroke="#0D9488" strokeWidth={2.5} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Employee Performance Table */}
      <div className="crm-card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
          <Award className="h-4 w-4 text-navy-700" />
          <h3 className="text-sm font-semibold text-slate-900">Employee Performance Breakdown</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/60 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3">Representative</th>
                <th className="px-5 py-3">Department</th>
                <th className="px-5 py-3">Leads</th>
                <th className="px-5 py-3">Deals Won</th>
                <th className="px-5 py-3">Revenue</th>
                <th className="px-5 py-3">Attainment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {(data?.employeePerformance || []).map((row) => (
                <tr key={row.name} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3 font-semibold text-slate-800">{row.name}</td>
                  <td className="px-5 py-3 text-xs text-slate-500">{row.department}</td>
                  <td className="px-5 py-3 text-xs text-slate-700">{row.leadsAssigned}</td>
                  <td className="px-5 py-3 text-xs text-slate-700">{row.dealsWon}</td>
                  <td className="px-5 py-3 font-semibold text-tealaccent-700">{formatCurrency(row.revenue)}</td>
                  <td className="px-5 py-3">
                    <Badge variant={row.attainment >= 100 ? 'success' : row.attainment >= 50 ? 'navy' : 'neutral'}>
                      {row.attainment}%
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
}
