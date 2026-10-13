import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  ChevronRight,
  Heart,
  BookOpen,
  Sparkles,
  TrendingUp,
  Star,
  Compass,
  Library,
  Clock3,
  Gem,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";

const API = "http://localhost:5001";
const fallbackCover = "https://placehold.co/400x600/e9e7ff/4c1d95?text=No+Cover";

const uniqueBooks = (books = [], usedIds = new Set()) => {
  const result = [];
  for (const book of books) {
    const id = String(book._id);
    if (!usedIds.has(id)) {
      usedIds.add(id);
      result.push(book);
    }
  }
  return result;
};

function BookCard({ book, wishlisted, onWishlistChange }) {
  const navigate = useNavigate();

  const openBook = () => navigate(`/book/${book._id}`);

  const toggleWishlist = async (event) => {
    event.stopPropagation();
    const token = localStorage.getItem("token");

    if (!token) {
      alert("Please log in to manage your wishlist.");
      return;
    }

    try {
      if (wishlisted) {
        await axios.delete(`${API}/api/wishlist/remove`, {
          data: { type: "local", bookId: book._id },
          headers: { Authorization: `Bearer ${token}` },
        });
        onWishlistChange(book._id, false);
      } else {
        await axios.post(
          `${API}/api/wishlist/add`,
          { bookId: book._id },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        onWishlistChange(book._id, true);
      }
    } catch (error) {
      alert(error.response?.data?.message || "Could not update wishlist.");
    }
  };

  return (
    <article className="group w-[190px] flex-shrink-0">
      <div
        onClick={openBook}
        className="relative aspect-[2/3] overflow-hidden rounded-2xl bg-gray-100 shadow-sm cursor-pointer transition-all duration-500 group-hover:-translate-y-2 group-hover:shadow-2xl"
      >
        <img
          src={book.coverImageUrl || fallbackCover}
          alt={book.title}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          onError={(e) => {
            e.currentTarget.src = fallbackCover;
          }}
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

        <button
          onClick={toggleWishlist}
          aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow backdrop-blur transition-all hover:scale-110"
        >
          <Heart
            className={`h-4 w-4 ${
              wishlisted ? "fill-red-500 text-red-500" : "text-gray-700"
            }`}
          />
        </button>

        <div className="absolute bottom-0 left-0 right-0 p-4 translate-y-3 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <div className="flex gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-gray-900">
              <BookOpen className="h-3 w-3" />
              View
            </span>
            {book.readUrl && (
              <a
                href={book.readUrl}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center rounded-full bg-purple-600 px-3 py-1.5 text-xs font-bold text-white"
              >
                Read
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="mt-4 px-1">
        <h3 className="line-clamp-1 font-bold text-gray-900 transition-colors group-hover:text-purple-700">
          {book.title}
        </h3>
        <p className="mt-1 line-clamp-1 text-sm text-gray-500">
          {book.author || "Unknown Author"}
        </p>
        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-purple-600">
            {book.category}
          </span>
          <span className="flex items-center gap-1 text-xs font-semibold text-gray-500">
            <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
            {(book.rating ?? 4.5).toFixed(1)}
          </span>
        </div>
      </div>
    </article>
  );
}

function SectionHeader({ icon, title, subtitle }) {
  return (
    <div className="mb-7 flex items-end justify-between">
      <div className="flex items-start gap-3">
        <div className="mt-1 flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100">
          {icon}
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-900 md:text-3xl">
            {title}
          </h2>
          {subtitle && <p className="mt-1 text-sm text-gray-500">{subtitle}</p>}
        </div>
      </div>
    </div>
  );
}

function BookRail({ books, wishlistedIds, onWishlistChange }) {
  if (!books.length) return null;

  return (
    <div className="flex gap-6 overflow-x-auto pb-5 scrollbar-hide">
      {books.map((book) => (
        <BookCard
          key={book._id}
          book={book}
          wishlisted={wishlistedIds.has(String(book._id))}
          onWishlistChange={onWishlistChange}
        />
      ))}
    </div>
  );
}

export default function Books() {
  const username = localStorage.getItem("username") || "User";
  const [feed, setFeed] = useState(null);
  const [wishlistedIds, setWishlistedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadBooks = async () => {
    const token = localStorage.getItem("token");
    try {
      setLoading(true);
      setError("");

      const response = await axios.get(`${API}/api/books/feed`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setFeed(response.data);
    } catch (err) {
      console.error("Books feed error:", err);
      setError(err.response?.data?.message || "Unable to load the book collection.");
    } finally {
      setLoading(false);
    }
  };

  const loadWishlist = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      const response = await axios.get(`${API}/api/wishlist`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setWishlistedIds(
        new Set((response.data.wishlist || []).map((book) => String(book._id)))
      );
    } catch (err) {
      console.error("Wishlist loading failed:", err);
    }
  };

  useEffect(() => {
    loadBooks();
    loadWishlist();
  }, []);

  const updateWishlist = (id, value) => {
    setWishlistedIds((previous) => {
      const next = new Set(previous);
      if (value) next.add(String(id));
      else next.delete(String(id));
      return next;
    });
  };

  const sections = useMemo(() => {
    if (!feed) return [];
    
  const recommended = uniqueBooks(feed.recommended);
  
  const trending = uniqueBooks(feed.trending);
  const becauseYouLiked = uniqueBooks(feed.becauseYouLiked);
  const mustRead = uniqueBooks(feed.mustRead);
  const fresh = uniqueBooks(feed.fresh);
  const hiddenGems = uniqueBooks(feed.hiddenGems);
  const availableNow = uniqueBooks(feed.availableNow);
  const popularInGenre = uniqueBooks(feed.popularInGenre);

  

    return [
      {
        title: "Recommended for You",
        subtitle: "Personalized from your reading activity and interests",
        icon: <Sparkles className="h-5 w-5 text-purple-600" />,
        books: recommended,
      },
      {
        title: "Trending Now",
        subtitle: "Books readers are borrowing and discovering most",
        icon: <TrendingUp className="h-5 w-5 text-purple-600" />,
        books: trending,
      },
      {
        title: "Because You Liked This",
        subtitle: "Books matched to your reading history, themes and favorite authors",
        icon: <Heart className="h-5 w-5 text-purple-600" />,
        books: becauseYouLiked,
      },
      {
        title: "Popular in Your Genre",
        subtitle: "Highly rated discoveries from the category LIBRIS thinks you'll enjoy",
        icon: <TrendingUp className="h-5 w-5 text-purple-600" />,
        books: popularInGenre,
      },
      {
        title: "Must Read",
        subtitle: "Highly rated picks curated for the LIBRIS collection",
        icon: <Star className="h-5 w-5 text-purple-600" />,
        books: mustRead,
      },
      {
        title: "Fresh Arrivals",
        subtitle: "The newest books added to your library",
        icon: <Clock3 className="h-5 w-5 text-purple-600" />,
        books: fresh,
      },
      {
        title: "Hidden Gems",
        subtitle: "Highly rated books that deserve more attention",
        icon: <Gem className="h-5 w-5 text-purple-600" />,
        books: hiddenGems,
      },
      {
        title: "Available Now",
        subtitle: "Books you can request from your library right away",
        icon: <Library className="h-5 w-5 text-purple-600" />,
        books: availableNow,
      },
    ].filter((section) => section.books.length > 0);
  }, [feed]);

  return (
    <div className="min-h-screen bg-[#faf9fc]">
      <Navbar username={username} />

      <section className="relative overflow-hidden border-b border-gray-100 bg-white">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-purple-100 opacity-60 blur-3xl" />
        <div className="absolute -bottom-40 left-10 h-96 w-96 rounded-full bg-indigo-100 opacity-50 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-6 pb-14 pt-16 md:px-10">
          <div className="max-w-3xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-purple-50 px-3 py-1.5 text-sm font-semibold text-purple-700">
              <Compass className="h-4 w-4" />
              LIBRIS BOOK DISCOVERY
            </div>

            <h1 className="text-5xl font-black leading-[1.05] tracking-tight text-gray-950 md:text-6xl">
              Find your next
              <span className="block text-purple-600">great read.</span>
            </h1>

            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-gray-500">
              A living discovery shelf built from your interests, reading
              behavior, popularity, themes, quality and what is actually available.
            </p>
            {feed?.meta && (
              <div className="mt-7 flex flex-wrap gap-2 text-xs font-bold text-gray-500">
                <span className="rounded-full bg-gray-100 px-3 py-1.5">
                  {feed.meta.totalBooks || 0} books
                </span>
                <span className="rounded-full bg-gray-100 px-3 py-1.5">
                  {feed.meta.catalogHealth?.categories || 0} categories
                </span>
                <span className="rounded-full bg-gray-100 px-3 py-1.5">
                  {feed.meta.catalogHealth?.authors || 0} authors
                </span>
                <span className="rounded-full bg-purple-50 px-3 py-1.5 text-purple-700">
                  {feed.meta.availableBooks || 0} available now
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-6 py-14 md:px-10">
        {loading ? (
          <div className="space-y-14">
            {[1, 2, 3].map((section) => (
              <div key={section}>
                <div className="mb-7 h-8 w-56 animate-pulse rounded-lg bg-gray-200" />
                <div className="flex gap-6 overflow-hidden">
                  {[1, 2, 3, 4, 5].map((item) => (
                    <div key={item} className="w-[190px] flex-shrink-0">
                      <div className="aspect-[2/3] animate-pulse rounded-2xl bg-gray-200" />
                      <div className="mt-4 h-4 animate-pulse rounded bg-gray-200" />
                      <div className="mt-2 h-3 w-2/3 animate-pulse rounded bg-gray-200" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-100 bg-red-50 p-8 text-center text-red-700">
            {error}
          </div>
        ) : (
          <div className="space-y-16">
            {sections.map((section) => (
              <section key={section.title}>
                <SectionHeader
                  icon={section.icon}
                  title={section.title}
                  subtitle={section.subtitle}
                />
                <BookRail
                  books={section.books}
                  wishlistedIds={wishlistedIds}
                  onWishlistChange={updateWishlist}
                />
              </section>
            ))}

            {!sections.length && (
              <div className="py-24 text-center">
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-purple-100">
                  <BookOpen className="h-9 w-9 text-purple-600" />
                </div>
                <h2 className="mt-6 text-2xl font-bold text-gray-900">
                  Your library is waiting.
                </h2>
                <p className="mx-auto mt-2 max-w-md text-gray-500">
                  Once books are added to LIBRIS, they'll appear here across
                  different discovery collections.
                </p>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
