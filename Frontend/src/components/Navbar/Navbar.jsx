import React, { useState } from "react";
import { NavLink } from "react-router-dom/cjs/react-router-dom.min";
import { useLocation } from "react-router-dom";

const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();
  const hideLogin = ["/admin-portal", "/voter-portal", "/candidate-portal"].includes(location.pathname);

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  return (
    <header className="sticky top-0 z-50 backdrop-blur bg-white/70 border-b border-gray-100/60 shadow-soft">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center py-4">
          {/* Logo */}
          <NavLink to="/" className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-gradient-to-r from-indigo-600 to-indigo-700 rounded-xl flex items-center justify-center shadow-lg">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">E-Voting System</h1>
              <p className="text-xs text-gray-500">Decentralized Democracy</p>
            </div>
          </NavLink>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-8">
            <NavLink
              to="/"
              exact
              activeClassName="text-indigo-600 font-semibold after:w-full"
              className="relative text-gray-700 hover:text-indigo-600 transition duration-300 font-medium after:content-[''] after:absolute after:left-0 after:-bottom-2 after:h-0.5 after:w-0 after:bg-gradient-to-r after:from-indigo-600 after:to-indigo-700 hover:after:w-full after:transition-all after:duration-300"
            >
              Home
            </NavLink>
            {/* About removed */}
            <NavLink
              to="/footer"
              activeClassName="text-indigo-600 font-semibold after:w-full"
              className="relative text-gray-700 hover:text-indigo-600 transition duration-300 font-medium after:content-[''] after:absolute after:left-0 after:-bottom-2 after:h-0.5 after:w-0 after:bg-gradient-to-r after:from-indigo-600 after:to-indigo-700 hover:after:w-full after:transition-all after:duration-300"
            >
              Contact
            </NavLink>
            {!hideLogin && (
              <NavLink
                to="/login"
                className="group bg-gradient-to-r from-indigo-600 to-indigo-700 text-white px-6 py-2 rounded-lg hover:from-indigo-700 hover:to-indigo-800 transition duration-300 font-medium shadow-medium hover:shadow-strong transform hover:-translate-y-0.5"
              >
                <span className="inline-flex items-center">
                  <svg className="w-5 h-5 mr-2 transition-transform duration-300 group-hover:translate-x-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                  </svg>
                  Login
                </span>
              </NavLink>
            )}
          </nav>

          {/* Mobile menu button */}
          <button
            onClick={toggleMenu}
            className="md:hidden p-2 rounded-lg text-gray-700 hover:text-indigo-600 hover:bg-gray-100 transition duration-300"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {isMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <div className="md:hidden py-4 border-t border-gray-200 animate-fadeInUp">
            <div className="flex flex-col space-y-2">
              <NavLink
                to="/"
                exact
                activeClassName="text-indigo-600 font-semibold"
                className="rounded-lg px-3 py-2 text-gray-700 hover:text-indigo-600 hover:bg-indigo-50 transition duration-300 font-medium"
                onClick={() => setIsMenuOpen(false)}
              >
                Home
              </NavLink>
              {/* About removed */}
              <NavLink
                to="/footer"
                activeClassName="text-indigo-600 font-semibold"
                className="rounded-lg px-3 py-2 text-gray-700 hover:text-indigo-600 hover:bg-indigo-50 transition duration-300 font-medium"
                onClick={() => setIsMenuOpen(false)}
              >
                Contact
              </NavLink>
              {!hideLogin && (
                <NavLink
                  to="/login"
                  className="bg-gradient-to-r from-indigo-600 to-indigo-700 text-white px-6 py-3 rounded-lg hover:from-indigo-700 hover:to-indigo-800 transition duration-300 font-medium shadow-lg text-center mt-2"
                  onClick={() => setIsMenuOpen(false)}
                >
                  Login / Sign Up
                </NavLink>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
