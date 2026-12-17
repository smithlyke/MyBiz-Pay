import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";


const LogIn = () => {
    const { login } = useAuth();
    const navigate = useNavigate();

    const [formData, setFormData] =useState({
        email: "",
        password: ""
    });

    const [err, setErr] =useState("");
    const [submitting, setSubmitting] = useState(false);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value});
    };

    const handleSubmit  = async(e) => {
        e.preventDefault();
        setErr("");
        setSubmitting(true);

        try{
            await login(formData);
            navigate("/dashboard");
        } catch (err) {
            setErr(err.response?.data?.message || "Invalid email or password");
        } finally {
            setSubmitting(false);
        }
    };

    return(
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
            <div className="max-w-md w-full bg-white rounded-xl shadow-md p-8">
                <h1 className="text-2xl font-bold text-slate-800 mb-1">Welcome back to MyBiz-Pay</h1>
                <p className="text-sm text-slate-500 mb-6">LogIn to view your business and balances</p>

                {err && (
                    <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg mb-4 border border-red-200">
                        {err}

                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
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
                        <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                        <input
                        name="password"
                        type="password"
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
                        {submitting ? "Logging in..." : "Log In"}
                    </button>

                </form>

                <p className="text-sm text-center text-slate-600 mt-6">
                    Don't have an account?{ " "}
                    <Link to="/register" className="text-emerald-600 font-semibold hover:underline"> 
                    Create Account
                    </Link>
                </p>

            </div>

        </div>
    );
};

export default LogIn;