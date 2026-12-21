import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Plus, Calendar, User, Pencil, Trash2, TrendingUp, DollarSign, Award, Briefcase } from 'lucide-react';
import { dealsApi } from '../../api/deals';
import { customersApi } from '../../api/customers';
import { employeesApi } from '../../api/employees';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDate, getErrorMessage } from '../../utils/formatters';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { Skeleton } from '../../components/ui/Skeleton';

export default function PipelinePage() {
  const { showToast } = useToast();

  const [board, setBoard] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [draggedDealId, setDraggedDealId] = useState(null);
  const [dragOverStageId, setDragOverStageId] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: '',
    amount: '25000',
    stageId: '',
    probability: 20,
    expectedCloseDate: '',
    customerId: '',
    assignedToId: '',
    description: '',
  });

  const loadBoard = useCallback(async () => {
    setLoading(true);
    try {
      const [b, custs, emps] = await Promise.all([
        dealsApi.getBoard(),
        customersApi.listAll(),
        employeesApi.listAll(),
      ]);
      setBoard(b);
      setCustomers(custs || []);
      setEmployees(emps || []);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadBoard();
  }, [loadBoard]);

  const openCreate = (stageId) => {
    setEditing(null);
    const defaultStage = stageId || board?.stages?.[0]?.id || '';
    const stageObj = board?.stages?.find((s) => s.id === defaultStage);
    setForm({
      title: '',
      amount: '30000',
      stageId: defaultStage,
      probability: stageObj?.defaultProbability ?? 20,
      expectedCloseDate: '',
      customerId: customers[0]?.id || '',
      assignedToId: employees[0]?.id || '',
      description: '',
    });
    setModalOpen(true);
  };

  const openEdit = (deal) => {
    setEditing(deal);
    setForm({
      title: deal.title,
      amount: String(deal.amount),
      stageId: deal.stageId,
      probability: deal.probability,
      expectedCloseDate: deal.expectedCloseDate || '',
      customerId: deal.customerId || '',
      assignedToId: deal.assignedToId || '',
      description: deal.description || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        amount: Number(form.amount || 0),
        stageId: Number(form.stageId),
        probability: Number(form.probability),
        expectedCloseDate: form.expectedCloseDate || null,
        customerId: form.customerId ? Number(form.customerId) : null,
        assignedToId: form.assignedToId ? Number(form.assignedToId) : null,
      };
      if (editing) {
        await dealsApi.update(editing.id, payload);
        showToast('Deal updated', 'success');
      } else {
        await dealsApi.create(payload);
        showToast('Deal created', 'success');
      }
      setModalOpen(false);
      loadBoard();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDrop = async (targetStageId) => {
    setDragOverStageId(null);
    if (!draggedDealId) return;
    const deal = board.deals.find((d) => d.id === draggedDealId);
    setDraggedDealId(null);
    if (!deal || deal.stageId === targetStageId) return;

    try {
      await dealsApi.moveStage(deal.id, targetStageId);
      const targetStage = board.stages.find((s) => s.id === targetStageId);
      showToast(
        targetStage?.closedWon
          ? `Deal "${deal.title}" marked Closed Won! Revenue analytics updated.`
          : `Moved "${deal.title}" to ${targetStage?.name}`,
        targetStage?.closedWon ? 'success' : 'info'
      );
      loadBoard();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setSaving(true);
    try {
      await dealsApi.remove(confirmDelete.id);
      showToast('Deal deleted', 'success');
      setConfirmDelete(null);
      loadBoard();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading && !board) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
        </div>
        <Skeleton className="h-[500px] rounded-2xl" />
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Sales Pipeline</h1>
          <p className="text-xs text-slate-500 mt-0.5">Drag and drop deals across stages; dashboard revenue updates automatically</p>
        </div>
        <button onClick={() => openCreate()} className="crm-btn-primary">
          <Plus className="h-4 w-4" /> New Deal
        </button>
      </div>

      {/* Pipeline Analytics Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="crm-card p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500">Active Pipeline</p>
            <p className="text-xl font-bold text-slate-900 mt-1">{formatCurrency(board?.totalPipelineValue)}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-navy-50 text-navy-800"><Briefcase className="h-5 w-5" /></div>
        </div>
        <div className="crm-card p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500">Weighted Forecast</p>
            <p className="text-xl font-bold text-lavender-600 mt-1">{formatCurrency(board?.weightedForecast)}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-lavender-50 text-lavender-600"><TrendingUp className="h-5 w-5" /></div>
        </div>
        <div className="crm-card p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500">Closed Won Revenue</p>
            <p className="text-xl font-bold text-tealaccent-700 mt-1">{formatCurrency(board?.closedWonValue)}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-tealaccent-50 text-tealaccent-700"><DollarSign className="h-5 w-5" /></div>
        </div>
        <div className="crm-card p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500">Win Rate</p>
            <p className="text-xl font-bold text-slate-900 mt-1">{board?.winRate ?? 0}%</p>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700"><Award className="h-5 w-5" /></div>
        </div>
      </div>

      {/* Kanban Board */}
      <div className="flex gap-4 overflow-x-auto pb-4">
        {(board?.stages || []).map((stage) => {
          const stageDeals = (board?.deals || []).filter((d) => d.stageId === stage.id);
          const stageTotal = stageDeals.reduce((sum, d) => sum + Number(d.amount || 0), 0);
          const isOver = dragOverStageId === stage.id;

          return (
            <div
              key={stage.id}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverStageId(stage.id);
              }}
              onDragLeave={() => setDragOverStageId(null)}
              onDrop={() => handleDrop(stage.id)}
              className={`w-72 shrink-0 rounded-2xl border transition flex flex-col max-h-[68vh] ${
                isOver ? 'border-navy-500 bg-navy-50/40' : 'border-slate-200/80 bg-slate-100/60'
              }`}
            >
              <div className="p-3.5 border-b border-slate-200/70 bg-white rounded-t-2xl">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: stage.color }} />
                    <h3 className="text-xs font-bold text-slate-800">{stage.name}</h3>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                    {stageDeals.length}
                  </span>
                </div>
                <p className="text-xs font-semibold text-slate-500 mt-1">{formatCurrency(stageTotal)}</p>
              </div>

              <div className="p-2.5 space-y-2.5 overflow-y-auto flex-1">
                {stageDeals.map((deal) => (
                  <div
                    key={deal.id}
                    draggable
                    onDragStart={() => setDraggedDealId(deal.id)}
                    onDragEnd={() => {
                      setDraggedDealId(null);
                      setDragOverStageId(null);
                    }}
                    className="rounded-xl bg-white p-3.5 border border-slate-200/80 shadow-card hover:shadow-elevated cursor-grab active:cursor-grabbing transition group"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-900 leading-snug">{deal.title}</p>
                      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition">
                        <button onClick={() => openEdit(deal)} className="p-1 text-slate-400 hover:text-navy-800">
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button onClick={() => setConfirmDelete(deal)} className="p-1 text-slate-400 hover:text-rose-600">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="text-sm font-bold text-navy-800 mt-2">{formatCurrency(deal.amount)}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                      {deal.companyName || deal.customerName || 'No account linked'}
                    </p>

                    <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1 truncate">
                        <User className="h-3 w-3" /> {deal.assignedToName || 'Unassigned'}
                      </span>
                      <span className="inline-flex items-center gap-1 shrink-0">
                        <Calendar className="h-3 w-3" /> {formatDate(deal.expectedCloseDate)}
                      </span>
                    </div>
                  </div>
                ))}

                <button
                  onClick={() => openCreate(stage.id)}
                  className="w-full py-2 rounded-xl border border-dashed border-slate-300 text-xs font-medium text-slate-500 hover:border-navy-500 hover:text-navy-800 transition"
                >
                  + Add Deal
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Deal Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Deal' : 'Create New Deal'} maxWidth="max-w-xl">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Deal Title</label>
            <input className="crm-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Deal Value ($)</label>
              <input type="number" className="crm-input" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Pipeline Stage</label>
              <select
                className="crm-input"
                value={form.stageId}
                onChange={(e) => {
                  const sid = Number(e.target.value);
                  const st = board?.stages?.find((s) => s.id === sid);
                  setForm({ ...form, stageId: sid, probability: st?.defaultProbability ?? form.probability });
                }}
              >
                {(board?.stages || []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Probability (%)</label>
              <input type="number" min="0" max="100" className="crm-input" value={form.probability} onChange={(e) => setForm({ ...form, probability: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Expected Close Date</label>
              <input type="date" className="crm-input" value={form.expectedCloseDate} onChange={(e) => setForm({ ...form, expectedCloseDate: e.target.value })} />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Customer</label>
              <select className="crm-input" value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })}>
                <option value="">None</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.fullName} ({c.companyName || 'Direct'})</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Deal Owner</label>
              <select className="crm-input" value={form.assignedToId} onChange={(e) => setForm({ ...form, assignedToId: e.target.value })}>
                <option value="">Unassigned</option>
                {employees.map((emp) => <option key={emp.id} value={emp.id}>{emp.fullName}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
            <textarea className="crm-input" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="crm-btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="crm-btn-primary">{saving ? 'Saving...' : 'Save Deal'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
        loading={saving}
        title="Delete Deal"
        message={`Are you sure you want to delete "${confirmDelete?.title}"?`}
        confirmLabel="Delete"
      />
    </motion.div>
  );
}
