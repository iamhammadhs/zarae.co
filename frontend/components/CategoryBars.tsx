import { formatMoney } from "@/lib/format";
import type { CategoryTotal } from "@/lib/types";

const SERIES_COLORS = [
  "var(--series-1)",
  "var(--series-2)",
  "var(--series-3)",
  "var(--series-4)",
  "var(--series-5)",
  "var(--series-6)",
  "var(--series-7)",
  "var(--series-8)",
];

export default function CategoryBars({
  data,
  currency,
}: {
  data: CategoryTotal[];
  currency: string;
}) {
  if (data.length === 0) {
    return <p className="text-sm text-text-muted">No expenses recorded yet.</p>;
  }

  const max = Math.max(...data.map((d) => Number(d.total)));

  return (
    <div className="flex flex-col gap-2.5">
      {data.map((d, i) => {
        const pct = max > 0 ? (Number(d.total) / max) * 100 : 0;
        return (
          <div key={d.category} className="flex items-center gap-3">
            <span className="w-28 shrink-0 truncate text-sm text-text-secondary" title={d.category}>
              {d.category}
            </span>
            <div className="relative h-4 flex-1" style={{ background: "var(--gridline)", borderRadius: 4 }}>
              <div
                className="h-4"
                style={{
                  width: `${pct}%`,
                  background: SERIES_COLORS[i % SERIES_COLORS.length],
                  borderRadius: 4,
                }}
              />
            </div>
            <span className="tabular w-24 shrink-0 text-right text-sm text-text-primary">
              {formatMoney(d.total, currency)}
            </span>
          </div>
        );
      })}
    </div>
  );
}
