import LibrisLogo from "../components/LibrisLogo";
import React, { useEffect, useMemo, useState } from "react";
import {
  User, Mail, ShieldCheck, CalendarDays, BookOpen, Heart, Clock3,
  History, Pencil, Save, X, Sparkles, Library, CheckCircle2, ArrowRight,
  Loader2, Home, Compass, LibraryBig, Route, GraduationCap, Settings,
  Search, Bell, Sun, Flame, Star, Bookmark, ChevronDown, Quote, Target,
  CircleUserRound, LogOut, BookMarked, Activity, Menu
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";

const API = import.meta.env.VITE_API_URL || "http://localhost:5001";

const NAV_ITEMS = [
  { to: "/home", label: "Home", icon: Home },
  { to: "/explore", label: "Explore", icon: Compass },
  { to: "/my-library", label: "My Library", icon: LibraryBig },
  { to: "/learning-paths", label: "Learning Paths", icon: GraduationCap },
  { to: "/journey", label: "Journey", icon: Route },
];

const cx = (...classes) => classes.filter(Boolean).join(" ");

function Panel({ children, className = "" }) {
  return <section className={cx("profile-panel", className)}>{children}</section>;
}

function PanelHeading({ eyebrow, title, icon: Icon, action }) {
  return (
    <div className="profile-panel-heading">
      <div className="min-w-0">
        {eyebrow && <p className="profile-eyebrow">{eyebrow}</p>}
        <h2>{title}</h2>
      </div>
      {action || (Icon ? <Icon className="profile-heading-icon" size={21} /> : null)}
    </div>
  );
}

function EmptyState({ icon: Icon, title, detail }) {
  return (
    <div className="profile-empty">
      <Icon size={29} />
      <strong>{title}</strong>
      <span>{detail}</span>
    </div>
  );
}

const Profile = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [profile, setProfile] = useState(null);
  const [wishlist, setWishlist] = useState([]);
  const [externalWishlist, setExternalWishlist] = useState([]);
  const [currentlyBorrowing, setCurrentlyBorrowing] = useState([]);
  const [previouslyBorrowed, setPreviouslyBorrowed] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editing, setEditing] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [form, setForm] = useState({ name: "", email: "" });
  const token = localStorage.getItem("token");

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      try {
        if (!token) {
          navigate("/");
          return;
        }
        const headers = {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        };
        // Render the profile shell immediately; fetch the core profile first so the
        // user's name appears without waiting for slower library-side endpoints.
        const profileResponse = await fetch(`${API}/api/auth/profile`, { headers });
        if (!profileResponse.ok) throw new Error("Unable to load profile");
        const profileData = await profileResponse.json();
        if (!active) return;
        setProfile(profileData.user);
        setForm({
          name: profileData.user?.name || "",
          email: profileData.user?.email || "",
        });

        // These are secondary panels. Load them in parallel without blocking the
        // profile page itself from rendering.
        const [wishlistResponse, booksResponse, requestResponse] = await Promise.all([
          fetch(`${API}/api/wishlist`, { headers }),
          fetch(`${API}/api/request/mybooks`, { headers }),
          fetch(`${API}/api/request/status`, { headers }),
        ]);
        const wishlistData = wishlistResponse.ok ? await wishlistResponse.json() : {};
        const booksData = booksResponse.ok ? await booksResponse.json() : {};
        const requestData = requestResponse.ok ? await requestResponse.json() : {};
        if (!active) return;
        setWishlist(Array.isArray(wishlistData.wishlist) ? wishlistData.wishlist : []);
        setExternalWishlist(Array.isArray(wishlistData.externalWishlist) ? wishlistData.externalWishlist : []);
        setCurrentlyBorrowing(Array.isArray(booksData.currentlyBorrowing) ? booksData.currentlyBorrowing : []);
        setPreviouslyBorrowed(Array.isArray(booksData.previouslyBorrowed) ? booksData.previouslyBorrowed : []);
        setRequests(Array.isArray(requestData.requests) ? requestData.requests : []);
      } catch (err) {
        console.error("Profile loading error:", err);
        if (active) setError("Unable to load your profile right now.");
      } finally {
        if (active) setLoading(false);
      }
    };
    loadProfile();
    return () => { active = false; };
  }, [navigate, token]);

  const formatDate = (date) => {
    if (!date) return "—";
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return "—";
    return parsed.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  };

  const memberSince = profile?.createdAt
    ? new Date(profile.createdAt).toLocaleDateString("en-IN", { month: "long", year: "numeric" })
    : "LIBRIS member";
  const totalWishlist = wishlist.length + externalWishlist.length;
  const pendingRequests = requests.filter((item) => String(item.status).toLowerCase() === "pending").length;
  const totalBooks = currentlyBorrowing.length + previouslyBorrowed.length;
  const initials = useMemo(() => {
    const name = profile?.name || localStorage.getItem("username") || "Reader";
    return name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join("");
  }, [profile]);
  const activityItems = useMemo(() => {
    const items = [
      ...currentlyBorrowing.map((book) => ({
        key: `current-${book.bookId || book.title}`,
        title: book.title || "A book in your shelf",
        subtitle: "Currently borrowing",
        date: book.borrowedAt || book.createdAt || book.dueDate,
        type: "reading",
      })),
      ...previouslyBorrowed.map((book) => ({
        key: `returned-${book.bookId || book.title}-${book.returnedAt || ""}`,
        title: book.title || "A returned book",
        subtitle: "Returned a book",
        date: book.returnedAt,
        type: "completed",
      })),
      ...[...wishlist, ...externalWishlist].map((book, index) => ({
        key: `saved-${book._id || book.externalId || book.title || index}`,
        title: book.title || "Saved book",
        subtitle: "Saved for later",
        date: book.updatedAt || book.createdAt,
        type: "saved",
      })),
    ];
    return items.sort((a, b) => {
      const aDate = a.date ? new Date(a.date).getTime() : 0;
      const bDate = b.date ? new Date(b.date).getTime() : 0;
      return bDate - aDate;
    }).slice(0, 4);
  }, [currentlyBorrowing, previouslyBorrowed, wishlist, externalWishlist]);

  const handleChange = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  const handleSave = async () => {
    try {
      setSaving(true); setError(""); setSuccess("");
      const response = await fetch(`${API}/api/auth/profile`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: form.name.trim(), email: form.email.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to update profile");
      setProfile(data.user);
      localStorage.setItem("username", data.user.name);
      setForm({ name: data.user.name, email: data.user.email });
      setEditing(false);
      setSuccess("Profile updated successfully.");
      window.setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      console.error("Profile update error:", err);
      setError(err.message || "Unable to update profile.");
    } finally {
      setSaving(false);
    }
  };

  const cancelEditing = () => {
    setEditing(false);
    setForm({ name: profile?.name || "", email: profile?.email || "" });
    setError("");
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate("/");
  };

  const displayName = profile?.name || localStorage.getItem("username") || "Reader";
  const genres = ["Fiction", "Self-help", "Mystery", "Romance", "Psychology", "Sci-Fi"];
  const achievements = [
    { icon: BookOpen, title: "Bookworm", detail: "Explore 10 books", tone: "violet" },
    { icon: Flame, title: "Streak Master", detail: "Build a reading streak", tone: "orange" },
    { icon: Star, title: "Genre Explorer", detail: "Discover 5 genres", tone: "cyan" },
    { icon: Moon, title: "Night Owl", detail: "Read after midnight", tone: "pink" },
    { icon: Pencil, title: "Review Pro", detail: "Write 5 reviews", tone: "blue" },
    { icon: Target, title: "Goal Getter", detail: "Complete a reading goal", tone: "gold" },
  ];

  return (
    <div className="profile-app">
      <aside className={cx("profile-sidebar", mobileNavOpen && "is-open")}>
        <Link to="/home" className="profile-brand" aria-label="LIBRIS home">
          <LibrisLogo />
        </Link>

        <p className="profile-sidebar-label">YOUR SPACE</p>
        <nav className="profile-side-nav" aria-label="Main navigation">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
            const active = location.pathname === to || (to === "/smart-reading" && location.pathname.startsWith("/smart-reading"));
            return (
              <Link key={to} to={to} onClick={() => setMobileNavOpen(false)} className={cx("profile-side-link", active && "is-active")}>
                <Icon size={19} strokeWidth={1.8} /><span>{label}</span>
                {active && <span className="profile-active-dot" />}
              </Link>
            );
          })}
          <Link to="/profile" className="profile-side-link is-active" onClick={() => setMobileNavOpen(false)}>
            <CircleUserRound size={19} strokeWidth={1.8} /><span>Profile</span><span className="profile-active-dot" />
          </Link>
        </nav>

        <div className="profile-premium-card">
          <div className="profile-premium-icon"><Sparkles size={21} /></div>
          <strong>A world of ideas awaits</strong>
          <p>Your next favourite book is only a page away.</p>
          <Link to="/explore" className="profile-gradient-button">Explore books <ArrowRight size={15} /></Link>
        </div>

        <div className="profile-sidebar-user">
          <div className="profile-avatar-small">{initials}</div>
          <div className="min-w-0 flex-1">
            <strong>{displayName}</strong>
            <span>Reader profile</span>
          </div>
          <button aria-label="Log out" title="Log out" onClick={handleLogout}><LogOut size={16} /></button>
        </div>
      </aside>

      <div className="profile-main">
        <header className="profile-topbar">
          <button className="profile-mobile-menu" onClick={() => setMobileNavOpen(!mobileNavOpen)} aria-label="Toggle navigation"><Menu size={20} /></button>
          <div className="profile-topbar-context"><span className="profile-live-dot" /> YOUR PERSONAL LIBRARY</div>
          <div className="profile-topbar-actions">
            <label className="profile-search"><Search size={17} /><input aria-label="Search LIBRIS" placeholder="Search books, topics, authors…" onKeyDown={(e) => { if (e.key === "Enter" && e.currentTarget.value.trim()) navigate(`/explore?q=${encodeURIComponent(e.currentTarget.value.trim())}`); }} /><kbd>↵</kbd></label>
            <button className="profile-icon-button" aria-label="Notifications" title="Notifications"><Bell size={18} /></button>
            <button className="profile-icon-button" aria-label="Appearance" title="Dark appearance"><Sun size={18} /></button>
            <button className="profile-top-avatar" onClick={() => setEditing(true)} aria-label="Edit profile">{initials.slice(0, 1)}</button>
          </div>
        </header>

        <main className="profile-content">
          <div className="profile-page-intro">
            <div>
              <p className="profile-eyebrow"><Sparkles size={14} /> YOUR READING SPACE</p>
              <h1>Reader Profile</h1>
              <p className="profile-intro-copy">Your reading life, saved books and library activity — all in one place.</p>
            </div>
            <button className="profile-outline-button" onClick={() => { setEditing(true); setError(""); setSuccess(""); }}><Pencil size={15} /> Edit profile</button>
          </div>

          {loading && <div className="profile-sync-status" role="status"><span /> Syncing your reading activity…</div>}
          {error && <div className="profile-alert profile-alert-error">{error}</div>}
          {success && <div className="profile-alert profile-alert-success"><CheckCircle2 size={17} />{success}</div>}

          <div className="profile-dashboard-grid">
            <div className="profile-main-column">
              <section className="profile-hero">
                <div className="profile-hero-stars" aria-hidden="true" />
                <div className="profile-hero-moon" aria-hidden="true">☾</div>
                <div className="profile-hero-top">
                  <div className="profile-avatar-large">{initials}</div>
                  <div className="profile-hero-identity">
                    <div className="profile-member-label"><Sparkles size={14} /> LIBRIS MEMBER</div>
                    <h2>{displayName} <button aria-label="Edit profile" onClick={() => setEditing(true)}><Pencil size={15} /></button></h2>
                    <div className="profile-hero-meta"><span>Book lover</span><i>•</i><span>Dreamer</span><i>•</i><span>Lifelong learner</span></div>
                    <p className="profile-hero-quote">“Just a reader who loves books, good stories<br className="hidden sm:block" /> and a better tomorrow.”</p>
                  </div>
                </div>
                <div className="profile-hero-stats">
                  <div><strong>{totalBooks}</strong><span>Books in library</span></div>
                  <div><strong>{totalWishlist}</strong><span>Wishlist</span></div>
                  <div><strong>{pendingRequests}</strong><span>Pending requests</span></div>
                  <div><strong>{previouslyBorrowed.length}</strong><span>Returned</span></div>
                </div>
              </section>

              {editing && (
                <Panel className="profile-edit-panel">
                  <div className="profile-panel-heading">
                    <div><p className="profile-eyebrow">ACCOUNT SETTINGS</p><h2>Edit your details</h2></div>
                    <button className="profile-icon-button" onClick={cancelEditing} aria-label="Cancel editing"><X size={18} /></button>
                  </div>
                  <div className="profile-edit-grid">
                    <label>Full name<input name="name" value={form.name} onChange={handleChange} autoComplete="name" /></label>
                    <label>Email address<input type="email" name="email" value={form.email} onChange={handleChange} autoComplete="email" /></label>
                  </div>
                  <div className="profile-edit-actions">
                    <button className="profile-secondary-button" onClick={cancelEditing}>Cancel</button>
                    <button className="profile-gradient-button" onClick={handleSave} disabled={saving}>{saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}{saving ? "Saving…" : "Save changes"}</button>
                  </div>
                </Panel>
              )}

              <Panel>
                <PanelHeading eyebrow="YOUR SHELF" title="Currently Reading" icon={BookOpen} action={<button className="profile-text-link" onClick={() => navigate("/my-library")}>View all <ArrowRight size={14} /></button>} />
                {currentlyBorrowing.length === 0 ? (
                  <EmptyState icon={BookOpen} title="Your shelf is waiting" detail="Books you borrow will appear here." />
                ) : (
                  <div className="profile-reading-list">
                    {currentlyBorrowing.slice(0, 3).map((book, index) => (
                      <article className="profile-reading-item" key={book.bookId || book._id || `${book.title}-${index}`}>
                        <div className="profile-book-cover-placeholder"><BookOpen size={23} /></div>
                        <div className="profile-reading-info">
                          <h3>{book.title || "Untitled book"}</h3><p>{book.author || "Unknown author"}</p>
                          <div className="profile-progress-track"><span style={{ width: `${book.progress || 0}%` }} /></div>
                          <div className="profile-reading-meta"><span>Due {formatDate(book.dueDate)}</span><span>{book.progress ? `${book.progress}% complete` : "In your library"}</span></div>
                        </div>
                        <button className="profile-small-icon-button" onClick={() => navigate("/my-library")} aria-label={`Open ${book.title || "book"} in My Library`}><Bookmark size={17} /></button>
                      </article>
                    ))}
                  </div>
                )}
              </Panel>

              <Panel>
                <PanelHeading eyebrow="YOUR JOURNEY" title="Recent Reading Activity" icon={Activity} action={<button className="profile-text-link" onClick={() => navigate("/journey")}>View journey <ArrowRight size={14} /></button>} />
                {activityItems.length === 0 ? (
                  <EmptyState icon={History} title="Your story starts here" detail="Borrow, return or save a book and your activity will appear here." />
                ) : (
                  <div className="profile-activity-list">
                    {activityItems.map((item) => (
                      <div className="profile-activity-item" key={item.key}>
                        <div className={cx("profile-activity-icon", item.type)}>{item.type === "saved" ? <Heart size={17} /> : item.type === "completed" ? <CheckCircle2 size={17} /> : <BookOpen size={17} />}</div>
                        <div className="min-w-0 flex-1"><p>{item.subtitle}</p><strong>{item.title}</strong></div>
                        <time>{item.date ? formatDate(item.date) : "In your library"}</time>
                      </div>
                    ))}
                  </div>
                )}
              </Panel>

              <Panel>
                <PanelHeading eyebrow="ACCOUNT" title="About Me" icon={User} action={<button className="profile-text-link" onClick={() => setEditing(true)}><Pencil size={14} /> Edit</button>} />
                <div className="profile-about-list">
                  <div><MapPinIcon /><span>Member since {memberSince}</span></div>
                  <div><BookOpen size={16} /><span>Reader at heart · {profile?.role || "LIBRIS member"}</span></div>
                  <div><Mail size={16} /><span className="break-all">{profile?.email || "No email added"}</span></div>
                  <div><Quote size={16} /><span>“Books are a uniquely portable magic.”</span></div>
                </div>
              </Panel>
            </div>

            <aside className="profile-right-column">
              <Panel>
                <PanelHeading eyebrow="YOUR INSIGHTS" title="Reading Stats" />
                <div className="profile-stats-content">
                  <div className="profile-donut" style={{ "--progress": `${totalBooks ? Math.min(100, Math.round((previouslyBorrowed.length / totalBooks) * 100)) : 0}%` }}>
                    <div><strong>{totalBooks ? Math.round((previouslyBorrowed.length / totalBooks) * 100) : 0}%</strong><span>Completed</span></div>
                  </div>
                  <div className="profile-stat-list">
                    <div><BookOpen className="violet" size={21} /><p><strong>{previouslyBorrowed.length}</strong><span>Books returned</span></p></div>
                    <div><Clock3 className="blue" size={21} /><p><strong>{currentlyBorrowing.length}</strong><span>Currently borrowing</span></p></div>
                    <div><Flame className="orange" size={21} /><p><strong>{pendingRequests}</strong><span>Pending requests</span></p></div>
                  </div>
                </div>
                <blockquote className="profile-quote-card"><Quote size={17} /><p>“A reader lives a thousand lives before he dies.”<span>— George R. R. Martin</span></p></blockquote>
              </Panel>

              <Panel>
                <PanelHeading eyebrow="YOUR TASTE" title="Favorite Genres" action={<button className="profile-text-link" onClick={() => navigate("/explore")}>Explore <ArrowRight size={14} /></button>} />
                <div className="profile-genre-list">
                  {genres.map((genre, index) => <button key={genre} className={`profile-genre genre-${index}`} onClick={() => navigate(`/explore?q=${encodeURIComponent(genre)}`)}>{genre}</button>)}
                </div>
                <p className="profile-note">Explore a genre to discover your next favourite read.</p>
              </Panel>

              <Panel>
                <PanelHeading eyebrow="KEEP GOING" title="Reading Goals" action={<button className="profile-text-link" onClick={() => navigate("/journey")}>Journey <ArrowRight size={14} /></button>} />
                <div className="profile-goal-card">
                  <div className="profile-goal-icon"><Target size={23} /></div>
                  <div className="min-w-0 flex-1"><strong>Build your reading habit</strong><p>{previouslyBorrowed.length} of 12 books returned</p><div className="profile-progress-track"><span style={{ width: `${Math.min(100, (previouslyBorrowed.length / 12) * 100)}%` }} /></div></div>
                  <span className="profile-goal-count">{Math.min(previouslyBorrowed.length, 12)}/12</span>
                </div>
              </Panel>

              <Panel>
                <PanelHeading eyebrow="MILESTONES" title="Achievements" action={<button className="profile-text-link" onClick={() => navigate("/journey")}>View all <ArrowRight size={14} /></button>} />
                <div className="profile-achievement-grid">
                  {achievements.map(({ icon: Icon, title, detail, tone }) => <div className={`profile-achievement ${tone}`} key={title}><div><Icon size={21} /></div><strong>{title}</strong><span>{detail}</span></div>)}
                </div>
              </Panel>

              <Panel>
                <PanelHeading eyebrow="SAVED FOR LATER" title="Your Wishlist" action={<button className="profile-text-link" onClick={() => navigate("/my-library?tab=saved")}>View all <ArrowRight size={14} /></button>} />
                {totalWishlist === 0 ? <EmptyState icon={Heart} title="Nothing saved yet" detail="Save books you want to revisit." /> : (
                  <div className="profile-wishlist-list">
                    {[...wishlist, ...externalWishlist].slice(0, 3).map((book, index) => {
                      const title = book.title || "Saved book";
                      const cover = book.coverImageUrl || book.coverImage || "";
                      return <button key={book._id || book.externalId || `${title}-${index}`} onClick={() => navigate("/my-library?tab=saved")} className="profile-wishlist-item">
                        <div>{cover ? <img src={cover} alt="" onError={(event) => { event.currentTarget.style.display = "none"; }} /> : <BookOpen size={19} />}</div>
                        <span><strong>{title}</strong><small>{book.author || "Unknown author"}</small></span><ArrowRight size={14} />
                      </button>;
                    })}
                  </div>
                )}
              </Panel>
            </aside>
          </div>

          <footer className="profile-footer"><Sparkles size={17} /><span>Your LIBRIS space, a little more personal with every book.</span><span className="profile-member-badge"><ShieldCheck size={14} /> {profile?.role || "Reader"} member</span></footer>
        </main>
      </div>

      <style>{`
        .profile-app{--p-bg:#06101f;--p-sidebar:#06101d;--p-surface:#09182b;--p-card:#0a1a2e;--p-card2:#0d2038;--p-line:#1d3555;--p-text:#edf3ff;--p-muted:#9eafce;--p-dim:#7186a9;--p-violet:#8b5cf6;--p-blue:#1689f9;min-height:100vh;display:flex;background:var(--p-bg);color:var(--p-text);font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;font-size:14px}
        .profile-app *{box-sizing:border-box}
        .profile-app button,.profile-app input{font:inherit}
        .profile-app button{cursor:pointer}
        .profile-sidebar{width:242px;flex:0 0 242px;min-height:100vh;background:var(--p-sidebar);border-right:1px solid #1a2c46;padding:24px 16px 16px;display:flex;flex-direction:column;position:sticky;top:0;height:100vh;z-index:30}
        .profile-brand{display:flex;align-items:center;gap:10px;padding:0 8px 30px;text-decoration:none;color:#f7f9ff;font-size:22px;font-weight:800;letter-spacing:-.04em}
        .profile-brand-icon{display:none}
        .profile-brand-dot{color:#36b9ff}
        .profile-sidebar-label{font-size:10px;letter-spacing:.18em;font-weight:800;color:#6f85aa;padding:0 12px;margin:0 0 12px}
        .profile-side-nav{display:grid;gap:5px}
        .profile-side-link{height:45px;display:flex;align-items:center;gap:13px;padding:0 13px;border-radius:11px;color:#b3c2dc;text-decoration:none;border:1px solid transparent;transition:background .18s,border-color .18s,color .18s;font-size:13px;font-weight:600}
        .profile-side-link:hover{background:#101f39;color:white}
        .profile-side-link.is-active{background:linear-gradient(105deg,#31218b66,#172d59aa);border-color:#493eb1;color:#fff;box-shadow:inset 3px 0 #8b5cf6}
        .profile-side-link.is-active svg{color:#b8a4ff}
        .profile-active-dot{width:5px;height:5px;background:#a78bfa;border-radius:50%;margin-left:auto}
        .profile-premium-card{margin-top:auto;padding:17px 14px 15px;border:1px solid #35307b;border-radius:15px;background:radial-gradient(circle at 100% 0%,#4732a2aa,transparent 54%),linear-gradient(145deg,#1a2052,#091b3d);margin-bottom:18px}
        .profile-premium-icon{width:36px;height:36px;border-radius:10px;display:grid;place-items:center;color:#c3b4ff;background:#6e52dc3b;margin-bottom:13px}
        .profile-premium-card strong{display:block;font-size:13px;color:#f5f4ff}
        .profile-premium-card p{font-size:11px;line-height:1.55;color:#aebde4;margin:7px 0 13px}
        .profile-gradient-button{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:10px 14px;border:0;border-radius:9px;color:white;text-decoration:none;background:linear-gradient(100deg,#763df4,#168cf4);font-weight:750;font-size:12px;box-shadow:0 5px 20px #4d48ff2b}
        .profile-gradient-button:disabled{opacity:.55;cursor:wait}
        .profile-sidebar-user{display:flex;align-items:center;gap:10px;padding:14px 4px 0;border-top:1px solid #1b2b43}
        .profile-avatar-small{width:37px;height:37px;flex:0 0 37px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(145deg,#364e8e,#7c3aed);border:1px solid #6c81d8;font-weight:800;color:#fff}
        .profile-sidebar-user strong,.profile-sidebar-user span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        .profile-sidebar-user strong{font-size:12px;color:#f0f4ff}
        .profile-sidebar-user span{font-size:10px;color:#7f94b7;margin-top:3px}
        .profile-sidebar-user button{border:0;background:transparent;color:#91a5c8;padding:7px;border-radius:8px}
        .profile-sidebar-user button:hover{background:#182744;color:white}
        .profile-main{min-width:0;flex:1}
        .profile-topbar{height:66px;border-bottom:1px solid #192d49;background:#071426eF;display:flex;align-items:center;justify-content:space-between;gap:20px;padding:0 30px;position:sticky;top:0;z-index:20;backdrop-filter:blur(18px)}
        .profile-topbar-context{display:flex;align-items:center;gap:9px;color:#7e93b8;font-size:10px;letter-spacing:.15em;font-weight:800}
        .profile-live-dot{width:7px;height:7px;border-radius:50%;background:#28d7b0;box-shadow:0 0 10px #28d7b077}
        .profile-topbar-actions{display:flex;align-items:center;gap:9px}
        .profile-search{height:38px;width:min(340px,32vw);display:flex;align-items:center;gap:9px;padding:0 11px;border:1px solid #243956;background:#0c1a2d;border-radius:10px;color:#8498b9}
        .profile-search input{background:transparent;outline:0;border:0;color:#eaf1ff;min-width:0;width:100%;font-size:11px}
        .profile-search input::placeholder{color:#7e90ad}
        .profile-search kbd{font-size:10px;border:1px solid #2c3f5e;border-radius:5px;padding:2px 5px;color:#91a4c3;white-space:nowrap}
        .profile-icon-button,.profile-top-avatar,.profile-mobile-menu{height:37px;width:37px;border:1px solid #243754;background:#0c1a2d;color:#b4c3df;border-radius:10px;display:grid;place-items:center}
        .profile-icon-button:hover,.profile-top-avatar:hover{border-color:#6e5bd5;color:white}
        .profile-top-avatar{border-radius:50%;background:linear-gradient(135deg,#6536d7,#166ce5);color:white;font-weight:800}
        .profile-mobile-menu{display:none}
        .profile-content{max-width:1700px;margin:0 auto;padding:28px 30px 24px}
        .profile-page-intro{display:flex;justify-content:space-between;align-items:flex-end;gap:20px;margin-bottom:22px}
        .profile-eyebrow{display:flex;align-items:center;gap:7px;color:#a78bfa;font-size:10px;letter-spacing:.15em;font-weight:800;margin:0 0 8px}
        .profile-page-intro h1{font-size:clamp(25px,2.4vw,34px);line-height:1.15;letter-spacing:-.035em;font-weight:800;margin:0;color:#f3f6ff}
        .profile-intro-copy{font-size:12px;color:#8fa2c3;margin:8px 0 0;line-height:1.6}
        .profile-outline-button,.profile-secondary-button{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:10px 14px;border:1px solid #304666;border-radius:9px;background:#0c1c31;color:#dce6fb;font-size:12px;font-weight:700;white-space:nowrap}
        .profile-outline-button:hover,.profile-secondary-button:hover{background:#142744;border-color:#6554c9}
        .profile-dashboard-grid{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(290px,.9fr);gap:18px;align-items:start}
        .profile-main-column,.profile-right-column{display:grid;gap:17px;min-width:0}
        .profile-hero{position:relative;overflow:hidden;border:1px solid #2b4d9c;border-radius:15px;padding:25px 26px 20px;background:radial-gradient(ellipse at 80% 0%,#372c91aa,transparent 48%),linear-gradient(118deg,#0c2a68 0%,#101d52 50%,#071d3b 100%);box-shadow:0 12px 35px #02071340}
        .profile-hero:before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,#071a3a00 45%,#051a35dd 100%),radial-gradient(circle at 20% 10%,#a7b9ff44 0 1px,transparent 1.5px),radial-gradient(circle at 44% 22%,#a7b9ff44 0 1px,transparent 1.5px),radial-gradient(circle at 66% 15%,#a7b9ff55 0 1px,transparent 1.5px),radial-gradient(circle at 91% 28%,#a7b9ff55 0 1px,transparent 1.5px);background-size:auto,80px 75px,115px 90px,130px 110px,90px 95px;pointer-events:none}
        .profile-hero-stars{position:absolute;right:-8%;bottom:-95px;width:55%;height:190px;background:linear-gradient(145deg,#102d69,#07152c 70%);clip-path:polygon(0 80%,12% 62%,24% 76%,39% 44%,52% 65%,64% 28%,78% 61%,90% 40%,100% 55%,100% 100%,0 100%);opacity:.7}
        .profile-hero-moon{position:absolute;right:25px;top:15px;color:#dce3ff;font-size:52px;line-height:1;text-shadow:0 0 25px #b8c7ff70}
        .profile-hero-top{position:relative;display:flex;align-items:center;gap:20px;z-index:1}
        .profile-avatar-large{width:91px;height:91px;flex:0 0 91px;border-radius:50%;display:grid;place-items:center;border:3px solid #7166ff;outline:1px solid #49a5ff;background:linear-gradient(145deg,#1e477b,#5736a6 55%,#0e284d);color:white;font-size:29px;font-weight:800;box-shadow:0 0 0 5px #091e4c80}
        .profile-hero-identity{min-width:0}
        .profile-member-label{display:flex;align-items:center;gap:6px;color:#b8c6ff;font-size:11px;font-weight:650;margin-bottom:5px}
        .profile-hero-identity h2{display:flex;align-items:center;gap:9px;font-size:clamp(22px,2.1vw,29px);line-height:1.2;font-weight:800;letter-spacing:-.03em;color:#fff;margin:0}
        .profile-hero-identity h2 button{border:0;background:transparent;color:#bdc9ed;padding:3px;display:grid;place-items:center}
        .profile-hero-meta{display:flex;align-items:center;flex-wrap:wrap;gap:9px;margin-top:7px;color:#c2cce9;font-size:11px}
        .profile-hero-meta i{font-style:normal;color:#7689bb}
        .profile-hero-quote{color:#c7d2ef;font-size:12px;line-height:1.6;margin:11px 0 0}
        .profile-hero-stats{position:relative;z-index:1;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-top:24px;padding-top:17px;border-top:1px solid #ffffff20}
        .profile-hero-stats div{text-align:center;min-width:0}
        .profile-hero-stats strong{display:block;font-size:20px;color:#fff;line-height:1.2}
        .profile-hero-stats span{display:block;color:#b4c3e8;font-size:10px;margin-top:5px}
        .profile-panel{min-width:0;border:1px solid #1d3554;border-radius:13px;background:linear-gradient(145deg,#0a1a2d,#081629);padding:18px;box-shadow:0 8px 24px #0209161f}
        .profile-panel-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:15px}
        .profile-panel-heading h2{font-size:17px;line-height:1.25;letter-spacing:-.02em;color:#f0f4ff;font-weight:750;margin:0}
        .profile-panel-heading .profile-eyebrow{font-size:9px;margin-bottom:5px}
        .profile-heading-icon{color:#52698e;flex-shrink:0}
        .profile-text-link{display:inline-flex;align-items:center;gap:5px;border:0;background:transparent;color:#a78bfa;font-size:11px;font-weight:700;white-space:nowrap}
        .profile-text-link:hover{color:#53b7ff}
        .profile-stats-content{display:flex;align-items:center;gap:18px;padding:3px 0 15px}
        .profile-donut{width:116px;height:116px;flex:0 0 116px;border-radius:50%;padding:8px;background:conic-gradient(from -90deg,#8148f7 0%,#258fff var(--progress),#182b4c var(--progress),#182b4c 100%);display:grid;place-items:center}
        .profile-donut>div{height:100%;width:100%;border-radius:50%;background:#09182b;display:flex;align-items:center;justify-content:center;flex-direction:column}
        .profile-donut strong{font-size:21px;color:#f6f8ff;line-height:1.2}
        .profile-donut span{font-size:10px;color:#93a8cc;margin-top:3px}
        .profile-stat-list{flex:1;display:grid;gap:15px;border-left:1px solid #203652;padding-left:17px;min-width:0}
        .profile-stat-list>div{display:flex;align-items:center;gap:10px;min-width:0}
        .profile-stat-list svg{flex-shrink:0}
        .profile-stat-list svg.violet{color:#8b78ff}.profile-stat-list svg.blue{color:#27a4ff}.profile-stat-list svg.orange{color:#ff854e}
        .profile-stat-list p{margin:0;min-width:0}
        .profile-stat-list strong,.profile-stat-list span{display:block}
        .profile-stat-list strong{font-size:14px;color:#f0f4ff}
        .profile-stat-list span{font-size:10px;color:#91a5c7;margin-top:3px}
        .profile-quote-card{display:flex;gap:9px;margin:0;padding:12px;border:1px solid #253d63;border-radius:9px;background:linear-gradient(110deg,#0c1d3b,#0a1930);color:#a78bfa}
        .profile-quote-card>svg{flex-shrink:0;fill:#a78bfa}
        .profile-quote-card p{margin:0;color:#c5d0e8;font-size:11px;line-height:1.55}
        .profile-quote-card span{display:block;color:#91a5c7;margin-top:4px}
        .profile-genre-list{display:flex;flex-wrap:wrap;gap:9px}
        .profile-genre{border-radius:999px;padding:8px 12px;font-size:11px;font-weight:650;border:1px solid #3d3b9c;background:#1b2050;color:#d7ceff;transition:.18s}
        .profile-genre:hover{transform:translateY(-1px);filter:brightness(1.2)}
        .profile-genre.genre-1{border-color:#236baf;background:#102c4c;color:#a9d9ff}.profile-genre.genre-2{border-color:#236d92;background:#0e3041;color:#8de7f2}.profile-genre.genre-3{border-color:#91458b;background:#351b45;color:#f2b8ff}.profile-genre.genre-4{border-color:#218b73;background:#103c3a;color:#9cf0d2}.profile-genre.genre-5{border-color:#5558a8;background:#20244d;color:#c5caff}
        .profile-note{font-size:10px;color:#7287a9;margin:12px 0 0}
        .profile-reading-list{display:grid;gap:10px}
        .profile-reading-item{display:flex;align-items:center;gap:13px;padding:12px;border:1px solid #1e3657;border-radius:10px;background:#0b1b30;min-width:0}
        .profile-book-cover-placeholder{height:79px;width:54px;flex:0 0 54px;border-radius:6px;display:grid;place-items:center;color:#a7a1ff;border:1px solid #3a4e8b;background:linear-gradient(145deg,#132f68,#29205e 58%,#102441)}
        .profile-reading-info{flex:1;min-width:0}
        .profile-reading-info h3{font-size:13px;color:#eef3ff;font-weight:750;margin:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        .profile-reading-info>p{font-size:11px;color:#92a6c7;margin:4px 0 10px}
        .profile-progress-track{height:6px;border-radius:999px;background:#1b2e4b;overflow:hidden}
        .profile-progress-track span{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,#7d40f4,#199df7)}
        .profile-reading-meta{display:flex;justify-content:space-between;gap:8px;margin-top:7px;font-size:10px;color:#8197ba}
        .profile-small-icon-button{height:33px;width:33px;flex:0 0 33px;display:grid;place-items:center;border:1px solid #294263;border-radius:8px;background:#0d2038;color:#b7c7e7}
        .profile-small-icon-button:hover{color:#fff;border-color:#7662e8}
        .profile-activity-list{display:grid}
        .profile-activity-item{display:flex;align-items:center;gap:11px;padding:12px 0;border-bottom:1px solid #1b304c;min-width:0}
        .profile-activity-item:first-child{padding-top:0}.profile-activity-item:last-child{border-bottom:0;padding-bottom:0}
        .profile-activity-icon{width:35px;height:39px;flex:0 0 35px;border-radius:7px;display:grid;place-items:center;background:#152c4b;color:#8dbdff}
        .profile-activity-icon.saved{background:#321d47;color:#ef9cff}.profile-activity-icon.completed{background:#153c3b;color:#6de2be}
        .profile-activity-item p{font-size:10px;color:#879cbd;margin:0 0 3px}
        .profile-activity-item strong{display:block;color:#dfe8fa;font-size:11px;font-weight:650;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        .profile-activity-item time{font-size:10px;color:#7186a8;white-space:nowrap}
        .profile-about-list{display:grid;gap:11px}
        .profile-about-list>div{display:flex;align-items:flex-start;gap:9px;color:#9fb0ce;font-size:11px;line-height:1.5}
        .profile-about-list svg{color:#94a9d0;flex-shrink:0;margin-top:1px}
        .profile-goal-card{display:flex;align-items:center;gap:12px;padding:12px;border-radius:10px;background:#0c1d33;border:1px solid #1d3657}
        .profile-goal-icon{height:43px;width:43px;flex:0 0 43px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(145deg,#4935a4,#172b67);color:#c4b5fd}
        .profile-goal-card strong{font-size:11px;color:#eaf0ff}.profile-goal-card p{font-size:10px;color:#8ca2c5;margin:4px 0 9px}
        .profile-goal-count{font-size:10px;color:#c3d1ed;white-space:nowrap}
        .profile-achievement-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:17px 8px}
        .profile-achievement{text-align:center;min-width:0}
        .profile-achievement>div{height:47px;width:47px;margin:0 auto 7px;border-radius:15px;display:grid;place-items:center;border:1px solid #6d5ce2;background:linear-gradient(145deg,#312b7c,#17264b);color:#c6bcff;transform:rotate(0deg)}
        .profile-achievement.orange>div{border-color:#bb7846;background:linear-gradient(145deg,#683e28,#382544);color:#ffb568}
        .profile-achievement.cyan>div{border-color:#248ca5;background:linear-gradient(145deg,#124e68,#18304b);color:#62e8f3}
        .profile-achievement.pink>div{border-color:#a456ba;background:linear-gradient(145deg,#4c236c,#22234b);color:#e4a4ff}
        .profile-achievement.blue>div{border-color:#5e77d2;background:linear-gradient(145deg,#263c89,#19264d);color:#a9c1ff}
        .profile-achievement.gold>div{border-color:#b58c3d;background:linear-gradient(145deg,#6c4c20,#382d35);color:#ffd36e}
        .profile-achievement strong,.profile-achievement span{display:block}
        .profile-achievement strong{font-size:10px;color:#dfe7fb;white-space:nowrap}
        .profile-achievement span{font-size:9px;color:#8297b8;margin-top:4px;line-height:1.35}
        .profile-wishlist-list{display:grid;gap:9px}
        .profile-wishlist-item{display:flex;align-items:center;gap:10px;width:100%;text-align:left;border:1px solid #1c3553;background:#0b1b30;border-radius:9px;padding:8px;color:#8fa4c5}
        .profile-wishlist-item:hover{border-color:#6253bf;background:#101f3b}
        .profile-wishlist-item>div{height:48px;width:36px;flex:0 0 36px;border-radius:5px;background:#152b4b;display:grid;place-items:center;overflow:hidden}
        .profile-wishlist-item img{height:100%;width:100%;object-fit:cover}
        .profile-wishlist-item span{flex:1;min-width:0}
        .profile-wishlist-item strong,.profile-wishlist-item small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        .profile-wishlist-item strong{font-size:11px;color:#e1eafa}.profile-wishlist-item small{font-size:10px;color:#8499ba;margin-top:4px}
        .profile-empty{min-height:135px;border:1px dashed #2b4261;border-radius:10px;background:#0a1a2d;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:8px;text-align:center;padding:22px;color:#657fa5}
        .profile-empty strong{font-size:12px;color:#dce6f8}.profile-empty span{font-size:11px;color:#8297b8}
        .profile-edit-panel{border-color:#5143a1}
        .profile-edit-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}
        .profile-edit-grid label{display:grid;gap:7px;font-size:11px;font-weight:700;color:#9eb1d2}
        .profile-edit-grid input{height:42px;width:100%;padding:0 12px;border:1px solid #2a4264;border-radius:8px;background:#071629;color:#f3f6ff;outline:0}
        .profile-edit-grid input:focus{border-color:#8b5cf6;box-shadow:0 0 0 3px #8b5cf626}
        .profile-edit-actions{display:flex;justify-content:flex-end;gap:9px;margin-top:16px}
        .profile-alert{padding:12px 14px;border-radius:9px;margin-bottom:16px;font-size:12px}
        .profile-alert-error{border:1px solid #783548;background:#341725;color:#ffb6c5}
        .profile-alert-success{display:flex;align-items:center;gap:8px;border:1px solid #1f6c5c;background:#0c302d;color:#9df0d1}
        .profile-footer{display:flex;align-items:center;gap:10px;margin-top:18px;padding:14px 16px;border:1px solid #1d3554;border-radius:11px;background:linear-gradient(100deg,#111b3d,#0a1a2d);color:#9fb1d1;font-size:11px}
        .profile-footer>svg{color:#a78bfa}.profile-member-badge{margin-left:auto;display:flex;align-items:center;gap:6px;color:#c7b9ff;white-space:nowrap}
        .profile-sync-status{display:flex;align-items:center;gap:8px;margin:0 0 14px;padding:9px 12px;border:1px solid #1d3554;border-radius:10px;background:#0a1a2d;color:#91a8ce;font-size:11px}
        .profile-sync-status span{width:7px;height:7px;border-radius:50%;background:#38bdf8;box-shadow:0 0 0 4px #38bdf81c;animation:profile-sync-pulse 1.4s ease-in-out infinite}
        @keyframes profile-sync-pulse{50%{opacity:.4}}
        .profile-loading-screen{min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:15px;background:#06101f;color:#8fa2c3;font:13px system-ui}
        .profile-loading-mark{width:52px;height:52px;display:grid;place-items:center;border:1px solid #4c45a4;border-radius:15px;color:#c4b5fd;background:linear-gradient(145deg,#202a68,#102542);box-shadow:0 0 40px #5c45dd22}
        @media(min-width:1500px){.profile-dashboard-grid{grid-template-columns:minmax(0,1.8fr) minmax(330px,.88fr)}.profile-content{padding-left:38px;padding-right:38px}.profile-panel{padding:20px}}
        @media(max-width:1100px){.profile-sidebar{width:215px;flex-basis:215px}.profile-topbar{padding:0 20px}.profile-content{padding:22px 20px}.profile-dashboard-grid{grid-template-columns:minmax(0,1.4fr) minmax(270px,.9fr)}.profile-hero{padding:21px}.profile-avatar-large{width:75px;height:75px;flex-basis:75px}.profile-stats-content{gap:12px}.profile-donut{width:95px;height:95px;flex-basis:95px}.profile-stat-list{padding-left:12px}}
        @media(max-width:850px){.profile-sidebar{position:fixed;left:0;top:0;transform:translateX(-102%);transition:transform .22s ease;box-shadow:20px 0 50px #0007}.profile-sidebar.is-open{transform:translateX(0)}.profile-mobile-menu{display:grid;flex-shrink:0}.profile-topbar{justify-content:flex-start}.profile-topbar-context{flex:1}.profile-search{width:min(280px,35vw)}.profile-dashboard-grid{grid-template-columns:minmax(0,1fr)}.profile-right-column{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}.profile-right-column>.profile-panel:first-child{grid-column:1/-1}}
        @media(max-width:560px){.profile-topbar{height:60px;padding:0 12px;gap:9px}.profile-topbar-context{font-size:8px;letter-spacing:.08em}.profile-topbar-actions{gap:5px}.profile-search{width:38px;padding:0 10px;justify-content:center}.profile-search input,.profile-search kbd{display:none}.profile-content{padding:18px 12px}.profile-page-intro{align-items:flex-start;flex-direction:column}.profile-outline-button{align-self:flex-start}.profile-hero{padding:18px 15px}.profile-hero-top{align-items:flex-start;gap:13px}.profile-avatar-large{width:61px;height:61px;flex-basis:61px;font-size:22px}.profile-hero-moon{font-size:38px;right:12px;top:10px}.profile-hero-identity h2{font-size:21px;max-width:100%;overflow-wrap:anywhere}.profile-hero-meta{gap:6px;font-size:9px}.profile-hero-quote{font-size:10px}.profile-hero-stats{grid-template-columns:repeat(2,minmax(0,1fr));row-gap:15px}.profile-hero-stats strong{font-size:18px}.profile-dashboard-grid{gap:12px}.profile-main-column,.profile-right-column{gap:12px}.profile-panel{padding:14px}.profile-panel-heading h2{font-size:15px}.profile-right-column{grid-template-columns:minmax(0,1fr)}.profile-right-column>.profile-panel:first-child{grid-column:auto}.profile-stats-content{justify-content:center}.profile-donut{width:105px;height:105px;flex-basis:105px}.profile-edit-grid{grid-template-columns:minmax(0,1fr)}.profile-reading-item{gap:9px;padding:9px}.profile-book-cover-placeholder{height:65px;width:45px;flex-basis:45px}.profile-reading-meta{font-size:9px}.profile-achievement-grid{gap:15px 5px}.profile-footer{align-items:flex-start;flex-wrap:wrap}.profile-member-badge{margin-left:0;width:100%}}
      `}</style>
    </div>
  );
};

function MapPinIcon() {
  return <span aria-hidden="true" style={{fontSize:15,lineHeight:1,color:"#94a9d0"}}>⌖</span>;
}

function Moon({ size = 20 }) {
  return <span style={{fontSize:size,lineHeight:1,color:"#c5b6ff"}}>☾</span>;
}

export default Profile;
