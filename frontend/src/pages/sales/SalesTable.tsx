import { Eye, Receipt } from "lucide-react";
import type { Item, Transaction } from "../../types/erp";
import { dateText, formatId, money } from "../../components/common/CommonUi";

type Props = {
  sales: Transaction[];
  customers: Item[];
  onView: (sale: Transaction) => void;
};

export default function SalesTable({ sales, customers, onView }: Props) {
  if (sales.length === 0) {
    return (
      <div className="empty-state">
        <Receipt size={30} strokeWidth={1.4} />
        <strong>No sales found</strong>
        <span>Click New Sale to create a Cash or Credit invoice.</span>
      </div>
    );
  }

  const getCustomer = (id?: number) =>
    customers.find((c) => c.id === id)?.name ?? "-";

  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>Sales ID</th>
            <th>Customer</th>
            <th>Date</th>
            <th>Type</th>
            <th>Total</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {sales.map((sale) => (
            <tr
              key={sale.id}
              className="clickable-row"
              onClick={() => onView(sale)}
            >
              <td>
                <button
                  type="button"
                  className="product-name-link id-cell"
                  onClick={(event) => {
                    event.stopPropagation();
                    onView(sale);
                  }}
                >
                  {formatId("SL", sale.id)}
                </button>
              </td>
              <td>{getCustomer(sale.customerId)}</td>
              <td>{dateText(sale.saleDate)}</td>
              <td>
                <span
                  className={`status ${
                    sale.paymentType === "Credit" ? "inactive" : "active"
                  }`}
                >
                  {sale.paymentType || "Cash"}
                </span>
              </td>
              <td>
                <strong>{money(sale.grandTotal ?? sale.totalAmount)}</strong>
              </td>
              <td onClick={(event) => event.stopPropagation()}>
                <button
                  type="button"
                  className="action-btn view"
                  title="View"
                  aria-label={`View ${formatId("SL", sale.id)} details`}
                  onClick={() => onView(sale)}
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
