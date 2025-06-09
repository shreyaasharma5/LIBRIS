import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import books from "../assets/books.png";

function Login() {
  const navigate = useNavigate();

  // State to store form data and error
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [error, setError] = useState("");

  // Handle Input Change
  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // Handle Form Submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // Call API
      const response = await axios.post("http://localhost:5000/api/auth/login", formData,{
        headers:{
          "Content-Type":"application/json"
        }
      });
      console.log(response.data)

      // Check if login was successful
      if (response.data.token) {
        console.log("Ek jhaat bhar error nahi aaya");
        const { token, role, name, assignedLibrary } = response.data;
        // const assignedLibraryString = response.data.assignedLibrary.toString();

        localStorage.setItem("token", token);
        localStorage.setItem("userRole", role);
        localStorage.setItem("username", name);
      
       if(assignedLibrary){
        localStorage.setItem("assignedLibrary", assignedLibrary);
       }
        
        

        // Redirect based on user role
        if (role === "student") {
          navigate("/home");
        } else if (role === "librarian") {
          navigate("/library-dashboard");
        } else if (role === "admin") {
          navigate("/admin-dashboard");
        } else {
          setError("Invalid role. Please contact support.");
        }
      } else {
        console.log('Ek jhaat bhar error aaya')
        setError(response.data.message );
      }
    } catch (err) {
      setError("Error connecting to the server. Please try again later.");
    }
  };

  return (
    <div className="flex h-screen bg-slate-900">
      {/* Left Section - Form */}
      <div className="w-1/2 flex justify-center items-center">
        <div className="bg-white p-8 pt-2 rounded-lg shadow-lg w-96">
          <div className="flex justify-center items-center mb-4">
            <img className="h-18" src={books} alt="Books" />
            <h1 className="text-2xl font-semibold text-gray-800">Digi-Library</h1>
          </div>

          {/* Error Message */}
          {error && <p className="text-red-500 mb-4 text-center">{error}</p>}

          {/* Login Form */}
          <form onSubmit={handleSubmit}>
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
              Login
            </button>
          </form>

          {/* Sign Up Link */}
          <p className="text-sm text-gray-600 mt-4 text-center">
            Don’t have an account?{" "}
            <a href="/signup" className="text-blue-500 hover:underline">
              Sign Up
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

export default Login;
