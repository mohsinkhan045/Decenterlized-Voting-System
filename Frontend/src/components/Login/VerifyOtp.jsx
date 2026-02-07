import React, { useState, useEffect } from "react";
import { useHistory, useLocation, NavLink } from "react-router-dom/cjs/react-router-dom.min";
import { AuthAPI } from "../../api";

const VerifyOtp = () => {
  const history = useHistory();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);

  // Agar user forgot password se aaya hai to email set karo
  useEffect(() => {
    const fromState = location?.state?.email;
    if (fromState) setEmail(fromState);
  }, [location]);

  const submit = async (e) => {
    e.preventDefault();

    if (!email || !otp || loading) return;

    try {
      setLoading(true);

      // OTP verify API call
      const res = await AuthAPI.verifyOtp({ email, otp });

      // Backend se token uthao
      const token = res?.token;
      if (!token) {
        alert("Token nahi mila. Dobara try karo.");
        return;
      }

      alert("OTP verified successfully");

      // Reset password page par token ke sath navigate karo
      history.push("/reset-password", { token });

    } catch (e) {
      alert(e?.message || "Invalid OTP");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-blue-50 flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-strong border border-gray-100 p-6">
        <h1 className="text-2xl font-extrabold text-gray-900 mb-1">Verify OTP</h1>
        <p className="text-sm text-gray-600 mb-6">We sent an OTP to your email.</p>

        <form onSubmit={submit} className="space-y-4">

          {/* Email input */}
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full bg-gray-50 rounded-md border border-gray-300 
                focus:border-emerald-600 focus:ring-2 focus:ring-emerald-200 
                text-base text-gray-700 py-2 px-3 transition"
            />
          </div>

          {/* OTP input */}
          <div>
            <label htmlFor="otp" className="block text-sm font-medium text-gray-700 mb-2">OTP</label>
            <input
              id="otp"
              type="text"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              required
              className="w-full bg-gray-50 rounded-md border border-gray-300 
                focus:border-emerald-600 focus:ring-2 focus:ring-emerald-200 
                text-base text-gray-700 py-2 px-3 transition"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-emerald-600 hover:bg-emerald-700 
              text-white px-4 py-2 rounded-lg transition disabled:opacity-60"
          >
            {loading ? "Verifying..." : "Verify OTP"}
          </button>
        </form>

        <div className="mt-4 text-center">
          <NavLink to="/forgot-password" className="text-emerald-700 hover:text-emerald-800">Back</NavLink>
        </div>
      </div>
    </div>
  );
};

export default VerifyOtp;
