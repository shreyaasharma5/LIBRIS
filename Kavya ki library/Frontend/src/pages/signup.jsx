import React, { useState } from "react";
import axios from "axios";
import books from "../assets/books.png";

function SignUp() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [error, setError] = useState("");

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const response = await axios.post(
        "http://localhost:3000/api/auth/register",
        formData,
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      console.log("Signup response:", response.data);

      alert("Account created successfully! Please login.");

      window.location.href = "/";
    } catch (err) {
      console.error("Signup error:", err);

      setError(
        err.response?.data?.message ||
          "Error connecting to the server. Please try again later."
      );
    }
  };

  return (
    <div className="flex h-screen bg-slate-900">

      {/* Left Section - Form */}
      <div className="w-1/2 flex justify-center items-center">
        <div className="bg-white p-8 pt-2 rounded-lg shadow-lg w-96">

          {/* Logo + Title */}
          <div className="flex justify-center items-center mb-4">
            <img
              className="h-18"
              src={books}
              alt="Books"
            />
            <h1 className="text-2xl font-semibold text-gray-800">
              Digi-Library
            </h1>
          </div>

          {/* Error Message */}
          {error && (
            <p className="text-red-500 mb-4 text-center">
              {error}
            </p>
          )}

          {/* Signup Form */}
          <form onSubmit={handleSubmit}>

            <input
              type="text"
              name="name"
              placeholder="Enter Name"
              value={formData.name}
              onChange={handleChange}
              className="w-full p-3 mb-4 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />

            <input
              type="email"
              name="email"
              placeholder="Enter Email"
              value={formData.email}
              onChange={handleChange}
              className="w-full p-3 mb-4 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />

            <input
              type="password"
              name="password"
              placeholder="Enter Password"
              value={formData.password}
              onChange={handleChange}
              className="w-full p-3 mb-4 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />

            <button
              type="submit"
              className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition duration-300"
            >
              Sign Up
            </button>

          </form>

          {/* Login Link */}
          <p className="text-sm text-gray-600 mt-4 text-center">
            Already have an account?{" "}
            <a
              href="/"
              className="text-blue-500 hover:underline"
            >
              Login
            </a>
          </p>

        </div>
      </div>

      {/* Right Section - Image */}
      <div className="w-1/2 hidden md:block">
        <img
          className="h-full w-full object-cover"
          src="https://res.cloudinary.com/dvau3pvl9/image/upload/v1742574330/pexels-rickyrecap-1907785_usyzqd.jpg"
          alt="Background"
        />
      </div>

    </div>
  );
}

export default SignUp;