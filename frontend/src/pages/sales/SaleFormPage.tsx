import { useState } from "react";
import type { FormEvent } from "react";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import type { Item, Line } from "../../types/erp";
import { active, Field, money } from "../../components/common/CommonUi";

type Props = {
  customers: Item[];
  products: Item[];
  saving: boolean;
  onSave: (payload: {
    customerId: number;
    paymentType: string;
    paidAmount: number;
    saleDate?: string;
    notes?: string;
    idempotencyKey: string;
    items: { productId: number; quantity: number; unitPrice: number }[];
  }) => Promise<boolean>;
  onCancel: () => void;
  onError: (message: string) => void;
};

const emptyLine = (): Line => ({ productId: "", quantity: "1", unitPrice: "" });

export default function SaleFormPage({
  customers,
  products,
  saving,
  onSave,
  onCancel,
  onError,
}: Props) {
  const [customerId, setCustomerId] = useState("");
  const [paymentType, setPaymentType] = useState("Cash");
  const [paidAmount, setPaidAmount] = useState("");
  const [saleDate, setSaleDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<Line[]>([emptyLine()]);
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    crypto.randomUUID()
  );

  function updateLine(index: number, key: keyof Line, value: string) {
    setLines((previous) =>
      previous.map((line, i) => {
        if (i !== index) return line;
        const updated = { ...line, [key]: value };
        if (key === "productId") {
          const product = products.find((p) => p.id === Number(value));
          if (product) {
            updated.unitPrice = String(product.sellingPrice ?? "");
          }
        }
        return updated;
      })
    );
  }

  const grandTotal = lines.reduce(
    (sum, line) =>
      sum + Number(line.quantity || 0) * Number(line.unitPrice || 0),
    0
  );

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    if (!customerId) {
      onError("Please select a customer.");
      return;
    }

    if (
      lines.some(
        (line) =>
          !line.productId ||
          !Number.isInteger(Number(line.quantity)) ||
          Number(line.quantity) <= 0 ||
          Number(line.unitPrice) < 0
      )
    ) {
      onError("Enter valid products, quantities and selling prices.");
      return;
    }

    const creditPaid =
      paymentType === "Credit" ? Number(paidAmount || 0) : grandTotal;
    if (
      paymentType === "Credit" &&
      (!Number.isFinite(creditPaid) ||
        creditPaid < 0 ||
        creditPaid > grandTotal)
    ) {
      onError("Paid amount must be between zero and the grand total.");
      return;
    }

    const ok = await onSave({
      customerId: Number(customerId),
      paymentType,
      paidAmount: paymentType === "Cash" ? grandTotal : creditPaid,
      saleDate: saleDate
        ? new Date(`${saleDate}T00:00:00Z`).toISOString()
        : undefined,
      notes: notes.trim() || undefined,
      idempotencyKey,
      items: lines.map((line) => ({
        productId: Number(line.productId),
        quantity: Number(line.quantity),
        unitPrice: Number(line.unitPrice),
      })),
    });

    if (ok) {
      setIdempotencyKey(crypto.randomUUID());
    }
  }

  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>New Sale</h2>
          <p>Select customer, payment type and products to sell.</p>
        </div>

        <button
          type="button"
          className="secondary-button"
          onClick={onCancel}
        >
          <ArrowLeft size={17} />
          Back to Sales
        </button>
      </div>

      <form onSubmit={(event) => void handleSubmit(event)}>
        <div className="form-grid">
          <Field label="Customer">
            <select
              required
              value={customerId}
              onChange={(event) => setCustomerId(event.target.value)}
            >
              <option value="">Select customer</option>
              {customers.filter(active).map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Payment Type">
            <select
              value={paymentType}
              onChange={(event) => {
                setPaymentType(event.target.value);
                if (event.target.value === "Cash") setPaidAmount("");
              }}
            >
              <option>Cash</option>
              <option>Credit</option>
            </select>
          </Field>

          <Field label="Sale Date">
            <input
              type="date"
              value={saleDate}
              onChange={(event) => setSaleDate(event.target.value)}
            />
          </Field>

          {paymentType === "Credit" && (
            <Field label="Paid Amount">
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={paidAmount}
                onChange={(event) => setPaidAmount(event.target.value)}
              />
            </Field>
          )}

          <Field label="Notes">
            <input
              placeholder="Optional notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
            />
          </Field>
        </div>

        <div className="line-list">
          {lines.map((line, index) => (
            <div className="line-row" key={index}>
              <Field label="Product">
                <select
                  required
                  value={line.productId}
                  onChange={(event) =>
                    updateLine(index, "productId", event.target.value)
                  }
                >
                  <option value="">Select product</option>
                  {products.filter(active).map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} — Stock: {product.stock ?? 0}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Quantity">
                <input
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={line.quantity}
                  onChange={(event) =>
                    updateLine(index, "quantity", event.target.value)
                  }
                />
              </Field>

              <Field label="Selling Price">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={line.unitPrice}
                  onChange={(event) =>
                    updateLine(index, "unitPrice", event.target.value)
                  }
                />
              </Field>

              <Field label="Line Total">
                <div className="calculated">
                  {money(Number(line.quantity) * Number(line.unitPrice))}
                </div>
              </Field>

              <button
                type="button"
                className="icon-button delete-button"
                disabled={lines.length === 1}
                onClick={() =>
                  setLines((previous) =>
                    previous.filter((_, i) => i !== index)
                  )
                }
              >
                <Trash2 size={18} />
              </button>
            </div>
          ))}
        </div>

        <div className="transaction-footer">
          <button
            type="button"
            className="secondary-button"
            onClick={() => setLines((previous) => [...previous, emptyLine()])}
          >
            <Plus size={17} />
            Add Product
          </button>

          <div className="transaction-total">
            <span>Grand Total</span>
            <strong>{money(grandTotal)}</strong>
            {paymentType === "Credit" && (
              <small>
                Balance:{" "}
                {money(Math.max(0, grandTotal - Number(paidAmount || 0)))}
              </small>
            )}
          </div>

          <div className="product-screen-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={onCancel}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="primary-button"
              disabled={saving}
            >
              {saving ? "Saving..." : "Save Sale"}
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
