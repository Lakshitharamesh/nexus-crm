import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { MessageSquare, Phone, Mail, Calendar, FileText, Plus, Search } from 'lucide-react';
import { communicationApi } from '../../api/communication';
import { customersApi } from '../../api/customers';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, getErrorMessage } from '../../utils/formatters';
import Modal from '../../components/ui/Modal';
import Badge from '../../components/ui/Badge';
import Pagination from '../../components/ui/Pagination';
import { TableSkeleton } from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';

const TYPES = ['', 'EMAIL', 'CALL', 'MEETING', 'FOLLOW_UP', 'NOTE'];
const TYPE_ICONS = {
  EMAIL: Mail,
  CALL: Phone,
  MEETING: Calendar,
  FOLLOW_UP: MessageSquare,
  NOTE: FileText,
};

export default function CommunicationCenterPage() {
  const { showToast } = useToast();

  const [items, setItems] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [typeFilter, setTypeFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    type: 'EMAIL',
    subject: '',
    description: '',
    durationMinutes: '',
    outcome: '',
    customerId: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [res, custs] = await Promise.all([
        communicationApi.list({ type: typeFilter || undefined, search: search || undefined, page, size: 12 }),
        customersApi.listAll(),
      ]);
      setItems(res.content || []);
      setTotalPages(res.totalPages || 0);
      setTotalElements(res.totalElements || 0);
      setCustomers(custs || []);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [typeFilter, search, page, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await communicationApi.create({
        ...form,
        durationMinutes: form.durationMinutes ? Number(form.durationMinutes) : null,
        customerId: form.customerId ? Number(form.customerId) : null,
      });
      showToast('Communication logged', 'success');
      setModalOpen(false);
      setForm({ type: 'EMAIL', subject: '', description: '', durationMinutes: '', outcome: '', customerId: '' });
      loadData();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Communication Center</h1>
          <p className="text-xs text-slate-500 mt-0.5">Centralized customer emails, call logs, meetings, and internal notes</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="crm-btn-primary">
          <Plus className="h-4 w-4" /> Log Communication
        </button>
      </div>

      {/* Type Tabs & Search */}
      <div className="crm-card p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {TYPES.map((t) => (
            <button
              key={t || 'ALL'}
              onClick={() => { setTypeFilter(t); setPage(0); }}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                typeFilter === t ? 'bg-navy-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {t ? t.replace('_', ' ') : 'All'}
            </button>
          ))}
        </div>
        <div className="relative md:w-72">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            className="crm-input pl-10"
            placeholder="Search subject or notes..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          />
        </div>
      </div>

      {/* Timeline List */}
      <div className="crm-card overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} cols={4} />
        ) : items.length === 0 ? (
          <EmptyState icon={MessageSquare} title="No communication logs found" description="Log a call, email, or meeting to build your customer timeline." />
        ) : (
          <div className="divide-y divide-slate-100">
            {items.map((item) => {
              const Icon = TYPE_ICONS[item.type] || MessageSquare;
              return (
                <div key={item.id} className="p-5 flex items-start justify-between gap-4 hover:bg-slate-50/50 transition">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="p-2.5 rounded-xl bg-navy-50 text-navy-800 shrink-0">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="lavender">{item.type}</Badge>
                        <h4 className="text-sm font-semibold text-slate-900">{item.subject}</h4>
                      </div>
                      {item.description && <p className="text-xs text-slate-600 mt-1">{item.description}</p>}
                      <div className="flex flex-wrap items-center gap-3 mt-2 text-[11px] text-slate-400">
                        <span>By {item.performedByName}</span>
                        {item.customerName && <span>· Customer: {item.customerName}</span>}
                        {item.leadName && <span>· Lead: {item.leadName}</span>}
                        {item.durationMinutes && <span>· {item.durationMinutes} mins</span>}
                        {item.outcome && <span>· Outcome: {item.outcome}</span>}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs text-slate-400 shrink-0">{formatDateTime(item.activityDate)}</span>
                </div>
              );
            })}
          </div>
        )}
        <Pagination page={page} totalPages={totalPages} totalElements={totalElements} onPageChange={setPage} />
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Log Communication / Email">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Type</label>
              <select className="crm-input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                <option value="EMAIL">Email</option>
                <option value="CALL">Call</option>
                <option value="MEETING">Meeting</option>
                <option value="FOLLOW_UP">Follow-up</option>
                <option value="NOTE">Internal Note</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Customer</label>
              <select className="crm-input" value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })}>
                <option value="">General / Internal</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.fullName}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Subject</label>
            <input className="crm-input" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} required />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Details / Message</label>
            <textarea className="crm-input" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Duration (minutes)</label>
              <input type="number" className="crm-input" value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Outcome</label>
              <input className="crm-input" placeholder="e.g. Scheduled demo" value={form.outcome} onChange={(e) => setForm({ ...form, outcome: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="crm-btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="crm-btn-primary">{saving ? 'Saving...' : 'Save Log'}</button>
          </div>
        </form>
      </Modal>
    </motion.div>
  );
}
