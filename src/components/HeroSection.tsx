import React from 'react';
import { ArrowRight, CandlestickChart } from 'lucide-react';

interface HeroSectionProps {
  onStartChallenge: () => void;
  onOpenRewards: () => void;
  onOpenTerminal: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onStartChallenge,
  onOpenRewards,
  onOpenTerminal,
}) => {
  const [imgFailed, setImgFailed] = React.useState(false);

  return (
    <section id="top" className="relative pt-10 pb-16 lg:pt-16 lg:pb-24 border-b border-slate-800/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Copy Column */}
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>Institutional Prop Firm</span>
              <span aria-hidden="true">·</span>
              <span>Raw Spreads 0.0 Pips</span>
              <span aria-hidden="true">·</span>
              <span>24h Payout Guarantee</span>
            </div>

            <h1
              className="font-display font-bold tracking-tight text-white leading-[1.08]"
              style={{ fontSize: 'clamp(2.35rem, 4vw, 3.75rem)', textWrap: 'balance' }}
            >
              Get Funded With Real Capital. Keep Up to 100% Profit.
            </h1>

            <p className="text-base text-slate-300 leading-relaxed max-w-xl">
              Pass our transparent 1-Step or 2-Step evaluation, trade institutional liquidity directly in the Real Funded WebTrader Terminal, or join our Telegram community to claim 1,000 points and unlock a free $5,000 2-Step account.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={onOpenRewards}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold bg-emerald-500 text-slate-950 rounded-lg hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Claim Free $5,000 Account</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onOpenTerminal}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-slate-200 border border-slate-700 rounded-lg hover:border-slate-500 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <CandlestickChart className="w-4 h-4 text-emerald-400" />
                <span>Launch Trading Terminal</span>
              </button>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={onStartChallenge}
                className="text-xs font-medium text-slate-400 hover:text-emerald-400 underline underline-offset-4 transition-colors cursor-pointer"
              >
                Or configure custom challenge accounts up to $200,000
              </button>
            </div>
          </div>

          {/* Right Visual Column */}
          <div className="lg:col-span-6 flex">
            <div className="relative w-full min-h-[300px] lg:h-full rounded-xl overflow-hidden border border-slate-800 bg-[#0E131F]">
              {!imgFailed ? (
                <img
                  src="/src/assets/images/hero_trading_desk_1797514969139.jpg"
                  alt="Real Funded institutional multi-monitor trading desk"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full min-h-[320px] flex flex-col items-center justify-center p-8 bg-gradient-to-br from-[#0F172A] via-[#0B111E] to-[#070A11] text-center">
                  <CandlestickChart className="w-12 h-12 text-emerald-400 mb-3" />
                  <p className="text-sm font-semibold text-white">Real Funded Execution Desk</p>
                  <p className="text-xs text-slate-400 mt-1">Direct WebTrader & Multi-Asset Liquidity</p>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#070A11]/90 via-[#070A11]/20 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-400">Active Trader Offer</p>
                  <p className="text-base font-display font-semibold text-white">
                    Join Telegram · Earn 1,000 Pts · Free $5,000 2-Step
                  </p>
                </div>
                <span className="text-xs font-mono text-emerald-400 tabular-nums">
                  XAU/USD · EUR/USD · BTC/USD · NAS100
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column KPI Strip Below Hero Split */}
        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4 border-t border-slate-800/80 pt-8">
          <div className="p-4 rounded-lg bg-[#0C101B] border border-slate-800/80">
            <p className="text-xs text-slate-400">Max Capital Allocation</p>
            <p className="text-2xl font-display font-bold text-white font-mono tabular-nums mt-1">
              $400,000
            </p>
          </div>
          <div className="p-4 rounded-lg bg-[#0C101B] border border-slate-800/80">
            <p className="text-xs text-slate-400">Profit Split Scaling</p>
            <p className="text-2xl font-display font-bold text-emerald-400 font-mono tabular-nums mt-1">
              80% – 100%
            </p>
          </div>
          <div className="p-4 rounded-lg bg-[#0C101B] border border-slate-800/80">
            <p className="text-xs text-slate-400">Average Payout Speed</p>
            <p className="text-2xl font-display font-bold text-white font-mono tabular-nums mt-1">
              Under 6 Hrs
            </p>
          </div>
          <div className="p-4 rounded-lg bg-[#0C101B] border border-slate-800/80">
            <p className="text-xs text-slate-400">Telegram Welcome Bonus</p>
            <p className="text-2xl font-display font-bold text-amber-400 font-mono tabular-nums mt-1">
              Free $5K 2-Step
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
