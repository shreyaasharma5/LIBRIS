import React, { useEffect, useMemo, useState } from "react";
import { BookOpen } from "lucide-react";

/**
 * Resilient book-cover display:
 * 1. use the provider thumbnail returned by Google Books/Open Library;
 * 2. try the provider's external identifier when available;
 * 3. try Open Library's ISBN cover endpoint;
 * 4. show a designed title/author fallback.
 * A failed URL is attempted only once per render cycle.
 */
export default function BookCover({
  coverUrl,
  isbn,
  source,
  externalId,
  title = "Untitled",
  author = "Unknown author",
  className = "",
  imageClassName = "",
}) {
  const isbnClean = String(isbn || "").replace(/[^0-9Xx]/g, "");
  const candidates = useMemo(() => {
    const values = [coverUrl];
    if (String(source || "").toLowerCase().includes("google") && externalId) {
      values.push(`https://books.google.com/books/content?id=${encodeURIComponent(externalId)}&printsec=frontcover&img=1&zoom=2`);
    }
    if (String(source || "").toLowerCase().includes("openlibrary") && externalId) {
      values.push(`https://covers.openlibrary.org/b/olid/${encodeURIComponent(externalId)}-L.jpg?default=false`);
    }
    if (isbnClean) {
      values.push(`https://covers.openlibrary.org/b/isbn/${isbnClean}-L.jpg?default=false`);
    }
    return [...new Set(values.filter(Boolean))];
  }, [coverUrl, isbnClean, source, externalId]);

  const [candidateIndex, setCandidateIndex] = useState(0);
  const [failed, setFailed] = useState(candidates.length === 0);

  useEffect(() => {
    setCandidateIndex(0);
    setFailed(candidates.length === 0);
  }, [candidates]);

  const handleImageError = () => {
    if (candidateIndex + 1 < candidates.length) {
      setCandidateIndex((index) => index + 1);
    } else {
      setFailed(true);
    }
  };

  if (failed || !candidates[candidateIndex]) {
    return (
      <div
        role="img"
        aria-label={`Book cover for ${title} by ${author}`}
        className={`relative flex aspect-[2/3] min-w-0 flex-col justify-between overflow-hidden rounded-lg border border-[#d8c4aa] bg-gradient-to-br from-[#f5ead7] via-[#e8d5b8] to-[#c99b72] p-3 text-[#4b3024] shadow-sm ${className}`}
      >
        <div className="flex items-center justify-between opacity-80">
          <BookOpen size={17} strokeWidth={1.6} />
          <span className="text-[9px] uppercase tracking-[0.2em]">LIBRIS</span>
        </div>
        <div className="my-2 min-h-0">
          <div className="mb-2 h-px w-8 bg-[#8d4a31]" />
          <p className="line-clamp-4 break-words font-display text-sm font-semibold leading-tight">
            {title || "Untitled"}
          </p>
          <p className="mt-2 line-clamp-2 break-words text-[10px] leading-snug text-[#72503e]">
            {author || "Unknown author"}
          </p>
        </div>
        <div className="h-1 w-full rounded-full bg-[#8d4a31]/40" />
      </div>
    );
  }

  return (
    <img
      src={candidates[candidateIndex]}
      alt={`Cover of ${title || "book"}`}
      loading="lazy"
      className={`aspect-[2/3] object-cover ${className} ${imageClassName}`}
      onError={handleImageError}
    />
  );
}
