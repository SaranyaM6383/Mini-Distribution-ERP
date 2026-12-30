import { ArrowLeft, Check } from "lucide-react";
import type { FormEvent } from "react";
import { Field } from "../../components/common/CommonUi";
import type { ProductFormValues } from "./ProductBasicStep";

type Props = {
  values: ProductFormValues;
  isEdit: boolean;
  saving: boolean;
  onChange: (patch: Partial<ProductFormValues>) => void;
  onBack: () => void;
  onSubmit: (event: FormEvent) => void;
};

export default function ProductDetailsStep({
  values,
  isEdit,
  saving,
  onChange,
  onBack,
  onSubmit,
}: Props) {
  return (
    <form onSubmit={onSubmit}>
      <div className="form-grid">
        <Field label="Product Name">
          <input
            required
            maxLength={200}
            placeholder="Enter product name"
            value={values.name}
            onChange={(event) => onChange({ name: event.target.value })}
          />
        </Field>

        <Field label="Unit">
          <select
            value={values.unit}
            onChange={(event) => onChange({ unit: event.target.value })}
          >
            <option>Piece</option>
            <option>Packet</option>
            <option>Bag</option>
            <option>Box</option>
            <option>Bottle</option>
            <option>Kg</option>
            <option>Litre</option>
          </select>
        </Field>

        <Field label="Purchase Price">
          <input
            type="number"
            min="0.01"
            step="0.01"
            required
            placeholder="0.00"
            value={values.purchasePrice}
            onChange={(event) =>
              onChange({ purchasePrice: event.target.value })
            }
          />
        </Field>

        <Field label="Selling Price">
          <input
            type="number"
            min="0.01"
            step="0.01"
            required
            placeholder="0.00"
            value={values.sellingPrice}
            onChange={(event) =>
              onChange({ sellingPrice: event.target.value })
            }
          />
        </Field>

        <Field label="Current Stock">
          <input
            type="text"
            readOnly
            value={`${values.stock} ${values.unit}`}
          />
        </Field>

        <Field label="Description">
          <input
            maxLength={300}
            placeholder="Optional description"
            value={values.description}
            onChange={(event) =>
              onChange({ description: event.target.value })
            }
          />
        </Field>
      </div>

      <p className="product-inventory-note">
        {isEdit
          ? "Stock is updated automatically through purchase and sale transactions."
          : "New products start with zero stock. Use Purchases to add stock."}
      </p>

      <div className="modal-actions">
        <button
          type="button"
          className="secondary-button"
          onClick={onBack}
          disabled={saving}
        >
          <ArrowLeft size={17} />
          Back
        </button>
        <button
          type="submit"
          className="primary-button"
          disabled={saving}
        >
          <Check size={17} />
          {saving
            ? "Saving..."
            : isEdit
              ? "Save Changes"
              : "Save Product"}
        </button>
      </div>
    </form>
  );
}
