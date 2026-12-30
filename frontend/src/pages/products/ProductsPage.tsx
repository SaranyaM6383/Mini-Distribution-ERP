import { useEffect, useState } from "react";
import { Plus, Search, X } from "lucide-react";
import type { Item } from "../../types/erp";
import { Actions, formatId, Status, Table } from "../../components/common/CommonUi";
import ProductDetailsPage from "./ProductDetailsPage";
import ProductFormPage from "./ProductFormPage";
import type { ProductFormValues } from "./ProductBasicStep";

type Props = {
  products: Item[];
  categories: Item[];
  initialCategoryFilter?: string;
  initialScreen?: "list" | "detail" | "add" | "edit";
  saving: boolean;
  onSaveProduct: (
    values: ProductFormValues,
    editingId?: number
  ) => Promise<Item | null>;
  onToggleStatus: (product: Item) => Promise<void>;
  onError: (message: string) => void;
};

export default function ProductsPage({
  products,
  categories,
  initialCategoryFilter = "all",
  initialScreen = "list",
  saving,
  onSaveProduct,
  onToggleStatus,
  onError,
}: Props) {
  const [screen, setScreen] = useState<"list" | "detail" | "add" | "edit">(
    initialScreen
  );
  const [selected, setSelected] = useState<Item | null>(null);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState(initialCategoryFilter);

  useEffect(() => {
    setCategoryFilter(initialCategoryFilter);
  }, [initialCategoryFilter]);

  useEffect(() => {
    setScreen(initialScreen);
  }, [initialScreen]);

  const filtered = products.filter((item) => {
    const query = search.trim().toLowerCase();
    const matchesSearch =
      !query ||
      item.name.toLowerCase().includes(query) ||
      formatId("PRD", item.id).toLowerCase().includes(query) ||
      String(item.id).includes(query);
    const matchesCategory =
      categoryFilter === "all" || (item.category ?? "") === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  if (screen === "detail" && selected) {
    const latest = products.find((p) => p.id === selected.id) ?? selected;
    return (
      <ProductDetailsPage
        product={latest}
        onBack={() => setScreen("list")}
        onEdit={(product) => {
          setSelected(product);
          setScreen("edit");
        }}
        onToggleStatus={() => void onToggleStatus(latest)}
      />
    );
  }

  if (screen === "add" || screen === "edit") {
    return (
      <ProductFormPage
        key={screen === "edit" ? `edit-${selected?.id}` : `add-${categoryFilter}`}
        initialProduct={screen === "edit" ? selected : null}
        defaultCategory={
          screen === "add" && categoryFilter !== "all" ? categoryFilter : ""
        }
        categories={categories}
        saving={saving}
        onSave={async (values) => {
          const saved = await onSaveProduct(
            values,
            screen === "edit" ? selected?.id : undefined
          );
          if (saved) {
            setSelected(saved);
            setScreen(screen === "edit" ? "detail" : "list");
          }
        }}
        onCancel={() =>
          setScreen(screen === "edit" && selected ? "detail" : "list")
        }
        onError={onError}
      />
    );
  }

  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Products</h2>
          <p>Browse your product catalog or add a new item.</p>
        </div>

        <button
          type="button"
          className="primary-button"
          onClick={() => {
            setSelected(null);
            setScreen("add");
          }}
        >
          <Plus size={18} />
          Add Product
        </button>
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Search size={18} />
          <input
            placeholder="Search by product name or ID..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        {categoryFilter !== "all" && (
          <button
            type="button"
            className="secondary-button"
            onClick={() => setCategoryFilter("all")}
          >
            Category: {categoryFilter}
            <X size={15} />
          </button>
        )}
      </div>

      <Table
        headers={["ID", "Product Name", "Category", "Stock", "Status", "Actions"]}
        rows={filtered.map((p) => [
          <span key={`prd-id-${p.id}`} className="id-cell">
            {formatId("PRD", p.id)}
          </span>,
          <button
            key={`product-name-${p.id}`}
            type="button"
            className="product-name-link"
            onClick={() => {
              setSelected(p);
              setScreen("detail");
            }}
          >
            {p.name}
          </button>,
          p.category ??
            categories.find((c) => c.id === p.categoryId)?.name ??
            "-",
          String(p.stock ?? 0),
          <Status key={`prd-status-${p.id}`} item={p} />,
          <Actions
            key={`prd-actions-${p.id}`}
            item={p}
            view={() => {
              setSelected(p);
              setScreen("detail");
            }}
            edit={() => {
              setSelected(p);
              setScreen("edit");
            }}
            toggle={() => void onToggleStatus(p)}
          />,
        ])}
      />
    </section>
  );
}
