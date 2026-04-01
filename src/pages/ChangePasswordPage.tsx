import { Navigate, useNavigate } from 'react-router-dom';

import { useAuthStore } from '../auth/authStore';
import PasswordChangeForm from '../components/PasswordChangeForm';
import { getDefaultRouteForRole } from '../utils/role';
import { getUserPrimaryLabel } from '../utils/user';

const ChangePasswordPage = () => {
  const navigate = useNavigate();
  const role = useAuthStore((state) => state.role);
  const email = useAuthStore((state) => state.email);
  const fullName = useAuthStore((state) => state.fullName);
  const hasHydrated = useAuthStore((state) => state.hasHydrated);
  const mustChangePassword = useAuthStore((state) => state.mustChangePassword);
  const setPasswordResetComplete = useAuthStore((state) => state.setPasswordResetComplete);
  const displayName = getUserPrimaryLabel({ fullName, email });

  if (!hasHydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
        Loading session...
      </div>
    );
  }

  if (!mustChangePassword) {
    return <Navigate to={getDefaultRouteForRole(role)} replace />;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,_#ecfeff,_#f8fafc_60%)] p-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal-600">
          First Login
        </p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Change your password</h1>
        <p className="mt-2 text-sm text-slate-600">
          This is a required security step before you can continue. Navigation stays
          blocked until your password is updated.
        </p>

        {email || fullName ? (
          <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
            Signed in as <span className="font-semibold">{displayName}</span>
            {fullName && email ? (
              <span className="block text-xs font-normal text-slate-500">{email}</span>
            ) : null}
          </p>
        ) : null}

        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Use your current password once, then choose a new password with at least 8
          characters, 1 uppercase letter, 1 number, and 1 special character.
        </div>

        <div className="mt-6">
          <PasswordChangeForm
            submitLabel="Change Password"
            onSuccess={() => {
              setPasswordResetComplete();
              navigate(getDefaultRouteForRole(role), { replace: true });
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default ChangePasswordPage;
