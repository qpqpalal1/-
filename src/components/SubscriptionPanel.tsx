import { useMemo, useState } from "react";
import { SYMBOLS } from "../../shared/market";
import { cn } from "@/lib/utils";

const signals = [
  { key: "volume_spike", label: "量能放大" },
  { key: "iceberg", label: "疑似冰山" },
  { key: "sweep", label: "扫货/砸盘" },
  { key: "market_maker_bias", label: "做市偏向" },
  { key: "recommendation", label: "综合建议" },
] as const;

export function SubscriptionPanel() {
  const [selectedSymbols, setSelectedSymbols] = useState<string[]>([...SYMBOLS]);
  const [selectedSignals, setSelectedSignals] = useState<string[]>(signals.map((item) => item.key));
  const [minConfidence, setMinConfidence] = useState(55);
  const [status, setStatus] = useState("尚未保存");

  const payload = useMemo(
    () => ({
      symbols: selectedSymbols,
      enabledSignals: selectedSignals,
      minConfidence,
    }),
    [minConfidence, selectedSignals, selectedSymbols],
  );

  async function submitConfig() {
    const response = await fetch("/api/subscription", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (response.ok) {
      setStatus("已保存到当前会话");
      return;
    }
    setStatus("保存失败");
  }

  function toggleValue(list: string[], value: string) {
    return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
  }

  return (
    <div className="rounded-[28px] border border-white/10 bg-white/[0.04] p-6">
      <div className="text-[11px] uppercase tracking-[0.24em] text-zinc-500">推送订阅</div>
      <h3 className="mt-2 text-lg font-medium text-white">按置信度过滤消息</h3>

      <div className="mt-6 space-y-5">
        <div>
          <div className="mb-3 text-sm text-zinc-400">币种选择</div>
          <div className="flex flex-wrap gap-3">
            {SYMBOLS.map((symbol) => {
              const active = selectedSymbols.includes(symbol);
              return (
                <button
                  key={symbol}
                  type="button"
                  onClick={() => setSelectedSymbols((current) => toggleValue(current, symbol))}
                  className={cn(
                    "rounded-full border px-4 py-2 text-sm transition",
                    active
                      ? "border-cyan-400/40 bg-cyan-400/10 text-cyan-100"
                      : "border-white/10 bg-black/20 text-zinc-400",
                  )}
                >
                  {symbol.replace("USDT", "")}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="mb-3 text-sm text-zinc-400">信号种类</div>
          <div className="flex flex-wrap gap-3">
            {signals.map((signal) => {
              const active = selectedSignals.includes(signal.key);
              return (
                <button
                  key={signal.key}
                  type="button"
                  onClick={() => setSelectedSignals((current) => toggleValue(current, signal.key))}
                  className={cn(
                    "rounded-full border px-4 py-2 text-sm transition",
                    active
                      ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-100"
                      : "border-white/10 bg-black/20 text-zinc-400",
                  )}
                >
                  {signal.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="mb-3 flex items-center justify-between text-sm text-zinc-400">
            <span>最小置信度</span>
            <span>{minConfidence}</span>
          </div>
          <input
            type="range"
            min={20}
            max={95}
            step={1}
            value={minConfidence}
            onChange={(event) => setMinConfidence(Number(event.target.value))}
            className="w-full accent-cyan-400"
          />
        </div>

        <div className="rounded-3xl border border-white/10 bg-black/20 p-4 text-sm text-zinc-400">
          <div className="font-medium text-zinc-200">当前配置预览</div>
          <pre className="mt-3 overflow-auto text-xs leading-6 text-cyan-100">
            {JSON.stringify(payload, null, 2)}
          </pre>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div className="text-sm text-zinc-500">{status}</div>
          <button
            type="button"
            onClick={() => void submitConfig()}
            className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-5 py-2 text-sm text-cyan-100 transition hover:bg-cyan-400/20"
          >
            保存订阅配置
          </button>
        </div>
      </div>
    </div>
  );
}
