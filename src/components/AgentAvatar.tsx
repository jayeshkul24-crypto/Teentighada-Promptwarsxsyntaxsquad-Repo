import React from 'react';
import type { AgentName } from '../types/planner';

interface AgentAvatarProps {
  agent: AgentName;
  size?: number;
}

export const AgentAvatar: React.FC<AgentAvatarProps> = ({ agent, size = 40 }) => {
  if (agent === 'Mastermind') {
    // Mastermind: Deep Indigo with Chess-Piece Crown
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Mastermind avatar"
        className="shrink-0"
      >
        <circle cx="24" cy="26" r="22" fill="none" stroke="var(--tt-primary)" strokeWidth="1.8" strokeOpacity="0.55" />
        <circle cx="24" cy="26" r="20" fill="var(--tt-chart-1, #3B2FBF)" />
        {/* Chess-piece Crown */}
        <path
          d="M14 17L17 9L21 13L24 7L27 13L31 9L34 17H14Z"
          fill="#F5A623"
          stroke="#1E1B4B"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <circle cx="17" cy="8.5" r="1.5" fill="#FDE68A" />
        <circle cx="24" cy="6.5" r="1.7" fill="#FDE68A" />
        <circle cx="31" cy="8.5" r="1.5" fill="#FDE68A" />
        {/* Face */}
        <circle cx="24" cy="28" r="11.5" fill="#EDE9FE" />
        <circle cx="20" cy="27" r="1.6" fill="#1E1B4B" />
        <circle cx="28" cy="27" r="1.6" fill="#1E1B4B" />
        <path
          d="M20.5 31.5C22 33 26 33 27.5 31.5"
          stroke="#3B2FBF"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (agent === 'Workhorse') {
    // Workhorse: Amber with Builder Hard Hat
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Workhorse avatar"
        className="shrink-0"
      >
        <circle cx="24" cy="26" r="22" fill="none" stroke="var(--tt-secondary)" strokeWidth="1.8" strokeOpacity="0.55" />
        <circle cx="24" cy="26" r="20" fill="var(--tt-chart-2, #F5A623)" />
        {/* Face */}
        <circle cx="24" cy="29" r="11" fill="#FEF3C7" />
        {/* Hard Hat */}
        <path
          d="M12 22C12 15.4 17.4 10 24 10C30.6 10 36 15.4 36 22H12Z"
          fill="#FBBF24"
          stroke="#78350F"
          strokeWidth="1.5"
        />
        <rect x="10" y="21" width="28" height="3.2" rx="1.6" fill="#D97706" stroke="#78350F" strokeWidth="1.2" />
        <path d="M24 10V21" stroke="#78350F" strokeWidth="1.4" />
        {/* Eyes & Smile */}
        <circle cx="20" cy="29" r="1.6" fill="#451A03" />
        <circle cx="28" cy="29" r="1.6" fill="#451A03" />
        <path
          d="M19.5 33.2C21.2 35.2 26.8 35.2 28.5 33.2"
          stroke="#92400E"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (agent === "Devil's Advocate") {
    // Devil's Advocate: Crimson with Small Horns & Glasses
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Devil's Advocate avatar"
        className="shrink-0"
      >
        <circle cx="24" cy="26" r="22" fill="none" stroke="var(--tt-accent)" strokeWidth="1.8" strokeOpacity="0.55" />
        <circle cx="24" cy="26" r="20" fill="var(--tt-chart-3, #E5384F)" />
        {/* Small Horns */}
        <path
          d="M14 16C12 11 14 7 17 9C18 11 18.5 13 18.5 15"
          fill="#9F1239"
          stroke="#4C0519"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M34 16C36 11 34 7 31 9C30 11 29.5 13 29.5 15"
          fill="#9F1239"
          stroke="#4C0519"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        {/* Face */}
        <circle cx="24" cy="28" r="11" fill="#FFE4E6" />
        {/* Sleek Glasses */}
        <circle cx="19.5" cy="27.5" r="3.8" fill="#FFFFFF" stroke="#1F2937" strokeWidth="1.6" />
        <circle cx="28.5" cy="27.5" r="3.8" fill="#FFFFFF" stroke="#1F2937" strokeWidth="1.6" />
        <line x1="23.3" y1="27.5" x2="24.7" y2="27.5" stroke="#1F2937" strokeWidth="1.6" />
        <circle cx="19.5" cy="27.5" r="1.2" fill="#1F2937" />
        <circle cx="28.5" cy="27.5" r="1.2" fill="#1F2937" />
        {/* Knowing smirk */}
        <path
          d="M21 33.5C23 34.8 26.5 34.2 28 32.5"
          stroke="#9F1239"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  // Verifier: Code Shield
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Code Verifier avatar"
      className="shrink-0"
    >
      <circle cx="24" cy="26" r="20" fill="#334155" />
      <path
        d="M24 14L34 18V26C34 32 29.5 36.5 24 38C18.5 36.5 14 32 14 26V18L24 14Z"
        fill="#E2E8F0"
      />
      <path
        d="M20 26L22.8 28.8L28.5 23"
        stroke="#0F172A"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
