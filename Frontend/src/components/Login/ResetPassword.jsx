import React, { useState, useEffect } from "react";
import { useHistory, useLocation, NavLink } from "react-router-dom/cjs/react-router-dom.min";
import { AuthAPI } from "../../api";

const ResetPassword = () => {
  const history = useHistory();
  const location = useLocation();

  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  // Page load par token receive karo
  useEffect(() => {
    const s = location?.state || {};
    console.log("TOKEN MILA:", s.token); // debugging
    if (s.token) setToken(s.token);
  }, [location]);

  const submit = async (e) => {
    e.preventDefault();

    // Password blank ho to return
    if (!password || !confirmPassword || loading) return;

    // Token missing ho to error
    if (!token) {
      alert("Token missing hai! Pehlay OTP verify karke wapis ao.");
      return;
    }

    // Password match check
    if (password !== confirmPassword) {
      alert("Passwords match nahi kar rahe");
      return;
    }

    try {
      setLoading(true);

      await AuthAPI.resetPassword({
        token,
        password,
        confirmPassword
      });

      alert("Password reset hogaya successfully");
      history.push("/login");
    } catch (e) {
      alert(e?.message || "Reset password main issue aaya");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-blue-50 flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-strong border border-gray-100 p-6">
        <h1 className="text-2xl font-extrabold text-gray-900 mb-1">Reset password</h1>
        <p className="text-sm text-gray-600 mb-6">Create your new password below.</p>

        <form onSubmit={submit} className="space-y-4">

          {/* Hidden token */}
          <input type="hidden" value={token} readOnly />

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
              New Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full bg-gray-50 rounded-md border border-gray-300 
              focus:border-emerald-600 focus:ring-2 focus:ring-emerald-200 
              text-base text-gray-700 py-2 px-3 transition"
            />
          </div>

          <div>
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-2">
              Confirm Password
            </label>
            <input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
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
            {loading ? "Resetting..." : "Reset Password"}
          </button>
        </form>

        <div className="mt-4 text-center">
          <NavLink to="/login" className="text-emerald-700 hover:text-emerald-800">
            Back to login
          </NavLink>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
