import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ProgressPoint } from "../../types/erp";
import { money } from "../../components/common/CommonUi";

type Props = {
  series: ProgressPoint[];
};

export default function ProgressChart({ series }: Props) {
  if (series.length === 0) {
    return (
      <div className="empty-state">
        <strong>No chart data available</strong>
        <span>Transactions will appear here once recorded.</span>
      </div>
    );
  }

  return (
    <div className="progress-charts-grid">
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Sales vs Purchases</h2>
            <p>Period-over-period comparison</p>
          </div>
        </div>

        <div className="chart-box">
          <ResponsiveContainer width="100%" height={290}>
            <BarChart data={series}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="label" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip formatter={(value) => money(Number(value ?? 0))} />
              <Legend />
              <Bar dataKey="sales" name="Sales" fill="#0f766e" radius={[6, 6, 0, 0]} />
              <Bar dataKey="purchases" name="Purchases" fill="#1e3a5f" radius={[6, 6, 0, 0]} />
              <Bar dataKey="collections" name="Collections" fill="#0284c7" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Sales Trend</h2>
            <p>Revenue trajectory over selected period</p>
          </div>
        </div>

        <div className="chart-box">
          <ResponsiveContainer width="100%" height={290}>
            <AreaChart data={series}>
              <defs>
                <linearGradient id="salesTrendGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0f766e" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#0f766e" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="label" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip formatter={(value) => money(Number(value ?? 0))} />
              <Legend />
              <Area
                type="monotone"
                dataKey="sales"
                name="Total Sales"
                stroke="#0f766e"
                strokeWidth={2.4}
                fillOpacity={1}
                fill="url(#salesTrendGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
