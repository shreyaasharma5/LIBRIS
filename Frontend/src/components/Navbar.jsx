import LibrisLogo from "./LibrisLogo";
import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { BookOpen, UserRound, LogOut, Compass, LibraryBig, Route, GraduationCap, Sparkles } from "lucide-react";

const NAV_ITEMS = [
  { to: "/home", label: "Home", icon: BookOpen },
  { to: "/explore", label: "Explore", icon: Compass },
  { to: "/my-library", label: "My Library", icon: LibraryBig },
  { to: "/learning-paths", label: "Learning Paths", icon: GraduationCap },
  { to: "/journey", label: "Journey", icon: Route },
];

function Navbar({ username }) {
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    localStorage.clear();
    navigate("/");
  };

  return (
    <header className="libris-navbar sticky top-0 z-40 border-b backdrop-blur-xl">
      <div className="mx-auto flex min-h-[76px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link to="/home" className="libris-brand flex shrink-0 items-center gap-2.5" aria-label="Libris home">
          <LibrisLogo />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
            const active = location.pathname === to || (to === "/my-library" && location.pathname === "/wishlist") || (to === "/smart-reading" && location.pathname.startsWith("/smart-reading/"));
            return (
              <Link key={to} to={to} className={`libris-nav-link ${active ? "is-active" : ""}`}>
                <Icon size={15} strokeWidth={1.8} />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <Link to="/profile" className="libris-user-link" aria-label="Open profile">
            <span className="libris-user-avatar"><UserRound size={17} /></span>
            <span className="hidden max-w-[110px] truncate text-sm sm:inline">{username || "Reader"}</span>
          </Link>
          <button type="button" onClick={handleLogout} className="libris-logout" title="Log out">
            <LogOut size={15} />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
      <nav className="libris-mobile-nav flex gap-1 overflow-x-auto px-3 pb-3 lg:hidden" aria-label="Mobile navigation">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
          const active = location.pathname === to || (to === "/smart-reading" && location.pathname.startsWith("/smart-reading/"));
          return (
            <Link key={to} to={to} className={`libris-mobile-link ${active ? "is-active" : ""}`}>
              <Icon size={15} />{label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}

export default Navbar;
