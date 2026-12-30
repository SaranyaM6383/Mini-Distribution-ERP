import { useState } from "react";
import { Plus, Search } from "lucide-react";
import type { Item } from "../../types/erp";
import { formatId } from "../../components/common/CommonUi";
import CategoriesTable from "./CategoriesTable";

type Props = {
  categories: Item[];
  products: Item[];
  togglingId?: number | null;
  onSelectCategory: (category: Item) => void;
  onAddCategory: () => void;
  onEditCategory: (category: Item) => void;
  onToggleCategory: (category: Item) => void;
};

export default function CategoriesPage({
  categories,
  products,
  togglingId = null,
  onSelectCategory,
  onAddCategory,
  onEditCategory,
  onToggleCategory,
}: Props) {
  const [search, setSearch] = useState("");

  const filtered = categories.filter((category) => {
    const query = search.trim().toLowerCase();
    if (!query) return true;
    return (
      category.name.toLowerCase().includes(query) ||
      formatId("CAT", category.id).toLowerCase().includes(query) ||
      String(category.code ?? "").toLowerCase().includes(query)
    );
  });

  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Categories</h2>
          <p>Select a category row to view its related products.</p>
        </div>

        <button
          type="button"
          className="primary-button"
          onClick={onAddCategory}
        >
          <Plus size={17} />
          Add Category
        </button>
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Search size={18} />
          <input
            placeholder="Search categories..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      </div>

      <CategoriesTable
        categories={filtered}
        products={products}
        togglingId={togglingId}
        onSelectCategory={onSelectCategory}
        onEditCategory={onEditCategory}
        onToggleCategory={onToggleCategory}
      />
    </section>
  );
}
