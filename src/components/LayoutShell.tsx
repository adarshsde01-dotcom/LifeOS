import { useState, type ReactNode } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  CheckCheck,
  CheckSquare,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { useColorMode } from '../lib/themeContext.tsx';
import type { InAppNotification, NavSection, UserProfile } from '../types/lifeos.ts';

interface LayoutShellProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  profile: UserProfile;
  notifications: InAppNotification[];
  onMarkAllRead: () => void;
  onClearNotification: (id: string) => void;
  onLogout: () => void;
  children: ReactNode;
}

const NAV_ITEMS: Array<{ id: NavSection; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'habits', label: 'Habits', icon: CheckSquare },
  { id: 'sleep', label: 'Sleep', icon: Moon },
  { id: 'fitness', label: 'Walking & Fitness', icon: Activity },
  { id: 'study', label: 'Study', icon: BookOpen },
  { id: 'money', label: 'Money Tracker', icon: IndianRupee },
  { id: 'reminders', label: 'Reminders', icon: Bell },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function LayoutShell({
  activeSection,
  onSelectSection,
  profile,
  notifications,
  onMarkAllRead,
  onClearNotification,
  onLogout,
  children,
}: LayoutShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const { colorMode, toggleColorMode } = useColorMode();

  const unreadCount = notifications.filter((n) => !n.read).length;
  const activeItem = NAV_ITEMS.find((item) => item.id === activeSection) || NAV_ITEMS[0];

  const handleNavClick = (id: NavSection) => {
    onSelectSection(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="relative z-10 min-h-screen flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white/92 dark:bg-[#0D1326]/92 border-r border-slate-200 dark:border-white/10 min-h-screen sticky top-0 h-screen">
        <div className="px-6 py-6 flex items-center gap-3 border-b border-slate-200 dark:border-white/10">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-cyan-500 flex items-center justify-center text-white font-display font-bold text-base shadow-lg shadow-violet-500/20">
            L
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            LIFEOS
          </span>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-gradient-to-r from-violet-600/15 to-cyan-500/10 dark:from-violet-600/25 dark:to-cyan-500/15 text-violet-950 dark:text-white border border-violet-500/35'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 border border-transparent'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-violet-600 dark:text-cyan-400' : 'text-slate-500 dark:text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-white/10">
          <div className="flex items-center justify-between gap-2 px-2 py-2">
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{profile.name}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{profile.email}</p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              title="Log out"
              aria-label="Log out"
              className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-500/10 transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract: Breadcrumb/Title — Theme Toggle — Notifications — Primary User Action */}
        <header className="sticky top-0 z-30 bg-white/90 dark:bg-[#0B1020]/92 border-b border-slate-200 dark:border-white/10 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/10"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 dark:text-slate-400 hidden sm:inline">LIFEOS</span>
              <span className="text-slate-300 dark:text-slate-600 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-display font-semibold text-slate-900 dark:text-white truncate">
                {activeItem.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 relative">
            <button
              type="button"
              onClick={toggleColorMode}
              aria-label={colorMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={colorMode === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-[#141C36] border border-slate-200 dark:border-white/10 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-violet-500/40 transition-colors whitespace-nowrap"
            >
              {colorMode === 'dark' ? (
                <>
                  <Sun className="w-4 h-4 text-amber-400" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-violet-600" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label="Toggle notifications"
              className="relative inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100 dark:bg-[#141C36] border border-slate-200 dark:border-white/10 text-sm text-slate-700 dark:text-slate-200 hover:border-violet-500/40 transition-colors whitespace-nowrap"
            >
              <Bell className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span className="hidden sm:inline">Inbox</span>
              {unreadCount > 0 && (
                <span className="font-mono tabular-nums text-xs font-semibold text-amber-600 dark:text-amber-400">
                  ({unreadCount})
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('settings')}
              className="px-3.5 py-2 rounded-xl bg-violet-600/12 dark:bg-violet-600/20 border border-violet-500/30 dark:border-violet-500/35 text-xs font-medium text-violet-800 dark:text-violet-100 hover:bg-violet-600/20 dark:hover:bg-violet-600/30 transition-colors whitespace-nowrap shrink-0"
            >
              {profile.name.split(' ')[0]}
            </button>

            <button
              type="button"
              onClick={onLogout}
              title="Sign out / Switch account"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-rose-500/15 border border-slate-200 dark:border-white/10 hover:border-rose-500/30 text-xs font-medium text-slate-700 dark:text-slate-200 hover:text-rose-700 dark:hover:text-rose-200 transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Log Out</span>
            </button>

            {/* In-App Notifications Popover */}
            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 sm:w-96 rounded-2xl bg-white dark:bg-[#11182E] border border-slate-200 dark:border-white/15 shadow-2xl p-4 z-50">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-white/10">
                  <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    Notifications
                  </h3>
                  <div className="flex items-center gap-2">
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={onMarkAllRead}
                        className="inline-flex items-center gap-1 text-xs text-cyan-600 dark:text-cyan-400 hover:text-cyan-500 dark:hover:text-cyan-300"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        Mark read
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      aria-label="Close notifications"
                      className="p-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-slate-200/70 dark:divide-white/5 mt-2">
                  {notifications.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                      No active alerts right now. Scheduled reminders will appear here.
                    </p>
                  ) : (
                    notifications.map((n) => (
                      <div key={n.id} className="py-3 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-medium ${
                              n.read ? 'text-slate-600 dark:text-slate-300' : 'text-slate-900 dark:text-white'
                            }`}
                          >
                            {n.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{n.description}</p>
                          <p className="text-[11px] font-mono tabular-nums text-slate-400 dark:text-slate-500 mt-1">
                            {n.kind.toUpperCase()} · {n.timestamp}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onClearNotification(n.id)}
                          aria-label="Dismiss notification"
                          className="p-1 text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-4 sm:px-8 py-6 pb-24 lg:pb-10 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Slide-Over Navigation */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-[#0D1326] border-r border-slate-200 dark:border-white/10 h-full flex flex-col p-4 z-10">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-white/10 mb-4">
              <span className="font-display text-lg font-bold text-slate-900 dark:text-white">LIFEOS</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                      active
                        ? 'bg-violet-600/15 dark:bg-violet-600/25 text-violet-950 dark:text-white border border-violet-500/35'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <button
              type="button"
              onClick={onLogout}
              className="mt-4 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-700 dark:text-rose-200 text-sm font-medium"
            >
              <LogOut className="w-4 h-4" />
              Log Out
            </button>
          </aside>
        </div>
      )}

      {/* Mobile Compact Bottom Dock */}
      <nav
        aria-label="Quick mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-[#0D1326]/95 border-t border-slate-200 dark:border-white/10 px-2 py-1.5 flex items-center justify-around"
      >
        {(
          [
            { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
            { id: 'habits', label: 'Habits', icon: CheckSquare },
            { id: 'study', label: 'Study', icon: BookOpen },
            { id: 'money', label: 'Money', icon: IndianRupee },
            { id: 'reminders', label: 'Alerts', icon: Bell },
          ] as Array<{ id: NavSection; label: string; icon: typeof LayoutDashboard }>
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleNavClick(tab.id)}
              className={`flex flex-col items-center gap-0.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium ${
                active ? 'text-violet-600 dark:text-cyan-400' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
