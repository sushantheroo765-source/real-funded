import React from 'react';
import { TELEGRAM_CHANNEL_URL } from '../data/challenges';

interface FooterProps {
  onNavigateView: (view: 'home' | 'terminal', anchor?: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigateView }) => {
  return (
    <footer className="border-t border-slate-800/80 bg-[#05070C] py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <p className="text-lg font-display font-bold text-white">Real Funded</p>
            <p className="text-xs text-slate-400">
              Institutional Simulated Prop Trading & Trader Rewards Platform
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-400">
            <button
              type="button"
              onClick={() => onNavigateView('home', 'challenges')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Challenges
            </button>
            <button
              type="button"
              onClick={() => onNavigateView('home', 'rewards')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Rewards
            </button>
            <button
              type="button"
              onClick={() => onNavigateView('terminal')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Trading Terminal
            </button>
            <a
              href={TELEGRAM_CHANNEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-emerald-400 transition-colors"
            >
              Official Telegram
            </a>
          </div>
        </div>

        <div className="pt-6 border-t border-slate-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[11px] text-slate-500 leading-relaxed">
          <p className="max-w-3xl">
            All Real Funded evaluation programs and trading terminal executions operate on simulated market feeds for trader assessment and educational purposes. Past performance does not guarantee future results.
          </p>
          <p className="shrink-0">© {new Date().getFullYear()} Real Funded</p>
        </div>
      </div>
    </footer>
  );
};
