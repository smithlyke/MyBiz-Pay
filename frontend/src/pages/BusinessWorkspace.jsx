import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../api/axios";

const BusinessWorkSpace = () =>{
  //    Grab the business mongodb_id from the url(/business/:businessId)
  const  {businessId} = useParams();

  const [business, setBusiness] = useState(null);
    const [customers, setCustomers] = useState([]);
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
    const [message, setMessage] = useState("");
    const [err, setErr] = useState("");

    //   fetch this business's details and it's customer list
    const fetchWorkSpaceData = async ( searchTerm ="" ) => {
      try { 
              // 1. Get user's memberships to find this specific business's name & PB-XXXXXX code
              const bizRes = await api.get("/businesses/my-businesses");
              const currentMembership = bizRes.data.memberships.find(
                (m) => m.business?._id ===businessId
              );
              if (currentMembership) {
                setBusiness(currentMembership.business);
              }

                   // 2.    Get all customers belonging to this specific business
                   const cusRes = await api.get(
                    `/customers/business/${businessId}?search=${encodeURIComponent(searchTerm)}`
                   );
                   setCustomers(cusRes.data.customers);
      } catch (err) {

        console.error("error loading Workspace:", err);
      }finally {
        setLoading(false);
      }
    };
  

  useEffect(() => { fetchWorkSpaceData();}, [businessId])

    //    Run search whenever user types in the search bar
    const handleSearch = (e) => {
      const value = e.target.value;
      setSearch(value);
      fetchWorkSpaceData(value);
    };

    const handleChange = (e) => {
      setFormData({ ...formData, [e.target.name]: e.target.value});
    };

    const handleAddCustomer = async (e) => {
      e.preventDefault();
      setErr("");
      setMessage("");
      setSubmitting(true);

      try {

        const res =await api.post(`/customers/business/${businessId}`, formData);
        setMessage(`Added customer "${res.data.customer.fullName}!"`);
        setFormData({ fullName: "", phone: "", email: "", address: "", notes: ""});
        fetchWorkSpaceData(search);
      }catch (err) {
        setErr(err.response?.data.message || "could not add customer");
      } finally {
        setSubmitting(false);
      }
    };

    if (loading) {
      return <div className="min-h-screen flex items-center justify-center text-slate-500">Loading workSpace...</div>;
    }

    return (
      <div className="min-h-screen bg-slate-50">
        {/* Top Bar */}
        <nav className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/dashboard" className = "text-sm font-medium text-slate-500 hover:text-emerald-600">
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
          {/* Section 1: Add a New Customer */}

          <section className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <h2 className="text-lg font-bold text-slate-800 mb-1"> Add New Cutomer</h2>
            <p className="text-sm text-slate-500 mb-4">
              Add walk-in or credit customers to track their purchases and Naira balances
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

            <form onSubmit={handleAddCustomer} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Customer Full Name *</label>
                <input
                type="text"
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                placeholder="e.g Dera felix"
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
                <label className="block text-sm font-medium text-slate-700 mb-1">Email (optinal)</label>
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
                <label className="block text-sm font-medium text-slate-700 mb-1">Address /Notes</label>
                <input 
                type="text"
                name="address"
                value={formData.address}
                onChange={handleChange}
                placeholder="e,g. 102b nwga rd, Aba"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="md:col-span-2">
                <button
                type="submit"
                disabled={submitting}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-6 py-2.5 rounded-lg transition disabled:opacity-50"
                >
                  {submitting ? "Adding..." :" Add Customer"}
                </button>
              </div>
            </form>
          </section>

                  {/* Section 2: Customer Directory & Naira Balances */}
          <section className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
              <h2 className="text-lg font-bold text-slate-800">
                Customer Directory ({customers.length})
              </h2>
              <input
              type="text"
              value={search}
              onChange={handleSearch}
              placeholder="Search by name or phone..."
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm w-full sm:w-64 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />

            </div>

            {customers.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">
                No customers found. Add your first customer using the form above!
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
                        <td className="py-3 px-4 text-slate-600">{cust.phone ||  "—"}</td>
                        <td className="py-3 px-4">
                          {cust.linkedUser ? (
                            <span className="text-xs bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-200">
                              App Linked
                            </span>
                          ) : (
                            <span className ="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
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
}  

export default BusinessWorkSpace;