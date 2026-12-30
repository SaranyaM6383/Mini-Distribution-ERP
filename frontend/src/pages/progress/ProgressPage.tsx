import { useCallback, useEffect, useState } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { fetchProgress } from "../../services/analyticsApi";
import type { ProgressData, ProgressPeriod } from "../../types/erp";
import { money, Table } from "../../components/common/CommonUi";
import PeriodSelector from "./PeriodSelector";
import ProgressCards from "./ProgressCards";
import ProgressChart from "./ProgressChart";

export default function ProgressPage() {
  const [period, setPeriod] = useState<ProgressPeriod>("daily");
  const [data, setData] = useState<ProgressData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (selectedPeriod: ProgressPeriod) => {
    setLoading(true);
    setError("");
    try {
      const result = await fetchProgress(selectedPeriod);
      setData(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load progress data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(period);
  }, [period, load]);

  return (
    <div className="progress-page">
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Business Progress</h2>
            <p>
              Track sales, purchases, collections, cash vs credit, and stock
              performance.
            </p>
          </div>

          <div className="product-screen-actions">
            <PeriodSelector period={period} onChange={setPeriod} />
            <button
              type="button"
              className="secondary-button"
              onClick={() => void load(period)}
              disabled={loading}
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>
        </div>
      </section>

      {error && (
        <div className="warning">
          <AlertCircle size={18} />
          <span>{error}</span>
          <button
            type="button"
            className="secondary-button"
            onClick={() => void load(period)}
          >
            Retry
          </button>
        </div>
      )}

      {loading && !data ? (
        <div className="loading-bar">Loading business progress...</div>
      ) : data ? (
        <>
          <ProgressCards data={data} />
          <ProgressChart series={data.series} />

          <section className="panel">
            <div className="panel-heading">
              <div>
                <h2>Top-Selling Products</h2>
                <p>Ranked by revenue across recorded sales</p>
              </div>
              <span className="category-card-code">
                Low Stock: {data.inventorySummary.lowStockCount} · Out of Stock:{" "}
                {data.inventorySummary.outOfStockCount}
              </span>
            </div>

            <Table
              headers={["Product", "Units Sold", "Total Revenue"]}
              rows={data.topProducts.map((item) => [
                item.name,
                String(item.quantitySold),
                money(item.revenue),
              ])}
            />
          </section>
        </>
      ) : null}
    </div>
  );
}
