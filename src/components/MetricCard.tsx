import { cn } from "@/lib/utils";

export function MetricCard({
  label,
  value,
  hint,
  accent = "cyan",
}: {
  label: string;
  value: string;
  hint: string;
  accent?: "cyan" | "emerald" | "amber" | "rose";
}) {
  return (
    <div
      className={cn(
        "rounded-[24px] border bg-white/[0.04] p-5 backdrop-blur-xl",
        accent === "cyan" && "border-cyan-400/15 shadow-[0_0_24px_rgba(34,211,238,0.08)]",
        accent === "emerald" && "border-emerald-400/15 shadow-[0_0_24px_rgba(16,185,129,0.08)]",
        accent === "amber" && "border-amber-400/15 shadow-[0_0_24px_rgba(245,158,11,0.08)]",
        accent === "rose" && "border-rose-400/15 shadow-[0_0_24px_rgba(244,63,94,0.08)]",
      )}
    >
      <div className="text-[11px] uppercase tracking-[0.22em] text-zinc-500">{label}</div>
      <div className="mt-3 font-['Chakra_Petch'] text-2xl text-white">{value}</div>
      <div className="mt-2 text-xs leading-5 text-zinc-400">{hint}</div>
    </div>
  );
}
