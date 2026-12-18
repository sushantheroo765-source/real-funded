import React from 'react';
import {
  ACCOUNT_SIZES,
  CHALLENGE_PLANS,
  USDT_BEP20_ADDRESS,
  calculateChallengeUsdt,
  isValidPromoCoupon,
} from '../data/challenges';
import { PlanType } from '../types/trading';
import { CheckCircle2, ArrowRight, Tag } from 'lucide-react';

interface ChallengeConfiguratorProps {
  couponCode: string;
  onCouponChange: (code: string) => void;
  onSelectChallenge: (planType: PlanType, size: number) => void;
  onGoToRewards: () => void;
  busy: boolean;
}

export const ChallengeConfigurator: React.FC<ChallengeConfiguratorProps> = ({
  couponCode,
  onCouponChange,
  onSelectChallenge,
  onGoToRewards,
  busy,
}) => {
  const [selectedPlan, setSelectedPlan] = React.useState<PlanType>('2-Step Standard');
  const [selectedSize, setSelectedSize] = React.useState<number>(10000);
  const [couponDraft, setCouponDraft] = React.useState<string>(couponCode);
  const [couponFeedback, setCouponFeedback] = React.useState<string | null>(null);

  React.useEffect(() => {
    setCouponDraft(couponCode);
  }, [couponCode]);

  const spec = CHALLENGE_PLANS[selectedPlan];
  const baseFee = spec.feesBySize[selectedSize];
  const { finalUsdt, discountPct } = calculateChallengeUsdt(baseFee, selectedSize, couponCode);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = couponDraft.trim();
    if (!trimmed) {
      onCouponChange('');
      setCouponFeedback(null);
      return;
    }
    if (isValidPromoCoupon(trimmed)) {
      onCouponChange('RealFunded22');
      setCouponFeedback('97% OFF applied with code RealFunded22 for $10K–$200K accounts.');
    } else {
      onCouponChange('');
      setCouponFeedback('Invalid coupon code.');
    }
  };

  const handleActivate = () => {
    onSelectChallenge(selectedPlan, selectedSize);
  };

  return (
    <section id="challenges" className="py-16 lg:py-24 border-b border-slate-800/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-emerald-400">01. Evaluation Programs</p>
            <h2 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-white">
              Choose Your Funding Model
            </h2>
            <p className="text-sm sm:text-base text-slate-300">
              Select an evaluation structure and account balance. All plans feature zero time limits, weekend holding, and refundable challenge fees on first payout.
            </p>
          </div>

          {/* Plan Selector Segmented Control */}
          <div className="inline-flex p-1 rounded-lg bg-[#0E131F] border border-slate-800 self-start">
            {(Object.keys(CHALLENGE_PLANS) as PlanType[]).map((plan) => (
              <button
                key={plan}
                type="button"
                onClick={() => setSelectedPlan(plan)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedPlan === plan
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {plan}
              </button>
            ))}
          </div>
        </div>

        {/* Account Balance Selector */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
          {ACCOUNT_SIZES.map((size) => {
            const isSelected = selectedSize === size;
            return (
              <button
                key={size}
                type="button"
                onClick={() => setSelectedSize(size)}
                className={`py-3 px-4 rounded-lg border text-center transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-500/12 border-emerald-500 text-white'
                    : 'bg-[#0C101B] border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                <span className="block text-sm sm:text-base font-display font-bold font-mono tabular-nums">
                  ${size.toLocaleString()}
                </span>
                <span className="block text-[11px] text-slate-400 mt-0.5">
                  {size === 5000 && selectedPlan === '2-Step Standard'
                    ? 'Free w/ 1,000 Pts'
                    : `${
                        calculateChallengeUsdt(spec.feesBySize[size], size, couponCode).finalUsdt
                      } USDT`}
                </span>
              </button>
            );
          })}
        </div>

        {/* Rules Matrix & Checkout Summary */}
        <div className="grid lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-8 bg-[#0C101B] border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-display font-semibold text-white">
                  ${selectedSize.toLocaleString()} {spec.planType} Rules
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">{spec.tagline}</p>
              </div>
              <span className="text-xs font-mono text-emerald-400 tabular-nums whitespace-nowrap shrink-0">
                Leverage {spec.leverage}
              </span>
            </div>

            <div className="divide-y divide-slate-800/70">
              <div className="px-6 py-3.5 flex items-center justify-between text-sm">
                <span className="text-slate-400">Phase 1 Profit Target</span>
                <span className="font-mono font-semibold text-white tabular-nums">
                  {spec.phase1TargetPct > 0
                    ? `${spec.phase1TargetPct}% ($${((selectedSize * spec.phase1TargetPct) / 100).toLocaleString()})`
                    : 'None (Direct Funded)'}
                </span>
              </div>
              <div className="px-6 py-3.5 flex items-center justify-between text-sm">
                <span className="text-slate-400">Phase 2 Profit Target</span>
                <span className="font-mono font-semibold text-white tabular-nums">
                  {spec.phase2TargetPct > 0
                    ? `${spec.phase2TargetPct}% ($${((selectedSize * spec.phase2TargetPct) / 100).toLocaleString()})`
                    : 'None'}
                </span>
              </div>
              <div className="px-6 py-3.5 flex items-center justify-between text-sm">
                <span className="text-slate-400">Maximum Daily Loss</span>
                <span className="font-mono font-semibold text-amber-400 tabular-nums">
                  {spec.maxDailyLossPct}% ($
                  {((selectedSize * spec.maxDailyLossPct) / 100).toLocaleString()})
                </span>
              </div>
              <div className="px-6 py-3.5 flex items-center justify-between text-sm">
                <span className="text-slate-400">Maximum Total Drawdown</span>
                <span className="font-mono font-semibold text-rose-400 tabular-nums">
                  {spec.maxTotalLossPct}% ($
                  {((selectedSize * spec.maxTotalLossPct) / 100).toLocaleString()})
                </span>
              </div>
              <div className="px-6 py-3.5 flex items-center justify-between text-sm">
                <span className="text-slate-400">Minimum Trading Days</span>
                <span className="font-mono font-semibold text-white tabular-nums">
                  {spec.minTradingDays} Days
                </span>
              </div>
              <div className="px-6 py-3.5 flex items-center justify-between text-sm">
                <span className="text-slate-400">Profit Split & Payout Frequency</span>
                <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                  {spec.profitSplitPct}% · {spec.payoutFrequency}
                </span>
              </div>
            </div>
          </div>

          {/* Right Summary Card */}
          <div className="lg:col-span-4 bg-[#0E131F] border border-slate-800 rounded-xl p-6 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-slate-400">Account Allocation</span>
                <span className="text-2xl font-display font-bold font-mono text-white tabular-nums">
                  ${selectedSize.toLocaleString()}
                </span>
              </div>
              <div className="flex items-baseline justify-between pb-4 border-b border-slate-800">
                <span className="text-sm text-slate-400">
                  USDT (BEP-20) Fee{discountPct > 0 ? ` (${discountPct}% OFF)` : ''}
                </span>
                <div className="text-right">
                  {discountPct > 0 && (
                    <span className="text-xs font-mono text-slate-500 line-through mr-2 tabular-nums">
                      {baseFee} USDT
                    </span>
                  )}
                  <span className="text-2xl font-display font-bold font-mono text-emerald-400 tabular-nums">
                    {finalUsdt} USDT
                  </span>
                </div>
              </div>

              {/* Coupon Code Input */}
              <form onSubmit={handleApplyCoupon} className="space-y-1.5">
                <label htmlFor="challenge-coupon" className="flex items-center gap-1.5 text-xs text-slate-400">
                  <Tag className="w-3.5 h-3.5 text-amber-400" />
                  <span>Promo Coupon Code</span>
                </label>
                <div className="flex gap-2">
                  <input
                    id="challenge-coupon"
                    type="text"
                    value={couponDraft}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCouponDraft(val);
                      if (isValidPromoCoupon(val)) {
                        onCouponChange('RealFunded22');
                        setCouponFeedback('97% OFF applied with RealFunded22.');
                      } else if (!val.trim()) {
                        onCouponChange('');
                        setCouponFeedback(null);
                      }
                    }}
                    placeholder="Enter coupon code"
                    className="flex-1 px-3 py-2 text-xs font-mono bg-[#070A11] border border-slate-700 rounded-lg text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
                {couponFeedback && (
                  <p
                    className={`text-[11px] ${
                      discountPct > 0 || isValidPromoCoupon(couponCode)
                        ? 'text-emerald-400'
                        : 'text-rose-400'
                    }`}
                  >
                    {couponFeedback}
                  </p>
                )}
              </form>

              <ul className="space-y-2.5 text-xs text-slate-300">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>100% fee refund upon reaching your first funded payout</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>News trading, EAs, and overnight positions allowed</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Pay via USDT (BEP-20) to {USDT_BEP20_ADDRESS.slice(0, 8)}...{USDT_BEP20_ADDRESS.slice(-6)}</span>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                disabled={busy}
                onClick={handleActivate}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold bg-emerald-500 text-slate-950 rounded-lg hover:bg-emerald-400 disabled:opacity-60 transition-colors cursor-pointer"
              >
                <span>Pay {finalUsdt} USDT (BEP-20) · ${selectedSize.toLocaleString()}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {selectedSize === 5000 && selectedPlan === '2-Step Standard' && (
                <button
                  type="button"
                  onClick={onGoToRewards}
                  className="w-full px-4 py-2.5 text-xs font-medium text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg hover:bg-amber-500/20 transition-colors cursor-pointer"
                >
                  Or Claim $5,000 2-Step FREE with 1,000 Telegram Points
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
