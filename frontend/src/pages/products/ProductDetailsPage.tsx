import { Archive, ArrowLeft, Package, Pencil, RotateCcw } from "lucide-react";
import type { Item } from "../../types/erp";
import { active, formatId, money, Status } from "../../components/common/CommonUi";

type Props = {
  product: Item;
  onBack: () => void;
  onEdit: (product: Item) => void;
  onToggleStatus: () => void;
};

export default function ProductDetailsPage({
  product,
  onBack,
  onEdit,
  onToggleStatus,
}: Props) {
  return (
    <section className="panel product-detail-panel">
      <div className="panel-heading">
        <div>
          <h2>Product Details</h2>
          <p>Pricing, stock, and status information</p>
        </div>
        <div className="product-screen-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={onBack}
          >
            <ArrowLeft size={17} />
            Back
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={onToggleStatus}
          >
            {active(product) ? <Archive size={16} /> : <RotateCcw size={16} />}
            {active(product) ? "Deactivate" : "Activate"}
          </button>
          <button
            type="button"
            className="primary-button"
            onClick={() => onEdit(product)}
          >
            <Pencil size={17} />
            Edit Product
          </button>
        </div>
      </div>

      <div className="product-detail-heading">
        <div className="product-detail-icon">
          <Package size={23} />
        </div>
        <div>
          <h3>{product.name}</h3>
          <span>{formatId("PRD", product.id)}</span>
        </div>
        <Status item={product} />
      </div>

      <div className="detail-grid">
        <span>Category</span>
        <strong>{product.category || "-"}</strong>
        <span>Unit</span>
        <strong>{product.unit || "Piece"}</strong>
        <span>Purchase Price</span>
        <strong>{money(product.purchasePrice)}</strong>
        <span>Selling Price</span>
        <strong>{money(product.sellingPrice)}</strong>
        <span>Available Stock</span>
        <strong>{product.stock ?? 0}</strong>
        <span>Description</span>
        <strong>{product.description || "-"}</strong>
      </div>

      <p className="product-inventory-note">
        Stock changes are recorded automatically through purchase and sale
        transactions.
      </p>
    </section>
  );
}
