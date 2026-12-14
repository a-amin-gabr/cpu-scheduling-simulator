import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useSim } from "./store";

function Chip({ pid, children }: { pid: string; children?: ReactNode }) {
  const { colorOf } = useSim();
  return (
    <span className="animate-chip inline-flex items-center gap-1.5 rounded-full border bg-background py-0.5 pr-2 pl-1.5 font-mono text-[11px] tabular-nums">
      <span className="size-2 rounded-full" style={{ background: colorOf(pid) }} />
      <span className="font-semibold">{pid}</span>
      {children !== undefined && <span className="text-muted-foreground">{children}</span>}
    </span>
  );
}
const Empty = () => <span className="font-mono text-xs text-muted-foreground">empty</span>;

function Card({ title, count, children, className }: { title: string; count?: number; children: ReactNode; className?: string }) {
  return (
    <section className={cn("flex min-w-0 flex-col gap-2.5 rounded-lg border bg-card p-3", className)}>
      <header className="flex items-center justify-between">
        <h3 className="section-label">{title}</h3>
        {count !== undefined && <span className="font-mono text-[11px] tabular-nums text-muted-foreground">{count}</span>}
      </header>
      {children}
    </section>
  );
}

export function Inspector({ tick }: { tick: number }) {
  const { result, config, colorOf } = useSim();
  const snap = result.snapshots[Math.min(tick, result.snapshots.length - 1)];
  if (!snap) return null;
  const mlfq = config.algorithm === "MLFQ";
  const cpu = snap.cpu;
  const readyCount = snap.ready.reduce((s, q) => s + q.length, 0);

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Card title="CPU">
        {cpu.kind === "PROCESS" && cpu.pid ? (
          <div key={cpu.pid} className="animate-chip flex items-center gap-3">
            <span className="relative flex size-2.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full opacity-60 motion-reduce:animate-none" style={{ background: colorOf(cpu.pid) }} />
              <span className="relative inline-flex size-2.5 rounded-full" style={{ background: colorOf(cpu.pid) }} />
            </span>
            <span
              className="rounded-md px-2 py-1 font-mono text-sm font-bold text-proc-foreground ring-4"
              style={{ background: colorOf(cpu.pid), ["--tw-ring-color" as string]: `color-mix(in oklab, ${colorOf(cpu.pid)} 25%, transparent)` }}
            >
              {cpu.pid}
            </span>
            <div className="font-mono text-[11px] tabular-nums text-muted-foreground">
              <div>rem <span className="font-semibold text-foreground">{cpu.remaining}</span></div>
              {cpu.level !== null && <div>Q{cpu.level}</div>}
            </div>
          </div>
        ) : cpu.kind === "CONTEXT_SWITCH" ? (
          <div className="flex items-center gap-3">
            <span className="stripes rounded-md border px-2 py-1 font-mono text-xs font-bold text-muted-foreground">CS</span>
            <span className="font-mono text-[11px] tabular-nums text-muted-foreground">→ {cpu.pid} · {cpu.remaining} left</span>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <span className="rounded-md border border-dashed px-2 py-1 font-mono text-xs text-muted-foreground">IDLE</span>
            <span className="text-xs text-muted-foreground">{tick >= result.totalTime ? "All done" : "No ready process"}</span>
          </div>
        )}
      </Card>
      <Card title="Ready Queue" count={readyCount}>
        <div className={cn(mlfq && "divide-y")}>
          {snap.ready.map((q, l) => (
            <div key={l} className={cn("flex items-center gap-2", mlfq && "py-1.5 first:pt-0 last:pb-0")}>
              {mlfq && <span className="w-6 shrink-0 font-mono text-[11px] font-semibold text-muted-foreground">Q{l}</span>}
              <div className="flex min-w-0 flex-wrap gap-1">
                {q.length === 0 ? <Empty /> : q.map((e) => <Chip key={e.pid} pid={e.pid}>{e.remaining}</Chip>)}
              </div>
            </div>
          ))}
        </div>
      </Card>
      <Card title="Waiting / I/O" count={snap.waiting.length}>
        <div className="flex flex-wrap gap-1">
          {snap.waiting.length === 0 ? <Empty /> : snap.waiting.map((w) => <Chip key={w.pid} pid={w.pid}>io {w.ioRemaining}</Chip>)}
        </div>
      </Card>
      <Card title="Terminated" count={snap.terminated.length}>
        <div className="flex flex-wrap gap-1">
          {snap.terminated.length === 0 ? <Empty /> : snap.terminated.map((p) => <Chip key={p} pid={p} />)}
        </div>
      </Card>
    </div>
  );
}
