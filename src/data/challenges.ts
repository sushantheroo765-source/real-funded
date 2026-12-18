import { InstrumentConfig, PlanType } from '../types/trading';

export const TELEGRAM_CHANNEL_URL = 'https://t.me/+4w2sQiv0kjxkMTNl';
export const TELEGRAM_REWARD_POINTS = 1000;

export const USDT_BEP20_ADDRESS = '0xcE5cf66471127c58539B0C49F4a96703c4BDed82';
export const USDT_BEP20_NETWORK = 'USDT (BEP-20 · BNB Smart Chain)';
export const BSC_USDT_CONTRACT = '0x55d398326f99059ff775485246999027b3197955';

export const PROMO_COUPON_CODE = 'RealFunded22';
export const PROMO_DISCOUNT_PCT = 97;

export function isValidPromoCoupon(code: string): boolean {
  return code.trim().toLowerCase() === PROMO_COUPON_CODE.toLowerCase();
}

export function calculateChallengeUsdt(
  baseFee: number,
  accountSize: number,
  couponInput: string
): { finalUsdt: number; discountPct: number; appliedCode: string } {
  if (accountSize >= 10000 && isValidPromoCoupon(couponInput)) {
    const discounted = Math.round(baseFee * (1 - PROMO_DISCOUNT_PCT / 100) * 100) / 100;
    return {
      finalUsdt: discounted,
      discountPct: PROMO_DISCOUNT_PCT,
      appliedCode: PROMO_COUPON_CODE,
    };
  }
  return {
    finalUsdt: baseFee,
    discountPct: 0,
    appliedCode: '',
  };
}


export interface ChallengeSpec {
  planType: PlanType;
  tagline: string;
  phase1TargetPct: number;
  phase2TargetPct: number;
  maxDailyLossPct: number;
  maxTotalLossPct: number;
  minTradingDays: number;
  leverage: string;
  profitSplitPct: number;
  payoutFrequency: string;
  feesBySize: Record<number, number>;
}

export const ACCOUNT_SIZES = [5000, 10000, 25000, 50000, 100000, 200000] as const;

export const CHALLENGE_PLANS: Record<PlanType, ChallengeSpec> = {
  '2-Step Standard': {
    planType: '2-Step Standard',
    tagline: 'Balanced two-phase evaluation with highest drawdown room and up to 100% split.',
    phase1TargetPct: 8,
    phase2TargetPct: 5,
    maxDailyLossPct: 4,
    maxTotalLossPct: 8,
    minTradingDays: 3,
    leverage: '1:100',
    profitSplitPct: 80,
    payoutFrequency: 'Bi-Weekly / On-Demand',
    feesBySize: {
      5000: 36,
      10000: 68,
      25000: 148,
      50000: 268,
      100000: 468,
      200000: 898,
    },
  },
  '1-Step Instant': {
    planType: '1-Step Instant',
    tagline: 'Single-stage evaluation built for decisive traders ready to get funded fast.',
    phase1TargetPct: 10,
    phase2TargetPct: 0,
    maxDailyLossPct: 4,
    maxTotalLossPct: 6,
    minTradingDays: 3,
    leverage: '1:50',
    profitSplitPct: 85,
    payoutFrequency: 'Weekly',
    feesBySize: {
      5000: 44,
      10000: 84,
      25000: 178,
      50000: 318,
      100000: 548,
      200000: 998,
    },
  },
  'Instant Funding': {
    planType: 'Instant Funding',
    tagline: 'Skip evaluation phases completely and trade funded capital from day one.',
    phase1TargetPct: 0,
    phase2TargetPct: 0,
    maxDailyLossPct: 3,
    maxTotalLossPct: 6,
    minTradingDays: 5,
    leverage: '1:30',
    profitSplitPct: 90,
    payoutFrequency: 'Every 14 Days',
    feesBySize: {
      5000: 129,
      10000: 249,
      25000: 499,
      50000: 899,
      100000: 1699,
      200000: 3199,
    },
  },
};

export interface RewardItem {
  id: string;
  title: string;
  description: string;
  costPoints: number;
  accountSize?: number;
  planType?: PlanType;
  highlight?: boolean;
}

export const REWARD_CATALOG: RewardItem[] = [
  {
    id: 'free_5k_2step',
    title: 'Free $5,000 2-Step Account',
    description:
      'Instant activation of a $5,000 2-Step Standard Evaluation Account directly in your Real Funded Trading Terminal.',
    costPoints: 1000,
    accountSize: 5000,
    planType: '2-Step Standard',
    highlight: true,
  },
  {
    id: 'free_reset_token',
    title: 'Challenge Phase Reset Credit',
    description:
      'Restore a breached or stalled evaluation back to full initial balance without paying a restart fee.',
    costPoints: 1500,
  },
  {
    id: 'free_10k_2step',
    title: 'Free $10,000 2-Step Account',
    description:
      'Unlock a $10,000 2-Step Standard Evaluation Account with 8% Phase 1 target and 80% initial profit split.',
    costPoints: 2500,
    accountSize: 10000,
    planType: '2-Step Standard',
  },
  {
    id: 'split_boost_90',
    title: 'Permanent 90% Profit Split Upgrade',
    description:
      'Upgrade any active funded or evaluation account permanently to a 90% profit split tier.',
    costPoints: 5000,
  },
];

export const INSTRUMENTS: InstrumentConfig[] = [
  {
    symbol: 'XAU/USD',
    name: 'Gold Spot vs USD',
    category: 'Metals',
    basePrice: 2648.4,
    spread: 0.24,
    digits: 2,
    contractSize: 100,
    volatility: 1.65,
  },
  {
    symbol: 'EUR/USD',
    name: 'Euro vs US Dollar',
    category: 'Forex',
    basePrice: 1.08425,
    spread: 0.00012,
    digits: 5,
    contractSize: 100000,
    volatility: 0.00045,
  },
  {
    symbol: 'GBP/USD',
    name: 'British Pound vs USD',
    category: 'Forex',
    basePrice: 1.2718,
    spread: 0.00016,
    digits: 5,
    contractSize: 100000,
    volatility: 0.00058,
  },
  {
    symbol: 'USD/JPY',
    name: 'US Dollar vs Japanese Yen',
    category: 'Forex',
    basePrice: 153.42,
    spread: 0.015,
    digits: 3,
    contractSize: 1000,
    volatility: 0.075,
  },
  {
    symbol: 'BTC/USD',
    name: 'Bitcoin vs USD',
    category: 'Crypto',
    basePrice: 94280.0,
    spread: 18.0,
    digits: 2,
    contractSize: 1,
    volatility: 115.0,
  },
  {
    symbol: 'NAS100',
    name: 'US Tech 100 Index',
    category: 'Indices',
    basePrice: 21145.5,
    spread: 1.2,
    digits: 2,
    contractSize: 20,
    volatility: 14.5,
  },
  {
    symbol: 'US30',
    name: 'Wall Street 30 Index',
    category: 'Indices',
    basePrice: 43890.0,
    spread: 2.1,
    digits: 2,
    contractSize: 10,
    volatility: 22.0,
  },
];

export const RECENT_PAYOUTS = [
  {
    trader: 'Marcus Vance',
    country: 'United Kingdom',
    account: '$100,000 Funded',
    amount: '$14,820.00',
    processingTime: '4h 12m via Rise',
    quote: 'Two clean XAU/USD NY-open breakouts pushed me past my Phase 2 target. Payout arrived the same afternoon.',
  },
  {
    trader: 'Elena Rostova',
    country: 'Germany',
    account: '$50,000 2-Step',
    amount: '$6,410.50',
    processingTime: '3h 48m via USDC',
    quote: 'Raw spreads on EUR/USD during London session kept slippage practically zero. Best terminal execution I have used.',
  },
  {
    trader: 'Tariq Al-Mansoor',
    country: 'UAE',
    account: '$200,000 Funded',
    amount: '$22,350.00',
    processingTime: '6h 05m via Wire',
    quote: 'Scaled up from my initial $5K reward challenge all the way to $200K. Clear drawdown rules with zero hidden catches.',
  },
];
