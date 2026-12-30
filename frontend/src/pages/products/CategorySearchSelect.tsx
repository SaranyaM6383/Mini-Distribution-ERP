import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, X } from "lucide-react";
import type { Item } from "../../types/erp";
import { active, formatId } from "../../components/common/CommonUi";

type Props = {
  categories: Item[];
  value: string;
  onChange: (categoryName: string, categoryId?: number) => void;
  placeholder?: string;
};

export default function CategorySearchSelect({
  categories,
  value,
  onChange,
  placeholder = "Search or select category...",
}: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(value);
  const [highlight, setHighlight] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(value);
  }, [value]);

  useEffect(() => {
    function handleOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
        setQuery(value);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [value]);

  const uniqueCategories = useMemo(() => {
    const seen = new Set<string>();
    return categories.filter((cat) => {
      if (!active(cat)) return false;
      const key = cat.name.trim().toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [categories]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || q === value.trim().toLowerCase()) return uniqueCategories;
    return uniqueCategories.filter(
      (cat) =>
        cat.name.toLowerCase().includes(q) ||
        formatId("CAT", cat.id).toLowerCase().includes(q)
    );
  }, [uniqueCategories, query, value]);

  function selectCategory(cat: Item) {
    onChange(cat.name, cat.id);
    setQuery(cat.name);
    setOpen(false);
  }

  function clearSelection() {
    onChange("", undefined);
    setQuery("");
    setHighlight(0);
  }

  return (
    <div className="autocomplete-wrap" ref={containerRef}>
      <div className="autocomplete-input-row">
        <input
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          placeholder={placeholder}
          value={query}
          onFocus={() => {
            setOpen(true);
            setHighlight(0);
          }}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
            setHighlight(0);
            if (!event.target.value.trim()) {
              onChange("", undefined);
            }
          }}
          onKeyDown={(event) => {
            if (!open && (event.key === "ArrowDown" || event.key === "Enter")) {
              setOpen(true);
              return;
            }
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setHighlight((prev) =>
                Math.min(prev + 1, Math.max(0, filtered.length - 1))
              );
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setHighlight((prev) => Math.max(0, prev - 1));
            } else if (event.key === "Enter" && open && filtered[highlight]) {
              event.preventDefault();
              selectCategory(filtered[highlight]);
            } else if (event.key === "Escape") {
              setOpen(false);
              setQuery(value);
            }
          }}
        />

        {query && (
          <button
            type="button"
            className="autocomplete-btn"
            aria-label="Clear category"
            onClick={clearSelection}
          >
            <X size={15} />
          </button>
        )}
        <button
          type="button"
          className="autocomplete-btn"
          aria-label="Toggle category list"
          onClick={() => setOpen((prev) => !prev)}
        >
          <ChevronDown size={16} />
        </button>
      </div>

      {open && (
        <ul className="autocomplete-menu" role="listbox">
          {filtered.length === 0 ? (
            <li className="autocomplete-empty">No matching categories</li>
          ) : (
            filtered.map((cat, index) => (
              <li
                key={cat.id}
                role="option"
                aria-selected={cat.name === value}
                className={`autocomplete-option ${
                  index === highlight ? "highlighted" : ""
                } ${cat.name === value ? "selected" : ""}`}
                onMouseEnter={() => setHighlight(index)}
                onMouseDown={(event) => {
                  event.preventDefault();
                  selectCategory(cat);
                }}
              >
                <span>{cat.name}</span>
                <small>{formatId("CAT", cat.id)}</small>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
