import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { Activity, AudioWaveform, Bot, Radar } from "lucide-react";
import { useMarketStore } from "@/store/useMarketStore";
import { cn } from "@/lib/utils";

const navItems = [
  { to: "/", label: "实时总览", icon: Radar },
  { to: "/flow", label: "订单流", icon: AudioWaveform },
  { to: "/advice", label: "策略建议", icon: Bot },
];

export function PageShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  const connected = useMarketStore((state) => state.connected);
  const sourceMode = useMarketStore((state) => state.sourceMode);
  const systemStatus = useMarketStore((state) => state.systemStatus);

  return (
    <div className="min-h-screen bg-[#050816] text-zinc-100">
      <div className="mx-auto flex min-h-screen max-w-[1600px] flex-col px-6 py-6">
        <header className="mb-6 rounded-[28px] border border-white/10 bg-white/[0.04] p-6 shadow-[0_0_80px_rgba(20,184,166,0.08)] backdrop-blur-xl">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-xs uppercase tracking-[0.3em] text-cyan-200">
                <Activity className="h-3.5 w-3.5" />
                Crypto Flow Lab
              </div>
              <div>
                <h1 className="font-['Chakra_Petch'] text-3xl font-semibold tracking-wide text-white">
                  {title}
                </h1>
                <p className="mt-2 max-w-3xl text-sm text-zinc-400">{subtitle}</p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3">
                <div className="text-[11px] uppercase tracking-[0.2em] text-zinc-500">连接状态</div>
                <div className={cn("mt-2 text-sm font-medium", connected ? "text-emerald-300" : "text-rose-300")}>
                  {connected ? "WebSocket 已连接" : "重连中"}
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3">
                <div className="text-[11px] uppercase tracking-[0.2em] text-zinc-500">数据模式</div>
                <div className="mt-2 text-sm font-medium text-cyan-200">
                  {sourceMode === "live" ? "真实交易所" : "模拟演示"}
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3">
                <div className="text-[11px] uppercase tracking-[0.2em] text-zinc-500">系统延迟</div>
                <div className="mt-2 text-sm font-medium text-amber-200">
                  {systemStatus?.latencyMs ? `${systemStatus.latencyMs} ms` : "--"}
                </div>
              </div>
            </div>
          </div>

          <nav className="mt-6 flex flex-wrap gap-3">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cn(
                    "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition",
                    isActive
                      ? "border-cyan-400/60 bg-cyan-400/15 text-cyan-100 shadow-[0_0_30px_rgba(34,211,238,0.12)]"
                      : "border-white/10 bg-white/[0.03] text-zinc-400 hover:border-white/20 hover:text-zinc-100",
                  )
                }
              >
                <Icon className="h-4 w-4" />
                {label}
              </NavLink>
            ))}
          </nav>
        </header>

        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}
