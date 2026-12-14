import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { ExitReason } from "@/lib/scheduler/types";
import { Panel } from "./Panel";
import { useSim } from "./store";

const REASON: Record<ExitReason, string> = {
  completed: "Terminated",
  io: "Blocked for I/O",
  quantum: "Quantum expired",
  preempted: "Preempted",
  switch: "Context switch",
};

/** Keep 0 and T, drop intermediate labels closer than minGap (fraction of T) to the previous kept one. */
export function thinMarks(marks: number[], T: number, minGap = 0.035): number[] {
  const sorted = [...new Set(marks)].filter((m) => m > 0 && m < T).sort((a, b) => a - b);
  const out = [0];
  for (const m of sorted) {
    const prev = out[out.length - 1] ?? 0;
    if ((m - prev) / T >= minGap && (T - m) / T >= minGap) out.push(m);
  }
  if (T > 0) out.push(T);
  return out;
}

export function GanttChart({ tick, onSeek }: { tick: number; onSeek: (t: number) => void }) {
  const { result, colorOf, config } = useSim();
  const T = Math.max(1, result.totalTime);
  const marks = thinMarks(result.blocks.map((b) => b.end), T);
  const pct = (n: number) => `${(n / T) * 100}%`;
  const at = Math.min(tick, T);

  return (
    <Panel
      title="Gantt Chart"
      actions={
        <div className="flex items-center gap-4 text-[11px] text-muted-foreground">
          <span className="hidden items-center gap-1.5 sm:flex"><span className="stripes size-2.5 rounded-sm border" />Switch</span>
          <span className="hidden items-center gap-1.5 sm:flex"><span className="size-2.5 rounded-sm border border-dashed bg-muted" />Idle</span>
          <span className="font-mono tabular-nums">makespan <span className="font-semibold text-foreground">{result.totalTime}</span></span>
          <span className="rounded-md border bg-surface px-2 py-0.5 font-mono tabular-nums text-foreground">t = {tick}</span>
        </div>
      }
    >
      <div className="overflow-x-auto pb-1">
        <div className="relative px-px pt-7" style={{ minWidth: Math.max(T * 14, 100) }}>
          <div className="flex h-[60px] gap-px">
            {result.blocks.map((b, i) => {
              const future = b.start >= tick;
              const label = b.kind === "PROCESS" ? b.pid : b.kind === "CONTEXT_SWITCH" ? "CS" : "IDLE";
              const dur = b.end - b.start;
              return (
                <Tooltip key={i}>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      aria-label={`${label} from ${b.start} to ${b.end}`}
                      onClick={() => onSeek(b.start)}
                      style={{
                        width: `calc(${pct(dur)} - 1px)`,
                        ...(b.kind === "PROCESS" ? { background: colorOf(b.pid) } : {}),
                      }}
                      className={cn(
                        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-md font-mono text-xs font-semibold transition-[opacity,filter] hover:brightness-110 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
                        b.kind === "PROCESS" && "text-proc-foreground",
                        b.kind === "CONTEXT_SWITCH" && "stripes border bg-surface text-[10px] text-muted-foreground",
                        b.kind === "IDLE" && "border border-dashed bg-muted/40 text-[10px] text-muted-foreground",
                        future && "opacity-30",
                      )}
                    >
                      <span className="truncate px-0.5">
                        {label}
                        {b.level !== null && <sub className="ml-px text-[9px] opacity-80">Q{b.level}</sub>}
                      </span>
                    </button>
                  </TooltipTrigger>
                  <TooltipContent className="min-w-40 rounded-lg border border-border bg-popover px-3 py-2 font-mono text-[11px] text-popover-foreground shadow-lg">
                    <div className="mb-1 flex items-center gap-1.5 font-sans text-xs font-semibold">
                      {b.kind === "PROCESS" ? (
                        <><span className="size-2 rounded-full" style={{ background: colorOf(b.pid) }} />{b.pid}</>
                      ) : b.kind === "CONTEXT_SWITCH" ? (
                        <>Context switch → {b.pid}</>
                      ) : (
                        <>CPU idle</>
                      )}
                    </div>
                    <div className="grid grid-cols-[auto_1fr] gap-x-3 tabular-nums opacity-90">
                      <span className="opacity-60">interval</span><span>[{b.start} → {b.end}]</span>
                      <span className="opacity-60">duration</span><span>{dur} tick{dur === 1 ? "" : "s"}</span>
                      {config.algorithm === "MLFQ" && b.level !== null && (<><span className="opacity-60">queue</span><span>Q{b.level}</span></>)}
                      {b.kind === "PROCESS" && b.exitReason && (<><span className="opacity-60">exit</span><span>{REASON[b.exitReason]}</span></>)}
                    </div>
                  </TooltipContent>
                </Tooltip>
              );
            })}
          </div>
          <div className="pointer-events-none absolute top-0 bottom-5" style={{ left: pct(at) }}>
            <span className="absolute top-0 -translate-x-1/2 rounded bg-playhead px-1.5 py-px font-mono text-[10px] font-semibold tabular-nums text-proc-foreground">
              {tick}
            </span>
            <span className="absolute top-5 bottom-0 w-0.5 -translate-x-1/2 bg-playhead" />
          </div>
          <div className="relative mt-1.5 h-4">
            {marks.map((m) => (
              <span
                key={m}
                className={cn(
                  "absolute font-mono text-[10px] tabular-nums text-muted-foreground",
                  m === 0 ? "" : m === T ? "-translate-x-full" : "-translate-x-1/2",
                )}
                style={{ left: pct(m) }}
              >
                {m}
              </span>
            ))}
          </div>
        </div>
      </div>
      {result.truncated && <p className="mt-2 text-xs text-destructive">Simulation stopped at 5000 ticks.</p>}
    </Panel>
  );
}
