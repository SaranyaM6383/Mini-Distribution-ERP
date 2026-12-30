import { useState } from "react";
import { Plus, Search } from "lucide-react";
import type { Item, Transaction } from "../../types/erp";
import { formatId } from "../../components/common/CommonUi";
import PurchasesTable from "./PurchasesTable";
import PurchaseDetailsPage from "./PurchaseDetailsPage";
import PurchaseFormPage from "./PurchaseFormPage";

type Props = {
  purchases: Transaction[];
  suppliers: Item[];
  products: Item[];
  saving: boolean;
  onSavePurchase: (payload: {
    supplierId: number;
    purchaseDate?: string;
    notes?: string;
    idempotencyKey: string;
    items: { productId: number; quantity: number; unitPrice: number }[];
  }) => Promise<boolean>;
  onError: (message: string) => void;
};

export default function PurchasesPage({
  purchases,
  suppliers,
  products,
  saving,
  onSavePurchase,
  onError,
}: Props) {
  const [screen, setScreen] = useState<"list" | "detail" | "create">("list");
  const [selected, setSelected] = useState<Transaction | null>(null);
  const [search, setSearch] = useState("");

  if (screen === "detail" && selected) {
    const latest = purchases.find((p) => p.id === selected.id) ?? selected;
    return (
      <PurchaseDetailsPage
        purchase={latest}
        suppliers={suppliers}
        products={products}
        onBack={() => setScreen("list")}
      />
    );
  }

  if (screen === "create") {
    return (
      <PurchaseFormPage
        suppliers={suppliers}
        products={products}
        saving={saving}
        onSave={async (payload) => {
          const ok = await onSavePurchase(payload);
          if (ok) setScreen("list");
          return ok;
        }}
        onCancel={() => setScreen("list")}
        onError={onError}
      />
    );
  }

  const filtered = purchases.filter((purchase) => {
    const query = search.trim().toLowerCase();
    if (!query) return true;
    const supplierName =
      suppliers.find((s) => s.id === purchase.supplierId)?.name ?? "";
    return (
      formatId("PC", purchase.id).toLowerCase().includes(query) ||
      supplierName.toLowerCase().includes(query) ||
      String(purchase.invoiceNumber ?? "").toLowerCase().includes(query)
    );
  });

  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Purchases</h2>
          <p>View purchase history or record a new supplier purchase.</p>
        </div>

        <button
          type="button"
          className="primary-button"
          onClick={() => setScreen("create")}
        >
          <Plus size={17} />
          New Purchase
        </button>
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Search size={18} />
          <input
            placeholder="Search by Purchase ID or supplier..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      </div>

      <PurchasesTable
        purchases={filtered}
        suppliers={suppliers}
        onView={(purchase) => {
          setSelected(purchase);
          setScreen("detail");
        }}
      />
    </section>
  );
}
