import React, { useState } from "react";
import { useHistory, NavLink } from "react-router-dom/cjs/react-router-dom.min";
import { AuthAPI } from "../../api";

const ForgotPassword = () => {
  const history = useHistory();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!email || loading) return;
    try {
      setLoading(true);
      await AuthAPI.forgotPassword({ email });
      alert("OTP sent to your email");
      history.push({ pathname: "/verify-otp", state: { email } });
    } catch (e) {
      alert(e?.message || "Failed to send OTP");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-blue-50 flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-strong border border-gray-100 p-6">
        <h1 className="text-2xl font-extrabold text-gray-900 mb-1">Forgot password</h1>
        <p className="text-sm text-gray-600 mb-6">Enter your email to receive an OTP.</p>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">Email</label>
            <input id="email" type="email" value={email} onChange={(e)=>setEmail(e.target.value)} required className="w-full bg-gray-50 rounded-md border border-gray-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-200 text-base text-gray-700 py-2 px-3 transition" />
          </div>
          <button type="submit" disabled={loading} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg transition disabled:opacity-60">{loading ? "Sending..." : "Send OTP"}</button>
        </form>
        <div className="mt-4 text-center">
          <NavLink to="/login" className="text-emerald-700 hover:text-emerald-800">Back to login</NavLink>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;


