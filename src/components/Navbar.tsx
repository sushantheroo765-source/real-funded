import React from 'react';
import { User } from 'firebase/auth';
import { LogOut, Menu, X } from 'lucide-react';

interface NavbarProps {
  activeView: 'home' | 'terminal';
  onNavigateView: (view: 'home' | 'terminal', anchorId?: string) => void;
  firebaseUser: User | null;
  points: number;
  onSignIn: () => void;
  onSignOut: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeView,
  onNavigateView,
  firebaseUser,
  points,
  onSignIn,
  onSignOut,
}) => {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const handleLink = (view: 'home' | 'terminal', anchor?: string) => {
    setMobileOpen(false);
    onNavigateView(view, anchor);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#070A11]/92 backdrop-blur-md border-b border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleLink('home', 'top')}
          className="text-lg font-display font-bold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-emerald-400 transition-colors cursor-pointer"
        >
          Real Funded
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
          <button
            type="button"
            onClick={() => handleLink('home', 'challenges')}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Challenges
          </button>
          <button
            type="button"
            onClick={() => handleLink('home', 'rewards')}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Rewards
          </button>
          <button
            type="button"
            onClick={() => handleLink('terminal')}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'terminal' ? 'text-emerald-400 font-semibold' : 'hover:text-white'
            }`}
          >
            Terminal
          </button>
          <button
            type="button"
            onClick={() => handleLink('home', 'payouts')}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Payouts
          </button>
          <button
            type="button"
            onClick={() => handleLink('home', 'rules')}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Rules
          </button>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="hidden md:flex items-center gap-4 shrink-0">
          {firebaseUser ? (
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono text-slate-300 tabular-nums whitespace-nowrap shrink-0">
                {points.toLocaleString()} pts
              </span>
              <button
                type="button"
                onClick={onSignOut}
                title="Sign out"
                className="p-2 text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleLink('terminal')}
                className="px-4 py-2 text-xs font-semibold bg-emerald-500 text-slate-950 rounded-lg hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open Terminal
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-2 text-xs font-semibold bg-emerald-500 text-slate-950 rounded-lg hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Trader Login
            </button>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="md:hidden p-2 text-slate-300 hover:text-white"
          aria-label="Toggle navigation"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-800 bg-[#0B0F19] px-4 py-4 space-y-2">
          <button
            type="button"
            onClick={() => handleLink('home', 'challenges')}
            className="block w-full text-left py-2.5 text-sm text-slate-200 hover:text-emerald-400"
          >
            Challenges
          </button>
          <button
            type="button"
            onClick={() => handleLink('home', 'rewards')}
            className="block w-full text-left py-2.5 text-sm text-slate-200 hover:text-emerald-400"
          >
            Rewards
          </button>
          <button
            type="button"
            onClick={() => handleLink('terminal')}
            className="block w-full text-left py-2.5 text-sm text-slate-200 hover:text-emerald-400"
          >
            Terminal
          </button>
          <button
            type="button"
            onClick={() => handleLink('home', 'payouts')}
            className="block w-full text-left py-2.5 text-sm text-slate-200 hover:text-emerald-400"
          >
            Payouts
          </button>
          <button
            type="button"
            onClick={() => handleLink('home', 'rules')}
            className="block w-full text-left py-2.5 text-sm text-slate-200 hover:text-emerald-400"
          >
            Rules
          </button>
          <div className="pt-2 border-t border-slate-800">
            {firebaseUser ? (
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => handleLink('terminal')}
                  className="flex-1 py-2.5 text-xs font-semibold bg-emerald-500 text-slate-950 rounded-lg text-center"
                >
                  Open Terminal ({points.toLocaleString()} pts)
                </button>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="px-3 py-2.5 text-xs text-slate-300 border border-slate-700 rounded-lg"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onSignIn();
                }}
                className="w-full py-2.5 text-xs font-semibold bg-emerald-500 text-slate-950 rounded-lg"
              >
                Trader Login
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
