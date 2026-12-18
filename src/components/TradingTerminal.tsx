import React from 'react';
import { INSTRUMENTS } from '../data/challenges';
import {
  CandleBar,
  InstrumentConfig,
  OrderSide,
  OrderType,
  PlanType,
  TradeOrder,
  TradingAccount,
} from '../types/trading';
import { CandlestickChart } from './CandlestickChart';
import {
  ArrowLeft,
  ChevronDown,
  Gift,
  Plus,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';

interface TradingTerminalProps {
  accounts: TradingAccount[];
  activeAccount: TradingAccount | null;
  onSelectAccount: (accountId: string) => void;
  trades: TradeOrder[];
  onPlaceOrder: (params: {
    symbol: string;
    side: OrderSide;
    orderType: OrderType;
    lots: number;
    entryPrice: number;
    stopLoss: number;
    takeProfit: number;
  }) => Promise<{ ok: boolean; message: string }>;
  onCloseTrade: (trade: TradeOrder, closePrice: number, realizedPnl: number) => Promise<void>;
  onUpdateProtection: (tradeId: string, stopLoss: number, takeProfit: number) => Promise<void>;
  onCreateAccount: (planType: PlanType, size: number) => Promise<unknown>;
  onGoToRewards: () => void;
  onBackHome: () => void;
}

type Timeframe = '1m' | '5m' | '15m' | '1H' | '4H';
type BlotterTab = 'open' | 'pending' | 'history' | 'objectives';

function generateInitialCandles(inst: InstrumentConfig, count = 64): CandleBar[] {
  const bars: CandleBar[] = [];
  let price = inst.basePrice * (1 - 0.0025);
  const now = Date.now();
  for (let i = count; i > 0; i--) {
    const drift = (Math.random() - 0.485) * inst.volatility * 1.4;
    const open = price;
    const close = Math.max(inst.volatility * 2, open + drift);
    const wickUp = Math.random() * inst.volatility * 0.85;
    const wickDown = Math.random() * inst.volatility * 0.85;
    const high = Math.max(open, close) + wickUp;
    const low = Math.min(open, close) - wickDown;
    bars.push({
      time: now - i * 60_000,
      open,
      high,
      low,
      close,
      volume: Math.floor(120 + Math.random() * 880),
    });
    price = close;
  }
  return bars;
}

function calcPnl(trade: TradeOrder, bid: number, ask: number, inst: InstrumentConfig): number {
  const exit = trade.side === 'BUY' ? bid : ask;
  const diff = trade.side === 'BUY' ? exit - trade.entryPrice : trade.entryPrice - exit;
  if (inst.symbol === 'USD/JPY') {
    return (diff * trade.lots * 100000) / exit;
  }
  return diff * trade.lots * inst.contractSize;
}

export const TradingTerminal: React.FC<TradingTerminalProps> = ({
  accounts,
  activeAccount,
  onSelectAccount,
  trades,
  onPlaceOrder,
  onCloseTrade,
  onUpdateProtection,
  onCreateAccount,
  onGoToRewards,
  onBackHome,
}) => {
  const [selectedSymbol, setSelectedSymbol] = React.useState<string>('XAU/USD');
  const [timeframe, setTimeframe] = React.useState<Timeframe>('15m');
  const [blotterTab, setBlotterTab] = React.useState<BlotterTab>('open');
  const [orderType, setOrderType] = React.useState<OrderType>('MARKET');
  const [lots, setLots] = React.useState<string>('0.25');
  const [limitPrice, setLimitPrice] = React.useState<string>('');
  const [stopLossInput, setStopLossInput] = React.useState<string>('');
  const [takeProfitInput, setTakeProfitInput] = React.useState<string>('');
  const [orderNotice, setOrderNotice] = React.useState<string | null>(null);
  const [editingTradeId, setEditingTradeId] = React.useState<string | null>(null);
  const [editSl, setEditSl] = React.useState<string>('');
  const [editTp, setEditTp] = React.useState<string>('');

  // Initialize candles and live prices for every instrument
  const [marketMap, setMarketMap] = React.useState<
    Record<string, { candles: CandleBar[]; bid: number; prevClose: number }>
  >(() => {
    const init: Record<string, { candles: CandleBar[]; bid: number; prevClose: number }> = {};
    for (const inst of INSTRUMENTS) {
      const candles = generateInitialCandles(inst, 64);
      const last = candles[candles.length - 1];
      init[inst.symbol] = {
        candles,
        bid: last.close,
        prevClose: candles[0].open,
      };
    }
    return init;
  });

  // Live tick loop (smooth realistic price movement every 900ms)
  React.useEffect(() => {
    const timer = window.setInterval(() => {
      setMarketMap((prev) => {
        const next: typeof prev = {};
        for (const inst of INSTRUMENTS) {
          const entry = prev[inst.symbol];
          if (!entry) continue;
          const delta = (Math.random() - 0.495) * inst.volatility * 0.72;
          const nextBid = Math.max(inst.volatility * 2, entry.bid + delta);
          const candles = [...entry.candles];
          const last = { ...candles[candles.length - 1] };

          // Occasionally start a fresh bar or update live bar
          if (Math.random() < 0.14) {
            candles.push({
              time: Date.now(),
              open: last.close,
              high: Math.max(last.close, nextBid),
              low: Math.min(last.close, nextBid),
              close: nextBid,
              volume: Math.floor(80 + Math.random() * 400),
            });
            if (candles.length > 72) candles.shift();
          } else {
            last.close = nextBid;
            if (nextBid > last.high) last.high = nextBid;
            if (nextBid < last.low) last.low = nextBid;
            candles[candles.length - 1] = last;
          }

          next[inst.symbol] = {
            ...entry,
            candles,
            bid: nextBid,
          };
        }
        return next;
      });
    }, 900);

    return () => window.clearInterval(timer);
  }, []);

  const activeInst =
    INSTRUMENTS.find((i) => i.symbol === selectedSymbol) || INSTRUMENTS[0];
  const activeMarket = marketMap[activeInst.symbol];
  const currentBid = activeMarket?.bid ?? activeInst.basePrice;
  const currentAsk = currentBid + activeInst.spread;

  // Keep limit price primed when switching symbol
  React.useEffect(() => {
    setLimitPrice(currentBid.toFixed(activeInst.digits));
  }, [activeInst.symbol, activeInst.digits]);

  const openPositions = trades.filter((t) => t.status === 'open');
  const pendingOrders = trades.filter((t) => t.status === 'pending');
  const closedTrades = trades.filter((t) => t.status === 'closed');

  // Compute live floating PnL across all open positions
  const openWithPnl = openPositions.map((trade) => {
    const inst = INSTRUMENTS.find((i) => i.symbol === trade.symbol) || activeInst;
    const mkt = marketMap[trade.symbol];
    const bid = mkt?.bid ?? inst.basePrice;
    const ask = bid + inst.spread;
    const floatingPnl = calcPnl(trade, bid, ask, inst);
    const closePrice = trade.side === 'BUY' ? bid : ask;
    return { trade, inst, bid, ask, closePrice, floatingPnl };
  });

  const totalFloatingPnl = openWithPnl.reduce((acc, item) => acc + item.floatingPnl, 0);
  const currentBalance = activeAccount?.balance ?? 0;
  const currentEquity = Math.max(0, currentBalance + totalFloatingPnl);

  // Trigger SL / TP automatically if price reaches them
  const closingRef = React.useRef<Set<string>>(new Set());
  React.useEffect(() => {
    for (const item of openWithPnl) {
      const { trade, closePrice, floatingPnl } = item;
      if (closingRef.current.has(trade.tradeId)) continue;
      const hitSl =
        trade.stopLoss > 0 &&
        ((trade.side === 'BUY' && closePrice <= trade.stopLoss) ||
          (trade.side === 'SELL' && closePrice >= trade.stopLoss));
      const hitTp =
        trade.takeProfit > 0 &&
        ((trade.side === 'BUY' && closePrice >= trade.takeProfit) ||
          (trade.side === 'SELL' && closePrice <= trade.takeProfit));

      if (hitSl || hitTp) {
        closingRef.current.add(trade.tradeId);
        onCloseTrade(trade, closePrice, floatingPnl).finally(() => {
          closingRef.current.delete(trade.tradeId);
        });
      }
    }
  }, [openWithPnl, onCloseTrade]);

  const handleExecute = async (side: OrderSide) => {
    const parsedLots = Number(lots);
    if (!Number.isFinite(parsedLots) || parsedLots <= 0 || parsedLots > 100) {
      setOrderNotice('Enter a valid lot size between 0.01 and 100.');
      return;
    }

    const entryPrice =
      orderType === 'MARKET'
        ? side === 'BUY'
          ? currentAsk
          : currentBid
        : Number(limitPrice) || currentBid;

    const sl = Number(stopLossInput) || 0;
    const tp = Number(takeProfitInput) || 0;

    const res = await onPlaceOrder({
      symbol: activeInst.symbol,
      side,
      orderType,
      lots: Math.round(parsedLots * 100) / 100,
      entryPrice: Number(entryPrice.toFixed(activeInst.digits)),
      stopLoss: sl > 0 ? Number(sl.toFixed(activeInst.digits)) : 0,
      takeProfit: tp > 0 ? Number(tp.toFixed(activeInst.digits)) : 0,
    });

    setOrderNotice(res.message);
    if (res.ok) {
      setBlotterTab(orderType === 'MARKET' ? 'open' : 'pending');
    }
  };

  // Challenge progress math
  const initialBal = activeAccount?.initialBalance || 5000;
  const targetPct = activeAccount?.profitTargetPct || 0;
  const targetDollar = initialBal * (targetPct / 100);
  const netProfit = currentEquity - initialBal;
  const targetProgressPct =
    targetDollar > 0 ? Math.max(0, Math.min(100, (netProfit / targetDollar) * 100)) : 100;
  const maxLossDollar = initialBal * ((activeAccount?.maxTotalLossPct || 8) / 100);
  const drawdownUsed = Math.max(0, initialBal - currentEquity);
  const drawdownUsedPct = Math.min(100, (drawdownUsed / maxLossDollar) * 100);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#070A11] text-slate-100 flex flex-col">
      {/* Terminal Top Account & Metrics Bar */}
      <div className="border-b border-slate-800 bg-[#0B0F19] px-4 py-3">
        <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-4">
          {/* Left: Back + Account Switcher */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 border border-slate-700 rounded-lg hover:text-white hover:border-slate-500 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Overview</span>
            </button>

            <div className="relative">
              <select
                value={activeAccount?.accountId || ''}
                onChange={(e) => onSelectAccount(e.target.value)}
                aria-label="Select Trading Account"
                className="appearance-none bg-[#070A11] border border-slate-700 rounded-lg pl-3.5 pr-9 py-1.5 text-xs font-semibold text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
              >
                {accounts.length === 0 ? (
                  <option value="">No Accounts Active</option>
                ) : (
                  accounts.map((acc) => (
                    <option key={acc.accountId} value={acc.accountId}>
                      {acc.label} · {acc.phase} (${acc.balance.toLocaleString()})
                    </option>
                  ))
                )}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
            </div>

            {activeAccount && (
              <span
                className={`text-xs font-medium px-2 py-1 rounded ${
                  activeAccount.status === 'breached'
                    ? 'bg-rose-500/15 text-rose-400'
                    : activeAccount.status === 'funded'
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : 'bg-amber-500/15 text-amber-300'
                }`}
              >
                {activeAccount.phase}
              </span>
            )}
          </div>

          {/* Right: Live Equity / Balance / Floating PnL / Quick Actions */}
          <div className="flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-5 text-xs font-mono tabular-nums">
              <div>
                <span className="block text-[10px] font-sans text-slate-400">Balance</span>
                <span className="text-sm font-semibold text-white">
                  ${currentBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div>
                <span className="block text-[10px] font-sans text-slate-400">Equity</span>
                <span className="text-sm font-semibold text-white">
                  ${currentEquity.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div>
                <span className="block text-[10px] font-sans text-slate-400">Floating P&L</span>
                <span
                  className={`text-sm font-semibold ${
                    totalFloatingPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {totalFloatingPnl >= 0 ? '+' : ''}
                  ${totalFloatingPnl.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onGoToRewards}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg hover:bg-amber-500/20 transition-colors cursor-pointer"
              >
                <Gift className="w-3.5 h-3.5" />
                <span>Claim Free $5K</span>
              </button>
              <button
                type="button"
                onClick={() => onCreateAccount('2-Step Standard', 5000)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-200 border border-slate-700 rounded-lg hover:border-slate-500 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New $5K Demo</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main 3-Column Terminal Workspace */}
      <div className="flex-1 max-w-[1600px] w-full mx-auto grid lg:grid-cols-12 border-x border-slate-800/70">
        {/* Left: Market Watchlist */}
        <aside className="lg:col-span-3 xl:col-span-2 border-b lg:border-b-0 lg:border-r border-slate-800 bg-[#0A0E17] flex flex-col">
          <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
            <h2 className="text-xs font-semibold text-slate-300">Market Watch</h2>
            <span className="text-[11px] font-mono text-slate-500">Live Feed</span>
          </div>
          <div className="divide-y divide-slate-800/60 overflow-y-auto max-h-[260px] lg:max-h-none">
            {INSTRUMENTS.map((inst) => {
              const mkt = marketMap[inst.symbol];
              const bid = mkt?.bid ?? inst.basePrice;
              const prev = mkt?.prevClose ?? inst.basePrice;
              const pct = ((bid - prev) / prev) * 100;
              const isSelected = inst.symbol === activeInst.symbol;

              return (
                <button
                  key={inst.symbol}
                  type="button"
                  onClick={() => setSelectedSymbol(inst.symbol)}
                  className={`w-full px-4 py-3 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    isSelected ? 'bg-emerald-500/10' : 'hover:bg-slate-900/60'
                  }`}
                >
                  <div>
                    <p className="text-xs font-semibold text-white">{inst.symbol}</p>
                    <p className="text-[11px] text-slate-400">{inst.category}</p>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <p className="text-xs font-semibold text-white">
                      {bid.toFixed(inst.digits)}
                    </p>
                    <p
                      className={`text-[11px] ${
                        pct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {pct >= 0 ? '+' : ''}
                      {pct.toFixed(2)}%
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Center: Chart + Bottom Blotter */}
        <div className="lg:col-span-6 xl:col-span-7 flex flex-col border-b lg:border-b-0 lg:border-r border-slate-800">
          {/* Chart Header Controls */}
          <div className="px-4 py-2.5 border-b border-slate-800 bg-[#0B0F19] flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-sm font-display font-bold text-white">
                {activeInst.symbol}
              </span>
              <span className="text-xs text-slate-400 ml-2">{activeInst.name}</span>
            </div>

            <div className="flex items-center gap-1 bg-[#070A11] p-1 rounded-lg border border-slate-800">
              {(['1m', '5m', '15m', '1H', '4H'] as Timeframe[]).map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => setTimeframe(tf)}
                  className={`px-2.5 py-1 text-[11px] font-mono rounded transition-colors cursor-pointer ${
                    timeframe === tf
                      ? 'bg-emerald-500 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tf}
                </button>
              ))}
            </div>
          </div>

          {/* Candlestick Viewport */}
          <div className="h-[360px] sm:h-[420px] border-b border-slate-800">
            <CandlestickChart
              instrument={activeInst}
              candles={activeMarket?.candles || []}
              currentBid={currentBid}
              currentAsk={currentAsk}
              openPositions={openPositions.filter((t) => t.symbol === activeInst.symbol)}
            />
          </div>

          {/* Bottom Blotter Tabs */}
          <div className="flex-1 flex flex-col bg-[#090D16]">
            <div className="px-4 border-b border-slate-800 flex items-center gap-6 overflow-x-auto">
              {(
                [
                  { id: 'open', label: `Open Positions (${openPositions.length})` },
                  { id: 'pending', label: `Pending Orders (${pendingOrders.length})` },
                  { id: 'history', label: `Trade History (${closedTrades.length})` },
                  { id: 'objectives', label: 'Challenge Rules' },
                ] as { id: BlotterTab; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setBlotterTab(tab.id)}
                  className={`py-3 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    blotterTab === tab.id
                      ? 'border-emerald-500 text-emerald-400'
                      : 'border-transparent text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="p-4 flex-1 overflow-x-auto">
              {blotterTab === 'open' && (
                <>
                  {openWithPnl.length === 0 ? (
                    <div className="py-10 text-center text-xs text-slate-400">
                      No open positions on {activeAccount?.label || 'this account'}. Place a Market order on the right ticket to begin trading.
                    </div>
                  ) : (
                    <table className="w-full text-xs text-left">
                      <thead className="text-slate-400 border-b border-slate-800">
                        <tr>
                          <th className="py-2 pr-3 font-medium">Symbol</th>
                          <th className="py-2 pr-3 font-medium">Side</th>
                          <th className="py-2 pr-3 font-medium text-right">Lots</th>
                          <th className="py-2 pr-3 font-medium text-right">Entry</th>
                          <th className="py-2 pr-3 font-medium text-right">Current</th>
                          <th className="py-2 pr-3 font-medium text-right">SL / TP</th>
                          <th className="py-2 pr-3 font-medium text-right">P&L</th>
                          <th className="py-2 font-medium text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 font-mono tabular-nums">
                        {openWithPnl.map(({ trade, inst, closePrice, floatingPnl }) => {
                          const isEditing = editingTradeId === trade.tradeId;
                          return (
                            <tr key={trade.tradeId} className="hover:bg-slate-900/40">
                              <td className="py-2.5 pr-3 font-sans font-semibold text-white">
                                {trade.symbol}
                              </td>
                              <td
                                className={`py-2.5 pr-3 font-semibold ${
                                  trade.side === 'BUY' ? 'text-emerald-400' : 'text-rose-400'
                                }`}
                              >
                                {trade.side}
                              </td>
                              <td className="py-2.5 pr-3 text-right text-slate-200">
                                {trade.lots.toFixed(2)}
                              </td>
                              <td className="py-2.5 pr-3 text-right text-slate-300">
                                {trade.entryPrice.toFixed(inst.digits)}
                              </td>
                              <td className="py-2.5 pr-3 text-right text-white">
                                {closePrice.toFixed(inst.digits)}
                              </td>
                              <td className="py-2.5 pr-3 text-right">
                                {isEditing ? (
                                  <div className="inline-flex items-center gap-1">
                                    <input
                                      type="number"
                                      step="any"
                                      value={editSl}
                                      onChange={(e) => setEditSl(e.target.value)}
                                      placeholder="SL"
                                      className="w-16 px-1.5 py-0.5 text-[11px] bg-[#070A11] border border-slate-700 rounded text-white"
                                    />
                                    <input
                                      type="number"
                                      step="any"
                                      value={editTp}
                                      onChange={(e) => setEditTp(e.target.value)}
                                      placeholder="TP"
                                      className="w-16 px-1.5 py-0.5 text-[11px] bg-[#070A11] border border-slate-700 rounded text-white"
                                    />
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        await onUpdateProtection(
                                          trade.tradeId,
                                          Number(editSl) || 0,
                                          Number(editTp) || 0
                                        );
                                        setEditingTradeId(null);
                                      }}
                                      className="px-2 py-0.5 text-[10px] bg-emerald-500 text-slate-950 rounded font-sans font-semibold cursor-pointer"
                                    >
                                      Save
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingTradeId(trade.tradeId);
                                      setEditSl(trade.stopLoss ? String(trade.stopLoss) : '');
                                      setEditTp(trade.takeProfit ? String(trade.takeProfit) : '');
                                    }}
                                    className="text-slate-400 hover:text-white underline underline-offset-2 cursor-pointer"
                                  >
                                    {trade.stopLoss || '—'} / {trade.takeProfit || '—'}
                                  </button>
                                )}
                              </td>
                              <td
                                className={`py-2.5 pr-3 text-right font-semibold ${
                                  floatingPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                                }`}
                              >
                                {floatingPnl >= 0 ? '+' : ''}
                                ${floatingPnl.toFixed(2)}
                              </td>
                              <td className="py-2.5 text-right">
                                <button
                                  type="button"
                                  onClick={() => onCloseTrade(trade, closePrice, floatingPnl)}
                                  className="px-2.5 py-1 text-[11px] font-sans font-medium bg-slate-800 hover:bg-rose-500 hover:text-white text-slate-200 rounded transition-colors cursor-pointer"
                                >
                                  Close
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </>
              )}

              {blotterTab === 'pending' && (
                <>
                  {pendingOrders.length === 0 ? (
                    <div className="py-10 text-center text-xs text-slate-400">
                      No pending limit orders. Switch Order Type to Limit in the execution panel to place one.
                    </div>
                  ) : (
                    <table className="w-full text-xs text-left">
                      <thead className="text-slate-400 border-b border-slate-800">
                        <tr>
                          <th className="py-2 pr-3 font-medium">Symbol</th>
                          <th className="py-2 pr-3 font-medium">Side</th>
                          <th className="py-2 pr-3 font-medium text-right">Lots</th>
                          <th className="py-2 pr-3 font-medium text-right">Limit Price</th>
                          <th className="py-2 font-medium text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 font-mono tabular-nums">
                        {pendingOrders.map((trade) => (
                          <tr key={trade.tradeId}>
                            <td className="py-2.5 pr-3 font-sans font-semibold text-white">
                              {trade.symbol}
                            </td>
                            <td className="py-2.5 pr-3 text-amber-300">{trade.side} LIMIT</td>
                            <td className="py-2.5 pr-3 text-right">{trade.lots.toFixed(2)}</td>
                            <td className="py-2.5 pr-3 text-right">{trade.entryPrice}</td>
                            <td className="py-2.5 text-right">
                              <button
                                type="button"
                                onClick={() => onCloseTrade(trade, trade.entryPrice, 0)}
                                className="px-2.5 py-1 text-[11px] font-sans bg-slate-800 hover:bg-rose-500 text-slate-200 rounded cursor-pointer"
                              >
                                Cancel
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </>
              )}

              {blotterTab === 'history' && (
                <>
                  {closedTrades.length === 0 ? (
                    <div className="py-10 text-center text-xs text-slate-400">
                      Closed positions and realized P&L will appear here once you close a trade.
                    </div>
                  ) : (
                    <table className="w-full text-xs text-left">
                      <thead className="text-slate-400 border-b border-slate-800">
                        <tr>
                          <th className="py-2 pr-3 font-medium">Symbol</th>
                          <th className="py-2 pr-3 font-medium">Side</th>
                          <th className="py-2 pr-3 font-medium text-right">Lots</th>
                          <th className="py-2 pr-3 font-medium text-right">Entry</th>
                          <th className="py-2 pr-3 font-medium text-right">Close</th>
                          <th className="py-2 font-medium text-right">Realized P&L</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 font-mono tabular-nums">
                        {closedTrades.map((trade) => (
                          <tr key={trade.tradeId}>
                            <td className="py-2.5 pr-3 font-sans font-semibold text-white">
                              {trade.symbol}
                            </td>
                            <td
                              className={`py-2.5 pr-3 ${
                                trade.side === 'BUY' ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              {trade.side}
                            </td>
                            <td className="py-2.5 pr-3 text-right">{trade.lots.toFixed(2)}</td>
                            <td className="py-2.5 pr-3 text-right text-slate-300">
                              {trade.entryPrice}
                            </td>
                            <td className="py-2.5 pr-3 text-right text-slate-300">
                              {trade.closePrice}
                            </td>
                            <td
                              className={`py-2.5 text-right font-semibold ${
                                trade.pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              {trade.pnl >= 0 ? '+' : ''}${trade.pnl.toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </>
              )}

              {blotterTab === 'objectives' && activeAccount && (
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-lg bg-[#0C101B] border border-slate-800 space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400">
                        {activeAccount.phase} Profit Target ({activeAccount.profitTargetPct}%)
                      </span>
                      <span className="font-mono text-emerald-400 tabular-nums">
                        ${Math.max(0, netProfit).toFixed(2)} / ${targetDollar.toFixed(2)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 transition-all"
                        style={{ width: `${targetProgressPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="p-4 rounded-lg bg-[#0C101B] border border-slate-800 space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400">
                        Max Drawdown Limit ({activeAccount.maxTotalLossPct}%)
                      </span>
                      <span className="font-mono text-rose-400 tabular-nums">
                        ${drawdownUsed.toFixed(2)} / ${maxLossDollar.toFixed(2)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-rose-500 transition-all"
                        style={{ width: `${drawdownUsedPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Order Execution Ticket */}
        <aside className="lg:col-span-3 bg-[#0A0E17] p-5 flex flex-col justify-between space-y-6">
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-display font-bold text-white">Order Ticket</h2>
              <span className="text-xs font-mono text-slate-400">{activeInst.symbol}</span>
            </div>

            {/* Market / Limit Switch */}
            <div className="grid grid-cols-2 p-1 rounded-lg bg-[#070A11] border border-slate-800">
              {(['MARKET', 'LIMIT'] as OrderType[]).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setOrderType(type)}
                  className={`py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                    orderType === type
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {type === 'MARKET' ? 'Market Execution' : 'Limit Order'}
                </button>
              ))}
            </div>

            {/* Live Bid / Ask Buttons */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleExecute('SELL')}
                className="p-3 rounded-lg bg-rose-500/12 border border-rose-500/40 hover:bg-rose-500/22 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between text-[11px] font-semibold text-rose-400">
                  <span>SELL</span>
                  <TrendingDown className="w-3.5 h-3.5" />
                </div>
                <p className="text-lg font-mono font-bold text-white tabular-nums mt-1">
                  {currentBid.toFixed(activeInst.digits)}
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleExecute('BUY')}
                className="p-3 rounded-lg bg-emerald-500/12 border border-emerald-500/40 hover:bg-emerald-500/22 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-400">
                  <span>BUY</span>
                  <TrendingUp className="w-3.5 h-3.5" />
                </div>
                <p className="text-lg font-mono font-bold text-white tabular-nums mt-1">
                  {currentAsk.toFixed(activeInst.digits)}
                </p>
              </button>
            </div>

            {/* Lot Size Controls */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="lot-size" className="text-slate-400">
                  Volume (Lots)
                </label>
                <span className="font-mono text-slate-400">0.01 – 100.0</span>
              </div>
              <input
                id="lot-size"
                type="number"
                step="0.01"
                min="0.01"
                max="100"
                value={lots}
                onChange={(e) => setLots(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-[#070A11] border border-slate-700 rounded-lg text-white focus:outline-none focus:border-emerald-500"
              />
              <div className="grid grid-cols-5 gap-1.5">
                {['0.05', '0.10', '0.25', '0.50', '1.00'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setLots(preset)}
                    className={`py-1 text-[11px] font-mono rounded border transition-colors cursor-pointer ${
                      lots === preset
                        ? 'bg-emerald-500/15 border-emerald-500 text-emerald-300'
                        : 'bg-[#070A11] border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            {orderType === 'LIMIT' && (
              <div className="space-y-1.5">
                <label htmlFor="limit-price" className="block text-xs text-slate-400">
                  Limit Entry Price
                </label>
                <input
                  id="limit-price"
                  type="number"
                  step="any"
                  value={limitPrice}
                  onChange={(e) => setLimitPrice(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-[#070A11] border border-slate-700 rounded-lg text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            )}

            {/* SL / TP Inputs */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="sl-input" className="block text-xs text-slate-400">
                  Stop Loss
                </label>
                <input
                  id="sl-input"
                  type="number"
                  step="any"
                  placeholder="Optional"
                  value={stopLossInput}
                  onChange={(e) => setStopLossInput(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono bg-[#070A11] border border-slate-700 rounded-lg text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="tp-input" className="block text-xs text-slate-400">
                  Take Profit
                </label>
                <input
                  id="tp-input"
                  type="number"
                  step="any"
                  placeholder="Optional"
                  value={takeProfitInput}
                  onChange={(e) => setTakeProfitInput(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono bg-[#070A11] border border-slate-700 rounded-lg text-white placeholder:text-slate-600 focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => handleExecute('SELL')}
                className="py-2.5 text-xs font-semibold bg-rose-500 text-white rounded-lg hover:bg-rose-400 transition-colors cursor-pointer"
              >
                Place Sell
              </button>
              <button
                type="button"
                onClick={() => handleExecute('BUY')}
                className="py-2.5 text-xs font-semibold bg-emerald-500 text-slate-950 rounded-lg hover:bg-emerald-400 transition-colors cursor-pointer"
              >
                Place Buy
              </button>
            </div>

            {orderNotice && (
              <p className="text-xs text-emerald-400 leading-relaxed">{orderNotice}</p>
            )}
          </div>

          {/* Account Rule Summary Footer inside Order Ticket */}
          {activeAccount && (
            <div className="pt-4 border-t border-slate-800 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Target</span>
                <span className="font-mono text-white tabular-nums">
                  {activeAccount.profitTargetPct > 0
                    ? `${activeAccount.profitTargetPct}% ($${targetDollar.toLocaleString()})`
                    : 'Funded'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Max Drawdown</span>
                <span className="font-mono text-rose-400 tabular-nums">
                  ${maxLossDollar.toLocaleString()} ({activeAccount.maxTotalLossPct}%)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Profit Split</span>
                <span className="font-mono text-emerald-400 tabular-nums">
                  {activeAccount.profitSplitPct}%
                </span>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
