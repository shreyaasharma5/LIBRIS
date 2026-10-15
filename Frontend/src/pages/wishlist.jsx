import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  XCircle,
  ExternalLink,
  BookOpen,
  Globe,
} from "lucide-react";
import Navbar from "../components/Navbar";
import BookCover from "../components/BookCover";

const API = "http://localhost:5001";

const Wishlist = () => {
  const [wishlist, setWishlist] = useState([]);
  const [error, setError] = useState(null);

  const username = localStorage.getItem("username") || "User";

  useEffect(() => {
    const fetchWishlist = async () => {
      const token = localStorage.getItem("token");

      try {
        const response = await axios.get(`${API}/api/wishlist`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const localBooks = (response.data.wishlist || []).map((book) => ({
          ...book,
          wishlistType: "local",
        }));

        const externalBooks = (
          response.data.externalWishlist || []
        ).map((book) => ({
          ...book,
          wishlistType: "external",
        }));

        setWishlist([...localBooks, ...externalBooks]);
      } catch (err) {
        console.error("Wishlist loading error:", err);
        setError("Failed to load wishlist. Please try again.");
      }
    };

    fetchWishlist();
  }, []);

  const removeFromWishlist = async (book) => {
    const token = localStorage.getItem("token");

    try {
      await axios.delete(`${API}/api/wishlist/remove`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        data: {
          type: book.wishlistType,
          bookId:
            book.wishlistType === "local"
              ? book._id
              : book.externalId,
          source:
            book.wishlistType === "external"
              ? book.source
              : undefined,
        },
      });

      setWishlist((current) =>
        current.filter((item) => {
          if (book.wishlistType === "local") {
            return item._id !== book._id;
          }

          return !(
            item.wishlistType === "external" &&
            item.externalId === book.externalId &&
            item.source === book.source
          );
        })
      );
    } catch (err) {
      console.error("Remove wishlist error:", err);
      setError("Failed to remove book. Please try again.");
    }
  };

  const openBook = (book) => {
    if (book.wishlistType === "local") {
      window.location.href = `/book/${book._id}`;
      return;
    }

    const target = book.readUrl || book.infoUrl;

    if (target) {
      window.open(target, "_blank", "noopener,noreferrer");
    }
  };

  if (error) {
    return (
      <>
        <Navbar username={username} />
        <div className="text-red-500 text-center mt-8">
          {error}
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar username={username} />

      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 p-10">
        <h1 className="text-4xl font-bold text-center mb-10 text-gray-800">
          Your Wishlist ❤️
        </h1>

        {wishlist.length === 0 ? (
          <div className="text-center mt-16">
            <BookOpen className="w-16 h-16 mx-auto text-gray-300 mb-4" />

            <h2 className="text-2xl font-semibold text-gray-700">
              Your wishlist is empty
            </h2>

            <p className="text-gray-500 mt-2">
              Search for a book and add it here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8">
            {wishlist.map((book) => (
              <div
                key={
                  book.wishlistType === "local"
                    ? book._id
                    : `${book.source}-${book.externalId}`
                }
                className="bg-white p-5 rounded-2xl shadow-lg hover:shadow-2xl transition relative flex flex-col items-center"
              >
                <button
                  className="absolute top-3 right-3 text-gray-500 hover:text-red-600 transition"
                  onClick={() => removeFromWishlist(book)}
                  title="Remove from wishlist"
                >
                  <XCircle className="w-6 h-6" />
                </button>

                <BookCover
                  coverUrl={book.coverImageUrl}
                  isbn={book.isbn}
                  source={book.source}
                  externalId={book.externalId}
                  title={book.title}
                  author={book.author}
                  className="mb-4 h-52 w-36 rounded-xl shadow-md"
                />

                <div className="flex items-center gap-2 mb-2">
                  {book.wishlistType === "external" && (
                    <Globe className="w-4 h-4 text-purple-500" />
                  )}

                  <span className="text-xs font-semibold px-2 py-1 rounded-full bg-purple-100 text-purple-700">
                    {book.wishlistType === "local"
                      ? "LIBRIS"
                      : book.source === "google"
                      ? "Google Books"
                      : "Open Library"}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-center text-gray-800">
                  {book.title}
                </h3>

                <p className="text-sm text-gray-600 text-center mt-1">
                  By{" "}
                  <span className="font-semibold">
                    {book.author || "Unknown Author"}
                  </span>
                </p>

                {book.yearOfPublication && (
                  <p className="text-xs text-gray-500 mt-2">
                    Published {book.yearOfPublication}
                  </p>
                )}

                {book.wishlistType === "local" && (
                  <p className="text-xs text-gray-500 mt-2">
                    🏢 {book.library?.name || "LIBRIS Library"}
                  </p>
                )}

                <div className="flex gap-2 mt-5 w-full">
                  <button
                    onClick={() => openBook(book)}
                    className="flex-1 inline-flex justify-center items-center px-3 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold hover:shadow-lg transition"
                  >
                    {book.wishlistType === "local" ? (
                      <>
                        <BookOpen className="w-4 h-4 mr-2" />
                        Open
                      </>
                    ) : (
                      <>
                        <ExternalLink className="w-4 h-4 mr-2" />
                        Read
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => removeFromWishlist(book)}
                    className="px-3 py-2 rounded-xl border border-red-200 text-red-500 hover:bg-red-50 transition"
                    title="Remove"
                  >
                    <XCircle className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
};

export default Wishlist;