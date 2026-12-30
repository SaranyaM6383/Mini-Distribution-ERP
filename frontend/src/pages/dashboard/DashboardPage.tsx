import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Receipt,
  RefreshCw,
  ShoppingCart,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { fetchProgress } from "../../services/analyticsApi";
import type {
  Item,
  Page,
  ProgressData,
  ProgressPeriod,
  Transaction,
} from "../../types/erp";
import { dateText, money, Table } from "../../components/common/CommonUi";
import PeriodSelector from "../progress/PeriodSelector";
import ProgressChart from "../progress/ProgressChart";
import BusinessProgress from "./BusinessProgress";

type Props = {
  products: Item[];
  customers: Item[];
  suppliers: Item[];
  purchases: Transaction[];
  sales: Transaction[];
  collections: Transaction[];
  onNavigate: (page: Page) => void;
};

function GrowthBadge({ value }: { value: number }) {
  const positive = value >= 0;
  return (
    <span className={`growth-badge ${positive ? "up" : "down"}`}>
      {positive ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
      {positive ? "+" : ""}
      {value}%
    </span>
  );
}

export default function DashboardPage({
  products,
  customers,
  suppliers,
  purchases,
  sales,
  collections,
  onNavigate,
}: Props) {
  const [period, setPeriod] = useState<ProgressPeriod>("daily");
  const [analytics, setAnalytics] = useState<ProgressData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAnalytics = useCallback(async (selected: ProgressPeriod) => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchProgress(selected);
      setAnalytics(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load analytics."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAnalytics(period);
  }, [period, loadAnalytics]);

  const fallbackSales = sales.reduce(
    (sum, s) => sum + (s.grandTotal ?? s.totalAmount ?? 0),
    0
  );
  const fallbackPurchases = purchases.reduce(
    (sum, p) => sum + (p.grandTotal ?? p.totalAmount ?? 0),
    0
  );
  const fallbackCollections = collections.reduce(
    (sum, c) => sum + (c.amount ?? 0),
    0
  );
  const fallbackOutstanding = customers.reduce(
    (sum, c) => sum + (c.outstandingAmount ?? 0),
    0
  );

  const totalSales = analytics?.totals.sales ?? fallbackSales;
  const totalPurchases = analytics?.totals.purchases ?? fallbackPurchases;
  const totalCollections = analytics?.totals.collections ?? fallbackCollections;
  const totalOutstanding = analytics?.totals.outstanding ?? fallbackOutstanding;

  const lowStockProducts = products
    .filter((p) => (p.stock ?? 0) <= 10)
    .sort((a, b) => (a.stock ?? 0) - (b.stock ?? 0))
    .slice(0, 6);

  const getCustomer = (id?: number) =>
    customers.find((c) => c.id === id)?.name ?? "-";
  const getSupplier = (id?: number) =>
    suppliers.find((s) => s.id === id)?.name ?? "-";

  const recentTransactions = [
    ...purchases.map((p) => ({
      type: "Purchase",
      ref: p.invoiceNumber ?? `#${p.id}`,
      date: p.purchaseDate ?? "",
      party: getSupplier(p.supplierId),
      amount: p.grandTotal ?? p.totalAmount ?? 0,
    })),
    ...sales.map((s) => ({
      type: `Sale (${s.paymentType ?? "Cash"})`,
      ref: s.invoiceNumber ?? `#${s.id}`,
      date: s.saleDate ?? "",
      party: getCustomer(s.customerId),
      amount: s.grandTotal ?? s.totalAmount ?? 0,
    })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6);

  const todayText = new Date().toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="dashboard-stack">
      <section className="hero">
        <div>
          <span className="eyebrow">BUSINESS OVERVIEW · {todayText}</span>
          <h2>Welcome to Mini ERP</h2>
          <p>
            Track sales, purchases, collections, stock alerts and customer
            balances at a glance.
          </p>
        </div>

        <div className="hero-controls">
          <PeriodSelector period={period} onChange={setPeriod} />
          <button
            type="button"
            className="hero-refresh"
            onClick={() => void loadAnalytics(period)}
            disabled={loading}
            title="Refresh analytics"
          >
            <RefreshCw size={16} />
          </button>
        </div>
      </section>

      {error && (
        <div className="warning">
          <AlertCircle size={18} />
          <span>{error}</span>
          <button
            type="button"
            className="secondary-button"
            onClick={() => void loadAnalytics(period)}
          >
            Retry
          </button>
        </div>
      )}

      <div className="stats-grid dashboard-kpi-grid">
        <div className="stat-card card-3d">
          <div className="stat-icon">
            <Receipt size={22} />
          </div>
          <p>Total Sales</p>
          <h3>{money(totalSales)}</h3>
          {analytics && (
            <div className="stat-sub">
              <span>
                {analytics.currentPeriod.label}:{" "}
                {money(analytics.currentPeriod.sales)}
              </span>
              <GrowthBadge value={analytics.currentPeriod.salesGrowthPct} />
            </div>
          )}
        </div>

        <div className="stat-card card-3d">
          <div className="stat-icon">
            <ShoppingCart size={22} />
          </div>
          <p>Total Purchases</p>
          <h3>{money(totalPurchases)}</h3>
          {analytics && (
            <div className="stat-sub">
              <span>
                {analytics.currentPeriod.label}:{" "}
                {money(analytics.currentPeriod.purchases)}
              </span>
              <GrowthBadge value={analytics.currentPeriod.purchasesGrowthPct} />
            </div>
          )}
        </div>

        <div className="stat-card card-3d">
          <div className="stat-icon">
            <Wallet size={22} />
          </div>
          <p>Collections</p>
          <h3>{money(totalCollections)}</h3>
          {analytics && (
            <div className="stat-sub">
              <span>
                {analytics.currentPeriod.label}:{" "}
                {money(analytics.currentPeriod.collections)}
              </span>
              <GrowthBadge
                value={analytics.currentPeriod.collectionsGrowthPct}
              />
            </div>
          )}
        </div>

        <div className="stat-card card-3d">
          <div className="stat-icon">
            <TrendingUp size={22} />
          </div>
          <p>Outstanding Amount</p>
          <h3>{money(totalOutstanding)}</h3>
          <div className="stat-sub">
            <span>
              High:{" "}
              {analytics?.highestSalesPeriod
                ? `${analytics.highestSalesPeriod.label} (${money(analytics.highestSalesPeriod.amount)})`
                : "-"}
            </span>
            <span>
              Low:{" "}
              {analytics?.lowestSalesPeriod
                ? `${analytics.lowestSalesPeriod.label} (${money(analytics.lowestSalesPeriod.amount)})`
                : "-"}
            </span>
          </div>
        </div>
      </div>

      {loading && !analytics ? (
        <div className="skeleton-grid" aria-label="Loading analytics">
          <div className="skeleton-card" />
          <div className="skeleton-card" />
          <div className="skeleton-card" />
        </div>
      ) : analytics ? (
        <>
          <BusinessProgress analytics={analytics} />
          <ProgressChart series={analytics.series} />
        </>
      ) : null}

      <div className="dashboard-two-col">
        <section className="panel card-3d">
          <div className="panel-heading">
            <div>
              <h2>Top Selling Products</h2>
              <p>Best performers by sales revenue</p>
            </div>
            <button
              type="button"
              className="secondary-button"
              onClick={() => onNavigate("Products")}
            >
              View Products
            </button>
          </div>

          <Table
            headers={["Product", "Units Sold", "Revenue"]}
            rows={(analytics?.topProducts ?? []).map((item) => [
              item.name,
              String(item.quantitySold),
              money(item.revenue),
            ])}
          />
        </section>

        <section className="panel card-3d">
          <div className="panel-heading">
            <div>
              <h2>Low-Stock Alerts</h2>
              <p>Products with 10 or fewer units left</p>
            </div>
            <button
              type="button"
              className="secondary-button"
              onClick={() => onNavigate("Inventory")}
            >
              View Inventory
            </button>
          </div>

          <Table
            headers={["Product", "Category", "Stock", "Alert"]}
            rows={lowStockProducts.map((p) => {
              const qty = p.stock ?? 0;
              return [
                p.name,
                p.category || "-",
                String(qty),
                <span
                  key={`alert-${p.id}`}
                  className="status inactive"
                >
                  <AlertTriangle size={12} style={{ marginRight: 4 }} />
                  {qty <= 0 ? "Out of Stock" : "Low Stock"}
                </span>,
              ];
            })}
          />
        </section>
      </div>

      <section className="panel card-3d">
        <div className="panel-heading">
          <div>
            <h2>Recent Transactions</h2>
            <p>Latest purchases and sales recorded in your workspace</p>
          </div>
        </div>

        <Table
          headers={["Type", "Reference", "Date", "Party", "Amount"]}
          rows={recentTransactions.map((tx) => [
            tx.type,
            tx.ref,
            dateText(tx.date),
            tx.party,
            money(tx.amount),
          ])}
        />
      </section>
    </div>
  );
}
