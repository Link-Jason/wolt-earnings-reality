import type { Provenance } from "@/lib/earnings";

const COPY: Record<Provenance, { label: string; className: string }> = {
  official: {
    label: "Official figure/rule",
    className: "border-accent/40 bg-accent-soft text-accent",
  },
  assumption: {
    label: "User assumption",
    className: "border-line bg-paper text-muted",
  },
  illustrative: {
    label: "Illustrative estimate",
    className: "border-[#e2d3b4] bg-[#f8f3e8] text-[#6d4d12]",
  },
};

export function ProvenanceTag({ kind }: { kind: Provenance }) {
  const { label, className } = COPY[kind];
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-sm border px-1.5 py-0.5 text-[11px] leading-4 ${className}`}
    >
      {label}
    </span>
  );
}
