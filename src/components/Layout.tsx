import { NavLink, Outlet, useNavigate } from 'react-router-dom';

import { useAuthStore } from '../auth/authStore';
import LogoImage from './LogoImage';
import type { Role } from '../types';

interface NavItem {
  label: string;
  to: string;
  roles: Role[];
}

const navItems: NavItem[] = [
  { label: 'Dashboard', to: '/dashboard', roles: ['ADMIN', 'HR', 'EMPLOYEE'] },
  {
    label: 'Attendance',
    to: '/attendance',
    roles: ['ADMIN', 'HR', 'EMPLOYEE'],
  },
  {
    label: 'Super Admin',
    to: '/super-admin/dashboard',
    roles: ['SUPER_ADMIN'],
  },
  { label: 'Tenants', to: '/tenants', roles: ['SUPER_ADMIN'] },
  { label: 'Users', to: '/users', roles: ['ADMIN', 'HR'] },
  {
    label: 'Bulk Upload',
    to: '/admin/bulk-upload',
    roles: ['ADMIN'],
  },
  {
    label: 'Leave Policies',
    to: '/admin/leave-policies',
    roles: ['ADMIN'],
  },
  {
    label: 'Leaves',
    to: '/leave',
    roles: ['ADMIN', 'HR', 'EMPLOYEE'],
  },
  {
    label: 'Leave Ledger',
    to: '/leave-ledger',
    roles: ['ADMIN', 'HR', 'EMPLOYEE'],
  },
  {
    label: 'Profile',
    to: '/profile',
    roles: ['SUPER_ADMIN', 'ADMIN', 'HR', 'EMPLOYEE'],
  },
];

const Layout = () => {
  const navigate = useNavigate();
  const role = useAuthStore((state) => state.role);
  const fullName = useAuthStore((state) => state.fullName);
  const email = useAuthStore((state) => state.email);
  const tenantCode = useAuthStore((state) => state.tenantCode);
  const tenantLogoUrl = useAuthStore((state) => state.tenantLogoUrl);
  const databaseName = useAuthStore((state) => state.databaseName);
  const logout = useAuthStore((state) => state.clearAuth);

  const accessibleItems = navItems.filter(
    (item) => role && item.roles.includes(role),
  );

  const onLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#ecfeff,_#f8fafc_55%)]">
      <div className="mx-auto flex w-full max-w-7xl flex-col md:min-h-screen md:flex-row">
        <aside className="border-b border-slate-200 bg-white/90 px-4 py-5 backdrop-blur md:w-72 md:border-b-0 md:border-r md:px-6 md:py-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-600">
              HRMS SaaS
            </p>
            <h1 className="mt-2 text-xl font-bold text-slate-900">Operations Panel</h1>
            {(fullName || email) ? (
              <div className="mt-3 rounded-xl bg-slate-50 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Signed In
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {fullName || email || 'Unknown user'}
                </p>
                {fullName && email ? (
                  <p className="text-xs text-slate-500">{email}</p>
                ) : null}
              </div>
            ) : null}
            <p className="mt-3 text-sm text-slate-500">Role: {role || 'N/A'}</p>
            {tenantCode ? (
              <p className="text-xs text-slate-500">Tenant Code: {tenantCode}</p>
            ) : null}
            {databaseName ? (
              <p className="text-xs text-slate-500">DB: {databaseName}</p>
            ) : null}
          </div>

          <nav className="mt-6 flex gap-2 overflow-x-auto pb-1 md:flex-col md:overflow-visible md:pb-0">
            {accessibleItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-medium transition ${
                    isActive
                      ? 'bg-teal-50 text-teal-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <button
            type="button"
            onClick={onLogout}
            className="mt-6 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Logout
          </button>
        </aside>

        <main className="flex-1 px-4 py-6 md:px-8 md:py-8">
          {tenantLogoUrl?.trim() ? (
            <div className="mb-4 flex justify-end">
              <LogoImage
                src={tenantLogoUrl}
                alt={tenantCode ? `${tenantCode} logo` : 'Tenant logo'}
                fallbackLabel={tenantCode}
                frameClassName="flex h-14 min-w-24 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 shadow-sm"
                imageClassName="max-h-10 max-w-40 object-contain"
              />
            </div>
          ) : null}
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;
