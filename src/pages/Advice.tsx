import { PageShell } from "@/components/PageShell";
import { RecommendationPanel } from "@/components/RecommendationPanel";
import { SubscriptionPanel } from "@/components/SubscriptionPanel";
import { SymbolTabs } from "@/components/SymbolTabs";
import { useMarketSocket } from "@/hooks/useMarketSocket";
import { useMarketStore } from "@/store/useMarketStore";

export default function Advice() {
  useMarketSocket();
  const selectedSymbol = useMarketStore((state) => state.selectedSymbol);
  const selectedState = useMarketStore((state) => state.dashboard[selectedSymbol]);

  return (
    <PageShell
      title="策略建议与订阅"
      subtitle="把成交量、订单流、盘口失衡、疑似冰山与做市偏向汇总成可读建议，并支持按置信度进行实时推送过滤。"
    >
      <div className="space-y-6">
        <SymbolTabs />

        {!selectedState ? (
          <div className="rounded-[28px] border border-dashed border-white/10 bg-white/[0.04] px-6 py-12 text-center text-sm text-zinc-500">
            正在等待建议引擎初始化……
          </div>
        ) : (
          <div className="grid gap-6 xl:grid-cols-[1.25fr_0.95fr]">
            <RecommendationPanel
              snapshot={selectedState.snapshot}
              recommendation={selectedState.recommendationDetail}
            />
            <SubscriptionPanel />
          </div>
        )}
      </div>
    </PageShell>
  );
}
