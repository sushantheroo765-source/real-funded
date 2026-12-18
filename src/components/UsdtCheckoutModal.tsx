import React from 'react';
import {
  CHALLENGE_PLANS,
  USDT_BEP20_ADDRESS,
  USDT_BEP20_NETWORK,
  calculateChallengeUsdt,
  isValidPromoCoupon,
} from '../data/challenges';
import { PaymentSubmission, PlanType } from '../types/trading';
import { Check, Copy, ExternalLink, ShieldCheck, Tag, X } from 'lucide-react';

interface UsdtCheckoutModalProps {
  open: boolean;
  planType: PlanType;
  accountSize: number;
  couponCode: string;
  onCouponChange: (code: string) => void;
  payments: PaymentSubmission[];
  busy: boolean;
  onClose: () => void;
  onSubmitPayment: (
    planType: PlanType,
    accountSize: number,
    txHash: string,
    couponCode?: string
  ) => Promise<{ ok: boolean; verified: boolean; message: string }>;
  onOpenTerminal: () => void;
}

export const UsdtCheckoutModal: React.FC<UsdtCheckoutModalProps> = ({
  open,
  planType,
  accountSize,
  couponCode,
  onCouponChange,
  payments,
  busy,
  onClose,
  onSubmitPayment,
  onOpenTerminal,
}) => {
  const [copied, setCopied] = React.useState(false);
  const [txHash, setTxHash] = React.useState('');
  const [couponInput, setCouponInput] = React.useState(couponCode);
  const [couponStatus, setCouponStatus] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<{
    ok: boolean;
    verified: boolean;
    message: string;
  } | null>(null);

  React.useEffect(() => {
    setCouponInput(couponCode);
    if (isValidPromoCoupon(couponCode) && accountSize >= 10000) {
      setCouponStatus('97% OFF applied via RealFunded22.');
    } else {
      setCouponStatus(null);
    }
  }, [couponCode, accountSize, open]);

  if (!open) return null;

  const spec = CHALLENGE_PLANS[planType];
  const baseFee = spec.feesBySize[accountSize] || 68;
  const { finalUsdt: amountUsdt, discountPct, appliedCode } = calculateChallengeUsdt(
    baseFee,
    accountSize,
    couponCode
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(USDT_BEP20_ADDRESS);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback copy unavailable
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await onSubmitPayment(planType, accountSize, txHash, appliedCode);
    setResult(res);
    if (res.ok) {
      setTxHash('');
    }
  };

  const handleApplyCoupon = () => {
    const trimmed = couponInput.trim();
    if (!trimmed) {
      onCouponChange('');
      setCouponStatus(null);
      return;
    }
    if (accountSize < 10000) {
      setCouponStatus('RealFunded22 applies to $10,000–$200,000 accounts.');
      return;
    }
    if (isValidPromoCoupon(trimmed)) {
      onCouponChange('RealFunded22');
      setCouponStatus('97% OFF applied via RealFunded22.');
    } else {
      onCouponChange('');
      setCouponStatus('Invalid coupon code.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="usdt-checkout-title"
    >
      <div className="w-full max-w-xl bg-[#0C101B] border border-slate-800 rounded-xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h3 id="usdt-checkout-title" className="text-lg font-display font-bold text-white">
              USDT (BEP-20) Challenge Checkout
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              ${accountSize.toLocaleString()} {planType} · {USDT_BEP20_NETWORK}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg cursor-pointer"
            aria-label="Close checkout"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {/* Amount & Network */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-lg bg-[#070A11] border border-slate-800">
              <p className="text-[11px] text-slate-400">
                Exact Amount Due{discountPct > 0 ? ` (${discountPct}% OFF)` : ''}
              </p>
              <div className="flex items-baseline gap-2 mt-0.5">
                <p className="text-xl font-display font-bold font-mono text-emerald-400 tabular-nums">
                  {amountUsdt} USDT
                </p>
                {discountPct > 0 && (
                  <span className="text-xs font-mono text-slate-500 line-through tabular-nums">
                    {baseFee} USDT
                  </span>
                )}
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-[#070A11] border border-slate-800">
              <p className="text-[11px] text-slate-400">Required Network</p>
              <p className="text-sm font-semibold text-amber-300 mt-1">
                BEP-20 (BSC)
              </p>
            </div>
          </div>

          {/* Coupon Code Row */}
          <div className="space-y-1.5">
            <label htmlFor="modal-coupon" className="flex items-center gap-1.5 text-xs text-slate-300">
              <Tag className="w-3.5 h-3.5 text-amber-400" />
              <span>Coupon Code (97% OFF on $10K–$200K)</span>
            </label>
            <div className="flex gap-2">
              <input
                id="modal-coupon"
                type="text"
                value={couponInput}
                onChange={(e) => {
                  const val = e.target.value;
                  setCouponInput(val);
                  if (accountSize >= 10000 && isValidPromoCoupon(val)) {
                    onCouponChange('RealFunded22');
                    setCouponStatus('97% OFF applied via RealFunded22.');
                  } else if (!val.trim()) {
                    onCouponChange('');
                    setCouponStatus(null);
                  }
                }}
                placeholder="Enter coupon code"
                className="flex-1 px-3 py-2 text-xs font-mono bg-[#070A11] border border-slate-700 rounded-lg text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-500"
              />
              <button
                type="button"
                onClick={handleApplyCoupon}
                className="px-3.5 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors cursor-pointer"
              >
                Apply
              </button>
            </div>
            {couponStatus && (
              <p
                className={`text-[11px] ${
                  discountPct > 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {couponStatus}
              </p>
            )}
          </div>

          {/* Deposit Wallet Address */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-300">Official Real Funded USDT (BEP-20) Address</span>
              <span className="text-amber-300">BEP-20 Only</span>
            </div>
            <div className="flex items-center gap-2 p-3 rounded-lg bg-[#070A11] border border-slate-700">
              <code className="flex-1 text-xs font-mono text-white break-all select-all">
                {USDT_BEP20_ADDRESS}
              </code>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-white rounded-md transition-colors shrink-0 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Send exactly <strong className="text-white">{amountUsdt} USDT</strong> over <strong className="text-white">BNB Smart Chain (BEP-20)</strong> to the address above, then paste your transaction hash below for on-chain verification.
            </p>
          </div>

          {/* TxHash Submission Form */}
          <form onSubmit={handleSubmit} className="space-y-3 pt-2 border-t border-slate-800">
            <label htmlFor="bep20-tx-hash" className="block text-xs font-medium text-slate-300">
              BEP-20 Transaction Hash (TxID)
            </label>
            <input
              id="bep20-tx-hash"
              type="text"
              required
              value={txHash}
              onChange={(e) => setTxHash(e.target.value)}
              placeholder="0x..."
              className="w-full px-3.5 py-2.5 text-xs font-mono bg-[#070A11] border border-slate-700 rounded-lg text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold bg-emerald-500 text-slate-950 rounded-lg hover:bg-emerald-400 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{busy ? 'Verifying on BNB Smart Chain...' : `Submit ${amountUsdt} USDT Payment`}</span>
            </button>
          </form>

          {result && (
            <div
              className={`p-3.5 rounded-lg border text-xs leading-relaxed space-y-2 ${
                result.ok
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              }`}
            >
              <p>{result.message}</p>
              {result.verified && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenTerminal();
                  }}
                  className="px-3 py-1.5 text-xs font-semibold bg-emerald-500 text-slate-950 rounded-md hover:bg-emerald-400 cursor-pointer"
                >
                  Open Funded Account in Terminal
                </button>
              )}
            </div>
          )}

          {/* Recent Payment Submissions */}
          {payments.length > 0 && (
            <div className="pt-3 border-t border-slate-800 space-y-2">
              <p className="text-xs font-semibold text-slate-300">Your Submitted BEP-20 Payments</p>
              <div className="divide-y divide-slate-800 border border-slate-800 rounded-lg bg-[#070A11]">
                {payments.slice(0, 4).map((p) => (
                  <div key={p.paymentId} className="px-3 py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-medium text-white truncate">
                        ${p.accountSize.toLocaleString()} {p.planType} · {p.amountUsdt} USDT
                      </p>
                      <a
                        href={`https://bscscan.com/tx/${p.txHash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-400 hover:text-emerald-400"
                      >
                        <span>
                          {p.txHash.slice(0, 10)}...{p.txHash.slice(-8)}
                        </span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    <span
                      className={`text-[11px] font-medium shrink-0 ${
                        p.status === 'verified' ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      {p.status === 'verified' ? 'Verified' : 'Pending Verification'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
