import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  BookMarked,
  CalendarDays,
  CheckCircle2,
  Clock3,
  History,
  Library,
  RotateCcw,
  Sparkles,
  TrendingUp,
  XCircle,
} from "lucide-react";
import Navbar from "../components/Navbar";

const API = "http://localhost:5000";

const Status = () => {
  const [requests, setRequests] = useState([]);
  const [currentlyBorrowing, setCurrentlyBorrowing] = useState([]);
  const [previouslyBorrowed, setPreviouslyBorrowed] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const username = localStorage.getItem("username") || "User";

  // =========================================================
  // LOAD STATUS DATA
  // =========================================================

  useEffect(() => {
    let cancelled = false;

    const fetchStatusData = async () => {
      try {
        setLoading(true);
        setError("");

        const token = localStorage.getItem("token");

        if (!token) {
          throw new Error("Authentication required");
        }

        const headers = {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        };

        const [requestsResponse, booksResponse] =
          await Promise.all([
            fetch(`${API}/api/request/status`, {
              method: "GET",
              headers,
            }),

            fetch(`${API}/api/request/mybooks`, {
              method: "GET",
              headers,
            }),
          ]);

        if (!requestsResponse.ok) {
          throw new Error(
            "Unable to load request status"
          );
        }

        if (!booksResponse.ok) {
          throw new Error(
            "Unable to load borrowing history"
          );
        }

        const requestsData =
          await requestsResponse.json();

        const booksData =
          await booksResponse.json();

        if (cancelled) return;

        setRequests(
          Array.isArray(requestsData.requests)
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

        if (!cancelled) {
          setError(
            err?.message ===
              "Authentication required"
              ? "Please log in again to view your library activity."
              : "Unable to load your library activity. Please try again."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchStatusData();

    return () => {
      cancelled = true;
    };
  }, []);

  // =========================================================
  // HELPERS
  // =========================================================

  const formatDate = (date) => {
    if (!date) return "—";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) {
      return "—";
    }

    return parsed.toLocaleDateString(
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

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) {
      return "—";
    }

    return parsed.toLocaleDateString(
      "en-IN",
      {
        day: "numeric",
        month: "short",
      }
    );
  };

  const getDaysRemaining = (dueDate) => {
    if (!dueDate) return null;

    const due = new Date(dueDate);

    if (Number.isNaN(due.getTime())) {
      return null;
    }

    const difference =
      due.getTime() - Date.now();

    return Math.ceil(
      difference /
        (1000 * 60 * 60 * 24)
    );
  };

  // =========================================================
  // NORMALIZE REQUESTS
  // =========================================================

  const normalizedRequests = useMemo(
    () =>
      requests.map((request) => ({
        ...request,
        status: String(
          request.status || "pending"
        ).toLowerCase(),
      })),
    [requests]
  );

  const pendingRequests =
    normalizedRequests.filter(
      (request) =>
        request.status === "pending"
    );

  const deniedRequests =
    normalizedRequests.filter(
      (request) =>
        request.status === "denied"
    );

  /*
    IMPORTANT:

    /api/request/status represents pending request data.

    Once a librarian approves a request,
    the backend moves the book into the
    currently borrowed collection.

    Therefore we DO NOT calculate "approved"
    by looking for approved requests here.

    currentlyBorrowing is the reliable source
    for books that have actually been approved.
  */

  const activeLoans =
    currentlyBorrowing.length;

  const returnedBooks =
    previouslyBorrowed.length;

  const totalTrackedBooks =
    activeLoans + returnedBooks;

  // =========================================================
  // FINES
  // =========================================================

  const totalFines = useMemo(() => {
    return previouslyBorrowed.reduce(
      (sum, book) =>
        sum +
        (Number(book.finePaid) || 0),
      0
    );
  }, [previouslyBorrowed]);

  // =========================================================
  // NEXT DUE BOOK
  // =========================================================

  const nearestDueBook = useMemo(() => {
    return (
      [...currentlyBorrowing]
        .filter(
          (book) => book.dueDate
        )
        .sort(
          (a, b) =>
            new Date(
              a.dueDate
            ).getTime() -
            new Date(
              b.dueDate
            ).getTime()
        )[0] || null
    );
  }, [currentlyBorrowing]);

  const nearestDueDays =
    nearestDueBook
      ? getDaysRemaining(
          nearestDueBook.dueDate
        )
      : null;

  // =========================================================
  // ACTIVITY TIMELINE
  // =========================================================

  const activity = useMemo(() => {
    const events = [];

    // Currently borrowed
    currentlyBorrowing.forEach(
      (book) => {
        if (!book.borrowedAt) return;

        events.push({
          id: `borrowed-${book.bookId}-${book.borrowedAt}`,

          title: book.title,

          author: book.author,

          date: book.borrowedAt,

          description:
            "Currently borrowing",

          icon: BookOpen,

          iconClass:
            "bg-purple-100 text-purple-600",
        });
      }
    );

    // Previously borrowed / returned
    previouslyBorrowed.forEach(
      (book) => {
        if (!book.returnedAt) return;

        events.push({
          id: `returned-${book.bookId}-${book.returnedAt}`,

          title: book.title,

          author: book.author,

          date: book.returnedAt,

          description:
            "Book returned",

          icon: RotateCcw,

          iconClass:
            "bg-emerald-100 text-emerald-600",
        });
      }
    );

    // Requests
    normalizedRequests.forEach(
      (request, index) => {
        if (!request.requestedAt) return;

        events.push({
          id: `request-${request.bookTitle}-${request.requestedAt}-${index}`,

          title:
            request.bookTitle ||
            "Book request",

          author:
            request.author,

          date:
            request.requestedAt,

          description:
            request.status ===
            "denied"
              ? "Borrow request denied"
              : "Borrow request submitted",

          icon:
            request.status ===
            "denied"
              ? XCircle
              : Library,

          iconClass:
            request.status ===
            "denied"
              ? "bg-rose-100 text-rose-600"
              : "bg-amber-100 text-amber-600",
        });
      }
    );

    return events
      .filter(
        (event) => event.date
      )
      .sort(
        (a, b) =>
          new Date(
            b.date
          ).getTime() -
          new Date(
            a.date
          ).getTime()
      )
      .slice(0, 8);
  }, [
    currentlyBorrowing,
    previouslyBorrowed,
    normalizedRequests,
  ]);

  // =========================================================
  // REQUEST STYLE
  // =========================================================

  const getRequestStyle = (
    status
  ) => {
    if (status === "denied") {
      return {
        label: "DENIED",

        classes:
          "bg-rose-50 text-rose-700 border-rose-200",

        icon: XCircle,
      };
    }

    return {
      label: "PENDING",

      classes:
        "bg-amber-50 text-amber-700 border-amber-200",

      icon: Clock3,
    };
  };

  // =========================================================
  // LOADING
  // =========================================================

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50/40 to-pink-50">
        <Navbar
          username={username}
        />

        <div className="min-h-[80vh] flex items-center justify-center px-6">
          <div className="text-center">

            <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center shadow-xl animate-pulse">
              <BookOpen className="w-7 h-7 text-white" />
            </div>

            <p className="mt-5 text-gray-500 font-medium">
              Loading your library...
            </p>

          </div>
        </div>
      </div>
    );
  }

  // =========================================================
  // PAGE
  // =========================================================

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50/30 to-pink-50/50">

      <Navbar
        username={username}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-10">

        {/* ===================================================
            HERO
        =================================================== */}

        <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-purple-700 via-violet-700 to-pink-600 p-7 md:p-10 text-white shadow-2xl">

          <div className="absolute -top-28 -right-20 w-80 h-80 rounded-full bg-white/10 blur-3xl" />

          <div className="absolute -bottom-36 -left-20 w-96 h-96 rounded-full bg-pink-300/10 blur-3xl" />

          <div className="relative">

            <div className="flex items-center gap-2 text-white/80 text-sm font-medium mb-4">

              <Sparkles className="w-4 h-4" />

              Your personal library space

            </div>

            <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">

              <div>

                <h1 className="text-3xl md:text-5xl font-bold tracking-tight">
                  Your Reading Life
                </h1>

                <p className="mt-3 text-white/75 max-w-2xl text-base md:text-lg">
                  A live view of your borrowing requests,
                  active books, returns, and library journey.
                </p>

              </div>

              {nearestDueBook && (
                <div className="rounded-2xl bg-white/10 border border-white/15 backdrop-blur-md px-5 py-4 min-w-[220px]">

                  <p className="text-xs uppercase tracking-wider text-white/60">
                    Next due
                  </p>

                  <p className="font-semibold mt-1 truncate">
                    {nearestDueBook.title}
                  </p>

                  <p className="text-sm text-white/70 mt-1">

                    {nearestDueDays < 0
                      ? `${Math.abs(
                          nearestDueDays
                        )} day${
                          Math.abs(
                            nearestDueDays
                          ) === 1
                            ? ""
                            : "s"
                        } overdue`

                      : nearestDueDays ===
                        0
                      ? "Due today"

                      : `${nearestDueDays} day${
                          nearestDueDays ===
                          1
                            ? ""
                            : "s"
                        } remaining`}

                  </p>

                </div>
              )}

            </div>

            {/* STATS */}

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mt-8">

              {/* ACTIVE */}

              <div className="rounded-2xl bg-white/10 border border-white/10 backdrop-blur-md p-4">

                <BookMarked className="w-5 h-5 text-white/80 mb-3" />

                <p className="text-2xl font-bold">
                  {activeLoans}
                </p>

                <p className="text-xs text-white/65 mt-1">
                  Currently borrowing
                </p>

              </div>

              {/* PENDING */}

              <div className="rounded-2xl bg-white/10 border border-white/10 backdrop-blur-md p-4">

                <Clock3 className="w-5 h-5 text-white/80 mb-3" />

                <p className="text-2xl font-bold">
                  {pendingRequests.length}
                </p>

                <p className="text-xs text-white/65 mt-1">
                  Pending requests
                </p>

              </div>

              {/* RETURNED */}

              <div className="rounded-2xl bg-white/10 border border-white/10 backdrop-blur-md p-4">

                <RotateCcw className="w-5 h-5 text-white/80 mb-3" />

                <p className="text-2xl font-bold">
                  {returnedBooks}
                </p>

                <p className="text-xs text-white/65 mt-1">
                  Books returned
                </p>

              </div>

              {/* TOTAL */}

              <div className="rounded-2xl bg-white/10 border border-white/10 backdrop-blur-md p-4">

                <TrendingUp className="w-5 h-5 text-white/80 mb-3" />

                <p className="text-2xl font-bold">
                  {totalTrackedBooks}
                </p>

                <p className="text-xs text-white/65 mt-1">
                  Books tracked
                </p>

              </div>

            </div>

          </div>

        </section>

        {/* ===================================================
            ERROR
        =================================================== */}

        {error && (
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-rose-700">

            <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />

            <div>

              <p className="font-semibold">
                Something went wrong
              </p>

              <p className="text-sm mt-1">
                {error}
              </p>

            </div>

          </div>
        )}

        {/* ===================================================
            RECENT ACTIVITY
        =================================================== */}

        <section className="mt-10">

          <div className="flex items-end justify-between mb-5">

            <div>

              <p className="text-sm font-semibold text-emerald-600 uppercase tracking-wider">
                Your journey
              </p>

              <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mt-1">
                Recent Library Activity
              </h2>

            </div>

            <History className="hidden sm:block w-7 h-7 text-gray-300" />

          </div>

          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 md:p-7">

            {activity.length === 0 ? (

              <div className="py-10 text-center">

                <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-50 flex items-center justify-center">

                  <History className="w-7 h-7 text-emerald-500" />

                </div>

                <h3 className="mt-4 text-lg font-bold text-gray-900">
                  Your library journey starts here
                </h3>

                <p className="mt-2 text-gray-500 max-w-lg mx-auto">
                  Borrowing requests, active loans,
                  and returned books will appear here
                  automatically as you use LIBRIS.
                </p>

              </div>

            ) : (

              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">

                {activity.map(
                  (event) => {

                    const Icon =
                      event.icon;

                    return (
                      <div
                        key={event.id}
                        className="relative flex gap-4 py-4 border-b border-gray-100"
                      >

                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${event.iconClass}`}
                        >

                          <Icon className="w-5 h-5" />

                        </div>

                        <div className="min-w-0 flex-1">

                          <div className="flex items-start justify-between gap-3">

                            <div className="min-w-0">

                              <p className="font-semibold text-gray-800 truncate">
                                {event.title}
                              </p>

                              {event.author && (
                                <p className="text-sm text-gray-400 truncate mt-0.5">
                                  {event.author}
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
                            {event.description}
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
            CURRENTLY BORROWING
        =================================================== */}

        <section className="mt-10">

          <div className="flex items-end justify-between mb-5">

            <div>

              <p className="text-sm font-semibold text-purple-600 uppercase tracking-wider">
                Right now
              </p>

              <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mt-1">
                Currently Borrowing
              </h2>

            </div>

            {activeLoans > 0 && (
              <div className="hidden md:flex items-center gap-2 text-sm text-gray-500">

                <CalendarDays className="w-4 h-4" />

                {activeLoans} active loan
                {activeLoans === 1
                  ? ""
                  : "s"}

              </div>
            )}

          </div>

          {currentlyBorrowing.length === 0 ? (

            <div className="bg-white border border-gray-100 rounded-3xl p-9 md:p-12 shadow-sm text-center">

              <div className="w-16 h-16 mx-auto rounded-2xl bg-purple-50 flex items-center justify-center">

                <BookOpen className="w-8 h-8 text-purple-500" />

              </div>

              <h3 className="mt-5 text-xl font-bold text-gray-900">
                No approved books yet
              </h3>

              <p className="mt-2 text-gray-500 max-w-xl mx-auto">
                If your requests are still pending,
                that is expected. Once a librarian
                approves a request, the book will
                automatically move into your borrowing
                shelf here.
              </p>

              {pendingRequests.length > 0 && (
                <div className="inline-flex items-center gap-2 mt-5 rounded-full bg-amber-50 border border-amber-100 px-4 py-2 text-sm font-medium text-amber-700">

                  <Clock3 className="w-4 h-4" />

                  {pendingRequests.length} request
                  {pendingRequests.length === 1
                    ? ""
                    : "s"} waiting for approval

                </div>
              )}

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
                      key={`${book.bookId}-${book.borrowedAt}`}
                      className="group bg-white border border-gray-100 rounded-3xl p-6 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
                    >

                      <div className="flex gap-5">

                        <div className="w-16 h-20 rounded-xl bg-gradient-to-br from-purple-100 to-pink-100 flex items-center justify-center flex-shrink-0">

                          <BookOpen className="w-7 h-7 text-purple-600" />

                        </div>

                        <div className="flex-1 min-w-0">

                          <div className="flex items-start justify-between gap-3">

                            <div className="min-w-0">

                              <h3 className="font-bold text-gray-900 text-lg truncate">
                                {book.title}
                              </h3>

                              <p className="text-sm text-gray-500 mt-1 truncate">
                                {book.author}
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

                                  : days === 0
                                  ? "Due today"

                                  : `${days} day${
                                      days === 1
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

        {/* ===================================================
            REQUESTS
        =================================================== */}

        <section className="mt-10">

          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-5">

            <div>

              <p className="text-sm font-semibold text-amber-600 uppercase tracking-wider">
                Requests
              </p>

              <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mt-1">
                Borrowing Requests
              </h2>

            </div>

            <div className="flex flex-wrap items-center gap-3 text-sm">

              <span className="flex items-center gap-1.5 text-amber-600">

                <span className="w-2 h-2 rounded-full bg-amber-400" />

                {pendingRequests.length} pending

              </span>

              <span className="flex items-center gap-1.5 text-rose-600">

                <span className="w-2 h-2 rounded-full bg-rose-400" />

                {deniedRequests.length} denied

              </span>

            </div>

          </div>

          {normalizedRequests.length === 0 ? (

            <div className="bg-white border border-gray-100 rounded-3xl p-9 text-center shadow-sm">

              <Library className="w-10 h-10 mx-auto text-gray-200" />

              <h3 className="mt-4 font-bold text-gray-900">
                No borrowing requests
              </h3>

              <p className="mt-1 text-sm text-gray-500">
                Your book requests will appear here.
              </p>

            </div>

          ) : (

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

              {normalizedRequests.map(
                (request, index) => {

                  const style =
                    getRequestStyle(
                      request.status
                    );

                  const StatusIcon =
                    style.icon;

                  return (
                    <div
                      key={`${request.bookTitle}-${request.requestedAt}-${index}`}
                      className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-shadow"
                    >

                      <div className="flex items-start justify-between gap-4">

                        <div className="min-w-0">

                          <h3 className="font-bold text-gray-900 truncate">
                            {request.bookTitle ||
                              "Unknown book"}
                          </h3>

                          {request.author && (
                            <p className="text-sm text-gray-500 mt-1 truncate">
                              {request.author}
                            </p>
                          )}

                        </div>

                        <div
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold flex-shrink-0 ${style.classes}`}
                        >

                          <StatusIcon className="w-3.5 h-3.5" />

                          {style.label}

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

                      {request.status ===
                        "pending" && (
                        <div className="mt-4 flex items-center gap-2 text-xs font-medium text-amber-600">

                          <Clock3 className="w-3.5 h-3.5" />

                          Waiting for librarian approval

                        </div>
                      )}

                      {request.status ===
                        "denied" && (
                        <div className="mt-4 flex items-center gap-2 text-xs font-medium text-rose-600">

                          <XCircle className="w-3.5 h-3.5" />

                          This request was not approved

                        </div>
                      )}

                    </div>
                  );
                }
              )}

            </div>

          )}

        </section>

        {/* ===================================================
            READING HISTORY
        =================================================== */}

        <section className="mt-10">

          <div className="flex items-end justify-between mb-5">

            <div>

              <p className="text-sm font-semibold text-emerald-600 uppercase tracking-wider">
                Completed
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
                No returned books yet
              </h3>

              <p className="mt-2 text-gray-500 max-w-lg mx-auto">
                Books that you actually borrow and
                later return will appear here.
                Opening an online book does not
                create borrowing history.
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

                      <div className="w-14 min-h-[72px] rounded-xl bg-gradient-to-br from-emerald-50 to-teal-100 flex items-center justify-center flex-shrink-0">

                        <BookOpen className="w-6 h-6 text-emerald-600" />

                      </div>

                      <div className="min-w-0">

                        <h3 className="font-bold text-gray-900 line-clamp-2">
                          {book.title}
                        </h3>

                        <p className="text-sm text-gray-500 mt-1 truncate">
                          {book.author}
                        </p>

                        {book.category && (
                          <span className="inline-block mt-2 px-2.5 py-1 rounded-full bg-gray-50 text-gray-500 text-xs">
                            {book.category}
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
                          ₹{book.finePaid}
                        </span>

                      </div>
                    )}

                    <div className="mt-4 flex items-center gap-2 text-xs text-emerald-600 font-medium">

                      <CheckCircle2 className="w-3.5 h-3.5" />

                      Returned successfully

                    </div>

                  </div>

                )
              )}

            </div>

          )}

        </section>

        {/* ===================================================
            INSIGHTS
        =================================================== */}

        <section className="mt-10">

          <div className="flex items-end justify-between mb-5">

            <div>

              <p className="text-sm font-semibold text-purple-600 uppercase tracking-wider">
                At a glance
              </p>

              <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mt-1">
                Your Insights
              </h2>

            </div>

          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

            {/* ACTIVE SHELF */}

            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6">

              <div className="w-11 h-11 rounded-xl bg-purple-50 flex items-center justify-center">

                <BookMarked className="w-5 h-5 text-purple-600" />

              </div>

              <p className="text-sm text-gray-400 mt-4">
                Active shelf
              </p>

              <p className="text-3xl font-bold text-gray-900 mt-1">
                {activeLoans}
              </p>

              <div className="mt-4 h-2 bg-gray-100 rounded-full overflow-hidden">

                <div
                  className="h-full bg-gradient-to-r from-purple-600 to-pink-500 rounded-full"
                  style={{
                    width: `${Math.min(
                      (activeLoans / 5) *
                        100,
                      100
                    )}%`,
                  }}
                />

              </div>

              <p className="text-xs text-gray-400 mt-2">
                Based on your current borrowing records.
              </p>

            </div>

            {/* RETURNED */}

            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6">

              <div className="w-11 h-11 rounded-xl bg-emerald-50 flex items-center justify-center">

                <CheckCircle2 className="w-5 h-5 text-emerald-600" />

              </div>

              <p className="text-sm text-gray-400 mt-4">
                Books returned
              </p>

              <p className="text-3xl font-bold text-gray-900 mt-1">
                {returnedBooks}
              </p>

              <p className="text-sm text-gray-500 mt-3">
                Every returned book becomes
                part of your library journey.
              </p>

            </div>

            {/* FINES */}

            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6">

              <div className="w-11 h-11 rounded-xl bg-amber-50 flex items-center justify-center">

                <TrendingUp className="w-5 h-5 text-amber-600" />

              </div>

              <p className="text-sm text-gray-400 mt-4">
                Fines paid
              </p>

              <p className="text-3xl font-bold text-gray-900 mt-1">
                ₹{totalFines}
              </p>

              <p className="text-sm text-gray-500 mt-3">

                {totalFines === 0
                  ? "Perfect — no fines recorded."
                  : "Keep an eye on due dates to avoid future fines."}

              </p>

            </div>

          </div>

        </section>

        {/* ===================================================
            FOOTER
        =================================================== */}

        <div className="mt-10 rounded-3xl bg-gradient-to-r from-purple-50 via-white to-pink-50 border border-purple-100 p-6 md:p-8">

          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">

            <div className="flex items-start gap-4">

              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center flex-shrink-0">

                <Sparkles className="w-6 h-6 text-white" />

              </div>

              <div>

                <h3 className="font-bold text-gray-900 text-lg">
                  Your LIBRIS journey grows with you
                </h3>

                <p className="text-sm text-gray-500 mt-1 max-w-xl">
                  Your dashboard uses your real borrowing
                  requests, active loans, and returned-book
                  records. Nothing here is fabricated just
                  to make the page look busy.
                </p>

              </div>

            </div>

            <div className="flex items-center gap-2 text-purple-600 font-semibold text-sm">

              <span>
                {totalTrackedBooks} books tracked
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