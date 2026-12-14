import { createFileRoute } from "@tanstack/react-router";
import { Comparator } from "@/components/compare/Comparator";

export const Route = createFileRoute("/comparator")({
  head: () => ({
    meta: [
      { title: "Comparator — CPU Scheduling Simulator & Comparator" },
      { name: "description", content: "Compare CPU scheduling algorithms on the same workload." },
      { property: "og:title", content: "Algorithm Comparator" },
      { property: "og:description", content: "Compare CPU scheduling algorithms on the same workload." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Comparator,
});
