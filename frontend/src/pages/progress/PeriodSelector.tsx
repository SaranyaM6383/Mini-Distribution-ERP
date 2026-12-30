import type { ProgressPeriod } from "../../types/erp";

type Props = {
  period: ProgressPeriod;
  onChange: (period: ProgressPeriod) => void;
};

const periods: { id: ProgressPeriod; label: string }[] = [
  { id: "daily", label: "Daily" },
  { id: "weekly", label: "Weekly" },
  { id: "monthly", label: "Monthly" },
];

export default function PeriodSelector({ period, onChange }: Props) {
  return (
    <div className="period-tabs" role="tablist" aria-label="Progress period">
      {periods.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={period === item.id}
          className={`period-tab ${period === item.id ? "active" : ""}`}
          onClick={() => onChange(item.id)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
