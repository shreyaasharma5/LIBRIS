import React, {
  useEffect,
  useMemo,
  useState,
} from "react";
import axios from "axios";
import { motion } from "framer-motion";
import {
  BookOpen,
  Bookmark,
  CalendarDays,
  CheckCircle2,
  Clock3,
  ExternalLink,
  History,
  Library,
  Loader2,
  RotateCcw,
  Sparkles,
  XCircle,
} from "lucide-react";
import {
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import Navbar from "../components/Navbar";

const API =
  import.meta.env.VITE_API_URL ||
  "http://localhost:5001";

const FALLBACK_COVER =
  "https://placehold.co/160x230?text=LIBRIS";

const TABS = [
  {
    id: "reading",
    label: "Currently Reading",
    icon: BookOpen,
  },
  {
    id: "saved",
    label: "Saved",
    icon: Bookmark,
  },
  {
    id: "borrowing",
    label: "Borrowing",
    icon: Library,
  },
  {
    id: "history",
    label: "History",
    icon: History,
  },
];

function EmptyState({
  icon: Icon,
  title,
  text,
  action,
  onAction,
}) {
  return (
    <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center shadow-sm">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
        <Icon className="h-7 w-7" />
      </div>

      <h3 className="mt-5 text-lg font-bold text-slate-900">
        {title}
      </h3>

      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
        {text}
      </p>

      {action && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 rounded-xl bg-slate-950 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-purple-700"
        >
          {action}
        </button>
      )}
    </div>
  );
}

function Cover({ book }) {
  const [src, setSrc] = useState(
    book?.coverImageUrl ||
      book?.cover ||
      FALLBACK_COVER
  );

  return (
    <img
      src={src || FALLBACK_COVER}
      alt={book?.title || "Book cover"}
      className="h-28 w-20 rounded-xl object-cover shadow-sm"
      onError={() =>
        setSrc(FALLBACK_COVER)
      }
    />
  );
}

function MyLibrary() {
  const username =
    localStorage.getItem("username") ||
    "Reader";

  const token =
    localStorage.getItem("token");

  const navigate = useNavigate();

  const [searchParams, setSearchParams] =
    useSearchParams();

  const [tab, setTab] = useState(
    searchParams.get("tab") || "reading"
  );

  const [status, setStatus] = useState({
    requests: [],
    currentlyBorrowing: [],
    previouslyBorrowed: [],
  });

  // ------------------------------------------------------------
  // READING PROGRESS
  // ------------------------------------------------------------

  const [readingProgress, setReadingProgress] =
    useState([]);

  const [wishlist, setWishlist] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  // ------------------------------------------------------------
  // AUTH REDIRECT
  // ------------------------------------------------------------

  useEffect(() => {
    if (!token) {
      navigate("/");
    }
  }, [token, navigate]);

  // ------------------------------------------------------------
  // TAB SYNC
  // ------------------------------------------------------------

  useEffect(() => {
    const requestedTab =
      searchParams.get("tab");

    if (
      requestedTab &&
      TABS.some(
        (item) =>
          item.id === requestedTab
      )
    ) {
      setTab(requestedTab);
    }
  }, [searchParams]);

  const changeTab = (nextTab) => {
    setTab(nextTab);

    setSearchParams({
      tab: nextTab,
    });
  };

  // ------------------------------------------------------------
  // LOAD EVERYTHING
  // ------------------------------------------------------------

  const loadData = async () => {
    if (!token) return;

    try {
      setLoading(true);
      setError("");

      const headers = {
        Authorization: `Bearer ${token}`,
      };

      const [
        booksResponse,
        wishlistResponse,
        requestsResponse,
        readingResponse,
      ] = await Promise.all([
        axios.get(
          `${API}/api/request/mybooks`,
          { headers }
        ),

        axios.get(
          `${API}/api/wishlist`,
          { headers }
        ),

        axios.get(
          `${API}/api/request/status`,
          { headers }
        ),

        axios.get(
          `${API}/api/smart-reading/progress`,
          { headers }
        ),
      ]);

      // --------------------------------------------------------
      // BORROWING DATA
      // --------------------------------------------------------

      setStatus({
        currentlyBorrowing:
          Array.isArray(
            booksResponse.data
              ?.currentlyBorrowing
          )
            ? booksResponse.data
                .currentlyBorrowing
            : [],

        previouslyBorrowed:
          Array.isArray(
            booksResponse.data
              ?.previouslyBorrowed
          )
            ? booksResponse.data
                .previouslyBorrowed
            : [],

        requests:
          Array.isArray(
            requestsResponse.data
              ?.requests
          )
            ? requestsResponse.data
                .requests
            : [],
      });

      // --------------------------------------------------------
      // READING PROGRESS DATA
      // --------------------------------------------------------

      const readingData =
        readingResponse.data;

      const progressList =
        Array.isArray(
          readingData?.reading
        )
          ? readingData.reading
          : Array.isArray(
              readingData?.progress
            )
          ? readingData.progress
          : Array.isArray(
              readingData?.data
            )
          ? readingData.data
          : Array.isArray(
              readingData
            )
          ? readingData
          : [];

      // Currently Reading only contains
      // active reading records.
      const activeReading =
        progressList.filter(
          (item) => {
            const currentStatus =
              String(
                item?.status || ""
              ).toLowerCase();

            const currentProgress =
              Number(
                item?.progress
              );

            if (
              currentStatus ===
                "finished" ||
              currentStatus ===
                "dnf"
            ) {
              return false;
            }

            if (
              Number.isFinite(
                currentProgress
              ) &&
              currentProgress >= 100
            ) {
              return false;
            }

            return true;
          }
        );

      setReadingProgress(
        activeReading
      );

      // --------------------------------------------------------
      // WISHLIST
      // --------------------------------------------------------

      const localBooks =
        (
          wishlistResponse.data
            ?.wishlist || []
        ).map((book) => ({
          ...book,
          wishlistType: "local",
        }));

      const externalBooks =
        (
          wishlistResponse.data
            ?.externalWishlist || []
        ).map((book) => ({
          ...book,
          wishlistType:
            "external",
        }));

      setWishlist([
        ...localBooks,
        ...externalBooks,
      ]);
    } catch (err) {
      console.error(
        "My Library loading error:",
        err
      );

      setError(
        "Unable to load your library right now. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // ------------------------------------------------------------
  // DERIVED DATA
  // ------------------------------------------------------------

  const pendingRequests = useMemo(
    () =>
      status.requests.filter(
        (request) =>
          String(
            request.status || ""
          ).toLowerCase() ===
          "pending"
      ),
    [status.requests]
  );

  const returnedCount =
    status.previouslyBorrowed.length;

  // ------------------------------------------------------------
  // WISHLIST REMOVE
  // ------------------------------------------------------------

  const removeFromWishlist = async (
    book
  ) => {
    try {
      await axios.delete(
        `${API}/api/wishlist/remove`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },

          data: {
            type:
              book.wishlistType,

            bookId:
              book.wishlistType ===
              "local"
                ? book._id
                : book.externalId,

            source:
              book.wishlistType ===
              "external"
                ? book.source
                : undefined,
          },
        }
      );

      setWishlist(
        (current) =>
          current.filter(
            (item) => {
              if (
                book.wishlistType ===
                "local"
              ) {
                return (
                  item._id !==
                  book._id
                );
              }

              return !(
                item.wishlistType ===
                  "external" &&
                item.externalId ===
                  book.externalId &&
                item.source ===
                  book.source
              );
            }
          )
      );
    } catch (err) {
      console.error(
        "Remove saved resource error:",
        err
      );

      setError(
        "Could not remove that saved resource."
      );
    }
  };

  // ------------------------------------------------------------
  // OPEN SAVED RESOURCE
  // ------------------------------------------------------------

  const openSaved = (book) => {
    if (
      book.wishlistType ===
        "local" &&
      book._id
    ) {
      navigate(
        `/book/${book._id}`
      );
      return;
    }

    const target =
      book.readUrl ||
      book.infoUrl;

    if (target) {
      window.open(
        target,
        "_blank",
        "noopener,noreferrer"
      );
    }
  };

  // ------------------------------------------------------------
  // FORMAT DATE
  // ------------------------------------------------------------

  const formatDate = (date) => {
    if (!date) return "—";

    const parsed =
      new Date(date);

    return Number.isNaN(
      parsed.getTime()
    )
      ? "—"
      : parsed.toLocaleDateString(
          "en-IN",
          {
            day: "numeric",
            month: "short",
            year: "numeric",
          }
        );
  };

  // ------------------------------------------------------------
  // FORMAT READING PROGRESS
  // ------------------------------------------------------------

  const formatProgress = (
    value
  ) => {
    const numeric =
      Number(value);

    if (
      !Number.isFinite(
        numeric
      )
    ) {
      return 0;
    }

    return Math.max(
      0,
      Math.min(
        100,
        Math.round(numeric)
      )
    );
  };

  // ------------------------------------------------------------
  // FORMAT READING TIME
  // ------------------------------------------------------------

  const formatReadingTime = (
    value
  ) => {
    const seconds = Math.max(
      0,
      Math.floor(
        Number(value) || 0
      )
    );

    if (seconds < 1) {
      return "Less than 1 min";
    }

    if (seconds < 60) {
      return `${seconds} sec`;
    }

    const minutes =
      Math.floor(
        seconds / 60
      );

    const remainingSeconds =
      seconds % 60;

    const hours =
      Math.floor(
        minutes / 60
      );

    const remainingMinutes =
      minutes % 60;

    if (hours > 0) {
      if (remainingMinutes > 0) {
        return `${hours} hr ${remainingMinutes} min`;
      }

      return `${hours} hr`;
    }

    if (remainingSeconds > 0) {
      return `${minutes} min ${remainingSeconds} sec`;
    }

    return `${minutes} min`;
  };

  // ------------------------------------------------------------
  // CONTINUE READING
  // ------------------------------------------------------------

  const continueReading = (
    reading
  ) => {
    const bookKey =
      String(
        reading?.bookKey ||
          reading?._id ||
          reading?.bookId ||
          ""
      ).trim();

    if (!bookKey) {
      setError(
        "LIBRIS could not determine where to resume this resource."
      );
      return;
    }

    navigate(
      `/reader/${encodeURIComponent(
        bookKey
      )}`
    );
  };

  // ============================================================
  // CURRENTLY READING
  // ============================================================

  const renderReading = () => {
    if (
      !readingProgress.length
    ) {
      return (
        <EmptyState
          icon={BookOpen}
          title="Nothing in progress yet"
          text="Start a resource from Explore or choose a learning-path resource. Your active reading will appear here."
          action="Explore resources"
          onAction={() =>
            navigate("/explore")
          }
        />
      );
    }

    return (
      <div className="grid gap-4 md:grid-cols-2">
        {readingProgress.map(
          (reading, index) => {
            const progress =
              formatProgress(
                reading.progress
              );

            return (
              <motion.article
                key={
                  reading.bookKey ||
                  reading._id ||
                  `reading-${index}`
                }
                initial={{
                  opacity: 0,
                  y: 10,
                }}
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                className="flex gap-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
              >
                <Cover
                  book={reading}
                />

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="line-clamp-2 font-bold text-slate-900">
                        {reading.title ||
                          "Untitled resource"}
                      </h3>

                      <p className="mt-1 text-sm text-slate-500">
                        {reading.author ||
                          "Unknown author"}
                      </p>
                    </div>

                    <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                      Reading
                    </span>
                  </div>

                  <div className="mt-4">
                    <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-500">
                        Reading progress
                      </span>

                      <span className="text-purple-700">
                        {progress}%
                      </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-purple-600 to-pink-500 transition-all"
                        style={{
                          width: `${progress}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="mt-4 space-y-2 text-xs text-slate-500">
                    {reading.lastReadAt && (
                      <div className="flex items-center gap-2">
                        <CalendarDays className="h-4 w-4" />

                        Last read{" "}
                        {formatDate(
                          reading.lastReadAt
                        )}
                      </div>
                    )}

                    {reading.timeSpentSeconds !=
                      null && (
                      <div className="flex items-center gap-2">
                        <Clock3 className="h-4 w-4" />

                        {formatReadingTime(
                          reading.timeSpentSeconds
                        )}{" "}
                        read
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      continueReading(
                        reading
                      )
                    }
                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2 text-xs font-bold text-white hover:bg-purple-700"
                  >
                    Continue Reading

                    <BookOpen className="h-3.5 w-3.5" />
                  </button>
                </div>
              </motion.article>
            );
          }
        )}
      </div>
    );
  };

  // ============================================================
  // SAVED
  // ============================================================

  const renderSaved = () => {
    if (!wishlist.length) {
      return (
        <EmptyState
          icon={Bookmark}
          title="Your saved shelf is empty"
          text="Save resources from Explore when you want to come back to them later."
          action="Discover resources"
          onAction={() =>
            navigate("/explore")
          }
        />
      );
    }

    return (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {wishlist.map(
          (book) => (
            <motion.article
              key={
                book.wishlistType ===
                "local"
                  ? book._id
                  : `${book.source}-${book.externalId}`
              }
              initial={{
                opacity: 0,
                y: 10,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              className="group relative flex gap-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm hover:shadow-lg"
            >
              <Cover book={book} />

              <div className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() =>
                    removeFromWishlist(
                      book
                    )
                  }
                  className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500"
                  title="Remove from saved"
                >
                  <XCircle className="h-5 w-5" />
                </button>

                <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-purple-700">
                  {book.wishlistType ===
                  "external" ? (
                    <ExternalLink className="h-3 w-3" />
                  ) : (
                    <Sparkles className="h-3 w-3" />
                  )}

                  {book.wishlistType ===
                  "external"
                    ? "External"
                    : "LIBRIS"}
                </span>

                <h3 className="mt-2 line-clamp-2 pr-5 font-bold text-slate-900">
                  {book.title}
                </h3>

                <p className="mt-1 truncate text-sm text-slate-500">
                  {book.author ||
                    "Unknown author"}
                </p>

                <button
                  type="button"
                  onClick={() =>
                    openSaved(
                      book
                    )
                  }
                  className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-purple-700 hover:text-purple-900"
                >
                  Open resource{" "}
                  <ArrowIcon />
                </button>
              </div>
            </motion.article>
          )
        )}
      </div>
    );
  };

  // ============================================================
  // BORROWING
  // ============================================================

  const renderBorrowing = () => (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat
          icon={Library}
          label="Currently borrowing"
          value={
            status.currentlyBorrowing
              .length
          }
        />

        <Stat
          icon={Clock3}
          label="Pending requests"
          value={
            pendingRequests.length
          }
        />

        <Stat
          icon={RotateCcw}
          label="Books returned"
          value={returnedCount}
        />
      </div>

      {pendingRequests.length ===
        0 &&
      status.currentlyBorrowing
        .length === 0 ? (
        <EmptyState
          icon={Library}
          title="No active borrowing activity"
          text="Borrowing requests and active loans will appear here when you use a library resource."
        />
      ) : (
        <div className="space-y-3">
          {pendingRequests.map(
            (request) => (
              <div
                key={request._id}
                className="flex items-center justify-between gap-4 rounded-2xl border border-amber-100 bg-amber-50 p-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Clock3 className="h-5 w-5 shrink-0 text-amber-600" />

                  <div className="min-w-0">
                    <p className="truncate font-bold text-slate-900">
                      {request.book
                        ?.title ||
                        request.title ||
                        "Book request"}
                    </p>

                    <p className="text-xs text-amber-700">
                      Borrow request pending
                    </p>
                  </div>
                </div>

                <span className="rounded-full bg-white px-3 py-1 text-[11px] font-bold text-amber-700">
                  Pending
                </span>
              </div>
            )
          )}

          {status.currentlyBorrowing.map(
            (book) => (
              <div
                key={
                  book.bookId ||
                  book._id
                }
                className="flex items-center justify-between gap-4 rounded-2xl border border-emerald-100 bg-emerald-50 p-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />

                  <div className="min-w-0">
                    <p className="truncate font-bold text-slate-900">
                      {book.title}
                    </p>

                    <p className="text-xs text-emerald-700">
                      Due{" "}
                      {formatDate(
                        book.dueDate
                      )}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    book.bookId &&
                    navigate(
                      `/book/${book.bookId}`
                    )
                  }
                  className="text-xs font-bold text-emerald-700 hover:underline"
                >
                  Open
                </button>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );

  // ============================================================
  // HISTORY
  // ============================================================
  //
  // HISTORY = READING ACTIVITY + BORROWING HISTORY
  //
  // ReadingProgress is the source of truth for resources the
  // user has opened/read.
  //
  // previouslyBorrowed is the source of truth for completed
  // physical-library borrowing activity.
  // ============================================================

  const renderHistory = () => {
    const hasReadingHistory =
      Array.isArray(
        readingProgress
      ) &&
      readingProgress.length > 0;

    const hasBorrowingHistory =
      Array.isArray(
        status.previouslyBorrowed
      ) &&
      status.previouslyBorrowed.length >
        0;

    if (
      !hasReadingHistory &&
      !hasBorrowingHistory
    ) {
      return (
        <EmptyState
          icon={History}
          title="Your history is clear"
          text="Your reading activity and completed borrowing activity will build up here as you use LIBRIS."
        />
      );
    }

    return (
      <div className="space-y-8">
        {/* ======================================================
            READING ACTIVITY
        ====================================================== */}

        {hasReadingHistory && (
          <div>
            <div className="mb-4">
              <p className="text-xs font-black uppercase tracking-[0.18em] text-purple-600">
                Reading activity
              </p>

              <p className="mt-1 text-sm text-slate-500">
                Your reading progress and activity on LIBRIS.
              </p>
            </div>

            <div className="space-y-4">
              {readingProgress.map(
                (reading, index) => {
                  const progress =
                    formatProgress(
                      reading.progress
                    );

                  return (
                    <motion.article
                      key={
                        reading.bookKey ||
                        reading._id ||
                        `reading-history-${index}`
                      }
                      initial={{
                        opacity: 0,
                        y: 10,
                      }}
                      animate={{
                        opacity: 1,
                        y: 0,
                      }}
                      className="flex gap-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-lg"
                    >
                      <Cover
                        book={reading}
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="line-clamp-2 font-bold text-slate-900">
                              {reading.title ||
                                "Untitled resource"}
                            </h3>

                            <p className="mt-1 text-sm text-slate-500">
                              {reading.author ||
                                "Unknown author"}
                            </p>
                          </div>

                          <span className="shrink-0 rounded-full bg-purple-50 px-2.5 py-1 text-[11px] font-bold text-purple-700">
                            Reading
                          </span>
                        </div>

                        <div className="mt-4">
                          <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
                            <span className="text-slate-500">
                              Reading progress
                            </span>

                            <span className="text-purple-700">
                              {progress}%
                            </span>
                          </div>

                          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-purple-600 to-pink-500"
                              style={{
                                width: `${progress}%`,
                              }}
                            />
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
                          {reading.lastReadAt && (
                            <div className="flex items-center gap-2">
                              <CalendarDays className="h-4 w-4" />

                              Last read{" "}
                              {formatDate(
                                reading.lastReadAt
                              )}
                            </div>
                          )}

                          {reading.timeSpentSeconds !=
                            null && (
                            <div className="flex items-center gap-2">
                              <Clock3 className="h-4 w-4" />

                              {formatReadingTime(
                                reading.timeSpentSeconds
                              )}{" "}
                              read
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            continueReading(
                              reading
                            )
                          }
                          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2 text-xs font-bold text-white hover:bg-purple-700"
                        >
                          Continue Reading

                          <BookOpen className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </motion.article>
                  );
                }
              )}
            </div>
          </div>
        )}

        {/* ======================================================
            BORROWING HISTORY
        ====================================================== */}

        {hasBorrowingHistory && (
          <div>
            <div className="mb-4">
              <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-500">
                Borrowing history
              </p>

              <p className="mt-1 text-sm text-slate-500">
                Resources you previously borrowed through LIBRIS.
              </p>
            </div>

            <div className="space-y-3">
              {status.previouslyBorrowed.map(
                (book, index) => (
                  <div
                    key={`${book.bookId || book._id || "history"}-${index}`}
                    className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                      <CheckCircle2 className="h-5 w-5" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold text-slate-900">
                        {book.title ||
                          "Book"}
                      </p>

                      <p className="text-sm text-slate-500">
                        {book.author ||
                          "Unknown author"}
                      </p>
                    </div>

                    <div className="text-right text-xs text-slate-400">
                      <p>Returned</p>

                      <p className="mt-1 font-semibold text-slate-600">
                        {formatDate(
                          book.returnedAt
                        )}
                      </p>
                    </div>
                  </div>
                )
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  const content = {
    reading:
      renderReading(),

    saved:
      renderSaved(),

    borrowing:
      renderBorrowing(),

    history:
      renderHistory(),
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_right,_rgba(124,58,237,0.10),_transparent_32%),linear-gradient(135deg,#f8fafc,#f5f3ff_55%,#fff1f2)] text-slate-900">
      <Navbar
        username={username}
      />

      <main className="mx-auto max-w-7xl px-5 py-8 lg:px-8 lg:py-12">
        <section className="relative overflow-hidden rounded-[2rem] bg-slate-950 px-6 py-9 text-white shadow-2xl sm:px-10">
          <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-purple-700/30 blur-3xl" />

          <div className="absolute -bottom-36 left-1/3 h-72 w-72 rounded-full bg-pink-600/20 blur-3xl" />

          <div className="relative">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-purple-200">
              <Sparkles className="h-4 w-4" />

              Personal library
            </div>

            <div className="mt-5 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div>
                <h1 className="text-4xl font-black tracking-tight sm:text-5xl">
                  Your Library
                </h1>

                <p className="mt-3 max-w-2xl text-base leading-7 text-slate-300">
                  Everything you're reading, saving, borrowing and completing — organized in one place.
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  navigate(
                    "/explore"
                  )
                }
                className="inline-flex w-fit items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-purple-100"
              >
                Discover resources

                <ExternalLink className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              <MiniStat
                label="Reading"
                value={
                  readingProgress.length
                }
              />

              <MiniStat
                label="Saved"
                value={
                  wishlist.length
                }
              />

              <MiniStat
                label="Pending"
                value={
                  pendingRequests.length
                }
              />
            </div>
          </div>
        </section>

        <div className="mt-8 rounded-2xl border border-slate-200 bg-white/90 p-1.5 shadow-sm backdrop-blur">
          <div className="grid grid-cols-2 gap-1 md:grid-cols-4">
            {TABS.map(
              ({
                id,
                label,
                icon: Icon,
              }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() =>
                    changeTab(
                      id
                    )
                  }
                  className={`flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-bold transition ${
                    tab === id
                      ? "bg-slate-950 text-white shadow"
                      : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-4 w-4" />

                  <span>
                    {label}
                  </span>
                </button>
              )
            )}
          </div>
        </div>

        <section className="mt-8">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.18em] text-purple-600">
                {
                  TABS.find(
                    (item) =>
                      item.id ===
                      tab
                  )?.label
                }
              </p>

              <h2 className="mt-1 text-2xl font-black text-slate-900">
                Your activity, without the clutter.
              </h2>
            </div>

            <button
              type="button"
              onClick={
                loadData
              }
              className="text-xs font-bold text-slate-500 hover:text-purple-700"
            >
              Refresh
            </button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center rounded-3xl border border-slate-200 bg-white py-20">
              <Loader2 className="h-7 w-7 animate-spin text-purple-600" />
            </div>
          ) : error ? (
            <div className="rounded-3xl border border-red-100 bg-red-50 p-8 text-center text-sm font-medium text-red-700">
              {error}

              <button
                type="button"
                onClick={
                  loadData
                }
                className="ml-2 font-bold underline"
              >
                Retry
              </button>
            </div>
          ) : (
            content[tab]
          )}
        </section>
      </main>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <Icon className="h-5 w-5 text-purple-600" />

      <p className="mt-4 text-2xl font-black text-slate-900">
        {value}
      </p>

      <p className="mt-1 text-xs font-semibold text-slate-500">
        {label}
      </p>
    </div>
  );
}

function MiniStat({
  label,
  value,
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
      <p className="text-2xl font-black">
        {value}
      </p>

      <p className="mt-1 text-xs font-semibold text-slate-300">
        {label}
      </p>
    </div>
  );
}

function ArrowIcon() {
  return (
    <span aria-hidden="true">
      →
    </span>
  );
}

export default MyLibrary;