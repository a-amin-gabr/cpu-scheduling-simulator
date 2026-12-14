import { createFileRoute } from "@tanstack/react-router";
import { Simulator } from "@/components/simulator/Simulator";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Simulator — CPU Scheduling Simulator & Comparator" },
      { name: "description", content: "Tick-by-tick simulation of FCFS, SJF, SRTF, RR, Priority and MLFQ CPU scheduling." },
      { property: "og:title", content: "CPU Scheduling Simulator" },
      { property: "og:description", content: "Tick-by-tick simulation of 8 CPU scheduling algorithms with Gantt charts and metrics." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return <Simulator />;
}
