import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  CheckSquare,
  Calendar as CalendarIcon,
  List,
  Plus,
  CheckCircle2,
  Circle,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { tasksApi } from '../../api/tasks';
import { employeesApi } from '../../api/employees';
import { customersApi } from '../../api/customers';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, getErrorMessage } from '../../utils/formatters';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Badge from '../../components/ui/Badge';
import Pagination from '../../components/ui/Pagination';
import { TableSkeleton } from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';

const PRIORITIES = ['HIGH', 'MEDIUM', 'LOW'];
const STATUSES = ['PENDING', 'IN_PROGRESS', 'COMPLETED'];

export default function TasksPage() {
  const { showToast } = useToast();

  const [viewMode, setViewMode] = useState('list');
  const [tasks, setTasks] = useState([]);
  const [calendarTasks, setCalendarTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [calMonth, setCalMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    dueDate: '',
    priority: 'MEDIUM',
    status: 'PENDING',
    assignedToId: '',
    relatedCustomerId: '',
  });

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const [res, cal, emps, custs] = await Promise.all([
        tasksApi.list({ status: statusFilter || undefined, priority: priorityFilter || undefined, page, size: 10 }),
        tasksApi.calendar(),
        employeesApi.listAll(),
        customersApi.listAll(),
      ]);
      setTasks(res.content || []);
      setTotalPages(res.totalPages || 0);
      setTotalElements(res.totalElements || 0);
      setCalendarTasks(cal || []);
      setEmployees(emps || []);
      setCustomers(custs || []);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, priorityFilter, page, showToast]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const openCreate = () => {
    setEditing(null);
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 16);
    setForm({
      title: '',
      description: '',
      dueDate: tomorrow,
      priority: 'MEDIUM',
      status: 'PENDING',
      assignedToId: employees[0]?.id || '',
      relatedCustomerId: '',
    });
    setModalOpen(true);
  };

  const openEdit = (t) => {
    setEditing(t);
    setForm({
      title: t.title,
      description: t.description || '',
      dueDate: t.dueDate ? t.dueDate.slice(0, 16) : '',
      priority: t.priority,
      status: t.status,
      assignedToId: t.assignedToId || '',
      relatedCustomerId: t.relatedCustomerId || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        dueDate: form.dueDate.length === 16 ? `${form.dueDate}:00` : form.dueDate,
        assignedToId: form.assignedToId ? Number(form.assignedToId) : null,
        relatedCustomerId: form.relatedCustomerId ? Number(form.relatedCustomerId) : null,
      };
      if (editing) {
        await tasksApi.update(editing.id, payload);
        showToast('Task updated', 'success');
      } else {
        await tasksApi.create(payload);
        showToast('Task created', 'success');
      }
      setModalOpen(false);
      loadTasks();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (t) => {
    try {
      await tasksApi.toggle(t.id);
      showToast(t.status === 'COMPLETED' ? 'Task reopened' : 'Task completed & logged to timeline', 'success');
      loadTasks();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setSaving(true);
    try {
      await tasksApi.remove(confirmDelete.id);
      showToast('Task deleted', 'success');
      setConfirmDelete(null);
      loadTasks();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const renderCalendar = () => {
    const year = calMonth.getFullYear();
    const month = calMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = Array.from({ length: firstDay + daysInMonth }, (_, i) => (i < firstDay ? null : i - firstDay + 1));

    return (
      <div className="crm-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            {calMonth.toLocaleString('en-US', { month: 'long', year: 'numeric' })}
          </h3>
          <div className="flex items-center gap-1.5">
            <button onClick={() => setCalMonth(new Date(year, month - 1, 1))} className="crm-btn-secondary px-2.5 py-1.5">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button onClick={() => setCalMonth(new Date(year, month + 1, 1))} className="crm-btn-secondary px-2.5 py-1.5">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-semibold uppercase text-slate-400">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <div key={d}>{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-2">
          {cells.map((day, idx) => {
            if (!day) return <div key={idx} className="h-24 rounded-xl bg-slate-50/40" />;
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const dayTasks = calendarTasks.filter((t) => t.dueDate?.startsWith(dateStr));
            return (
              <div key={idx} className="h-24 rounded-xl border border-slate-200/70 bg-white p-2 flex flex-col overflow-hidden">
                <span className="text-xs font-semibold text-slate-700">{day}</span>
                <div className="mt-1 space-y-1 overflow-y-auto">
                  {dayTasks.map((t) => (
                    <div
                      key={t.id}
                      onClick={() => openEdit(t)}
                      className={`truncate rounded px-1.5 py-0.5 text-[10px] font-medium cursor-pointer ${
                        t.status === 'COMPLETED' ? 'bg-emerald-50 text-emerald-700 line-through' : 'bg-navy-50 text-navy-800'
                      }`}
                    >
                      {t.title}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Tasks & Calendar</h1>
          <p className="text-xs text-slate-500 mt-0.5">Manage follow-ups, deadlines, reminders, and team execution</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
            <button
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                viewMode === 'list' ? 'bg-navy-800 text-white' : 'text-slate-600'
              }`}
            >
              <List className="h-3.5 w-3.5" /> List
            </button>
            <button
              onClick={() => setViewMode('calendar')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                viewMode === 'calendar' ? 'bg-navy-800 text-white' : 'text-slate-600'
              }`}
            >
              <CalendarIcon className="h-3.5 w-3.5" /> Calendar
            </button>
          </div>
          <button onClick={openCreate} className="crm-btn-primary">
            <Plus className="h-4 w-4" /> New Task
          </button>
        </div>
      </div>

      {viewMode === 'calendar' ? (
        renderCalendar()
      ) : (
        <>
          <div className="crm-card p-4 flex flex-col sm:flex-row gap-3">
            <select className="crm-input sm:w-48" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}>
              <option value="">All Statuses</option>
              {STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
            </select>
            <select className="crm-input sm:w-48" value={priorityFilter} onChange={(e) => { setPriorityFilter(e.target.value); setPage(0); }}>
              <option value="">All Priorities</option>
              {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>

          <div className="crm-card overflow-hidden">
            {loading ? (
              <TableSkeleton rows={5} cols={5} />
            ) : tasks.length === 0 ? (
              <EmptyState icon={CheckSquare} title="No tasks found" description="Create a task to track your next customer follow-up." />
            ) : (
              <div className="divide-y divide-slate-100">
                {tasks.map((t) => (
                  <div key={t.id} className="px-5 py-4 flex items-center justify-between gap-4 hover:bg-slate-50/60 transition">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <button onClick={() => handleToggle(t)} className="mt-0.5 text-slate-400 hover:text-tealaccent-600 transition">
                        {t.status === 'COMPLETED' ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                        ) : (
                          <Circle className="h-5 w-5" />
                        )}
                      </button>
                      <div className="min-w-0">
                        <p className={`text-sm font-semibold ${t.status === 'COMPLETED' ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                          {t.title}
                        </p>
                        {t.description && <p className="text-xs text-slate-500 mt-0.5 truncate">{t.description}</p>}
                        <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px] text-slate-400">
                          <span>Due: {formatDateTime(t.dueDate)}</span>
                          <span>· Owner: {t.assignedToName || 'Unassigned'}</span>
                          {t.relatedCustomerName && <span>· Customer: {t.relatedCustomerName}</span>}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant={t.priority === 'HIGH' ? 'danger' : t.priority === 'MEDIUM' ? 'warning' : 'neutral'}>
                        {t.priority}
                      </Badge>
                      <button onClick={() => openEdit(t)} className="p-1.5 text-slate-400 hover:text-navy-800">
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button onClick={() => setConfirmDelete(t)} className="p-1.5 text-slate-400 hover:text-rose-600">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <Pagination page={page} totalPages={totalPages} totalElements={totalElements} onPageChange={setPage} />
          </div>
        </>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Task' : 'Create Task'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Task Title</label>
            <input className="crm-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
            <textarea className="crm-input" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Due Date & Time</label>
              <input type="datetime-local" className="crm-input" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} required />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Priority</label>
              <select className="crm-input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Assign To</label>
              <select className="crm-input" value={form.assignedToId} onChange={(e) => setForm({ ...form, assignedToId: e.target.value })}>
                <option value="">Unassigned</option>
                {employees.map((e) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Related Customer</label>
              <select className="crm-input" value={form.relatedCustomerId} onChange={(e) => setForm({ ...form, relatedCustomerId: e.target.value })}>
                <option value="">None</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.fullName}</option>)}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="crm-btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="crm-btn-primary">{saving ? 'Saving...' : 'Save Task'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
        loading={saving}
        title="Delete Task"
        message={`Are you sure you want to delete "${confirmDelete?.title}"?`}
        confirmLabel="Delete"
      />
    </motion.div>
  );
}
