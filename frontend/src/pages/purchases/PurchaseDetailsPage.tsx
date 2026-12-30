import { ArrowLeft, ShoppingCart } from "lucide-react";
import type { Item, Transaction } from "../../types/erp";
import {
  dateText,
  formatId,
  money,
  Table,
} from "../../components/common/CommonUi";

type Props = {
  purchase: Transaction;
  suppliers: Item[];
  products: Item[];
  onBack: () => void;
};

export default function PurchaseDetailsPage({
  purchase,
  suppliers,
  products,
  onBack,
}: Props) {
  const supplierName =
    suppliers.find((s) => s.id === purchase.supplierId)?.name ?? "-";
  const getProduct = (id?: number) =>
    products.find((p) => p.id === id)?.name ?? `Product #${id ?? "-"}`;

  const lines =
    purchase.items && purchase.items.length > 0
      ? purchase.items.map((item) => ({
          id: item.id,
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalAmount: item.totalAmount,
        }))
      : purchase.productId
        ? [
            {
              id: 0,
              productId: purchase.productId,
              quantity: purchase.quantity ?? 0,
              unitPrice: purchase.unitPrice ?? 0,
              totalAmount:
                purchase.grandTotal ?? purchase.totalAmount ?? 0,
            },
          ]
        : [];

  const grandTotal = purchase.grandTotal ?? purchase.totalAmount ?? 0;

  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Purchase Details</h2>
          <p>
            {formatId("PC", purchase.id)}
            {purchase.invoiceNumber ? ` · ${purchase.invoiceNumber}` : ""}
          </p>
        </div>

        <button
          type="button"
          className="secondary-button"
          onClick={onBack}
        >
          <ArrowLeft size={17} />
          Back to Purchases
        </button>
      </div>

      <div className="product-detail-heading">
        <div className="product-detail-icon">
          <ShoppingCart size={22} />
        </div>
        <div>
          <h3>{supplierName}</h3>
          <span>
            {formatId("PC", purchase.id)} · Purchased on{" "}
            {dateText(purchase.purchaseDate)}
          </span>
        </div>
        <div className="transaction-total">
          <span>Grand Total</span>
          <strong>{money(grandTotal)}</strong>
        </div>
      </div>

      <Table
        headers={["Product", "Quantity", "Purchase Rate", "Total"]}
        rows={lines.map((line) => [
          getProduct(line.productId),
          String(line.quantity),
          money(line.unitPrice),
          money(line.totalAmount),
        ])}
      />

      <div className="invoice-summary">
        <div>
          <span>Items Count</span>
          <strong>{lines.length}</strong>
        </div>
        <div>
          <span>Notes</span>
          <strong>{purchase.notes || "-"}</strong>
        </div>
        <div>
          <span>Invoice Total</span>
          <strong>{money(grandTotal)}</strong>
        </div>
      </div>
    </section>
  );
}
