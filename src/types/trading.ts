export type PlanType = '2-Step Standard' | '1-Step Instant' | 'Instant Funding';
export type AccountPhase = 'Phase 1' | 'Phase 2' | 'Funded' | 'Breached';
export type AccountStatus = 'active' | 'passed' | 'breached' | 'funded';
export type AccountSource = 'reward_claim' | 'challenge_checkout' | 'demo';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  points: number;
  telegramClaimed: boolean;
  telegramHandle: string;
  claimedRewards: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TradingAccount {
  accountId: string;
  ownerId: string;
  label: string;
  planType: PlanType;
  phase: AccountPhase;
  initialBalance: number;
  balance: number;
  equity: number;
  dailyStartBalance: number;
  profitTargetPct: number;
  maxDailyLossPct: number;
  maxTotalLossPct: number;
  tradingDays: number;
  profitSplitPct: number;
  status: AccountStatus;
  source: AccountSource;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type OrderSide = 'BUY' | 'SELL';
export type OrderType = 'MARKET' | 'LIMIT';
export type TradeStatus = 'open' | 'pending' | 'closed';

export interface TradeOrder {
  tradeId: string;
  ownerId: string;
  accountId: string;
  symbol: string;
  side: OrderSide;
  orderType: OrderType;
  lots: number;
  entryPrice: number;
  closePrice: number;
  stopLoss: number;
  takeProfit: number;
  pnl: number;
  status: TradeStatus;
  openedAt?: unknown;
  closedAt?: unknown;
  updatedAt?: unknown;
}

export interface InstrumentConfig {
  symbol: string;
  name: string;
  category: 'Forex' | 'Metals' | 'Crypto' | 'Indices';
  basePrice: number;
  spread: number;
  digits: number;
  contractSize: number;
  volatility: number;
}

export interface CandleBar {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface PaymentSubmission {
  paymentId: string;
  ownerId: string;
  planType: PlanType;
  accountSize: number;
  amountUsdt: number;
  couponCode: string;
  discountPct: number;
  network: 'USDT_BEP20';
  depositAddress: string;
  txHash: string;
  status: 'pending_verification' | 'verified';
  createdAt?: unknown;
  updatedAt?: unknown;
}

