import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Building2, Shield, Bell, Layers, Lock, Plus, Trash2, Save } from 'lucide-react';
import { settingsApi } from '../../api/settings';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../utils/formatters';
import Badge from '../../components/ui/Badge';
import { Skeleton } from '../../components/ui/Skeleton';

const TABS = [
  { id: 'company', label: 'Company Profile', icon: Building2 },
  { id: 'roles', label: 'Roles & Permissions', icon: Shield },
  { id: 'pipelines', label: 'Statuses & Pipeline', icon: Layers },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'security', label: 'Security', icon: Lock },
];

export default function SettingsPage() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('company');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [settingsMap, setSettingsMap] = useState({});
  const [roles, setRoles] = useState([]);
  const [leadStatuses, setLeadStatuses] = useState([]);
  const [pipelineStages, setPipelineStages] = useState([]);

  const [newStatus, setNewStatus] = useState({ name: '', displayOrder: 8, color: '#3B6699' });
  const [newStage, setNewStage] = useState({ name: '', displayOrder: 8, defaultProbability: 50, color: '#1E3A5F' });

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await settingsApi.getAll();
      const map = {};
      (res.settings || []).forEach((s) => {
        map[s.settingKey] = s.settingValue;
      });
      setSettingsMap(map);
      setRoles(res.roles || []);
      setLeadStatuses(res.leadStatuses || []);
      setPipelineStages(res.pipelineStages || []);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const saveSettingsMap = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await settingsApi.update(settingsMap);
      showToast('Settings saved', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddStatus = async (e) => {
    e.preventDefault();
    if (!newStatus.name.trim()) return;
    try {
      await settingsApi.addLeadStatus({ ...newStatus, displayOrder: Number(newStatus.displayOrder) });
      setNewStatus({ name: '', displayOrder: leadStatuses.length + 1, color: '#3B6699' });
      showToast('Custom lead status added', 'success');
      loadSettings();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleAddStage = async (e) => {
    e.preventDefault();
    if (!newStage.name.trim()) return;
    try {
      await settingsApi.addPipelineStage({
        ...newStage,
        displayOrder: Number(newStage.displayOrder),
        defaultProbability: Number(newStage.defaultProbability),
      });
      setNewStage({ name: '', displayOrder: pipelineStages.length + 1, defaultProbability: 50, color: '#1E3A5F' });
      showToast('Custom pipeline stage added', 'success');
      loadSettings();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleDeleteStatus = async (id) => {
    try {
      await settingsApi.deleteLeadStatus(id);
      showToast('Lead status deleted', 'success');
      loadSettings();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleDeleteStage = async (id) => {
    try {
      await settingsApi.deletePipelineStage(id);
      showToast('Pipeline stage deleted', 'success');
      loadSettings();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  if (loading) return <Skeleton className="h-96 rounded-2xl" />;

  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">System Settings</h1>
        <p className="text-xs text-slate-500 mt-0.5">Configure organization profile, RBAC roles, custom stages, and security</p>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition whitespace-nowrap ${
                activeTab === t.id
                  ? 'bg-navy-800 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'company' && (
        <form onSubmit={saveSettingsMap} className="crm-card p-6 space-y-4 max-w-2xl">
          <h3 className="text-sm font-semibold text-slate-900">Company Profile</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Company Name</label>
              <input className="crm-input" value={settingsMap['company.name'] || ''} onChange={(e) => setSettingsMap({ ...settingsMap, 'company.name': e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Contact Email</label>
              <input className="crm-input" value={settingsMap['company.email'] || ''} onChange={(e) => setSettingsMap({ ...settingsMap, 'company.email': e.target.value })} />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
              <input className="crm-input" value={settingsMap['company.phone'] || ''} onChange={(e) => setSettingsMap({ ...settingsMap, 'company.phone': e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Default Currency</label>
              <input className="crm-input" value={settingsMap['company.currency'] || 'USD'} onChange={(e) => setSettingsMap({ ...settingsMap, 'company.currency': e.target.value })} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Headquarters Address</label>
            <input className="crm-input" value={settingsMap['company.address'] || ''} onChange={(e) => setSettingsMap({ ...settingsMap, 'company.address': e.target.value })} />
          </div>
          <button type="submit" disabled={saving} className="crm-btn-primary">
            <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Company Profile'}
          </button>
        </form>
      )}

      {activeTab === 'roles' && (
        <div className="crm-card p-6 space-y-4">
          <h3 className="text-sm font-semibold text-slate-900">Enterprise Roles & Permissions</h3>
          <div className="grid md:grid-cols-2 gap-4">
            {roles.map((r) => (
              <div key={r.id} className="rounded-2xl border border-slate-200/80 p-4 bg-warm">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-navy-900">{r.displayName}</h4>
                  <Badge variant="navy">{r.name}</Badge>
                </div>
                <p className="text-xs text-slate-600 mt-1">{r.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'pipelines' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="crm-card p-6 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">Custom Lead Statuses</h3>
            <form onSubmit={handleAddStatus} className="flex gap-2">
              <input className="crm-input flex-1" placeholder="Status name" value={newStatus.name} onChange={(e) => setNewStatus({ ...newStatus, name: e.target.value })} />
              <input type="color" className="h-10 w-12 rounded-xl border border-slate-200 p-1" value={newStatus.color} onChange={(e) => setNewStatus({ ...newStatus, color: e.target.value })} />
              <button type="submit" className="crm-btn-primary"><Plus className="h-4 w-4" /></button>
            </form>
            <div className="divide-y divide-slate-100">
              {leadStatuses.map((s) => (
                <div key={s.id} className="py-2.5 flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2.5">
                    <span className="h-3 w-3 rounded-full" style={{ backgroundColor: s.color }} />
                    <span className="font-medium text-slate-800">{s.name}</span>
                  </div>
                  {!s.defaultStatus && !s.converted && (
                    <button onClick={() => handleDeleteStatus(s.id)} className="text-slate-400 hover:text-rose-600">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="crm-card p-6 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">Custom Pipeline Stages</h3>
            <form onSubmit={handleAddStage} className="flex gap-2">
              <input className="crm-input flex-1" placeholder="Stage name" value={newStage.name} onChange={(e) => setNewStage({ ...newStage, name: e.target.value })} />
              <input type="number" className="crm-input w-20" placeholder="%" value={newStage.defaultProbability} onChange={(e) => setNewStage({ ...newStage, defaultProbability: e.target.value })} />
              <button type="submit" className="crm-btn-primary"><Plus className="h-4 w-4" /></button>
            </form>
            <div className="divide-y divide-slate-100">
              {pipelineStages.map((s) => (
                <div key={s.id} className="py-2.5 flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2.5">
                    <span className="h-3 w-3 rounded-full" style={{ backgroundColor: s.color }} />
                    <span className="font-medium text-slate-800">{s.name}</span>
                    <span className="text-xs text-slate-400">({s.defaultProbability}%)</span>
                  </div>
                  {!s.closedWon && !s.closedLost && (
                    <button onClick={() => handleDeleteStage(s.id)} className="text-slate-400 hover:text-rose-600">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'notifications' && (
        <form onSubmit={saveSettingsMap} className="crm-card p-6 space-y-4 max-w-xl">
          <h3 className="text-sm font-semibold text-slate-900">Notification Preferences</h3>
          {[
            { key: 'notifications.email_alerts', label: 'Send email alerts for assigned leads and tasks' },
            { key: 'notifications.deal_won_alerts', label: 'Notify leadership when deals are marked Closed Won' },
            { key: 'notifications.daily_digest', label: 'Daily morning pipeline digest' },
          ].map((item) => (
            <label key={item.key} className="flex items-center justify-between p-3 rounded-xl border border-slate-200/70 cursor-pointer">
              <span className="text-sm text-slate-700">{item.label}</span>
              <input
                type="checkbox"
                checked={settingsMap[item.key] === 'true'}
                onChange={(e) => setSettingsMap({ ...settingsMap, [item.key]: String(e.target.checked) })}
                className="h-4 w-4 accent-navy-800"
              />
            </label>
          ))}
          <button type="submit" disabled={saving} className="crm-btn-primary">Save Preferences</button>
        </form>
      )}

      {activeTab === 'security' && (
        <form onSubmit={saveSettingsMap} className="crm-card p-6 space-y-4 max-w-xl">
          <h3 className="text-sm font-semibold text-slate-900">Security Settings</h3>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Session Timeout (minutes)</label>
            <input
              type="number"
              className="crm-input"
              value={settingsMap['security.session_timeout_minutes'] || '480'}
              onChange={(e) => setSettingsMap({ ...settingsMap, 'security.session_timeout_minutes': e.target.value })}
            />
          </div>
          <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200/70 cursor-pointer">
            <span className="text-sm text-slate-700">Enforce strong passwords (minimum 8 characters)</span>
            <input
              type="checkbox"
              checked={settingsMap['security.enforce_strong_passwords'] === 'true'}
              onChange={(e) => setSettingsMap({ ...settingsMap, 'security.enforce_strong_passwords': String(e.target.checked) })}
              className="h-4 w-4 accent-navy-800"
            />
          </label>
          <button type="submit" disabled={saving} className="crm-btn-primary">Save Security Policy</button>
        </form>
      )}
    </motion.div>
  );
}
