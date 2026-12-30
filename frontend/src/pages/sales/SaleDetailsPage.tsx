import { ArrowLeft, Receipt } from "lucide-react";
import type { Item, Transaction } from "../../types/erp";
import {
  dateText,
  formatId,
  money,
  Table,
} from "../../components/common/CommonUi";

type Props = {
  sale: Transaction;
  customers: Item[];
  products: Item[];
  onBack: () => void;
};

export default function SaleDetailsPage({
  sale,
  customers,
  products,
  onBack,
}: Props) {
  const customerName =
    customers.find((c) => c.id === sale.customerId)?.name ?? "-";
  const getProduct = (id?: number) =>
    products.find((p) => p.id === id)?.name ?? `Product #${id ?? "-"}`;

  const lines =
    sale.items && sale.items.length > 0
      ? sale.items.map((item) => ({
          id: item.id,
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalAmount: item.totalAmount,
        }))
      : sale.productId
        ? [
            {
              id: 0,
              productId: sale.productId,
              quantity: sale.quantity ?? 0,
              unitPrice: sale.unitPrice ?? 0,
              totalAmount: sale.grandTotal ?? sale.totalAmount ?? 0,
            },
          ]
        : [];

  const grandTotal = sale.grandTotal ?? sale.totalAmount ?? 0;
  const paidAmount =
    sale.paidAmount ?? (sale.paymentType === "Cash" ? grandTotal : 0);
  const balanceAmount =
    sale.balanceAmount ?? Math.max(0, grandTotal - paidAmount);

  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Sales Details</h2>
          <p>
            {formatId("SL", sale.id)}
            {sale.invoiceNumber ? ` · ${sale.invoiceNumber}` : ""}
          </p>
        </div>

        <button
          type="button"
          className="secondary-button"
          onClick={onBack}
        >
          <ArrowLeft size={17} />
          Back to Sales
        </button>
      </div>

      <div className="product-detail-heading">
        <div className="product-detail-icon">
          <Receipt size={22} />
        </div>
        <div>
          <h3>{customerName}</h3>
          <span>
            {formatId("SL", sale.id)} · {dateText(sale.saleDate)} ·{" "}
            {sale.paymentType || "Cash"} Sale
          </span>
        </div>
        <div className="transaction-total">
          <span>Grand Total</span>
          <strong>{money(grandTotal)}</strong>
        </div>
      </div>

      <Table
        headers={["Product", "Quantity", "Selling Rate", "Total"]}
        rows={lines.map((line) => [
          getProduct(line.productId),
          String(line.quantity),
          money(line.unitPrice),
          money(line.totalAmount),
        ])}
      />

      <div className="invoice-summary">
        <div>
          <span>Payment Type</span>
          <strong>{sale.paymentType || "Cash"}</strong>
        </div>
        <div>
          <span>Paid Amount</span>
          <strong>{money(paidAmount)}</strong>
        </div>
        <div>
          <span>Balance Amount</span>
          <strong>{money(balanceAmount)}</strong>
        </div>
        <div>
          <span>Grand Total</span>
          <strong>{money(grandTotal)}</strong>
        </div>
      </div>
    </section>
  );
}
