import React, { useEffect, useState } from "react";
import axios from "axios";
import { ArrowRight, BookOpen, Clock3, Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";

const API = import.meta.env.VITE_API_URL || "http://localhost:5001";

export default function SmartReadingHome() {
  const navigate = useNavigate();
  const username = localStorage.getItem("username") || "Reader";
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    axios
      .get(`${API}/api/smart-reading/progress`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        timeout: 15000,
      })
      .then((response) => setItems(response.data?.progress || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <Navbar username={username} />
      <main className="mx-auto max-w-6xl px-5 py-12 md:px-8">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-300/10 px-3 py-1.5 text-xs font-semibold text-violet-200">
            <Sparkles size={14} /> LIBRIS SMART READING
          </div>
          <h1 className="mt-5 text-4xl font-black tracking-tight md:text-6xl">
            Continue reading, with LIBRIS beside you.
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-400">
            Your reading progress, contextual assistance and learning experience are connected in one place.
          </p>
        </div>

        {loading ? (
          <div className="mt-12 rounded-3xl border border-white/10 bg-white/[0.04] p-8 text-slate-400">
            Loading your reading journey...
          </div>
        ) : items.length === 0 ? (
          <div className="mt-12 rounded-3xl border border-white/10 bg-white/[0.04] p-10 text-center">
            <BookOpen className="mx-auto h-10 w-10 text-violet-300" />
            <h2 className="mt-5 text-2xl font-bold">Nothing in progress yet</h2>
            <p className="mx-auto mt-2 max-w-lg text-slate-400">
              Open a readable resource and choose <strong>Read Online</strong> to start your Smart Reading journey.
            </p>
            <button
              onClick={() => navigate("/books")}
              className="mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 font-semibold text-slate-950"
            >
              Explore books <ArrowRight size={17} />
            </button>
          </div>
        ) : (
          <section className="mt-12">
            <div className="mb-5 flex items-end justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-300">Your reading</p>
                <h2 className="mt-1 text-2xl font-bold">Continue where you left off</h2>
              </div>
              <Clock3 className="text-slate-500" />
            </div>

            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => (
                <button
                  key={item._id || item.bookKey}
                  onClick={() => navigate(`/smart-reading/${encodeURIComponent(item.bookKey)}`)}
                  className="group rounded-3xl border border-white/10 bg-white/[0.04] p-6 text-left transition hover:-translate-y-1 hover:border-violet-300/30 hover:bg-white/[0.07]"
                >
                  <div className="flex items-center justify-between">
                    <div className="rounded-2xl bg-violet-300/10 p-3 text-violet-200">
                      <BookOpen size={20} />
                    </div>
                    <span className="text-sm font-bold text-violet-200">{Math.round(item.progress || 0)}%</span>
                  </div>
                  <h3 className="mt-6 line-clamp-2 text-xl font-bold">{item.title || "Untitled resource"}</h3>
                  <p className="mt-2 truncate text-sm text-slate-400">{item.author || "Unknown author"}</p>
                  <div className="mt-6 h-2 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-violet-400"
                      style={{ width: `${Math.min(100, Math.max(0, Number(item.progress || 0)))}%` }}
                    />
                  </div>
                  <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-white">
                    Continue reading <ArrowRight size={16} className="transition group-hover:translate-x-1" />
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
