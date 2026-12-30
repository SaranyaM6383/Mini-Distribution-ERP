import type { ReactNode } from "react";
import { Eye, Package, Pencil, Power } from "lucide-react";
import type { Item } from "../../types/erp";

export const money = (value: number = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);

export const dateText = (value?: string) =>
  value ? new Date(value).toLocaleDateString("en-IN") : "-";

export const active = (item: Item) => item.isActive !== false;

export type IdPrefix = "CAT" | "PRD" | "PC" | "SL" | "CUS" | "SUP" | "COL";

export const formatId = (prefix: IdPrefix, id?: number) =>
  id !== undefined && id !== null
    ? `${prefix}-${String(id).padStart(3, "0")}`
    : "-";

export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

export function Status({ item }: { item: Item }) {
  return (
    <span className={`status ${active(item) ? "active" : "inactive"}`}>
      {active(item) ? "Active" : "Inactive"}
    </span>
  );
}

export function Actions({
  item,
  view,
  edit,
  toggle,
}: {
  item: Item;
  view?: () => void;
  edit: () => void;
  toggle?: () => void;
}) {
  return (
    <div className="actions">
      {view && (
        <button
          type="button"
          className="action-btn view"
          title="View"
          aria-label={`View ${item.name} details`}
          onClick={view}
        >
          <Eye size={16} />
        </button>
      )}

      <button
        type="button"
        className="action-btn edit"
        title="Edit"
        aria-label={`Edit ${item.name}`}
        onClick={edit}
      >
        <Pencil size={16} />
      </button>

      {toggle && (
        <button
          type="button"
          className={`action-btn ${active(item) ? "deactivate" : "activate"}`}
          title={active(item) ? "Deactivate" : "Activate"}
          aria-label={
            active(item) ? `Deactivate ${item.name}` : `Activate ${item.name}`
          }
          onClick={toggle}
        >
          <Power size={16} />
        </button>
      )}
    </div>
  );
}

export function Table({
  headers,
  rows,
}: {
  headers: string[];
  rows: ReactNode[][];
}) {
  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            {headers.map((header) => (
              <th key={header}>{header}</th>
            ))}
          </tr>
        </thead>

        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={headers.length}>
                <div className="empty-state">
                  <Package size={30} strokeWidth={1.4} />
                  <strong>No records found</strong>
                  <span>Records will appear here when available.</span>
                </div>
              </td>
            </tr>
          ) : (
            rows.map((row, index) => (
              <tr key={index}>
                {row.map((cell, cellIndex) => (
                  <td key={cellIndex}>{cell}</td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
