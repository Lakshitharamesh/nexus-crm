import { useState, useEffect, useRef } from 'react';
import { NavLink, Outlet, useLocation, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  UserPlus,
  Users,
  Kanban,
  CheckSquare,
  UserCog,
  MessageSquare,
  BarChart3,
  Settings,
  Search,
  Bell,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  ChevronRight as CrumbChevron,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { dashboardApi } from '../../api/dashboard';
import { getInitials, formatDateTime } from '../../utils/formatters';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['SUPER_ADMIN', 'CRM_ADMIN', 'SALES_MANAGER', 'SALES_REP', 'SUPPORT_EXECUTIVE'] },
  { to: '/leads', label: 'Leads', icon: UserPlus, roles: ['SUPER_ADMIN', 'CRM_ADMIN', 'SALES_MANAGER', 'SALES_REP'] },
  { to: '/customers', label: 'Customers', icon: Users, roles: ['SUPER_ADMIN', 'CRM_ADMIN', 'SALES_MANAGER', 'SALES_REP', 'SUPPORT_EXECUTIVE'] },
  { to: '/pipeline', label: 'Sales Pipeline', icon: Kanban, roles: ['SUPER_ADMIN', 'CRM_ADMIN', 'SALES_MANAGER', 'SALES_REP'] },
  { to: '/tasks', label: 'Tasks & Calendar', icon: CheckSquare, roles: ['SUPER_ADMIN', 'CRM_ADMIN', 'SALES_MANAGER', 'SALES_REP', 'SUPPORT_EXECUTIVE'] },
  { to: '/communication', label: 'Communication', icon: MessageSquare, roles: ['SUPER_ADMIN', 'CRM_ADMIN', 'SALES_MANAGER', 'SALES_REP', 'SUPPORT_EXECUTIVE'] },
  { to: '/employees', label: 'Employees', icon: UserCog, roles: ['SUPER_ADMIN', 'CRM_ADMIN', 'SALES_MANAGER'] },
  { to: '/reports', label: 'Reports', icon: BarChart3, roles: ['SUPER_ADMIN', 'CRM_ADMIN', 'SALES_MANAGER'] },
  { to: '/settings', label: 'Settings', icon: Settings, roles: ['SUPER_ADMIN', 'CRM_ADMIN'] },
];

const ROUTE_LABELS = {
  dashboard: 'Dashboard',
  leads: 'Lead Management',
  customers: 'Customers',
  pipeline: 'Sales Pipeline',
  tasks: 'Tasks & Activities',
  communication: 'Communication Center',
  employees: 'Employee Management',
  reports: 'Reports & Analytics',
  settings: 'System Settings',
};

export default function AppShell() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchOpen, setSearchOpen] = useState(false);

  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchRef = useRef(null);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  const visibleNav = NAV_ITEMS.filter((item) => !user || item.roles.includes(user.role));

  const fetchNotifications = async () => {
    try {
      const res = await dashboardApi.getNotifications();
      setNotifications(res.items || []);
      setUnreadCount(res.unreadCount || 0);
    } catch {
      // silent
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 45000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (searchQuery.trim().length >= 2) {
        try {
          const data = await dashboardApi.search(searchQuery);
          setSearchResults(data);
          setSearchOpen(true);
        } catch {
          setSearchResults([]);
        }
      } else {
        setSearchResults([]);
        setSearchOpen(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkRead = async (n) => {
    if (!n.read) {
      await dashboardApi.markNotificationRead(n.id);
      fetchNotifications();
    }
    setNotifOpen(false);
    if (n.link) navigate(n.link);
  };

  const handleMarkAllRead = async () => {
    await dashboardApi.markAllNotificationsRead();
    fetchNotifications();
  };

  const segments = location.pathname.split('/').filter(Boolean);

  return (
    <div className="min-h-screen flex bg-[#F8F9FB] text-slate-800">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col border-r border-slate-200/80 bg-white transition-all duration-200 shrink-0 ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-100">
          <Link to="/dashboard" className="flex items-center gap-2.5 overflow-hidden">
            <div className="h-9 w-9 rounded-xl bg-navy-800 text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="h-5 w-5 text-teal-300" />
            </div>
            {!collapsed && (
              <div className="truncate">
                <span className="text-sm font-bold tracking-tight text-navy-900">NEXUS</span>
                <span className="ml-1 text-[10px] font-semibold uppercase tracking-widest text-tealaccent-600">CRM</span>
              </div>
            )}
          </Link>
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-navy-800 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        {!collapsed && user && (
          <div className="p-3 m-3 rounded-2xl bg-warm border border-slate-200/70">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Active Role</p>
            <p className="text-xs font-semibold text-navy-800 mt-0.5">{user.roleDisplayName}</p>
            <p className="text-[11px] text-slate-500 truncate">{user.departmentName || 'Enterprise'}</p>
          </div>
        )}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-slate-900/40"
            />
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              className="relative z-10 w-64 bg-white h-full flex flex-col shadow-elevated"
            >
              <div className="h-16 flex items-center justify-between px-4 border-b border-slate-100">
                <span className="text-base font-bold text-navy-900">NEXUS CRM</span>
                <button onClick={() => setMobileOpen(false)} className="p-1.5 text-slate-400">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex-1 p-3 space-y-1">
                {visibleNav.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${
                          isActive ? 'bg-navy-800 text-white' : 'text-slate-600 hover:bg-slate-100'
                        }`
                      }
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navbar */}
        <header className="h-16 bg-white/95 backdrop-blur border-b border-slate-200/80 px-4 lg:px-7 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Breadcrumbs */}
            <nav className="hidden sm:flex items-center gap-1.5 text-xs text-slate-500">
              <Link to="/dashboard" className="hover:text-navy-800 font-medium">
                NEXUS
              </Link>
              {segments.map((seg, i) => {
                const label = ROUTE_LABELS[seg] || (Number.isNaN(Number(seg)) ? seg : `#${seg}`);
                const isLast = i === segments.length - 1;
                return (
                  <span key={seg} className="flex items-center gap-1.5">
                    <CrumbChevron className="h-3.5 w-3.5 text-slate-300" />
                    <span className={isLast ? 'font-semibold text-slate-800' : 'text-slate-500'}>{label}</span>
                  </span>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3 flex-1 justify-end max-w-2xl">
            {/* Global Search */}
            <div ref={searchRef} className="relative w-full max-w-xs hidden md:block">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => searchResults.length > 0 && setSearchOpen(true)}
                placeholder="Search leads, customers, deals..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-navy-500 focus:outline-none focus:ring-2 focus:ring-navy-500/15 transition"
              />
              {searchOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-white border border-slate-200 shadow-elevated overflow-hidden z-50">
                  <div className="px-3.5 py-2 border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Search Results
                  </div>
                  {searchResults.length === 0 ? (
                    <div className="px-4 py-6 text-center text-xs text-slate-500">No matching records found</div>
                  ) : (
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                      {searchResults.map((r) => (
                        <button
                          key={`${r.type}-${r.id}`}
                          onClick={() => {
                            setSearchOpen(false);
                            setSearchQuery('');
                            navigate(r.link);
                          }}
                          className="w-full text-left px-4 py-2.5 hover:bg-slate-50 flex items-center justify-between gap-2 transition"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-800 truncate">{r.title}</p>
                            <p className="text-[11px] text-slate-500 truncate">{r.subtitle}</p>
                          </div>
                          <span className="shrink-0 rounded-full bg-navy-50 px-2 py-0.5 text-[10px] font-semibold text-navy-700">
                            {r.type}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Notification Center */}
            <div ref={notifRef} className="relative">
              <button
                onClick={() => setNotifOpen((o) => !o)}
                className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 transition"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-tealaccent-600 text-[10px] font-bold text-white flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white border border-slate-200 shadow-elevated overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-800">Notifications</span>
                    {unreadCount > 0 && (
                      <button onClick={handleMarkAllRead} className="text-[11px] font-medium text-navy-700 hover:underline">
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-500">All caught up!</div>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          onClick={() => handleMarkRead(n)}
                          className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition ${!n.read ? 'bg-navy-50/30' : ''}`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-semibold text-slate-800">{n.title}</p>
                            {!n.read && <span className="h-2 w-2 rounded-full bg-tealaccent-600 mt-1 shrink-0" />}
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{n.message}</p>
                          <p className="text-[10px] text-slate-400 mt-1">{formatDateTime(n.createdAt)}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Menu */}
            <div ref={profileRef} className="relative">
              <button
                onClick={() => setProfileOpen((o) => !o)}
                className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 hover:bg-slate-50 transition"
              >
                <div className="h-7 w-7 rounded-lg bg-navy-800 text-white text-xs font-semibold flex items-center justify-center">
                  {getInitials(user?.fullName)}
                </div>
                <div className="hidden sm:block text-left">
                  <p className="text-xs font-semibold text-slate-800 leading-none">{user?.fullName}</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">{user?.roleDisplayName}</p>
                </div>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white border border-slate-200 shadow-elevated p-2 z-50">
                  <div className="px-3 py-2 border-b border-slate-100 mb-1">
                    <p className="text-xs font-semibold text-slate-800 truncate">{user?.fullName}</p>
                    <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
                  </div>
                  {['SUPER_ADMIN', 'CRM_ADMIN'].includes(user?.role) && (
                    <button
                      onClick={() => {
                        setProfileOpen(false);
                        navigate('/settings');
                      }}
                      className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Settings className="h-3.5 w-3.5" /> System Settings
                    </button>
                  )}
                  <button
                    onClick={() => {
                      logout();
                      navigate('/login');
                    }}
                    className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
                  >
                    <LogOut className="h-3.5 w-3.5" /> Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
