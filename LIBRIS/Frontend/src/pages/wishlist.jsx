import React, { useEffect, useState } from "react";
import axios from "axios";
import { XCircle } from "lucide-react";
import Navbar from "../components/Navbar";

const Wishlist = () => {
  const [wishlist, setWishlist] = useState([]);
  const [error, setError] = useState(null);
  const username = localStorage.getItem("username") || "User";

  
  useEffect(() => {
    const fetchWishlist = async () => {
      const token = localStorage.getItem("token");
      try {
        const response = await axios.get("http://localhost:5000/api/wishlist", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setWishlist(response.data.wishlist);
      } catch (err) {
        setError("Failed to load wishlist. Please try again.");
      }
    };

    fetchWishlist();
  }, []);

  
  const removeFromWishlist = async (bookId) => {
    const token = localStorage.getItem("token");
    try {
      await axios.delete(`http://localhost:5000/api/wishlist/remove/${bookId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      // Update the wishlist after removing
      setWishlist(wishlist.filter((book) => book._id !== bookId));
    } catch (err) {
      setError("Failed to remove book. Please try again.");
    }
  };

  if (error) return <div className="text-red-500 text-center mt-8">{error}</div>;
  if (wishlist.length === 0)
    return (
      <>
        <Navbar username={username} />
        <div className="text-center text-gray-500 mt-8">No books in wishlist.</div>
      </>
    );

  return (
    <>
      {/* Navbar */}
      <Navbar username={username} />
      {/* Wishlist Content */}
      <div className="bg-gray-100 min-h-screen p-10">
        <h1 className="text-3xl font-bold mb-6 text-center"> Your Wishlist</h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
          {wishlist.map((book) => (
            <div
              key={book._id}
              className="bg-white p-4 rounded-lg shadow-lg hover:shadow-xl transition relative flex flex-col items-center w-56"
            >
              {/* X Button to Remove */}
              <button
                className="absolute top-2 right-2 text-black hover:text-red-700 transition"
                onClick={() => removeFromWishlist(book._id)}
              >
                <XCircle className="w-5 h-5" />
              </button>

              {/* Book Cover */}
              <img
                src={book.coverImageUrl || "https://placehold.co/400x600.png?text=No+Cover"}
                alt={book.title}
                className="w-32 h-48 object-cover rounded-md mb-4"
              />
              {/* Book Info */}
              <h3 className="text-md font-semibold text-center">{book.title}</h3>
              <p className="text-sm text-gray-700 text-center">
                By <span className="font-semibold">{book.author}</span>
              </p>
              <p className="text-xs text-gray-500 mt-1 text-center">
                🏢 Library: {book.library?.name || "Unknown"}
              </p>
              <p className="text-xs text-gray-600 mt-2 text-center line-clamp-2">
                {book.description?.slice(0, 80) || "No description available..."}...
              </p>
            </div>
          ))}
        </div>
      </div>
    </>
  );
};

export default Wishlist;
