import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  LayoutDashboard, Package, Users, Truck, ShoppingCart,
  Receipt, Wallet, BarChart3, Layers, Boxes, Menu, X,
  Plus, Search, LogOut, RefreshCw,
  AlertCircle, CheckCircle
} from "lucide-react";
import "./App.css";
import { api } from "./services/api";
import LoginPage from "./features/auth/LoginPage";
import { useAuth } from "./features/auth/AuthContext";
import type { Item, Page, Transaction } from "./types/erp";
import {
  active,
  Actions,
  dateText,
  Field,
  formatId,
  money,
  Status,
  Table,
} from "./components/common/CommonUi";
import DashboardPage from "./pages/dashboard/DashboardPage";
import CategoriesPage from "./pages/categories/CategoriesPage";
import ProductsPage from "./pages/products/ProductsPage";
import type { ProductFormValues } from "./pages/products/ProductBasicStep";
import PurchasesPage from "./pages/purchases/PurchasesPage";
import SalesPage from "./pages/sales/SalesPage";
import InstallPwaButton from "./components/common/InstallPwaButton";

const navigation = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "Categories", icon: Layers },
  { name: "Products", icon: Package },
  { name: "Customers", icon: Users },
  { name: "Suppliers", icon: Truck },
  { name: "Purchases", icon: ShoppingCart },
  { name: "Sales", icon: Receipt },
  { name: "Inventory", icon: Boxes },
  { name: "Collections", icon: Wallet },
  { name: "Reports", icon: BarChart3 },
] as const;

const emptyMaster = {
  name: "",
  code: "",
  description: "",
  category: "",
  categoryId: "",
  unit: "Piece",
  phone: "",
  address: "",
  contactPerson: "",
  purchasePrice: "",
  sellingPrice: "",
};

function App() {
  const {
    status: authStatus,
    user,
    notice: sessionNotice,
    login,
    logout,
  } = useAuth();
  const [page, setPage] = useState<Page>("Dashboard");
  const [sidebar, setSidebar] = useState(false);

  const [categories, setCategories] = useState<Item[]>([]);
  const [products, setProducts] = useState<Item[]>([]);
  const [customers, setCustomers] = useState<Item[]>([]);
  const [suppliers, setSuppliers] = useState<Item[]>([]);

  const [purchases, setPurchases] = useState<Transaction[]>([]);
  const [sales, setSales] = useState<Transaction[]>([]);
  const [collections, setCollections] = useState<Transaction[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [unavailable, setUnavailable] = useState<string[]>([]);

  const [notice, setNotice] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const [showMaster, setShowMaster] = useState(false);
  const [editing, setEditing] = useState<Item | null>(null);
  const [master, setMaster] = useState(emptyMaster);
  const [productCategoryFilter, setProductCategoryFilter] = useState("all");
  const [initialProductScreen, setInitialProductScreen] =
    useState<"list" | "detail" | "add" | "edit">("list");

  const [collectionCustomer, setCollectionCustomer] = useState("");
  const [collectionAmount, setCollectionAmount] = useState("");
  const [collectionDate, setCollectionDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );

  const [report, setReport] = useState("Purchase Register");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [reportParty, setReportParty] = useState("");

  const [authNotice, setAuthNotice] = useState("");

  function notify(type: "success" | "error", message: string) {
    setNotice({ type, message });
    window.setTimeout(() => setNotice(null), 4500);
  }

  const loadData = useCallback(async () => {
    setLoading(true);

    const endpoints = [
      "Categories",
      "Products",
      "Customers",
      "Suppliers",
      "Purchases",
      "Sales",
      "Collections",
    ];

    const results = await Promise.allSettled(
      endpoints.map((endpoint) => api<unknown>(endpoint))
    );

    const failed: string[] = [];

    const getList = <T,>(index: number): T[] => {
      const result = results[index];

      if (result.status === "fulfilled") {
        if (Array.isArray(result.value)) {
          return result.value as T[];
        }
        failed.push(endpoints[index]);
      } else {
        failed.push(endpoints[index]);
      }

      return [];
    };

    setCategories(getList<Item>(0));
    setProducts(getList<Item>(1));
    setCustomers(getList<Item>(2));
    setSuppliers(getList<Item>(3));
    setPurchases(getList<Transaction>(4));
    setSales(getList<Transaction>(5));
    setCollections(getList<Transaction>(6));

    setUnavailable(failed);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (authStatus === "authenticated")
      void loadData();
  }, [authStatus, loadData]);

  async function signOut() {
    try {
      await logout();
    } catch {
      setAuthNotice("The server could not confirm logout. The local session was cleared.");
    }
  }

  useEffect(() => {
    setSearch("");
    setStatus("all");
    setCategoryFilter("all");
    setShowMaster(false);
    setEditing(null);
  }, [page]);

  function currentItems(): Item[] {
    if (page === "Categories") return categories;
    if (page === "Products") return products;
    if (page === "Customers") return customers;
    if (page === "Suppliers") return suppliers;
    return [];
  }

  function endpointName() {
    return page;
  }

  function openAdd() {
    setEditing(null);
    setMaster(emptyMaster);
    setShowMaster(true);
  }

  function openEdit(item: Item) {
    setEditing(item);

    setMaster({
      name: item.name ?? "",
      code: item.code ?? "",
      description: item.description ?? "",
      category: item.category ?? "",
      categoryId: String(item.categoryId ?? ""),
      unit: item.unit ?? "Piece",
      phone: item.phone ?? "",
      address: item.address ?? "",
      contactPerson: item.contactPerson ?? "",
      purchasePrice: String(item.purchasePrice ?? ""),
      sellingPrice: String(item.sellingPrice ?? ""),
    });

    setShowMaster(true);
  }

  async function saveProductFromSteps(
    values: ProductFormValues,
    editingId?: number
  ): Promise<Item | null> {
    const payload = {
      name: values.name.trim(),
      category: values.category.trim(),
      purchasePrice: Number(values.purchasePrice),
      sellingPrice: Number(values.sellingPrice),
    };

    setSaving(true);
    try {
      const saved = await api<Item>(
        editingId ? `Products/${editingId}` : "Products",
        {
          method: editingId ? "PUT" : "POST",
          body: JSON.stringify(payload),
        }
      );
      notify(
        "success",
        `Product ${editingId ? "updated" : "added"} successfully.`
      );
      await loadData();
      return saved;
    } catch (error) {
      notify(
        "error",
        error instanceof Error ? error.message : "Unable to save product."
      );
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatusFor(endpoint: string, item: Item) {
    if (togglingId !== null) return;

    const nextStatus = !active(item);
    setTogglingId(item.id);

    try {
      const updated = await api<Item>(`${endpoint}/${item.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: nextStatus }),
      });

      if (endpoint === "Categories") {
        setCategories((prev) =>
          prev.map((c) => (c.id === item.id ? { ...c, ...updated } : c))
        );
      } else if (endpoint === "Products") {
        setProducts((prev) =>
          prev.map((p) => (p.id === item.id ? { ...p, ...updated } : p))
        );
      }

      notify(
        "success",
        `${item.name} ${updated.isActive !== false ? "activated" : "deactivated"}.`
      );
      await loadData();
    } catch (error) {
      notify(
        "error",
        error instanceof Error ? error.message : "Unable to update status."
      );
    } finally {
      setTogglingId(null);
    }
  }

  async function saveMaster(event: FormEvent) {
    event.preventDefault();

    if (!master.name.trim()) {
      notify("error", "Name is required.");
      return;
    }

    let payload: Record<string, unknown> = {
      name: master.name.trim(),
    };

    if (page === "Categories") {
      payload = {
        ...payload,
        code: master.code.trim(),
        description: master.description.trim(),
      };
    }

    if (page === "Products") {
      const purchasePrice = Number(master.purchasePrice);
      const sellingPrice = Number(master.sellingPrice);
      if (
        !Number.isFinite(purchasePrice) ||
        purchasePrice <= 0 ||
        !Number.isFinite(sellingPrice) ||
        sellingPrice <= 0
      ) {
        notify("error", "Enter positive product prices.");
        return;
      }

      payload = {
        ...payload,
        category: master.category.trim(),
        purchasePrice,
        sellingPrice,
      };
    }

    if (page === "Customers" || page === "Suppliers") {
      payload = {
        ...payload,
        code: master.code.trim(),
        phone: master.phone.trim(),
        address: master.address.trim(),
        contactPerson: master.contactPerson.trim(),
      };
    }

    setSaving(true);

    try {
      if (editing) {
        await api(`${endpointName()}/${editing.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await api(endpointName(), {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      setShowMaster(false);

      notify(
        "success",
        `${page.slice(0, -1)} ${
          editing ? "updated" : "added"
        } successfully.`
      );
      await loadData();
    } catch (error) {
      notify(
        "error",
        error instanceof Error ? error.message : "Unable to save."
      );
    } finally {
      setSaving(false);
    }
  }

  const productCategories = Array.from(
    new Set([
      ...categories.map((c) => c.name).filter(Boolean),
      ...products.map((p) => p.category ?? "").filter(Boolean),
    ])
  ).sort((a, b) => a.localeCompare(b));

  const filteredItems = currentItems().filter((item) => {
    const query = search.toLowerCase();

    const matchesSearch =
      item.name.toLowerCase().includes(query) ||
      String(item.code ?? "").toLowerCase().includes(query) ||
      String(item.phone ?? "").includes(query) ||
      String(item.id).includes(query);

    const matchesStatus =
      status === "all" ||
      (status === "active" && active(item)) ||
      (status === "inactive" && !active(item));

    const matchesCategory =
      (page !== "Products" && page !== "Inventory") ||
      categoryFilter === "all" ||
      (item.category ?? "") === categoryFilter;

    return matchesSearch && matchesStatus && matchesCategory;
  });

  async function savePurchase(payload: {
    supplierId: number;
    purchaseDate?: string;
    notes?: string;
    idempotencyKey: string;
    items: { productId: number; quantity: number; unitPrice: number }[];
  }): Promise<boolean> {
    setSaving(true);
    try {
      await api("Purchases", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      notify("success", "Purchase saved successfully.");
      await loadData();
      return true;
    } catch (error) {
      notify(
        "error",
        error instanceof Error ? error.message : "Purchase failed."
      );
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function saveSale(payload: {
    customerId: number;
    paymentType: string;
    paidAmount: number;
    saleDate?: string;
    notes?: string;
    idempotencyKey: string;
    items: { productId: number; quantity: number; unitPrice: number }[];
  }): Promise<boolean> {
    setSaving(true);
    try {
      await api("Sales", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      notify("success", "Sale saved successfully.");
      await loadData();
      return true;
    } catch (error) {
      notify(
        "error",
        error instanceof Error ? error.message : "Sale failed."
      );
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function saveCollection(event: FormEvent) {
    event.preventDefault();

    const amount = Number(collectionAmount);

    if (!collectionCustomer || !Number.isFinite(amount) || amount <= 0) {
      notify("error", "Select customer and enter a valid amount.");
      return;
    }

    const selectedCustomer = customers.find(
      (c) => String(c.id) === collectionCustomer
    );
    if (
      selectedCustomer &&
      amount > (selectedCustomer.outstandingAmount ?? 0)
    ) {
      notify("error", "Collection amount exceeds customer outstanding.");
      return;
    }

    const isoDate = collectionDate
      ? new Date(`${collectionDate}T00:00:00Z`).toISOString()
      : undefined;

    setSaving(true);

    try {
      await api("Collections", {
        method: "POST",
        body: JSON.stringify({
          customerId: Number(collectionCustomer),
          amount,
          collectionDate: isoDate,
        }),
      });

      notify("success", "Collection saved successfully.");
      setCollectionCustomer("");
      setCollectionAmount("");
      await loadData();
    } catch (error) {
      notify(
        "error",
        error instanceof Error ? error.message : "Collection failed."
      );
    } finally {
      setSaving(false);
    }
  }

  function getCustomer(id?: number) {
    return customers.find((c) => c.id === id)?.name ?? "-";
  }

  function getSupplier(id?: number) {
    return suppliers.find((s) => s.id === id)?.name ?? "-";
  }

  const reportOptions = [
    "Purchase Register",
    "Sales Register",
    "Current Stock",
    "Customer Outstanding",
    "Collection Register",
  ];

  function withinDates(date?: string) {
    if (!date) return !fromDate && !toDate;

    const day = date.slice(0, 10);

    if (fromDate && day < fromDate) return false;
    if (toDate && day > toDate) return false;

    return true;
  }

  function renderReport() {
    if (report === "Current Stock") {
      const rows = products.filter(
        (p) => !reportParty || String(p.id) === reportParty
      );

      return (
        <Table
          headers={["Product", "Category", "Unit", "Current Stock"]}
          rows={rows.map((p) => [
            p.name,
            p.category ??
              categories.find((c) => c.id === p.categoryId)?.name ??
              "-",
            p.unit ?? "-",
            String(p.stock ?? 0),
          ])}
        />
      );
    }

    if (report === "Customer Outstanding") {
      const rows = customers.filter(
        (c) => !reportParty || String(c.id) === reportParty
      );

      return (
        <>
          <Table
            headers={["Customer", "Outstanding"]}
            rows={rows.map((c) => [
              c.name,
              money(c.outstandingAmount),
            ])}
          />
          <div className="report-total">
            Total Outstanding:
            <strong>
              {money(
                rows.reduce(
                  (sum, c) => sum + (c.outstandingAmount ?? 0),
                  0
                )
              )}
            </strong>
          </div>
        </>
      );
    }

    const source =
      report === "Purchase Register"
        ? purchases
        : report === "Sales Register"
          ? sales
          : collections;

    const rows = source.filter((item) => {
      const date =
        item.purchaseDate ??
        item.saleDate ??
        item.collectionDate;

      const party =
        report === "Purchase Register"
          ? item.supplierId
          : item.customerId;

      return (
        withinDates(date) &&
        (!reportParty || String(party) === reportParty)
      );
    });

    return (
      <>
        <Table
          headers={["Reference", "Date", "Party", "Amount"]}
          rows={rows.map((item) => [
            item.invoiceNumber ??
              item.receiptNumber ??
              `#${item.id}`,
            dateText(
              item.purchaseDate ??
                item.saleDate ??
                item.collectionDate
            ),
            report === "Purchase Register"
              ? getSupplier(item.supplierId)
              : getCustomer(item.customerId),
            money(item.totalAmount ?? item.amount),
          ])}
        />

        <div className="report-total">
          Grand Total:
          <strong>
            {money(
              rows.reduce(
                (sum, item) =>
                  sum + (item.totalAmount ?? item.amount ?? 0),
                0
              )
            )}
          </strong>
        </div>
      </>
    );
  }

  if (authStatus === "checking") {
    return (
      <main className="auth-loading" role="status" aria-live="polite">
        <span className="auth-spinner" aria-hidden="true" />
        <p>Checking your administrator session...</p>
      </main>
    );
  }

  if (authStatus !== "authenticated") {
    return (
      <LoginPage
        onLogin={async (email, password) => {
          setAuthNotice("");
          await login(email, password);
        }}
        notice={authNotice || sessionNotice || undefined}
      />
    );
  }

  return (
    <div className="erp">
      {sidebar && (
        <button
          className="overlay"
          onClick={() => setSidebar(false)}
          aria-label="Close sidebar"
        />
      )}

      <aside className={`sidebar ${sidebar ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-icon">
            <Boxes size={24} />
          </div>

          <div>
            <h2>Mini ERP</h2>
            <p>Distribution Manager</p>
          </div>
        </div>

        <div className="nav-caption">WORKSPACE</div>

        <nav className="navigation">
          {navigation.map(({ name, icon: Icon }) => (
            <button
              key={name}
              className={page === name ? "nav-active" : ""}
              onClick={() => {
                setPage(name);
                if (name === "Products") {
                  setProductCategoryFilter("all");
                  setInitialProductScreen("list");
                }
                setSidebar(false);
              }}
            >
              <Icon size={19} />
              <span>{name}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="avatar">A</div>
          <div>
            <strong>Admin Panel</strong>
            <small>Mini Distribution ERP</small>
          </div>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div className="top-left">
            <button
              className="icon-button mobile-menu"
              onClick={() => setSidebar(true)}
            >
              <Menu size={22} />
            </button>

            <div>
              <h1>{page}</h1>
              <p>Manage your distribution business</p>
            </div>
          </div>

          <div className="top-right">
            <InstallPwaButton />
            <button
              className="icon-button"
              title="Refresh"
              onClick={() => void loadData()}
            >
              <RefreshCw size={19} />
            </button>

            <div className="admin-chip">
              <div className="avatar">A</div>
              <span>{user?.email ?? "Admin"}</span>
            </div>
            <button
              className="icon-button"
              title="Log out"
              aria-label="Log out"
              onClick={() => void signOut()}
            >
              <LogOut size={18} />
            </button>
          </div>
        </header>

        <main className="main-content">
          {unavailable.length > 0 && (
            <div className="warning">
              <AlertCircle size={18} />
              <span>
                Backend unavailable for: {unavailable.join(", ")}.
                These sections need working API endpoints.
              </span>
              <button
                type="button"
                className="secondary-button"
                onClick={() => void loadData()}
              >
                Retry
              </button>
            </div>
          )}

          {loading && (
            <div className="loading-bar">Loading latest data...</div>
          )}

          {page === "Dashboard" && (
            <DashboardPage
              products={products}
              customers={customers}
              suppliers={suppliers}
              purchases={purchases}
              sales={sales}
              collections={collections}
              onNavigate={setPage}
            />
          )}

          {page === "Categories" && (
            <CategoriesPage
              categories={categories}
              products={products}
              togglingId={togglingId}
              onSelectCategory={(category) => {
                setProductCategoryFilter(category.name);
                setInitialProductScreen("list");
                setPage("Products");
              }}
              onAddCategory={openAdd}
              onEditCategory={openEdit}
              onToggleCategory={(category) =>
                void toggleStatusFor("Categories", category)
              }
            />
          )}

          {page === "Products" && (
            <ProductsPage
              products={products}
              categories={categories}
              initialCategoryFilter={productCategoryFilter}
              initialScreen={initialProductScreen}
              saving={saving}
              onSaveProduct={saveProductFromSteps}
              onToggleStatus={(product) =>
                toggleStatusFor("Products", product)
              }
              onError={(message) => notify("error", message)}
            />
          )}

          {(page === "Customers" || page === "Suppliers") && (
            <>
              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>{page} Management</h2>
                    <p>
                      Manage, search and update your {page.toLowerCase()}.
                    </p>
                  </div>

                  <button className="primary-button" onClick={openAdd}>
                    <Plus size={18} />
                    Add {page.slice(0, -1)}
                  </button>
                </div>

                <div className="toolbar">
                  <div className="search-box">
                    <Search size={18} />
                    <input
                      placeholder={`Search ${page.toLowerCase()}...`}
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>

                  <select
                    aria-label="Filter by status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  >
                    <option value="all">All Status</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>

                <Table
                  headers={[
                    "ID",
                    "Name",
                    "Phone",
                    "Address",
                    ...(page === "Customers"
                      ? ["Outstanding"]
                      : []),
                    "Actions",
                  ]}
                  rows={filteredItems.map((item) => [
                    <span key={`party-id-${item.id}`} className="id-cell">
                      {formatId(
                        page === "Customers" ? "CUS" : "SUP",
                        item.id
                      )}
                    </span>,
                    item.name,
                    item.phone ?? "-",
                    item.address ?? "-",
                    ...(page === "Customers"
                      ? [money(item.outstandingAmount)]
                      : []),
                    <Actions
                      key={`party-actions-${item.id}`}
                      item={item}
                      edit={() => openEdit(item)}
                    />,
                  ])}
                />
              </section>
            </>
          )}

          {page === "Purchases" && (
            <PurchasesPage
              purchases={purchases}
              suppliers={suppliers}
              products={products}
              saving={saving}
              onSavePurchase={savePurchase}
              onError={(message) => notify("error", message)}
            />
          )}

          {page === "Sales" && (
            <SalesPage
              sales={sales}
              customers={customers}
              products={products}
              saving={saving}
              onSaveSale={saveSale}
              onError={(message) => notify("error", message)}
            />
          )}

          {page === "Inventory" && (
            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h2>Current Stock</h2>
                  <p>Live product stock from the database</p>
                </div>
              </div>

              <div className="toolbar">
                <div className="search-box">
                  <Search size={18} />
                  <input
                    placeholder="Search product..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>

                <select
                  aria-label="Filter inventory by category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                >
                  <option value="all">All Categories</option>
                  {productCategories.map((categoryName) => (
                    <option key={categoryName} value={categoryName}>
                      {categoryName}
                    </option>
                  ))}
                </select>
              </div>

              <Table
                headers={[
                  "Product",
                  "Category",
                  "Purchase Price",
                  "Selling Price",
                  "Current Stock",
                  "Stock Alert",
                  "Status",
                ]}
                rows={products
                  .filter(
                    (p) =>
                      p.name.toLowerCase().includes(search.toLowerCase()) &&
                      (categoryFilter === "all" ||
                        (p.category ?? "") === categoryFilter)
                  )
                  .map((p) => {
                    const stockQty = p.stock ?? 0;
                    const alertLabel =
                      stockQty <= 0
                        ? "Out of Stock"
                        : stockQty <= 10
                          ? "Low Stock"
                          : "In Stock";
                    return [
                      p.name,
                      p.category ??
                        categories.find((c) => c.id === p.categoryId)
                          ?.name ??
                        "-",
                      money(p.purchasePrice),
                      money(p.sellingPrice),
                      String(stockQty),
                      <span
                        key={`inventory-alert-${p.id}`}
                        className={`status ${
                          stockQty <= 10 ? "inactive" : "active"
                        }`}
                      >
                        {alertLabel}
                      </span>,
                      <Status key={`inventory-status-${p.id}`} item={p} />,
                    ];
                  })}
              />
            </section>
          )}

          {page === "Collections" && (
            <>
              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>New Collection</h2>
                    <p>Receive customer outstanding payments</p>
                  </div>
                </div>

                <form onSubmit={saveCollection}>
                  <div className="form-grid">
                    <Field label="Customer">
                      <select
                        required
                        value={collectionCustomer}
                        onChange={(e) =>
                          setCollectionCustomer(e.target.value)
                        }
                      >
                        <option value="">Select customer</option>
                        {customers.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} — {money(c.outstandingAmount)}
                          </option>
                        ))}
                      </select>
                    </Field>

                    <Field label="Current Outstanding">
                      <div className="calculated">
                        {money(
                          customers.find(
                            (c) => String(c.id) === collectionCustomer
                          )?.outstandingAmount ?? 0
                        )}
                      </div>
                    </Field>

                    <Field label="Collection Amount">
                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        required
                        placeholder="Enter amount"
                        value={collectionAmount}
                        onChange={(e) =>
                          setCollectionAmount(e.target.value)
                        }
                      />
                    </Field>

                    <Field label="Collection Date">
                      <input
                        type="date"
                        value={collectionDate}
                        onChange={(e) => setCollectionDate(e.target.value)}
                      />
                    </Field>

                    <button
                      className="primary-button form-button"
                      disabled={saving}
                    >
                      {saving ? "Saving..." : "Save Collection"}
                    </button>
                  </div>
                </form>
                <p className="product-inventory-note">
                  This database currently stores collection customer, amount, and date only.
                </p>
              </section>

              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>Collection History</h2>
                    <p>Customer payment records</p>
                  </div>
                </div>

                <Table
                  headers={["ID", "Date", "Customer", "Mode", "Amount", "Notes"]}
                  rows={collections.map((c) => [
                    <span key={`col-id-${c.id}`} className="id-cell">
                      {formatId("COL", c.id)}
                    </span>,
                    dateText(c.collectionDate),
                    getCustomer(c.customerId),
                    c.paymentMode ?? "Cash",
                    money(c.amount),
                    c.notes ?? "-",
                  ])}
                />
              </section>
            </>
          )}

          {page === "Reports" && (
            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h2>Business Reports</h2>
                  <p>View and filter business records</p>
                </div>
              </div>

              <div className="report-filters">
                <Field label="Report Type">
                  <select
                    value={report}
                    onChange={(e) => {
                      setReport(e.target.value);
                      setReportParty("");
                    }}
                  >
                    {reportOptions.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                </Field>

                <Field label="From Date">
                  <input
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                  />
                </Field>

                <Field label="To Date">
                  <input
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                  />
                </Field>

                <Field label="Filter">
                  <select
                    value={reportParty}
                    onChange={(e) => setReportParty(e.target.value)}
                  >
                    <option value="">All Records</option>

                    {(report === "Purchase Register"
                      ? suppliers
                      : report === "Current Stock"
                        ? products
                        : customers
                    ).map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </Field>

                <button
                  className="secondary-button form-button"
                  onClick={() => {
                    setFromDate("");
                    setToDate("");
                    setReportParty("");
                  }}
                >
                  Clear
                </button>
              </div>

              <div className="report-content">{renderReport()}</div>
            </section>
          )}
        </main>
      </div>

      {showMaster && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-heading">
              <div>
                <h2>
                  {editing ? "Edit" : "Add"} {page.slice(0, -1)}
                </h2>
                <p>Enter the details below</p>
              </div>

              <button
                className="icon-button"
                onClick={() => setShowMaster(false)}
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={saveMaster}>
              <div className="form-grid">
                <Field label="Name">
                  <input
                    required
                    value={master.name}
                    onChange={(e) =>
                      setMaster({ ...master, name: e.target.value })
                    }
                  />
                </Field>

                <Field label="Code (if supported by backend)">
                  <input
                    value={master.code}
                    onChange={(e) =>
                      setMaster({ ...master, code: e.target.value })
                    }
                  />
                </Field>

                {page === "Categories" && (
                  <Field label="Description">
                    <input
                      value={master.description}
                      onChange={(e) =>
                        setMaster({
                          ...master,
                          description: e.target.value,
                        })
                      }
                    />
                  </Field>
                )}

                {page === "Products" && (
                  <>
                    <Field label="Category">
                      <input
                        value={master.category}
                        onChange={(e) =>
                          setMaster({
                            ...master,
                            category: e.target.value,
                          })
                        }
                        placeholder="Groceries"
                      />
                    </Field>

                    <Field label="Unit">
                      <select
                        value={master.unit}
                        onChange={(e) =>
                          setMaster({
                            ...master,
                            unit: e.target.value,
                          })
                        }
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
                        value={master.purchasePrice}
                        onChange={(e) =>
                          setMaster({
                            ...master,
                            purchasePrice: e.target.value,
                          })
                        }
                      />
                    </Field>

                    <Field label="Selling Price">
                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        required
                        value={master.sellingPrice}
                        onChange={(e) =>
                          setMaster({
                            ...master,
                            sellingPrice: e.target.value,
                          })
                        }
                      />
                    </Field>
                  </>
                )}

                {(page === "Customers" || page === "Suppliers") && (
                  <>
                    <Field label="Phone">
                      <input
                        required
                        value={master.phone}
                        onChange={(e) =>
                          setMaster({
                            ...master,
                            phone: e.target.value,
                          })
                        }
                      />
                    </Field>

                    <Field label="Contact Person">
                      <input
                        value={master.contactPerson}
                        onChange={(e) =>
                          setMaster({
                            ...master,
                            contactPerson: e.target.value,
                          })
                        }
                      />
                    </Field>

                    <Field label="Address">
                      <input
                        required
                        value={master.address}
                        onChange={(e) =>
                          setMaster({
                            ...master,
                            address: e.target.value,
                          })
                        }
                      />
                    </Field>
                  </>
                )}
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setShowMaster(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-button"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editing
                      ? "Update"
                      : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {notice && (
        <div className={`toast ${notice.type}`}>
          {notice.type === "success" ? (
            <CheckCircle size={20} />
          ) : (
            <AlertCircle size={20} />
          )}
          <span>{notice.message}</span>
          <button
            className="icon-button"
            onClick={() => setNotice(null)}
          >
            <X size={18} />
          </button>
        </div>
      )}
    </div>
  );
}

export default App;