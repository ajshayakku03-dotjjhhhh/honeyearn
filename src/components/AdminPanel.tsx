import { FormEvent, useEffect, useState } from 'react';
import {
  TOKEN_TO_USD_RATE,
  UserWalletRecord,
  WithdrawalRecord,
  WithdrawalStatus,
} from '../types/app';
import { TokenCoin } from './TokenCoin';

interface AdminPanelProps {
  isAdminAuthorized: boolean;
  signedInEmail: string | null;
  users: UserWalletRecord[];
  orders: WithdrawalRecord[];
  onOrderAction: (
    orderId: string,
    nextStatus: WithdrawalStatus
  ) => Promise<string | null>;
  onUpdateProfile: (
    targetUid: string,
    name: string,
    email: string
  ) => Promise<string | null>;
  onAdjustWallet: (
    targetUid: string,
    deltaTokens: number
  ) => Promise<string | null>;
  onSwitchAccount: () => Promise<void>;
  onExitAdmin: () => void;
}

type OrderFilter = 'All' | WithdrawalStatus;

const METHOD_LABELS: Record<WithdrawalRecord['method'], string> = {
  paypal: 'PayPal',
  upi: 'UPI',
  bank: 'Bank Transfer',
  giftcard: 'Gift Card',
};

export function AdminPanel({
  isAdminAuthorized,
  signedInEmail,
  users,
  orders,
  onOrderAction,
  onUpdateProfile,
  onAdjustWallet,
  onSwitchAccount,
  onExitAdmin,
}: AdminPanelProps) {
  const [filter, setFilter] = useState<OrderFilter>('All');
  const [selectedUid, setSelectedUid] = useState<string>('');
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [busyWallet, setBusyWallet] = useState(false);
  const [actionBanner, setActionBanner] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const activeUser =
    users.find((u) => u.uid === selectedUid) ?? users[0] ?? null;

  const [editName, setEditName] = useState(activeUser?.name ?? '');
  const [editEmail, setEditEmail] = useState(activeUser?.email ?? '');
  const [customTokenAdjust, setCustomTokenAdjust] = useState('500');

  useEffect(() => {
    if (!selectedUid && users.length > 0) {
      setSelectedUid(users[0].uid);
    }
  }, [selectedUid, users]);

  useEffect(() => {
    if (activeUser) {
      setEditName(activeUser.name);
      setEditEmail(activeUser.email);
    }
  }, [activeUser?.uid, activeUser?.name, activeUser?.email]);

  if (!isAdminAuthorized) {
    return (
      <div className="max-w-2xl w-full mx-auto px-gutter-md py-12 flex flex-col gap-gutter-md">
        <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-lg bg-light-primary-container dark:bg-dark-primary text-light-on-primary-container dark:text-dark-on-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                admin_panel_settings
              </span>
            </span>
            <div className="flex flex-col">
              <h1 className="font-headline text-title-lg font-bold">
                Admin Account Required
              </h1>
              <span className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Signed in as {signedInEmail ?? 'unknown'}
              </span>
            </div>
          </div>

          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
            Cloud security rules only allow your verified admin account to view all users and approve or return withdrawals across devices. Switch to your admin account to continue.
          </p>

          <div className="flex items-center gap-3 flex-wrap pt-1">
            <button
              type="button"
              onClick={() => void onSwitchAccount()}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded bg-light-primary-container dark:bg-dark-primary text-light-on-primary-container dark:text-dark-on-primary font-label text-label-md cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                switch_account
              </span>
              <span>Switch Account</span>
            </button>
            <button
              type="button"
              onClick={onExitAdmin}
              className="min-h-[44px] px-4 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md cursor-pointer whitespace-nowrap"
            >
              Exit Admin
            </button>
          </div>
        </div>
      </div>
    );
  }

  const pendingOrdersCount = orders.filter((o) => o.status === 'Pending').length;
  const doneOrdersCount = orders.filter((o) => o.status === 'Completed').length;
  const returnedOrdersCount = orders.filter((o) => o.status === 'Returned').length;

  const filteredOrders = orders.filter((order) =>
    filter === 'All' ? true : order.status === filter
  );

  const selectedPendingTokens = activeUser
    ? orders
        .filter((o) => o.userId === activeUser.uid && o.status === 'Pending')
        .reduce((sum, o) => sum + o.tokens, 0)
    : 0;

  const handleOrderStatus = async (
    order: WithdrawalRecord,
    nextStatus: WithdrawalStatus
  ) => {
    setSelectedUid(order.userId);
    setBusyOrderId(order.id);
    try {
      const err = await onOrderAction(order.id, nextStatus);
      if (err) {
        setActionBanner({ type: 'error', message: err });
        return;
      }
      const labelMap: Record<WithdrawalStatus, string> = {
        Completed: `Marked ${order.reference} Done (Successful). ${order.userName}'s wallet & profile refreshed.`,
        Returned: `Returned ${order.tokens.toLocaleString()} Tokens to ${order.userName}'s wallet. Balance & profile refreshed.`,
        Pending: `Updated ${order.reference} to Pending.`,
      };
      setActionBanner({ type: 'success', message: labelMap[nextStatus] });
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleProfileSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeUser || busyWallet) return;
    const n = editName.trim();
    const em = editEmail.trim();
    if (!n || !em) {
      setActionBanner({
        type: 'error',
        message: 'Name and email are required to update user profile.',
      });
      return;
    }
    setBusyWallet(true);
    try {
      const err = await onUpdateProfile(activeUser.uid, n, em);
      if (err) {
        setActionBanner({ type: 'error', message: err });
        return;
      }
      setActionBanner({
        type: 'success',
        message: 'User profile updated and synced across devices.',
      });
    } finally {
      setBusyWallet(false);
    }
  };

  const handleWalletAdjust = async (sign: 1 | -1) => {
    if (!activeUser || busyWallet) return;
    const amt = Number(customTokenAdjust);
    if (!Number.isInteger(amt) || amt <= 0) {
      setActionBanner({
        type: 'error',
        message: 'Enter a positive whole token amount to adjust wallet.',
      });
      return;
    }
    setBusyWallet(true);
    try {
      const err = await onAdjustWallet(activeUser.uid, sign * amt);
      if (err) {
        setActionBanner({ type: 'error', message: err });
        return;
      }
      setActionBanner({
        type: 'success',
        message: `${activeUser.name}'s wallet synced (${sign > 0 ? '+' : '-'}${amt.toLocaleString()} Tokens).`,
      });
    } finally {
      setBusyWallet(false);
    }
  };

  return (
    <div className="max-w-6xl w-full mx-auto px-gutter-md md:px-page-margin py-gutter-md md:py-gutter-lg pb-12 flex flex-col gap-gutter-lg">
      {/* Admin Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-[24px] sm:text-[28px] leading-[1.2] font-bold text-light-on-surface dark:text-dark-on-surface">
            Admin Panel
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Manage all users ({users.length}) and withdrawal requests across every device.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap shrink-0">
          <span className="px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container font-mono text-xs text-warning dark:text-dark-primary tabular-nums">
            Pending: {pendingOrdersCount}
          </span>
          <span className="px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low font-mono text-xs text-success dark:text-emerald-400 tabular-nums">
            Successful: {doneOrdersCount}
          </span>
          <span className="px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            Returned: {returnedOrdersCount}
          </span>

          <button
            type="button"
            onClick={onExitAdmin}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-light-inverse-surface dark:bg-dark-surface-container-high text-light-inverse-on-surface dark:text-dark-on-surface font-label text-xs cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              lock
            </span>
            <span>Exit Admin</span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {actionBanner && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 px-4 py-3 rounded border ${
            actionBanner.type === 'success'
              ? 'bg-light-surface-container-low dark:bg-dark-surface-container border-light-primary-container dark:border-dark-primary text-light-on-surface dark:text-dark-on-surface'
              : 'bg-light-error-container dark:bg-dark-error-container border-light-error/30 text-light-error dark:text-dark-error'
          }`}
        >
          <span className="font-body text-body-md font-medium">
            {actionBanner.message}
          </span>
          <button
            type="button"
            onClick={() => setActionBanner(null)}
            className="text-xs font-label hover:underline cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start pb-gutter-md">
        {/* Left: User Profile & Wallet Refresh Control (4 cols) */}
        <section
          aria-labelledby="user-profile-control-heading"
          className="lg:col-span-4 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low p-gutter-md sm:p-gutter-lg flex flex-col gap-gutter-md"
        >
          <div className="flex items-center justify-between gap-2">
            <h2
              id="user-profile-control-heading"
              className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface"
            >
              User Profile &amp; Wallet
            </h2>
            <span className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {users.length} users
            </span>
          </div>

          {users.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="admin-user-select"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Select User
              </label>
              <select
                id="admin-user-select"
                value={activeUser?.uid ?? ''}
                onChange={(e) => setSelectedUid(e.target.value)}
                className="w-full min-h-[42px] px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body text-body-md focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
              >
                {users.map((u) => (
                  <option key={u.uid} value={u.uid}>
                    {u.name} ({u.email}) — {u.balance.toLocaleString()} Tokens
                  </option>
                ))}
              </select>
            </div>
          )}

          {activeUser ? (
            <>
              <div className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface p-3.5 flex flex-col gap-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Available Balance
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    <TokenCoin size={16} />
                    <span>{activeUser.balance.toLocaleString()} Tokens</span>
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Pending Withdrawals
                  </span>
                  <span className="font-mono font-semibold text-warning dark:text-dark-primary tabular-nums">
                    {selectedPendingTokens.toLocaleString()} Tokens
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Total Earned
                  </span>
                  <span className="font-mono font-semibold tabular-nums">
                    {activeUser.totalEarned.toLocaleString()} Tokens
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Withdrawal Done
                  </span>
                  <span className="font-mono font-semibold text-success dark:text-emerald-400 tabular-nums">
                    {activeUser.totalWithdrawn.toLocaleString()} Tokens
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
                <label
                  htmlFor="admin-token-adjust"
                  className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
                >
                  Adjust User Wallet Tokens
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="admin-token-adjust"
                    type="number"
                    min={1}
                    step={1}
                    value={customTokenAdjust}
                    onChange={(e) => setCustomTokenAdjust(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface font-mono text-sm tabular-nums focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
                  />
                  <button
                    type="button"
                    disabled={busyWallet}
                    onClick={() => void handleWalletAdjust(1)}
                    className="min-h-[40px] px-3 py-1.5 rounded bg-light-primary-container dark:bg-dark-primary text-light-on-primary-container dark:text-dark-on-primary font-label text-xs cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  >
                    + Add
                  </button>
                  <button
                    type="button"
                    disabled={busyWallet}
                    onClick={() => void handleWalletAdjust(-1)}
                    className="min-h-[40px] px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-xs cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  >
                    - Deduct
                  </button>
                </div>
              </div>

              <form
                onSubmit={(e) => void handleProfileSave(e)}
                className="flex flex-col gap-2.5 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant"
              >
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Update User Profile
                </span>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="User Name"
                  aria-label="User Name"
                  className="w-full min-h-[40px] px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface font-body text-body-md focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
                />
                <input
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  placeholder="User Email"
                  aria-label="User Email"
                  className="w-full min-h-[40px] px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface font-body text-body-md focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
                />
                <button
                  type="submit"
                  disabled={busyWallet}
                  className="min-h-[40px] px-3 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-variant dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface hover:border-light-primary-container font-label text-label-md cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  Refresh Profile
                </button>
              </form>
            </>
          ) : (
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              No registered users loaded yet.
            </p>
          )}
        </section>

        {/* Right: User Withdrawal Requests & Decisions (8 cols) */}
        <section
          aria-labelledby="admin-orders-heading"
          className="lg:col-span-8 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low p-gutter-md sm:p-gutter-lg flex flex-col gap-gutter-md"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2
              id="admin-orders-heading"
              className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface"
            >
              All User Withdrawal Requests
            </h2>

            <div
              role="group"
              aria-label="Filter withdrawal requests"
              className="inline-flex items-center gap-1 p-1 rounded bg-light-surface-variant dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant flex-wrap"
            >
              {(
                [
                  { key: 'All', label: 'All' },
                  { key: 'Pending', label: 'Pending' },
                  { key: 'Completed', label: 'Successful' },
                  { key: 'Returned', label: 'Returned' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={`px-2.5 py-1 rounded-sm font-label text-xs cursor-pointer whitespace-nowrap ${
                    filter === tab.key
                      ? 'bg-light-primary-container dark:bg-dark-primary text-light-on-primary-container dark:text-dark-on-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="py-12 px-gutter-md text-center border-t border-light-outline-variant dark:border-dark-outline-variant">
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {orders.length === 0
                  ? 'No withdrawal requests yet. Orders submitted from any user device will appear here automatically.'
                  : 'No requests match the selected filter.'}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3 border-t border-light-outline-variant dark:border-dark-outline-variant pt-gutter-md">
              {filteredOrders.map((order) => (
                <article
                  key={order.id}
                  className={`rounded border p-gutter-md flex flex-col gap-3 ${
                    order.status === 'Pending'
                      ? 'bg-light-surface-container-low dark:bg-dark-surface-container border-light-primary-container dark:border-dark-primary-container'
                      : 'bg-light-surface dark:bg-dark-surface border-light-outline-variant dark:border-dark-outline-variant'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                          {order.reference}
                        </span>
                        <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          · {order.userName} ({order.userEmail})
                        </span>
                      </div>
                      <div className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                        {METHOD_LABELS[order.method]} ·{' '}
                        <span className="font-medium">{order.destination}</span>
                      </div>
                      <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Requested at {order.timestamp}
                        {order.updatedAt ? ` · Updated ${order.updatedAt}` : ''}
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0">
                      <span className="font-mono text-title-md font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                        {order.tokens.toLocaleString()} Tokens
                      </span>
                      <span className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        ${(order.tokens * TOKEN_TO_USD_RATE).toFixed(2)} USD
                      </span>
                    </div>
                  </div>

                  {/* Decision Actions Under Each Withdrawal Request */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2.5 border-t border-light-outline-variant/70 dark:border-dark-outline-variant/70">
                    <div className="flex items-center gap-1.5">
                      {order.status === 'Pending' && (
                        <span className="inline-flex items-center gap-1 font-label text-xs text-warning dark:text-dark-primary">
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                            schedule
                          </span>
                          <span>Pending Review</span>
                        </span>
                      )}
                      {order.status === 'Completed' && (
                        <span className="inline-flex items-center gap-1 font-label text-xs text-success dark:text-emerald-400">
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                            check_circle
                          </span>
                          <span>Done (Successful)</span>
                        </span>
                      )}
                      {order.status === 'Returned' && (
                        <span className="inline-flex items-center gap-1 font-label text-xs text-light-error dark:text-dark-error">
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                            undo
                          </span>
                          <span>Returned to User Wallet</span>
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        disabled={order.status === 'Completed' || busyOrderId === order.id}
                        onClick={() => void handleOrderStatus(order, 'Completed')}
                        className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-light-primary-container dark:bg-dark-primary text-light-on-primary-container dark:text-dark-on-primary hover:bg-light-surface-container-highest font-label text-xs cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          check_circle
                        </span>
                        <span>Mark Done (Successful)</span>
                      </button>

                      <button
                        type="button"
                        disabled={order.status === 'Returned' || busyOrderId === order.id}
                        onClick={() => void handleOrderStatus(order, 'Returned')}
                        className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded border border-light-error/40 dark:border-dark-error/40 text-light-error dark:text-dark-error hover:bg-light-error-container/40 font-label text-xs cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          undo
                        </span>
                        <span>Return to Wallet</span>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
