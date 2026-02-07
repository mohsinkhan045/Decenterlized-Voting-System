import React, { useState } from "react";
import { NavLink, useHistory } from "react-router-dom/cjs/react-router-dom.min";
import { AuthAPI } from "../../api";

const Login = () => {
  const history = useHistory();
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [showOTP, setShowOTP] = useState(false);
  const [otpData, setOtpData] = useState({
    email: "",
    otp: "",
  });
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    confirmPassword: "",
    name: "",
    userType: "",
    cnic: "",
    phone: "",
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const handleOTPChange = (e) => {
    const { name, value } = e.target;
    setOtpData({
      ...otpData,
      [name]: value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    try {
      setLoading(true);

      if (isLogin) {
        const res = await AuthAPI.login({
          email: formData.email,
          password: formData.password,
        });

        const { user, token } = res || {};

        if (!user || !token) {
          throw new Error("Invalid login response");
        }

        // Save token + user
        localStorage.setItem("token", token);
        localStorage.setItem("user", JSON.stringify(user));

        alert("Login successful!");
        console.log("afrooz", user);

        if (user.userType === "admin") {
          history.push("/admin-portal");
        } else if (user.userType === "candidate") {
          history.push("/candidate-portal");
        } else {
          history.push("/voter-portal");
        }

        return;
      } else {
        if (formData.password !== formData.confirmPassword) {
          alert("Passwords do not match!");
          return;
        }
        if (!formData.userType) {
          alert("Please select your user type!");
          return;
        }
        if (!formData.cnic) {
          alert("Please enter your CNIC/ID number!");
          return;
        }
        if (!formData.phone) {
          alert("Please enter your phone number!");
          return;
        }

        const res = await AuthAPI.signup({
          name: formData.name,
          email: formData.email,
          password: formData.password,
          confirmPassword: formData.confirmPassword,
          userType: formData.userType,
          cnic: formData.cnic,
          phone: formData.phone,
        });

        const { user } = res.data || {};
        alert(
          `Signup successful! Welcome as ${
            user?.userType || formData.userType
          }! Redirecting to login...`
        );

        // Redirect to login after successful signup
        setTimeout(() => {
          setIsLogin(true);
          setFormData({
            email: formData.email,
            password: "",
            confirmPassword: "",
            name: "",
            userType: "",
            cnic: "",
            phone: "",
          });
        }, 1500);
      }
    } catch (err) {
      console.error("Login error:", err);
      const message =
        err?.data?.message || err?.message || "Something went wrong";
      alert(`Error: ${message}`);
    } finally {
      setLoading(false);
    }
  };

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setShowOTP(false);
    setOtpData({ email: "", otp: "" });
    setFormData({
      email: "",
      password: "",
      confirmPassword: "",
      name: "",
      userType: "",
      cnic: "",
      phone: "",
    });
  };

  const handleBackToLogin = () => {
    setShowOTP(false);
    setOtpData({ email: "", otp: "" });
  };

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-50 via-white to-indigo-50" />
        <div className="pointer-events-none absolute -top-40 -left-24 h-[28rem] w-[28rem] rounded-full bg-gradient-to-br from-indigo-300/40 to-rose-300/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -right-24 h-[28rem] w-[28rem] rounded-full bg-gradient-to-tr from-fuchsia-300/40 to-cyan-300/30 blur-3xl" />
      </div>
      <div className="max-w-md w-full mx-auto py-16 px-4 sm:px-6 lg:px-8 animate-fadeInUp">
        <div>
          <div className="mx-auto h-20 w-20 flex items-center justify-center rounded-2xl bg-white shadow-strong border border-gray-100">
            <img
              className="w-16 h-16 rounded-full"
              src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQl1CQnqlzXCxnUQQmmCFqoAZEOJ66Xzu2kxA&usqp=CAU"
              alt="Voting System Logo"
            />
          </div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            {isLogin ? "Sign in to your account" : "Create your account"}
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            {isLogin
              ? "Enter your email and password to login"
              : "Join our secure voting platform"}
          </p>
        </div>

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div className="shadow-strong bg-white p-8 rounded-2xl border border-gray-100">
            {isLogin && showOTP && (
              <div className="mb-6">
                <div className="text-center mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Verify OTP
                  </h3>
                  <p className="text-sm text-gray-600 mt-1">
                    We've sent a 6-digit OTP to <strong>{otpData.email}</strong>
                  </p>
                </div>

                <div className="mb-4">
                  <label
                    htmlFor="otp"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    Enter OTP
                  </label>
                  <input
                    id="otp"
                    name="otp"
                    type="text"
                    required
                    maxLength="6"
                    value={otpData.otp}
                    onChange={handleOTPChange}
                    className="appearance-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm text-center text-lg tracking-widest"
                    placeholder="000000"
                  />
                </div>

                <div className="text-center">
                  <button
                    type="button"
                    onClick={handleBackToLogin}
                    className="text-indigo-700 hover:text-indigo-800 font-medium transition duration-300 underline-offset-4 hover:underline text-sm"
                  >
                    ← Back to Login
                  </button>
                </div>
              </div>
            )}

            {!isLogin && !showOTP && (
              <div className="mb-4">
                <label
                  htmlFor="name"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Full Name
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  required={!isLogin}
                  value={formData.name}
                  onChange={handleInputChange}
                  className="appearance-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm"
                  placeholder="Enter your full name"
                />
              </div>
            )}

            {!isLogin && !showOTP && (
              <div className="mb-4">
                <label
                  htmlFor="userType"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  User Type *
                </label>
                <select
                  id="userType"
                  name="userType"
                  required={!isLogin}
                  value={formData.userType}
                  onChange={handleInputChange}
                  className="appearance-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm"
                >
                  <option value="" disabled>
                    Select your role
                  </option>
                  <option value="candidate">Candidate</option>
                  <option value="voter">Voter</option>
                </select>
              </div>
            )}

            {!isLogin && !showOTP && (
              <div className="mb-4">
                <label
                  htmlFor="cnic"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  CNIC/ID Number *
                </label>
                <input
                  type="text"
                  id="cnic"
                  name="cnic"
                  required={!isLogin}
                  value={formData.cnic}
                  onChange={handleInputChange}
                  className="appearance-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm"
                  placeholder="Enter your CNIC/ID number"
                />
              </div>
            )}

            {!isLogin && !showOTP && (
              <div className="mb-4">
                <label
                  htmlFor="phone"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Phone Number *
                </label>
                <input
                  type="tel"
                  id="phone"
                  name="phone"
                  required={!isLogin}
                  value={formData.phone}
                  onChange={handleInputChange}
                  className="appearance-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm"
                  placeholder="Enter your phone number"
                />
              </div>
            )}

            {!showOTP && (
              <div className="mb-4">
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Email Address
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={formData.email}
                  onChange={handleInputChange}
                  className="appearance-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm"
                  placeholder="Enter your email"
                />
              </div>
            )}

            {!showOTP && (
              <div className="mb-4">
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Password
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={formData.password}
                  onChange={handleInputChange}
                  className="appearance-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm"
                  placeholder="Enter your password"
                />
              </div>
            )}

            {!isLogin && !showOTP && (
              <div className="mb-6">
                <label
                  htmlFor="confirmPassword"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Confirm Password
                </label>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  required={!isLogin}
                  value={formData.confirmPassword}
                  onChange={handleInputChange}
                  className="appearance-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm"
                  placeholder="Confirm your password"
                />
              </div>
            )}
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-semibold rounded-lg text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition duration-300 transform hover:-translate-y-0.5 disabled:opacity-60 shadow-medium"
            >
              <span className="absolute left-0 inset-y-0 flex items-center pl-3">
                <svg
                  className="h-5 w-5 text-indigo-300 group-hover:text-indigo-200"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
                    clipRule="evenodd"
                  />
                </svg>
              </span>
              {loading
                ? isLogin
                  ? showOTP
                    ? "Verifying OTP..."
                    : "Logging in..."
                  : "Signing up..."
                : isLogin
                ? showOTP
                  ? "Verify OTP"
                  : "Login"
                : "Sign Up"}
            </button>
          </div>

          {isLogin && (
            <div className="text-center">
              <NavLink
                to="/forgot-password"
                className="text-indigo-700 hover:text-indigo-800 font-medium transition duration-300 inline-flex items-center underline-offset-4 hover:underline mt-2"
              >
                Forgot password?
              </NavLink>
            </div>
          )}

          <div className="text-center">
            <button
              type="button"
              onClick={toggleMode}
              className="text-indigo-700 hover:text-indigo-800 font-medium transition duration-300 underline-offset-4 hover:underline"
            >
              {isLogin
                ? "Don't have an account? Sign up"
                : "Already have an account? Sign in"}
            </button>
          </div>

          <div className="text-center">
            <NavLink
              to="/"
              className="text-indigo-700 hover:text-indigo-800 font-medium transition duration-300 inline-flex items-center"
            >
              <svg
                className="w-4 h-4 mr-1"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 19l-7-7 7-7"
                />
              </svg>
              Back to Home
            </NavLink>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Login;
