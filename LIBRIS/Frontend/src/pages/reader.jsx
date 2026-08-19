import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, BookOpen, ChevronLeft, ChevronRight, LoaderCircle, ShieldCheck } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import Navbar from "../components/Navbar";

const API = "http://localhost:5000";
const WORDS_PER_PAGE = 850;

const splitIntoPages = (content) => {
  const paragraphs = String(content || "")
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  const pages = [];
  let current = [];
  let words = 0;

  for (const paragraph of paragraphs) {
    const paragraphWords = paragraph.split(/\s+/).length;
    if (current.length && words + paragraphWords > WORDS_PER_PAGE) {
      pages.push(current.join("\n\n"));
      current = [];
      words = 0;
    }
    current.push(paragraph);
    words += paragraphWords;
  }

  if (current.length) pages.push(current.join("\n\n"));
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
  const username = localStorage.getItem("username") || "User";

  useEffect(() => {
    const load = async () => {
      const token = localStorage.getItem("token");
      try {
        const response = await axios.get(`${API}/api/reading/${id}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          timeout: 20000,
        });
        setBook(response.data?.book || null);
        setPages(splitIntoPages(response.data?.content || ""));
        setSource(response.data?.source || "LIBRIS");
        setSourceUrl(response.data?.sourceUrl || "");
        setLicenseNotice(response.data?.licenseNotice || "");
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "This book is not currently available for online reading on LIBRIS."
        );
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const progress = useMemo(() => {
    if (!pages.length) return 0;
    return Math.round(((page + 1) / pages.length) * 100);
  }, [page, pages.length]);

  return (
    <div className="min-h-screen bg-[#f7f4ee] text-gray-900">
      <Navbar username={username} />
      <header className="sticky top-0 z-20 border-b border-black/5 bg-[#f7f4ee]/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-4">
          <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-semibold hover:border-purple-300 hover:text-purple-700"><ArrowLeft className="h-4 w-4" /> Back</button>
          {book && (
            <div className="min-w-0 text-center">
              <p className="truncate text-sm font-bold">{book.title}</p>
              <p className="truncate text-xs text-gray-500">{book.author}</p>
            </div>
          )}
          <div className="text-sm font-semibold text-purple-700">{pages.length ? `${progress}%` : ""}</div>
        </div>
        {pages.length > 0 && <div className="h-1 bg-black/5"><div className="h-full bg-gradient-to-r from-purple-600 to-pink-500 transition-all" style={{ width: `${progress}%` }} /></div>}
      </header>

      <main className="mx-auto max-w-4xl px-5 py-10 md:py-16">
        {loading ? (
          <div className="flex min-h-[60vh] flex-col items-center justify-center text-gray-500"><LoaderCircle className="h-10 w-10 animate-spin text-purple-600" /><p className="mt-4">Preparing your LIBRIS reading experience...</p></div>
        ) : error ? (
          <div className="flex min-h-[60vh] items-center justify-center"><div className="max-w-xl rounded-3xl border border-purple-100 bg-white p-10 text-center shadow-xl"><div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-purple-100"><BookOpen className="h-8 w-8 text-purple-600" /></div><h1 className="mt-6 text-2xl font-black">Book not available</h1><p className="mt-3 leading-relaxed text-gray-500">{error}</p><button onClick={() => navigate(-1)} className="mt-7 rounded-full bg-gradient-to-r from-purple-600 to-pink-600 px-6 py-3 font-semibold text-white">Return to search</button></div></div>
        ) : (
          <article className="rounded-[2rem] border border-black/5 bg-[#fffdf8] px-6 py-10 shadow-[0_20px_70px_rgba(70,50,20,0.08)] md:px-16 md:py-14">
            <div className="mb-10 border-b border-black/10 pb-8 text-center">
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-purple-600">Reading on LIBRIS</p>
              <h1 className="mt-3 text-3xl font-black md:text-5xl">{book?.title}</h1>
              <p className="mt-3 text-lg text-gray-500">{book?.author}</p>
              <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700"><ShieldCheck className="h-4 w-4" /> Verified full text · {source}</div>
            </div>

            <div className="whitespace-pre-wrap font-serif text-[18px] leading-[1.9] text-gray-800 md:text-[19px]">{pages[page]}</div>

            {licenseNotice && (
              <div className="mt-12 rounded-2xl border border-purple-100 bg-purple-50/60 p-5 text-sm leading-relaxed text-gray-600">
                <p className="font-bold text-gray-800">Source and license</p>
                <p className="mt-2">{licenseNotice}</p>
                {sourceUrl && <a href={sourceUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block font-semibold text-purple-700 hover:underline">View the source record</a>}
              </div>
            )}

            <div className="mt-12 flex items-center justify-between border-t border-black/10 pt-6">
              <button disabled={page === 0} onClick={() => setPage((value) => Math.max(0, value - 1))} className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-5 py-3 font-semibold disabled:cursor-not-allowed disabled:opacity-40"><ChevronLeft className="h-5 w-5" /> Previous</button>
              <span className="text-sm font-semibold text-gray-500">Page {page + 1} of {pages.length}</span>
              <button disabled={page >= pages.length - 1} onClick={() => setPage((value) => Math.min(pages.length - 1, value + 1))} className="inline-flex items-center gap-2 rounded-full bg-gray-900 px-5 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40">Next <ChevronRight className="h-5 w-5" /></button>
            </div>
          </article>
        )}
      </main>
    </div>
  );
}
