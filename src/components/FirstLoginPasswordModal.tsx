import { useAuthStore } from '../auth/authStore';
import Modal from './Modal';
import PasswordChangeForm from './PasswordChangeForm';

const FirstLoginPasswordModal = () => {
  const isFirstLogin = useAuthStore((state) => state.isFirstLogin);
  const setFirstLoginComplete = useAuthStore(
    (state) => state.setFirstLoginComplete,
  );

  return (
    <Modal
      title="Change your password"
      isOpen={isFirstLogin}
      onClose={() => undefined}
      closable={false}
    >
      <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
        Password update is required on first login. Navigation is blocked until
        you set a new password.
      </p>
      <PasswordChangeForm
        submitLabel="Update Password"
        onSuccess={setFirstLoginComplete}
      />
    </Modal>
  );
};

export default FirstLoginPasswordModal;
