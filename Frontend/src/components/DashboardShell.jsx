import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { BookOpen, Compass, LibraryBig, GraduationCap, Route, UserRound, LogOut, Search, Sparkles, ArrowRight } from "lucide-react";
import LibrisLogo from "./LibrisLogo";

const NAV_ITEMS = [
  { label: "Home", to: "/home", icon: BookOpen },
  { label: "Explore", to: "/explore", icon: Compass },
  { label: "My Library", to: "/my-library", icon: LibraryBig },
  { label: "Learning Paths", to: "/learning-paths", icon: GraduationCap },
  { label: "Journey", to: "/journey", icon: Route },
];

export default function DashboardShell({ children, context = "YOUR READING SPACE", active = "", className = "" }) {
  const navigate = useNavigate();
  const location = useLocation();
  const username = localStorage.getItem("username") || "Reader";
  const logout = () => { localStorage.clear(); navigate("/"); };
  return (
    <div className={`libris-home-shell libris-unified-shell ${className}`}>
      <aside className="libris-dashboard-sidebar">
        <button type="button" onClick={() => navigate("/home")} className="libris-dashboard-brand" aria-label="LIBRIS home"><LibrisLogo /></button>
        <p className="libris-sidebar-label">YOUR SPACE</p>
        <nav className="libris-sidebar-nav" aria-label="Main navigation">
          {NAV_ITEMS.map(({ label, to, icon: Icon }) => {
            const isActive = active === to || (!active && location.pathname === to);
            return <button key={to} type="button" onClick={() => navigate(to)} className={`libris-sidebar-link ${isActive ? "is-active" : ""}`} aria-current={isActive ? "page" : undefined}><Icon size={18} strokeWidth={1.8} /><span>{label}</span>{isActive && <span className="libris-sidebar-active-dot" />}</button>;
          })}
        </nav>
        <div className="libris-sidebar-bottom">
          <div className="libris-sidebar-ai-card"><span className="libris-ai-orb"><Sparkles size={18} /></span><p className="libris-sidebar-ai-title">A world of ideas awaits</p><p className="libris-sidebar-ai-copy">Discover a new book, keep your progress, and learn with LIBRIS.</p><button type="button" onClick={() => navigate("/explore")}>Explore LIBRIS <ArrowRight size={14} /></button></div>
          <button type="button" className="libris-sidebar-profile" onClick={() => navigate("/profile")}><span className="libris-sidebar-avatar"><UserRound size={17} /></span><span className="libris-sidebar-profile-copy"><strong>{username}</strong><small>Reader profile</small></span><ArrowRight size={15} /></button>
        </div>
      </aside>
      <div className="libris-home-main">
        <header className="libris-dashboard-topbar">
          <div className="libris-topbar-context"><span className="libris-status-pulse" /> {context}</div>
          <div className="libris-topbar-actions"><button type="button" className="libris-topbar-search" onClick={() => navigate("/explore")}><Search size={16} /><span>Search books, topics, authors...</span><kbd>⌘ K</kbd></button><button type="button" className="libris-topbar-icon" onClick={() => navigate("/profile")} aria-label="Open profile"><UserRound size={18} /></button><button type="button" className="libris-topbar-logout" onClick={logout}><LogOut size={15} /><span>Log out</span></button></div>
        </header>
        <div className="libris-unified-content">{children}</div>
      </div>
    </div>
  );
}
