import { useAuthStore } from '../auth/authStore';
import PasswordChangeForm from '../components/PasswordChangeForm';

const ProfilePage = () => {
  const userId = useAuthStore((state) => state.userId);
  const email = useAuthStore((state) => state.email);
  const role = useAuthStore((state) => state.role);
  const designation = useAuthStore((state) => state.designation);

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Profile</h2>
        <p className="mt-1 text-sm text-slate-600">
          Review account details and update password.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-900">Account Info</h3>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-slate-500">User ID</dt>
            <dd className="font-medium text-slate-900">{userId || '-'}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Email</dt>
            <dd className="font-medium text-slate-900">{email || '-'}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Role</dt>
            <dd className="font-medium text-slate-900">{role || '-'}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Designation</dt>
            <dd className="font-medium text-slate-900">{designation || '-'}</dd>
          </div>
        </dl>
      </div>

      <div className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-900">Change Password</h3>
        <p className="mt-1 text-sm text-slate-500">
          For security, your current password is required.
        </p>
        <div className="mt-4">
          <PasswordChangeForm submitLabel="Update Password" />
        </div>
      </div>
    </section>
  );
};

export default ProfilePage;
