import LibrisLogo from "../components/LibrisLogo";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  ArrowRight, BookOpen, Bookmark, Brain, CheckCircle2, ChevronRight, Compass,
  Clock3, Cloud, Code2, Flame, GraduationCap, Heart, Home, LibraryBig,
  Loader2, LogOut, Menu, Search, Settings, ShieldCheck, Sparkles, Star,
  Target, TrendingUp, UserRound, X, Zap, CalendarDays, BarChart3,
  Lightbulb, SlidersHorizontal,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import BookCover from "../components/BookCover";
import "./learning-paths.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5001";

// Keep the same global navigation on every LIBRIS page. Only Learning Paths is active here.
const NAV_ITEMS = [
  { label: "Home", to: "/home", icon: Home },
  { label: "Explore", to: "/explore", icon: Compass },
  { label: "My Library", to: "/my-library", icon: LibraryBig },
  { label: "Learning Paths", to: "/learning-paths", icon: GraduationCap },
  { label: "Journey", to: "/journey", icon: TrendingUp },
];

const PATH_CARDS = [
  { title: "Data Structures & Algorithms", category: "Programming", description: "Build problem-solving skills with structured practice and core computer science concepts.", books: 12, level: "Beginner · Advanced", icon: Brain, tone: "violet", goal: "Learn data structures and algorithms from beginner to advanced" },
  { title: "Machine Learning", category: "AI & ML", description: "Build your ML foundation with key concepts, models and practical projects.", books: 10, level: "Intermediate", icon: Brain, tone: "cyan", goal: "Learn machine learning from scratch" },
  { title: "Web Development", category: "Web Development", description: "Learn to build modern websites and full-stack web applications.", books: 14, level: "Beginner · Intermediate", icon: Code2, tone: "teal", goal: "Learn full-stack web development" },
  { title: "Cloud Computing", category: "Data Science", description: "Understand cloud platforms, architecture and real-world use cases.", books: 9, level: "Intermediate", icon: Cloud, tone: "amber", goal: "Learn cloud computing fundamentals" },
];
const POPULAR_PATHS = [
  { title: "Cyber Security", detail: "10 resources · 2h 45m", icon: ShieldCheck, goal: "Learn cybersecurity fundamentals", tone: "violet" },
  { title: "DSA in Java", detail: "15 resources · 4h 32m", icon: Code2, goal: "Learn data structures and algorithms in Java", tone: "blue" },
  { title: "Python for Data Science", detail: "12 resources · 3h 20m", icon: Zap, goal: "Learn Python for data science", tone: "amber" },
  { title: "Aptitude & Reasoning", detail: "8 resources · 2h 10m", icon: Brain, goal: "Prepare for aptitude and reasoning", tone: "pink" },
];
const FILTERS = ["All", "Programming", "Data Science", "AI & ML", "Web Development", "Career Prep", "Soft Skills"];

function getDisplayName() {
  return localStorage.getItem("username") || "Reader";
}

function openResource(book, navigate) {
  if (!book) return;
  const provider = String(book.source || book.provider || "").toLowerCase();
  if ((provider.includes("openstax") || book.accessStatus === "external-read") && book.readUrl) {
    window.open(book.readUrl, "_blank", "noopener,noreferrer");
  } else if (book.source === "gutenberg" && book.sourceId) {
    navigate(`/smart-reading/${book._id}`);
  } else if (book._id) {
    navigate(`/book/${book._id}`);
  } else if (book.readUrl) {
    window.open(book.readUrl, "_blank", "noopener,noreferrer");
  }
}

function LearningPaths() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const username = getDisplayName();
  const headers = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token]);
  const [overview, setOverview] = useState(null);
  const [goal, setGoal] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const load = useCallback(async () => {
    if (!token) {
      navigate("/");
      return;
    }
    try {
      setLoading(true);
      setError("");
      const response = await axios.get(`${API}/api/learning/overview`, { headers, timeout: 15000 });
      const data = response.data || {};
      setOverview(data);
      if (!goal) setGoal(data.user?.learningGoals?.[0] || "");
    } catch (err) {
      setError(err.response?.data?.message || "We couldn't load your learning overview. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [headers, navigate, token]);

  useEffect(() => { load(); }, [load]);

  const generate = async (requestedGoal = goal) => {
    const cleanGoal = String(requestedGoal || "").trim();
    if (!cleanGoal || generating) return;
    try {
      setGenerating(true);
      setError("");
      setGoal(cleanGoal);
      const response = await axios.post(`${API}/api/learning/paths`, { goal: cleanGoal }, { headers, timeout: 30000 });
      const newPath = response.data?.path;
      if (newPath) setOverview((current) => ({ ...(current || {}), paths: [newPath] }));
    } catch (err) {
      setError(err.response?.data?.message || "LIBRIS couldn't generate this path right now. Please try again.");
    } finally {
      setGenerating(false);
    }
  };

  const completeStage = async (path, index) => {
    try {
      setError("");
      const response = await axios.put(`${API}/api/learning/paths/${path._id}/stage`, { stageIndex: index }, { headers, timeout: 15000 });
      setOverview((current) => ({ ...(current || {}), paths: (current?.paths || []).map((item) => item._id === path._id ? response.data.path : item) }));
    } catch (err) {
      setError(err.response?.data?.message || "Could not update stage progress. Please try again.");
    }
  };

  const paths = overview?.paths || [];
  const path = paths[0];
  const stages = path?.stages || [];
  const progress = Math.max(0, Math.min(100, Number(path?.progress) || 0));
  const completedStages = stages.filter((stage) => stage.status === "completed").length;
  const filteredCards = PATH_CARDS.filter((item) => {
    const matchesFilter = activeFilter === "All" || item.category === activeFilter || (activeFilter === "Career Prep" && /career|security/i.test(item.title)) || (activeFilter === "Soft Skills" && /communication|leadership/i.test(item.title));
    const matchesSearch = `${item.title} ${item.description} ${item.category}`.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });
  const displayPercent = path ? progress : 0;

  const logout = () => {
    localStorage.clear();
    navigate("/");
  };

  return (
    <div className="lp-shell">
      <aside className={`lp-sidebar ${mobileNavOpen ? "lp-sidebar-open" : ""}`}>
        <Link to="/home" className="lp-brand" aria-label="LIBRIS home">
          <LibrisLogo />
        </Link>
        <div className="lp-nav-caption">YOUR SPACE</div>
        <nav className="lp-nav" aria-label="Main navigation">
          {NAV_ITEMS.map(({ label, to, icon: Icon }) => {
            const active = to === "/learning-paths";
            return <Link key={label} to={to} onClick={() => setMobileNavOpen(false)} className={`lp-nav-link ${active ? "is-active" : ""}`}>
              <Icon size={19} strokeWidth={1.8} /><span>{label}</span>{active && <span className="lp-active-dot" />}
            </Link>;
          })}
        </nav>
        <div className="lp-premium-card">
          <span className="lp-premium-icon"><Sparkles size={21} /></span>
          <h3>Learn beyond the page.</h3>
          <p>Build a learning habit with thoughtful resources and a path made for you.</p>
          <button type="button" onClick={() => document.getElementById("lp-explore-paths")?.scrollIntoView({ behavior: "smooth" })}>Explore paths <ArrowRight size={15} /></button>
        </div>
        <button type="button" className="lp-user-card" onClick={() => navigate("/profile")}>
          <span className="lp-user-avatar"><UserRound size={19} /></span>
          <span className="lp-user-copy"><strong>{username}</strong><small>Reader profile</small></span>
          <ChevronRight size={17} />
        </button>
        <button type="button" className="lp-sidebar-logout" onClick={logout}><LogOut size={15} /> Log out</button>
      </aside>

      {mobileNavOpen && <button type="button" className="lp-mobile-scrim" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />}

      <div className="lp-workspace">
        <header className="lp-topbar">
          <button type="button" className="lp-mobile-menu" aria-label="Open navigation" onClick={() => setMobileNavOpen(true)}><Menu size={21} /></button>
          <div className="lp-topbar-context"><span className="lp-online-dot" /> YOUR LEARNING SPACE</div>
          <label className="lp-global-search"><Search size={17} /><input value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Search learning paths, topics..." /><kbd>⌘ K</kbd></label>
          <button type="button" className="lp-icon-button" aria-label="Open profile" onClick={() => navigate("/profile")}><UserRound size={19} /></button>
          <button type="button" className="lp-icon-button lp-topbar-settings" aria-label="Settings" onClick={() => navigate("/profile")}><Settings size={18} /></button>
        </header>

        <main className="lp-main">
          <div className="lp-content-column">
            <section className="lp-hero">
              <div className="lp-hero-stars" aria-hidden="true">✦　 ·　✧　　 ✦</div>
              <div className="lp-hero-copy">
                <div className="lp-eyebrow"><Sparkles size={13} /> LEARNING PATHS</div>
                <h1>Build Your Skills<br />One Book at a Time</h1>
                <p>Personalised learning paths to help you gain new skills,<br className="lp-desktop-break" /> explore careers and grow your knowledge.</p>
                <form className="lp-goal-search" onSubmit={(event) => { event.preventDefault(); generate(); }}>
                  <Search size={19} /><input value={goal} onChange={(event) => setGoal(event.target.value)} placeholder="Search learning paths (e.g. DSA, Web Development, AI...)" aria-label="Your learning goal" />
                  <button type="submit" disabled={!goal.trim() || generating} aria-label="Generate learning path">{generating ? <Loader2 className="lp-spin" size={18} /> : <ArrowRight size={19} />}</button>
                </form>
              </div>
              <div className="lp-hero-art" aria-hidden="true">
                <span className="lp-orbit lp-orbit-one" /><span className="lp-orbit lp-orbit-two" />
                <div className="lp-book-stack"><div className="lp-book-back" /><div className="lp-book-mid" /><div className="lp-book-front"><BookOpen size={58} /></div></div>
                <div className="lp-bulb"><Lightbulb size={48} /></div>
                <span className="lp-float-tag lp-tag-learn"><BookOpen size={13} /> Learn</span><span className="lp-float-tag lp-tag-grow"><TrendingUp size={13} /> Grow</span><span className="lp-float-tag lp-tag-achieve"><Star size={13} /> Achieve</span>
              </div>
            </section>

            {error && <div className="lp-error" role="alert"><span>{error}</span><button type="button" onClick={() => setError("")} aria-label="Dismiss error"><X size={16} /></button></div>}

            <section className="lp-current-section">
              <div className="lp-section-heading"><div><h2>My Learning Path</h2><p>Pick up where you left off and keep moving forward.</p></div><button type="button" onClick={() => document.getElementById("lp-explore-paths")?.scrollIntoView({ behavior: "smooth" })}>View all <ArrowRight size={15} /></button></div>
              {loading ? <div className="lp-loading"><Loader2 className="lp-spin" size={24} /><span>Loading your learning space...</span></div> : path ? (
                <article className="lp-current-card">
                  <div className="lp-current-icon"><Code2 size={31} /></div>
                  <div className="lp-current-info">
                    <span className="lp-current-label">{path.source === "ai" ? "AI-GENERATED PATH" : "CURRENTLY LEARNING"}</span>
                    <h3>{path.title || path.goal || "Your learning journey"}</h3>
                    <p>{path.description || "A personalised sequence of learning stages built around your goal."}</p>
                    <div className="lp-progress-row"><div className="lp-progress-track"><span style={{ width: `${displayPercent}%` }} /></div><strong>{displayPercent}% <small>Completed</small></strong></div>
                    <div className="lp-current-meta"><span><BookOpen size={16} /> {completedStages}/{stages.length} Stages</span><i /><span><Clock3 size={16} /> {stages.reduce((sum, stage) => sum + (Number.parseInt(stage.estimatedTime, 10) || 0), 0) || "—"} {stages.some((stage) => /hour/i.test(stage.estimatedTime || "")) ? "hrs" : "stages"}</span><i /><span><CalendarDays size={16} /> Personalised</span></div>
                  </div>
                  <button type="button" className="lp-continue-button" onClick={() => document.getElementById("lp-stage-list")?.scrollIntoView({ behavior: "smooth" })}>Continue learning <ArrowRight size={16} /></button>
                </article>
              ) : (
                <article className="lp-current-card lp-empty-current">
                  <div className="lp-current-icon"><Target size={30} /></div><div className="lp-current-info"><span className="lp-current-label">YOUR NEXT CHAPTER</span><h3>Your learning journey starts here</h3><p>Enter a goal above or choose a path below. LIBRIS will build a progression for you.</p></div>
                  <button type="button" className="lp-continue-button" onClick={() => document.querySelector(".lp-goal-search input")?.focus()}>Set a goal <ArrowRight size={16} /></button>
                </article>
              )}
            </section>

            {path && stages.length > 0 && <section className="lp-stages-section" id="lp-stage-list">
              <div className="lp-section-heading"><div><h2>Your Learning Stages</h2><p>Complete each stage to unlock the next one.</p></div><span className="lp-stage-count">{completedStages} of {stages.length} complete</span></div>
              <div className="lp-stage-list">{stages.map((stage, index) => {
                const complete = stage.status === "completed";
                const current = stage.status === "current";
                return <article key={stage._id || `${stage.title}-${index}`} className={`lp-stage-card ${current ? "is-current" : ""} ${complete ? "is-complete" : ""}`}>
                  <div className="lp-stage-number">{complete ? <CheckCircle2 size={21} /> : String(index + 1).padStart(2, "0")}</div>
                  <div className="lp-stage-content"><div className="lp-stage-title-row"><div><span className="lp-stage-kicker">{complete ? "COMPLETED" : current ? "CURRENT STAGE" : "UP NEXT"}</span><h3>{stage.title}</h3></div><span className="lp-time-pill"><Clock3 size={13} /> {stage.estimatedTime || "Self-paced"}</span></div><p>{stage.objective || "Build your understanding with this focused learning stage."}</p>
                    {stage.skills?.length > 0 && <div className="lp-skill-chips">{stage.skills.map((skill) => <span key={skill}>{skill}</span>)}</div>}
                    {stage.resourceIds?.length > 0 && <div className="lp-resources">{stage.resourceIds.map((book) => <button type="button" key={book._id || book.title} onClick={() => openResource(book, navigate)} className="lp-resource-card"><BookCover coverUrl={book.coverImageUrl} source={book.source} title={book.title} author={book.author} className="lp-resource-cover" /><span><strong>{book.title}</strong><small>{book.author || "LIBRIS resource"}</small></span><ChevronRight size={16} /></button>)}</div>}
                    {!stage.resourceIds?.length && <p className="lp-no-resource">No catalogue resource is mapped to this stage yet. You can still work through the learning objective.</p>}
                    {!complete && <button type="button" className="lp-stage-action" disabled={!current} onClick={() => completeStage(path, index)}>{current ? "Mark stage complete" : "Locked until previous stage"}{current && <ArrowRight size={14} />}</button>}
                  </div>
                </article>;
              })}</div>
            </section>}

            <section className="lp-explore-section" id="lp-explore-paths">
              <div className="lp-section-heading"><div><h2>Explore Learning Paths</h2><p>Find a guided route for the skill you want to build.</p></div><span className="lp-result-count">{filteredCards.length} paths</span></div>
              <div className="lp-filter-row">{FILTERS.map((filter) => <button key={filter} type="button" onClick={() => setActiveFilter(filter)} className={activeFilter === filter ? "is-selected" : ""}>{filter}</button>)}</div>
              {filteredCards.length ? <div className="lp-path-grid">{filteredCards.map(({ title, description, books, level, icon: Icon, tone, goal: cardGoal }) => <button key={title} type="button" className={`lp-path-card tone-${tone}`} onClick={() => { generate(cardGoal); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                <span className="lp-path-card-icon"><Icon size={23} /></span><span className="lp-path-card-title">{title}</span><span className="lp-path-card-description">{description}</span><span className="lp-path-card-meta"><span><BookOpen size={13} /> {books} Books</span><span>{level}</span></span><span className="lp-path-arrow"><ArrowRight size={16} /></span>
              </button>)}</div> : <div className="lp-no-results">No paths match this search yet. Try another topic or enter your own learning goal above.</div>}
            </section>

            <section className="lp-popular-section"><div className="lp-section-heading"><div><h2>Popular Learning Paths</h2><p>Popular starting points for your next skill.</p></div><button type="button" onClick={() => { setActiveFilter("All"); setSearchTerm(""); document.getElementById("lp-explore-paths")?.scrollIntoView({ behavior: "smooth" }); }}>View all <ArrowRight size={15} /></button></div><div className="lp-popular-grid">{POPULAR_PATHS.map(({ title, detail, icon: Icon, goal: popularGoal, tone }) => <button type="button" key={title} className={`lp-popular-card tone-${tone}`} onClick={() => { generate(popularGoal); window.scrollTo({ top: 0, behavior: "smooth" }); }}><span className="lp-popular-icon"><Icon size={22} /></span><span className="lp-popular-copy"><strong>{title}</strong><small>{detail}</small></span><ArrowRight size={16} /></button>)}</div></section>
          </div>

          <aside className="lp-right-rail">
            <section className="lp-rail-card lp-progress-card"><div className="lp-rail-heading"><h2><BarChart3 size={18} /> Your Progress</h2><button type="button" onClick={() => document.getElementById("lp-stage-list")?.scrollIntoView({ behavior: "smooth" })}>See all <ArrowRight size={13} /></button></div><div className="lp-progress-summary"><div className="lp-donut" style={{ "--progress": `${displayPercent}%` }}><div><strong>{displayPercent}%</strong><small>Overall Progress</small></div></div><div className="lp-progress-stats"><div><BookOpen size={21} /><span><strong>{path ? completedStages : 0}</strong><small>Stages complete</small></span></div><div><Clock3 size={21} /><span><strong>{stages.length || 0}</strong><small>Total stages</small></span></div><div><Flame size={21} /><span><strong>{overview?.user?.skillLevel || "Flexible"}</strong><small>Learning level</small></span></div></div></div><blockquote className="lp-quote"><span>“</span><p>A reader lives a thousand lives before he dies.</p><small>— George R.R. Martin</small><span>”</span></blockquote></section>

            <section className="lp-rail-card lp-quick-card"><div className="lp-rail-heading"><h2>Quick Links</h2></div><div className="lp-quick-links"><button type="button" onClick={() => { setActiveFilter("All"); setSearchTerm(""); document.getElementById("lp-explore-paths")?.scrollIntoView({ behavior: "smooth" }); }}><Star size={17} /><span>Recommended for You</span><ArrowRight size={15} /></button><button type="button" onClick={() => document.querySelector(".lp-popular-section")?.scrollIntoView({ behavior: "smooth" })}><TrendingUp size={17} /><span>Popular Learning Paths</span><ArrowRight size={15} /></button><button type="button" onClick={() => document.querySelector(".lp-current-section")?.scrollIntoView({ behavior: "smooth" })}><GraduationCap size={17} /><span>My Learning Path</span><ArrowRight size={15} /></button><button type="button" onClick={() => navigate("/my-library")}><Bookmark size={17} /><span>Saved Resources</span><ArrowRight size={15} /></button></div></section>

            <section className="lp-rail-promo"><div className="lp-promo-stars">✦　✧　✦</div><div className="lp-promo-icon"><Lightbulb size={29} /></div><h2>New skills.<br />Bigger dreams.</h2><p>Keep learning, keep growing.</p><button type="button" onClick={() => document.getElementById("lp-explore-paths")?.scrollIntoView({ behavior: "smooth" })}>Explore more <ArrowRight size={15} /></button><span className="lp-promo-moon">☾</span></section>
          </aside>
        </main>
      </div>
    </div>
  );
}

export default LearningPaths;
