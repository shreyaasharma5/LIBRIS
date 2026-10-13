import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { ArrowRight, BookOpen, CheckCircle2, ChevronRight, Loader2, Sparkles, Target, Wand2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";

const API = import.meta.env.VITE_API_URL || "http://localhost:5001";

const openResource = (book, navigate) => {
  if (!book) return;

  const provider = String(book?.source || book?.provider || "").toLowerCase();
  const isOpenStax = provider.includes("openstax") || String(book?.readUrl || "").includes("openstax.org");

  // External HTML resources such as OpenStax should be opened at their
  // official source rather than sent through the LIBRIS plain-text reader.
  if ((isOpenStax || book?.accessStatus === "external-read") && book?.readUrl) {
    window.open(book.readUrl, "_blank", "noopener,noreferrer");
    return;
  }

  if (book.source === "gutenberg" && book.sourceId) {
    navigate(`/smart-reading/${book._id}`);
    return;
  }
  if (book._id) navigate(`/book/${book._id}`);
  else if (book.readUrl) window.open(book.readUrl, "_blank", "noopener,noreferrer");
};

function LearningPaths() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const username = localStorage.getItem("username") || "Reader";
  const headers = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token]);
  const [overview, setOverview] = useState(null);
  const [goal, setGoal] = useState("");
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    if (!token) return navigate("/");
    try {
      setLoading(true);
      const response = await axios.get(`${API}/api/learning/overview`, { headers, timeout: 15000 });
      setOverview(response.data || {});
      if (!goal) setGoal(response.data?.user?.learningGoals?.[0] || "");
    } catch (err) {
      setError(err.response?.data?.message || "Could not load your learning profile.");
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const generate = async () => {
    if (!goal.trim()) return;
    try {
      setGenerating(true);
      setError("");
      const response = await axios.post(`${API}/api/learning/paths`, { goal: goal.trim() }, { headers, timeout: 30000 });
      setOverview((current) => ({ ...current, paths: [response.data.path] }));
    } catch (err) {
      setError(err.response?.data?.message || "Could not generate the learning path.");
    } finally { setGenerating(false); }
  };

  const completeStage = async (path, index) => {
    try {
      const response = await axios.put(`${API}/api/learning/paths/${path._id}/stage`, { stageIndex: index }, { headers, timeout: 15000 });
      setOverview((current) => ({ ...current, paths: (current?.paths || []).map((item) => item._id === path._id ? response.data.path : item) }));
    } catch (err) {
      setError(err.response?.data?.message || "Could not update stage progress.");
    }
  };

  const path = overview?.paths?.[0];

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <Navbar username={username} />
      <main className="mx-auto max-w-6xl px-4 py-8 md:px-8">
        <section className="overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-violet-500/20 via-slate-900 to-cyan-500/10 p-7 shadow-2xl md:p-10">
          <div className="max-w-3xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-300/10 px-3 py-1 text-xs font-semibold text-violet-200"><Sparkles size={14} /> LIBRIS Learning Intelligence</div>
            <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">Turn a goal into a learning journey.</h1>
            <p className="mt-4 text-base leading-7 text-slate-300">Tell LIBRIS what you want to learn. It creates a progressive path around your level, interests and the resources available in the catalogue.</p>
          </div>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <div className="flex flex-1 items-center gap-3 rounded-2xl border border-white/10 bg-black/20 px-4 py-3">
              <Target className="text-violet-300" size={20} />
              <input value={goal} onChange={(e) => setGoal(e.target.value)} onKeyDown={(e) => e.key === "Enter" && generate()} placeholder="e.g. Learn machine learning from scratch" className="w-full bg-transparent text-sm outline-none placeholder:text-slate-500" />
            </div>
            <button onClick={generate} disabled={generating || !goal.trim()} className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-6 py-3 text-sm font-bold text-slate-950 disabled:opacity-40">
              {generating ? <Loader2 size={17} className="animate-spin" /> : <Wand2 size={17} />} Generate path
            </button>
          </div>
        </section>

        {error && <div className="mt-5 rounded-2xl border border-red-300/20 bg-red-300/10 p-4 text-sm text-red-200">{error}</div>}

        {loading ? (
          <div className="flex min-h-[40vh] items-center justify-center"><Loader2 className="animate-spin" size={30} /></div>
        ) : !path ? (
          <div className="mt-8 rounded-3xl border border-white/10 bg-white/[0.04] p-10 text-center"><BookOpen className="mx-auto mb-4 text-violet-300" /><h2 className="text-2xl font-semibold">Your first learning path starts here.</h2><p className="mt-2 text-slate-400">Use your goal above and LIBRIS will create the progression.</p></div>
        ) : (
          <section className="mt-8">
            <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
              <div><div className="text-xs font-bold uppercase tracking-[0.18em] text-cyan-300">{path.source === "ai" ? "AI generated path" : "LIBRIS structured path"}</div><h2 className="mt-2 text-3xl font-semibold">{path.title}</h2><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">{path.description}</p></div>
              <div className="min-w-48 rounded-2xl border border-white/10 bg-white/[0.04] p-4"><div className="text-xs text-slate-500">Overall progress</div><div className="mt-1 text-2xl font-semibold">{path.progress || 0}%</div><div className="mt-2 h-2 rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-violet-400 to-cyan-300" style={{ width: `${path.progress || 0}%` }} /></div></div>
            </div>

            <div className="grid gap-4">
              {(path.stages || []).map((stage, index) => {
                const completed = stage.status === "completed";
                const current = stage.status === "current";
                return <article key={stage._id || index} className={`rounded-3xl border p-5 ${current ? "border-violet-300/30 bg-violet-300/10" : "border-white/10 bg-white/[0.04]"}`}>
                  <div className="flex gap-4">
                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${completed ? "bg-emerald-300/15 text-emerald-300" : current ? "bg-violet-300/20 text-violet-200" : "bg-white/5 text-slate-500"}`}>{completed ? <CheckCircle2 size={22} /> : stage.order}</div>
                    <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="text-lg font-semibold">{stage.title}</h3><p className="mt-1 text-sm text-slate-400">{stage.objective}</p></div><span className="rounded-full border border-white/10 px-3 py-1 text-xs text-slate-400">{stage.estimatedTime}</span></div>
                      {stage.skills?.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{stage.skills.map((skill) => <span key={skill} className="rounded-full bg-white/5 px-3 py-1 text-xs text-slate-300">{skill}</span>)}</div>}
                      {stage.resourceIds?.length > 0 && <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{stage.resourceIds.map((book) => <button key={book._id} onClick={() => openResource(book, navigate)} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/15 p-3 text-left hover:bg-white/5"><img src={book.coverImageUrl || "https://placehold.co/70x90?text=LIBRIS"} alt="" className="h-16 w-12 rounded-lg object-cover" /><span className="min-w-0"><span className="block truncate text-sm font-semibold">{book.title}</span><span className="mt-1 block truncate text-xs text-slate-500">{book.author}</span></span><ChevronRight size={15} className="ml-auto shrink-0 text-slate-500" /></button>)}</div>}
                      {stage.resourceIds?.length === 0 && <div className="mt-4 rounded-2xl border border-dashed border-white/10 p-3 text-xs text-slate-500">No matching catalogue resource is currently mapped to this stage. You can still use the stage as a learning objective.</div>}
                      {!completed && <button onClick={() => completeStage(path, index)} disabled={!current} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-bold text-slate-950 disabled:cursor-not-allowed disabled:opacity-30">{current ? "Mark stage complete" : "Locked"} <ArrowRight size={14} /></button>}
                    </div>
                  </div>
                </article>;
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default LearningPaths;
