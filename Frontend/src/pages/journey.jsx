import LibrisLogo from "../components/LibrisLogo";
import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Compass,
  Flame,
  GraduationCap,
  Home,
  LibraryBig,
  LoaderCircle,
  LogOut,
  Moon,
  Route,
  Search,
  Sparkles,
  Star,
  Target,
  TrendingUp,
  UserRound,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import "./journey.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5001";

const NAV_ITEMS = [
  { label: "Home", to: "/home", icon: Home },
  { label: "Explore", to: "/explore", icon: Compass },
  { label: "My Library", to: "/my-library", icon: LibraryBig },
  { label: "Learning Paths", to: "/learning-paths", icon: GraduationCap },
  { label: "Journey", to: "/journey", icon: Route },
];

const formatTime = (seconds = 0) => {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (hours) return `${hours}h ${String(minutes).padStart(2, "0")}m`;
  if (minutes) return `${minutes}m`;
  return `${total}s`;
};

const toDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const monthLabel = (value) => {
  const date = toDate(value);
  return date ? date.toLocaleDateString(undefined, { month: "short", year: "numeric" }) : "Recent activity";
};

const readableDate = (value) => {
  const date = toDate(value);
  return date ? date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "Recently";
};

function StatCard({ icon: Icon, value, label, detail, tone = "purple" }) {
  return (
    <article className={`journey-stat journey-stat-${tone}`}>
      <span className="journey-stat-icon"><Icon size={21} strokeWidth={1.9} /></span>
      <div className="journey-stat-copy">
        <strong>{value}</strong>
        <span>{label}</span>
        {detail && <small>{detail}</small>}
      </div>
      <ArrowRight className="journey-stat-arrow" size={15} aria-hidden="true" />
    </article>
  );
}

function ProgressRing({ value }) {
  const percent = Math.min(100, Math.max(0, Number(value) || 0));
  return (
    <div className="journey-progress-ring" style={{ "--journey-progress": `${percent}%` }} role="img" aria-label={`${percent}% completed`}>
      <div className="journey-progress-ring-inner">
        <strong>{percent}%</strong>
        <span>Completed</span>
      </div>
    </div>
  );
}

function JourneyBookRow({ item, navigate }) {
  const progress = Math.min(100, Math.max(0, Number(item.progress) || 0));
  const completed = item.status === "finished" || progress >= 100;
  const trackedTime = formatTime(item.timeSpentSeconds || 0);
  return (
    <button
      type="button"
      className="journey-book-row"
      onClick={() => item.bookKey && navigate(`/smart-reading/${encodeURIComponent(item.bookKey)}`)}
      disabled={!item.bookKey}
    >
      <span className="journey-book-cover" aria-hidden="true"><BookOpen size={23} /></span>
      <span className="journey-book-main">
        <strong>{item.title || "Untitled resource"}</strong>
        <small>{item.author || item.category || "LIBRIS reading resource"}</small>
        <span className="journey-book-progress"><i style={{ width: `${progress}%` }} /></span>
        <span className="journey-book-meta"><span><Clock3 size={12} /> {readableDate(item.lastReadAt || item.updatedAt)}</span><span>{trackedTime} tracked</span></span>
      </span>
      <span className={`journey-book-percent ${completed ? "is-complete" : ""}`}>{completed ? "100%" : `${Math.round(progress)}%`}</span>
      <ArrowRight className="journey-row-arrow" size={17} />
    </button>
  );
}

function Achievement({ icon: Icon, title, description, unlocked, tone }) {
  return (
    <div className={`journey-achievement ${unlocked ? "is-unlocked" : "is-locked"} ${tone || ""}`}>
      <span className="journey-achievement-badge"><Icon size={23} strokeWidth={1.8} /></span>
      <strong>{title}</strong>
      <small>{unlocked ? description : "Keep going to unlock"}</small>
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
  const [smartReadingItems, setSmartReadingItems] = useState([]);
  const [smartReadingLoading, setSmartReadingLoading] = useState(true);

  useEffect(() => {
    if (!token) {
      navigate("/", { replace: true });
      return;
    }
    let cancelled = false;
    setLoading(true);
    axios.get(`${API}/api/journey/overview`, { headers, timeout: 15000 })
      .then((response) => { if (!cancelled) setData(response.data); })
      .catch((err) => {
        if (!cancelled) setError(err.response?.data?.message || "Could not load your LIBRIS Journey. Please check that the backend is running.");
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [token, headers, navigate]);

  useEffect(() => {
    if (!token) {
      setSmartReadingItems([]);
      setSmartReadingLoading(false);
      return;
    }
    let cancelled = false;
    axios.get(`${API}/api/smart-reading/progress`, { headers, timeout: 15000 })
      .then((response) => {
        if (!cancelled) setSmartReadingItems(Array.isArray(response.data?.progress) ? response.data.progress : []);
      })
      .catch(() => {
        if (!cancelled) setSmartReadingItems([]);
      })
      .finally(() => {
        if (!cancelled) setSmartReadingLoading(false);
      });
    return () => { cancelled = true; };
  }, [token, headers]);

  const stats = data?.stats || {};
  const recentActivity = data?.recentActivity || [];
  const activePaths = data?.activeLearningPaths || [];
  const daily = stats.dailyActivity || [];
  const booksCompleted = Number(stats.resourcesCompleted) || 0;
  const booksStarted = Number(stats.resourcesStarted) || 0;
  const readingCompletion = booksStarted ? Math.round((booksCompleted / booksStarted) * 100) : 0;
  const learningProgress = Math.min(100, Math.max(0, Number(stats.learningProgress) || 0));
  const activeDays = daily.filter((day) => day.active).length;
  const maxMinutes = Math.max(1, ...daily.map((day) => Number(day.minutes) || 0));
  const timelineGroups = useMemo(() => {
    const sorted = [...recentActivity].sort((a, b) => new Date(b.lastReadAt || b.updatedAt || 0) - new Date(a.lastReadAt || a.updatedAt || 0));
    const groups = new Map();
    sorted.forEach((item) => {
      const label = monthLabel(item.lastReadAt || item.updatedAt);
      if (!groups.has(label)) groups.set(label, []);
      groups.get(label).push(item);
    });
    return [...groups.entries()];
  }, [recentActivity]);

  const handleLogout = () => {
    localStorage.clear();
    navigate("/", { replace: true });
  };

  const achievements = [
    { icon: BookOpen, title: "Bookworm", description: "Complete 10 resources", unlocked: booksCompleted >= 10, tone: "violet" },
    { icon: Flame, title: "Streak Master", description: "Reach a 7-day streak", unlocked: Number(stats.readingStreak) >= 7, tone: "orange" },
    { icon: Star, title: "Genre Explorer", description: "Explore 5 topics", unlocked: Number(stats.topicsExplored) >= 5, tone: "cyan" },
    { icon: Moon, title: "Night Owl", description: "Build your reading habit", unlocked: Number(stats.readingStreak) >= 3, tone: "pink" },
    { icon: Award, title: "Learning Star", description: "Complete a milestone", unlocked: Number(stats.learningMilestones) >= 1, tone: "blue" },
    { icon: Target, title: "Goal Getter", description: "Complete 5 resources", unlocked: booksCompleted >= 5, tone: "gold" },
  ];
  const unlockedAchievements = achievements.filter((item) => item.unlocked).length;

  return (
    <div className="libris-home-shell libris-journey-shell">
      <aside className="libris-dashboard-sidebar">
        <button type="button" onClick={() => navigate("/home")} className="libris-dashboard-brand" aria-label="LIBRIS home">
          <LibrisLogo />
        </button>
        <p className="libris-sidebar-label">YOUR SPACE</p>
        <nav className="libris-sidebar-nav" aria-label="Main navigation">
          {NAV_ITEMS.map(({ label, to, icon: Icon }) => (
            <button key={to} type="button" onClick={() => navigate(to)} className={`libris-sidebar-link ${to === "/journey" ? "is-active" : ""}`} aria-current={to === "/journey" ? "page" : undefined}>
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>{to === "/journey" && <span className="libris-sidebar-active-dot" />}
            </button>
          ))}
        </nav>
        <div className="libris-sidebar-bottom">
          <div className="libris-sidebar-ai-card">
            <span className="libris-ai-orb"><Sparkles size={18} /></span>
            <p className="libris-sidebar-ai-title">Your story keeps growing</p>
            <p className="libris-sidebar-ai-copy">Every page, session and milestone moves you forward.</p>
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
          <div className="libris-topbar-context"><span className="libris-status-pulse" /> YOUR JOURNEY</div>
          <div className="libris-topbar-actions">
            <button type="button" className="libris-topbar-search" onClick={() => navigate("/explore")}><Search size={16} /><span>Search books, topics, authors...</span><kbd>⌘ K</kbd></button>
            <button type="button" className="libris-topbar-icon" onClick={() => navigate("/profile")} aria-label="Open profile"><UserRound size={18} /></button>
            <button type="button" className="libris-topbar-logout" onClick={handleLogout}><LogOut size={15} /><span>Log out</span></button>
          </div>
        </header>

        <main className="libris-journey-content">
          <div className="journey-main-column">
            <section className="journey-hero">
              <div className="journey-hero-stars" aria-hidden="true">✦　·　✧　　 ✦　·　✦</div>
              <div className="journey-hero-copy">
                <p className="journey-eyebrow"><Sparkles size={13} /> YOUR JOURNEY</p>
                <h1>My Reading Journey</h1>
                <p>Every book you read, every page you turn, adds a new chapter to your story.</p>
                <div className="journey-quote-pill"><Clock3 size={15} /><span>“A journey of a thousand miles begins with a single book.”</span><Sparkles size={14} /></div>
              </div>
              <div className="journey-hero-moon" aria-hidden="true">☾</div>
              <div className="journey-hero-reader" aria-hidden="true"><BookOpen size={34} /><span>KEEP TURNING PAGES</span></div>
              <div className="journey-mountain journey-mountain-back" aria-hidden="true" />
              <div className="journey-mountain journey-mountain-front" aria-hidden="true" />
            </section>

            {loading ? (
              <div className="journey-state"><LoaderCircle size={28} className="journey-spin" /><span>Gathering your reading journey…</span></div>
            ) : error ? (
              <div className="journey-state journey-error"><strong>We couldn’t load your journey</strong><span>{error}</span><button type="button" onClick={() => window.location.reload()}>Try again <ArrowRight size={15} /></button></div>
            ) : (
              <>
                <section className="journey-stat-grid" aria-label="Reading summary">
                  <StatCard icon={BookOpen} value={booksCompleted} label="Books completed" detail={`${booksStarted} resources started`} tone="purple" />
                  <StatCard icon={Clock3} value={formatTime(stats.readingTimeSeconds)} label="Time spent reading" detail="tracked in LIBRIS" tone="blue" />
                  <StatCard icon={Flame} value={stats.readingStreak || 0} label="Day streak" detail={`${activeDays} active days this week`} tone="orange" />
                  <StatCard icon={Star} value={unlockedAchievements} label="Achievements" detail={`${achievements.length} badges to unlock`} tone="pink" />
                </section>

                <section className="journey-panel journey-timeline-panel">
                  <div className="journey-section-heading">
                    <div><p className="journey-section-kicker">THE STORY SO FAR</p><h2><CalendarDays size={20} /> Reading Timeline</h2></div>
                    <span className="journey-heading-note">{recentActivity.length} recent {recentActivity.length === 1 ? "resource" : "resources"}</span>
                  </div>
                  {timelineGroups.length ? (
                    <div className="journey-timeline">
                      {timelineGroups.map(([month, items]) => (
                        <div className="journey-timeline-group" key={month}>
                          <div className="journey-timeline-date"><span className="journey-timeline-dot" /><strong>{month}</strong><small>{items.length} {items.length === 1 ? "resource" : "resources"}</small></div>
                          <div className="journey-timeline-items">{items.map((item) => <JourneyBookRow key={item._id || item.bookKey || item.title} item={item} navigate={navigate} />)}</div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="journey-empty"><span><BookOpen size={23} /></span><strong>Your story starts with a single page.</strong><p>Open a resource in Reading Studio and it will appear here as your journey grows.</p><button type="button" onClick={() => navigate("/explore")}>Discover something to read <ArrowRight size={15} /></button></div>
                  )}
                </section>

                <section className="journey-panel journey-smart-reading-panel" id="smart-reading">
                  <div className="journey-section-heading">
                    <div>
                      <p className="journey-section-kicker">READ WITH LIBRIS</p>
                      <h2><Sparkles size={20} /> Smart Reading</h2>
                    </div>
                    <span className="journey-heading-note">{smartReadingItems.length} in progress</span>
                  </div>
                  <p className="journey-smart-reading-intro">Continue from where you left off, track your progress, and use the contextual LIBRIS assistant while reading.</p>
                  {smartReadingLoading ? (
                    <div className="journey-smart-reading-state"><LoaderCircle size={18} className="journey-spin" /> Loading your reading sessions…</div>
                  ) : smartReadingItems.length ? (
                    <div className="journey-smart-reading-list">
                      {smartReadingItems.slice(0, 4).map((item) => {
                        const progress = Math.min(100, Math.max(0, Number(item.progress) || 0));
                        return (
                          <button
                            type="button"
                            className="journey-smart-reading-row"
                            key={item._id || item.bookKey || item.title}
                            onClick={() => item.bookKey && navigate(`/smart-reading/${encodeURIComponent(item.bookKey)}`)}
                            disabled={!item.bookKey}
                          >
                            <span className="journey-smart-reading-icon"><BookOpen size={21} /></span>
                            <span className="journey-smart-reading-copy">
                              <strong>{item.title || "Untitled resource"}</strong>
                              <small>{item.author || item.category || "LIBRIS reading resource"}</small>
                              <span className="journey-smart-reading-track"><i style={{ width: `${progress}%` }} /></span>
                              <small className="journey-smart-reading-meta"><span>{progress}% complete</span><span><Clock3 size={11} /> {formatTime(item.timeSpentSeconds || 0)} tracked</span></small>
                            </span>
                            <span className="journey-smart-reading-action">Continue <ArrowRight size={14} /></span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="journey-inline-empty journey-smart-reading-empty">
                      <span>Your smart reading sessions will appear here. Open a readable book to start tracking progress and use Ask LIBRIS.</span>
                      <button type="button" onClick={() => navigate("/explore")}>Find a book <ArrowRight size={14} /></button>
                    </div>
                  )}
                </section>

                <section className="journey-panel journey-paths-panel">
                  <div className="journey-section-heading"><div><p className="journey-section-kicker">LEARN AS YOU GO</p><h2><GraduationCap size={20} /> Learning milestones</h2></div><button type="button" className="journey-text-link" onClick={() => navigate("/learning-paths")}>View paths <ArrowRight size={14} /></button></div>
                  {activePaths.length ? <div className="journey-path-list">{activePaths.map((path) => <button type="button" className="journey-path-row" key={path._id} onClick={() => navigate("/learning-paths")}><span className="journey-path-icon"><GraduationCap size={20} /></span><span className="journey-path-copy"><strong>{path.title}</strong><small>{path.goal || "Personal learning goal"} · {path.stages || 0} stages</small><span className="journey-path-track"><i style={{ width: `${Math.min(100, Math.max(0, Number(path.progress) || 0))}%` }} /></span></span><b>{Math.round(Number(path.progress) || 0)}%</b><ArrowRight size={15} /></button>)}</div> : <div className="journey-inline-empty"><span>No learning paths yet</span><button type="button" onClick={() => navigate("/learning-paths")}>Build your first path <ArrowRight size={14} /></button></div>}
                </section>
              </>
            )}
          </div>

          <aside className="journey-side-column">
            <section className="journey-panel journey-insights-panel">
              <div className="journey-side-heading"><h2>Reading Insights</h2><span>All time</span></div>
              <div className="journey-insights-content"><ProgressRing value={readingCompletion} /><div className="journey-insight-metrics"><div><BookOpen size={21} /><span><strong>{booksCompleted}</strong><small>Books completed</small></span></div><div><Clock3 size={21} /><span><strong>{formatTime(stats.readingTimeSeconds)}</strong><small>Time spent</small></span></div><div><Flame size={21} /><span><strong>{stats.readingStreak || 0}</strong><small>Day streak</small></span></div></div></div>
              <blockquote className="journey-quote"><span>“</span><p>A reader lives a thousand lives before he dies.</p><small>— George R. R. Martin</small><span className="journey-quote-end">”</span></blockquote>
            </section>

            <section className="journey-panel journey-achievements-panel">
              <div className="journey-side-heading"><h2>Achievements</h2><span>{unlockedAchievements}/{achievements.length} unlocked</span></div>
              <div className="journey-achievement-grid">{achievements.map((achievement) => <Achievement key={achievement.title} {...achievement} />)}</div>
            </section>

            <section className="journey-panel journey-goals-panel">
              <div className="journey-side-heading"><h2>Reading Goals</h2><button type="button" onClick={() => navigate("/my-library")}>My library <ArrowRight size={13} /></button></div>
              <div className="journey-goal-content"><ProgressRing value={learningProgress} /><div><strong>{learningProgress}%</strong><span>Learning progress</span><small>{stats.learningMilestones || 0} milestones completed</small></div></div>
              <div className="journey-goal-footer"><span><Target size={15} /> Keep your momentum</span><button type="button" onClick={() => navigate("/learning-paths")}>Continue learning <ArrowRight size={14} /></button></div>
            </section>

            <section className="journey-mini-banner"><div className="journey-mini-spark"><Sparkles size={19} /></div><h2>Every page moves you forward.</h2><p>Small reading moments become big discoveries.</p><button type="button" onClick={() => navigate("/explore")}>Explore books <ArrowRight size={14} /></button><Moon className="journey-banner-moon" size={48} aria-hidden="true" /></section>
          </aside>
        </main>
      </div>
    </div>
  );
}
