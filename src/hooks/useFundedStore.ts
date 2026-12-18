import { useCallback, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../lib/firebase';
import {
  BSC_USDT_CONTRACT,
  CHALLENGE_PLANS,
  REWARD_CATALOG,
  TELEGRAM_REWARD_POINTS,
  USDT_BEP20_ADDRESS,
  calculateChallengeUsdt,
} from '../data/challenges';
import {
  AccountSource,
  OrderSide,
  OrderType,
  PaymentSubmission,
  PlanType,
  TradeOrder,
  TradingAccount,
  UserProfile,
} from '../types/trading';

const GUEST_STORAGE_KEY = 'real_funded_guest_state_v1';

interface GuestState {
  profile: UserProfile;
  accounts: TradingAccount[];
  trades: TradeOrder[];
  payments?: PaymentSubmission[];
}

function makeShortId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function createInitialGuestState(): GuestState {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as GuestState;
      if (parsed && parsed.profile && Array.isArray(parsed.accounts) && Array.isArray(parsed.trades)) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }

  const demoAccount: TradingAccount = {
    accountId: 'acc_demo_10k',
    ownerId: 'guest_trader',
    label: '$10,000 Practice Evaluation',
    planType: '2-Step Standard',
    phase: 'Phase 1',
    initialBalance: 10000,
    balance: 10000,
    equity: 10000,
    dailyStartBalance: 10000,
    profitTargetPct: 8,
    maxDailyLossPct: 4,
    maxTotalLossPct: 8,
    tradingDays: 1,
    profitSplitPct: 80,
    status: 'active',
    source: 'demo',
  };

  return {
    profile: {
      uid: 'guest_trader',
      displayName: 'Guest Trader',
      email: 'guest@realfunded.local',
      points: 0,
      telegramClaimed: false,
      telegramHandle: '',
      claimedRewards: [],
    },
    accounts: [demoAccount],
    trades: [],
    payments: [],
  };
}

export function useFundedStore() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [guestState, setGuestState] = useState<GuestState>(() => createInitialGuestState());

  const [cloudProfile, setCloudProfile] = useState<UserProfile | null>(null);
  const [cloudAccounts, setCloudAccounts] = useState<TradingAccount[]>([]);
  const [cloudTrades, setCloudTrades] = useState<TradeOrder[]>([]);
  const [cloudPayments, setCloudPayments] = useState<PaymentSubmission[]>([]);
  const [activeAccountId, setActiveAccountId] = useState<string>('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  // Persist guest state locally
  useEffect(() => {
    try {
      localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(guestState));
    } catch {
      // ignore quota errors
    }
  }, [guestState]);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);

      if (user) {
        const userRef = doc(db, 'users', user.uid);
        try {
          const snap = await getDoc(userRef);
          if (!snap.exists()) {
            const initialProfile: UserProfile = {
              uid: user.uid,
              displayName: (user.displayName || 'Real Funded Trader').slice(0, 80),
              email: (user.email || 'trader@realfunded.io').slice(0, 150),
              points: 0,
              telegramClaimed: false,
              telegramHandle: '',
              claimedRewards: [],
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            await setDoc(userRef, initialProfile);
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
        }
      } else {
        setCloudProfile(null);
        setCloudAccounts([]);
        setCloudTrades([]);
        setCloudPayments([]);
      }
    });
    return unsub;
  }, []);

  // Subscribe to cloud user profile
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const path = `users/${firebaseUser.uid}`;
    const unsub = onSnapshot(
      doc(db, 'users', firebaseUser.uid),
      (snap) => {
        if (snap.exists()) {
          setCloudProfile(snap.data() as UserProfile);
        }
      },
      (error) => handleFirestoreError(error, OperationType.GET, path)
    );
    return unsub;
  }, [authReady, firebaseUser]);

  // Subscribe to cloud trading accounts
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const path = `users/${firebaseUser.uid}/accounts`;
    const q = query(
      collection(db, path),
      where('ownerId', '==', firebaseUser.uid),
      orderBy('createdAt', 'desc'),
      limit(25)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as TradingAccount);
        setCloudAccounts(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, path)
    );
    return unsub;
  }, [authReady, firebaseUser]);

  // Subscribe to cloud payment submissions
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const path = `users/${firebaseUser.uid}/payments`;
    const q = query(
      collection(db, path),
      where('ownerId', '==', firebaseUser.uid),
      orderBy('createdAt', 'desc'),
      limit(25)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as PaymentSubmission);
        setCloudPayments(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, path)
    );
    return unsub;
  }, [authReady, firebaseUser]);

  const profile = firebaseUser ? cloudProfile : guestState.profile;
  const accounts = firebaseUser ? cloudAccounts : guestState.accounts;
  const payments = firebaseUser ? cloudPayments : guestState.payments || [];

  // Keep activeAccountId synced
  useEffect(() => {
    if (accounts.length === 0) {
      setActiveAccountId('');
      return;
    }
    const found = accounts.some((a) => a.accountId === activeAccountId);
    if (!found) {
      // Prefer reward-claimed $5k 2-step account if available, otherwise first account
      const rewardAcc = accounts.find((a) => a.source === 'reward_claim');
      setActiveAccountId(rewardAcc ? rewardAcc.accountId : accounts[0].accountId);
    }
  }, [accounts, activeAccountId]);

  // Subscribe to trades for active cloud account
  useEffect(() => {
    if (!authReady || !firebaseUser || !activeAccountId) {
      setCloudTrades([]);
      return;
    }
    const path = `users/${firebaseUser.uid}/accounts/${activeAccountId}/trades`;
    const q = query(
      collection(db, path),
      where('ownerId', '==', firebaseUser.uid),
      orderBy('openedAt', 'desc'),
      limit(100)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as TradeOrder);
        setCloudTrades(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, path)
    );
    return unsub;
  }, [authReady, firebaseUser, activeAccountId]);

  const trades = firebaseUser
    ? cloudTrades
    : guestState.trades.filter((t) => t.accountId === activeAccountId);

  const activeAccount = accounts.find((a) => a.accountId === activeAccountId) || null;

  const signInGoogle = useCallback(async () => {
    setAuthError(null);
    setBusyAction('auth');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled or blocked.';
      setAuthError(msg);
    } finally {
      setBusyAction(null);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setBusyAction('auth');
    try {
      await signOut(auth);
    } finally {
      setBusyAction(null);
    }
  }, []);

  const claimTelegramPoints = useCallback(
    async (telegramHandle: string) => {
      const cleanHandle = telegramHandle.trim().slice(0, 64) || '@real_funded_trader';
      if (profile?.telegramClaimed) {
        return { ok: false, message: 'Telegram 1,000-point reward already claimed.' };
      }

      setBusyAction('telegram');
      try {
        if (firebaseUser && cloudProfile) {
          const userRef = doc(db, 'users', firebaseUser.uid);
          await updateDoc(userRef, {
            telegramClaimed: true,
            telegramHandle: cleanHandle,
            points: cloudProfile.points + TELEGRAM_REWARD_POINTS,
            updatedAt: serverTimestamp(),
          });
        } else {
          setGuestState((prev) => ({
            ...prev,
            profile: {
              ...prev.profile,
              telegramClaimed: true,
              telegramHandle: cleanHandle,
              points: prev.profile.points + TELEGRAM_REWARD_POINTS,
            },
          }));
        }
        return { ok: true, message: '+1,000 Points credited to your Real Funded wallet.' };
      } catch (err) {
        if (firebaseUser) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
        }
        return { ok: false, message: 'Could not claim Telegram points.' };
      } finally {
        setBusyAction(null);
      }
    },
    [firebaseUser, cloudProfile, profile]
  );

  const redeemReward = useCallback(
    async (rewardId: string): Promise<{ ok: boolean; message: string; newAccountId?: string }> => {
      const reward = REWARD_CATALOG.find((r) => r.id === rewardId);
      if (!reward) return { ok: false, message: 'Reward not found.' };
      if (!profile) return { ok: false, message: 'Profile still loading.' };
      if (profile.points < reward.costPoints) {
        return {
          ok: false,
          message: `Need ${reward.costPoints.toLocaleString()} points (you have ${profile.points.toLocaleString()}).`,
        };
      }

      setBusyAction(rewardId);
      try {
        const newAccountId = reward.accountSize ? makeShortId('acc_rf') : undefined;
        const plan = reward.planType ? CHALLENGE_PLANS[reward.planType] : CHALLENGE_PLANS['2-Step Standard'];

        if (firebaseUser && cloudProfile) {
          const batch = writeBatch(db);
          const userRef = doc(db, 'users', firebaseUser.uid);
          const nextRewards = [...cloudProfile.claimedRewards, reward.id].slice(0, 20);
          batch.update(userRef, {
            points: cloudProfile.points - reward.costPoints,
            claimedRewards: nextRewards,
            updatedAt: serverTimestamp(),
          });

          if (newAccountId && reward.accountSize) {
            const accRef = doc(db, `users/${firebaseUser.uid}/accounts`, newAccountId);
            const newAcc: TradingAccount = {
              accountId: newAccountId,
              ownerId: firebaseUser.uid,
              label: `$${reward.accountSize.toLocaleString()} ${plan.planType}`,
              planType: plan.planType,
              phase: 'Phase 1',
              initialBalance: reward.accountSize,
              balance: reward.accountSize,
              equity: reward.accountSize,
              dailyStartBalance: reward.accountSize,
              profitTargetPct: plan.phase1TargetPct,
              maxDailyLossPct: plan.maxDailyLossPct,
              maxTotalLossPct: plan.maxTotalLossPct,
              tradingDays: 0,
              profitSplitPct: plan.profitSplitPct,
              status: 'active',
              source: 'reward_claim',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            batch.set(accRef, newAcc);
          }

          await batch.commit();
        } else {
          let createdAcc: TradingAccount | null = null;
          if (newAccountId && reward.accountSize) {
            createdAcc = {
              accountId: newAccountId,
              ownerId: 'guest_trader',
              label: `$${reward.accountSize.toLocaleString()} ${plan.planType}`,
              planType: plan.planType,
              phase: 'Phase 1',
              initialBalance: reward.accountSize,
              balance: reward.accountSize,
              equity: reward.accountSize,
              dailyStartBalance: reward.accountSize,
              profitTargetPct: plan.phase1TargetPct,
              maxDailyLossPct: plan.maxDailyLossPct,
              maxTotalLossPct: plan.maxTotalLossPct,
              tradingDays: 0,
              profitSplitPct: plan.profitSplitPct,
              status: 'active',
              source: 'reward_claim',
            };
          }

          setGuestState((prev) => ({
            ...prev,
            profile: {
              ...prev.profile,
              points: prev.profile.points - reward.costPoints,
              claimedRewards: [...prev.profile.claimedRewards, reward.id].slice(0, 20),
            },
            accounts: createdAcc ? [createdAcc, ...prev.accounts] : prev.accounts,
          }));
        }

        if (newAccountId) {
          setActiveAccountId(newAccountId);
        }

        return {
          ok: true,
          message: reward.accountSize
            ? `${reward.title} activated! Ready to trade in the Terminal.`
            : `${reward.title} unlocked and applied to your profile.`,
          newAccountId,
        };
      } catch (err) {
        if (firebaseUser) {
          handleFirestoreError(err, OperationType.WRITE, `users/${firebaseUser.uid}`);
        }
        return { ok: false, message: 'Failed to redeem reward.' };
      } finally {
        setBusyAction(null);
      }
    },
    [firebaseUser, cloudProfile, profile]
  );

  const createChallengeAccount = useCallback(
    async (planType: PlanType, size: number, source: AccountSource = 'challenge_checkout') => {
      const spec = CHALLENGE_PLANS[planType];
      const accountId = makeShortId('acc_rf');
      const isInstant = planType === 'Instant Funding';

      const baseAcc: TradingAccount = {
        accountId,
        ownerId: firebaseUser ? firebaseUser.uid : 'guest_trader',
        label: `$${size.toLocaleString()} ${planType}`,
        planType,
        phase: isInstant ? 'Funded' : 'Phase 1',
        initialBalance: size,
        balance: size,
        equity: size,
        dailyStartBalance: size,
        profitTargetPct: spec.phase1TargetPct,
        maxDailyLossPct: spec.maxDailyLossPct,
        maxTotalLossPct: spec.maxTotalLossPct,
        tradingDays: 0,
        profitSplitPct: spec.profitSplitPct,
        status: isInstant ? 'funded' : 'active',
        source,
      };

      setBusyAction('create_account');
      try {
        if (firebaseUser) {
          const accRef = doc(db, `users/${firebaseUser.uid}/accounts`, accountId);
          await setDoc(accRef, {
            ...baseAcc,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          setGuestState((prev) => ({
            ...prev,
            accounts: [baseAcc, ...prev.accounts],
          }));
        }
        setActiveAccountId(accountId);
        return baseAcc;
      } catch (err) {
        if (firebaseUser) {
          handleFirestoreError(err, OperationType.CREATE, `users/${firebaseUser.uid}/accounts/${accountId}`);
        }
        return null;
      } finally {
        setBusyAction(null);
      }
    },
    [firebaseUser]
  );

  const placeOrder = useCallback(
    async (params: {
      symbol: string;
      side: OrderSide;
      orderType: OrderType;
      lots: number;
      entryPrice: number;
      stopLoss: number;
      takeProfit: number;
    }) => {
      if (!activeAccount) return { ok: false, message: 'No active account selected.' };
      if (activeAccount.status === 'breached') {
        return { ok: false, message: 'Account breached drawdown rules. Start or claim a fresh account.' };
      }

      const tradeId = makeShortId('trd');
      const status = params.orderType === 'MARKET' ? 'open' : 'pending';
      const newOrder: TradeOrder = {
        tradeId,
        ownerId: activeAccount.ownerId,
        accountId: activeAccount.accountId,
        symbol: params.symbol,
        side: params.side,
        orderType: params.orderType,
        lots: params.lots,
        entryPrice: params.entryPrice,
        closePrice: 0,
        stopLoss: params.stopLoss,
        takeProfit: params.takeProfit,
        pnl: 0,
        status,
      };

      try {
        if (firebaseUser) {
          const tradeRef = doc(
            db,
            `users/${firebaseUser.uid}/accounts/${activeAccount.accountId}/trades`,
            tradeId
          );
          await setDoc(tradeRef, {
            ...newOrder,
            openedAt: serverTimestamp(),
            closedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          // Increment tradingDays if still 0
          if (activeAccount.tradingDays === 0) {
            const accRef = doc(db, `users/${firebaseUser.uid}/accounts`, activeAccount.accountId);
            await updateDoc(accRef, {
              tradingDays: 1,
              updatedAt: serverTimestamp(),
            });
          }
        } else {
          setGuestState((prev) => ({
            ...prev,
            trades: [newOrder, ...prev.trades],
            accounts: prev.accounts.map((acc) =>
              acc.accountId === activeAccount.accountId && acc.tradingDays === 0
                ? { ...acc, tradingDays: 1 }
                : acc
            ),
          }));
        }
        return { ok: true, message: `${params.side} ${params.lots} ${params.symbol} executed.` };
      } catch (err) {
        if (firebaseUser) {
          handleFirestoreError(
            err,
            OperationType.CREATE,
            `users/${firebaseUser.uid}/accounts/${activeAccount.accountId}/trades/${tradeId}`
          );
        }
        return { ok: false, message: 'Failed to place order.' };
      }
    },
    [activeAccount, firebaseUser]
  );

  const closeTrade = useCallback(
    async (trade: TradeOrder, closePrice: number, realizedPnl: number) => {
      if (!activeAccount || trade.status === 'closed') return;

      const roundedPnl = Math.round(realizedPnl * 100) / 100;
      const nextBalance = Math.max(0, Math.round((activeAccount.balance + roundedPnl) * 100) / 100);
      const maxLossLimit = activeAccount.initialBalance * (1 - activeAccount.maxTotalLossPct / 100);
      const targetEquity = activeAccount.initialBalance * (1 + activeAccount.profitTargetPct / 100);

      let nextPhase = activeAccount.phase;
      let nextStatus = activeAccount.status;
      let nextTargetPct = activeAccount.profitTargetPct;

      if (nextBalance <= maxLossLimit) {
        nextPhase = 'Breached';
        nextStatus = 'breached';
      } else if (
        activeAccount.status === 'active' &&
        activeAccount.profitTargetPct > 0 &&
        nextBalance >= targetEquity
      ) {
        if (activeAccount.planType === '2-Step Standard' && activeAccount.phase === 'Phase 1') {
          nextPhase = 'Phase 2';
          nextTargetPct = CHALLENGE_PLANS['2-Step Standard'].phase2TargetPct;
        } else {
          nextPhase = 'Funded';
          nextStatus = 'funded';
          nextTargetPct = 0;
        }
      }

      try {
        if (firebaseUser) {
          const batch = writeBatch(db);
          const tradeRef = doc(
            db,
            `users/${firebaseUser.uid}/accounts/${activeAccount.accountId}/trades`,
            trade.tradeId
          );
          batch.update(tradeRef, {
            status: 'closed',
            closePrice,
            pnl: roundedPnl,
            closedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          const accRef = doc(db, `users/${firebaseUser.uid}/accounts`, activeAccount.accountId);
          batch.update(accRef, {
            balance: nextBalance,
            equity: nextBalance,
            phase: nextPhase,
            status: nextStatus,
            profitTargetPct: nextTargetPct,
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
        } else {
          setGuestState((prev) => ({
            ...prev,
            trades: prev.trades.map((t) =>
              t.tradeId === trade.tradeId
                ? { ...t, status: 'closed', closePrice, pnl: roundedPnl }
                : t
            ),
            accounts: prev.accounts.map((acc) =>
              acc.accountId === activeAccount.accountId
                ? {
                    ...acc,
                    balance: nextBalance,
                    equity: nextBalance,
                    phase: nextPhase,
                    status: nextStatus,
                    profitTargetPct: nextTargetPct,
                  }
                : acc
            ),
          }));
        }
      } catch (err) {
        if (firebaseUser) {
          handleFirestoreError(
            err,
            OperationType.UPDATE,
            `users/${firebaseUser.uid}/accounts/${activeAccount.accountId}/trades/${trade.tradeId}`
          );
        }
      }
    },
    [activeAccount, firebaseUser]
  );

  const updateTradeProtection = useCallback(
    async (tradeId: string, stopLoss: number, takeProfit: number) => {
      if (!activeAccount) return;
      try {
        if (firebaseUser) {
          const tradeRef = doc(
            db,
            `users/${firebaseUser.uid}/accounts/${activeAccount.accountId}/trades`,
            tradeId
          );
          await updateDoc(tradeRef, {
            stopLoss,
            takeProfit,
            updatedAt: serverTimestamp(),
          });
        } else {
          setGuestState((prev) => ({
            ...prev,
            trades: prev.trades.map((t) =>
              t.tradeId === tradeId ? { ...t, stopLoss, takeProfit } : t
            ),
          }));
        }
      } catch (err) {
        if (firebaseUser) {
          handleFirestoreError(
            err,
            OperationType.UPDATE,
            `users/${firebaseUser.uid}/accounts/${activeAccount.accountId}/trades/${tradeId}`
          );
        }
      }
    },
    [activeAccount, firebaseUser]
  );

  const submitUsdtPayment = useCallback(
    async (
      planType: PlanType,
      accountSize: number,
      rawTxHash: string,
      couponCode = ''
    ): Promise<{ ok: boolean; verified: boolean; message: string }> => {
      const txHash = rawTxHash.trim();
      if (!/^0x[a-fA-F0-9]{64}$/.test(txHash)) {
        return {
          ok: false,
          verified: false,
          message: 'Enter a valid 66-character BEP-20 Transaction Hash starting with 0x.',
        };
      }

      const duplicate = payments.some((p) => p.txHash.toLowerCase() === txHash.toLowerCase());
      if (duplicate) {
        return {
          ok: false,
          verified: false,
          message: 'This transaction hash has already been submitted.',
        };
      }

      const spec = CHALLENGE_PLANS[planType];
      const baseFee = spec.feesBySize[accountSize] || 68;
      const { finalUsdt: amountUsdt, discountPct, appliedCode } = calculateChallengeUsdt(
        baseFee,
        accountSize,
        couponCode
      );
      const paymentId = makeShortId('pay');

      setBusyAction('usdt_payment');
      try {
        // Optional on-chain BNB Smart Chain BEP-20 receipt verification
        let verifiedOnChain = false;
        try {
          const rpcRes = await fetch('https://bsc-dataseed.binance.org/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              jsonrpc: '2.0',
              id: 1,
              method: 'eth_getTransactionReceipt',
              params: [txHash],
            }),
          });
          if (rpcRes.ok) {
            const payload = (await rpcRes.json()) as {
              result?: {
                status?: string;
                logs?: Array<{ address?: string; topics?: string[]; data?: string }>;
              } | null;
            };
            const receipt = payload?.result;
            if (receipt && receipt.status === '0x1' && Array.isArray(receipt.logs)) {
              const transferTopic =
                '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
              const targetAddrNoPrefix = USDT_BEP20_ADDRESS.slice(2).toLowerCase();
              const amountCents = Math.round(amountUsdt * 100);
              const requiredWei = BigInt(amountCents) * 10n ** 16n;

              for (const log of receipt.logs) {
                const addr = (log.address || '').toLowerCase();
                const topic0 = (log.topics?.[0] || '').toLowerCase();
                const topic2 = (log.topics?.[2] || '').toLowerCase();
                if (
                  addr === BSC_USDT_CONTRACT.toLowerCase() &&
                  topic0 === transferTopic &&
                  topic2.endsWith(targetAddrNoPrefix) &&
                  log.data
                ) {
                  const transferred = BigInt(log.data);
                  if (transferred >= requiredWei) {
                    verifiedOnChain = true;
                    break;
                  }
                }
              }
            }
          }
        } catch {
          // If network RPC check is unavailable or tx is fresh, fall back to pending_verification
          verifiedOnChain = false;
        }

        const status: PaymentSubmission['status'] = verifiedOnChain
          ? 'verified'
          : 'pending_verification';

        const submission: PaymentSubmission = {
          paymentId,
          ownerId: firebaseUser ? firebaseUser.uid : 'guest_trader',
          planType,
          accountSize,
          amountUsdt,
          couponCode: appliedCode,
          discountPct,
          network: 'USDT_BEP20',
          depositAddress: USDT_BEP20_ADDRESS,
          txHash,
          status,
        };

        if (firebaseUser) {
          const payRef = doc(db, `users/${firebaseUser.uid}/payments`, paymentId);
          await setDoc(payRef, {
            ...submission,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          setGuestState((prev) => ({
            ...prev,
            payments: [submission, ...(prev.payments || [])],
          }));
        }

        if (verifiedOnChain) {
          await createChallengeAccount(planType, accountSize, 'challenge_checkout');
          return {
            ok: true,
            verified: true,
            message: `On-chain USDT (BEP-20) transfer confirmed! Your $${accountSize.toLocaleString()} ${planType} account is now active in the Terminal.`,
          };
        }

        return {
          ok: true,
          verified: false,
          message: `Payment TxHash recorded (${amountUsdt} USDT BEP-20${
            discountPct > 0 ? ` · ${discountPct}% OFF via ${appliedCode}` : ''
          }). Verification is pending confirmation for ${USDT_BEP20_ADDRESS}.`,
        };
      } catch (err) {
        if (firebaseUser) {
          handleFirestoreError(
            err,
            OperationType.CREATE,
            `users/${firebaseUser.uid}/payments/${paymentId}`
          );
        }
        return { ok: false, verified: false, message: 'Failed to submit payment.' };
      } finally {
        setBusyAction(null);
      }
    },
    [firebaseUser, payments, createChallengeAccount]
  );

  return {
    authReady,
    firebaseUser,
    profile,
    accounts,
    activeAccount,
    activeAccountId,
    setActiveAccountId,
    trades,
    payments,
    authError,
    busyAction,
    signInGoogle,
    signOutUser,
    claimTelegramPoints,
    redeemReward,
    createChallengeAccount,
    submitUsdtPayment,
    placeOrder,
    closeTrade,
    updateTradeProtection,
  };
}
