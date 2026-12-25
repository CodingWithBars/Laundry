import { statusLabel } from "@/lib/format";

const TONES: Record<string, string> = {
  received: "bg-muted text-muted-foreground",
  washing: "bg-[color-mix(in_oklch,var(--accent)_18%,white)] text-[oklch(0.4_0.14_230)] dark:text-[oklch(0.82_0.1_230)]",
  drying: "bg-[color-mix(in_oklch,var(--primary)_16%,white)] text-[oklch(0.42_0.16_285)] dark:text-[oklch(0.82_0.12_285)]",
  folding: "bg-[color-mix(in_oklch,var(--warning)_22%,white)] text-[oklch(0.45_0.12_75)]",
  ready: "bg-[color-mix(in_oklch,var(--success)_18%,white)] text-[oklch(0.4_0.12_155)]",
  out_for_delivery: "bg-[color-mix(in_oklch,var(--accent)_16%,white)] text-[oklch(0.38_0.12_230)]",
  completed: "bg-[color-mix(in_oklch,var(--success)_14%,white)] text-[oklch(0.38_0.1_155)]",
  cancelled: "bg-[color-mix(in_oklch,var(--danger)_14%,white)] text-[oklch(0.45_0.16_25)]",
  posted: "bg-[color-mix(in_oklch,var(--success)_16%,white)] text-[oklch(0.38_0.1_155)]",
  void: "bg-[color-mix(in_oklch,var(--danger)_14%,white)] text-[oklch(0.45_0.16_25)]",
  active: "bg-[color-mix(in_oklch,var(--success)_16%,white)] text-[oklch(0.38_0.1_155)]",
  inactive: "bg-muted text-muted-foreground",
  low: "bg-[color-mix(in_oklch,var(--warning)_22%,white)] text-[oklch(0.45_0.12_75)]",
  ok: "bg-[color-mix(in_oklch,var(--success)_16%,white)] text-[oklch(0.38_0.1_155)]",
  booked: "bg-[color-mix(in_oklch,var(--accent)_16%,white)] text-[oklch(0.38_0.12_230)]",
  arrived: "bg-[color-mix(in_oklch,var(--success)_16%,white)] text-[oklch(0.38_0.1_155)]",
  no_show: "bg-[color-mix(in_oklch,var(--warning)_22%,white)] text-[oklch(0.45_0.12_75)]",
  available: "bg-[color-mix(in_oklch,var(--success)_16%,white)] text-[oklch(0.38_0.1_155)]",
  unavailable: "bg-muted text-muted-foreground",
  paid: "bg-[color-mix(in_oklch,var(--success)_16%,white)] text-[oklch(0.38_0.1_155)]",
  unpaid: "bg-[color-mix(in_oklch,var(--warning)_22%,white)] text-[oklch(0.45_0.12_75)]",
  partial: "bg-[color-mix(in_oklch,var(--accent)_16%,white)] text-[oklch(0.38_0.12_230)]",
};

export function StatusBadge({ value }: { value: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium capitalize ${TONES[value] ?? "bg-muted text-muted-foreground"}`}
    >
      {statusLabel(value)}
    </span>
  );
}
