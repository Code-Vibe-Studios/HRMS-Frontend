import type { LeaveBalance as LeaveBalanceItem, LeaveType } from '../types';
import { buildLeaveBalanceDisplayItems } from '../utils/leaveBalance';

interface LeaveBalanceProps {
  balances: LeaveBalanceItem[];
  leaveTypes: LeaveType[];
  isLoading: boolean;
}

const LeaveBalance = ({ balances, leaveTypes, isLoading }: LeaveBalanceProps) => {
  const displayBalances = buildLeaveBalanceDisplayItems({
    balances,
    leaveTypes,
  });

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="text-lg font-semibold text-slate-900">Leave Balance</h3>

      {isLoading ? (
        <p className="mt-3 text-sm text-slate-600">Loading leave balances...</p>
      ) : (
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {displayBalances.map((balance) => {
            return (
              <div
                key={balance.key}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4"
              >
                <p className="text-sm font-semibold text-slate-900">{balance.label}</p>
                {balance.state === 'not_initialized' ? (
                  <p className="mt-2 text-xs font-medium text-amber-700">
                    Leave balance not initialized yet.
                  </p>
                ) : (
                  <>
                    <p className="mt-2 text-xs text-slate-600">Total: {balance.total ?? '--'}</p>
                    <p className="text-xs text-slate-600">Used: {balance.used ?? '--'}</p>
                    <p className="text-xs font-semibold text-emerald-700">
                      Remaining: {balance.remaining ?? '--'}
                    </p>
                    {balance.exceedsPolicyLimit ? (
                      <p className="mt-2 text-xs font-medium text-rose-700">
                        Exceeds policy limit (LOP may apply)
                      </p>
                    ) : null}
                    {balance.state === 'partial' ? (
                      <p className="mt-2 text-xs font-medium text-amber-700">
                        Leave balance details are still loading.
                      </p>
                    ) : null}
                  </>
                )}
              </div>
            );
          })}
          {!displayBalances.length ? (
            <p className="text-sm text-slate-500">No leave balance data available.</p>
          ) : null}
        </div>
      )}
    </div>
  );
};

export default LeaveBalance;
