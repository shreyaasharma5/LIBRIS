import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, BookOpen } from "lucide-react";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f5f1e8] px-5 py-12 text-[#332820]">
      <section className="w-full max-w-xl rounded-[2rem] border border-[#ded4c5] bg-[#fffdf7] p-8 text-center shadow-book sm:p-12">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f1e6d8] text-[#88442f]">
          <BookOpen size={26} />
        </div>
        <p className="mt-6 text-xs font-bold uppercase tracking-[0.2em] text-[#88442f]">Page not found</p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">This page isn't on our shelves.</h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-[#796c60]">The link may be outdated, or the page may have moved. Head back to LIBRIS and continue discovering.</p>
        <Link to="/home" className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#88442f] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#713723]">
          <ArrowLeft size={16} /> Back to LIBRIS
        </Link>
      </section>
    </main>
  );
}
