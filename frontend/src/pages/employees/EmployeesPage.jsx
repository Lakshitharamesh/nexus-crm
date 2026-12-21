import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { UserPlus, Building2, Search, Pencil, Trash2, Users } from 'lucide-react';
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

const ROLES = [
  { value: 'SUPER_ADMIN', label: 'Super Admin' },
  { value: 'CRM_ADMIN', label: 'CRM Administrator' },
  { value: 'SALES_MANAGER', label: 'Sales Manager' },
  { value: 'SALES_REP', label: 'Sales Representative' },
  { value: 'SUPPORT_EXECUTIVE', label: 'Support Executive' },
];

export default function EmployeesPage() {
  const { hasRole } = useAuth();
  const { showToast } = useToast();
  const canManage = hasRole('SUPER_ADMIN', 'CRM_ADMIN');

  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [deptModalOpen, setDeptModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    roleName: 'SALES_REP',
    departmentId: '',
    jobTitle: '',
    phone: '',
    monthlyTarget: '50000',
    status: 'ACTIVE',
    active: true,
  });

  const [deptForm, setDeptForm] = useState({ name: '', description: '' });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [empRes, deptRes] = await Promise.all([
        employeesApi.list({
          search: search || undefined,
          departmentId: deptFilter || undefined,
          page,
          size: 10,
        }),
        employeesApi.listDepartments(),
      ]);
      setEmployees(empRes.content || []);
      setTotalPages(empRes.totalPages || 0);
      setTotalElements(empRes.totalElements || 0);
      setDepartments(deptRes || []);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [search, deptFilter, page, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      fullName: '',
      email: '',
      password: 'Password@123',
      roleName: 'SALES_REP',
      departmentId: departments[0]?.id || '',
      jobTitle: '',
      phone: '',
      monthlyTarget: '50000',
      status: 'ACTIVE',
      active: true,
    });
    setModalOpen(true);
  };

  const openEdit = (emp) => {
    setEditing(emp);
    setForm({
      fullName: emp.fullName,
      email: emp.email,
      password: '',
      roleName: emp.role,
      departmentId: emp.departmentId || '',
      jobTitle: emp.jobTitle,
      phone: emp.phone || '',
      monthlyTarget: String(emp.monthlyTarget || 0),
      status: emp.status,
      active: emp.active,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        departmentId: form.departmentId ? Number(form.departmentId) : null,
        monthlyTarget: Number(form.monthlyTarget || 0),
      };
      if (editing) {
        await employeesApi.update(editing.id, payload);
        showToast('Employee profile updated', 'success');
      } else {
        await employeesApi.create(payload);
        showToast('Employee created', 'success');
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateDept = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await employeesApi.createDepartment(deptForm);
      showToast('Department created', 'success');
      setDeptModalOpen(false);
      setDeptForm({ name: '', description: '' });
      loadData();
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
      await employeesApi.remove(confirmDelete.id);
      showToast('Employee removed', 'success');
      setConfirmDelete(null);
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
          <h1 className="text-xl font-bold text-slate-900">Employee Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">Manage team profiles, roles, departments, and sales targets</p>
        </div>
        {canManage && (
          <div className="flex items-center gap-2.5">
            <button onClick={() => setDeptModalOpen(true)} className="crm-btn-secondary">
              <Building2 className="h-4 w-4" /> New Department
            </button>
            <button onClick={openCreate} className="crm-btn-primary">
              <UserPlus className="h-4 w-4" /> Add Employee
            </button>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="crm-card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            className="crm-input pl-10"
            placeholder="Search employees by name, email, or title..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
          />
        </div>
        <select
          className="crm-input sm:w-56"
          value={deptFilter}
          onChange={(e) => {
            setDeptFilter(e.target.value);
            setPage(0);
          }}
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="crm-card overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : employees.length === 0 ? (
          <EmptyState icon={Users} title="No employees found" description="Adjust your search or add a new team member." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Employee</th>
                  <th className="px-5 py-3.5">Role & Dept</th>
                  <th className="px-5 py-3.5">Workload</th>
                  <th className="px-5 py-3.5">Revenue Won</th>
                  <th className="px-5 py-3.5">Target</th>
                  <th className="px-5 py-3.5">Status</th>
                  {canManage && <th className="px-5 py-3.5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {employees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-slate-50/60 transition">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-xl bg-navy-800 text-white text-xs font-bold flex items-center justify-center shrink-0">
                          {getInitials(emp.fullName)}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-800">{emp.fullName}</p>
                          <p className="text-xs text-slate-500">{emp.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant="navy">{emp.roleDisplayName}</Badge>
                      <p className="text-xs text-slate-500 mt-1">{emp.departmentName || 'Unassigned'} · {emp.jobTitle}</p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      <p>{emp.assignedLeadsCount} Leads · {emp.assignedCustomersCount} Customers</p>
                      <p className="text-slate-400">{emp.completedTasksCount} Tasks completed</p>
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-tealaccent-700">
                      {formatCurrency(emp.revenueGenerated)}
                      <span className="block text-[11px] font-normal text-slate-400">{emp.wonDealsCount} won deals</span>
                    </td>
                    <td className="px-5 py-3.5 text-xs font-medium text-slate-700">{formatCurrency(emp.monthlyTarget)}</td>
                    <td className="px-5 py-3.5">
                      <Badge variant={emp.active ? 'success' : 'neutral'}>{emp.active ? 'Active' : 'Inactive'}</Badge>
                    </td>
                    {canManage && (
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button onClick={() => openEdit(emp)} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-navy-800">
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button onClick={() => setConfirmDelete(emp)} className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} totalPages={totalPages} totalElements={totalElements} onPageChange={setPage} />
      </div>

      {/* Employee Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Employee' : 'Add Employee'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
              <input className="crm-input" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                className="crm-input"
                value={form.email}
                disabled={!!editing}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>
          </div>
          {!editing && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Initial Password</label>
              <input type="password" className="crm-input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
            </div>
          )}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Role</label>
              <select className="crm-input" value={form.roleName} onChange={(e) => setForm({ ...form, roleName: e.target.value })}>
                {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
              <select className="crm-input" value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })}>
                <option value="">None</option>
                {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Job Title</label>
              <input className="crm-input" value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} required />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Monthly Target ($)</label>
              <input type="number" className="crm-input" value={form.monthlyTarget} onChange={(e) => setForm({ ...form, monthlyTarget: e.target.value })} required />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button type="button" onClick={() => setModalOpen(false)} className="crm-btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="crm-btn-primary">{saving ? 'Saving...' : 'Save Employee'}</button>
          </div>
        </form>
      </Modal>

      {/* Department Modal */}
      <Modal isOpen={deptModalOpen} onClose={() => setDeptModalOpen(false)} title="Create Department" maxWidth="max-w-md">
        <form onSubmit={handleCreateDept} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Department Name</label>
            <input className="crm-input" value={deptForm.name} onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })} required />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
            <textarea className="crm-input" rows={3} value={deptForm.description} onChange={(e) => setDeptForm({ ...deptForm, description: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setDeptModalOpen(false)} className="crm-btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="crm-btn-primary">{saving ? 'Creating...' : 'Create'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
        loading={saving}
        title="Remove Employee"
        message={`Are you sure you want to deactivate and remove ${confirmDelete?.fullName}?`}
        confirmLabel="Remove"
      />
    </motion.div>
  );
}
