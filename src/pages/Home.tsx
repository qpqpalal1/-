import { useMarketSocket } from "@/hooks/useMarketSocket";
import { PageShell } from "@/components/PageShell";
import { SymbolTabs } from "@/components/SymbolTabs";
import { MetricCard } from "@/components/MetricCard";
import { RecommendationPanel } from "@/components/RecommendationPanel";
import { SignalList } from "@/components/SignalList";
import { VolumeChart } from "@/components/VolumeChart";
import { useMarketStore } from "@/store/useMarketStore";
import { formatCompactNumber, formatPercent, formatPrice } from "@/utils/format";

export default function Home() {
  useMarketSocket();
  const selectedSymbol = useMarketStore((state) => state.selectedSymbol);
  const selectedState = useMarketStore((state) => state.dashboard[selectedSymbol]);

  return (
    <PageShell
      title="多币种实时订单流仪表盘"
      subtitle="实时跟踪 BTC、ETH、SOL、AAVE 的成交量、主动买卖、疑似冰山订单与做市商偏向，并通过 WebSocket 持续推送结构化建议。"
    >
      <div className="space-y-6">
        <SymbolTabs />

        {!selectedState ? (
          <div className="rounded-[28px] border border-dashed border-white/10 bg-white/[0.04] px-6 py-12 text-center text-sm text-zinc-500">
            正在等待后端推送首批市场数据……
          </div>
        ) : (
          <>
            <section className="grid gap-4 lg:grid-cols-4">
              <MetricCard
                label={`${selectedSymbol.replace("USDT", "")} 最新价格`}
                value={formatPrice(selectedState.snapshot.price)}
                hint={`24h 涨跌 ${formatPercent(selectedState.snapshot.change24h)}`}
                accent="cyan"
              />
              <MetricCard
                label="近 1 分钟成交量"
                value={formatCompactNumber(selectedState.snapshot.volume1m)}
                hint={`5 分钟累计 ${formatCompactNumber(selectedState.snapshot.volume5m)}`}
                accent="emerald"
              />
              <MetricCard
                label="主动买卖比"
                value={selectedState.snapshot.buySellRatio1m.toFixed(2)}
                hint={`盘口失衡 ${selectedState.snapshot.orderBookImbalance.toFixed(2)}`}
                accent="amber"
              />
              <MetricCard
                label="疑似冰山分数"
                value={selectedState.snapshot.icebergScore.toFixed(0)}
                hint={`最新摘要：${selectedState.snapshot.lastSignalSummary}`}
                accent="rose"
              />
            </section>

            <section className="grid gap-6 xl:grid-cols-[1.35fr_1fr]">
              <VolumeChart buckets={selectedState.recentBuckets} />
              <SignalList signals={selectedState.recentSignals} />
            </section>

            <RecommendationPanel
              snapshot={selectedState.snapshot}
              recommendation={selectedState.recommendationDetail}
            />
          </>
        )}
      </div>
    </PageShell>
  );
}
