import {
  ArrowDownRight,
  ArrowUpRight,
  Boxes,
  CreditCard,
  Receipt,
  ShoppingCart,
  TrendingUp,
  Wallet,
} from "lucide-react";
import type { ProgressData } from "../../types/erp";
import { money } from "../../components/common/CommonUi";

function GrowthBadge({ value }: { value: number }) {
  const positive = value >= 0;
  return (
    <span className={`growth-badge ${positive ? "up" : "down"}`}>
      {positive ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
      {positive ? "+" : ""}
      {value}% vs prev
    </span>
  );
}

export default function ProgressCards({ data }: { data: ProgressData }) {
  const {
    totals,
    currentPeriod,
    highestSalesPeriod,
    lowestSalesPeriod,
    averageRates,
    inventorySummary,
  } = data;

  return (
    <>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">
            <Receipt size={22} />
          </div>
          <p>Sales ({currentPeriod.label})</p>
          <h3>{money(currentPeriod.sales)}</h3>
          <div className="stat-sub">
            <span>Total: {money(totals.sales)}</span>
            <GrowthBadge value={currentPeriod.salesGrowthPct} />
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <ShoppingCart size={22} />
          </div>
          <p>Purchases ({currentPeriod.label})</p>
          <h3>{money(currentPeriod.purchases)}</h3>
          <div className="stat-sub">
            <span>Total: {money(totals.purchases)}</span>
            <GrowthBadge value={currentPeriod.purchasesGrowthPct} />
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <Wallet size={22} />
          </div>
          <p>Collections ({currentPeriod.label})</p>
          <h3>{money(currentPeriod.collections)}</h3>
          <div className="stat-sub">
            <span>Total: {money(totals.collections)}</span>
            <GrowthBadge value={currentPeriod.collectionsGrowthPct} />
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <CreditCard size={22} />
          </div>
          <p>Outstanding Balance</p>
          <h3>{money(totals.outstanding)}</h3>
          <div className="stat-sub">
            <span>Cash: {money(totals.cashSales)}</span>
            <span>Credit: {money(totals.creditSales)}</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <Boxes size={22} />
          </div>
          <p>Inventory Summary</p>
          <h3>{inventorySummary.totalStockUnits} Units</h3>
          <div className="stat-sub">
            <span>
              {inventorySummary.activeProducts}/{inventorySummary.totalProducts} active
            </span>
            <span>Value: {money(inventorySummary.stockValue)}</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <TrendingUp size={22} />
          </div>
          <p>Average Rates &amp; Extremes</p>
          <h3>
            {money(averageRates.purchaseRate)} / {money(averageRates.sellingRate)}
          </h3>
          <div className="stat-sub">
            <span>
              High:{" "}
              {highestSalesPeriod
                ? `${highestSalesPeriod.label} (${money(highestSalesPeriod.amount)})`
                : "-"}
            </span>
            <span>
              Low:{" "}
              {lowestSalesPeriod
                ? `${lowestSalesPeriod.label} (${money(lowestSalesPeriod.amount)})`
                : "-"}
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
