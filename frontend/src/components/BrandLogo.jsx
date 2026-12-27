import React, { useId } from 'react';

/**
 * Custom Legal Docs Demystifier Logo:
 * Emerald-Teal rounded squircle with Warm Amber-Gold ring,
 * crisp document sheet + magnifying glass lens & AI sparkle —
 * literally depicting "demystifying documents with AI".
 */
const BrandLogo = ({ size = 36, className = '' }) => {
  const uid = useId().replace(/:/g, '');
  const bgId = `lddBg-${uid}`;
  const goldId = `lddGold-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Legal Docs Demystifier Logo"
    >
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#042f2e" />
          <stop offset="55%" stopColor="#0f766e" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
        <linearGradient id={goldId} x1="10" y1="8" x2="42" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="55%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>

      {/* Rounded emblem */}
      <rect x="2" y="2" width="44" height="44" rx="13" fill={`url(#${bgId})`} stroke={`url(#${goldId})`} strokeWidth="2" />

      {/* Document sheet with folded corner */}
      <path
        d="M14 11.5C14 10.67 14.67 10 15.5 10H26.5L32.5 16V34.5C32.5 35.33 31.83 36 31 36H15.5C14.67 36 14 35.33 14 34.5V11.5Z"
        fill="#f0fdfa"
        fillOpacity="0.96"
      />
      <path d="M26.5 10V15.2C26.5 15.64 26.86 16 27.3 16H32.5L26.5 10Z" fill="#99f6e4" />

      {/* Crisp document lines */}
      <rect x="17.5" y="18.5" width="9" height="2" rx="1" fill="#0f766e" />
      <rect x="17.5" y="23" width="11" height="2" rx="1" fill="#14b8a6" />
      <rect x="17.5" y="27.5" width="6.5" height="2" rx="1" fill="#5eead4" />

      {/* Magnifying lens highlighting / demystifying the document */}
      <circle cx="29.5" cy="29.5" r="7" fill="#042f2e" fillOpacity="0.88" stroke={`url(#${goldId})`} strokeWidth="2.4" />
      <path d="M34.8 34.8L38.8 38.8" stroke={`url(#${goldId})`} strokeWidth="2.8" strokeLinecap="round" />

      {/* Tiny 4-point AI sparkle inside lens */}
      <path
        d="M29.5 25.8L30.4 28.6L33.2 29.5L30.4 30.4L29.5 33.2L28.6 30.4L25.8 29.5L28.6 28.6L29.5 25.8Z"
        fill="#fef08a"
      />
    </svg>
  );
};

export default BrandLogo;
