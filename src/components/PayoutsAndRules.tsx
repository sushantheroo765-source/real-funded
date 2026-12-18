import React from 'react';
import { RECENT_PAYOUTS } from '../data/challenges';
import { ShieldCheck, Zap, Scale, Clock } from 'lucide-react';

export const PayoutsAndRules: React.FC = () => {
  const [openFaq, setOpenFaq] = React.useState<number>(0);

  const faqs = [
    {
      q: 'How do I get the free $5,000 2-Step account?',
      a: 'Click Join Telegram Channel in the Rewards section above to visit https://t.me/+4w2sQiv0kjxkMTNl, submit your verification claim to receive 1,000 Reward Points, and immediately redeem those 1,000 points for a Free $5,000 2-Step Standard Evaluation Account.',
    },
    {
      q: 'Where do I trade my Real Funded account?',
      a: 'Every claimed or purchased account connects straight to the built-in Real Funded Trading Terminal with live candlesticks, Bid/Ask spreads, Stop Loss / Take Profit management, and real-time Phase 1 / Phase 2 drawdown tracking.',
    },
    {
      q: 'What happens when I pass Phase 1 and Phase 2?',
      a: 'Hitting the 8% Phase 1 profit target advances your account automatically to Phase 2 (5% target). Completing Phase 2 promotes your account to Funded status with 80%–100% profit split payouts.',
    },
    {
      q: 'Are there any consistency rules or hidden restrictions?',
      a: 'No hidden lot-size caps or restrictive consistency scores. Simply respect the 4% daily drawdown and 8% maximum overall drawdown rules.',
    },
  ];

  return (
    <>
      {/* Payouts Section */}
      <section id="payouts" className="py-16 lg:py-24 border-b border-slate-800/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-medium text-emerald-400">03. Verified Payout Ledger</p>
              <h2 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-white">
                Built for Fast, Verifiable Trader Payouts
              </h2>
              <p className="text-sm sm:text-base text-slate-300">
                Real Funded processes Rise, USDC, and international bank payouts within 24 hours of request approval.
              </p>
            </div>
            <div className="text-xs font-mono text-slate-400 tabular-nums">
              $14.8M+ Total Trader Payouts · 99.4% On-Time Settlement
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {RECENT_PAYOUTS.map((payout) => (
              <div
                key={payout.trader}
                className="bg-[#0C101B] border border-slate-800 rounded-xl p-6 flex flex-col justify-between space-y-5"
              >
                <div className="space-y-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-2xl font-display font-bold font-mono text-emerald-400 tabular-nums">
                      {payout.amount}
                    </span>
                    <span className="text-xs text-slate-400">{payout.processingTime}</span>
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">“{payout.quote}”</p>
                </div>

                <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs">
                  <span className="font-semibold text-white">{payout.trader}</span>
                  <span className="text-slate-400">
                    {payout.account} · {payout.country}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trading Rules & FAQ */}
      <section id="rules" className="py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-12">
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-medium text-emerald-400">04. Trading Infrastructure</p>
              <h2 className="text-3xl font-display font-bold tracking-tight text-white">
                Clear Rules Without Hidden Clauses
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="p-5 rounded-xl bg-[#0C101B] border border-slate-800 space-y-2">
                <Zap className="w-5 h-5 text-emerald-400" />
                <h3 className="text-sm font-semibold text-white">Raw Market Spreads</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Institutional liquidity pricing on Forex, Gold, Indices, and Crypto from 0.0 pips.
                </p>
              </div>
              <div className="p-5 rounded-xl bg-[#0C101B] border border-slate-800 space-y-2">
                <Clock className="w-5 h-5 text-emerald-400" />
                <h3 className="text-sm font-semibold text-white">Unlimited Trading Time</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Take your time passing Phase 1 and Phase 2 with zero maximum day expiration.
                </p>
              </div>
              <div className="p-5 rounded-xl bg-[#0C101B] border border-slate-800 space-y-2">
                <Scale className="w-5 h-5 text-emerald-400" />
                <h3 className="text-sm font-semibold text-white">Scaling up to $400K</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Consistent profitable quarters unlock 25% account scaling and 100% profit splits.
                </p>
              </div>
              <div className="p-5 rounded-xl bg-[#0C101B] border border-slate-800 space-y-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <h3 className="text-sm font-semibold text-white">News & Weekend Holding</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Swing trade over weekends and execute around macroeconomic releases freely.
                </p>
              </div>
            </div>
          </div>

          {/* FAQ Accordion */}
          <div className="lg:col-span-6 space-y-4">
            <h3 className="text-xl font-display font-bold text-white">Frequently Asked Questions</h3>
            <div className="divide-y divide-slate-800 border border-slate-800 rounded-xl bg-[#0C101B] overflow-hidden">
              {faqs.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-900/50 transition-colors cursor-pointer"
                    >
                      <span className="text-sm font-medium text-white">{item.q}</span>
                      <span className="text-xs font-mono text-slate-400 shrink-0">
                        {isOpen ? '−' : '+'}
                      </span>
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-xs text-slate-300 leading-relaxed">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
