import type { RecommendationSnapshot, SymbolSnapshot } from "../../shared/market";
import { cn } from "@/lib/utils";

export function RecommendationPanel({
  snapshot,
  recommendation,
}: {
  snapshot: SymbolSnapshot;
  recommendation: RecommendationSnapshot;
}) {
  return (
    <div className="rounded-[28px] border border-white/10 bg-white/[0.04] p-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="text-[11px] uppercase tracking-[0.24em] text-zinc-500">策略建议</div>
          <h3 className="mt-2 text-lg font-medium text-white">多因子建议引擎</h3>
        </div>
        <div
          className={cn(
            "rounded-full border px-4 py-2 text-sm font-medium",
            recommendation.bias === "偏多" && "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
            recommendation.bias === "偏空" && "border-rose-400/30 bg-rose-400/10 text-rose-300",
            recommendation.bias === "观望" && "border-zinc-500/30 bg-zinc-500/10 text-zinc-300",
          )}
        >
          {recommendation.bias}
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.1fr_1.4fr]">
        <div className="rounded-3xl border border-white/10 bg-black/20 p-5">
          <div className="text-xs uppercase tracking-[0.2em] text-zinc-500">置信度</div>
          <div className="mt-3 font-['Chakra_Petch'] text-5xl text-white">{recommendation.confidence.toFixed(0)}</div>
          <div className="mt-4 h-3 rounded-full bg-white/5">
            <div
              className={cn(
                "h-3 rounded-full",
                recommendation.bias === "偏多" && "bg-gradient-to-r from-cyan-400 to-emerald-400",
                recommendation.bias === "偏空" && "bg-gradient-to-r from-rose-500 to-amber-400",
                recommendation.bias === "观望" && "bg-gradient-to-r from-zinc-500 to-zinc-300",
              )}
              style={{ width: `${recommendation.confidence}%` }}
            />
          </div>
          <div className="mt-4 text-sm text-zinc-400">
            疑似冰山分数 {snapshot.icebergScore.toFixed(0)} / 扫单分数 {snapshot.sweepScore.toFixed(0)}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-3xl border border-white/10 bg-black/20 p-5">
            <div className="text-xs uppercase tracking-[0.2em] text-zinc-500">建议依据</div>
            <div className="mt-3 space-y-2 text-sm leading-6 text-zinc-300">
              {recommendation.reasons.map((reason) => (
                <div key={reason}>{reason}</div>
              ))}
            </div>
          </div>
          <div className="rounded-3xl border border-white/10 bg-black/20 p-5">
            <div className="text-xs uppercase tracking-[0.2em] text-zinc-500">失效条件</div>
            <div className="mt-3 text-sm leading-6 text-zinc-300">{recommendation.invalidation}</div>
            <div className="mt-4 text-xs leading-6 text-amber-200">{recommendation.riskNote}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
