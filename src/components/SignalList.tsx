import type { SignalEvent } from "../../shared/market";
import { scoreTone } from "@/utils/format";
import { cn } from "@/lib/utils";

const signalTagMap: Record<SignalEvent["signal"], string> = {
  volume_spike: "量能",
  iceberg_suspected: "冰山",
  bid_sweep: "扫货",
  ask_sweep: "砸盘",
  market_maker_long_bias: "做市偏多",
  market_maker_short_bias: "做市偏空",
};

export function SignalList({ signals }: { signals: SignalEvent[] }) {
  return (
    <div className="rounded-[28px] border border-white/10 bg-white/[0.04] p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <div className="text-[11px] uppercase tracking-[0.24em] text-zinc-500">实时异常推送</div>
          <h3 className="mt-2 text-lg font-medium text-white">信号流与行为识别</h3>
        </div>
      </div>

      <div className="max-h-[440px] space-y-3 overflow-y-auto pr-1">
        {signals.length === 0 && (
          <div className="rounded-2xl border border-dashed border-white/10 px-4 py-6 text-sm text-zinc-500">
            等待异常信号出现，当前市场结构较为平稳。
          </div>
        )}

        {signals.map((signal) => (
          <div key={signal.id} className="rounded-2xl border border-white/8 bg-black/20 p-4">
            <div className="flex items-center justify-between gap-4">
              <div className="inline-flex items-center gap-2">
                <span className="rounded-full border border-white/10 bg-white/5 px-2 py-1 text-[10px] uppercase tracking-[0.2em] text-zinc-400">
                  {signalTagMap[signal.signal]}
                </span>
                <span className={cn("text-sm font-medium", scoreTone(signal.score))}>
                  {signal.summary}
                </span>
              </div>
              <span className="text-xs text-zinc-500">{new Date(signal.ts).toLocaleTimeString("zh-CN")}</span>
            </div>
            <div className="mt-3 space-y-1 text-sm text-zinc-400">
              {signal.details.map((detail) => (
                <div key={detail}>{detail}</div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
