import { Eye, Layers, Pencil, Power } from "lucide-react";
import type { Item } from "../../types/erp";
import { active, formatId, Status } from "../../components/common/CommonUi";

type Props = {
  categories: Item[];
  products: Item[];
  togglingId?: number | null;
  onSelectCategory: (category: Item) => void;
  onEditCategory: (category: Item) => void;
  onToggleCategory: (category: Item) => void;
};

export default function CategoriesTable({
  categories,
  products,
  togglingId = null,
  onSelectCategory,
  onEditCategory,
  onToggleCategory,
}: Props) {
  if (categories.length === 0) {
    return (
      <div className="empty-state">
        <Layers size={30} strokeWidth={1.4} />
        <strong>No categories found</strong>
        <span>Click Add Category to create your first product group.</span>
      </div>
    );
  }

  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>Category ID</th>
            <th>Category Name</th>
            <th>Product Count</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {categories.map((category) => {
            const count = products.filter(
              (product) =>
                (product.category ?? "").toLowerCase() ===
                  category.name.toLowerCase() ||
                product.categoryId === category.id
            ).length;

            return (
              <tr
                key={category.id}
                className="clickable-row"
                onClick={() => onSelectCategory(category)}
              >
                <td className="id-cell">{formatId("CAT", category.id)}</td>
                <td>
                  <strong className="row-title">{category.name}</strong>
                </td>
                <td>
                  {count} {count === 1 ? "Product" : "Products"}
                </td>
                <td>
                  <Status item={category} />
                </td>
                <td onClick={(event) => event.stopPropagation()}>
                  <div className="actions">
                    <button
                      type="button"
                      className="action-btn view"
                      title="View"
                      aria-label={`View ${category.name} products`}
                      onClick={() => onSelectCategory(category)}
                    >
                      <Eye size={16} />
                    </button>
                    <button
                      type="button"
                      className="action-btn edit"
                      title="Edit"
                      aria-label={`Edit ${category.name}`}
                      onClick={() => onEditCategory(category)}
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      className={`action-btn ${
                        active(category) ? "deactivate" : "activate"
                      }`}
                      disabled={togglingId === category.id}
                      title={active(category) ? "Deactivate" : "Activate"}
                      aria-label={
                        active(category)
                          ? `Deactivate ${category.name}`
                          : `Activate ${category.name}`
                      }
                      onClick={() => onToggleCategory(category)}
                    >
                      <Power size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
