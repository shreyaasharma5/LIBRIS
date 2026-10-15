import React from "react";

/** One canonical LIBRIS wordmark used throughout the application. */
export default function LibrisLogo({ className = "" }) {
  return (
    <span className={`libris-logo-lockup ${className}`.trim()} aria-label="LIBRIS">
      <img className="libris-logo-mark" src="/libris-mark.png" alt="" aria-hidden="true" />
      <span className="libris-logo-word">ibris<span className="libris-logo-dot">.</span></span>
    </span>
  );
}
