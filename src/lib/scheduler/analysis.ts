import { simulate } from "./engine";
import type { Algorithm, ProcessInput, SchedulerConfig, SimulationResult } from "./types";

export const ALL_ALGORITHMS: Algorithm[] = [
  "FCFS", "SJF", "SRTF", "RR", "PRIORITY_NP", "PRIORITY_P", "PRIORITY_RR", "MLFQ",
];

export function compareAll(
  processes: ProcessInput[],
  base: SchedulerConfig,
  algorithms: Algorithm[],
  quantum: number,
  contextSwitch: number,
): { algorithm: Algorithm; result: SimulationResult }[] {
  return algorithms.map((algorithm) => ({
    algorithm,
    result: simulate(processes, { ...base, algorithm, quantum, contextSwitch }),
  }));
}

export interface SweepPoint {
  q: number;
  avgWaiting: number;
  avgTurnaround: number;
  avgResponse: number;
  contextSwitches: number;
  cpuUtilization: number;
}

export function maxCpuBurst(processes: ProcessInput[]): number {
  let m = 1;
  for (const p of processes) for (const b of p.bursts) if (b.type === "CPU") m = Math.max(m, b.duration);
  return m;
}

const sig = (r: SimulationResult) =>
  r.blocks.map((b) => `${b.kind}:${b.pid}:${b.start}-${b.end}`).join("|");

export function quantumSweep(processes: ProcessInput[], base: SchedulerConfig, contextSwitch: number) {
  const qMax = maxCpuBurst(processes) + 2;
  const fcfs = sig(simulate(processes, { ...base, algorithm: "FCFS", contextSwitch }));
  const points: SweepPoint[] = [];
  const same: boolean[] = [];
  for (let q = 1; q <= qMax; q++) {
    const r = simulate(processes, { ...base, algorithm: "RR", quantum: q, contextSwitch });
    points.push({
      q,
      avgWaiting: r.avgWaiting,
      avgTurnaround: r.avgTurnaround,
      avgResponse: r.avgResponse,
      contextSwitches: r.contextSwitches,
      cpuUtilization: r.cpuUtilization,
    });
    same.push(sig(r) === fcfs);
  }
  // smallest q from which RR's schedule equals FCFS for every larger q in the sweep
  let convergeQ: number | null = null;
  for (let i = same.length - 1; i >= 0 && same[i]; i--) convergeQ = i + 1;
  let best = points[0];
  for (const p of points) if (best && p.avgWaiting < best.avgWaiting - 1e-9) best = p;
  return { points, bestQ: best?.q ?? 1, bestWaiting: best?.avgWaiting ?? 0, convergeQ, qMax };
}
