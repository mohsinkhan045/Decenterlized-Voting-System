import React from "react";
import img from "./bg.png";
import { TypeAnimation } from "react-type-animation";
import { NavLink } from "react-router-dom/cjs/react-router-dom.min";

const HeroSection = () => {
  return (
    <section className="relative overflow-hidden">
      {/* Animated Gradient Background */}
      <div className="absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-50 via-white to-indigo-50" />
        <div className="pointer-events-none absolute -top-44 -right-32 h-96 w-96 rounded-full bg-gradient-to-br from-indigo-300/40 to-fuchsia-300/30 blur-3xl animate-pulse" />
        <div className="pointer-events-none absolute -bottom-40 -left-20 h-[28rem] w-[28rem] rounded-full bg-gradient-to-tr from-cyan-300/40 to-blue-500/30 blur-3xl animate-pulse" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-32">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Left Content */}
          <div className="text-center lg:text-left animate-fadeInLeft">
            <div className="inline-flex items-center px-4 py-2 rounded-full bg-indigo-100 text-indigo-800 text-sm font-medium mb-6">
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Secure & Transparent Voting
            </div>
            
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-gray-900 mb-6 leading-tight tracking-tight">
              Decentralized
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-cyan-600 animate-pulse">
                Voting System
              </span>
            </h1>
            
            <div className="text-xl sm:text-2xl text-gray-600 mb-8 min-h-[3rem] flex items-center justify-center lg:justify-start">
              <TypeAnimation
                sequence={[
                  "Cast your vote securely",
                  2000,
                  "Become a candidate",
                  2000,
                  "Manage elections",
                  2000,
                ]}
                className="font-medium"
                wrapper="span"
                speed={50}
                repeat={Infinity}
              />
            </div>
            
            <p className="text-lg text-gray-600 mb-10 leading-relaxed max-w-2xl mx-auto lg:mx-0">
              Empower your community with our secure and transparent voting system, 
              ensuring fair and democratic decision-making. Built on blockchain technology 
              for maximum security and transparency.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              <NavLink 
                to="/login"
                className="group bg-gradient-to-r from-indigo-600 to-indigo-700 text-white px-8 py-4 rounded-xl font-semibold text-lg shadow-medium hover:shadow-strong transform hover:-translate-y-0.5 transition duration-300 flex items-center justify-center"
              >
                <svg className="w-5 h-5 mr-2 group-hover:rotate-12 transition duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                </svg>
                Get Started
              </NavLink>
              
              <NavLink 
                to="/about"
                className="group bg-white text-gray-700 px-8 py-4 rounded-xl font-semibold text-lg border-2 border-gray-200 hover:border-indigo-500 hover:text-indigo-600 transform hover:-translate-y-0.5 transition duration-300 flex items-center justify-center"
              >
                <svg className="w-5 h-5 mr-2 group-hover:scale-110 transition duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Learn More
              </NavLink>
            </div>
          </div>

          {/* Right Content - Hero Image */}
          <div className="relative animate-fadeInRight">
            <div className="relative z-10">
              <img
                src={img}
                alt="E-Voting System"
                className="w-full h-auto rounded-2xl shadow-2xl transform hover:scale-105 transition duration-500"
              />
            </div>
            
            {/* Floating Cards */}
            <div className="absolute -top-6 -left-6 bg-white/90 backdrop-blur rounded-xl shadow-lg p-4 transform hover:scale-105 transition duration-300">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900">Secure</p>
                  <p className="text-xs text-gray-500">Blockchain Protected</p>
                </div>
              </div>
            </div>
            
            <div className="absolute -bottom-6 -right-6 bg-white/90 backdrop-blur rounded-xl shadow-lg p-4 transform hover:scale-105 transition duration-300">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-cyan-100 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-cyan-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900">Fast</p>
                  <p className="text-xs text-gray-500">Instant Results</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
