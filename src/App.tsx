import React from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { ChallengeConfigurator } from './components/ChallengeConfigurator';
import { RewardsSection } from './components/RewardsSection';
import { PayoutsAndRules } from './components/PayoutsAndRules';
import { TradingTerminal } from './components/TradingTerminal';
import { Footer } from './components/Footer';
import { UsdtCheckoutModal } from './components/UsdtCheckoutModal';
import { useFundedStore } from './hooks/useFundedStore';
import { PlanType } from './types/trading';

function RealFundedShell() {
  const store = useFundedStore();
  const [activeView, setActiveView] = React.useState<'home' | 'terminal'>('home');
  const [couponCode, setCouponCode] = React.useState<string>('');
  const [checkout, setCheckout] = React.useState<{
    open: boolean;
    planType: PlanType;
    size: number;
  }>({
    open: false,
    planType: '2-Step Standard',
    size: 10000,
  });

  const navigateView = React.useCallback((view: 'home' | 'terminal', anchorId?: string) => {
    setActiveView(view);
    if (view === 'home') {
      window.setTimeout(() => {
        if (!anchorId || anchorId === 'top') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          document.getElementById(anchorId)?.scrollIntoView({ behavior: 'smooth' });
        }
      }, 40);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleSelectChallenge = (planType: PlanType, size: number) => {
    setCheckout({ open: true, planType, size });
  };

  return (
    <div className="min-h-screen bg-[#070A11] text-slate-100 flex flex-col">
      <Navbar
        activeView={activeView}
        onNavigateView={navigateView}
        firebaseUser={store.firebaseUser}
        points={store.profile?.points ?? 0}
        onSignIn={store.signInGoogle}
        onSignOut={store.signOutUser}
      />

      {store.authError && (
        <div className="bg-amber-500/10 border-b border-amber-500/30 px-4 py-2.5 text-center text-xs text-amber-300">
          Sign-in notice: {store.authError}
        </div>
      )}

      {activeView === 'terminal' ? (
        <main className="flex-1">
          <TradingTerminal
            accounts={store.accounts}
            activeAccount={store.activeAccount}
            onSelectAccount={store.setActiveAccountId}
            trades={store.trades}
            onPlaceOrder={store.placeOrder}
            onCloseTrade={store.closeTrade}
            onUpdateProtection={store.updateTradeProtection}
            onCreateAccount={(plan, size) => store.createChallengeAccount(plan, size, 'demo')}
            onGoToRewards={() => navigateView('home', 'rewards')}
            onBackHome={() => navigateView('home', 'top')}
          />
        </main>
      ) : (
        <>
          <main className="flex-1">
            <HeroSection
              onStartChallenge={() => navigateView('home', 'challenges')}
              onOpenRewards={() => navigateView('home', 'rewards')}
              onOpenTerminal={() => navigateView('terminal')}
            />
            <ChallengeConfigurator
              couponCode={couponCode}
              onCouponChange={setCouponCode}
              onSelectChallenge={handleSelectChallenge}
              onGoToRewards={() => navigateView('home', 'rewards')}
              busy={store.busyAction === 'create_account'}
            />
            <RewardsSection
              profile={store.profile}
              isSignedIn={Boolean(store.firebaseUser)}
              busyAction={store.busyAction}
              onSignIn={store.signInGoogle}
              onClaimTelegram={store.claimTelegramPoints}
              onRedeemReward={store.redeemReward}
              onOpenTerminal={() => navigateView('terminal')}
            />
            <PayoutsAndRules />
          </main>
          <Footer onNavigateView={navigateView} />
        </>
      )}

      <UsdtCheckoutModal
        open={checkout.open}
        planType={checkout.planType}
        accountSize={checkout.size}
        couponCode={couponCode}
        onCouponChange={setCouponCode}
        payments={store.payments}
        busy={store.busyAction === 'usdt_payment'}
        onClose={() => setCheckout((prev) => ({ ...prev, open: false }))}
        onSubmitPayment={store.submitUsdtPayment}
        onOpenTerminal={() => navigateView('terminal')}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <RealFundedShell />
    </ErrorBoundary>
  );
}
