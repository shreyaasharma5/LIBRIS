import React, { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { ArrowLeft, BookOpen, CheckCircle2, Loader2, MessageCircle, Sparkles, Wand2 } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import DashboardShell from "../components/DashboardShell";

const API = import.meta.env.VITE_API_URL || "http://localhost:5001";
const PAGE_SIZE = 2600;

const splitPages = (content) => {
  const text = String(content || "").trim();
  if (!text) return [];
  const pages = [];
  let start = 0;
  while (start < text.length) {
    let end = Math.min(text.length, start + PAGE_SIZE);
    if (end < text.length) {
      const boundary = text.lastIndexOf("\n\n", end);
      if (boundary > start + 1400) end = boundary;
    }
    pages.push(text.slice(start, end).trim());
    start = end;
  }
  return pages;
};

function SmartReading() {
  const { id } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const username = localStorage.getItem("username") || "Reader";
  const headers = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token]);

  const [book, setBook] = useState(null);
  const [pages, setPages] = useState([]);
  const [page, setPage] = useState(0);
  const [savedProgress, setSavedProgress] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [assistantLoading, setAssistantLoading] = useState(false);
  const [assistantMode, setAssistantMode] = useState("explain");
  const sessionSecondsRef = useRef(0);
  const lastHeartbeatRef = useRef(Date.now());
  const latestPageRef = useRef(0);
  const latestProgressRef = useRef(0);

  const currentProgress = pages.length ? Math.round(((page + 1) / pages.length) * 100) : 0;
  latestPageRef.current = page;
  latestProgressRef.current = currentProgress;

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        setLoading(true);
        setError("");
        const [contentResponse, progressResponse] = await Promise.all([
          axios.get(`${API}/api/reading/${encodeURIComponent(id)}`, { headers, timeout: 30000 }),
          axios.get(`${API}/api/smart-reading/progress/${encodeURIComponent(id)}`, { headers, timeout: 15000 }),
        ]);

        if (!mounted) return;
        const payload = contentResponse.data;
        if (!payload?.available) {
          throw new Error(payload?.message || "This book is not currently available for reading.");
        }

        if (payload?.externalOnly) {
          if (payload?.sourceUrl) {
            window.open(payload.sourceUrl, "_blank", "noopener,noreferrer");
          }
          setBook(payload.book || null);
          setPages([]);
          setError("This resource is hosted as an official external reading page. LIBRIS has opened the verified source in a new tab.");
          return;
        }

        if (!payload?.content) {
          throw new Error("No readable content was returned for this resource.");
        }

        const nextPages = splitPages(payload.content);
        const saved = Number(progressResponse.data?.progress?.progress || 0);
        const startPage = nextPages.length ? Math.min(nextPages.length - 1, Math.max(0, Math.round((saved / 100) * nextPages.length) - 1)) : 0;

        setBook(payload.book || { title: "LIBRIS Reading", author: "" });
        setPages(nextPages);
        setSavedProgress(saved);
        setPage(startPage);
      } catch (err) {
        if (!mounted) return;
        setError(err.response?.data?.message || err.message || "Could not load the reading experience.");
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, [id, headers]);

  useEffect(() => {
    if (!book || !pages.length) return;
    sessionSecondsRef.current = 0;
    lastHeartbeatRef.current = Date.now();
    const heartbeat = setInterval(() => {
      sessionSecondsRef.current += 30;
      lastHeartbeatRef.current = Date.now();
    }, 30000);
    return () => clearInterval(heartbeat);
  }, [book, pages.length]);

  useEffect(() => {
    if (!book || !pages.length) return;
    const timer = setTimeout(() => {
      axios.put(
        `${API}/api/smart-reading/progress/${encodeURIComponent(id)}`,
        {
          progress: currentProgress,
          position: page,
          totalUnits: pages.length,
          title: book.title,
          author: book.author,
          category: book.category || "",
          timeSpentSeconds: sessionSecondsRef.current,
        },
        { headers, timeout: 10000 }
      ).then(() => { setSavedProgress(currentProgress); sessionSecondsRef.current = 0; }).catch(() => {});
    }, 500);
    return () => clearTimeout(timer);
  }, [id, page, currentProgress, book, pages.length, headers]);

  useEffect(() => {
    return () => {
      const seconds = Math.floor(sessionSecondsRef.current);
      if (!seconds || !book || !pages.length) return;
      axios.put(
        `${API}/api/smart-reading/progress/${encodeURIComponent(id)}`,
        {
          progress: latestProgressRef.current,
          position: latestPageRef.current,
          totalUnits: pages.length,
          title: book.title,
          author: book.author,
          category: book.category || "",
          timeSpentSeconds: seconds,
        },
        { headers, timeout: 5000 }
      ).catch(() => {});
    };
  }, [id, book, pages.length, headers]);

  const ask = async (mode = assistantMode, presetQuestion = null) => {
    const prompt = String(presetQuestion ?? question).trim();
    if (!prompt || !pages[page]) return;

    try {
      setAssistantLoading(true);
      setAnswer("");
      const response = await axios.post(
        `${API}/api/smart-reading/ask`,
        {
          bookId: id,
          title: book?.title,
          question: prompt,
          context: pages[page],
          mode,
        },
        { headers, timeout: 45000 }
      );
      setAnswer(response.data?.answer || "LIBRIS could not generate an answer.");
      setQuestion(prompt);
    } catch (err) {
      setAnswer(err.response?.data?.message || err.message || "The reading assistant is temporarily unavailable.");
    } finally {
      setAssistantLoading(false);
    }
  };

  const finishBook = () => {
    if (!pages.length) return;
    setPage(pages.length - 1);
  };

  return (
    <DashboardShell context="SMART READING" active="/journey" className="libris-reader-shell">
      <main className="libris-reader-content mx-auto w-full px-4 py-6 md:px-8">
        <button onClick={() => navigate(-1)} className="mb-5 flex items-center gap-2 text-sm text-slate-300 hover:text-white">
          <ArrowLeft size={17} /> Back
        </button>

        {loading && (
          <div className="flex min-h-[60vh] items-center justify-center">
            <Loader2 className="animate-spin" size={32} />
          </div>
        )}

        {!loading && error && (
          <div className="mx-auto max-w-2xl rounded-3xl border border-white/10 bg-white/5 p-8 text-center">
            <BookOpen className="mx-auto mb-4" size={36} />
            <h1 className="text-2xl font-semibold">Smart Reading is unavailable</h1>
            <p className="mt-3 text-slate-300">{error}</p>
            <button onClick={() => navigate(`/reader/${id}`)} className="mt-6 rounded-xl bg-white px-5 py-3 font-semibold text-slate-950">
              Open standard reader
            </button>
          </div>
        )}

        {!loading && !error && book && pages.length > 0 && (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
            <section className="overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04] shadow-2xl">
              <div className="border-b border-white/10 bg-white/[0.03] px-5 py-5 md:px-8">
                <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                  <div>
                    <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs text-cyan-200">
                      <CheckCircle2 size={13} /> Verified reading source
                    </div>
                    <h1 className="text-3xl font-semibold tracking-tight">{book.title}</h1>
                    <p className="mt-1 text-slate-400">{book.author || "Unknown author"}</p>
                  </div>
                  <div className="text-sm text-slate-400">{currentProgress}% complete</div>
                </div>
                <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-violet-400 transition-all" style={{ width: `${currentProgress}%` }} />
                </div>
                {savedProgress > 0 && savedProgress < 100 && (
                  <p className="mt-2 text-xs text-slate-500">Progress is saved automatically.</p>
                )}
              </div>

              <article className="min-h-[620px] whitespace-pre-wrap px-6 py-10 font-serif text-[18px] leading-8 text-slate-200 md:px-14 md:text-[20px]">
                {pages[page]}
              </article>

              <div className="flex items-center justify-between border-t border-white/10 bg-black/10 px-5 py-4">
                <button disabled={page === 0} onClick={() => setPage((value) => Math.max(0, value - 1))} className="rounded-xl border border-white/10 px-4 py-2 text-sm disabled:opacity-30">Previous</button>
                <span className="text-sm text-slate-400">Section {page + 1} of {pages.length}</span>
                <button disabled={page === pages.length - 1} onClick={() => setPage((value) => Math.min(pages.length - 1, value + 1))} className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-30">Next</button>
              </div>
            </section>

            <aside className="h-fit rounded-3xl border border-violet-300/20 bg-gradient-to-b from-violet-500/10 to-white/[0.03] p-5 lg:sticky lg:top-5">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-violet-400/15 p-3"><Sparkles size={20} /></div>
                <div>
                  <h2 className="font-semibold">Ask LIBRIS</h2>
                  <p className="text-xs text-slate-400">Contextual Smart Reading Assistant</p>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-2">
                {["explain", "simplify", "vocabulary", "summary"].map((mode) => (
                  <button key={mode} onClick={() => setAssistantMode(mode)} className={`rounded-xl border px-3 py-2 text-xs capitalize ${assistantMode === mode ? "border-violet-300/50 bg-violet-300/15 text-white" : "border-white/10 text-slate-400"}`}>
                    {mode}
                  </button>
                ))}
              </div>

              <div className="mt-4 rounded-2xl border border-white/10 bg-black/20 p-3">
                <textarea value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask about what you're reading..." className="min-h-28 w-full resize-none bg-transparent text-sm text-white outline-none placeholder:text-slate-500" />
                <button onClick={() => ask()} disabled={assistantLoading || !question.trim()} className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 px-4 py-3 text-sm font-semibold disabled:opacity-40">
                  {assistantLoading ? <Loader2 className="animate-spin" size={16} /> : <MessageCircle size={16} />} Ask LIBRIS
                </button>
              </div>

              <div className="mt-4 grid gap-2">
                <button onClick={() => ask("explain", "Explain the main idea of this section in simple words.")} className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-left text-xs text-slate-300 hover:bg-white/5"><Wand2 size={14} /> Explain this section</button>
                <button onClick={() => ask("summary", "Summarize this section in a few clear points.")} className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-left text-xs text-slate-300 hover:bg-white/5"><Sparkles size={14} /> Summarize this section</button>
                <button onClick={() => ask("simplify", "Rewrite the important idea from this section in very simple language.")} className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-left text-xs text-slate-300 hover:bg-white/5"><BookOpen size={14} /> Simplify this section</button>
              </div>

              {answer && (
                <div className="mt-5 rounded-2xl border border-cyan-300/15 bg-cyan-300/5 p-4">
                  <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-cyan-200">LIBRIS response</div>
                  <p className="whitespace-pre-wrap text-sm leading-6 text-slate-200">{answer}</p>
                </div>
              )}

              <button onClick={finishBook} className="mt-5 w-full rounded-xl border border-white/10 px-4 py-2 text-xs text-slate-400 hover:bg-white/5">Jump to final section</button>
            </aside>
          </div>
        )}
      </main>
    </DashboardShell>
  );
}

export default SmartReading;
