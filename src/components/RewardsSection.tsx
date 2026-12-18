import React from 'react';
import {
  REWARD_CATALOG,
  TELEGRAM_CHANNEL_URL,
  TELEGRAM_REWARD_POINTS,
} from '../data/challenges';
import { UserProfile } from '../types/trading';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ExternalLink,
  Gift,
  Send,
} from 'lucide-react';

interface RewardsSectionProps {
  profile: UserProfile | null;
  isSignedIn: boolean;
  busyAction: string | null;
  onSignIn: () => void;
  onClaimTelegram: (handle: string) => Promise<{ ok: boolean; message: string }>;
  onRedeemReward: (
    rewardId: string
  ) => Promise<{ ok: boolean; message: string; newAccountId?: string }>;
  onOpenTerminal: () => void;
}

export const RewardsSection: React.FC<RewardsSectionProps> = ({
  profile,
  isSignedIn,
  busyAction,
  onSignIn,
  onClaimTelegram,
  onRedeemReward,
  onOpenTerminal,
}) => {
  const [visitedTelegram, setVisitedTelegram] = React.useState(false);
  const [telegramHandle, setTelegramHandle] = React.useState('');
  const [feedback, setFeedback] = React.useState<{ ok: boolean; text: string } | null>(null);
  const [claimedAccountReady, setClaimedAccountReady] = React.useState(false);
  const [cardImgError, setCardImgError] = React.useState(false);

  const points = profile?.points ?? 0;
  const telegramClaimed = profile?.telegramClaimed ?? false;

  const handleClaimTelegram = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await onClaimTelegram(telegramHandle);
    setFeedback({ ok: res.ok, text: res.message });
  };

  const handleRedeem = async (rewardId: string) => {
    const res = await onRedeemReward(rewardId);
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok && res.newAccountId) {
      setClaimedAccountReady(true);
    }
  };

  return (
    <section id="rewards" className="py-16 lg:py-24 border-b border-slate-800/70 bg-[#080C15]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
        {/* Section Header + Points Wallet */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-emerald-400">02. Real Funded Rewards</p>
            <h2 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-white">
              Join Telegram, Earn 1,000 Points & Claim a Free $5,000 2-Step Account
            </h2>
            <p className="text-sm sm:text-base text-slate-300">
              Complete the official Telegram channel verification below to credit 1,000 Reward Points instantly, then exchange them for a free $5,000 2-Step Standard funded challenge.
            </p>
          </div>

          <div className="bg-[#0E131F] border border-slate-800 rounded-xl px-6 py-4 flex items-center justify-between gap-6 shrink-0">
            <div>
              <p className="text-xs text-slate-400">Your Reward Balance</p>
              <p className="text-3xl font-display font-bold font-mono text-emerald-400 tabular-nums mt-0.5">
                {points.toLocaleString()} <span className="text-sm font-sans text-slate-400">pts</span>
              </p>
            </div>
            {!isSignedIn && (
              <button
                type="button"
                onClick={onSignIn}
                className="px-3.5 py-2 text-xs font-medium text-slate-200 border border-slate-700 rounded-lg hover:border-emerald-500 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sync w/ Google
              </button>
            )}
          </div>
        </div>

        {/* Telegram Task + Featured $5,000 2-Step Claim Split */}
        <div className="grid lg:grid-cols-12 gap-8 items-stretch">
          {/* Left: Official Telegram Channel Join & 1,000-Point Claim */}
          <div className="lg:col-span-6 bg-[#0C101B] border border-slate-800 rounded-xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400">
                    <Send className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-display font-semibold text-white">
                      Official Telegram Community Task
                    </h3>
                    <p className="text-xs text-slate-400">
                      One-time reward · +{TELEGRAM_REWARD_POINTS.toLocaleString()} Points
                    </p>
                  </div>
                </div>
                {telegramClaimed && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 whitespace-nowrap shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                    Claimed
                  </span>
                )}
              </div>

              <div className="space-y-3 pt-2 text-sm text-slate-300">
                <p>
                  1. Open our official Real Funded Telegram channel and click <strong className="text-white">Join Channel</strong> for live payout alerts, market breakdowns, and challenge giveaways.
                </p>
                <a
                  href={TELEGRAM_CHANNEL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setVisitedTelegram(true)}
                  className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-5 py-2.5 text-sm font-semibold bg-sky-500 text-slate-950 rounded-lg hover:bg-sky-400 transition-colors"
                >
                  <span>Join Telegram Channel</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
                <p className="text-xs text-slate-400 font-mono break-all">
                  Invite link: {TELEGRAM_CHANNEL_URL}
                </p>
              </div>
            </div>

            <form onSubmit={handleClaimTelegram} className="pt-5 border-t border-slate-800 space-y-3">
              <label htmlFor="tg-handle" className="block text-xs font-medium text-slate-300">
                2. Enter your Telegram @username to verify & claim 1,000 points
              </label>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  id="tg-handle"
                  type="text"
                  maxLength={64}
                  disabled={telegramClaimed}
                  value={telegramClaimed ? profile?.telegramHandle || '@verified' : telegramHandle}
                  onChange={(e) => setTelegramHandle(e.target.value)}
                  placeholder="@your_telegram_handle"
                  className="flex-1 px-3.5 py-2.5 text-sm bg-[#070A11] border border-slate-700 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={telegramClaimed || busyAction === 'telegram'}
                  className="px-5 py-2.5 text-sm font-semibold bg-emerald-500 text-slate-950 rounded-lg hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {telegramClaimed
                    ? '1,000 Pts Credited'
                    : busyAction === 'telegram'
                    ? 'Claiming...'
                    : visitedTelegram
                    ? 'Claim +1,000 Points'
                    : 'Verify & Claim 1,000 Pts'}
                </button>
              </div>
              {!visitedTelegram && !telegramClaimed && (
                <p className="text-[11px] text-slate-400">
                  Tip: Click Join Telegram Channel first, then verify to unlock your 1,000 points.
                </p>
              )}
            </form>
          </div>

          {/* Right: Highlighted 1,000-Point Free $5,000 2-Step Account Card */}
          <div className="lg:col-span-6 bg-[#0C101B] border border-emerald-500/40 rounded-xl overflow-hidden flex flex-col justify-between">
            <div className="relative h-48 sm:h-52 w-full bg-[#070A11] overflow-hidden">
              {!cardImgError ? (
                <img
                  src="/src/assets/images/rewards_obsidian_card_1797514969963.jpg"
                  alt="Real Funded titanium reward card for free $5,000 2-Step challenge"
                  referrerPolicy="no-referrer"
                  onError={() => setCardImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-emerald-950/50 via-[#0C101B] to-[#070A11]">
                  <Award className="w-12 h-12 text-emerald-400" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0C101B] via-[#0C101B]/40 to-transparent" />
              <div className="absolute bottom-4 left-6 right-6 flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-emerald-400 font-medium">Featured 1,000-Point Reward</p>
                  <h3 className="text-2xl font-display font-bold text-white">
                    Free $5,000 2-Step Account
                  </h3>
                </div>
                <span className="text-sm font-mono font-bold text-amber-400 tabular-nums whitespace-nowrap shrink-0">
                  1,000 Pts
                </span>
              </div>
            </div>

            <div className="p-6 sm:p-8 pt-4 space-y-5 flex-1 flex flex-col justify-between">
              <div className="grid grid-cols-3 gap-3 py-3 border-y border-slate-800/80 text-center">
                <div>
                  <p className="text-[11px] text-slate-400">Account Size</p>
                  <p className="text-sm font-mono font-semibold text-white tabular-nums mt-0.5">
                    $5,000
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-400">Phase 1 / 2 Target</p>
                  <p className="text-sm font-mono font-semibold text-white tabular-nums mt-0.5">
                    8% / 5%
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-400">Max Drawdown</p>
                  <p className="text-sm font-mono font-semibold text-emerald-400 tabular-nums mt-0.5">
                    4% Daily · 8% Max
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    disabled={points < 1000 || busyAction === 'free_5k_2step'}
                    onClick={() => handleRedeem('free_5k_2step')}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold bg-emerald-500 text-slate-950 rounded-lg hover:bg-emerald-400 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <Gift className="w-4 h-4" />
                    <span>
                      {busyAction === 'free_5k_2step'
                        ? 'Provisioning $5,000 Account...'
                        : points >= 1000
                        ? 'Claim Free $5,000 2-Step Account (1,000 Pts)'
                        : `Need ${(1000 - points).toLocaleString()} More Points`}
                    </span>
                  </button>

                  {claimedAccountReady && (
                    <button
                      type="button"
                      onClick={onOpenTerminal}
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold bg-amber-400 text-slate-950 rounded-lg hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Trade Now in Terminal</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {feedback && (
                  <p
                    className={`text-xs leading-relaxed ${
                      feedback.ok ? 'text-emerald-400' : 'text-amber-300'
                    }`}
                  >
                    {feedback.text}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Full Rewards Tier Catalog */}
        <div className="space-y-4">
          <h3 className="text-lg font-display font-semibold text-white">All Reward Redemptions</h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {REWARD_CATALOG.map((item) => {
              const canAfford = points >= item.costPoints;
              return (
                <div
                  key={item.id}
                  className="bg-[#0C101B] border border-slate-800 rounded-xl p-5 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-mono font-semibold text-amber-400 tabular-nums">
                        {item.costPoints.toLocaleString()} Pts
                      </span>
                      {item.accountSize && (
                        <span className="text-xs font-mono text-emerald-400 tabular-nums">
                          ${item.accountSize.toLocaleString()}
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm font-semibold text-white">{item.title}</h4>
                    <p className="text-xs text-slate-400 leading-relaxed">{item.description}</p>
                  </div>

                  <button
                    type="button"
                    disabled={!canAfford || busyAction === item.id}
                    onClick={() => handleRedeem(item.id)}
                    className="w-full py-2 px-3 text-xs font-semibold rounded-lg border transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed bg-slate-900 border-slate-700 text-white hover:border-emerald-500 hover:text-emerald-400"
                  >
                    {busyAction === item.id
                      ? 'Redeeming...'
                      : canAfford
                      ? `Redeem for ${item.costPoints.toLocaleString()} Pts`
                      : `Locked (${item.costPoints.toLocaleString()} Pts)`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
