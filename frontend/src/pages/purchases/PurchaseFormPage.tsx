import { useState } from "react";
import type { FormEvent } from "react";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import type { Item, Line } from "../../types/erp";
import { active, Field, money } from "../../components/common/CommonUi";

type Props = {
  suppliers: Item[];
  products: Item[];
  saving: boolean;
  onSave: (payload: {
    supplierId: number;
    purchaseDate?: string;
    notes?: string;
    idempotencyKey: string;
    items: { productId: number; quantity: number; unitPrice: number }[];
  }) => Promise<boolean>;
  onCancel: () => void;
  onError: (message: string) => void;
};

const emptyLine = (): Line => ({ productId: "", quantity: "1", unitPrice: "" });

export default function PurchaseFormPage({
  suppliers,
  products,
  saving,
  onSave,
  onCancel,
  onError,
}: Props) {
  const [supplierId, setSupplierId] = useState("");
  const [purchaseDate, setPurchaseDate] = useState(() =>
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
            updated.unitPrice = String(product.purchasePrice ?? "");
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

    if (!supplierId) {
      onError("Please select a supplier.");
      return;
    }

    if (
      lines.some(
        (line) =>
          !line.productId ||
          !Number.isInteger(Number(line.quantity)) ||
          Number(line.quantity) <= 0 ||
          Number(line.unitPrice) <= 0
      )
    ) {
      onError("Enter valid products, quantities and purchase prices.");
      return;
    }

    const ok = await onSave({
      supplierId: Number(supplierId),
      purchaseDate: purchaseDate
        ? new Date(`${purchaseDate}T00:00:00Z`).toISOString()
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
          <h2>New Purchase</h2>
          <p>Select supplier and add purchased products.</p>
        </div>

        <button
          type="button"
          className="secondary-button"
          onClick={onCancel}
        >
          <ArrowLeft size={17} />
          Back to Purchases
        </button>
      </div>

      <form onSubmit={(event) => void handleSubmit(event)}>
        <div className="form-grid">
          <Field label="Supplier">
            <select
              required
              value={supplierId}
              onChange={(event) => setSupplierId(event.target.value)}
            >
              <option value="">Select supplier</option>
              {suppliers.filter(active).map((supplier) => (
                <option key={supplier.id} value={supplier.id}>
                  {supplier.name}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Purchase Date">
            <input
              type="date"
              value={purchaseDate}
              onChange={(event) => setPurchaseDate(event.target.value)}
            />
          </Field>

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
                      {product.name}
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

              <Field label="Purchase Price">
                <input
                  type="number"
                  min="0.01"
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
              {saving ? "Saving..." : "Save Purchase"}
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
