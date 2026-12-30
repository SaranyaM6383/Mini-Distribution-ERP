import { useState } from "react";
import { Plus, Search } from "lucide-react";
import type { Item, Transaction } from "../../types/erp";
import { formatId } from "../../components/common/CommonUi";
import SalesTable from "./SalesTable";
import SaleDetailsPage from "./SaleDetailsPage";
import SaleFormPage from "./SaleFormPage";

type Props = {
  sales: Transaction[];
  customers: Item[];
  products: Item[];
  saving: boolean;
  onSaveSale: (payload: {
    customerId: number;
    paymentType: string;
    paidAmount: number;
    saleDate?: string;
    notes?: string;
    idempotencyKey: string;
    items: { productId: number; quantity: number; unitPrice: number }[];
  }) => Promise<boolean>;
  onError: (message: string) => void;
};

export default function SalesPage({
  sales,
  customers,
  products,
  saving,
  onSaveSale,
  onError,
}: Props) {
  const [screen, setScreen] = useState<"list" | "detail" | "create">("list");
  const [selected, setSelected] = useState<Transaction | null>(null);
  const [search, setSearch] = useState("");

  if (screen === "detail" && selected) {
    const latest = sales.find((s) => s.id === selected.id) ?? selected;
    return (
      <SaleDetailsPage
        sale={latest}
        customers={customers}
        products={products}
        onBack={() => setScreen("list")}
      />
    );
  }

  if (screen === "create") {
    return (
      <SaleFormPage
        customers={customers}
        products={products}
        saving={saving}
        onSave={async (payload) => {
          const ok = await onSaveSale(payload);
          if (ok) setScreen("list");
          return ok;
        }}
        onCancel={() => setScreen("list")}
        onError={onError}
      />
    );
  }

  const filtered = sales.filter((sale) => {
    const query = search.trim().toLowerCase();
    if (!query) return true;
    const customerName =
      customers.find((c) => c.id === sale.customerId)?.name ?? "";
    return (
      formatId("SL", sale.id).toLowerCase().includes(query) ||
      customerName.toLowerCase().includes(query) ||
      String(sale.paymentType ?? "").toLowerCase().includes(query) ||
      String(sale.invoiceNumber ?? "").toLowerCase().includes(query)
    );
  });

  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Sales</h2>
          <p>View sales invoices or create a Cash or Credit sale.</p>
        </div>

        <button
          type="button"
          className="primary-button"
          onClick={() => setScreen("create")}
        >
          <Plus size={17} />
          New Sale
        </button>
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Search size={18} />
          <input
            placeholder="Search by Sales ID, customer or type..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      </div>

      <SalesTable
        sales={filtered}
        customers={customers}
        onView={(sale) => {
          setSelected(sale);
          setScreen("detail");
        }}
      />
    </section>
  );
}
