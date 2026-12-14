import { createFileRoute } from "@tanstack/react-router";
import { QuantumLab } from "@/components/compare/QuantumLab";

export const Route = createFileRoute("/quantum-lab")({
  head: () => ({
    meta: [
      { title: "Quantum Lab — CPU Scheduling Simulator & Comparator" },
      { name: "description", content: "Explore how the Round Robin time quantum changes scheduling metrics." },
      { property: "og:title", content: "Quantum Lab" },
      { property: "og:description", content: "Explore how the Round Robin time quantum changes scheduling metrics." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: QuantumLab,
});
