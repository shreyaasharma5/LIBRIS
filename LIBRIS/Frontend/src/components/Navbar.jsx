import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaUserCircle } from "react-icons/fa";
import books from "../assets/books.png";

function Navbar({ username }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    // Clear all localStorage data
    localStorage.clear();

    // Redirect to login page
    navigate("/");
  };

  return (
    <nav className="bg-white shadow-md p-4">
      <div className="container mx-auto flex justify-between items-center">
        
        {/* Logo and brand */}
        <Link to="/home" className="flex items-center gap-2">
          <img src={books} alt="Books Logo" className="h-10" />
          <span className="text-xl font-semibold text-gray-800">Libris</span>
        </Link>

        {/* Navigation links */}
        <div className="hidden md:flex gap-8">
          <Link
            to="/home"
            className="text-gray-700 hover:text-blue-600 transition duration-300"
          >
            Home
          </Link>
          <Link
            to="/explore"
            className="text-gray-700 hover:text-blue-600 transition duration-300"
          >
            Explore
          </Link>
          <Link
            to="/learning-paths"
            className="text-gray-700 hover:text-blue-600 transition duration-300"
          >
            Learning Paths
          </Link>
          <Link
            to="/my-library"
            className="text-gray-700 hover:text-blue-600 transition duration-300"
          >
            My Library
          </Link>
          <Link
            to="/journey"
            className="text-gray-700 hover:text-blue-600 transition duration-300"
          >
            Journey
          </Link>
        </div>

        {/* User info and logout */}
        <div className="flex items-center gap-4">
          <span className="text-gray-700">Hello, {username}</span>
          <Link to="/profile" className="text-gray-700 hover:text-blue-600">
            <FaUserCircle className="text-2xl" />
          </Link>
          <button
            onClick={handleLogout}
            className="bg-gradient-to-r from-purple-600 to-pink-600 text-white px-3 py-1 rounded hover:bg-red-600 transition"
          >
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;

