import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext"
import api from "../api/axios"

const Dashboard = () =>{
    //   To grab loggedIn user and logout function from AuthContext
    const { user, logout } = useAuth();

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

    //    To fetch all businesses belonging to the logged in user
    const fetchBusinesses = async () => {
        try {
            const res = await api.get("/businesses/my-businesses");
            setMemberships(res.data.memberships);
        } catch (err) {
            console.error("failed to load businesses", err);
        } finally{
            setLoadingBusinesses(false);
        }
    };

    //     Run fetchBusinesses() once as soon as the Dashboard loads
    useEffect(() => {
        fetchBusinesses();
    }, []);

    const handleChange = (e) => {
        setFormData({...formData, [e.target.name]: e.target.value });
    };

    //    Submit the form to create a new business on the backend
    const handleCreateBusiness = async (e) =>{
        e.preventDefault();
        setErr("");
        setMessage("");
        setCreating(true);

        try {
            const res = await api.post("/businesses", formData);
            setMessage(`created "${res.data.business.name}" (${res.data.business.businessId})!`);
            //   Clear the form iputs
            setFormData({ name: "", businessType: "General", phone: "", address: ""});

            //     Refresh the list of businesses so the new one appears immediately
            fetchBusinesses();
        } catch (err) {
            setErr(err.response?.data?.message || " Could not create business");
        } finally{
            setCreating(false);
        }
    };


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
                            <div
                            key={item._id}
                            className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm"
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
                            </div>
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

                {message &&(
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

        </main>

    </div>
);
};

export default Dashboard;