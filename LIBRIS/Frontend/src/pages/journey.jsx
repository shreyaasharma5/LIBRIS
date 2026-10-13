import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { ArrowRight, BookOpen, CheckCircle2, Clock3, Flame, GraduationCap, Loader2, Sparkles, Target, TrendingUp } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";

const API = import.meta.env.VITE_API_URL || "http://localhost:5001";

const formatTime = (seconds = 0) => {
  const totalSeconds = Math.max(
    0,
    Math.floor(Number(seconds) || 0)
  );

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remainingSeconds = totalSeconds % 60;

  if (hours > 0) {
    return remainingSeconds > 0
      ? `${hours}h ${minutes}m ${remainingSeconds}s`
      : minutes > 0
      ? `${hours}h ${minutes}m`
      : `${hours}h`;
  }

  if (minutes > 0) {
    return remainingSeconds > 0
      ? `${minutes}m ${remainingSeconds}s`
      : `${minutes}m`;
  }

  return `${remainingSeconds}s`;
};

const shortDate = (value) => new Date(`${value}T00:00:00`).toLocaleDateString(undefined, { weekday: "short" }).slice(0, 3);

function StatCard({ icon: Icon, label, value, detail }) {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.05] p-5 shadow-xl">
      <div className="flex items-start justify-between gap-3">
        <div className="rounded-2xl bg-violet-300/10 p-3 text-violet-200"><Icon size={21} /></div>
        {detail && <span className="text-xs text-slate-500">{detail}</span>}
      </div>
      <div className="mt-6 text-3xl font-bold">{value}</div>
      <div className="mt-1 text-sm text-slate-400">{label}</div>
    </div>
  );
}

export default function Journey() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const username = localStorage.getItem("username") || "Reader";
  const headers = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token]);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) return navigate("/");
    axios.get(`${API}/api/journey/overview`, { headers, timeout: 15000 })
      .then((response) => setData(response.data))
      .catch((err) => setError(err.response?.data?.message || "Could not load your LIBRIS Journey."))
      .finally(() => setLoading(false));
  }, [token, headers, navigate]);

  const stats = data?.stats || {};
  const daily = stats.dailyActivity || [];
  const maxMinutes = Math.max(1, ...daily.map((item) => Number(item.minutes || 0)));

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <Navbar username={username} />
      <main className="mx-auto max-w-7xl px-5 py-8 md:px-8">
        <section className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-violet-600/20 via-slate-900 to-cyan-500/10 p-7 shadow-2xl md:p-10">
          <div className="absolute -right-24 -top-28 h-80 w-80 rounded-full bg-violet-500/20 blur-3xl" />
          <div className="absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-cyan-500/10 blur-3xl" />
          <div className="relative max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1.5 text-xs font-semibold text-violet-200"><Sparkles size={14} /> LIBRIS JOURNEY</div>
            <h1 className="mt-5 text-4xl font-black tracking-tight md:text-6xl">Your reading. Your learning. Your progress.</h1>
            <p className="mt-4 text-base leading-7 text-slate-300 md:text-lg">LIBRIS turns your activity into a personal journey, so you can see what you have completed, what you are learning and where you are heading next.</p>
          </div>
        </section>

        {loading ? <div className="flex min-h-[45vh] items-center justify-center"><Loader2 className="animate-spin" size={32} /></div> : error ? <div className="mt-8 rounded-3xl border border-red-300/20 bg-red-300/10 p-6 text-red-200">{error}</div> : (
          <>
            <section className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard icon={Flame} label="Reading streak" value={`${stats.readingStreak || 0} day${stats.readingStreak === 1 ? "" : "s"}`} detail="consecutive activity" />
              <StatCard icon={Clock3} label="Reading time" value={formatTime(stats.readingTimeSeconds)} detail="tracked in LIBRIS" />
              <StatCard icon={BookOpen} label="Resources completed" value={stats.resourcesCompleted || 0} detail={`${stats.resourcesStarted || 0} started`} />
              <StatCard icon={GraduationCap} label="Learning milestones" value={stats.learningMilestones || 0} detail={`${stats.learningProgress || 0}% across paths`} />
            </section>

            <section className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_.8fr]">
              <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 md:p-7">
                <div className="flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-cyan-300">Activity rhythm</p><h2 className="mt-2 text-2xl font-bold">Your last 7 days</h2></div><TrendingUp className="text-slate-500" /></div>
                <div className="mt-8 flex h-44 items-end gap-3 sm:gap-5">
                  {daily.map((item) => {
                    const height = Math.max(8, Math.round((Number(item.minutes || 0) / maxMinutes) * 100));
                    return <div key={item.date} className="flex h-full flex-1 flex-col items-center justify-end gap-2"><div className="w-full max-w-10 rounded-t-xl bg-gradient-to-t from-violet-500 to-cyan-300 transition-all" style={{ height: `${height}%` }} title={`${item.minutes || 0} minutes`} /><span className={`text-xs ${item.active ? "text-slate-200" : "text-slate-600"}`}>{shortDate(item.date)}</span></div>;
                  })}
                </div>
                <p className="mt-5 text-xs text-slate-500">Activity is recorded when you read a resource in LIBRIS. Reading time is tracked from your Smart Reading sessions.</p>
              </div>

              <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-violet-500/10 to-white/[0.03] p-6 md:p-7">
                <div className="flex items-center gap-3"><div className="rounded-2xl bg-violet-300/10 p-3 text-violet-200"><Target size={21} /></div><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-300">Learning</p><h2 className="mt-1 text-xl font-bold">Keep moving forward</h2></div></div>
                <div className="mt-7 text-4xl font-black">{stats.learningProgress || 0}%</div>
                <p className="mt-2 text-sm leading-6 text-slate-400">Overall completion across your learning paths.</p>
                <button onClick={() => navigate("/learning-paths")} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-slate-950">Open learning paths <ArrowRight size={16} /></button>
              </div>
            </section>

            <section className="mt-6 grid gap-6 lg:grid-cols-[1fr_1fr]">
              <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6">
                <div className="flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-300">Recent reading</p><h2 className="mt-2 text-2xl font-bold">Your latest activity</h2></div><BookOpen className="text-slate-500" /></div>
                <div className="mt-5 grid gap-3">
                  {(data?.recentActivity || []).length === 0 ? <p className="rounded-2xl border border-dashed border-white/10 p-5 text-sm text-slate-500">Start reading to build your journey.</p> : data.recentActivity.map((item) => <button key={item._id || item.bookKey} onClick={() => navigate(`/smart-reading/${encodeURIComponent(item.bookKey)}`)} className="flex items-center gap-4 rounded-2xl border border-white/10 bg-black/10 p-4 text-left transition hover:bg-white/5"><div className="rounded-xl bg-cyan-300/10 p-3 text-cyan-200"><BookOpen size={18} /></div><div className="min-w-0 flex-1"><p className="truncate font-semibold">{item.title || "Untitled resource"}</p><p className="mt-1 text-xs text-slate-500">{Math.round(item.progress || 0)}% complete · {formatTime(item.timeSpentSeconds || 0)} tracked</p></div><ArrowRight size={16} className="text-slate-500" /></button>)}
                </div>
              </div>

              <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6">
                <div className="flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-cyan-300">Learning paths</p><h2 className="mt-2 text-2xl font-bold">Milestones in progress</h2></div><GraduationCap className="text-slate-500" /></div>
                <div className="mt-5 grid gap-3">
                  {(data?.activeLearningPaths || []).length === 0 ? <p className="rounded-2xl border border-dashed border-white/10 p-5 text-sm text-slate-500">Create a learning path to start tracking milestones.</p> : data.activeLearningPaths.map((path) => <button key={path._id} onClick={() => navigate("/learning-paths")} className="rounded-2xl border border-white/10 bg-black/10 p-4 text-left transition hover:bg-white/5"><div className="flex items-center justify-between gap-3"><p className="font-semibold">{path.title}</p><span className="text-sm font-bold text-violet-200">{path.progress || 0}%</span></div><p className="mt-1 text-xs text-slate-500">{path.goal} · {path.stages} stages</p><div className="mt-3 h-2 rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-violet-400 to-cyan-300" style={{ width: `${Math.min(100, Math.max(0, path.progress || 0))}%` }} /></div></button>)}
                </div>
              </div>
            </section>

            <section className="mt-6 mb-10 rounded-3xl border border-emerald-300/10 bg-emerald-300/[0.04] p-6"><div className="flex gap-4"><div className="rounded-2xl bg-emerald-300/10 p-3 text-emerald-300"><CheckCircle2 size={21} /></div><div><h2 className="font-bold">Your activity improves LIBRIS</h2><p className="mt-1 text-sm leading-6 text-slate-400">Reading, saving and completing resources create signals that can improve future personalization and help LIBRIS decide what you should explore next.</p></div></div></section>
          </>
        )}
      </main>
    </div>
  );
}
