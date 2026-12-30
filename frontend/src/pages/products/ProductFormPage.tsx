import { useState } from "react";
import type { FormEvent } from "react";
import { ArrowLeft } from "lucide-react";
import type { Item } from "../../types/erp";
import ProductBasicStep from "./ProductBasicStep";
import type { ProductFormValues } from "./ProductBasicStep";
import ProductDetailsStep from "./ProductDetailsStep";

type Props = {
  initialProduct: Item | null;
  defaultCategory?: string;
  categories: Item[];
  saving: boolean;
  onSave: (values: ProductFormValues) => Promise<void>;
  onCancel: () => void;
  onError: (message: string) => void;
};

export default function ProductFormPage({
  initialProduct,
  defaultCategory = "",
  categories,
  saving,
  onSave,
  onCancel,
  onError,
}: Props) {
  const isEdit = Boolean(initialProduct);
  const [step, setStep] = useState<1 | 2>(1);

  const [values, setValues] = useState<ProductFormValues>(() => ({
    id: initialProduct?.id,
    category: initialProduct?.category ?? defaultCategory,
    date: new Date().toISOString().slice(0, 10),
    name: initialProduct?.name ?? "",
    unit: initialProduct?.unit ?? "Piece",
    purchasePrice:
      initialProduct?.purchasePrice !== undefined
        ? String(initialProduct.purchasePrice)
        : "",
    sellingPrice:
      initialProduct?.sellingPrice !== undefined
        ? String(initialProduct.sellingPrice)
        : "",
    stock: initialProduct?.stock ?? 0,
    description: initialProduct?.description ?? "",
  }));

  function updateValues(patch: Partial<ProductFormValues>) {
    setValues((previous) => ({ ...previous, ...patch }));
  }

  function handleNext() {
    if (!values.date) {
      onError("Please select a date.");
      return;
    }
    setStep(2);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    if (!values.name.trim()) {
      onError("Product name is required.");
      return;
    }

    const purchasePrice = Number(values.purchasePrice);
    const sellingPrice = Number(values.sellingPrice);
    if (
      !Number.isFinite(purchasePrice) ||
      purchasePrice <= 0 ||
      !Number.isFinite(sellingPrice) ||
      sellingPrice <= 0
    ) {
      onError("Enter positive purchase and selling prices.");
      return;
    }

    await onSave(values);
  }

  return (
    <section className="panel product-form-panel">
      <div className="panel-heading">
        <div>
          <h2>{isEdit ? "Edit Product" : "Add Product"}</h2>
          <p>
            {isEdit
              ? "Update product details across the two-step workflow."
              : "Create a new product in two quick steps."}
          </p>
        </div>

        <button
          type="button"
          className="secondary-button"
          onClick={onCancel}
        >
          <ArrowLeft size={17} />
          Cancel
        </button>
      </div>

      <div className="step-indicator" aria-label="Product creation steps">
        <div className={`step-pill ${step === 1 ? "active" : "completed"}`}>
          <span className="step-num">1</span>
          <span>Basic Information</span>
        </div>
        <div className="step-line" />
        <div className={`step-pill ${step === 2 ? "active" : ""}`}>
          <span className="step-num">2</span>
          <span>Full Product Details</span>
        </div>
      </div>

      {step === 1 ? (
        <ProductBasicStep
          values={values}
          categories={categories}
          isEdit={isEdit}
          onChange={updateValues}
          onNext={handleNext}
          onCancel={onCancel}
        />
      ) : (
        <ProductDetailsStep
          values={values}
          isEdit={isEdit}
          saving={saving}
          onChange={updateValues}
          onBack={() => setStep(1)}
          onSubmit={(event) => void handleSubmit(event)}
        />
      )}
    </section>
  );
}
