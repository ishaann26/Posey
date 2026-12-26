import React, { useState, useRef, useEffect } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  Activity,
  Camera,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileBarChart2,
  LayoutDashboard,
  LogOut,
  Menu,
  ScanLine,
  Settings,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { ThemeToggle } from './ThemeToggle';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/studio', label: 'Live Analysis', icon: Camera },
  { to: '/posture', label: 'Posture Analysis', icon: ScanLine },
  { to: '/movement', label: 'Movement Analysis', icon: Activity },
  { to: '/reports', label: 'Reports', icon: FileBarChart2 },
  { to: '/history', label: 'History', icon: Clock },
  { to: '/profile', label: 'My Profile', icon: User },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const MOBILE_TABS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/studio', label: 'Live', icon: Camera },
  { to: '/posture', label: 'Posture', icon: ScanLine },
  { to: '/movement', label: 'Move', icon: Activity },
  { to: '/reports', label: 'Reports', icon: FileBarChart2 },
];

export function AppShell() {
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerRef = useRef<HTMLDialogElement>(null);
  const { user, isDemo, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Sync mobile native <dialog> drawer
  useEffect(() => {
    const dlg = drawerRef.current;
    if (!dlg) return;
    if (drawerOpen && !dlg.open) dlg.showModal();
    else if (!drawerOpen && dlg.open) dlg.close();
  }, [drawerOpen]);

  // Close drawer on route change
  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="flex min-h-svh bg-[var(--bg)] text-ink">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden md:flex md:flex-col md:sticky md:top-0 md:h-svh border-r border-posey bg-[var(--surface)] transition-[width] duration-220 ease-out shrink-0 ${
          collapsed ? 'w-[76px]' : 'w-[248px]'
        }`}
      >
        {/* Brand header */}
        <div className="flex h-16 items-center justify-between px-4 border-b border-posey">
          <NavLink to="/" className="flex items-center overflow-hidden" aria-label="POSEY Home">
            {collapsed ? (
              <BrandLogo variant="mark" height={34} />
            ) : (
              <BrandLogo variant="horizontal" height={32} />
            )}
          </NavLink>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-posey text-ink-muted transition-colors hover:border-posey-blue hover:text-[var(--blue)] cursor-pointer shrink-0"
          >
            {collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
          </button>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Primary workspace navigation">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              title={collapsed ? label : undefined}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-180 ${
                  collapsed ? 'justify-center px-0' : ''
                } ${
                  isActive
                    ? 'bg-[var(--blue-soft)] text-[var(--blue)] border border-[var(--blue-border)]'
                    : 'text-ink-muted border border-transparent hover:bg-[var(--surface-2)] hover:text-ink'
                }`
              }
            >
              <Icon className="h-[18px] w-[18px] shrink-0 transition-transform duration-180 group-hover:scale-105" />
              {!collapsed && <span className="truncate">{label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* Bottom privacy + account block */}
        <div className="border-t border-posey p-3 space-y-2.5">
          {!collapsed && (
            <div className="flex items-center gap-2 rounded-xl border border-posey bg-[var(--bg)] px-3 py-2 text-[11px] text-ink-muted">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--blue)] shrink-0" />
              <span className="leading-tight">
                {isDemo ? 'Hackathon Demo Mode · Local only' : 'On-device vision · Private'}
              </span>
            </div>
          )}

          <div className={`flex items-center ${collapsed ? 'flex-col gap-2' : 'justify-between gap-2'}`}>
            <ThemeToggle compact={collapsed} />
            <button
              type="button"
              onClick={handleLogout}
              title={isDemo ? 'Exit Demo Mode' : 'Sign out'}
              aria-label={isDemo ? 'Exit Demo Mode' : 'Sign out'}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-posey px-2.5 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:border-[#DC2626]/40 hover:text-[#DC2626] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              {!collapsed && <span>{isDemo ? 'Exit' : 'Log out'}</span>}
            </button>
          </div>

          {!collapsed && user && (
            <NavLink
              to="/profile"
              className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 transition-colors hover:bg-[var(--surface-2)]"
            >
              {user.avatar_data ? (
                <img
                  src={user.avatar_data}
                  alt={user.name}
                  className="h-8 w-8 rounded-full object-cover border border-posey"
                />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--blue)] text-xs font-semibold text-white shrink-0">
                  {user.name.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-ink">{user.name}</p>
                <p className="truncate text-[11px] text-ink-subtle">{user.playing_level}</p>
              </div>
            </NavLink>
          )}
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Mobile Top Bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-posey bg-[var(--bg)]/90 px-4 backdrop-blur-md md:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={drawerOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-posey text-ink cursor-pointer"
          >
            <Menu className="h-4.5 w-4.5" />
          </button>
          <NavLink to="/" aria-label="POSEY Home">
            <BrandLogo variant="horizontal" height={26} />
          </NavLink>
          <ThemeToggle compact />
        </header>

        {/* Demo Mode Banner */}
        {isDemo && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--blue-border)] bg-[var(--blue-soft)] px-4 py-2 text-xs text-ink md:px-6">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[var(--blue)] animate-live-dot" />
              <span>
                <strong>Demo Mode Active</strong> — Real webcam & uploaded-video pose estimation enabled. Sessions stay in this browser until you create an account.
              </span>
            </div>
            <NavLink
              to="/auth"
              className="font-semibold text-[var(--blue)] hover:underline whitespace-nowrap"
            >
              Create Account →
            </NavLink>
          </div>
        )}

        <main className="flex-1 px-4 py-6 pb-24 md:px-8 md:py-7 md:pb-10 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-center justify-around border-t border-posey bg-[var(--bg)]/95 px-2 backdrop-blur-md md:hidden"
      >
        {MOBILE_TABS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                isActive ? 'text-[var(--blue)]' : 'text-ink-subtle'
              }`
            }
          >
            <Icon className="h-4.5 w-4.5" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Mobile Navigation Drawer (<dialog> top layer per modern-web-guidance) */}
      <dialog
        ref={drawerRef}
        aria-label="Navigation drawer"
        onCancel={(e) => {
          e.preventDefault();
          setDrawerOpen(false);
        }}
        onClick={(e) => {
          const sheet = (e.currentTarget as HTMLDialogElement).firstElementChild;
          if (sheet && !sheet.contains(e.target as Node)) setDrawerOpen(false);
        }}
        className="m-0 h-svh max-h-none w-full max-w-none bg-transparent border-0 p-0 md:hidden"
      >
        <div className="flex h-svh w-[min(280px,82vw)] flex-col border-r border-posey bg-[var(--surface)] p-4 shadow-2xl">
          <div className="flex items-center justify-between pb-4 border-b border-posey">
            <BrandLogo variant="horizontal" height={28} />
            <button
              type="button"
              autoFocus
              onClick={() => setDrawerOpen(false)}
              aria-label="Close navigation menu"
              className="rounded-lg p-1.5 text-ink-muted hover:bg-[var(--surface-2)] hover:text-ink cursor-pointer"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
          <nav className="flex-1 overflow-y-auto py-4 space-y-1">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${
                    isActive
                      ? 'bg-[var(--blue-soft)] text-[var(--blue)] border border-[var(--blue-border)]'
                      : 'text-ink-muted hover:bg-[var(--surface-2)] hover:text-ink'
                  }`
                }
              >
                <Icon className="h-4.5 w-4.5" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
          <div className="border-t border-posey pt-3 flex items-center justify-between">
            <ThemeToggle />
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-posey px-3 py-1.5 text-xs font-medium text-ink-muted cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              {isDemo ? 'Exit Demo' : 'Log out'}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
