import type { LeaveBalance as LeaveBalanceItem } from '../types';

interface LeaveBalanceProps {
  balances: LeaveBalanceItem[];
  isLoading: boolean;
}

const LeaveBalance = ({ balances, isLoading }: LeaveBalanceProps) => {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="text-lg font-semibold text-slate-900">Leave Balance</h3>

      {isLoading ? (
        <p className="mt-3 text-sm text-slate-600">Loading leave balances...</p>
      ) : (
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {balances.map((balance) => {
            const key =
              balance.leaveTypeId ||
              balance.leaveTypeName ||
              balance.leaveType ||
              `balance-${balance.total}-${balance.used}-${balance.remaining}`;
            const label = balance.leaveTypeName || balance.leaveType || 'Leave Type';

            return (
              <div key={key} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-900">{label}</p>
                <p className="mt-2 text-xs text-slate-600">Total: {balance.total}</p>
                <p className="text-xs text-slate-600">Used: {balance.used}</p>
                <p className="text-xs font-semibold text-emerald-700">
                  Remaining: {balance.remaining}
                </p>
              </div>
            );
          })}
          {!balances.length ? (
            <p className="text-sm text-slate-500">No leave balance data available.</p>
          ) : null}
        </div>
      )}
    </div>
  );
};

export default LeaveBalance;
