import LibrisLogo from "../components/LibrisLogo";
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
  Search,
  Home,
  Compass,
  LibraryBig,
  GraduationCap,
  Route,
  UserRound,
  LogOut,
  ArrowRight,
  Flame,
  Target,
  Heart,
  CalendarDays,
  CheckCircle2,
  Clock3,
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
import BookCover from "../components/BookCover";

const API =
  import.meta.env.VITE_API_URL ||
  "http://localhost:5001";

const TABS = [
  { id: "all", label: "All Books", icon: LibraryBig },
  { id: "reading", label: "Currently Reading", icon: BookOpen },
  { id: "completed", label: "Completed", icon: CheckCircle2 },
  { id: "saved", label: "Wishlist", icon: Heart },
  { id: "borrowing", label: "Borrowing", icon: Library },
  { id: "history", label: "History", icon: History },
];

function EmptyState({
  icon: Icon,
  title,
  text,
  action,
  onAction,
}) {
  return (
    <div className="libris-library-empty">
      <div className="libris-library-empty-icon">
        <Icon className="h-7 w-7" />
      </div>

      <h3 className="mt-5 text-lg font-bold">
        {title}
      </h3>

      <p className="mx-auto mt-2 max-w-md text-sm leading-6 libris-library-muted">
        {text}
      </p>

      {action && (
        <button
          type="button"
          onClick={onAction}
          className="libris-library-primary-button mt-5"
        >
          {action}
        </button>
      )}
    </div>
  );
}

function Cover({ book }) {
  return (
    <BookCover
      coverUrl={book?.coverImageUrl || book?.cover}
      isbn={book?.isbn}
      source={book?.source}
      externalId={book?.externalId}
      title={book?.title}
      author={book?.author}
      className="h-28 w-20 rounded-xl shadow-sm"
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
    searchParams.get("tab") || "all"
  );

  const [searchText, setSearchText] = useState("");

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

  const [completedProgress, setCompletedProgress] = useState([]);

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

      // Keep active and completed reading separate so each tab and
      // the summary cards reflect the real persisted reading data.
      const completedReading = progressList.filter((item) => {
        const currentStatus = String(item?.status || "").toLowerCase();
        const currentProgress = Number(item?.progress);
        return currentStatus === "finished" ||
          (Number.isFinite(currentProgress) && currentProgress >= 100);
      });

      const activeReading = progressList.filter((item) => {
        const currentStatus = String(item?.status || "").toLowerCase();
        const currentProgress = Number(item?.progress);
        if (currentStatus === "finished" || currentStatus === "dnf") return false;
        if (Number.isFinite(currentProgress) && currentProgress >= 100) return false;
        return true;
      });

      setReadingProgress(activeReading);
      setCompletedProgress(completedReading);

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

  const renderBookCard = (book, kind, index) => {
    const progress = formatProgress(book?.progress);
    const isSaved = kind === "saved";
    const isCompleted = kind === "completed";
    const key = book?.bookKey || book?._id || book?.externalId || `${book?.title || "book"}-${index}`;

    return (
      <motion.article
        key={`${kind}-${key}`}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="libris-mybook-card"
      >
        <div className="libris-mybook-cover-wrap">
          <Cover book={book} />
          <span className={`libris-mybook-status ${isSaved ? "is-saved" : isCompleted ? "is-completed" : "is-reading"}`}>
            {isSaved ? "Wishlisted" : isCompleted ? "Completed" : `${progress}%`}
          </span>
          {isSaved && (
            <button
              type="button"
              className="libris-mybook-remove"
              onClick={() => removeFromWishlist(book)}
              aria-label={`Remove ${book.title || "book"} from wishlist`}
              title="Remove from wishlist"
            >
              <XCircle size={16} />
            </button>
          )}
        </div>
        <div className="libris-mybook-copy">
          <h3 title={book?.title || "Untitled resource"}>{book?.title || "Untitled resource"}</h3>
          <p className="libris-mybook-author">{book?.author || "Unknown author"}</p>
          {!isSaved && (
            <div className="libris-mybook-progress">
              <span style={{ width: `${isCompleted ? 100 : progress}%` }} />
            </div>
          )}
          <div className="libris-mybook-meta">
            {isSaved ? "Saved for later" : isCompleted ? "Finished reading" : `Last progress · ${progress}%`}
          </div>
          <button
            type="button"
            className="libris-mybook-action"
            onClick={() => {
              if (isSaved) openSaved(book);
              else continueReading(book);
            }}
          >
            {isSaved ? "Open resource" : isCompleted ? "Read again" : "Continue reading"}
            <ArrowRight size={14} />
          </button>
        </div>
      </motion.article>
    );
  };

  const libraryItems = useMemo(() => {
    const items = [
      ...readingProgress.map((book) => ({ ...book, libraryKind: "reading" })),
      ...completedProgress.map((book) => ({ ...book, libraryKind: "completed" })),
      ...wishlist.map((book) => ({ ...book, libraryKind: "saved" })),
    ];
    const seen = new Set();
    return items.filter((book) => {
      const key = `${String(book?.title || "").trim().toLowerCase()}::${String(book?.author || "").trim().toLowerCase()}`;
      if (!key.replace(/:/g, "" ) || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [readingProgress, completedProgress, wishlist]);

  const filteredLibraryItems = useMemo(() => {
    const query = searchText.trim().toLowerCase();
    return libraryItems.filter((book) =>
      !query || `${book.title || ""} ${book.author || ""}`.toLowerCase().includes(query)
    );
  }, [libraryItems, searchText]);

  const renderBookGrid = (kind) => {
    const items = kind === "all"
      ? filteredLibraryItems
      : filteredLibraryItems.filter((book) => book.libraryKind === kind);
    if (!items.length) {
      const empty = {
        all: ["Your library is waiting", "Explore books and resources, then save them or start reading to build your personal collection.", "Explore resources"],
        reading: ["Nothing in progress yet", "Start a resource from Explore and your active reading will appear here.", "Explore resources"],
        completed: ["No completed books yet", "Finish a book and it will be collected here for easy revisiting.", "Explore resources"],
        saved: ["Your wishlist is empty", "Save resources from Explore when you want to come back to them later.", "Discover resources"],
      }[kind];
      return <EmptyState icon={kind === "saved" ? Bookmark : BookOpen} title={empty[0]} text={empty[1]} action={empty[2]} onAction={() => navigate("/explore")} />;
    }
    return <div className="libris-mybook-grid">{items.map((book, index) => renderBookCard(book, book.libraryKind, index))}</div>;
  };

  const renderReading = () => renderBookGrid("reading");
  const renderCompleted = () => renderBookGrid("completed");
  const renderSaved = () => renderBookGrid("saved");
  const renderAllBooks = () => renderBookGrid("all");

  // Saved resources are rendered by renderBookGrid("saved").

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
    const historyProgress = [...readingProgress, ...completedProgress];
    const hasReadingHistory = historyProgress.length > 0;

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
              {historyProgress.map(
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
    all: renderAllBooks(),
    reading: renderReading(),
    completed: renderCompleted(),
    saved: renderSaved(),
    borrowing: renderBorrowing(),
    history: renderHistory(),
  };

  const dashboardNav = [
    { label: "Home", to: "/home", icon: Home },
    { label: "Explore", to: "/explore", icon: Compass },
    { label: "My Library", to: "/my-library", icon: LibraryBig },
    { label: "Learning Paths", to: "/learning-paths", icon: GraduationCap },
    { label: "Journey", to: "/journey", icon: Route },
  ];

  const handleLogout = () => {
    localStorage.clear();
    navigate("/");
  };

  const totalBooks = libraryItems.length;
  const trackedReading = readingProgress.length + completedProgress.length;
  const completionPercent = trackedReading
    ? Math.round((completedProgress.length / trackedReading) * 100)
    : 0;
  const currentTabLabel = TABS.find((item) => item.id === tab)?.label || "All Books";

  return (
    <div className="libris-home-shell libris-my-library-shell">
      <aside className="libris-dashboard-sidebar">
        <button type="button" onClick={() => navigate("/home")} className="libris-dashboard-brand" aria-label="LIBRIS home">
          <LibrisLogo />
        </button>
        <p className="libris-sidebar-label">YOUR SPACE</p>
        <nav className="libris-sidebar-nav" aria-label="Main navigation">
          {dashboardNav.map(({ label, to, icon: Icon }) => {
            const active = to === "/my-library" ? window.location.pathname.startsWith("/my-library") : window.location.pathname === to;
            return (
              <button key={to} type="button" onClick={() => navigate(to)} className={`libris-sidebar-link ${active ? "is-active" : ""}`}>
                <Icon size={18} strokeWidth={1.8} />
                <span>{label}</span>
                {active && <span className="libris-sidebar-active-dot" />}
              </button>
            );
          })}
        </nav>
        <div className="libris-sidebar-bottom">
          <div className="libris-sidebar-ai-card">
            <span className="libris-ai-orb"><Sparkles size={18} /></span>
            <p className="libris-sidebar-ai-title">A world of ideas awaits</p>
            <p className="libris-sidebar-ai-copy">Discover your next favourite book or learning resource.</p>
            <button type="button" onClick={() => navigate("/explore")}>Explore LIBRIS <ArrowRight size={14} /></button>
          </div>
          <button type="button" className="libris-sidebar-profile" onClick={() => navigate("/profile")}>
            <span className="libris-sidebar-avatar"><UserRound size={17} /></span>
            <span className="libris-sidebar-profile-copy"><strong>{username}</strong><small>Reader profile</small></span>
            <ArrowRight size={15} />
          </button>
        </div>
      </aside>

      <div className="libris-home-main">
        <header className="libris-dashboard-topbar">
          <div className="libris-topbar-context"><span className="libris-status-pulse" /> YOUR PERSONAL LIBRARY</div>
          <div className="libris-topbar-actions">
            <label className="libris-library-search">
              <Search size={16} />
              <input value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Search in your library..." aria-label="Search in your library" />
              <kbd>⌘ K</kbd>
            </label>
            <button type="button" className="libris-topbar-icon" onClick={() => navigate("/profile")} aria-label="Open profile"><UserRound size={18} /></button>
            <button type="button" className="libris-topbar-logout" onClick={handleLogout}><LogOut size={15} /><span>Log out</span></button>
          </div>
        </header>

        <main className="libris-library-layout">
          <div className="libris-library-main-column">
            <section className="libris-library-hero">
              <div className="libris-library-hero-stars" aria-hidden="true">✦　·　✧　　✦</div>
              <div className="libris-library-hero-copy">
                <p className="libris-library-eyebrow">YOUR COLLECTION</p>
                <h1>My Library</h1>
                <p>Your personal collection of books, all in one place.</p>
                <label className="libris-library-hero-search">
                  <Search size={17} />
                  <input value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Search in your library..." aria-label="Search your books" />
                  <SlidersHorizontalIcon />
                </label>
              </div>
              <div className="libris-library-moon" aria-hidden="true">☾</div>
              <div className="libris-library-reader-art" aria-hidden="true"><BookOpen size={40} /><span>YOUR NEXT CHAPTER</span></div>
            </section>

            <section className="libris-library-stats" aria-label="Library summary">
              <div className="libris-library-stat"><span className="libris-library-stat-icon is-purple"><LibraryBig size={22} /></span><div><strong>{totalBooks}</strong><span>Total Books</span></div></div>
              <div className="libris-library-stat"><span className="libris-library-stat-icon is-blue"><Bookmark size={22} /></span><div><strong>{readingProgress.length}</strong><span>Currently Reading</span></div></div>
              <div className="libris-library-stat"><span className="libris-library-stat-icon is-teal"><CheckCircle2 size={22} /></span><div><strong>{completedProgress.length}</strong><span>Completed</span></div></div>
              <div className="libris-library-stat"><span className="libris-library-stat-icon is-pink"><Heart size={22} /></span><div><strong>{wishlist.length}</strong><span>Wishlist</span></div></div>
            </section>

            <section className="libris-library-collection">
              <div className="libris-library-tabs" role="tablist" aria-label="Library views">
                {TABS.map(({ id, label, icon: Icon }) => (
                  <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => changeTab(id)} className={`libris-library-tab ${tab === id ? "is-active" : ""}`}>
                    <Icon size={15} /><span>{label}</span>
                    {id === "saved" && <span className="libris-library-tab-count">{wishlist.length}</span>}
                  </button>
                ))}
              </div>
              <div className="libris-library-section-heading">
                <div><p className="libris-library-eyebrow">{currentTabLabel.toUpperCase()}</p><h2>{tab === "all" ? "Your reading shelf" : tab === "reading" ? "Pick up where you left off" : tab === "completed" ? "Books you have finished" : tab === "saved" ? "Saved for another day" : tab === "borrowing" ? "Borrowing activity" : "Your reading history"}</h2></div>
                <button type="button" className="libris-library-refresh" onClick={loadData}><RotateCcw size={14} /> Refresh</button>
              </div>

              {loading ? (
                <div className="libris-library-state"><Loader2 className="animate-spin" size={26} /><span>Loading your library...</span></div>
              ) : error ? (
                <div className="libris-library-error"><p>{error}</p><button type="button" onClick={loadData}>Try again</button></div>
              ) : (
                <div className="libris-library-content">{content[tab] || renderAllBooks()}</div>
              )}
            </section>
          </div>

          <aside className="libris-library-rail">
            <section className="libris-library-rail-panel">
              <div className="libris-library-rail-heading"><h2>Reading Goals</h2><button type="button" onClick={() => navigate("/journey")}>View all <ArrowRight size={13} /></button></div>
              <div className="libris-library-goal-overview">
                <div className="libris-library-donut" style={{ "--goal-progress": `${completionPercent}%` }}><strong>{completionPercent}%</strong><span>Completed</span></div>
                <div className="libris-library-goal-stats">
                  <div><BookOpen size={19} /><span><strong>{totalBooks}</strong><small>Books saved</small></span></div>
                  <div><Clock3 size={19} /><span><strong>{readingProgress.reduce((sum, item) => sum + (Number(item.timeSpentSeconds) || 0), 0) > 0 ? formatReadingTime(readingProgress.reduce((sum, item) => sum + (Number(item.timeSpentSeconds) || 0), 0)) : "—"}</strong><small>Time spent</small></span></div>
                  <div><Flame size={19} /><span><strong>{readingProgress.length ? "In progress" : "Start today"}</strong><small>Reading streak</small></span></div>
                </div>
              </div>
              <blockquote className="libris-library-quote"><span>“</span><p>A reader lives a thousand lives before he dies.</p><small>— George R. R. Martin</small></blockquote>
            </section>

            <section className="libris-library-rail-panel">
              <div className="libris-library-rail-heading"><h2>Recently Added</h2><button type="button" onClick={() => changeTab("all")}>View all <ArrowRight size={13} /></button></div>
              <div className="libris-library-recent-list">
                {libraryItems.slice(-3).reverse().length ? libraryItems.slice(-3).reverse().map((book, index) => (
                  <button type="button" key={`${book._id || book.externalId || book.title}-recent-${index}`} className="libris-library-recent" onClick={() => book.libraryKind === "saved" ? openSaved(book) : continueReading(book)}>
                    <span className="libris-library-recent-cover"><Cover book={book} /></span>
                    <span className="libris-library-recent-copy"><strong>{book.title || "Untitled resource"}</strong><small>{book.author || "Unknown author"}</small><em>{book.libraryKind === "saved" ? "Wishlist" : book.libraryKind === "completed" ? "Completed" : "Currently reading"}</em></span>
                  </button>
                )) : <p className="libris-library-muted libris-library-rail-empty">Your recently added books will appear here.</p>}
              </div>
            </section>

            <section className="libris-library-explore-card">
              <span className="libris-library-explore-icon"><Sparkles size={22} /></span>
              <h2>Explore More Books</h2>
              <p>Discover new worlds, new genres and your next favourite read.</p>
              <button type="button" onClick={() => navigate("/explore")}>Explore Library <ArrowRight size={14} /></button>
            </section>

            <section className="libris-library-streak-card">
              <Flame size={24} />
              <div><strong>Your Reading Streak</strong><p>{readingProgress.length ? "Keep your momentum going!" : "Start a book today to build your streak."}</p></div>
              <Target size={19} />
            </section>
          </aside>
        </main>
      </div>
    </div>
  );

}

function SlidersHorizontalIcon() {
  return <span className="libris-library-filter-icon" aria-hidden="true">☷</span>;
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

export default MyLibrary;