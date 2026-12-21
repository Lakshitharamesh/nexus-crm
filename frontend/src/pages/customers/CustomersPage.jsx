import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Users, Search, Plus, Pencil, Trash2, ExternalLink } from 'lucide-react';
import { customersApi } from '../../api/customers';
import { employeesApi } from '../../api/employees';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, getErrorMessage, getInitials } from '../../utils/formatters';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Badge from '../../components/ui/Badge';
import Pagination from '../../components/ui/Pagination';
import { TableSkeleton } from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';

const SEGMENTS = ['ENTERPRISE', 'MID_MARKET', 'SMB'];
const STATUSES = ['ACTIVE', 'ONBOARDING', 'CHURNED'];

export default function CustomersPage() {
  const { hasRole } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const canEdit = hasRole('SUPER_ADMIN', 'CRM_ADMIN', 'SALES_MANAGER', 'SALES_REP');
  const canDelete = hasRole('SUPER_ADMIN', 'CRM_ADMIN', 'SALES_MANAGER');

  const [customers, setCustomers] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [segmentFilter, setSegmentFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    companyName: '',
    companyIndustry: '',
    jobTitle: '',
    segment: 'MID_MARKET',
    status: 'ACTIVE',
    lifetimeValue: '0',
    assignedManagerId: '',
    notes: '',
  });

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const [res, emps] = await Promise.all([
        customersApi.list({
          search: search || undefined,
          segment: segmentFilter || undefined,
          status: statusFilter || undefined,
          page,
          size: 10,
        }),
        employeesApi.listAll(),
      ]);
      setCustomers(res.content || []);
      setTotalPages(res.totalPages || 0);
      setTotalElements(res.totalElements || 0);
      setEmployees(emps || []);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [search, segmentFilter, statusFilter, page, showToast]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      companyName: '',
      companyIndustry: '',
      jobTitle: '',
      segment: 'MID_MARKET',
      status: 'ACTIVE',
      lifetimeValue: '0',
      assignedManagerId: employees[0]?.id || '',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (c) => {
    setEditing(c);
    setForm({
      firstName: c.firstName,
      lastName: c.lastName,
      email: c.email,
      phone: c.phone || '',
      companyName: c.companyName || '',
      companyIndustry: c.companyIndustry || '',
      jobTitle: c.jobTitle || '',
      segment: c.segment,
      status: c.status,
      lifetimeValue: String(c.lifetimeValue || 0),
      assignedManagerId: c.assignedManagerId || '',
      notes: c.notes || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        lifetimeValue: Number(form.lifetimeValue || 0),
        assignedManagerId: form.assignedManagerId ? Number(form.assignedManagerId) : null,
      };
      if (editing) {
        await customersApi.update(editing.id, payload);
        showToast('Customer updated', 'success');
      } else {
        await customersApi.create(payload);
        showToast('Customer created', 'success');
      }
      setModalOpen(false);
      loadCustomers();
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
      await customersApi.remove(confirmDelete.id);
      showToast('Customer deleted', 'success');
      setConfirmDelete(null);
      loadCustomers();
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
          <h1 className="text-xl font-bold text-slate-900">Customer Database</h1>
          <p className="text-xs text-slate-500 mt-0.5">Manage customer accounts, segmentation, lifetime value, and account managers</p>
        </div>
        {canEdit && (
          <button onClick={openCreate} className="crm-btn-primary">
            <Plus className="h-4 w-4" /> Add Customer
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="crm-card p-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="relative sm:col-span-2">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            className="crm-input pl-10"
            placeholder="Search customer name, email, or company..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          />
        </div>
        <select className="crm-input" value={segmentFilter} onChange={(e) => { setSegmentFilter(e.target.value); setPage(0); }}>
          <option value="">All Segments</option>
          {SEGMENTS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="crm-input" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}>
          <option value="">All Statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="crm-card overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : customers.length === 0 ? (
          <EmptyState icon={Users} title="No customers found" description="Try adjusting your search or add a new customer." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Company</th>
                  <th className="px-5 py-3.5">Segment</th>
                  <th className="px-5 py-3.5">Account Manager</th>
                  <th className="px-5 py-3.5">Lifetime Value</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {customers.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => navigate(`/customers/${c.id}`)}
                    className="hover:bg-slate-50/70 transition cursor-pointer"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-xl bg-navy-50 text-navy-800 text-xs font-bold flex items-center justify-center shrink-0">
                          {getInitials(c.fullName)}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-800">{c.fullName}</p>
                          <p className="text-xs text-slate-500">{c.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-slate-800">{c.companyName || '—'}</p>
                      <p className="text-xs text-slate-400">{c.jobTitle || c.companyIndustry || ''}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant={c.segment === 'ENTERPRISE' ? 'lavender' : 'teal'}>{c.segment.replace('_', ' ')}</Badge>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">{c.assignedManagerName || 'Unassigned'}</td>
                    <td className="px-5 py-3.5 font-semibold text-slate-900">{formatCurrency(c.lifetimeValue)}</td>
                    <td className="px-5 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => navigate(`/customers/${c.id}`)}
                          title="View Profile"
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-navy-800"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </button>
                        {canEdit && (
                          <button
                            onClick={() => openEdit(c)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-navy-800"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            onClick={() => setConfirmDelete(c)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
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

      {/* Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Customer' : 'Add Customer'} maxWidth="max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">First Name</label>
              <input className="crm-input" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} required />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Last Name</label>
              <input className="crm-input" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} required />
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
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Company Name</label>
              <input className="crm-input" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Job Title</label>
              <input className="crm-input" value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} />
            </div>
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Segment</label>
              <select className="crm-input" value={form.segment} onChange={(e) => setForm({ ...form, segment: e.target.value })}>
                {SEGMENTS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Lifetime Value ($)</label>
              <input type="number" className="crm-input" value={form.lifetimeValue} onChange={(e) => setForm({ ...form, lifetimeValue: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Account Manager</label>
              <select className="crm-input" value={form.assignedManagerId} onChange={(e) => setForm({ ...form, assignedManagerId: e.target.value })}>
                <option value="">Unassigned</option>
                {employees.map((e) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
            <textarea className="crm-input" rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="crm-btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="crm-btn-primary">{saving ? 'Saving...' : 'Save Customer'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
        loading={saving}
        title="Delete Customer"
        message={`Are you sure you want to remove ${confirmDelete?.fullName}?`}
        confirmLabel="Delete"
      />
    </motion.div>
  );
}
