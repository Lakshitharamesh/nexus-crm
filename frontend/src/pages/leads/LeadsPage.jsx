import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  UserPlus,
  Search,
  Download,
  Upload,
  Pencil,
  Trash2,
  ArrowRightCircle,
  Target,
} from 'lucide-react';
import { leadsApi } from '../../api/leads';
import { employeesApi } from '../../api/employees';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, getErrorMessage } from '../../utils/formatters';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Badge from '../../components/ui/Badge';
import Pagination from '../../components/ui/Pagination';
import { TableSkeleton } from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';

const STATUSES = ['New', 'Contacted', 'Qualified', 'Proposal', 'Negotiation', 'Converted', 'Lost'];
const SOURCES = ['WEBSITE', 'REFERRAL', 'LINKEDIN', 'CONFERENCE', 'PARTNER', 'COLD_OUTREACH'];
const PRIORITIES = ['HIGH', 'MEDIUM', 'LOW'];

const STATUS_BADGE = {
  New: 'navy',
  Contacted: 'lavender',
  Qualified: 'teal',
  Proposal: 'lavender',
  Negotiation: 'warning',
  Converted: 'success',
  Lost: 'neutral',
};

export default function LeadsPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [leads, setLeads] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [csvFile, setCsvFile] = useState(null);
  const [editing, setEditing] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [confirmConvert, setConfirmConvert] = useState(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    companyName: '',
    email: '',
    phone: '',
    source: 'WEBSITE',
    status: 'New',
    priority: 'MEDIUM',
    score: 50,
    expectedValue: '0',
    assignedToId: '',
    notes: '',
  });

  const loadLeads = useCallback(async () => {
    setLoading(true);
    try {
      const [res, emps] = await Promise.all([
        leadsApi.list({
          search: search || undefined,
          status: statusFilter || undefined,
          source: sourceFilter || undefined,
          priority: priorityFilter || undefined,
          page,
          size: 10,
        }),
        employeesApi.listAll(),
      ]);
      setLeads(res.content || []);
      setTotalPages(res.totalPages || 0);
      setTotalElements(res.totalElements || 0);
      setEmployees(emps || []);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, sourceFilter, priorityFilter, page, showToast]);

  useEffect(() => {
    loadLeads();
  }, [loadLeads]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: '',
      companyName: '',
      email: '',
      phone: '',
      source: 'WEBSITE',
      status: 'New',
      priority: 'MEDIUM',
      score: 60,
      expectedValue: '25000',
      assignedToId: employees[0]?.id || '',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (lead) => {
    setEditing(lead);
    setForm({
      name: lead.name,
      companyName: lead.companyName || '',
      email: lead.email,
      phone: lead.phone || '',
      source: lead.source,
      status: lead.status,
      priority: lead.priority,
      score: lead.score,
      expectedValue: String(lead.expectedValue || 0),
      assignedToId: lead.assignedToId || '',
      notes: lead.notes || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        score: Number(form.score),
        expectedValue: Number(form.expectedValue || 0),
        assignedToId: form.assignedToId ? Number(form.assignedToId) : null,
      };
      if (editing) {
        await leadsApi.update(editing.id, payload);
        showToast('Lead updated successfully', 'success');
      } else {
        await leadsApi.create(payload);
        showToast('Lead created successfully', 'success');
      }
      setModalOpen(false);
      loadLeads();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setSaving(true);
    try {
      await leadsApi.remove(confirmDelete.id);
      showToast('Lead deleted', 'success');
      setConfirmDelete(null);
      loadLeads();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConvert = async () => {
    if (!confirmConvert) return;
    setSaving(true);
    try {
      const res = await leadsApi.convert(confirmConvert.id);
      showToast('Lead converted to Customer!', 'success');
      setConfirmConvert(null);
      loadLeads();
      if (res.customerId) {
        navigate(`/customers/${res.customerId}`);
      }
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    try {
      const blob = await leadsApi.exportCsv();
      const url = window.URL.createObjectURL(new Blob([blob]));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'nexus-leads.csv';
      a.click();
      window.URL.revokeObjectURL(url);
      showToast('Leads exported to CSV', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleImport = async (e) => {
    e.preventDefault();
    if (!csvFile) return;
    setSaving(true);
    try {
      const res = await leadsApi.importCsv(csvFile);
      showToast(`Imported ${res.importedCount} leads`, 'success');
      setImportOpen(false);
      setCsvFile(null);
      loadLeads();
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
          <h1 className="text-xl font-bold text-slate-900">Lead Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">Track inbound prospects, lead scoring, and convert qualified leads to customers</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => setImportOpen(true)} className="crm-btn-secondary">
            <Upload className="h-4 w-4" /> Import CSV
          </button>
          <button onClick={handleExport} className="crm-btn-secondary">
            <Download className="h-4 w-4" /> Export CSV
          </button>
          <button onClick={openCreate} className="crm-btn-primary">
            <UserPlus className="h-4 w-4" /> New Lead
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="crm-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            className="crm-input pl-10"
            placeholder="Search name, company, or email..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          />
        </div>
        <select className="crm-input" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}>
          <option value="">All Statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="crm-input" value={sourceFilter} onChange={(e) => { setSourceFilter(e.target.value); setPage(0); }}>
          <option value="">All Sources</option>
          {SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="crm-input" value={priorityFilter} onChange={(e) => { setPriorityFilter(e.target.value); setPage(0); }}>
          <option value="">All Priorities</option>
          {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>

      {/* Leads Table */}
      <div className="crm-card overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : leads.length === 0 ? (
          <EmptyState icon={Target} title="No leads match your filters" description="Create a new lead or import leads from a CSV file." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Lead & Company</th>
                  <th className="px-5 py-3.5">Source & Owner</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Score</th>
                  <th className="px-5 py-3.5">Expected Value</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {leads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-slate-50/60 transition">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-800">{lead.name}</p>
                      <p className="text-xs text-slate-500">{lead.companyName || '—'} · {lead.email}</p>
                    </td>
                    <td className="px-5 py-3.5 text-xs">
                      <span className="font-medium text-slate-700">{lead.source}</span>
                      <p className="text-slate-400 mt-0.5">{lead.assignedToName || 'Unassigned'}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant={STATUS_BADGE[lead.status] || 'neutral'}>{lead.status}</Badge>
                      <span className="block text-[10px] text-slate-400 mt-1">{lead.priority} priority</span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-tealaccent-600"
                            style={{ width: `${lead.score}%` }}
                          />
                        </div>
                        <span className="text-xs font-semibold text-slate-700">{lead.score}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-slate-800">
                      {formatCurrency(lead.expectedValue)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        {lead.status !== 'Converted' && (
                          <button
                            onClick={() => setConfirmConvert(lead)}
                            title="Convert to Customer"
                            className="p-1.5 rounded-lg text-tealaccent-700 hover:bg-tealaccent-50 transition"
                          >
                            <ArrowRightCircle className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          onClick={() => openEdit(lead)}
                          title="Edit Lead"
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-navy-800"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setConfirmDelete(lead)}
                          title="Delete Lead"
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} totalPages={totalPages} totalElements={totalElements} onPageChange={setPage} />
      </div>

      {/* Create/Edit Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Lead' : 'Add New Lead'} maxWidth="max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
              <input className="crm-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Company</label>
              <input className="crm-input" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
              <input type="email" className="crm-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
              <input className="crm-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Source</label>
              <select className="crm-input" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>
                {SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
              <select className="crm-input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Priority</label>
              <select className="crm-input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Lead Score (0-100)</label>
              <input type="number" min="0" max="100" className="crm-input" value={form.score} onChange={(e) => setForm({ ...form, score: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Expected Deal Value ($)</label>
              <input type="number" className="crm-input" value={form.expectedValue} onChange={(e) => setForm({ ...form, expectedValue: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Assigned To</label>
              <select className="crm-input" value={form.assignedToId} onChange={(e) => setForm({ ...form, assignedToId: e.target.value })}>
                <option value="">Unassigned</option>
                {employees.map((emp) => <option key={emp.id} value={emp.id}>{emp.fullName}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
            <textarea className="crm-input" rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="crm-btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="crm-btn-primary">{saving ? 'Saving...' : 'Save Lead'}</button>
          </div>
        </form>
      </Modal>

      {/* CSV Import Modal */}
      <Modal isOpen={importOpen} onClose={() => setImportOpen(false)} title="Import Leads from CSV" maxWidth="max-w-md">
        <form onSubmit={handleImport} className="space-y-4">
          <p className="text-xs text-slate-500">
            Upload a CSV with headers: <code>Name, Company, Email, Phone, Source, Status, Priority, Score, ExpectedValue, Notes</code>
          </p>
          <input
            type="file"
            accept=".csv"
            onChange={(e) => setCsvFile(e.target.files?.[0] || null)}
            className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-xl file:border-0 file:bg-navy-50 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-navy-800 hover:file:bg-navy-100"
            required
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setImportOpen(false)} className="crm-btn-secondary">Cancel</button>
            <button type="submit" disabled={saving || !csvFile} className="crm-btn-primary">{saving ? 'Importing...' : 'Import'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
        loading={saving}
        title="Delete Lead"
        message={`Are you sure you want to delete lead "${confirmDelete?.name}"?`}
        confirmLabel="Delete"
      />

      <ConfirmDialog
        isOpen={!!confirmConvert}
        onClose={() => setConfirmConvert(null)}
        onConfirm={handleConvert}
        loading={saving}
        variant="primary"
        title="Convert Lead to Customer"
        message={`Convert "${confirmConvert?.name}" into an active customer profile? This will automatically create/link their company and log a conversion activity.`}
        confirmLabel="Convert Now"
      />
    </motion.div>
  );
}
