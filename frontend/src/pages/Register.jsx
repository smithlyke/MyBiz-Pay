import { useState } from "react";
import{ Link, useNavigate} from "react-router-dom";
import { useAuth } from "../context/AuthContext";


const Register = () => {

    //  Grab the 'register' helper we built in AuthContext
    const { register} = useAuth();
    const navigate = useNavigate();

    //    Track what the user types into each input box
    const [formData, setFormData] = useState({
        fullName: "",
        email: "",
        phone: "",
        password: "",
        accountType: "business"
    });

    //    State to display error messages
    const [err, setErr] = useState("");
    const [submitting, setSubmitting] = useState(false);

    //     Updates the matching field in 'formData' whenever the user types
    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    //      when the user clicks the "Create Account" button
    const handleSubmit = async (e) => {
        e.preventDefault();  //  stops the browser from loading the page
        setErr("");
        setSubmitting(true);

        try{
            await register(formData);

            //   Registration succeeded! Send them straight to the dashboard
            navigate("/dashboard");
        } catch (err) {
                        //    Grab the exact error message sent by our backend's res.status(400).json({ message })
                        setErr(err.response?.data?.message || "Registration failed");
        } finally{
            setSubmitting(false);
        }
        

    };
    return(
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
            <div className="max-w-md w-full bg-white rounded-xl shadow-md p-8">
                <h1 className="text-2xl font-bold text-slate-800 mb-1">Create your MyBiz account</h1>
                <p className="text-sm text-slate-500 mb-6">Manage sales, debts, and balances in Naira</p>
                {/* show a red alert box only if 'err' is not empty */}
                {err && (
                    <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg mb-4 border border-red-200 ">{err}</div>

                )}
                
                <form onSubmit={ handleSubmit } className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                    <input
                    type="text"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    placeholder="e.g. Kamara Smith"
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"

                    />
                    </div>  

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
                        <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        placeholder="you@example.com"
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
                        placeholder="07065623567"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Account Type</label>
                        <select
                        name="accountType"
                        value={formData.accountType}
                        onChange={handleChange}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        >
                            <option value="business">Business Owner</option>
                            <option value="customer">Customer</option>
                            <option value="both">Both(Business & Customer)</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                            password (min. 8 characters)
                        </label>
                        <input
                        type="password"
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        placeholder="********"
                        required
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                    </div>

                    <button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 rounded-lg transition disabled:opacity-50"
                    >
                        {submitting? "Creating Account... " : "Create Account"}
                    </button>
                </form>

                <p className="text-sm text-center text-slate-600 mt-6">
                    Already have an account?{" "}
                    <Link to="/login"className="text-emerald-600 font-semibold hover:underline">
                    LogIn
                    </Link>

                </p>
        </div>
     </div>
    );
};

export default Register;