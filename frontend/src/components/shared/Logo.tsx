import React from 'react';

/**
 * NovaLearn mark: the learner (an amber four-point star) linked to two
 * nearby courses, the same picture the home page map draws.
 * Inline SVG, so it never depends on an image path or the deployment base URL.
 * Keep public/favicon.svg in sync with this drawing.
 */
const Logo: React.FC<{ className?: string; title?: string }> = ({ className = 'h-8 w-8', title }) => (
  <svg
    viewBox="0 0 32 32"
    className={className}
    role={title ? 'img' : undefined}
    aria-hidden={title ? undefined : true}
    aria-label={title}
    xmlns="http://www.w3.org/2000/svg"
  >
    <rect width="32" height="32" rx="8" fill="#161A33" />
    <path d="M13 19 L23.5 9.5 M13 19 L25 20.5" stroke="#9DA8EB" strokeWidth="1.3" strokeLinecap="round" strokeDasharray="0.1 2.6" />
    <circle cx="23.5" cy="9.5" r="2.4" fill="#C4CBF4" />
    <circle cx="25" cy="20.5" r="1.6" fill="#7180E0" />
    <path
      d="M13 10.5 C13.7 16.6 15.4 18.3 21.5 19 C15.4 19.7 13.7 21.4 13 27.5 C12.3 21.4 10.6 19.7 4.5 19 C10.6 18.3 12.3 16.6 13 10.5 Z"
      fill="#FFB547"
    />
  </svg>
);

export default Logo;
