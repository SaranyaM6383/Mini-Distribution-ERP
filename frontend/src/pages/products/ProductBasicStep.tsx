import { ArrowRight } from "lucide-react";
import type { FormEvent } from "react";
import type { Item } from "../../types/erp";
import { Field, formatId } from "../../components/common/CommonUi";
import CategorySearchSelect from "./CategorySearchSelect";

export type ProductFormValues = {
  id?: number;
  category: string;
  categoryId?: number;
  date: string;
  name: string;
  unit: string;
  purchasePrice: string;
  sellingPrice: string;
  stock: number;
  description: string;
};

type Props = {
  values: ProductFormValues;
  categories: Item[];
  isEdit: boolean;
  onChange: (patch: Partial<ProductFormValues>) => void;
  onNext: () => void;
  onCancel: () => void;
};

export default function ProductBasicStep({
  values,
  categories,
  isEdit,
  onChange,
  onNext,
  onCancel,
}: Props) {
  function submitStep(event: FormEvent) {
    event.preventDefault();
    onNext();
  }

  return (
    <form onSubmit={submitStep}>
      <div className="form-grid">
        <Field label="Product ID">
          <input
            type="text"
            readOnly
            value={
              isEdit && values.id
                ? formatId("PRD", values.id)
                : "Auto-generated"
            }
          />
        </Field>

        <Field label="Category">
          <CategorySearchSelect
            categories={categories}
            value={values.category}
            onChange={(category, categoryId) =>
              onChange({ category, categoryId })
            }
          />
        </Field>

        <Field label="Date">
          <input
            type="date"
            required
            value={values.date}
            onChange={(event) => onChange({ date: event.target.value })}
          />
        </Field>
      </div>

      <p className="product-inventory-note">
        Step 1 of 2: Select the category and record date, then continue to full
        product details.
      </p>

      <div className="modal-actions">
        <button
          type="button"
          className="secondary-button"
          onClick={onCancel}
        >
          Cancel
        </button>
        <button type="submit" className="primary-button">
          Save &amp; Next
          <ArrowRight size={17} />
        </button>
      </div>
    </form>
  );
}
