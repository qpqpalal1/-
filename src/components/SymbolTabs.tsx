import { SYMBOLS, type SymbolKey } from "../../shared/market";
import { useMarketStore } from "@/store/useMarketStore";
import { cn } from "@/lib/utils";

export function SymbolTabs() {
  const selectedSymbol = useMarketStore((state) => state.selectedSymbol);
  const setSelectedSymbol = useMarketStore((state) => state.setSelectedSymbol);
  const dashboard = useMarketStore((state) => state.dashboard);

  return (
    <div className="flex flex-wrap gap-3">
      {SYMBOLS.map((symbol) => {
        const snapshot = dashboard[symbol]?.snapshot;
        const active = selectedSymbol === symbol;
        const positive = (snapshot?.change24h ?? 0) >= 0;

        return (
          <button
            key={symbol}
            type="button"
            onClick={() => setSelectedSymbol(symbol as SymbolKey)}
            className={cn(
              "min-w-[140px] rounded-2xl border px-4 py-3 text-left transition",
              active
                ? "border-cyan-400/60 bg-cyan-400/12 shadow-[0_0_25px_rgba(34,211,238,0.08)]"
                : "border-white/10 bg-white/[0.04] hover:border-white/20 hover:bg-white/[0.06]",
            )}
          >
            <div className="text-xs uppercase tracking-[0.24em] text-zinc-500">{symbol.replace("USDT", "")}</div>
            <div className="mt-2 font-['Chakra_Petch'] text-lg text-white">
              {snapshot ? snapshot.price.toLocaleString("zh-CN") : "--"}
            </div>
            <div className={cn("mt-1 text-xs", positive ? "text-emerald-300" : "text-rose-300")}>
              {snapshot ? `${positive ? "+" : ""}${snapshot.change24h.toFixed(2)}%` : "等待数据"}
            </div>
          </button>
        );
      })}
    </div>
  );
}
