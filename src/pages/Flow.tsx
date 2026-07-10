import { PageShell } from "@/components/PageShell";
import { SignalList } from "@/components/SignalList";
import { SymbolTabs } from "@/components/SymbolTabs";
import { TradeTape } from "@/components/TradeTape";
import { VolumeChart } from "@/components/VolumeChart";
import { useMarketSocket } from "@/hooks/useMarketSocket";
import { useMarketStore } from "@/store/useMarketStore";

export default function Flow() {
  useMarketSocket();
  const selectedSymbol = useMarketStore((state) => state.selectedSymbol);
  const selectedState = useMarketStore((state) => state.dashboard[selectedSymbol]);

  return (
    <PageShell
      title="订单流分析"
      subtitle="查看逐笔成交、量能热度、异常信号与疑似做市行为。所有内容由后端分析引擎统一推送。"
    >
      <div className="space-y-6">
        <SymbolTabs />
        {!selectedState ? (
          <div className="rounded-[28px] border border-dashed border-white/10 bg-white/[0.04] px-6 py-12 text-center text-sm text-zinc-500">
            正在等待订单流数据……
          </div>
        ) : (
          <>
            <div className="grid gap-6 xl:grid-cols-[1.2fr_0.9fr]">
              <TradeTape trades={selectedState.recentTrades} />
              <SignalList signals={selectedState.recentSignals} />
            </div>
            <div className="grid gap-6 xl:grid-cols-[1.15fr_0.95fr]">
              <VolumeChart buckets={selectedState.recentBuckets} />
              <div className="rounded-[28px] border border-white/10 bg-white/[0.04] p-6">
                <div className="text-[11px] uppercase tracking-[0.24em] text-zinc-500">微结构解读</div>
                <h3 className="mt-2 text-lg font-medium text-white">冰山 / 扫货 / 做市偏向</h3>
                <div className="mt-6 space-y-4 text-sm leading-7 text-zinc-300">
                  <div>
                    <span className="text-zinc-500">疑似冰山分数：</span>
                    {selectedState.snapshot.icebergScore.toFixed(1)}。该分数基于同价位重复成交、盘口回补速度与可见挂单消耗节奏计算。
                  </div>
                  <div>
                    <span className="text-zinc-500">扫单分数：</span>
                    {selectedState.snapshot.sweepScore.toFixed(1)}。高分意味着短时间内存在连续主动单吃穿盘口的迹象。
                  </div>
                  <div>
                    <span className="text-zinc-500">做市偏向：</span>
                    {selectedState.snapshot.marketMakerBias === "long"
                      ? "疑似偏多，买盘挂单回补更积极。"
                      : selectedState.snapshot.marketMakerBias === "short"
                        ? "疑似偏空，卖盘压力更明显。"
                        : "暂时中性，双边报价未出现明显偏置。"}
                  </div>
                  <div className="rounded-3xl border border-amber-400/20 bg-amber-400/10 p-4 text-amber-100">
                    这些识别结果属于概率型分析，不代表确定性主力意图，建议结合价格结构和风险控制共同使用。
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </PageShell>
  );
}
