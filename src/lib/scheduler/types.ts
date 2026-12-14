export type Algorithm =
  | "FCFS"
  | "SJF"
  | "SRTF"
  | "RR"
  | "PRIORITY_NP"
  | "PRIORITY_P"
  | "PRIORITY_RR"
  | "MLFQ";

export interface Burst {
  type: "CPU" | "IO";
  duration: number;
}

export interface ProcessInput {
  pid: string;
  arrival: number;
  priority: number;
  bursts: Burst[];
}

export interface MLFQQueue {
  type: "RR" | "FCFS";
  quantum: number;
}

export interface SchedulerConfig {
  algorithm: Algorithm;
  quantum: number;
  contextSwitch: number;
  lowerIsHigher: boolean;
  aging: boolean;
  agingInterval: number;
  mlfqQueues: MLFQQueue[];
}

export type ExitReason = "completed" | "io" | "quantum" | "preempted" | "switch";
export type SlotKind = "PROCESS" | "CONTEXT_SWITCH" | "IDLE";

export interface GanttBlock {
  kind: SlotKind;
  pid: string | null;
  level: number | null;
  start: number;
  end: number;
  exitReason: ExitReason | null;
}

export interface ReadyEntry {
  pid: string;
  remaining: number;
  priority: number;
  level: number;
}

export interface TickSnapshot {
  t: number;
  cpu: { kind: SlotKind; pid: string | null; remaining: number; level: number | null };
  ready: ReadyEntry[][];
  waiting: { pid: string; ioRemaining: number }[];
  terminated: string[];
}

export interface ProcessMetric {
  pid: string;
  arrival: number;
  cpu: number;
  io: number;
  start: number | null;
  completion: number;
  turnaround: number;
  waiting: number;
  response: number;
}

export interface SimulationResult {
  blocks: GanttBlock[];
  snapshots: TickSnapshot[];
  metrics: ProcessMetric[];
  totalTime: number;
  busyTime: number;
  contextSwitches: number;
  cpuUtilization: number;
  throughput: number;
  avgTurnaround: number;
  avgWaiting: number;
  avgResponse: number;
  truncated: boolean;
}

export const ALGORITHM_LABELS: Record<Algorithm, string> = {
  FCFS: "FCFS — First Come First Served",
  SJF: "SJF — Shortest Job First (non-preemptive)",
  SRTF: "SRTF — Shortest Remaining Time First",
  RR: "RR — Round Robin",
  PRIORITY_NP: "Priority (non-preemptive)",
  PRIORITY_P: "Priority (preemptive)",
  PRIORITY_RR: "Priority + Round Robin",
  MLFQ: "MLFQ — Multilevel Feedback Queue",
};

export const usesQuantum = (a: Algorithm) => a === "RR" || a === "PRIORITY_RR";
export const usesPriority = (a: Algorithm) =>
  a === "PRIORITY_NP" || a === "PRIORITY_P" || a === "PRIORITY_RR";
export const usesAging = (a: Algorithm) => usesPriority(a) || a === "MLFQ";
