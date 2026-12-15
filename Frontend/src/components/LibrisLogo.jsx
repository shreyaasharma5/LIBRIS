export default function LibrisLogo({ className = "" }) {
  return (
    <span className={`libris-logo-lockup ${className}`.trim()} aria-label="LIBRIS">
      <img
        className="libris-logo-mark"
        src="/libris-mark.png"
        alt="LIBRIS logo"
        onError={(e) => console.error("LIBRIS logo failed to load:", e.currentTarget.src)}
      />
      <span className="libris-logo-word">
        ibris<span className="libris-logo-dot">.</span>
      </span>
    </span>
  );
}
