import type { ProcessInput, SchedulerConfig } from "./types";

export const DEFAULT_MLFQ = [
  { type: "RR" as const, quantum: 8 },
  { type: "RR" as const, quantum: 16 },
  { type: "FCFS" as const, quantum: 0 },
];

export const DEFAULT_CONFIG: SchedulerConfig = {
  algorithm: "FCFS",
  quantum: 4,
  contextSwitch: 0,
  lowerIsHigher: true,
  aging: false,
  agingInterval: 5,
  mlfqQueues: DEFAULT_MLFQ,
};

export interface Preset {
  id: string;
  name: string;
  description: string;
  burstMode: boolean;
  processes: ProcessInput[];
  config: SchedulerConfig;
}

const p = (pid: string, arrival: number, cpu: number, priority = 0): ProcessInput => ({
  pid,
  arrival,
  priority,
  bursts: [{ type: "CPU", duration: cpu }],
});
const cfg = (c: Partial<SchedulerConfig>): SchedulerConfig => ({ ...DEFAULT_CONFIG, ...c });

export const PRESETS: Preset[] = [
  {
    id: "fcfs-convoy",
    name: "1 · FCFS Convoy Effect",
    description: "A long job first makes the short ones wait. Avg WT = 17.00",
    burstMode: false,
    processes: [p("P1", 0, 24), p("P2", 0, 3), p("P3", 0, 3)],
    config: cfg({ algorithm: "FCFS" }),
  },
  {
    id: "fcfs-short-first",
    name: "2 · FCFS Short First",
    description: "Same jobs, short ones first. Avg WT = 3.00",
    burstMode: false,
    processes: [p("P2", 0, 3), p("P3", 0, 3), p("P1", 0, 24)],
    config: cfg({ algorithm: "FCFS" }),
  },
  {
    id: "sjf",
    name: "3 · SJF Non-Preemptive",
    description: "Order P4, P1, P3, P2. Avg WT = 7.00",
    burstMode: false,
    processes: [p("P1", 0, 6), p("P2", 0, 8), p("P3", 0, 7), p("P4", 0, 3)],
    config: cfg({ algorithm: "SJF" }),
  },
  {
    id: "srtf",
    name: "4 · SRTF Preemptive",
    description: "P1 is preempted by P2 at t=1. Avg WT = 6.50",
    burstMode: false,
    processes: [p("P1", 0, 8), p("P2", 1, 4), p("P3", 2, 9), p("P4", 3, 5)],
    config: cfg({ algorithm: "SRTF" }),
  },
  {
    id: "rr",
    name: "5 · Round Robin (q=4)",
    description: "Time slicing with q=4. Avg WT = 5.67",
    burstMode: false,
    processes: [p("P1", 0, 24), p("P2", 0, 3), p("P3", 0, 3)],
    config: cfg({ algorithm: "RR", quantum: 4 }),
  },
  {
    id: "priority-np",
    name: "6 · Priority Non-Preemptive",
    description: "Order P2, P5, P1, P3, P4. Avg WT = 8.20",
    burstMode: false,
    processes: [p("P1", 0, 10, 3), p("P2", 0, 1, 1), p("P3", 0, 2, 4), p("P4", 0, 1, 5), p("P5", 0, 5, 2)],
    config: cfg({ algorithm: "PRIORITY_NP" }),
  },
  {
    id: "priority-rr",
    name: "7 · Priority + RR (q=2)",
    description: "Equal priorities rotate with q=2. Total time = 27",
    burstMode: false,
    processes: [p("P1", 0, 4, 3), p("P2", 0, 5, 2), p("P3", 0, 8, 2), p("P4", 0, 7, 1), p("P5", 0, 3, 3)],
    config: cfg({ algorithm: "PRIORITY_RR", quantum: 2 }),
  },
  {
    id: "mlfq",
    name: "8 · MLFQ 3-Queue Standard",
    description: "Q0 RR 8 → Q1 RR 16 → Q2 FCFS. P3 sinks to Q2",
    burstMode: false,
    processes: [p("P1", 0, 4), p("P2", 0, 18), p("P3", 0, 35)],
    config: cfg({ algorithm: "MLFQ" }),
  },
  {
    id: "starvation",
    name: "9 · Starvation vs Aging",
    description: "Low-priority P1 starves; turn Aging on to rescue it",
    burstMode: false,
    processes: [
      p("P1", 0, 5, 10),
      p("P2", 0, 4, 1),
      p("P3", 3, 4, 1),
      p("P4", 6, 4, 1),
      p("P5", 9, 4, 1),
      p("P6", 12, 4, 1),
    ],
    config: cfg({ algorithm: "PRIORITY_P", aging: false, agingInterval: 1 }),
  },
  {
    id: "cpu-io",
    name: "10 · CPU-I/O & Dispatch Latency",
    description: "P1 blocks on I/O; each switch costs 1 tick",
    burstMode: true,
    processes: [
      {
        pid: "P1",
        arrival: 0,
        priority: 0,
        bursts: [
          { type: "CPU", duration: 3 },
          { type: "IO", duration: 4 },
          { type: "CPU", duration: 3 },
        ],
      },
      p("P2", 0, 4),
    ],
    config: cfg({ algorithm: "FCFS", contextSwitch: 1 }),
  },
];
