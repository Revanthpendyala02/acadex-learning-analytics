import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { GraduationCap, LogOut, ShieldCheck, BookOpen, UserCheck, Sun, Moon } from 'lucide-react';

const ROLE_BADGES = {
  admin: { label: 'Admin', color: 'bg-purple-500/15 text-purple-300 border border-purple-400/25', icon: ShieldCheck },
  instructor: { label: 'Instructor', color: 'bg-indigo-500/15 text-indigo-300 border border-indigo-400/25', icon: BookOpen },
  student: { label: 'Student', color: 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/25', icon: UserCheck },
};

export default function Layout({ title, subtitle, actions, hero, children }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const badge = ROLE_BADGES[user?.role] || ROLE_BADGES.student;
  const BadgeIcon = badge.icon;
  const initials = (user?.name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen flex flex-col relative overflow-x-hidden pb-24 md:pb-12">
      <header
        style={{ backgroundColor: 'var(--bg-header)', borderColor: 'var(--border-subtle)' }}
        className="backdrop-blur-2xl border-b sticky top-0 z-30"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white shadow-md">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <span className="font-extrabold text-white tracking-tight text-lg">Acadex</span>
              <p className="hidden sm:block text-[11px] text-slate-400 font-medium leading-none mt-0.5">
                Academic Intelligence &amp; Analytics
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-slate-300 transition cursor-pointer"
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-300" /> : <Moon className="h-4 w-4 text-indigo-600" />}
            </button>

            {user && (
              <>
                <div className="hidden md:flex items-center gap-2.5 pr-3 border-r border-white/10">
                  {user.avatar_url ? (
                    <img src={user.avatar_url} alt={user.name} className="h-8 w-8 rounded-full object-cover ring-2 ring-indigo-500/40" />
                  ) : (
                    <div className="h-8 w-8 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-white text-xs font-bold flex items-center justify-center">
                      {initials}
                    </div>
                  )}
                  <div className="text-left">
                    <p className="text-xs font-bold text-white leading-tight">{user.name}</p>
                    <p className="text-[11px] text-slate-400 leading-tight">
                      {user.user_code || user.roll_number || user.email}
                    </p>
                  </div>
                </div>

                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${badge.color}`}>
                  <BadgeIcon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{badge.label}</span>
                </span>

                <button
                  onClick={logout}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-300 hover:text-red-400 border border-white/10 bg-white/5 transition cursor-pointer"
                  title="Sign out"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {hero ? (
          <div className="mb-6 sm:mb-8 animate-fade-up">{hero}</div>
        ) : (
          (title || subtitle || actions) && (
            <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                {title && <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">{title}</h1>}
                {subtitle && <p className="text-sm text-slate-400 mt-1">{subtitle}</p>}
              </div>
              {actions && <div className="flex items-center gap-2">{actions}</div>}
            </div>
          )
        )}
        <div className="animate-fade-up">{children}</div>
      </main>
    </div>
  );
}
