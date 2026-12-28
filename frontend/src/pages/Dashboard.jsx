import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext"
import api from "../api/axios"
import { Link } from "react-router-dom"

const Dashboard = () => {
    //   To grab loggedIn user and logout function from AuthContext
    const { user, logout } = useAuth();
    //first part: State For Shops You Own
    //   To hold the list of businesses this user belongs to
    const [memberships, setMemberships] = useState([]);
    const [loadingBusinesses, setLoadingBusinesses] = useState(true);

    //     To create a new business form 
    const [formData, setFormData] = useState({
        name: "",
        businessType: "General",
        phone: "",
        address: ""
    });
    const [creating, setCreating] = useState(false);
    const [message, setMessage] = useState("");
    const [err, setErr] = useState("");

    //   Part 2: State For Shops You Buy From (Customer View)
    const [connectedShops, setConnectedShops] = useState([]);
    const [businessCode, setBusinessCode] = useState("");
    const [connecting, setConnecting] = useState(false);
    const [connectMsg, setConnectingMsg] = useState("")
    const [connectErr, setConnectErr] = useState("");
    const [selectedShopReceipts, setSelectedShopReceipts] = useState(null);
    const [loadingReceipts, setLoadingReceipts] = useState(false);

    const handleViewReceipts = async (businessObj) => {
        if (!businessObj?._id) return;
        setLoadingReceipts(true);
        try {
            const res = await api.get(`/transactions/my-receipts/${businessObj._id}`);
            setSelectedShopReceipts({
                business: businessObj,
                transactions: res.data.transactions
            });
        } catch (error) {
            console.error("Failed to load receipts", error);
        } finally {
            setLoadingReceipts(false);
        }
    };


    //    To fetch all businesses belonging to the logged in user(Shops You Own)
    const fetchBusinesses = async () => {
        try {
            const res = await api.get("/businesses/my-businesses");
            setMemberships(res.data.memberships);
        } catch (err) {
            console.error("failed to load businesses", err);
        } finally {
            setLoadingBusinesses(false);
        }
    };

    //Fetch shops You Buy FRom
    const fetchConnectedShops = async () => {
        try {
            const res = await api.get("/customers/my-shops");
            setConnectedShops(res.data.connections);
        } catch (err) {
            console.error("Failed to load connected shops", err);
        }
    };


    //     Run Both Fethces When Dashboard loads
    useEffect(() => {
        fetchBusinesses();
        fetchConnectedShops();
    }, []);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    //    Submit the form to create a new business on the backend
    const handleCreateBusiness = async (e) => {
        e.preventDefault();
        setErr("");
        setMessage("");
        setCreating(true);

        try {
            const res = await api.post("/businesses", formData);
            setMessage(`created "${res.data.business.name}" (${res.data.business.businessId})!`);
            //   Clear the form iputs
            setFormData({ name: "", businessType: "General", phone: "", address: "" });

            //     Refresh the list of businesses so the new one appears immediately
            fetchBusinesses();
        } catch (err) {
            setErr(err.response?.data?.message || " Could not create business");
        } finally {
            setCreating(false);
        }
    };

    //  Connect To a Shop Using its PB-xxxxxx code
    const handleConnectShop = async (e) => {
        e.preventDefault();
        setConnectErr("");
        setConnectingMsg("");
        setConnecting(true);

        try {
            const res = await api.post("/customers/connect", { businessCode });
            setConnectingMsg(res.data.message);
            setBusinessCode("");
            fetchConnectedShops();
        } catch (err) {
            setConnectErr(err.response?.data.message || "Could not connect to business");
        } finally {
            setConnecting(false);
        }
    };
    //    The Visual screen
    return (
        <div className="min-h-screen bg-slate-50">
            {/*Top Navigator Bar */}
            <nav className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
                <div>
                    <span className="text-xl font-bold text-emerald-600">MyBiz-Pay</span>
                    <span className="ml-3 text-sm text-slate-500">Welcome, {user?.fullName}</span>
                </div>
                <button
                    onClick={logout}
                    className="text-sm font-medium text-slate-600 hover:text-red-600 transition"
                >
                    LogOut
                </button>
            </nav>

            {/*Main Content Area */}
            <main className="max-w-4xl mx-auto p-6 space-y-8">

                {/*Section 1: User's Businesses  */}
                <section>
                    <h2 className="text-lg font-bold text-slate-800 mb-3">Your Businesses</h2>

                    {loadingBusinesses ? (
                        <p className="text-sm text-slate-500">Loading Your Businesses...</p>
                    ) : memberships.length === 0 ? (
                        <div className="bg-white p-6 rounded-xl border border-slate-200 text-sm text-slate-500">
                            You haven't created or joined any business yet. Use the form below to create your first one!
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {memberships.map((item) => (
                                <Link
                                    key={item._id}
                                    to={`/business/${item.business?._id}`}
                                    className="block bg-white p-5 rounded-xl border border-slate-200 shadow-sm"
                                >
                                    <div className="flex items-center justify-between mb-2">
                                        <h3 className="font-bold text-slate-800">{item.business?.name}</h3>
                                        <span className="text-xs font-mono bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full border border-emerald-200">
                                            {item.business?.businessId}
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-500 capitalize">
                                        Role: <span className="font-medium text-slate-700">{item.role}</span> . type: {item.business?.businessType}
                                    </p>
                                    {item.business?.address && (
                                        <p className="text-xs text-slate-400 mt-1">{item.business.address}</p>
                                    )}
                                </Link>
                            ))}
                        </div>
                    )}

                </section>

                {/* Section 2: Create a New Business Form */}
                <section className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                    <h2 className="text-lg font-bold text-slate-800 mb-1">Create a Business</h2>
                    <p className="text-sm text-slate-500 mb-4">
                        Register your business to track sales, inventory, and customer balances in Naira
                    </p>

                    {message && (
                        <div className="bg-emerald-50 text-emerald-700 text-sm p-3 rounded-lg mb-4 border border-emerald-200">
                            {message}
                        </div>
                    )}

                    {err && (
                        <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg mb-4 border border-red-200">
                            {err}
                        </div>
                    )}



                    <form onSubmit={handleCreateBusiness} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Business Name *</label>
                            <input
                                type="text"
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                placeholder="e.g. Aba textile store"
                                required
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">BUsiness Type</label>
                            <input
                                type="text"
                                name="businessType"
                                value={formData.businessType}
                                onChange={handleChange}
                                placeholder="e.g. Retail, Supermarket, Pharmacy"
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Business Phone</label>
                            <input
                                type="tel"
                                name="phone"
                                value={formData.phone}
                                onChange={handleChange}
                                placeholder="07065653547"
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Address</label>
                            <input
                                type="text"
                                name="address"
                                value={formData.address}
                                onChange={handleChange}
                                placeholder="e.g. fk30 shopping center, Aba"
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            />
                        </div>

                        <div className="md:col-span-2">
                            <button
                                type="submit"
                                disabled={creating}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-6 py-2.5 rounded-lg transition disabled:opacity-50"
                            >
                                {creating ? "Creating..." : "Create Business"}
                            </button>
                        </div>
                    </form>
                </section>

                {/* Section 3: Connect to a Shop (Customer View) */}
                <section className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-6">
                    <div>
                        <h2 className="text-lg font-bold text-slate-800 mb-1">Connet to a Shop(Customer View)</h2>
                        <p className="text-sm text-slate-500 mb-4">
                            Enter a Shop's Business ID(e.g. PB-123456) to track your purchases and Naira balance with them.
                        </p>

                        {connectMsg && (
                            <div className="bg-emerald-50 text-emerald-700 text-sm p-3 rounded-lg mb-4 border border-emerald-200">
                                {connectMsg}
                            </div>
                        )}
                        {connectErr && (
                            <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg mb-4 border border-red-200">
                                {connectErr}
                            </div>
                        )}

                        <form onSubmit={handleConnectShop} className="flex flex-col sm:flex-row gap-3">
                            <input
                                type="text"
                                value={businessCode}
                                onChange={(e) => setBusinessCode(e.target.value)}
                                placeholder="Enter Business ID (e.g PB-456456)"
                                required
                                className="flex-1 px-3 py-2 border border-slate-300 rounded-lg uppercase font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            />
                            <button
                                type="submit"
                                disabled={connecting}
                                className="bg-slate-800 hover:bg-slate-900 text-white font-semibold px-6 py-2.5 rounded-lg transition disabled:opacity-50"
                            >
                                {connecting ? "connecting..." : "Connect Shop"}
                            </button>
                        </form>
                    </div>
                    {connectedShops.length > 0 && (
                        <div className="pt-4 border-t border-slate-100">
                            <h3 className="text-sm font-bold text-slate-700 mb-3">Shops You Buy From</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {connectedShops.map((conn) => (
                                    <div
                                        key={conn._id}
                                        onClick={() => handleViewReceipts(conn.business)}
                                        className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between transition"
                                    >
                                        <div>
                                            <h4 className="font-bold text-slate-800">{conn.business?.name}</h4>
                                            <span className="text-xs font-mono text-slate-500">{conn.business?.businessId}</span>
                                            <p className="text-xs text-emerald-600 font-medium mt-1">Click to view receipts →</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-xs text-slate-500">Balance Owed</p>
                                            <p className="font-mono font-bold text-slate-800">
                                                ₦{conn.balanceOwed.toLocaleString()}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            {loadingReceipts && <p className="text-sm text-slate-500 mt-4">Loading your receipts...</p>}

                            {selectedShopReceipts && (
                                <div className="mt-6 p-4 rounded-xl border border-slate-200 bg-white">
                                    <div className="flex items-center justify-between mb-3">
                                        <h4 className="font-bold text-slate-800">
                                            Your Receipts at {selectedShopReceipts.business.name}
                                        </h4>
                                        <button
                                            type="button"
                                            onClick={() => setSelectedShopReceipts(null)}
                                            className="text-xs text-slate-500 hover:text-slate-800"
                                        >
                                            Close ✕
                                        </button>
                                    </div>

                                    {selectedShopReceipts.transactions.length === 0 ? (
                                        <p className="text-sm text-slate-500">No transactions recorded for your account at this shop yet.</p>
                                    ) : (
                                        <ul className="divide-y divide-slate-100 text-sm">
                                            {selectedShopReceipts.transactions.map((tx) => (
                                                <li key={tx._id} className="py-2.5 flex items-center justify-between">
                                                    <div>
                                                        <span className="font-medium text-slate-800 capitalize">{tx.type}: </span>
                                                        <span className="text-slate-600">{tx.description}</span>
                                                    </div>
                                                    <div className="text-right font-mono text-xs">
                                                        <span className="text-emerald-700">Paid: ₦{(tx.amountPaid || 0).toLocaleString()}</span>
                                                        {tx.creditAmount > 0 && (
                                                            <span className="ml-3 text-red-600">Credit: ₦{tx.creditAmount.toLocaleString()}</span>
                                                        )}
                                                    </div>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            )}

                        </div>
                    )}
                </section>
            </main>
        </div>
    );
};

export default Dashboard;