import type {
  Burst,
  ExitReason,
  GanttBlock,
  ProcessInput,
  ProcessMetric,
  SchedulerConfig,
  SimulationResult,
  SlotKind,
  TickSnapshot,
} from "./types";
import { usesAging, usesPriority } from "./types";

const MAX_TICKS = 5000;

type PStateName = "NEW" | "READY" | "DISPATCH" | "RUNNING" | "WAITING" | "TERMINATED";

interface PState {
  pid: string;
  index: number;
  arrival: number;
  bursts: Burst[];
  prio: number;
  state: PStateName;
  burstIdx: number;
  remaining: number;
  level: number;
  quantumUsed: number;
  readyWait: number;
  start: number | null;
  completion: number | null;
  waiting: number;
}

function sanitizeBursts(bursts: Burst[]): Burst[] {
  const out: Burst[] = [];
  for (const b of bursts) {
    const expected = out.length % 2 === 0 ? "CPU" : "IO";
    if (b.type !== expected) continue;
    out.push({ type: b.type, duration: Math.max(1, Math.floor(b.duration || 1)) });
  }
  if (out.length > 0 && out[out.length - 1]?.type === "IO") out.pop();
  if (out.length === 0) out.push({ type: "CPU", duration: 1 });
  return out;
}

export function simulate(inputs: ProcessInput[], cfg: SchedulerConfig): SimulationResult {
  const alg = cfg.algorithm;
  const isMLFQ = alg === "MLFQ";
  const queues = isMLFQ
    ? cfg.mlfqQueues.length > 0
      ? cfg.mlfqQueues
      : [{ type: "FCFS" as const, quantum: 0 }]
    : [];
  const cs = Math.max(0, Math.floor(cfg.contextSwitch || 0));
  const agingOn = cfg.aging && usesAging(alg);
  const agingInterval = Math.max(1, Math.floor(cfg.agingInterval || 1));
  const preemptive = alg === "SRTF" || alg === "PRIORITY_P" || alg === "PRIORITY_RR" || isMLFQ;
  const tieByArrival =
    alg === "SJF" || alg === "SRTF" || alg === "PRIORITY_NP" || alg === "PRIORITY_P";

  const ps: PState[] = inputs.map((p, index) => {
    const bursts = sanitizeBursts(p.bursts);
    return {
      pid: p.pid,
      index,
      arrival: Math.max(0, Math.floor(p.arrival || 0)),
      bursts,
      prio: Math.floor(p.priority || 0),
      state: "NEW",
      burstIdx: 0,
      remaining: bursts[0]?.duration ?? 1,
      level: 0,
      quantumUsed: 0,
      readyWait: 0,
      start: null,
      completion: null,
      waiting: 0,
    };
  });

  const rank = (p: PState) => (cfg.lowerIsHigher ? p.prio : -p.prio);
  const better = (a: PState, b: PState): boolean => {
    if (alg === "SJF" || alg === "SRTF") return a.remaining < b.remaining;
    if (usesPriority(alg)) return rank(a) < rank(b);
    if (isMLFQ) return a.level < b.level;
    return false;
  };
  const quantumFor = (p: PState): number | null => {
    if (alg === "RR" || alg === "PRIORITY_RR") return Math.max(1, Math.floor(cfg.quantum || 1));
    if (isMLFQ) {
      const q = queues[p.level];
      if (!q || q.type === "FCFS") return null;
      return Math.max(1, Math.floor(q.quantum || 1));
    }
    return null;
  };

  let ready: PState[] = [];
  let running: PState | null = null;
  let dispatching: { target: PState; remaining: number } | null = null;
  let lastPid: string | null = null;
  let switches = 0;
  let busy = 0;
  const slots: { kind: SlotKind; pid: string | null; level: number | null }[] = [];
  const exits = new Map<number, ExitReason>();
  const snapshots: TickSnapshot[] = [];
  let truncated = false;

  const enqueue = (p: PState) => {
    p.state = "READY";
    p.readyWait = 0;
    ready.push(p);
  };
  const select = (): PState | null => {
    let best: PState | null = null;
    for (const p of ready) {
      if (!best) best = p;
      else if (better(p, best)) best = p;
      else if (
        tieByArrival &&
        !better(best, p) &&
        (p.arrival < best.arrival || (p.arrival === best.arrival && p.index < best.index))
      )
        best = p;
    }
    return best;
  };
  const run = (p: PState, t: number) => {
    p.state = "RUNNING";
    p.quantumUsed = 0;
    running = p;
    lastPid = p.pid;
    if (p.start === null) p.start = t;
  };
  const dispatch = (p: PState, t: number) => {
    ready = ready.filter((x) => x !== p);
    if (lastPid !== null && lastPid !== p.pid) {
      switches++;
      if (cs > 0) {
        p.state = "DISPATCH";
        dispatching = { target: p, remaining: cs };
        return;
      }
    }
    run(p, t);
  };
  const snapshot = (t: number): TickSnapshot => {
    const r = running as PState | null;
    const d = dispatching as { target: PState; remaining: number } | null;
    const entry = (p: PState) => ({
      pid: p.pid,
      remaining: p.remaining,
      priority: p.prio,
      level: p.level,
    });
    return {
      t,
      cpu: d
        ? { kind: "CONTEXT_SWITCH", pid: d.target.pid, remaining: d.remaining, level: null }
        : r
          ? { kind: "PROCESS", pid: r.pid, remaining: r.remaining, level: isMLFQ ? r.level : null }
          : { kind: "IDLE", pid: null, remaining: 0, level: null },
      ready: isMLFQ
        ? queues.map((_, l) => ready.filter((p) => p.level === l).map(entry))
        : [ready.map(entry)],
      waiting: ps
        .filter((p) => p.state === "WAITING")
        .map((p) => ({ pid: p.pid, ioRemaining: p.remaining })),
      terminated: ps
        .filter((p) => p.state === "TERMINATED")
        .sort((a, b) => (a.completion ?? 0) - (b.completion ?? 0))
        .map((p) => p.pid),
    };
  };

  let t = 0;
  for (;;) {
    if (t > MAX_TICKS) {
      truncated = true;
      break;
    }
    // 1. arrivals
    for (const p of ps) {
      if (p.state === "NEW" && p.arrival === t) {
        p.level = 0;
        enqueue(p);
      }
    }
    // 2. I/O completions
    for (const p of ps) {
      if (p.state === "WAITING" && p.remaining <= 0) {
        p.burstIdx++;
        p.remaining = p.bursts[p.burstIdx]?.duration ?? 1;
        enqueue(p);
      }
    }
    // 3. running process: finished burst or quantum expiry
    const cur = running as PState | null;
    if (cur) {
      if (cur.remaining <= 0) {
        if (cur.burstIdx + 1 < cur.bursts.length) {
          cur.burstIdx++;
          cur.remaining = cur.bursts[cur.burstIdx]?.duration ?? 1;
          cur.state = "WAITING";
          exits.set(t, "io");
        } else {
          cur.state = "TERMINATED";
          cur.completion = t;
          exits.set(t, "completed");
        }
        running = null;
      } else {
        const q = quantumFor(cur);
        if (q !== null && cur.quantumUsed >= q) {
          exits.set(t, "quantum");
          if (isMLFQ) cur.level = Math.min(cur.level + 1, queues.length - 1);
          enqueue(cur);
          running = null;
        }
      }
    }
    if (ps.every((p) => p.state === "TERMINATED")) break;
    // 4. aging
    if (agingOn) {
      const promoted: PState[] = [];
      for (const p of ready) {
        if (p.readyWait >= agingInterval) {
          p.readyWait = 0;
          if (isMLFQ) {
            if (p.level > 0) {
              p.level--;
              promoted.push(p);
            }
          } else {
            p.prio = cfg.lowerIsHigher ? Math.max(0, p.prio - 1) : p.prio + 1;
          }
        }
      }
      if (promoted.length > 0) ready = [...ready.filter((p) => !promoted.includes(p)), ...promoted];
    }
    // 5. context switch / preemption / dispatch
    const d = dispatching as { target: PState; remaining: number } | null;
    if (d && d.remaining <= 0) {
      dispatching = null;
      run(d.target, t);
    }
    if (!dispatching) {
      const r = running as PState | null;
      if (r && preemptive) {
        const c = select();
        if (c && better(c, r)) {
          exits.set(t, "preempted");
          enqueue(r);
          running = null;
        }
      }
      if (!running) {
        const c = select();
        if (c) dispatch(c, t);
      }
    }
    // 6. snapshot and advance one tick
    snapshots.push(snapshot(t));
    const dd = dispatching as { target: PState; remaining: number } | null;
    const rr = running as PState | null;
    if (dd) {
      slots.push({ kind: "CONTEXT_SWITCH", pid: dd.target.pid, level: null });
      dd.remaining--;
      dd.target.waiting++;
    } else if (rr) {
      slots.push({ kind: "PROCESS", pid: rr.pid, level: isMLFQ ? rr.level : null });
      rr.remaining--;
      rr.quantumUsed++;
      busy++;
    } else {
      slots.push({ kind: "IDLE", pid: null, level: null });
    }
    for (const p of ps) if (p.state === "WAITING") p.remaining--;
    for (const p of ready) {
      p.waiting++;
      p.readyWait++;
    }
    t++;
  }
  running = null;
  dispatching = null;
  snapshots.push(snapshot(t));

  const blocks: GanttBlock[] = [];
  slots.forEach((s, i) => {
    const last = blocks[blocks.length - 1];
    if (last && last.kind === s.kind && last.pid === s.pid && last.level === s.level) last.end = i + 1;
    else blocks.push({ ...s, start: i, end: i + 1, exitReason: null });
  });
  for (const b of blocks) {
    if (b.kind === "PROCESS") b.exitReason = exits.get(b.end) ?? null;
    else if (b.kind === "CONTEXT_SWITCH") b.exitReason = "switch";
  }

  const totalTime = t;
  const metrics: ProcessMetric[] = ps.map((p) => {
    const cpu = p.bursts.filter((b) => b.type === "CPU").reduce((s, b) => s + b.duration, 0);
    const io = p.bursts.filter((b) => b.type === "IO").reduce((s, b) => s + b.duration, 0);
    const completion = p.completion ?? totalTime;
    return {
      pid: p.pid,
      arrival: p.arrival,
      cpu,
      io,
      start: p.start,
      completion,
      turnaround: completion - p.arrival,
      waiting: p.waiting,
      response: p.start === null ? 0 : p.start - p.arrival,
    };
  });
  const n = metrics.length || 1;
  const avg = (f: (m: ProcessMetric) => number) => metrics.reduce((s, m) => s + f(m), 0) / n;
  return {
    blocks,
    snapshots,
    metrics,
    totalTime,
    busyTime: busy,
    contextSwitches: switches,
    cpuUtilization: totalTime > 0 ? (busy / totalTime) * 100 : 0,
    throughput: totalTime > 0 ? metrics.length / totalTime : 0,
    avgTurnaround: avg((m) => m.turnaround),
    avgWaiting: avg((m) => m.waiting),
    avgResponse: avg((m) => m.response),
    truncated,
  };
}
