// One small drawing per city for the campaign map (SCREEN_SPEC section 6).
// Each is drawn in a box from -20 to 20, with the ground at y = 12, and clipped to a circle by its user.
import type { ReactNode } from 'react';

function Ground({ fill }: { fill: string }) {
  return <rect x="-21" y="11" width="42" height="12" fill={fill} />;
}

function Palm({ x, s }: { x: number; s: number }) {
  return (
    <g transform={`translate(${x} 0) scale(${s})`}>
      <path d="M0 13C1 5 0 -1 2 -7" stroke="#7a4b2a" strokeWidth="2.2" fill="none" />
      <path
        d="M2 -7C-3 -12 -8 -9 -9 -4C-6 -7 -2 -7 2 -7C7 -12 12 -9 12 -3C9 -7 6 -7 2 -7C0 -13 -4 -15 -7 -13C-3 -12 0 -10 2 -7C4 -13 8 -14 10 -13C7 -11 4 -10 2 -7Z"
        fill="#2f7d46"
      />
    </g>
  );
}

export const LANDMARKS: Record<string, ReactNode> = {
  BOS: (
    <>
      <rect x="-21" y="7" width="42" height="16" fill="#2f86b5" />
      <path d="M-16 14Q-12 5 0 6Q12 5 15 14Z" fill="#6b7c8f" />
      <path d="M-5 8L-3 -8H3L5 8Z" fill="#fff" />
      <path d="M-4.4 3L-3.9 -1H3.9L4.4 3Z" fill="#d7263d" />
      <rect x="-4" y="-13" width="8" height="5" fill="#ffdf8a" />
      <path d="M-5 -13L0 -18L5 -13Z" fill="#d7263d" />
    </>
  ),
  NYC: (
    <>
      <path d="M-19 12V0H-12V12ZM12 12V-3H18V12Z" fill="#7e93ac" />
      <path d="M-8 12V1H-5V-6H-3V-11H3V-6H5V1H8V12Z" fill="#e4d6be" />
      <path d="M0 -11H3V-6H5V1H8V12H0Z" fill="#b9a581" />
      <path d="M0 -11V-20" stroke="#8e9db0" strokeWidth="1.6" />
      <path d="M-3 -5V11M3 -5V11" stroke="#8f7c58" strokeWidth=".8" />
      <Ground fill="#5a6e86" />
    </>
  ),
  PHI: (
    <>
      <rect x="-13" y="-15" width="26" height="4.5" rx="1" fill="#6b4022" />
      <path d="M-3 -11H3C8 -9 6 4 12 9H-12C-6 4 -8 -9 -3 -11Z" fill="#c98a3a" />
      <path d="M1 -11H3C8 -9 6 4 12 9H5C2 3 4 -6 1 -11Z" fill="#96601f" />
      <rect x="-13" y="8" width="26" height="3" rx="1.5" fill="#7e4f18" />
      <path d="M-1 9L-3 4L0 1L-2 -3" stroke="#4a2c0c" strokeWidth="1.3" fill="none" />
      <circle cx="0" cy="13" r="2.2" fill="#4a2c0c" />
    </>
  ),
  WAS: (
    <>
      <Ground fill="#4e9a5b" />
      <path d="M-17 12V4H17V12Z" fill="#fff" />
      <path d="M4 4H17V12H4Z" fill="#cdd6e0" />
      <path d="M-8 4V-1H8V4Z" fill="#e9eef3" />
      <path d="M-7 -1C-7 -12 7 -12 7 -1Z" fill="#fff" />
      <path d="M1 -9.4C6 -9 7 -5 7 -1H2Z" fill="#cdd6e0" />
      <path d="M0 -9V-15" stroke="#8e9db0" strokeWidth="2" />
      <path d="M-13 5V12M-9 5V12M-5 5V12M-1 5V12M3 5V12M7 5V12M11 5V12" stroke="#9facbc" strokeWidth="1" />
    </>
  ),
  ATL: (
    <>
      <circle cx="-2" cy="2" r="12" fill="#ff9f6b" />
      <path d="M-2 -10A12 12 0 0 1 -2 14C6 9 6 -3 -2 -10Z" fill="#ef6f4c" />
      <path d="M-2 -10C-6 -4 -6 6 -3 13" stroke="#c94f37" strokeWidth="1.4" fill="none" />
      <path d="M-2 -9C1 -17 9 -17 14 -14C10 -8 4 -7 -2 -9Z" fill="#3b8e4f" />
    </>
  ),
  MIA: (
    <>
      <rect x="-21" y="-21" width="42" height="34" fill="#ffc2b0" />
      <path d="M-3 12V-6H1V-11H6V-6H16V12Z" fill="#ff8fa8" />
      <path d="M6 12V-6H16V12Z" fill="#e86e8e" />
      <path d="M-1 -2H14M-1 2H14M-1 6H14" stroke="#fff" strokeWidth="1.5" />
      <rect x="-21" y="11" width="42" height="12" fill="#2fa6b5" />
      <Palm x={-11} s={0.95} />
    </>
  ),
  HOU: (
    <>
      <path d="M-3 9L0 19L3 9Z" fill="#ffc83d" />
      <path d="M-5 -2L-10 9L-4 7ZM5 -2L10 9L4 7Z" fill="#d7263d" />
      <path d="M0 -18C6 -11 6 0 4.5 9H-4.5C-6 0 -6 -11 0 -18Z" fill="#fff" />
      <path d="M0 -18C6 -11 6 0 4.5 9H1C2.5 0 2.5 -11 0 -18Z" fill="#c5cfdb" />
      <circle cx="-.5" cy="-6" r="2.6" fill="#2f86b5" />
    </>
  ),
  DAL: (
    <>
      <path d="M-19 12V0H-13V-6H-8V12ZM8 12V-3H13V3H19V12Z" fill="#7e93ac" />
      <path d="M-2 12V-4H2V12Z" fill="#d8dee6" />
      <circle cx="0" cy="-9" r="6.5" fill="#f2b33d" />
      <path d="M-6 -11H6M-6.5 -8H6.5M0 -15.5V-2.5M-4 -14Q-6 -9 -4 -4M4 -14Q6 -9 4 -4" stroke="#a86f12" strokeWidth=".8" fill="none" />
      <Ground fill="#c9a766" />
    </>
  ),
  CHI: (
    <>
      <path d="M-19 12V-2H-12V12ZM11 12V-5H18V12Z" fill="#7e93ac" />
      <path d="M-8 12V-3H-5V-9H-3V-13H4V-6H8V12Z" fill="#24364f" />
      <path d="M1 12V-13H4V-6H8V12Z" fill="#14233a" />
      <path d="M-1.5 -13V-19M2 -13V-19" stroke="#24364f" strokeWidth="1.2" />
      <path d="M-6 0H6M-6 4H6M-6 8H6" stroke="#ffdf8a" strokeWidth="1" strokeDasharray="1.5 1.5" />
      <Ground fill="#4e9a5b" />
    </>
  ),
  DET: (
    <>
      <rect x="-15" y="-4" width="8" height="17" rx="1" fill="#5c7896" />
      <rect x="7" y="-4" width="8" height="17" rx="1" fill="#435d7b" />
      <rect x="-9" y="-7" width="7" height="20" rx="1" fill="#7e9bbb" />
      <rect x="2" y="-7" width="7" height="20" rx="1" fill="#5c7896" />
      <rect x="-4" y="-15" width="8" height="28" rx="1.5" fill="#a9c2dc" />
      <rect x="1" y="-15" width="3" height="28" fill="#7e9bbb" />
      <rect x="-21" y="11" width="42" height="12" fill="#2f86b5" />
    </>
  ),
  CLE: (
    <>
      <rect x="3" y="-15" width="7" height="27" fill="#e9eef3" />
      <path d="M-17 12L-2 -9L15 12Z" fill="#8cc5e6" />
      <path d="M-2 -9L15 12H3Z" fill="#4f92bc" />
      <path d="M-12 5L8 4M-7 -2L3 -2.5M-9 12L-2 -9L-2 12" stroke="#fff" strokeWidth=".9" fill="none" />
      <Ground fill="#5a6e86" />
    </>
  ),
  MIL: (
    <>
      <rect x="-21" y="9" width="42" height="14" fill="#2f86b5" />
      <path d="M0 -4L-20 -13L-15 -6L-18 -5L-12 0L-14 1L0 6L14 1L12 0L18 -5L15 -6L20 -13Z" fill="#fff" />
      <path d="M0 -4L20 -13L15 -6L18 -5L12 0L14 1L0 6Z" fill="#cad5e0" />
      <path d="M0 -17V6" stroke="#8e9db0" strokeWidth="1.5" />
      <path d="M-9 5H9L7 11H-7Z" fill="#e9eef3" />
    </>
  ),
  MIN: (
    <>
      <path d="M-2 0V-13H4V-3H9V-8H14V0Z" fill="#7e93ac" />
      <rect x="-21" y="9" width="42" height="14" fill="#2f86b5" />
      <path d="M-21 -1H21V11H17A4 5 0 0 0 9 11H5A4 5 0 0 0 -3 11H-7A4 5 0 0 0 -15 11H-21Z" fill="#d8b98c" />
      <rect x="-21" y="-2" width="42" height="2.5" fill="#a98455" />
    </>
  ),
  STL: (
    <>
      <Ground fill="#4e9a5b" />
      <path d="M-12 13C-10 -21 10 -21 12 13" stroke="#8e9db0" strokeWidth="4.2" fill="none" />
      <path d="M-12.8 13C-10.8 -21.5 8.5 -21 10.8 9" stroke="#f4f7fa" strokeWidth="2" fill="none" />
      <path d="M-5 12V6H-1V3H3V7H6V12Z" fill="#7e93ac" />
    </>
  ),
  KC: (
    <>
      <path d="M0 6V-12M0 -11Q-8 -13 -9 3M0 -11Q8 -13 9 3M0 -7Q-4 -8 -5 3M0 -7Q4 -8 5 3" stroke="#fff" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <Ground fill="#4e9a5b" />
      <path d="M-14 4H14L11 13H-11Z" fill="#d8dee6" />
      <path d="M3 4H14L11 13H4Z" fill="#a9b5c4" />
      <ellipse cx="0" cy="4" rx="14" ry="2.6" fill="#3e9bcb" />
    </>
  ),
  DEN: (
    <>
      <path d="M-22 13L-9 -9L2 9L10 -3L22 13Z" fill="#5c7896" />
      <path d="M-9 -9L2 9L-1 13H-7Z" fill="#435d7b" />
      <path d="M-9 -9L-14 -.5L-10.5 -2.5L-8 1L-4.5 -1.6Z" fill="#fff" />
      <path d="M10 -3L6.5 2.4L9.5 1.5L12 4L14 2.4Z" fill="#fff" />
      <Ground fill="#4e9a5b" />
    </>
  ),
  SEA: (
    <>
      <Ground fill="#4e9a5b" />
      <path d="M-5 12L-1 -7H1L5 12H2.6L0 0L-2.6 12Z" fill="#f4f6f8" />
      <path d="M0 -7H1L5 12H2.6L0 0Z" fill="#b9c4d0" />
      <path d="M-9 -8Q0 -14 9 -8Q0 -4 -9 -8Z" fill="#f4f6f8" />
      <path d="M-9 -8Q0 -4 9 -8Q0 -6.6 -9 -8Z" fill="#e1782f" />
      <path d="M0 -11V-18" stroke="#f4f6f8" strokeWidth="1.4" />
    </>
  ),
  SF: (
    <>
      <rect x="-21" y="7" width="42" height="16" fill="#2f86b5" />
      <path d="M-21 -2Q-15 4 -9 -10Q0 9 9 -10Q15 4 21 -2" stroke="#c8402f" strokeWidth="1.5" fill="none" />
      <path d="M-10.5 -12H-7.5V13H-10.5ZM7.5 -12H10.5V13H7.5Z" fill="#d9503a" />
      <rect x="-21" y="3" width="42" height="2.6" fill="#b5362a" />
    </>
  ),
  LA: (
    <>
      <rect x="-21" y="-21" width="42" height="34" fill="#ffb765" />
      <circle cx="3" cy="3" r="9" fill="#ffe08a" />
      <Ground fill="#e3a15b" />
      <Palm x={-8} s={1.05} />
      <Palm x={8} s={0.8} />
    </>
  ),
  PHX: (
    <>
      <rect x="-21" y="-21" width="42" height="34" fill="#ffc987" />
      <path d="M-21 12V2H-12L-9 6H4L8 0H21V12Z" fill="#c8643c" />
      <Ground fill="#e0a45e" />
      <path d="M0 13V-11M0 5H-7V-3M0 2H7V-6" stroke="#2f7d46" strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
  ),
};
