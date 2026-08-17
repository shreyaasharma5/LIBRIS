import React, { useEffect, useMemo, useState } from "react";
import {
  User,
  Mail,
  ShieldCheck,
  CalendarDays,
  BookOpen,
  Heart,
  Clock3,
  History,
  Pencil,
  Save,
  X,
  Sparkles,
  Library,
  CheckCircle2,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";

const API = "http://localhost:5000";

const Profile = () => {
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [wishlist, setWishlist] = useState([]);
  const [externalWishlist, setExternalWishlist] = useState([]);
  const [currentlyBorrowing, setCurrentlyBorrowing] = useState([]);
  const [previouslyBorrowed, setPreviouslyBorrowed] = useState([]);
  const [requests, setRequests] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [editing, setEditing] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
  });

  const token = localStorage.getItem("token");

  useEffect(() => {
    const loadProfile = async () => {
      try {
        if (!token) {
          navigate("/");
          return;
        }

        const headers = {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        };

        const [
          profileResponse,
          wishlistResponse,
          booksResponse,
          requestResponse,
        ] = await Promise.all([
          fetch(`${API}/api/auth/profile`, {
            headers,
          }),

          fetch(`${API}/api/wishlist`, {
            headers,
          }),

          fetch(`${API}/api/request/mybooks`, {
            headers,
          }),

          fetch(`${API}/api/request/status`, {
            headers,
          }),
        ]);

        if (!profileResponse.ok) {
          throw new Error("Unable to load profile");
        }

        const profileData =
          await profileResponse.json();

        const wishlistData =
          wishlistResponse.ok
            ? await wishlistResponse.json()
            : {};

        const booksData =
          booksResponse.ok
            ? await booksResponse.json()
            : {};

        const requestData =
          requestResponse.ok
            ? await requestResponse.json()
            : {};

        setProfile(profileData.user);

        setForm({
          name: profileData.user?.name || "",
          email: profileData.user?.email || "",
        });

        setWishlist(
          Array.isArray(wishlistData.wishlist)
            ? wishlistData.wishlist
            : []
        );

        setExternalWishlist(
          Array.isArray(
            wishlistData.externalWishlist
          )
            ? wishlistData.externalWishlist
            : []
        );

        setCurrentlyBorrowing(
          Array.isArray(
            booksData.currentlyBorrowing
          )
            ? booksData.currentlyBorrowing
            : []
        );

        setPreviouslyBorrowed(
          Array.isArray(
            booksData.previouslyBorrowed
          )
            ? booksData.previouslyBorrowed
            : []
        );

        setRequests(
          Array.isArray(requestData.requests)
            ? requestData.requests
            : []
        );
      } catch (err) {
        console.error(
          "Profile loading error:",
          err
        );

        setError(
          "Unable to load your profile right now."
        );
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [navigate, token]);

  const formatDate = (date) => {
    if (!date) return "—";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) {
      return "—";
    }

    return parsed.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const memberSince = profile?.createdAt
    ? formatDate(profile.createdAt)
    : "Recently";

  const totalWishlist =
    wishlist.length + externalWishlist.length;

  const pendingRequests = requests.filter(
    (item) =>
      String(item.status).toLowerCase() ===
      "pending"
  ).length;

  const totalBooks =
    currentlyBorrowing.length +
    previouslyBorrowed.length;

  const initials = useMemo(() => {
    const name = profile?.name || "User";

    return name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("");
  }, [profile]);

  const handleChange = (event) => {
    setForm({
      ...form,
      [event.target.name]: event.target.value,
    });
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await fetch(
        `${API}/api/auth/profile`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: form.name.trim(),
            email: form.email.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Unable to update profile"
        );
      }

      setProfile(data.user);

      localStorage.setItem(
        "username",
        data.user.name
      );

      setForm({
        name: data.user.name,
        email: data.user.email,
      });

      setEditing(false);
      setSuccess(
        "Profile updated successfully."
      );

      setTimeout(() => {
        setSuccess("");
      }, 3000);
    } catch (err) {
      console.error(
        "Profile update error:",
        err
      );

      setError(
        err.message ||
          "Unable to update profile."
      );
    } finally {
      setSaving(false);
    }
  };

  const cancelEditing = () => {
    setEditing(false);

    setForm({
      name: profile?.name || "",
      email: profile?.email || "",
    });

    setError("");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50/40 to-pink-50">
        <Navbar
          username={
            localStorage.getItem(
              "username"
            ) || "User"
          }
        />

        <div className="min-h-[80vh] flex items-center justify-center">
          <div className="text-center">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center shadow-xl animate-pulse">
              <User className="w-7 h-7 text-white" />
            </div>

            <p className="mt-5 text-gray-500 font-medium">
              Loading your profile...
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50/30 to-pink-50/30">
      <Navbar
        username={
          profile?.name ||
          localStorage.getItem(
            "username"
          ) ||
          "User"
        }
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">

        {/* HERO */}

        <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-purple-700 via-violet-700 to-pink-600 p-7 md:p-10 text-white shadow-2xl">

          <div className="absolute -top-28 -right-20 w-80 h-80 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -bottom-32 -left-20 w-96 h-96 rounded-full bg-pink-300/10 blur-3xl" />

          <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">

            <div className="flex items-center gap-5 md:gap-7">

              <div className="w-24 h-24 md:w-28 md:h-28 rounded-[2rem] bg-white/15 border border-white/20 backdrop-blur-xl flex items-center justify-center shadow-xl">
                <span className="text-3xl md:text-4xl font-bold">
                  {initials}
                </span>
              </div>

              <div>
                <div className="flex items-center gap-2 text-white/70 text-sm mb-2">
                  <Sparkles className="w-4 h-4" />
                  LIBRIS Member
                </div>

                <h1 className="text-3xl md:text-5xl font-bold tracking-tight">
                  {profile?.name ||
                    "Your Profile"}
                </h1>

                <p className="mt-2 text-white/75 flex items-center gap-2">
                  <Mail className="w-4 h-4" />
                  {profile?.email}
                </p>
              </div>
            </div>

            <button
              onClick={() => {
                setEditing(true);
                setError("");
                setSuccess("");
              }}
              className="self-start lg:self-center flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white text-purple-700 font-semibold shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all"
            >
              <Pencil className="w-4 h-4" />
              Edit Profile
            </button>

          </div>
        </section>

        {/* ALERTS */}

        {error && (
          <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-rose-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-emerald-700 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5" />
            {success}
          </div>
        )}

        {/* EDIT PROFILE */}

        {editing && (
          <section className="mt-8 bg-white rounded-3xl border border-gray-100 shadow-sm p-6 md:p-8">

            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-sm font-semibold text-purple-600 uppercase tracking-wider">
                  Account
                </p>

                <h2 className="text-2xl font-bold text-gray-900 mt-1">
                  Edit Profile
                </h2>
              </div>

              <button
                onClick={cancelEditing}
                className="w-10 h-10 rounded-xl bg-gray-100 hover:bg-gray-200 flex items-center justify-center"
              >
                <X className="w-5 h-5 text-gray-600" />
              </button>
            </div>

            <div className="grid md:grid-cols-2 gap-5">

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Full Name
                </label>

                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:ring-2 focus:ring-purple-500/30 focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Email
                </label>

                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:ring-2 focus:ring-purple-500/30 focus:border-purple-500"
                />
              </div>

            </div>

            <div className="flex justify-end gap-3 mt-6">

              <button
                onClick={cancelEditing}
                className="px-5 py-3 rounded-xl bg-gray-100 text-gray-700 font-semibold hover:bg-gray-200"
              >
                Cancel
              </button>

              <button
                onClick={handleSave}
                disabled={saving}
                className="px-5 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold flex items-center gap-2 disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}

                {saving
                  ? "Saving..."
                  : "Save Changes"}
              </button>

            </div>
          </section>
        )}

        {/* STATS */}

        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-8">

          <div className="bg-white rounded-3xl border border-gray-100 p-5 shadow-sm">
            <div className="w-11 h-11 rounded-xl bg-purple-50 flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-purple-600" />
            </div>

            <p className="text-3xl font-bold text-gray-900 mt-5">
              {totalBooks}
            </p>

            <p className="text-sm text-gray-500 mt-1">
              Library books
            </p>
          </div>

          <div className="bg-white rounded-3xl border border-gray-100 p-5 shadow-sm">
            <div className="w-11 h-11 rounded-xl bg-pink-50 flex items-center justify-center">
              <Heart className="w-5 h-5 text-pink-600" />
            </div>

            <p className="text-3xl font-bold text-gray-900 mt-5">
              {totalWishlist}
            </p>

            <p className="text-sm text-gray-500 mt-1">
              Saved books
            </p>
          </div>

          <div className="bg-white rounded-3xl border border-gray-100 p-5 shadow-sm">
            <div className="w-11 h-11 rounded-xl bg-amber-50 flex items-center justify-center">
              <Clock3 className="w-5 h-5 text-amber-600" />
            </div>

            <p className="text-3xl font-bold text-gray-900 mt-5">
              {pendingRequests}
            </p>

            <p className="text-sm text-gray-500 mt-1">
              Pending requests
            </p>
          </div>

          <div className="bg-white rounded-3xl border border-gray-100 p-5 shadow-sm">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 flex items-center justify-center">
              <CalendarDays className="w-5 h-5 text-emerald-600" />
            </div>

            <p className="text-sm font-semibold text-gray-900 mt-5">
              Member since
            </p>

            <p className="text-sm text-gray-500 mt-1">
              {memberSince}
            </p>
          </div>

        </section>

        {/* MAIN CONTENT */}

        <section className="grid lg:grid-cols-5 gap-8 mt-10">

          {/* ABOUT */}

          <div className="lg:col-span-2">

            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6">

              <div className="flex items-center gap-3 mb-6">
                <div className="w-11 h-11 rounded-xl bg-purple-50 flex items-center justify-center">
                  <User className="w-5 h-5 text-purple-600" />
                </div>

                <div>
                  <p className="text-sm text-gray-400">
                    Account
                  </p>

                  <h2 className="text-xl font-bold text-gray-900">
                    Personal Details
                  </h2>
                </div>
              </div>

              <div className="space-y-4">

                <div className="rounded-2xl bg-gray-50 p-4">
                  <p className="text-xs text-gray-400 uppercase tracking-wider">
                    Full name
                  </p>

                  <p className="font-semibold text-gray-800 mt-1">
                    {profile?.name}
                  </p>
                </div>

                <div className="rounded-2xl bg-gray-50 p-4">
                  <p className="text-xs text-gray-400 uppercase tracking-wider">
                    Email
                  </p>

                  <p className="font-semibold text-gray-800 mt-1 break-all">
                    {profile?.email}
                  </p>
                </div>

                <div className="rounded-2xl bg-gray-50 p-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wider">
                      Account type
                    </p>

                    <p className="font-semibold text-gray-800 mt-1 capitalize">
                      {profile?.role || "Student"}
                    </p>
                  </div>

                  <ShieldCheck className="w-5 h-5 text-emerald-500" />
                </div>

              </div>
            </div>

          </div>

          {/* CURRENTLY READING */}

          <div className="lg:col-span-3">

            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6">

              <div className="flex items-center justify-between mb-6">

                <div>
                  <p className="text-sm font-semibold text-purple-600 uppercase tracking-wider">
                    Your shelf
                  </p>

                  <h2 className="text-2xl font-bold text-gray-900 mt-1">
                    Currently Borrowing
                  </h2>
                </div>

                <BookOpen className="w-7 h-7 text-gray-200" />

              </div>

              {currentlyBorrowing.length === 0 ? (
                <div className="rounded-2xl bg-gray-50 border border-dashed border-gray-200 p-8 text-center">

                  <Library className="w-10 h-10 mx-auto text-gray-300" />

                  <h3 className="font-bold text-gray-800 mt-4">
                    Your shelf is waiting
                  </h3>

                  <p className="text-sm text-gray-500 mt-1">
                    Books you borrow will appear
                    here.
                  </p>

                </div>
              ) : (
                <div className="space-y-3">

                  {currentlyBorrowing
                    .slice(0, 4)
                    .map((book) => (
                      <div
                        key={book.bookId}
                        className="flex items-center gap-4 p-4 rounded-2xl bg-gray-50 hover:bg-purple-50/50 transition"
                      >

                        <div className="w-12 h-14 rounded-xl bg-gradient-to-br from-purple-100 to-pink-100 flex items-center justify-center flex-shrink-0">
                          <BookOpen className="w-5 h-5 text-purple-600" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <h3 className="font-semibold text-gray-800 truncate">
                            {book.title}
                          </h3>

                          <p className="text-sm text-gray-500 truncate">
                            {book.author}
                          </p>

                          <p className="text-xs text-gray-400 mt-1">
                            Due{" "}
                            {formatDate(
                              book.dueDate
                            )}
                          </p>
                        </div>

                      </div>
                    ))}

                </div>
              )}

            </div>
          </div>
        </section>

        {/* READING HISTORY */}

        <section className="mt-8">

          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6">

            <div className="flex items-center justify-between mb-6">

              <div>
                <p className="text-sm font-semibold text-emerald-600 uppercase tracking-wider">
                  Your journey
                </p>

                <h2 className="text-2xl font-bold text-gray-900 mt-1">
                  Reading History
                </h2>
              </div>

              <History className="w-7 h-7 text-gray-200" />

            </div>

            {previouslyBorrowed.length === 0 ? (
              <div className="rounded-2xl bg-gray-50 border border-dashed border-gray-200 p-8 text-center">

                <History className="w-10 h-10 mx-auto text-gray-300" />

                <h3 className="font-bold text-gray-800 mt-4">
                  No reading history yet
                </h3>

                <p className="text-sm text-gray-500 mt-1">
                  Books you return will appear
                  here.
                </p>

              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">

                {previouslyBorrowed
                  .slice(0, 6)
                  .map((book) => (
                    <div
                      key={`${book.bookId}-${book.returnedAt}`}
                      className="rounded-2xl bg-gray-50 p-4"
                    >

                      <div className="flex gap-3">

                        <div className="w-12 h-14 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
                          <BookOpen className="w-5 h-5 text-emerald-600" />
                        </div>

                        <div className="min-w-0">
                          <h3 className="font-semibold text-gray-800 line-clamp-2">
                            {book.title}
                          </h3>

                          <p className="text-xs text-gray-500 mt-1 truncate">
                            {book.author}
                          </p>
                        </div>

                      </div>

                      <div className="flex items-center gap-2 text-xs text-emerald-600 mt-4 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Returned{" "}
                        {formatDate(
                          book.returnedAt
                        )}
                      </div>

                    </div>
                  ))}

              </div>
            )}

          </div>
        </section>

        {/* WISHLIST */}

        <section className="mt-8">

          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6">

            <div className="flex items-center justify-between mb-6">

              <div>
                <p className="text-sm font-semibold text-pink-600 uppercase tracking-wider">
                  Saved for later
                </p>

                <h2 className="text-2xl font-bold text-gray-900 mt-1">
                  Your Wishlist
                </h2>
              </div>

              <button
                onClick={() =>
                  navigate("/wishlist")
                }
                className="flex items-center gap-2 text-sm font-semibold text-purple-600 hover:text-pink-600 transition"
              >
                View Wishlist
                <ArrowRight className="w-4 h-4" />
              </button>

            </div>

            {totalWishlist === 0 ? (
              <div className="rounded-2xl bg-gray-50 border border-dashed border-gray-200 p-8 text-center">

                <Heart className="w-10 h-10 mx-auto text-gray-300" />

                <h3 className="font-bold text-gray-800 mt-4">
                  Nothing saved yet
                </h3>

                <p className="text-sm text-gray-500 mt-1">
                  Save books you want to come
                  back to later.
                </p>

              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">

                {[
                  ...wishlist,
                  ...externalWishlist,
                ]
                  .slice(0, 8)
                  .map((book, index) => {

                    const title =
                      book.title ||
                      "Saved Book";

                    const author =
                      book.author ||
                      "Unknown Author";

                    const cover =
                      book.coverImageUrl ||
                      book.coverImage ||
                      "";

                    return (
                      <div
                        key={
                          book._id ||
                          book.externalId ||
                          index
                        }
                        className="group"
                      >

                        <div className="aspect-[2/3] rounded-2xl overflow-hidden bg-gradient-to-br from-purple-100 to-pink-100">

                          {cover ? (
                            <img
                              src={cover}
                              alt={title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              onError={(
                                event
                              ) => {
                                event.currentTarget.style.display =
                                  "none";
                              }}
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <BookOpen className="w-8 h-8 text-purple-400" />
                            </div>
                          )}

                        </div>

                        <h3 className="font-semibold text-gray-800 text-sm mt-3 line-clamp-2">
                          {title}
                        </h3>

                        <p className="text-xs text-gray-500 mt-1 truncate">
                          {author}
                        </p>

                      </div>
                    );
                  })}

              </div>
            )}

          </div>
        </section>

        {/* MEMBER FOOTER */}

        <section className="mt-8 rounded-3xl bg-gradient-to-r from-purple-50 via-white to-pink-50 border border-purple-100 p-6 md:p-8">

          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">

            <div className="flex items-start gap-4">

              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-white" />
              </div>

              <div>
                <h3 className="font-bold text-gray-900 text-lg">
                  Welcome to your LIBRIS space
                </h3>

                <p className="text-sm text-gray-500 mt-1">
                  Your profile brings your library
                  activity together in one place.
                </p>
              </div>

            </div>

            <div className="flex items-center gap-2 text-sm text-purple-600 font-semibold">
              <ShieldCheck className="w-4 h-4" />
              {profile?.role === "student"
                ? "Student Member"
                : `${profile?.role || "Member"}`}
            </div>

          </div>

        </section>

      </main>
    </div>
  );
};

export default Profile;