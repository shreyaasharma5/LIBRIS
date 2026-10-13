import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  LoaderCircle,
  X,
  ShieldCheck,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import Navbar from "../components/Navbar";

const API = "http://localhost:5001";
const WORDS_PER_PAGE = 850;
const TIMER_UPDATE_MS = 1000;

const splitIntoPages = (content) => {
  const paragraphs = String(content || "")
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  const pages = [];
  let current = [];
  let words = 0;

  for (const paragraph of paragraphs) {
    const paragraphWords =
      paragraph.split(/\s+/).length;

    if (
      current.length &&
      words + paragraphWords > WORDS_PER_PAGE
    ) {
      pages.push(current.join("\n\n"));
      current = [];
      words = 0;
    }

    current.push(paragraph);
    words += paragraphWords;
  }

  if (current.length) {
    pages.push(current.join("\n\n"));
  }

  return pages;
};

export default function Reader() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [book, setBook] = useState(null);
  const [pages, setPages] = useState([]);
  const [page, setPage] = useState(0);
  const [source, setSource] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [licenseNotice, setLicenseNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [exitSaving, setExitSaving] = useState(false);

  // ------------------------------------------------------------
  // READING-PROGRESS REFS
  // ------------------------------------------------------------

  const pageRef = useRef(0);
  const pagesRef = useRef([]);
  const bookRef = useRef(null);

  // The session timer is kept locally and increases once per second.
  // It is persisted only when the reader session ends.
  const sessionSecondsRef = useRef(0);
  const savingProgressRef = useRef(false);
  const sessionStoppedRef = useRef(false);

  const [readingTimerSeconds, setReadingTimerSeconds] =
    useState(0);

  const hasLoadedBookRef = useRef(false);
  const hasSavedProgressRef = useRef(false);

  const username =
    localStorage.getItem("username") || "User";

  // ------------------------------------------------------------
  // LOAD BOOK
  // ------------------------------------------------------------

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      const token =
        localStorage.getItem("token");

      try {
        const response =
          await axios.get(
            `${API}/api/reading/${id}`,
            {
              headers: token
                ? {
                    Authorization: `Bearer ${token}`,
                  }
                : {},
              timeout: 20000,
            }
          );

        if (cancelled) {
          return;
        }

        const data =
          response.data || {};

        const loadedBook =
          data.book || null;

        const externalOnly =
          Boolean(data.externalOnly);

        const externalSourceUrl =
          String(
            data.sourceUrl ||
              loadedBook?.readUrl ||
              ""
          ).trim();

        // --------------------------------------------------------
        // EXTERNAL-ONLY RESOURCE
        // --------------------------------------------------------

        if (
          externalOnly &&
          externalSourceUrl
        ) {
          window.location.assign(
            externalSourceUrl
          );

          return;
        }

        // --------------------------------------------------------
        // OPENSTAX SAFETY FALLBACK
        // --------------------------------------------------------

        const sourceValue =
          String(
            data.source ||
              loadedBook?.source ||
              ""
          ).toLowerCase();

        const isOpenStax =
          sourceValue.includes(
            "openstax"
          );

        if (
          isOpenStax &&
          externalSourceUrl
        ) {
          window.location.assign(
            externalSourceUrl
          );

          return;
        }

        // --------------------------------------------------------
        // INTERNAL LIBRIS READER
        // --------------------------------------------------------

        const content =
          String(
            data.content || ""
          );

        const internalPages =
          splitIntoPages(content);

        setBook(loadedBook);
        setPages(internalPages);
        setSource(
          data.source || "LIBRIS"
        );
        setSourceUrl(
          data.sourceUrl || ""
        );
        setLicenseNotice(
          data.licenseNotice || ""
        );

        bookRef.current =
          loadedBook;

        pagesRef.current =
          internalPages;

        pageRef.current = 0;

        // --------------------------------------------------------
        // NO INTERNAL CONTENT
        // --------------------------------------------------------

        if (
          internalPages.length === 0
        ) {
          setError(
            "This resource is available from its verified source, but LIBRIS does not have internal reader content for it."
          );

          return;
        }

        hasLoadedBookRef.current =
          true;

        // --------------------------------------------------------
        // RESTORE PREVIOUS READING POSITION
        // --------------------------------------------------------

        try {
          const progressResponse =
            await axios.get(
              `${API}/api/smart-reading/progress/${encodeURIComponent(
                id
              )}`,
              {
                headers: token
                  ? {
                      Authorization: `Bearer ${token}`,
                    }
                  : {},
                timeout: 10000,
              }
            );

          if (cancelled) {
            return;
          }

          const savedProgress =
            progressResponse.data?.progress ||
            progressResponse.data?.data ||
            progressResponse.data;

          const savedPosition =
            Number(
              savedProgress?.position
            );

          if (
            Number.isFinite(
              savedPosition
            ) &&
            savedPosition >= 0 &&
            savedPosition <
              internalPages.length
          ) {
            pageRef.current =
              savedPosition;

            setPage(
              savedPosition
            );
          }
        } catch (progressError) {
          // A missing progress record is normal for a first read.
          // The reader itself should continue working.
          console.warn(
            "Could not restore reading progress:",
            progressError?.response?.data
              ?.message ||
              progressError?.message ||
              progressError
          );
        }

        // --------------------------------------------------------
        // START READING SESSION
        // --------------------------------------------------------
        //
        // The timer begins only after the readable resource and
        // previous position have finished loading. This means the
        // time spent waiting for the API is not counted as reading.
        // --------------------------------------------------------

        sessionStoppedRef.current = false;
        sessionSecondsRef.current = 0;
        setReadingTimerSeconds(0);
      } catch (err) {
        if (cancelled) {
          return;
        }

        setError(
          err.response?.data?.message ||
            "This book is not currently available for online reading on LIBRIS."
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [id]);

  // ------------------------------------------------------------
  // AUTO-SCROLL WHEN PAGE CHANGES
  // ------------------------------------------------------------

  useEffect(() => {
    if (
      !loading &&
      pages.length > 0
    ) {
      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    }
  }, [
    page,
    loading,
    pages.length,
  ]);

  // ------------------------------------------------------------
  // KEEP PAGE REF SYNCHRONIZED
  // ------------------------------------------------------------

  useEffect(() => {
    pageRef.current = page;
  }, [page]);

  // ------------------------------------------------------------
  // READING SESSION TIMER + PERSISTENCE
  // ------------------------------------------------------------

  const getSessionElapsedSeconds = () => {
    if (
      !hasLoadedBookRef.current ||
      sessionStoppedRef.current
    ) {
      return 0;
    }

    return Math.max(
      0,
      Math.floor(Number(sessionSecondsRef.current) || 0)
    );
  };

  const buildProgressPayload = (timeSpentSeconds) => {
    const totalUnits = pagesRef.current.length;
    const currentPage = Math.max(
      0,
      Math.min(
        Number(pageRef.current) || 0,
        Math.max(0, totalUnits - 1)
      )
    );

    const progress = totalUnits
      ? Math.round(((currentPage + 1) / totalUnits) * 100)
      : 0;

    return {
      progress,
      position: currentPage,
      totalUnits,
      title: bookRef.current?.title || "",
      author: bookRef.current?.author || "",
      category: bookRef.current?.category || "",
      status: progress >= 100 ? "finished" : "currently-reading",
      timeSpentSeconds: Math.max(
        0,
        Math.floor(Number(timeSpentSeconds) || 0)
      ),
      sessionTimeSeconds: Math.max(
        0,
        Math.floor(Number(timeSpentSeconds) || 0)
      ),
    };
  };

  const saveReadingProgress = async ({
    includeSessionTime = false,
    sessionSecondsOverride = null,
  } = {}) => {
    if (
      !hasLoadedBookRef.current ||
      !bookRef.current ||
      !pagesRef.current.length ||
      (sessionStoppedRef.current && !includeSessionTime)
    ) {
      return false;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      return false;
    }

    if (savingProgressRef.current) {
      return false;
    }

    const sessionSeconds = includeSessionTime
      ? Math.max(
          0,
          Math.floor(
            Number(
              sessionSecondsOverride ??
                getSessionElapsedSeconds()
            ) || 0
          )
        )
      : 0;

    const payload = buildProgressPayload(sessionSeconds);

    savingProgressRef.current = true;

    try {
      await axios.put(
        `${API}/api/smart-reading/progress/${encodeURIComponent(id)}`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          timeout: 10000,
        }
      );

      if (includeSessionTime) {
        sessionSecondsRef.current = 0;
      }

      hasSavedProgressRef.current = true;
      return true;
    } catch (err) {
      console.warn(
        "Could not save reading progress:",
        err.response?.data?.message || err.message || err
      );
      return false;
    } finally {
      savingProgressRef.current = false;
    }
  };

  // ------------------------------------------------------------
  // LIVE READING TIMER
  // ------------------------------------------------------------
  //
  // The timer is intentionally local to this reading session.
  // It continues through every Next/Previous click.
  // Nothing resets it until the user actually exits the reader.
  //
  // We no longer checkpoint reading time every 30 seconds. The exact
  // session duration is sent once when the user confirms Exit.
  // ------------------------------------------------------------

  useEffect(() => {
    if (
      loading ||
      !pages.length ||
      !hasLoadedBookRef.current
    ) {
      return undefined;
    }

    const updateTimer = () => {
      if (sessionStoppedRef.current) {
        return;
      }

      sessionSecondsRef.current += 1;
      setReadingTimerSeconds(
        sessionSecondsRef.current
      );
    };

    const timer = setInterval(
      updateTimer,
      TIMER_UPDATE_MS
    );

    return () => {
      clearInterval(timer);
    };
  }, [loading, pages.length, id]);

  // ------------------------------------------------------------
  // FINAL SESSION SAVE
  // ------------------------------------------------------------

  const stopReadingSession = async () => {
    if (
      sessionStoppedRef.current ||
      !hasLoadedBookRef.current
    ) {
      return false;
    }

    while (savingProgressRef.current) {
      await new Promise((resolve) => setTimeout(resolve, 25));
    }

    const secondsToSave = getSessionElapsedSeconds();

    sessionStoppedRef.current = true;

    if (secondsToSave <= 0) {
      return true;
    }

    const saved = await saveReadingProgress({
      includeSessionTime: true,
      sessionSecondsOverride: secondsToSave,
    });

    if (saved) {
      setReadingTimerSeconds(secondsToSave);
    } else {
      sessionStoppedRef.current = false;
    }

    return saved;
  };

  const handleExitClick = () => {
    if (exitSaving || sessionStoppedRef.current) {
      return;
    }

    setShowExitConfirm(true);
  };

  const handleConfirmExit = async () => {
    if (exitSaving) {
      return;
    }

    setExitSaving(true);

    const saved = await stopReadingSession();

    setExitSaving(false);

    if (saved) {
      setShowExitConfirm(false);
      navigate(-1);
    }
  };

  const handleCancelExit = () => {
    if (exitSaving) {
      return;
    }

    setShowExitConfirm(false);
  };

  // ------------------------------------------------------------
  // BROWSER EXIT / REFRESH
  // ------------------------------------------------------------

  useEffect(() => {
    const handleBeforeUnload = () => {
      if (
        sessionStoppedRef.current ||
        !hasLoadedBookRef.current ||
        !bookRef.current ||
        !pagesRef.current.length
      ) {
        return;
      }

      const elapsedSeconds =
        getSessionElapsedSeconds();

      if (elapsedSeconds <= 0) {
        return;
      }

      sessionStoppedRef.current = true;

      const token = localStorage.getItem("token");

      if (!token) {
        return;
      }

      const payload = buildProgressPayload(
        elapsedSeconds
      );

      try {
        fetch(
          `${API}/api/smart-reading/progress/${encodeURIComponent(id)}`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(payload),
            keepalive: true,
          }
        );
      } catch (err) {
        console.warn(
          "Could not save reading session on browser exit:",
          err
        );
      }
    };

    window.addEventListener(
      "beforeunload",
      handleBeforeUnload
    );

    return () => {
      window.removeEventListener(
        "beforeunload",
        handleBeforeUnload
      );
    };
  }, [id]);

  // ------------------------------------------------------------
  // SAVE BEFORE ROUTE CHANGE / COMPONENT UNMOUNT
  // ------------------------------------------------------------
  //
  // React Router cleanup cannot await an async request. Therefore
  // the explicit Back button uses stopReadingSession() and awaits
  // it before navigating. The keepalive fallback below protects
  // navigation caused by another in-app link.
  // ------------------------------------------------------------

  useEffect(() => {
    return () => {
      if (
        sessionStoppedRef.current ||
        !hasLoadedBookRef.current ||
        !bookRef.current ||
        !pagesRef.current.length
      ) {
        return;
      }

      const elapsedSeconds =
        getSessionElapsedSeconds();

      if (elapsedSeconds <= 0) {
        return;
      }

      sessionStoppedRef.current = true;

      const token = localStorage.getItem("token");

      if (!token) {
        return;
      }

      const payload = buildProgressPayload(
        elapsedSeconds
      );

      try {
        fetch(
          `${API}/api/smart-reading/progress/${encodeURIComponent(id)}`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(payload),
            keepalive: true,
          }
        );
      } catch (err) {
        console.warn(
          "Could not save reading session during route change:",
          err
        );
      }
    };
  }, [id]);

  // ------------------------------------------------------------
  // SAVE PROGRESS WHEN PAGE CHANGES
  // ------------------------------------------------------------

  useEffect(() => {
    if (
      !hasLoadedBookRef.current ||
      !pages.length ||
      sessionStoppedRef.current ||
      page === 0
    ) {
      return;
    }

    // Page navigation saves position only. It NEVER changes the
    // local session timer and NEVER writes reading time to the DB.
    void saveReadingProgress({
      includeSessionTime: false,
    });
  }, [page]);

  // ------------------------------------------------------------
  // PROGRESS
  // ------------------------------------------------------------

  const progress = useMemo(() => {
    if (!pages.length) {
      return 0;
    }

    return Math.round(
      ((page + 1) /
        pages.length) *
        100
    );
  }, [
    page,
    pages.length,
  ]);

  // ------------------------------------------------------------
  // PAGE NAVIGATION
  // ------------------------------------------------------------

  const goToNextPage = () => {
    if (
      page >=
      pages.length - 1
    ) {
      return;
    }

    setPage(
      (value) =>
        Math.min(
          pages.length - 1,
          value + 1
        )
    );
  };

  const goToPreviousPage = () => {
    if (page <= 0) {
      return;
    }

    setPage(
      (value) =>
        Math.max(
          0,
          value - 1
        )
    );
  };

  const formatTimer = (seconds) => {
    const safeSeconds = Math.max(
      0,
      Math.floor(Number(seconds) || 0)
    );

    const minutes = Math.floor(safeSeconds / 60);
    const remainingSeconds = safeSeconds % 60;

    if (minutes > 0) {
      return `${minutes}m ${remainingSeconds}s`;
    }

    return `${remainingSeconds}s`;
  };

  return (
    <div className="min-h-screen bg-[#f7f4ee] text-gray-900">
      <Navbar username={username} />

      <header className="sticky top-0 z-20 border-b border-black/5 bg-[#f7f4ee]/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-4">
          <button
            onClick={handleExitClick}
            disabled={exitSaving}
            className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-semibold hover:border-purple-300 hover:text-purple-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <ArrowLeft className="h-4 w-4" />
            Exit
          </button>

          {book && (
            <div className="min-w-0 text-center">
              <p className="truncate text-sm font-bold">
                {book.title}
              </p>

              <p className="truncate text-xs text-gray-500">
                {book.author}
              </p>
            </div>
          )}

          <div className="flex items-center gap-3 text-sm font-semibold">
            {pages.length > 0 && (
              <span className="rounded-full bg-white px-3 py-1.5 font-mono text-xs font-semibold text-gray-700 shadow-sm">
                Reading {formatTimer(
                  readingTimerSeconds
                )}
              </span>
            )}

            <div className="text-sm font-semibold text-purple-700">
              {pages.length
                ? `${progress}%`
                : ""}
            </div>
          </div>
        </div>

        {pages.length > 0 && (
          <div className="h-1 bg-black/5">
            <div
              className="h-full bg-gradient-to-r from-purple-600 to-pink-500 transition-all"
              style={{
                width: `${progress}%`,
              }}
            />
          </div>
        )}
      </header>

      <main className="mx-auto max-w-4xl px-5 py-10 md:py-16">
        {loading ? (
          <div className="flex min-h-[60vh] flex-col items-center justify-center text-gray-500">
            <LoaderCircle className="h-10 w-10 animate-spin text-purple-600" />

            <p className="mt-4">
              Preparing your LIBRIS reading experience...
            </p>
          </div>
        ) : error ? (
          <div className="flex min-h-[60vh] items-center justify-center">
            <div className="max-w-xl rounded-3xl border border-purple-100 bg-white p-10 text-center shadow-xl">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-purple-100">
                <BookOpen className="h-8 w-8 text-purple-600" />
              </div>

              <h1 className="mt-6 text-2xl font-black">
                Book not available in LIBRIS reader
              </h1>

              <p className="mt-3 leading-relaxed text-gray-500">
                {error}
              </p>

              {sourceUrl && (
                <a
                  href={sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-7 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-purple-600 to-pink-600 px-6 py-3 font-semibold text-white"
                >
                  Open verified source
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}

              <button
                onClick={() =>
                  navigate(-1)
                }
                className="mt-4 block w-full rounded-full border border-gray-200 bg-white px-6 py-3 font-semibold text-gray-700 hover:border-purple-300 hover:text-purple-700"
              >
                Return to search
              </button>
            </div>
          </div>
        ) : (
          <article className="rounded-[2rem] border border-black/5 bg-[#fffdf8] px-6 py-10 shadow-[0_20px_70px_rgba(70,50,20,0.08)] md:px-16 md:py-14">
            <div className="mb-10 border-b border-black/10 pb-8 text-center">
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-purple-600">
                Reading on LIBRIS
              </p>

              <h1 className="mt-3 text-3xl font-black md:text-5xl">
                {book?.title}
              </h1>

              <p className="mt-3 text-lg text-gray-500">
                {book?.author}
              </p>

              <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
                <ShieldCheck className="h-4 w-4" />
                Verified full text ·{" "}
                {source}
              </div>
            </div>

            <div className="whitespace-pre-wrap font-serif text-[18px] leading-[1.9] text-gray-800 md:text-[19px]">
              {pages[page]}
            </div>

            {licenseNotice && (
              <div className="mt-12 rounded-2xl border border-purple-100 bg-purple-50/60 p-5 text-sm leading-relaxed text-gray-600">
                <p className="font-bold text-gray-800">
                  Source and license
                </p>

                <p className="mt-2">
                  {licenseNotice}
                </p>

                {sourceUrl && (
                  <a
                    href={sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-block font-semibold text-purple-700 hover:underline"
                  >
                    View the source record
                  </a>
                )}
              </div>
            )}

            <div className="mt-12 flex items-center justify-between border-t border-black/10 pt-6">
              <button
                disabled={page === 0}
                onClick={
                  goToPreviousPage
                }
                className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-5 py-3 font-semibold disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-5 w-5" />
                Previous
              </button>

              <span className="text-sm font-semibold text-gray-500">
                Page {page + 1} of{" "}
                {pages.length}
              </span>

              <button
                disabled={
                  page >=
                  pages.length - 1
                }
                onClick={goToNextPage}
                className="inline-flex items-center gap-2 rounded-full bg-gray-900 px-5 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </article>
        )}
      </main>

      {showExitConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-5 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="exit-reader-title"
        >
          <div className="w-full max-w-md rounded-3xl border border-black/5 bg-white p-7 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-purple-600">
                  Exit reading
                </p>
                <h2
                  id="exit-reader-title"
                  className="mt-2 text-2xl font-black text-gray-900"
                >
                  Are you sure you want to exit?
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-gray-500">
                  Your current reading time will be saved before you leave this book.
                </p>
              </div>

              <button
                type="button"
                onClick={handleCancelExit}
                disabled={exitSaving}
                aria-label="Close exit dialog"
                className="rounded-full p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-6 rounded-2xl bg-gray-50 px-4 py-3 text-sm">
              <span className="font-semibold text-gray-500">Current reading time</span>
              <span className="ml-2 font-black text-gray-900">
                {formatTimer(readingTimerSeconds)}
              </span>
            </div>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={handleCancelExit}
                disabled={exitSaving}
                className="flex-1 rounded-full border border-gray-200 bg-white px-5 py-3 font-semibold text-gray-700 hover:border-purple-300 hover:text-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                No, Continue Reading
              </button>

              <button
                type="button"
                onClick={handleConfirmExit}
                disabled={exitSaving}
                className="flex-1 rounded-full bg-gray-900 px-5 py-3 font-semibold text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {exitSaving ? "Saving..." : "Yes, Exit"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}