import { useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  LayoutDashboard, Package, Users, Truck, ShoppingCart,
  Receipt, Wallet, BarChart3, Layers, Boxes, Menu, X,
  Plus, Search, Pencil, Archive, RotateCcw, LogOut,
  Trash2, Eye, RefreshCw, AlertCircle, CheckCircle
} from "lucide-react";
import "./App.css";

const API = "http://localhost:5036/api";

type Page =
  | "Dashboard" | "Categories" | "Products" | "Customers"
  | "Suppliers" | "Purchases" | "Sales" | "Inventory"
  | "Collections" | "Reports";

type Item = {
  id: number;
  name: string;
  code?: string;
  description?: string;
  category?: string;
  categoryId?: number;
  unit?: string;
  phone?: string;
  address?: string;
  contactPerson?: string;
  purchasePrice?: number;
  sellingPrice?: number;
  stock?: number;
  outstandingAmount?: number;
  isActive?: boolean;
};

type Transaction = {
  id: number;
  productId?: number;
  customerId?: number;
  supplierId?: number;
  quantity?: number;
  unitPrice?: number;
  totalAmount?: number;
  amount?: number;
  paymentType?: string;
  purchaseDate?: string;
  saleDate?: string;
  collectionDate?: string;
  invoiceNumber?: string;
  receiptNumber?: string;
};

type Line = {
  productId: string;
  quantity: string;
  unitPrice: string;
};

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

const newLine = (): Line => ({
  productId: "",
  quantity: "1",
  unitPrice: "",
});

const money = (value: number = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);

const dateText = (value?: string) =>
  value ? new Date(value).toLocaleDateString("en-IN") : "-";

const active = (item: Item) => item.isActive !== false;

async function api<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${API}/${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const raw = await response.text();

  let data: unknown = null;

  try {
    data = raw ? JSON.parse(raw) : null;
  } catch {
    data = raw;
  }

  if (!response.ok) {
    let message = `Request failed (${response.status})`;

    if (typeof data === "string" && data) {
      message = data;
    } else if (data && typeof data === "object") {
      const obj = data as Record<string, unknown>;

      if (typeof obj.message === "string") {
        message = obj.message;
      } else if (typeof obj.title === "string") {
        message = obj.title;
      } else if (obj.errors && typeof obj.errors === "object") {
        message = Object.values(obj.errors)
          .flat()
          .join(", ");
      }
    }

    throw new Error(message);
  }

  return data as T;
}

function App() {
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
  const [unavailable, setUnavailable] = useState<string[]>([]);

  const [notice, setNotice] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");

  const [showMaster, setShowMaster] = useState(false);
  const [editing, setEditing] = useState<Item | null>(null);
  const [master, setMaster] = useState(emptyMaster);

  const [partyId, setPartyId] = useState("");
  const [paymentType, setPaymentType] = useState("Cash");
  const [lines, setLines] = useState<Line[]>([newLine()]);

  const [collectionCustomer, setCollectionCustomer] = useState("");
  const [collectionAmount, setCollectionAmount] = useState("");

  const [report, setReport] = useState("Purchase Register");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [reportParty, setReportParty] = useState("");

  const [detail, setDetail] = useState<Transaction | null>(null);

  function notify(type: "success" | "error", message: string) {
    setNotice({ type, message });
    window.setTimeout(() => setNotice(null), 4500);
  }

  async function loadData() {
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
  }

  useEffect(() => {
    void loadData();
  }, []);

  useEffect(() => {
    setSearch("");
    setStatus("all");
    setShowMaster(false);
    setEditing(null);
    setPartyId("");
    setLines([newLine()]);
  }, [page]);

  const isMaster =
    page === "Categories" ||
    page === "Products" ||
    page === "Customers" ||
    page === "Suppliers";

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
      payload = {
        ...payload,
        code: master.code.trim(),
        category: master.category.trim(),
        categoryId: master.categoryId
          ? Number(master.categoryId)
          : undefined,
        unit: master.unit,
        purchasePrice: Number(master.purchasePrice),
        sellingPrice: Number(master.sellingPrice),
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

      notify(
        "success",
        `${page.slice(0, -1)} ${
          editing ? "updated" : "added"
        } successfully.`
      );

      setShowMaster(false);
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

  async function toggleStatus(item: Item) {
    const nextStatus = !active(item);

    const confirmed = window.confirm(
      `${nextStatus ? "Activate" : "Deactivate"} ${item.name}?`
    );

    if (!confirmed) return;

    try {
      await api(`${endpointName()}/${item.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: nextStatus }),
      });

      notify(
        "success",
        `${item.name} ${
          nextStatus ? "activated" : "deactivated"
        }.`
      );

      await loadData();
    } catch (error) {
      notify(
        "error",
        error instanceof Error ? error.message : "Unable to update status."
      );
    }
  }

  const filteredItems = currentItems().filter((item) => {
    const query = search.toLowerCase();

    const matchesSearch =
      item.name.toLowerCase().includes(query) ||
      String(item.code ?? "").toLowerCase().includes(query) ||
      String(item.phone ?? "").includes(query);

    const matchesStatus =
      status === "all" ||
      (status === "active" && active(item)) ||
      (status === "inactive" && !active(item));

    return matchesSearch && matchesStatus;
  });

  function updateLine(index: number, key: keyof Line, value: string) {
    setLines((previous) =>
      previous.map((line, i) => {
        if (i !== index) return line;

        const updated = { ...line, [key]: value };

        if (key === "productId") {
          const product = products.find(
            (p) => p.id === Number(value)
          );

          if (product) {
            updated.unitPrice = String(
              page === "Purchases"
                ? product.purchasePrice ?? ""
                : product.sellingPrice ?? ""
            );
          }
        }

        return updated;
      })
    );
  }

  const transactionTotal = lines.reduce(
    (sum, line) =>
      sum + Number(line.quantity || 0) * Number(line.unitPrice || 0),
    0
  );

  async function saveTransaction(event: FormEvent) {
    event.preventDefault();

    if (!partyId) {
      notify("error", "Please select a customer or supplier.");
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
      notify("error", "Enter valid products, quantities and prices.");
      return;
    }

    /*
      Existing backend supports one product per request.
      Multiple-line transactions need a backend update.
      Do not silently save partial multi-line transactions.
    */
    if (lines.length !== 1) {
      notify(
        "error",
        "Multiple-product saving requires the backend transaction API update."
      );
      return;
    }

    const line = lines[0];

    const payload = {
      productId: Number(line.productId),
      quantity: Number(line.quantity),
      unitPrice: Number(line.unitPrice),
      ...(page === "Purchases"
        ? { supplierId: Number(partyId) }
        : {
            customerId: Number(partyId),
            paymentType,
          }),
    };

    setSaving(true);

    try {
      await api(page, {
        method: "POST",
        body: JSON.stringify(payload),
      });

      notify("success", `${page.slice(0, -1)} saved successfully.`);
      setLines([newLine()]);
      setPartyId("");
      await loadData();
    } catch (error) {
      notify(
        "error",
        error instanceof Error ? error.message : "Transaction failed."
      );
    } finally {
      setSaving(false);
    }
  }

  async function saveCollection(event: FormEvent) {
    event.preventDefault();

    const amount = Number(collectionAmount);

    if (!collectionCustomer || amount <= 0) {
      notify("error", "Select customer and enter a valid amount.");
      return;
    }

    setSaving(true);

    try {
      await api("Collections", {
        method: "POST",
        body: JSON.stringify({
          customerId: Number(collectionCustomer),
          amount,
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

  const totalStock = products.reduce(
    (sum, product) => sum + (product.stock ?? 0),
    0
  );

  const totalOutstanding = customers.reduce(
    (sum, customer) => sum + (customer.outstandingAmount ?? 0),
    0
  );

  const totalPurchases = purchases.reduce(
    (sum, purchase) => sum + (purchase.totalAmount ?? 0),
    0
  );

  const totalSales = sales.reduce(
    (sum, sale) => sum + (sale.totalAmount ?? 0),
    0
  );

  const totalCollections = collections.reduce(
    (sum, collection) => sum + (collection.amount ?? 0),
    0
  );

  function getProduct(id?: number) {
    return products.find((p) => p.id === id)?.name ?? "-";
  }

  function getCustomer(id?: number) {
    return customers.find((c) => c.id === id)?.name ?? "-";
  }

  function getSupplier(id?: number) {
    return suppliers.find((s) => s.id === id)?.name ?? "-";
  }

  const stats = [
    {
      title: "Active Products",
      value: String(products.filter(active).length),
      icon: Package,
    },
    {
      title: "Customers",
      value: String(customers.filter(active).length),
      icon: Users,
    },
    {
      title: "Suppliers",
      value: String(suppliers.filter(active).length),
      icon: Truck,
    },
    {
      title: "Total Stock",
      value: String(totalStock),
      icon: Boxes,
    },
    {
      title: "Total Sales",
      value: money(totalSales),
      icon: Receipt,
    },
    {
      title: "Total Purchases",
      value: money(totalPurchases),
      icon: ShoppingCart,
    },
    {
      title: "Outstanding",
      value: money(totalOutstanding),
      icon: Wallet,
    },
    {
      title: "Collections",
      value: money(totalCollections),
      icon: BarChart3,
    },
  ];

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
            <button
              className="icon-button"
              title="Refresh"
              onClick={() => void loadData()}
            >
              <RefreshCw size={19} />
            </button>

            <div className="admin-chip">
              <div className="avatar">A</div>
              <span>Admin</span>
            </div>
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
            </div>
          )}

          {loading && (
            <div className="loading-bar">Loading latest data...</div>
          )}

          {page === "Dashboard" && (
            <>
              <section className="hero">
                <div>
                  <span className="eyebrow">BUSINESS OVERVIEW</span>
                  <h2>Welcome to Mini ERP</h2>
                  <p>
                    Monitor inventory, sales and customer accounts
                    from one dashboard.
                  </p>
                </div>
                <BarChart3 size={70} strokeWidth={1.2} />
              </section>

              <div className="stats-grid">
                {stats.map(({ title, value, icon: Icon }) => (
                  <div className="stat-card" key={title}>
                    <div className="stat-icon">
                      <Icon size={22} />
                    </div>
                    <p>{title}</p>
                    <h3>{value}</h3>
                  </div>
                ))}
              </div>

              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>Inventory Overview</h2>
                    <p>Current stock across your products</p>
                  </div>

                  <button
                    className="secondary-button"
                    onClick={() => setPage("Inventory")}
                  >
                    View Inventory
                  </button>
                </div>

                <Table
                  headers={[
                    "Product",
                    "Purchase Price",
                    "Selling Price",
                    "Stock",
                  ]}
                  rows={products.map((p) => [
                    p.name,
                    money(p.purchasePrice),
                    money(p.sellingPrice),
                    String(p.stock ?? 0),
                  ])}
                />
              </section>
            </>
          )}

          {isMaster && (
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
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  >
                    <option value="all">All Status</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>

                {page === "Products" ? (
                  <Table
                    headers={[
                      "ID",
                      "Product",
                      "Category",
                      "Purchase Price",
                      "Selling Price",
                      "Stock",
                      "Status",
                      "Actions",
                    ]}
                    rows={filteredItems.map((p) => [
                      String(p.id),
                      p.name,
                      p.category ??
                        categories.find(
                          (c) => c.id === p.categoryId
                        )?.name ??
                        "-",
                      money(p.purchasePrice),
                      money(p.sellingPrice),
                      String(p.stock ?? 0),
                      <Status item={p} />,
                      <Actions
                        item={p}
                        edit={() => openEdit(p)}
                        toggle={() => void toggleStatus(p)}
                      />,
                    ])}
                  />
                ) : page === "Categories" ? (
                  <Table
                    headers={[
                      "ID",
                      "Code",
                      "Category",
                      "Description",
                      "Status",
                      "Actions",
                    ]}
                    rows={filteredItems.map((c) => [
                      String(c.id),
                      c.code ?? "-",
                      c.name,
                      c.description ?? "-",
                      <Status item={c} />,
                      <Actions
                        item={c}
                        edit={() => openEdit(c)}
                        toggle={() => void toggleStatus(c)}
                      />,
                    ])}
                  />
                ) : (
                  <Table
                    headers={[
                      "ID",
                      "Name",
                      "Phone",
                      "Address",
                      ...(page === "Customers"
                        ? ["Outstanding"]
                        : []),
                      "Status",
                      "Actions",
                    ]}
                    rows={filteredItems.map((item) => [
                      String(item.id),
                      item.name,
                      item.phone ?? "-",
                      item.address ?? "-",
                      ...(page === "Customers"
                        ? [money(item.outstandingAmount)]
                        : []),
                      <Status item={item} />,
                      <Actions
                        item={item}
                        edit={() => openEdit(item)}
                        toggle={() => void toggleStatus(item)}
                      />,
                    ])}
                  />
                )}
              </section>
            </>
          )}

          {(page === "Purchases" || page === "Sales") && (
            <>
              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>New {page.slice(0, -1)}</h2>
                    <p>
                      Enter transaction details and review the total.
                    </p>
                  </div>
                </div>

                <form onSubmit={saveTransaction}>
                  <div className="form-grid">
                    <Field
                      label={
                        page === "Purchases" ? "Supplier" : "Customer"
                      }
                    >
                      <select
                        required
                        value={partyId}
                        onChange={(e) => setPartyId(e.target.value)}
                      >
                        <option value="">Select</option>

                        {(page === "Purchases"
                          ? suppliers
                          : customers
                        )
                          .filter(active)
                          .map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name}
                            </option>
                          ))}
                      </select>
                    </Field>

                    {page === "Sales" && (
                      <Field label="Payment Type">
                        <select
                          value={paymentType}
                          onChange={(e) =>
                            setPaymentType(e.target.value)
                          }
                        >
                          <option>Cash</option>
                          <option>Credit</option>
                        </select>
                      </Field>
                    )}
                  </div>

                  <div className="line-list">
                    {lines.map((line, index) => (
                      <div className="line-row" key={index}>
                        <Field label="Product">
                          <select
                            required
                            value={line.productId}
                            onChange={(e) =>
                              updateLine(
                                index,
                                "productId",
                                e.target.value
                              )
                            }
                          >
                            <option value="">Select product</option>

                            {products.filter(active).map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name}
                                {page === "Sales"
                                  ? ` — Stock: ${p.stock ?? 0}`
                                  : ""}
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
                            onChange={(e) =>
                              updateLine(
                                index,
                                "quantity",
                                e.target.value
                              )
                            }
                          />
                        </Field>

                        <Field label="Unit Price">
                          <input
                            type="number"
                            min="0.01"
                            step="0.01"
                            required
                            value={line.unitPrice}
                            onChange={(e) =>
                              updateLine(
                                index,
                                "unitPrice",
                                e.target.value
                              )
                            }
                          />
                        </Field>

                        <Field label="Line Total">
                          <div className="calculated">
                            {money(
                              Number(line.quantity) *
                                Number(line.unitPrice)
                            )}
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
                      onClick={() =>
                        setLines((previous) => [
                          ...previous,
                          newLine(),
                        ])
                      }
                    >
                      <Plus size={17} />
                      Add Item
                    </button>

                    <div className="transaction-total">
                      <span>Grand Total</span>
                      <strong>{money(transactionTotal)}</strong>
                    </div>

                    <button
                      type="submit"
                      className="primary-button"
                      disabled={saving}
                    >
                      {saving ? "Saving..." : `Save ${page.slice(0, -1)}`}
                    </button>
                  </div>

                  {lines.length > 1 && (
                    <p className="form-hint">
                      Multiple-item form preview available.
                      Backend upgrade required before saving multiple items.
                    </p>
                  )}
                </form>
              </section>

              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>{page} History</h2>
                    <p>Completed transactions</p>
                  </div>
                </div>

                <Table
                  headers={[
                    "ID",
                    "Date",
                    page === "Purchases" ? "Supplier" : "Customer",
                    "Amount",
                    "Details",
                  ]}
                  rows={(page === "Purchases"
                    ? purchases
                    : sales
                  ).map((item) => [
                    String(item.id),
                    dateText(
                      item.purchaseDate ?? item.saleDate
                    ),
                    page === "Purchases"
                      ? getSupplier(item.supplierId)
                      : getCustomer(item.customerId),
                    money(item.totalAmount),
                    <button
                      className="icon-button"
                      onClick={() => setDetail(item)}
                    >
                      <Eye size={19} />
                    </button>,
                  ])}
                />
              </section>
            </>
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
              </div>

              <Table
                headers={[
                  "Product",
                  "Category",
                  "Purchase Price",
                  "Selling Price",
                  "Current Stock",
                  "Status",
                ]}
                rows={products
                  .filter((p) =>
                    p.name.toLowerCase().includes(search.toLowerCase())
                  )
                  .map((p) => [
                    p.name,
                    p.category ??
                      categories.find((c) => c.id === p.categoryId)
                        ?.name ??
                      "-",
                    money(p.purchasePrice),
                    money(p.sellingPrice),
                    String(p.stock ?? 0),
                    <Status item={p} />,
                  ])}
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

                    <button
                      className="primary-button form-button"
                      disabled={saving}
                    >
                      {saving ? "Saving..." : "Save Collection"}
                    </button>
                  </div>
                </form>
              </section>

              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>Collection History</h2>
                    <p>Customer payment records</p>
                  </div>
                </div>

                <Table
                  headers={["ID", "Date", "Customer", "Amount"]}
                  rows={collections.map((c) => [
                    String(c.id),
                    dateText(c.collectionDate),
                    getCustomer(c.customerId),
                    money(c.amount),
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

      {detail && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-heading">
              <h2>Transaction #{detail.id}</h2>

              <button
                className="icon-button"
                onClick={() => setDetail(null)}
              >
                <X size={22} />
              </button>
            </div>

            <div className="detail-grid">
              <span>Product</span>
              <strong>{getProduct(detail.productId)}</strong>

              <span>Quantity</span>
              <strong>{detail.quantity ?? "-"}</strong>

              <span>Unit Price</span>
              <strong>{money(detail.unitPrice)}</strong>

              <span>Payment</span>
              <strong>{detail.paymentType ?? "-"}</strong>

              <span>Total</span>
              <strong>{money(detail.totalAmount)}</strong>
            </div>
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

function Field({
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

function Status({ item }: { item: Item }) {
  return (
    <span className={`status ${active(item) ? "active" : "inactive"}`}>
      {active(item) ? "Active" : "Inactive"}
    </span>
  );
}

function Actions({
  item,
  edit,
  toggle,
}: {
  item: Item;
  edit: () => void;
  toggle: () => void;
}) {
  return (
    <div className="actions">
      <button
        className="icon-button"
        title="Edit"
        onClick={edit}
      >
        <Pencil size={17} />
      </button>

      <button
        className="icon-button"
        title={active(item) ? "Deactivate" : "Activate"}
        onClick={toggle}
      >
        {active(item) ? (
          <Archive size={17} />
        ) : (
          <RotateCcw size={17} />
        )}
      </button>
    </div>
  );
}

function Table({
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

export default App;