import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../api/axios";

const BusinessWorkSpace = () => {
  //    Grab the business mongodb_id from the url(/business/:businessId)
  const { businessId } = useParams();

  const [business, setBusiness] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  //       State for add new customer form
  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    email: "",
    address: "",
    notes: ""
  });

  const [submitting, setSubmitting] = useState(false);

  //  Record Sale form state
  const [saleForm, setSaleForm] = useState({
    customerId: "",
    productId: "",
    quantity: "1",
    description: "",
    totalAmount: "",
    amountPaid: "",
    paymentMethod: "cash"
  });
  const [recordingSale, setRecordingSale] = useState(false);

  //   record Debt Repayment form State
  const [paymentForm, setPaymentForm] = useState({
    customerId: "",
    amountPaid: "",
    paymentMethod: "transfer",
    description: ""
  });
  const [recordingPayment, setRecordingPayment] = useState(false);

  // 4. Inventory / Products state
  const [products, setProducts] = useState([]);
  const [productForm, setProductForm] = useState({
    name: "",
    category: "",
    costPrice: "",
    sellingPrice: "",
    stockQuantity: "",
    lowStockThreshold: "5"
  });
  const [addingProduct, setAddingProduct] = useState(false);

  const [message, setMessage] = useState("");
  const [err, setErr] = useState("");

  // Derived sale values for live validation & debt spillover feedback
  const selectedSaleCustomer = customers.find((c) => c._id === saleForm.customerId) || null;
  const customerPreviousDebt = selectedSaleCustomer ? Number(selectedSaleCustomer.balanceOwed || 0) : 0;
  const saleTotalNum = Number(saleForm.totalAmount || 0);
  const salePaidNum = Number(saleForm.amountPaid || 0);
  const maxSalePayable = selectedSaleCustomer ? saleTotalNum + customerPreviousDebt : saleTotalNum;

  //   fetch this business info, customers and recent transactions
  const fetchWorkSpaceData = async (searchTerm = "") => {
    try {

      // 1. Get user's memberships to find this specific business's name & PB-XXXXXX code
      const prodRes = await api.get(`/products/business/${businessId}`);
      setProducts(prodRes.data.products);

      const bizRes = await api.get("/businesses/my-businesses");
      const currentMembership = bizRes.data.memberships.find(
        (m) => m.business?._id === businessId
      );
      if (currentMembership) {
        setBusiness(currentMembership.business);
      }

      // 2.    Get all customers belonging to this specific business

      const cusRes = await api.get(
        `/customers/business/${businessId}?search=${encodeURIComponent(searchTerm)}`
      );
      setCustomers(cusRes.data.customers);

      //3. Get recent transactions for this business
      const txRes = await api.get(`/transactions/business/${businessId}`);
      setTransactions(txRes.data.transactions);
    } catch (err) {
      console.error("error loading Workspace:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchWorkSpaceData(); }, [businessId])

  //    Run search whenever user types in the search bar
  const handleSearch = (e) => {
    const value = e.target.value;
    setSearch(value);
    fetchWorkSpaceData(value);
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleAddCustomer = async (e) => {
    e.preventDefault();
    setErr("");
    setMessage("");
    setSubmitting(true);

    try {

      const res = await api.post(`/customers/business/${businessId}`, formData);
      setMessage(`Added customer "${res.data.customer.fullName}!"`);
      setFormData({ fullName: "", phone: "", email: "", address: "", notes: "" });
      fetchWorkSpaceData(search);
    } catch (err) {
      setErr(err.response?.data.message || "could not add customer");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecordSale = async (e) => {
    e.preventDefault();
    setErr("");
    setMessage("");

    if (saleTotalNum <= 0 || salePaidNum < 0) {
      setErr("Please enter valid sale and payment amounts.");
      return;
    }

    //  Walk-in customer rule: must pay exact total amount
    if (!selectedSaleCustomer && salePaidNum !== saleTotalNum) {
      setErr(
        "Walk-in customers must pay the exact total amount. Add or select a registered customer to allow credit."
      );
      return;
    }

    //  Registered customer rule: cannot pay more than current sale + existing debt
    if (selectedSaleCustomer && salePaidNum > maxSalePayable) {
      setErr(
        `Amount paid cannot exceed total payable balance (₦${maxSalePayable.toLocaleString()}).`
      );
      return;
    }

    setRecordingSale(true);

    try {
      const res = await api.post(`/transactions/business/${businessId}/sale`, saleForm);
      setMessage(res.data.message);
      setSaleForm({
        customerId: "",
        productId: "",
        description: "",
        quantity: "1",
        totalAmount: "",
        amountPaid: "",
        paymentMethod: "cash"
      });
      fetchWorkSpaceData(search);
    } catch (err) {
      setErr(err.response?.data.message || "Could not record sale");
    } finally {
      setRecordingSale(false);
    }
  };

  // Auto-fill price when picking a product in the Record Sale form
  const handleSelectProduct = (e) => {
    const selectedId = e.target.value;
    const found = products.find((p) => p._id === selectedId);
    if (found) {
      const qty = Number((saleForm.quantity || 1));
      setSaleForm({
        ...saleForm,
        productId: selectedId,
        description: found.name,
        totalAmount: String(found.sellingPrice * qty)
      });
    } else {
      setSaleForm({ ...saleForm, productId: "", description: "", totalAmount: "" });
    }
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    setErr("");
    setMessage("");
    setAddingProduct(true);
    try {
      const res = await api.post(`/products/business/${businessId}`, productForm);
      setMessage(res.data.message);
      setProductForm({
        name: "",
        category: "General",
        costPrice: "",
        sellingPrice: "",
        stockQuantity: "",
        lowStockThreshold: "5"
      });
      fetchWorkSpaceData(search);
    } catch (err) {
      setErr(err.response?.data?.message || "Could not add product");
    } finally {
      setAddingProduct(false);
    }
  };

  const handleRestock = async (productId) => {
    const qty = prompt("How many units are you adding to stock?");
    if (!qty || Number(qty) <= 0) return;
    try {
      const res = await api.patch(`/products/business/${businessId}/${productId}/restock`, {
        quantityToAdd: Number(qty)
      });
      setMessage(res.data.message);
      fetchWorkSpaceData(search);
    } catch (err) {
      setErr(err.response?.data?.message || "Could not restock product");
    }
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    setErr("");
    setMessage("");
    setRecordingPayment(true);

    try {
      const res = await api.post(`/transactions/business/${businessId}/payment`, paymentForm);
      setMessage(res.data.message);
      setPaymentForm({
        customerId: "",
        amountPaid: "",
        paymentMethod: "transfer",
        description: ""
      });
      fetchWorkSpaceData(search);
    } catch (error) {
      setErr(error.response?.data?.message || "Could not record payment");
    } finally {
      setRecordingPayment(false);
    }
  }

  const totalSalesRevenue = transactions
  .filter((tx) => tx.type === "sale")
  .reduce((sum, tx) => sum + (tx.totalAmount || 0), 0);

  const totalCashCollected = transactions.reduce(
    (sum, tx) => sum + (tx.amountPaid || 0),
    0
  );

  const totalCustomerDebt = customers.reduce(
    (sum, cust) => sum + (cust.balanceOwed || 0),
    0
  );

  const lowStockCount = products.filter(
    (prod) => prod.stockQuantity <= prod.lowStockThreshold
  ).length;

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-slate-500">Loading workSpace...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Bar */}
      <nav className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link to="/dashboard" className="text-sm font-medium text-slate-500 hover:text-emerald-600">
            ← Back to Dashboard
          </Link>
          <span className="text-slate-300">|</span>
          <h1 className="text-lg font-bold text-slate-800">{business?.name || "Business Workspace"}</h1>
          {business?.businessId && (
            <span className="text-xs font-mono bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full border border-emerald-200">
              {business.businessId}
            </span>
          )}
        </div>
      </nav>

      <main className="max-w-5xl mx-auto p-6 space-y-8">
        {/* Global Status Banner for Sales, Repayments, and Customers */}
        {message && (
          <div className="bg-emerald-50 text-emerald-700 text-sm p-3 rounded-lg border border-emerald-200">
            {message}
          </div>
        )}
        {err && (
          <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg border border-red-200">
            {err}
          </div>
        )}

                {/* Live Naira Business Summary Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
            <p className="text-xs font-medium uppercase text-slate-500">Total Sales</p>
            <p className="text-2xl font-mono font-bold text-slate-800 mt-1">
              ₦{totalSalesRevenue.toLocaleString()}
            </p>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
            <p className="text-xs font-medium uppercase text-slate-500">Cash / Bank Collected</p>
            <p className="text-2xl font-mono font-bold text-emerald-600 mt-1">
              ₦{totalCashCollected.toLocaleString()}
            </p>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
            <p className="text-xs font-medium uppercase text-slate-500">Customer Debt Owed</p>
            <p className="text-2xl font-mono font-bold text-red-600 mt-1">
              ₦{totalCustomerDebt.toLocaleString()}
            </p>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
            <p className="text-xs font-medium uppercase text-slate-500">Low-Stock Alerts</p>
            <p className={`text-2xl font-mono font-bold mt-1 ${lowStockCount > 0 ? "text-amber-600" : "text-slate-800"}`}>
              {lowStockCount} {lowStockCount === 1 ? "Item" : "Items"}
            </p>
          </div>
        </section>

        {/* Section 1: Record Sale & Record Debt Repayment*/}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Record a Sale */}
          <section className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <h2 className="text-lg font-bold text-slate-800 mb-1"> Record a Sale</h2>
            <p className="text-sm text-slate-500 mb-4">
              Record cash sales or credit purchases in Naira.
            </p>

            <form onSubmit={handleRecordSale} className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-slate-700  mb-1">
                  Customer (Required for credit)
                </label>
                <select
                  value={saleForm.customerId}
                  onChange={(e) => setSaleForm({ ...saleForm, customerId: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="">-- Walk-in Cash Customer --</option>
                  {customers.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.fullName} {c.phone ? `(${c.phone})` : ""}
                      {Number(c.balanceOwed || 0) > 0 ? `— Owes: ₦${Number(c.balanceOwed).toLocaleString()}` : ""}                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Select Product from Inventory (Optional)
                </label>
                <select
                  value={saleForm.productId}
                  onChange={handleSelectProduct}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="">-- Custom / Unlisted Item --</option>
                  {products.map((p) => (
                    <option key={p._id} value={p._id} disabled={p.stockQuantity === 0}>
                      {p.name} — ₦{p.sellingPrice.toLocaleString()} ({p.stockQuantity} in stock)
                    </option>
                  ))}
                </select>
              </div>


              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Items / Description *</label>
                <input
                  type="text"
                  value={saleForm.description}
                  onChange={(e) => setSaleForm({ ...saleForm, description: e.target.value })}
                  placeholder="e.g. 5 yrds Akara fabric"
                  required
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Total Amount (₦) *</label>
                  <input
                    type="number"
                    min="1"
                    value={saleForm.totalAmount}
                    onChange={(e) => setSaleForm({ ...saleForm, totalAmount: e.target.value })}
                    placeholder="15000"
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Amount Paid Now (₦)</label>
                  <input
                    type="number"
                    min="0"
                    value={saleForm.amountPaid}
                    onChange={(e) => setSaleForm({ ...saleForm, amountPaid: e.target.value })}
                    placeholder="0 for full credit"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>


              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Payment Method</label>
                <select
                  value={saleForm.paymentMethod}
                  onChange={(e) => setSaleForm({ ...saleForm, paymentMethod: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="cash">Cash</option>
                  <option value="transfer">Bank</option>
                  <option value="pos">POS</option>
                  <option value="credit">Full Credit (Pay Later)</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={recordingSale}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 rounded-lg text-sm transition disabled:opacity-50"
              >
                {recordingSale ? "Recording Sale..." : "Record Sale"}
              </button>
            </form>
          </section>

          {/* Record a Customer Debt Repayment */}
          <section className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <h2 className="text-lg font-bold text-slate-800 mb-1">Record Debt Payment</h2>
            <p className="text-sm text-slate-500 mb-4">
              Log money recieved from a customeer to reduce their balace owed.
            </p>
            <form onSubmit={handleRecordPayment} className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Select Customer *</label>
                <select
                  value={paymentForm.customerId}
                  onChange={(e) => setPaymentForm({ ...paymentForm, customerId: e.target.value })}
                  required
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="">-- choose Customer --</option>
                  {customers.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.fullName} (Owes: ₦{c.balanceOwed.toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Amount Paid (₦) *</label>
                <input
                  type="number"
                  min="1"
                  value={paymentForm.amountPaid}
                  onChange={(e) => setPaymentForm({ ...paymentForm, amountPaid: e.target.value })}
                  placeholder="5000"
                  required
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Payment Method</label>
                <select
                  value={paymentForm.paymentMethod}
                  onChange={(e) => setPaymentForm({ ...paymentForm, paymentMethod: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="transfer">Bank Transfer</option>
                  <option value="cash">Cash Payment</option>
                  <option value="pos">POS</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Notes</label>
                <input
                  type="text"
                  value={paymentForm.description}
                  onChange={(e) => setPaymentForm({ ...paymentForm, description: e.target.value })}
                  placeholder="Write notes..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <button
                type="submit"
                disabled={recordingPayment}
                className="w-full bg-slate-800 hover:bg-slate-900 text-white font-semibold py-2.5 rounded-lg text-sm transition disabled:opacity-50"
              >
                {recordingPayment ? "Recording Payment..." : "Record Payment"}
              </button>
            </form>
          </section>
        </div>

        {/* Section 2:   Transaction Ledger */}
        <section className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <h2 className="text-lg font-bold text-slate-800 mb-4">
            Transaction Ledger ({transactions.length})
          </h2>

          {transactions.length === 0 ? (
            <p className="text-sm text-slate-500">NO sales or Repayments recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Description</th>
                    <th className="py-3 px-4">Method</th>
                    <th className="py-3 px-4 text-right">Total (₦)</th>
                    <th className="py-3 px-4 text-right">Paid (₦)</th>
                    <th className="py-3 px-4 text-right">Credit (₦)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {transactions.map((tx) => (
                    <tr key={tx._id} className="hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <span
                          className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${tx.type === "payment"
                            ? "bg-blue-50 text-blue-700 border border-blue-200"
                            : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            }`}
                        >
                          {tx.type}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-800">
                        {tx.customer?.fullName || "Walk-in"}
                      </td>
                      <td className="py-3 px-4 text-slate-600">{tx.description}</td>
                      <td className="py-3 px-4 text-slate-500 uppercase text-xs">{tx.paymentMethod}</td>
                      <td className="py-3 px-4 text-right font-mono">
                        ₦{(tx.totalAmount || 0).toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-emerald-700">
                        ₦{(tx.amountPaid || 0).toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-red-600">
                        {tx.creditAmount > 0 ? `₦${(tx.creditAmount || 0).toLocaleString()}` : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

        </section>
        {/*  Inventory & Stock Management */}
        <section className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-6">
          <div>
            <h2 className="text-lg font-bold text-slate-800 mb-1">Inventory & Stock</h2>
            <p className="text-sm text-slate-500 mb-4">
              Add products to track stock levels and auto-deduct quantities during sales.
            </p>

            <form onSubmit={handleAddProduct} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
              <input
                type="text"
                placeholder="Product Name"
                value={productForm.name}
                onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                required
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <input
                type="number"
                min="0"
                placeholder="Cost Price (₦)"
                value={productForm.costPrice}
                onChange={(e) => setProductForm({ ...productForm, costPrice: e.target.value })}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
              />
              <input
                type="number"
                min="0"
                placeholder="Selling Price (₦) *"
                value={productForm.sellingPrice}
                onChange={(e) => setProductForm({ ...productForm, sellingPrice: e.target.value })}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
              />
              <input
                type="number"
                min="0"
                placeholder="Opening Stock"
                value={productForm.stockQuantity}
                onChange={(e) => setProductForm({ ...productForm, stockQuantity: e.target.value })}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
              />
              <button
                type="submit"
                disabled={addingProduct}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2 px-4 rounded-lg text-sm transition disabled:opacity-50"
              >
                {addingProduct ? "Saving..." : "+ Add Product"}
              </button>
            </form>
          </div>

          {products.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-4 text-right">Cost (₦)</th>
                    <th className="py-3 px-4 text-right">Price (₦)</th>
                    <th className="py-3 px-4 text-center">In Stock</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {products.map((prod) => (
                    <tr key={prod._id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-medium text-slate-800">{prod.name}</td>
                      <td className="py-3 px-4 text-right font-mono text-slate-500">
                        ₦{prod.costPrice.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-slate-800">
                        ₦{prod.sellingPrice.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${prod.stockQuantity <= prod.lowStockThreshold
                            ? "bg-red-50 text-red-700 border border-red-200"
                            : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            }`}
                        >
                          {prod.stockQuantity} {prod.stockQuantity <= prod.lowStockThreshold ? "(Low)" : ""}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleRestock(prod._id)}
                          className="text-xs font-semibold text-emerald-600 hover:underline"
                        >
                          + Restock
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

            </div>
          )}

        </section>

        {/* Section 3   Add a New Customer */}
        <section className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <h2 className="text-lg font-bold text-slate-800 mb-1">Add New Customer</h2>
          <p className="text-sm text-slate-500 mb-4">
            Add walk-in or credit customers to track their purchases and Naira balances.
          </p>

          <form onSubmit={handleAddCustomer} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Customer Full Name *</label>
              <input
                type="text"
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                placeholder="e.g. Dera Felix"
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Phone Number</label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="07065626647"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email (Optional)</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                placeholder="customer@example.com"
                onChange={handleChange}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Address / Notes</label>
              <input
                type="text"
                name="address"
                value={formData.address}
                onChange={handleChange}
                placeholder="e.g. 102B Ngwa Rd, Aba"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={submitting}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-6 py-2.5 rounded-lg transition disabled:opacity-50"
              >
                {submitting ? "Adding..." : "Add Customer"}
              </button>
            </div>
          </form>
        </section>

        {/*Section 4: Customer Directory & Naira Balances */}
        <section className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
            <h2 className="text-lg font-bold text-slate-800">
              Customer Directory ({customers.length})
            </h2>
            <input
              type="text"
              value={search}
              onChange={handleSearch}
              placeholder="Search by Name or Phone.."
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm w-full sm:w-64 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {customers.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">
              No Customers found. Add your first customer using the form above!.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Phone</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Balance Owed (₦)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {customers.map((cust) => (
                    <tr key={cust._id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-medium text-slate-800">{cust.fullName}</td>
                      <td className="py-3 px-4 text-slate-600">{cust.phone || "—"}</td>
                      <td className="py-3 px-4">
                        {cust.linkedUser ? (
                          <span className="text-xs bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-200">
                            App Linked
                          </span>
                        ) : (
                          <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                            Walk-in
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-slate-800">
                        ₦{cust.balanceOwed.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

      </main>
    </div>
  );
};

export default BusinessWorkSpace;