import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { ProgressData } from "../../types/erp";
import { money } from "../../components/common/CommonUi";

type DonutProps = {
  title: string;
  subtitle: string;
  centerLabel: string;
  centerSub: string;
  segments: { name: string; value: number; color: string }[];
  formatValue?: (val: number) => string;
};

function RadialDonutCard({
  title,
  subtitle,
  centerLabel,
  centerSub,
  segments,
  formatValue = (v) => String(v),
}: DonutProps) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const chartData =
    total > 0
      ? segments
      : [{ name: "No data", value: 1, color: "#e2e8f0" }];

  return (
    <div className="panel card-3d radial-card">
      <div className="radial-header">
        <h3>{title}</h3>
        <p>{subtitle}</p>
      </div>

      <div className="radial-chart-wrap">
        <ResponsiveContainer width="100%" height={180}>
          <PieChart>
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="name"
              innerRadius={54}
              outerRadius={76}
              paddingAngle={total > 0 ? 3 : 0}
              stroke="none"
            >
              {chartData.map((entry, idx) => (
                <Cell key={`${entry.name}-${idx}`} fill={entry.color} />
              ))}
            </Pie>
            {total > 0 && (
              <Tooltip formatter={(val) => formatValue(Number(val ?? 0))} />
            )}
          </PieChart>
        </ResponsiveContainer>

        <div className="radial-center">
          <strong>{centerLabel}</strong>
          <span>{centerSub}</span>
        </div>
      </div>

      <div className="radial-legend">
        {segments.map((seg) => (
          <div className="radial-legend-item" key={seg.name}>
            <span
              className="radial-dot"
              style={{ backgroundColor: seg.color }}
            />
            <span>{seg.name}</span>
            <strong>{formatValue(seg.value)}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function BusinessProgress({
  analytics,
}: {
  analytics: ProgressData;
}) {
  const { totals, inventorySummary } = analytics;

  const totalSales = totals.cashSales + totals.creditSales;
  const cashPct =
    totalSales > 0 ? Math.round((totals.cashSales / totalSales) * 100) : null;

  const totalReceivables = totals.collections + totals.outstanding;
  const collectionPct =
    totalReceivables > 0
      ? Math.round((totals.collections / totalReceivables) * 100)
      : null;

  const healthyProducts = Math.max(
    0,
    inventorySummary.totalProducts -
      inventorySummary.lowStockCount -
      inventorySummary.outOfStockCount
  );
  const stockPct =
    inventorySummary.totalProducts > 0
      ? Math.round((healthyProducts / inventorySummary.totalProducts) * 100)
      : null;

  return (
    <div className="radial-grid">
      <RadialDonutCard
        title="Sales Mix"
        subtitle="Cash vs Credit share of total sales"
        centerLabel={cashPct !== null ? `${cashPct}%` : money(totalSales)}
        centerSub={cashPct !== null ? "Cash Sales" : "No sales yet"}
        formatValue={money}
        segments={[
          { name: "Cash", value: totals.cashSales, color: "#0f766e" },
          { name: "Credit", value: totals.creditSales, color: "#d97706" },
        ]}
      />

      <RadialDonutCard
        title="Collection Progress"
        subtitle="Collected vs remaining outstanding"
        centerLabel={
          collectionPct !== null
            ? `${collectionPct}%`
            : money(totals.collections)
        }
        centerSub={collectionPct !== null ? "Collected" : "No receivables"}
        formatValue={money}
        segments={[
          { name: "Collected", value: totals.collections, color: "#0284c7" },
          { name: "Outstanding", value: totals.outstanding, color: "#1e3a5f" },
        ]}
      />

      <RadialDonutCard
        title="Inventory Health"
        subtitle="In-stock vs low/out-of-stock products"
        centerLabel={
          stockPct !== null
            ? `${stockPct}%`
            : `${inventorySummary.totalProducts}`
        }
        centerSub={stockPct !== null ? "Healthy Stock" : "Products"}
        segments={[
          { name: "In Stock", value: healthyProducts, color: "#16835b" },
          {
            name: "Low Stock",
            value: inventorySummary.lowStockCount,
            color: "#d97706",
          },
          {
            name: "Out of Stock",
            value: inventorySummary.outOfStockCount,
            color: "#dc2626",
          },
        ]}
      />
    </div>
  );
}
