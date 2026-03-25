import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import { useAuthStore } from '../auth/authStore';
import PasswordChangeForm from '../components/PasswordChangeForm';
import { getProfile } from '../services/profileService';
import { getErrorMessage } from '../utils/error';
import { getUserPrimaryLabel } from '../utils/user';

const ProfilePage = () => {
  const fallbackUserId = useAuthStore((state) => state.userId);
  const fallbackEmail = useAuthStore((state) => state.email);
  const fallbackFullName = useAuthStore((state) => state.fullName);
  const fallbackRole = useAuthStore((state) => state.role);
  const fallbackDesignation = useAuthStore((state) => state.designation);
  const setProfileDetails = useAuthStore((state) => state.setProfileDetails);

  const profileQuery = useQuery({
    queryKey: ['profile'],
    queryFn: getProfile,
  });

  useEffect(() => {
    if (
      profileQuery.data?.userId &&
      profileQuery.data.email &&
      profileQuery.data.role &&
      profileQuery.data.designation
    ) {
      setProfileDetails({
        email: profileQuery.data.email,
        fullName: profileQuery.data.fullName ?? null,
        designation: profileQuery.data.designation,
        role: profileQuery.data.role,
        userId: profileQuery.data.userId,
      });
    }
  }, [profileQuery.data, setProfileDetails]);

  useEffect(() => {
    if (profileQuery.error) {
      toast.error(getErrorMessage(profileQuery.error));
    }
  }, [profileQuery.error]);

  const profile = profileQuery.data;
  const userId = profile?.userId ?? fallbackUserId;
  const email = profile?.email ?? fallbackEmail;
  const fullName = profile?.fullName ?? fallbackFullName;
  const role = profile?.role ?? fallbackRole;
  const designation = profile?.designation ?? fallbackDesignation;
  const displayName = getUserPrimaryLabel({ fullName, email, id: userId });

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Profile</h2>
        <p className="mt-1 text-sm text-slate-600">
          Review account details and update password.
        </p>
      </div>

      {profileQuery.isLoading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600 shadow-sm">
          Loading profile...
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900">Account Info</h3>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-slate-500">Full Name</dt>
              <dd className="font-medium text-slate-900">{displayName}</dd>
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
            <div>
              <dt className="text-slate-500">User ID</dt>
              <dd className="font-medium text-slate-900">{userId || '-'}</dd>
            </div>
          </dl>
        </div>
      )}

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
