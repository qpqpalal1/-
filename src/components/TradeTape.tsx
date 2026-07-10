import type { TradeTick } from "../../shared/market";
import { formatPrice, formatTime } from "@/utils/format";

export function TradeTape({ trades }: { trades: TradeTick[] }) {
  return (
    <div className="rounded-[28px] border border-white/10 bg-white/[0.04] p-5">
      <div className="mb-4">
        <div className="text-[11px] uppercase tracking-[0.24em] text-zinc-500">逐笔成交</div>
        <h3 className="mt-2 text-lg font-medium text-white">Trade Tape</h3>
      </div>

      <div className="grid grid-cols-[1.1fr_1fr_0.9fr_0.8fr] gap-3 border-b border-white/10 pb-3 text-[11px] uppercase tracking-[0.2em] text-zinc-500">
        <div>时间</div>
        <div>价格</div>
        <div>数量</div>
        <div>方向</div>
      </div>

      <div className="max-h-[520px] space-y-2 overflow-y-auto pt-3">
        {trades.map((trade) => (
          <div
            key={`${trade.ts}-${trade.price}-${trade.quantity}`}
            className="grid grid-cols-[1.1fr_1fr_0.9fr_0.8fr] gap-3 rounded-2xl border border-white/6 bg-black/20 px-3 py-3 text-sm text-zinc-300"
          >
            <div>{formatTime(trade.ts)}</div>
            <div>{formatPrice(trade.price)}</div>
            <div>{trade.quantity.toFixed(3)}</div>
            <div className={trade.side === "buy" ? "text-emerald-300" : "text-rose-300"}>
              {trade.side === "buy" ? "主动买" : "主动卖"}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
