import { Archive, Layers, Pencil, RotateCcw } from "lucide-react";
import type { Item } from "../../types/erp";
import { active, Status } from "../../components/common/CommonUi";

type Props = {
  category: Item;
  productCount: number;
  onSelect: (category: Item) => void;
  onEdit: (category: Item) => void;
  onToggle: (category: Item) => void;
};

export default function CategoryCard({
  category,
  productCount,
  onSelect,
  onEdit,
  onToggle,
}: Props) {
  return (
    <div
      className="category-card card-3d"
      role="button"
      tabIndex={0}
      onClick={() => onSelect(category)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect(category);
        }
      }}
    >
      <div className="category-card-top">
        <div className="category-card-icon">
          <Layers size={20} />
        </div>
        <div className="category-card-meta">
          <span className="category-card-code">#{category.id}</span>
          <Status item={category} />
        </div>
      </div>

      <h3 className="category-card-title">{category.name}</h3>

      <div className="category-card-footer">
        <span className="category-card-count">
          {productCount} {productCount === 1 ? "Product" : "Products"}
        </span>

        <div
          className="actions subtle-actions"
          onClick={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            className="icon-button"
            title="Edit category"
            aria-label={`Edit ${category.name}`}
            onClick={() => onEdit(category)}
          >
            <Pencil size={15} />
          </button>
          <button
            type="button"
            className="icon-button"
            title={active(category) ? "Archive category" : "Activate category"}
            aria-label={
              active(category)
                ? `Archive ${category.name}`
                : `Activate ${category.name}`
            }
            onClick={() => onToggle(category)}
          >
            {active(category) ? <Archive size={15} /> : <RotateCcw size={15} />}
          </button>
        </div>
      </div>
    </div>
  );
}
