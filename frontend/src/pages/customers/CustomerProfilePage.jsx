import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Building2,
  Mail,
  Phone,
  Briefcase,
  FileText,
  MessageSquare,
  Activity as ActivityIcon,
  Plus,
  Trash2,
} from 'lucide-react';
import { customersApi } from '../../api/customers';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDate, formatDateTime, getErrorMessage, getInitials } from '../../utils/formatters';
import Badge from '../../components/ui/Badge';
import { Skeleton } from '../../components/ui/Skeleton';
import Modal from '../../components/ui/Modal';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'activities', label: 'Activities' },
  { id: 'deals', label: 'Deals' },
  { id: 'documents', label: 'Documents' },
  { id: 'communication', label: 'Communication & Notes' },
];

export default function CustomerProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  const [noteContent, setNoteContent] = useState('');
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [docForm, setDocForm] = useState({ fileName: '', fileType: 'PDF', fileSize: '245000', fileUrl: '' });
  const [submitting, setSubmitting] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const data = await customersApi.getProfile(id);
      setProfile(data);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load customer profile'), 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteContent.trim()) return;
    setSubmitting(true);
    try {
      await customersApi.addNote(id, { content: noteContent, internal: true });
      setNoteContent('');
      showToast('Note added', 'success');
      loadProfile();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddDoc = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await customersApi.addDocument(id, {
        ...docForm,
        fileSize: Number(docForm.fileSize || 0),
      });
      setDocModalOpen(false);
      setDocForm({ fileName: '', fileType: 'PDF', fileSize: '245000', fileUrl: '' });
      showToast('Document attached', 'success');
      loadProfile();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteDoc = async (docId) => {
    try {
      await customersApi.deleteDocument(docId);
      showToast('Document removed', 'success');
      loadProfile();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }

  if (!profile) return null;
  const { customer, activities, deals, documents, notes } = profile;

  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
      <button onClick={() => navigate('/customers')} className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-navy-800">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Customers
      </button>

      {/* Header Card */}
      <div className="crm-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-navy-800 text-white text-lg font-bold flex items-center justify-center">
            {getInitials(customer.fullName)}
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl font-bold text-slate-900">{customer.fullName}</h1>
              <Badge variant="lavender">{customer.segment.replace('_', ' ')}</Badge>
              <Badge variant="success">{customer.status}</Badge>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {customer.jobTitle || 'Contact'} at <strong className="text-slate-700">{customer.companyName || 'Independent'}</strong>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-6 border-t md:border-t-0 pt-4 md:pt-0 border-slate-100">
          <div>
            <p className="text-[11px] text-slate-400 uppercase tracking-wider">Lifetime Value</p>
            <p className="text-lg font-bold text-tealaccent-700">{formatCurrency(customer.lifetimeValue)}</p>
          </div>
          <div>
            <p className="text-[11px] text-slate-400 uppercase tracking-wider">Account Manager</p>
            <p className="text-sm font-semibold text-slate-800">{customer.assignedManagerName || 'Unassigned'}</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-slate-200 overflow-x-auto">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition whitespace-nowrap ${
              activeTab === tab.id
                ? 'border-navy-800 text-navy-800'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="grid md:grid-cols-2 gap-6">
          <div className="crm-card p-6 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">Contact & Company Details</h3>
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-3 text-slate-600">
                <Mail className="h-4 w-4 text-slate-400" /> {customer.email}
              </div>
              <div className="flex items-center gap-3 text-slate-600">
                <Phone className="h-4 w-4 text-slate-400" /> {customer.phone || 'Not provided'}
              </div>
              <div className="flex items-center gap-3 text-slate-600">
                <Building2 className="h-4 w-4 text-slate-400" /> {customer.companyName || '—'} ({customer.companyIndustry || 'General'})
              </div>
              <div className="flex items-center gap-3 text-slate-600">
                <Briefcase className="h-4 w-4 text-slate-400" /> Lead Source: {customer.leadSource || 'Direct'}
              </div>
            </div>
          </div>
          <div className="crm-card p-6 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">Account Summary Notes</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {customer.notes || 'No executive summary notes recorded yet.'}
            </p>
            <p className="text-xs text-slate-400 pt-2">Customer since {formatDate(customer.createdAt)}</p>
          </div>
        </div>
      )}

      {activeTab === 'activities' && (
        <div className="crm-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <ActivityIcon className="h-4 w-4 text-navy-700" />
            <h3 className="text-sm font-semibold text-slate-900">Activity Timeline</h3>
          </div>
          {activities.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">No activities logged for this customer.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {activities.map((a) => (
                <div key={a.id} className="py-3.5 flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="navy">{a.type}</Badge>
                      <span className="text-sm font-semibold text-slate-800">{a.subject}</span>
                    </div>
                    {a.description && <p className="text-xs text-slate-600 mt-1">{a.description}</p>}
                    <p className="text-[11px] text-slate-400 mt-1">By {a.performedByName} · Outcome: {a.outcome || 'Logged'}</p>
                  </div>
                  <span className="text-xs text-slate-400 shrink-0">{formatDateTime(a.activityDate)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'deals' && (
        <div className="crm-card p-6">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Associated Deals & Purchase History</h3>
          {deals.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">No deals linked to this customer.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {deals.map((d) => (
                <div key={d.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{d.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Expected close: {formatDate(d.expectedCloseDate)} · Probability: {d.probability}%
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-slate-900">{formatCurrency(d.amount)}</p>
                    <Badge variant="teal">{d.stageName}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'documents' && (
        <div className="crm-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Account Documents</h3>
            <button onClick={() => setDocModalOpen(true)} className="crm-btn-primary text-xs py-2">
              <Plus className="h-3.5 w-3.5" /> Attach Document
            </button>
          </div>
          {documents.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">No documents attached yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {documents.map((doc) => (
                <div key={doc.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-navy-50 text-navy-700">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div>
                      <a href={doc.fileUrl} target="_blank" rel="noreferrer" className="text-sm font-medium text-navy-800 hover:underline">
                        {doc.fileName}
                      </a>
                      <p className="text-xs text-slate-400">
                        {doc.fileType || 'FILE'} · Uploaded by {doc.uploadedByName} on {formatDate(doc.createdAt)}
                      </p>
                    </div>
                  </div>
                  <button onClick={() => handleDeleteDoc(doc.id)} className="p-1.5 text-slate-400 hover:text-rose-600">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'communication' && (
        <div className="crm-card p-6 space-y-5">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-lavender-600" />
            <h3 className="text-sm font-semibold text-slate-900">Internal Notes & Communication</h3>
          </div>
          <form onSubmit={handleAddNote} className="flex gap-2">
            <input
              type="text"
              className="crm-input flex-1"
              placeholder="Write an internal note about this customer..."
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
            />
            <button type="submit" disabled={submitting} className="crm-btn-primary">
              Add Note
            </button>
          </form>
          <div className="space-y-3">
            {notes.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">No notes yet.</p>
            ) : (
              notes.map((n) => (
                <div key={n.id} className="rounded-xl bg-warm border border-slate-200/70 p-4">
                  <p className="text-sm text-slate-800">{n.content}</p>
                  <p className="text-[11px] text-slate-400 mt-2">
                    {n.authorName} · {formatDateTime(n.createdAt)}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      <Modal isOpen={docModalOpen} onClose={() => setDocModalOpen(false)} title="Attach Document" maxWidth="max-w-md">
        <form onSubmit={handleAddDoc} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Document Name</label>
            <input className="crm-input" placeholder="Enterprise_MSA_2026.pdf" value={docForm.fileName} onChange={(e) => setDocForm({ ...docForm, fileName: e.target.value })} required />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Document URL</label>
            <input className="crm-input" placeholder="https://docs.nexuscrm.io/msa.pdf" value={docForm.fileUrl} onChange={(e) => setDocForm({ ...docForm, fileUrl: e.target.value })} required />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setDocModalOpen(false)} className="crm-btn-secondary">Cancel</button>
            <button type="submit" disabled={submitting} className="crm-btn-primary">Attach</button>
          </div>
        </form>
      </Modal>
    </motion.div>
  );
}
