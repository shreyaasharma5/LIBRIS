import React, { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Clock3,
  CheckCircle2,
  XCircle,
  AlertCircle,
  CalendarDays,
  RotateCcw,
  Library,
  TrendingUp,
  History,
  Sparkles,
  ArrowRight,
  Wallet,
  BookMarked,
} from "lucide-react";
import Navbar from "../components/Navbar";

const API = "http://localhost:5000";

const Status = () => {
  const [requests, setRequests] = useState([]);
  const [currentlyBorrowing, setCurrentlyBorrowing] = useState([]);
  const [previouslyBorrowed, setPreviouslyBorrowed] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const username =
    localStorage.getItem("username") || "User";

  useEffect(() => {
    const fetchStatusData = async () => {
      try {
        const token =
          localStorage.getItem("token");

        if (!token) {
          throw new Error(
            "Authentication required"
          );
        }

        const headers = {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        };

        const [requestsResponse, booksResponse] =
          await Promise.all([
            fetch(
              `${API}/api/request/status`,
              {
                method: "GET",
                headers,
              }
            ),

            fetch(
              `${API}/api/request/mybooks`,
              {
                method: "GET",
                headers,
              }
            ),
          ]);

        if (
          !requestsResponse.ok ||
          !booksResponse.ok
        ) {
          throw new Error(
            "Failed to load your library status"
          );
        }

        const requestsData =
          await requestsResponse.json();

        const booksData =
          await booksResponse.json();

        setRequests(
          Array.isArray(
            requestsData.requests
          )
            ? requestsData.requests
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
      } catch (err) {
        console.error(
          "Status loading error:",
          err
        );

        setError(
          "Unable to load your library activity."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchStatusData();
  }, []);

  const formatDate = (date) => {
    if (!date) return "—";

    const parsedDate =
      new Date(date);

    if (
      Number.isNaN(
        parsedDate.getTime()
      )
    ) {
      return "—";
    }

    return parsedDate.toLocaleDateString(
      "en-IN",
      {
        day: "numeric",
        month: "short",
        year: "numeric",
      }
    );
  };

  const formatShortDate = (date) => {
    if (!date) return "—";

    const parsedDate =
      new Date(date);

    if (
      Number.isNaN(
        parsedDate.getTime()
      )
    ) {
      return "—";
    }

    return parsedDate.toLocaleDateString(
      "en-IN",
      {
        day: "numeric",
        month: "short",
      }
    );
  };

  const getDaysRemaining = (dueDate) => {
    if (!dueDate) return null;

    const due =
      new Date(dueDate);

    if (
      Number.isNaN(
        due.getTime()
      )
    ) {
      return null;
    }

    const now = new Date();

    const difference =
      due.getTime() -
      now.getTime();

    return Math.ceil(
      difference /
        (1000 * 60 * 60 * 24)
    );
  };

  const getStatusStyle = (status) => {
    switch (
      String(status || "").toLowerCase()
    ) {
      case "approved":
        return {
          className:
            "bg-emerald-50 text-emerald-700 border-emerald-200",
          icon: CheckCircle2,
        };

      case "denied":
        return {
          className:
            "bg-rose-50 text-rose-700 border-rose-200",
          icon: XCircle,
        };

      default:
        return {
          className:
            "bg-amber-50 text-amber-700 border-amber-200",
          icon: Clock3,
        };
    }
  };

  const totalFine = useMemo(() => {
    return previouslyBorrowed.reduce(
      (total, book) =>
        total +
        (Number(
          book.finePaid
        ) || 0),
      0
    );
  }, [previouslyBorrowed]);

  const approvedRequests =
    requests.filter(
      (request) =>
        request.status ===
        "approved"
    ).length;

  const pendingRequests =
    requests.filter(
      (request) =>
        request.status ===
          "pending" ||
        !request.status
    ).length;

  const deniedRequests =
    requests.filter(
      (request) =>
        request.status ===
        "denied"
    ).length;

  const booksRead =
    previouslyBorrowed.length;

  const totalLibraryBooks =
    currentlyBorrowing.length +
    previouslyBorrowed.length;

  const nearestDueBook =
    [...currentlyBorrowing]
      .filter(
        (book) => book.dueDate
      )
      .sort(
        (a, b) =>
          new Date(
            a.dueDate
          ) -
          new Date(
            b.dueDate
          )
      )[0];

  const nearestDueDays =
    nearestDueBook
      ? getDaysRemaining(
          nearestDueBook.dueDate
        )
      : null;

  const activity = useMemo(() => {
    const events = [];

    currentlyBorrowing.forEach(
      (book) => {
        events.push({
          type: "borrowed",
          title:
            book.title,
          author:
            book.author,
          date:
            book.borrowedAt,
          icon: BookOpen,
          iconClass:
            "bg-purple-100 text-purple-600",
          description:
            "Currently borrowing",
        });
      }
    );

    previouslyBorrowed.forEach(
      (book) => {
        events.push({
          type: "returned",
          title:
            book.title,
          author:
            book.author,
          date:
            book.returnedAt,
          icon: RotateCcw,
          iconClass:
            "bg-emerald-100 text-emerald-600",
          description:
            "Book returned",
        });
      }
    );

    requests.forEach(
      (request) => {
        events.push({
          type: "request",
          title:
            request.bookTitle,
          author:
            request.author,
          date:
            request.requestedAt,
          icon: Library,
          iconClass:
            "bg-pink-100 text-pink-600",
          description:
            `Borrow request • ${
              request.status ||
              "pending"
            }`,
        });
      }
    );

    return events
      .filter(
        (event) => event.date
      )
      .sort(
        (a, b) =>
          new Date(b.date) -
          new Date(a.date)
      )
      .slice(0, 8);
  }, [
    currentlyBorrowing,
    previouslyBorrowed,
    requests,
  ]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50/40 to-pink-50">
        <Navbar
          username={username}
        />

        <div className="min-h-[80vh] flex items-center justify-center">
          <div className="text-center">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center shadow-xl animate-pulse">
              <BookOpen className="w-7 h-7 text-white" />
            </div>

            <p className="mt-5 text-gray-500 font-medium">
              Loading your reading life...
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50/40 to-pink-50">
      <Navbar
        username={username}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">

        {/* =====================================================
            HERO
        ===================================================== */}

        <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-purple-700 via-violet-700 to-pink-600 p-8 md:p-10 text-white shadow-2xl mb-8">

          <div className="absolute -top-24 -right-20 w-72 h-72 bg-white/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-32 -left-20 w-80 h-80 bg-pink-300/10 rounded-full blur-3xl" />

          <div className="relative">

            <div className="flex items-center gap-2 text-white/80 text-sm font-medium mb-4">
              <Sparkles className="w-4 h-4" />
              Your personal library space
            </div>

            <h1 className="text-3xl md:text-5xl font-bold tracking-tight">
              Your Reading Life
            </h1>

            <p className="mt-3 text-white/75 max-w-2xl text-base md:text-lg">
              Keep track of the books you're
              borrowing, returning, discovering
              and building your reading journey
              around.
            </p>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mt-8">

              <div className="rounded-2xl bg-white/10 border border-white/10 backdrop-blur-md p-4">
                <BookOpen className="w-5 h-5 text-white/80 mb-3" />
                <p className="text-2xl font-bold">
                  {booksRead}
                </p>
                <p className="text-xs text-white/65 mt-1">
                  Books returned
                </p>
              </div>

              <div className="rounded-2xl bg-white/10 border border-white/10 backdrop-blur-md p-4">
                <BookMarked className="w-5 h-5 text-white/80 mb-3" />
                <p className="text-2xl font-bold">
                  {
                    currentlyBorrowing.length
                  }
                </p>
                <p className="text-xs text-white/65 mt-1">
                  Currently borrowing
                </p>
              </div>

              <div className="rounded-2xl bg-white/10 border border-white/10 backdrop-blur-md p-4">
                <Clock3 className="w-5 h-5 text-white/80 mb-3" />
                <p className="text-2xl font-bold">
                  {pendingRequests}
                </p>
                <p className="text-xs text-white/65 mt-1">
                  Pending requests
                </p>
              </div>

              <div className="rounded-2xl bg-white/10 border border-white/10 backdrop-blur-md p-4">
                <TrendingUp className="w-5 h-5 text-white/80 mb-3" />
                <p className="text-2xl font-bold">
                  {totalLibraryBooks}
                </p>
                <p className="text-xs text-white/65 mt-1">
                  Total activity
                </p>
              </div>

            </div>
          </div>
        </section>

        {/* =====================================================
            ERROR
        ===================================================== */}

        {error && (
          <div className="mb-8 flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-rose-700">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />

            <p>
              {error}
            </p>
          </div>
        )}

        {/* =====================================================
            CURRENTLY BORROWING
        ===================================================== */}

        <section className="mb-10">

          <div className="flex items-end justify-between mb-5">
            <div>
              <p className="text-sm font-semibold text-purple-600 uppercase tracking-wider">
                Right now
              </p>

              <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mt-1">
                Currently Borrowing
              </h2>
            </div>

            {nearestDueBook && (
              <div className="hidden md:flex items-center gap-2 text-sm text-gray-500">
                <CalendarDays className="w-4 h-4" />
                Next due{" "}
                {formatShortDate(
                  nearestDueBook.dueDate
                )}
              </div>
            )}
          </div>

          {currentlyBorrowing.length === 0 ? (
            <div className="bg-white border border-gray-100 rounded-3xl p-8 md:p-10 shadow-sm text-center">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-purple-50 flex items-center justify-center">
                <BookOpen className="w-8 h-8 text-purple-500" />
              </div>

              <h3 className="mt-5 text-xl font-bold text-gray-900">
                Nothing on your reading shelf
              </h3>

              <p className="mt-2 text-gray-500 max-w-md mx-auto">
                You don't have any books
                currently borrowed. Your next
                great read is waiting for you.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

              {currentlyBorrowing.map(
                (book) => {
                  const days =
                    getDaysRemaining(
                      book.dueDate
                    );

                  const overdue =
                    days !== null &&
                    days < 0;

                  return (
                    <div
                      key={
                        book.bookId
                      }
                      className="group bg-white border border-gray-100 rounded-3xl p-6 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
                    >
                      <div className="flex gap-5">

                        <div className="w-16 h-20 rounded-xl bg-gradient-to-br from-purple-100 to-pink-100 flex items-center justify-center flex-shrink-0">
                          <BookOpen className="w-7 h-7 text-purple-600" />
                        </div>

                        <div className="flex-1 min-w-0">

                          <div className="flex items-start justify-between gap-3">

                            <div>
                              <h3 className="font-bold text-gray-900 text-lg truncate">
                                {
                                  book.title
                                }
                              </h3>

                              <p className="text-sm text-gray-500 mt-1">
                                {
                                  book.author
                                }
                              </p>
                            </div>

                            <span
                              className={`flex-shrink-0 px-3 py-1 rounded-full text-xs font-semibold ${
                                overdue
                                  ? "bg-rose-50 text-rose-600"
                                  : "bg-emerald-50 text-emerald-600"
                              }`}
                            >
                              {overdue
                                ? "Overdue"
                                : "Active"}
                            </span>

                          </div>

                          <div className="mt-5 grid grid-cols-2 gap-3">

                            <div className="rounded-xl bg-gray-50 p-3">
                              <p className="text-xs text-gray-400">
                                Borrowed
                              </p>
                              <p className="text-sm font-semibold text-gray-700 mt-1">
                                {formatShortDate(
                                  book.borrowedAt
                                )}
                              </p>
                            </div>

                            <div className="rounded-xl bg-gray-50 p-3">
                              <p className="text-xs text-gray-400">
                                Due date
                              </p>
                              <p
                                className={`text-sm font-semibold mt-1 ${
                                  overdue
                                    ? "text-rose-600"
                                    : "text-gray-700"
                                }`}
                              >
                                {formatShortDate(
                                  book.dueDate
                                )}
                              </p>
                            </div>

                          </div>

                          {days !== null && (
                            <div className="mt-4 flex items-center gap-2 text-sm">
                              <Clock3 className="w-4 h-4 text-purple-500" />

                              <span
                                className={
                                  overdue
                                    ? "text-rose-600 font-semibold"
                                    : "text-gray-500"
                                }
                              >
                                {overdue
                                  ? `${Math.abs(
                                      days
                                    )} day${
                                      Math.abs(
                                        days
                                      ) === 1
                                        ? ""
                                        : "s"
                                    } overdue`
                                  : days ===
                                    0
                                  ? "Due today"
                                  : `${days} day${
                                      days ===
                                      1
                                        ? ""
                                        : "s"
                                    } remaining`}
                              </span>
                            </div>
                          )}

                        </div>
                      </div>
                    </div>
                  );
                }
              )}

            </div>
          )}
        </section>

        {/* =====================================================
            TWO COLUMN AREA
        ===================================================== */}

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 mb-10">

          {/* ===================================================
              ACTIVITY TIMELINE
          =================================================== */}

          <section className="lg:col-span-3">

            <div className="mb-5">
              <p className="text-sm font-semibold text-pink-600 uppercase tracking-wider">
                Your journey
              </p>

              <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mt-1">
                Library Activity
              </h2>
            </div>

            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6">

              {activity.length === 0 ? (
                <div className="py-12 text-center">
                  <History className="w-12 h-12 mx-auto text-gray-200" />

                  <p className="mt-4 text-gray-500">
                    Your library activity will
                    appear here as you borrow
                    and return books.
                  </p>
                </div>
              ) : (
                <div className="space-y-1">

                  {activity.map(
                    (event, index) => {
                      const Icon =
                        event.icon;

                      return (
                        <div
                          key={`${event.type}-${event.title}-${event.date}-${index}`}
                          className="relative flex gap-4 py-4"
                        >

                          {index <
                            activity.length -
                              1 && (
                            <div className="absolute left-5 top-14 bottom-0 w-px bg-gray-100" />
                          )}

                          <div
                            className={`relative z-10 w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${event.iconClass}`}
                          >
                            <Icon className="w-5 h-5" />
                          </div>

                          <div className="min-w-0 flex-1">

                            <div className="flex items-start justify-between gap-3">

                              <div>
                                <p className="font-semibold text-gray-800">
                                  {
                                    event.title
                                  }
                                </p>

                                {event.author && (
                                  <p className="text-sm text-gray-400 mt-0.5">
                                    {
                                      event.author
                                    }
                                  </p>
                                )}
                              </div>

                              <span className="text-xs text-gray-400 whitespace-nowrap">
                                {formatShortDate(
                                  event.date
                                )}
                              </span>

                            </div>

                            <p className="text-sm text-gray-500 mt-1">
                              {
                                event.description
                              }
                            </p>

                          </div>
                        </div>
                      );
                    }
                  )}

                </div>
              )}
            </div>
          </section>

          {/* ===================================================
              INSIGHTS
          =================================================== */}

          <section className="lg:col-span-2">

            <div className="mb-5">
              <p className="text-sm font-semibold text-purple-600 uppercase tracking-wider">
                At a glance
              </p>

              <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mt-1">
                Your Insights
              </h2>
            </div>

            <div className="space-y-4">

              <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6">

                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-purple-50 flex items-center justify-center">
                    <BookMarked className="w-5 h-5 text-purple-600" />
                  </div>

                  <div>
                    <p className="text-sm text-gray-400">
                      Reading shelf
                    </p>

                    <p className="text-2xl font-bold text-gray-900">
                      {
                        currentlyBorrowing.length
                      }
                    </p>
                  </div>
                </div>

                <div className="mt-5 h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-purple-600 to-pink-500 rounded-full"
                    style={{
                      width: `${Math.min(
                        (currentlyBorrowing.length /
                          5) *
                          100,
                        100
                      )}%`,
                    }}
                  />
                </div>

                <p className="text-xs text-gray-400 mt-2">
                  {currentlyBorrowing.length >=
                  5
                    ? "You've reached the current 5-book borrowing limit."
                    : `${
                        5 -
                        currentlyBorrowing.length
                      } borrowing slot${
                        5 -
                          currentlyBorrowing.length ===
                        1
                          ? ""
                          : "s"
                      } remaining`}
                </p>

              </div>

              <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6">

                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-emerald-50 flex items-center justify-center">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  </div>

                  <div>
                    <p className="text-sm text-gray-400">
                      Books returned
                    </p>

                    <p className="text-2xl font-bold text-gray-900">
                      {booksRead}
                    </p>
                  </div>
                </div>

                <p className="text-sm text-gray-500 mt-4">
                  Every returned book becomes
                  part of your library journey.
                </p>

              </div>

              <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6">

                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-amber-50 flex items-center justify-center">
                    <Wallet className="w-5 h-5 text-amber-600" />
                  </div>

                  <div>
                    <p className="text-sm text-gray-400">
                      Fines paid
                    </p>

                    <p className="text-2xl font-bold text-gray-900">
                      ₹{totalFine}
                    </p>
                  </div>
                </div>

                <p className="text-sm text-gray-500 mt-4">
                  {totalFine === 0
                    ? "Perfect — no fines recorded."
                    : "Keep an eye on due dates to avoid future fines."}
                </p>

              </div>

            </div>
          </section>
        </div>

        {/* =====================================================
            REQUEST STATUS
        ===================================================== */}

        <section className="mb-10">

          <div className="flex items-end justify-between mb-5">

            <div>
              <p className="text-sm font-semibold text-amber-600 uppercase tracking-wider">
                Requests
              </p>

              <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mt-1">
                Request Activity
              </h2>
            </div>

            <div className="hidden sm:flex items-center gap-4 text-sm">
              <span className="flex items-center gap-1.5 text-amber-600">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                {pendingRequests} pending
              </span>

              <span className="flex items-center gap-1.5 text-emerald-600">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                {approvedRequests} approved
              </span>

              <span className="flex items-center gap-1.5 text-rose-600">
                <span className="w-2 h-2 rounded-full bg-rose-400" />
                {deniedRequests} denied
              </span>
            </div>

          </div>

          {requests.length === 0 ? (
            <div className="bg-white border border-gray-100 rounded-3xl p-8 text-center shadow-sm">
              <Library className="w-10 h-10 mx-auto text-gray-200" />

              <p className="mt-4 text-gray-500">
                No borrowing requests yet.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

              {requests.map(
                (request, index) => {
                  const status =
                    getStatusStyle(
                      request.status
                    );

                  const StatusIcon =
                    status.icon;

                  return (
                    <div
                      key={`${request.bookTitle}-${request.requestedAt}-${index}`}
                      className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-shadow"
                    >

                      <div className="flex items-start justify-between gap-4">

                        <div className="min-w-0">

                          <h3 className="font-bold text-gray-900 truncate">
                            {
                              request.bookTitle
                            }
                          </h3>

                          <p className="text-sm text-gray-500 mt-1">
                            {
                              request.author
                            }
                          </p>

                        </div>

                        <div
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold flex-shrink-0 ${status.className}`}
                        >
                          <StatusIcon className="w-3.5 h-3.5" />

                          {String(
                            request.status ||
                              "pending"
                          ).toUpperCase()}
                        </div>

                      </div>

                      <div className="flex items-center gap-2 text-xs text-gray-400 mt-4">
                        <Clock3 className="w-3.5 h-3.5" />

                        Requested{" "}
                        {formatDate(
                          request.requestedAt
                        )}
                      </div>

                      {request.message && (
                        <div className="mt-4 rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-600">
                          {request.message}
                        </div>
                      )}

                    </div>
                  );
                }
              )}

            </div>
          )}
        </section>

        {/* =====================================================
            HISTORY
        ===================================================== */}

        <section>

          <div className="flex items-end justify-between mb-5">

            <div>
              <p className="text-sm font-semibold text-emerald-600 uppercase tracking-wider">
                Your shelf
              </p>

              <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mt-1">
                Reading History
              </h2>
            </div>

            <History className="hidden sm:block w-7 h-7 text-gray-300" />

          </div>

          {previouslyBorrowed.length ===
          0 ? (
            <div className="bg-white border border-gray-100 rounded-3xl p-10 text-center shadow-sm">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-50 flex items-center justify-center">
                <History className="w-8 h-8 text-emerald-500" />
              </div>

              <h3 className="mt-5 text-xl font-bold text-gray-900">
                Your reading history starts here
              </h3>

              <p className="mt-2 text-gray-500 max-w-md mx-auto">
                Books you return will appear
                here, giving you a simple record
                of your library journey.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">

              {previouslyBorrowed.map(
                (book) => (
                  <div
                    key={`${book.bookId}-${book.returnedAt}`}
                    className="group bg-white rounded-3xl border border-gray-100 p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
                  >

                    <div className="flex gap-4">

                      <div className="w-14 h-18 min-h-[72px] rounded-xl bg-gradient-to-br from-emerald-50 to-teal-100 flex items-center justify-center flex-shrink-0">
                        <BookOpen className="w-6 h-6 text-emerald-600" />
                      </div>

                      <div className="min-w-0">

                        <h3 className="font-bold text-gray-900 line-clamp-2">
                          {
                            book.title
                          }
                        </h3>

                        <p className="text-sm text-gray-500 mt-1 truncate">
                          {
                            book.author
                          }
                        </p>

                        {book.category && (
                          <span className="inline-block mt-2 px-2.5 py-1 rounded-full bg-gray-50 text-gray-500 text-xs">
                            {
                              book.category
                            }
                          </span>
                        )}

                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-gray-100 grid grid-cols-2 gap-3">

                      <div>
                        <p className="text-xs text-gray-400">
                          Borrowed
                        </p>

                        <p className="text-sm font-semibold text-gray-700 mt-1">
                          {formatShortDate(
                            book.borrowedAt
                          )}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-400">
                          Returned
                        </p>

                        <p className="text-sm font-semibold text-gray-700 mt-1">
                          {formatShortDate(
                            book.returnedAt
                          )}
                        </p>
                      </div>

                    </div>

                    {Number(
                      book.finePaid
                    ) > 0 && (
                      <div className="mt-4 flex items-center justify-between rounded-xl bg-amber-50 px-3 py-2.5 text-sm">
                        <span className="text-amber-700">
                          Fine paid
                        </span>

                        <span className="font-bold text-amber-800">
                          ₹
                          {
                            book.finePaid
                          }
                        </span>
                      </div>
                    )}

                    <div className="mt-4 flex items-center gap-2 text-xs text-emerald-600 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Completed
                    </div>

                  </div>
                )
              )}

            </div>
          )}
        </section>

        {/* =====================================================
            FOOTER INSIGHT
        ===================================================== */}

        <div className="mt-10 rounded-3xl bg-gradient-to-r from-purple-50 via-white to-pink-50 border border-purple-100 p-6 md:p-8">

          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">

            <div className="flex items-start gap-4">

              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center flex-shrink-0">
                <Sparkles className="w-6 h-6 text-white" />
              </div>

              <div>
                <h3 className="font-bold text-gray-900 text-lg">
                  Keep building your reading journey
                </h3>

                <p className="text-sm text-gray-500 mt-1 max-w-xl">
                  Your Status page grows with your
                  library activity. Borrow, return and
                  explore books to build your personal
                  reading history.
                </p>
              </div>

            </div>

            <div className="flex items-center gap-2 text-purple-600 font-semibold text-sm">
              <span>
                {totalLibraryBooks} activities tracked
              </span>

              <ArrowRight className="w-4 h-4" />
            </div>

          </div>
        </div>

      </main>
    </div>
  );
};

export default Status;