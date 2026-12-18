import React from 'react';
import { CandleBar, InstrumentConfig, TradeOrder } from '../types/trading';

interface CandlestickChartProps {
  instrument: InstrumentConfig;
  candles: CandleBar[];
  currentBid: number;
  currentAsk: number;
  openPositions: TradeOrder[];
}

export const CandlestickChart: React.FC<CandlestickChartProps> = ({
  instrument,
  candles,
  currentBid,
  openPositions,
}) => {
  const [hoverIdx, setHoverIdx] = React.useState<number | null>(null);

  const width = 920;
  const height = 400;
  const padTop = 20;
  const padBottom = 28;
  const padLeft = 14;
  const padRight = 84;

  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const { minPrice, maxPrice } = React.useMemo(() => {
    if (candles.length === 0) {
      return { minPrice: instrument.basePrice * 0.99, maxPrice: instrument.basePrice * 1.01 };
    }
    let min = Infinity;
    let max = -Infinity;
    for (const c of candles) {
      if (c.low < min) min = c.low;
      if (c.high > max) max = c.high;
    }
    for (const pos of openPositions) {
      if (pos.entryPrice < min) min = pos.entryPrice;
      if (pos.entryPrice > max) max = pos.entryPrice;
      if (pos.stopLoss > 0 && pos.stopLoss < min) min = pos.stopLoss;
      if (pos.takeProfit > 0 && pos.takeProfit > max) max = pos.takeProfit;
    }
    const span = Math.max(max - min, instrument.volatility * 2);
    return {
      minPrice: min - span * 0.08,
      maxPrice: max + span * 0.08,
    };
  }, [candles, instrument, openPositions]);

  const priceToY = (price: number) => {
    const ratio = (price - minPrice) / (maxPrice - minPrice || 1);
    return padTop + plotH - ratio * plotH;
  };

  const count = candles.length || 1;
  const stepX = plotW / count;
  const bodyW = Math.max(3, Math.min(11, stepX * 0.62));

  const gridLevels = 5;
  const gridPrices = Array.from({ length: gridLevels + 1 }, (_, i) => {
    return minPrice + ((maxPrice - minPrice) * i) / gridLevels;
  });

  const hovered = hoverIdx !== null && candles[hoverIdx] ? candles[hoverIdx] : candles[candles.length - 1];
  const currentY = Math.min(height - padBottom, Math.max(padTop, priceToY(currentBid)));

  return (
    <div className="relative w-full h-full bg-[#070A11] select-none flex flex-col">
      {/* Top OHLC Live Readout Bar */}
      <div className="px-4 py-2 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-4 font-mono tabular-nums">
          <span className="font-semibold text-white">{instrument.symbol}</span>
          {hovered && (
            <div className="flex items-center gap-3 text-[11px] text-slate-400">
              <span>
                O <strong className="text-slate-200">{hovered.open.toFixed(instrument.digits)}</strong>
              </span>
              <span>
                H <strong className="text-slate-200">{hovered.high.toFixed(instrument.digits)}</strong>
              </span>
              <span>
                L <strong className="text-slate-200">{hovered.low.toFixed(instrument.digits)}</strong>
              </span>
              <span>
                C{' '}
                <strong
                  className={
                    hovered.close >= hovered.open ? 'text-emerald-400' : 'text-rose-400'
                  }
                >
                  {hovered.close.toFixed(instrument.digits)}
                </strong>
              </span>
            </div>
          )}
        </div>
        <span className="text-[11px] font-mono text-slate-400 tabular-nums">
          Spread {(instrument.spread).toFixed(instrument.digits)}
        </span>
      </div>

      {/* SVG Candlestick Canvas */}
      <div className="relative flex-1 min-h-[320px]">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          className="w-full h-full block"
          onMouseLeave={() => setHoverIdx(null)}
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const relX = ((e.clientX - rect.left) / rect.width) * width;
            const idx = Math.floor((relX - padLeft) / stepX);
            if (idx >= 0 && idx < candles.length) {
              setHoverIdx(idx);
            } else {
              setHoverIdx(null);
            }
          }}
        >
          {/* Horizontal Price Grid */}
          {gridPrices.map((p, idx) => {
            const y = priceToY(p);
            return (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#1E293B"
                  strokeOpacity="0.45"
                  strokeWidth="1"
                />
                <text
                  x={width - padRight + 8}
                  y={y + 4}
                  fill="#64748B"
                  fontSize="11"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {p.toFixed(instrument.digits)}
                </text>
              </g>
            );
          })}

          {/* Open Position Entry / SL / TP Lines */}
          {openPositions.map((pos) => {
            const entryY = priceToY(pos.entryPrice);
            const slY = pos.stopLoss > 0 ? priceToY(pos.stopLoss) : null;
            const tpY = pos.takeProfit > 0 ? priceToY(pos.takeProfit) : null;
            return (
              <g key={pos.tradeId}>
                <line
                  x1={padLeft}
                  y1={entryY}
                  x2={width - padRight}
                  y2={entryY}
                  stroke={pos.side === 'BUY' ? '#10B981' : '#F43F5E'}
                  strokeDasharray="4 4"
                  strokeWidth="1.2"
                />
                <text
                  x={padLeft + 6}
                  y={entryY - 4}
                  fill={pos.side === 'BUY' ? '#34D399' : '#FB7185'}
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {pos.side} {pos.lots} @ {pos.entryPrice.toFixed(instrument.digits)}
                </text>
                {slY !== null && slY >= padTop && slY <= height - padBottom && (
                  <line
                    x1={padLeft}
                    y1={slY}
                    x2={width - padRight}
                    y2={slY}
                    stroke="#F59E0B"
                    strokeDasharray="2 3"
                    strokeWidth="1"
                  />
                )}
                {tpY !== null && tpY >= padTop && tpY <= height - padBottom && (
                  <line
                    x1={padLeft}
                    y1={tpY}
                    x2={width - padRight}
                    y2={tpY}
                    stroke="#38BDF8"
                    strokeDasharray="2 3"
                    strokeWidth="1"
                  />
                )}
              </g>
            );
          })}

          {/* Candlesticks */}
          {candles.map((bar, idx) => {
            const cx = padLeft + idx * stepX + stepX / 2;
            const openY = priceToY(bar.open);
            const closeY = priceToY(bar.close);
            const highY = priceToY(bar.high);
            const lowY = priceToY(bar.low);
            const bull = bar.close >= bar.open;
            const color = bull ? '#10B981' : '#F43F5E';
            const bodyTop = Math.min(openY, closeY);
            const bodyHeight = Math.max(1.5, Math.abs(closeY - openY));

            return (
              <g key={bar.time}>
                <line
                  x1={cx}
                  y1={highY}
                  x2={cx}
                  y2={lowY}
                  stroke={color}
                  strokeWidth="1.2"
                />
                <rect
                  x={cx - bodyW / 2}
                  y={bodyTop}
                  width={bodyW}
                  height={bodyHeight}
                  fill={color}
                  rx="1"
                />
              </g>
            );
          })}

          {/* Hover Vertical Crosshair */}
          {hoverIdx !== null && (
            <line
              x1={padLeft + hoverIdx * stepX + stepX / 2}
              y1={padTop}
              x2={padLeft + hoverIdx * stepX + stepX / 2}
              y2={height - padBottom}
              stroke="#475569"
              strokeDasharray="3 3"
              strokeWidth="1"
            />
          )}

          {/* Current Live Bid Price Line + Tag */}
          <line
            x1={padLeft}
            y1={currentY}
            x2={width - padRight}
            y2={currentY}
            stroke="#10B981"
            strokeWidth="1.2"
            strokeDasharray="3 2"
          />
          <rect
            x={width - padRight + 2}
            y={currentY - 10}
            width={padRight - 6}
            height={20}
            rx="4"
            fill="#10B981"
          />
          <text
            x={width - padRight + 8}
            y={currentY + 4}
            fill="#020617"
            fontSize="11"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
          >
            {currentBid.toFixed(instrument.digits)}
          </text>
        </svg>
      </div>
    </div>
  );
};
