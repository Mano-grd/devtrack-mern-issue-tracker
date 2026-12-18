import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  ListChecks,
  PlusSquare,
  Settings,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Bug,
  Plus,
  Database,
} from 'lucide-react';
import { fetchHealth } from '../services/issueService.js';
import { useAuth } from '../hooks/useAuth.jsx';

function resolvePageTitle(pathname) {
  if (pathname === '/') return 'Workspace Overview';
  if (pathname === '/issues') return 'All Issues';
  if (pathname === '/issues/new') return 'Create Issue';
  if (pathname.endsWith('/edit')) return 'Edit Issue';
  if (pathname.startsWith('/issues/')) return 'Issue Details';
  if (pathname === '/users') return 'Users & Role Management';
  if (pathname === '/settings') return 'Settings & About';
  return 'DevTrack';
}

export default function AppLayout() {
  const { user, isAdmin, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dbHealth, setDbHealth] = useState({
    checked: false,
    connected: false,
    state: 'checking',
  });
  const location = useLocation();

  const navItems = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/issues', label: 'All Issues', icon: ListChecks, end: false },
    { to: '/issues/new', label: 'Create Issue', icon: PlusSquare, end: true },
    ...(isAdmin
      ? [{ to: '/users', label: 'Users & Roles', icon: ShieldCheck, end: true }]
      : []),
    { to: '/settings', label: 'Settings & About', icon: Settings, end: true },
  ];

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    let active = true;
    fetchHealth()
      .then((data) => {
        if (!active) return;
        setDbHealth({
          checked: true,
          connected: Boolean(data?.database?.connected),
          state: data?.database?.state || 'disconnected',
        });
      })
      .catch(() => {
        if (!active) return;
        setDbHealth({
          checked: true,
          connected: false,
          state: 'unreachable',
        });
      });
    return () => {
      active = false;
    };
  }, [location.pathname]);

  const pageTitle = resolvePageTitle(location.pathname);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0E131E] border-r border-white/[0.08]">
      <div className="flex h-16 items-center justify-between border-b border-white/[0.08] px-5">
        <Link
          to="/"
          className="flex items-center gap-2.5 text-slate-100 focus-visible:outline-2 focus-visible:outline-violet-400"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-violet-500/30 bg-violet-600/15 text-violet-400">
            <Bug className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="leading-tight">
            <span className="block text-base font-semibold tracking-tight text-slate-100 whitespace-nowrap">
              DevTrack
            </span>
            <span className="block text-[11px] text-slate-400 whitespace-nowrap">
              Frigga Cloud Labs
            </span>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
          className="rounded-md p-1.5 text-slate-400 hover:bg-white/5 hover:text-slate-100 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav aria-label="Primary navigation" className="flex-1 space-y-1 p-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-violet-600/15 text-violet-300 border border-violet-500/25'
                    : 'text-slate-400 border border-transparent hover:bg-white/[0.04] hover:text-slate-100'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="space-y-2.5 border-t border-white/[0.08] p-4">
        {user && (
          <div className="rounded-lg border border-white/[0.07] bg-[#111622] px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-slate-200">
                  {user.name}
                </p>
                <p className="font-mono text-[11px] text-violet-300">
                  {user.role}
                </p>
              </div>
              <button
                type="button"
                onClick={logout}
                aria-label="Sign out"
                title="Sign out"
                className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-rose-300 shrink-0"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        <Link
          to="/settings"
          className="flex items-center justify-between rounded-lg border border-white/[0.07] bg-[#111622] px-3 py-2.5 text-xs transition-colors hover:border-white/15"
        >
          <span className="flex items-center gap-2 text-slate-300 whitespace-nowrap">
            <Database className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span>MongoDB</span>
          </span>
          <span
            className={`font-mono text-[11px] font-medium whitespace-nowrap ${
              !dbHealth.checked
                ? 'text-slate-400'
                : dbHealth.connected
                ? 'text-emerald-400'
                : 'text-rose-400'
            }`}
          >
            {!dbHealth.checked
              ? 'Checking'
              : dbHealth.connected
              ? 'Connected'
              : 'Disconnected'}
          </span>
        </Link>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#0B0F17] text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-64 max-w-[80vw]">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-white/[0.08] bg-[#0B0F17]/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg border border-white/10 bg-white/[0.03] p-2 text-slate-300 hover:bg-white/[0.08] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <h1 className="truncate text-base font-semibold tracking-tight text-slate-100 sm:text-lg">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/issues/new"
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-violet-500 whitespace-nowrap shrink-0 sm:text-sm"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>New Issue</span>
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
