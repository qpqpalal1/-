import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TradeBucket } from "../../shared/market";

export function VolumeChart({ buckets }: { buckets: TradeBucket[] }) {
  const data = buckets.slice(-18).map((bucket) => ({
    time: new Date(bucket.ts).toLocaleTimeString("zh-CN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }),
    成交量: bucket.totalVolume,
    主动买量: bucket.buyVolume,
    主动卖量: bucket.sellVolume,
  }));

  return (
    <div className="rounded-[28px] border border-white/10 bg-white/[0.04] p-5">
      <div className="mb-4">
        <div className="text-[11px] uppercase tracking-[0.24em] text-zinc-500">成交量脉冲</div>
        <h3 className="mt-2 text-lg font-medium text-white">近周期量能变化</h3>
      </div>

      <div className="h-[320px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="buyPulse" x1="0" x2="0" y1="0" y2="1">
                <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.55} />
                <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="sellPulse" x1="0" x2="0" y1="0" y2="1">
                <stop offset="5%" stopColor="#fb7185" stopOpacity={0.55} />
                <stop offset="95%" stopColor="#fb7185" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
            <XAxis dataKey="time" stroke="#71717a" tickLine={false} axisLine={false} />
            <YAxis stroke="#71717a" tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{
                background: "rgba(5, 8, 22, 0.95)",
                border: "1px solid rgba(255,255,255,0.08)",
                borderRadius: 16,
              }}
            />
            <Area type="monotone" dataKey="主动买量" stroke="#22d3ee" fill="url(#buyPulse)" strokeWidth={2} />
            <Area type="monotone" dataKey="主动卖量" stroke="#fb7185" fill="url(#sellPulse)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
