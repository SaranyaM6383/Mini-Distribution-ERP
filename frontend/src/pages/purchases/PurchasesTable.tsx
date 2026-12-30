import { Eye, ShoppingCart } from "lucide-react";
import type { Item, Transaction } from "../../types/erp";
import { dateText, formatId, money } from "../../components/common/CommonUi";

type Props = {
  purchases: Transaction[];
  suppliers: Item[];
  onView: (purchase: Transaction) => void;
};

export default function PurchasesTable({
  purchases,
  suppliers,
  onView,
}: Props) {
  if (purchases.length === 0) {
    return (
      <div className="empty-state">
        <ShoppingCart size={30} strokeWidth={1.4} />
        <strong>No purchases found</strong>
        <span>Click New Purchase to record stock received from a supplier.</span>
      </div>
    );
  }

  const getSupplier = (id?: number) =>
    suppliers.find((s) => s.id === id)?.name ?? "-";

  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>Purchase ID</th>
            <th>Supplier</th>
            <th>Date</th>
            <th>Total Amount</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {purchases.map((purchase) => (
            <tr
              key={purchase.id}
              className="clickable-row"
              onClick={() => onView(purchase)}
            >
              <td>
                <button
                  type="button"
                  className="product-name-link id-cell"
                  onClick={(event) => {
                    event.stopPropagation();
                    onView(purchase);
                  }}
                >
                  {formatId("PC", purchase.id)}
                </button>
              </td>
              <td>{getSupplier(purchase.supplierId)}</td>
              <td>{dateText(purchase.purchaseDate)}</td>
              <td>
                <strong>
                  {money(purchase.grandTotal ?? purchase.totalAmount)}
                </strong>
              </td>
              <td onClick={(event) => event.stopPropagation()}>
                <button
                  type="button"
                  className="action-btn view"
                  title="View"
                  aria-label={`View ${formatId("PC", purchase.id)} details`}
                  onClick={() => onView(purchase)}
                >
                  <Eye size={16} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
