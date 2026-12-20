import React, { useEffect, useState } from 'react';
import { playCoo, prefersReducedMotion } from '../utils/effects';

const COOS = ['Grrú.', 'Grrú grrú!', '*judges your backhand*', 'Bence > Berec. Grrú.', '*stares*', 'Got any lángos?'];

// Gyula the pigeon, drawn facing right.
export function Pigeon({ flying = false, size = 64, className = '' }) {
  return (
    <svg
      className={`pigeon ${flying ? 'pigeon--flying' : ''} ${className}`}
      width={size}
      height={size * 0.75}
      viewBox="0 0 64 48"
      aria-hidden="true"
    >
      <polygon points="4,25 19,21 19,32" fill="#5f6873" />
      {!flying && (
        <g stroke="#d4675a" strokeWidth="2" strokeLinecap="round">
          <line x1="27" y1="37" x2="26" y2="44" />
          <line x1="33" y1="37" x2="34" y2="44" />
        </g>
      )}
      <ellipse cx="30" cy="28" rx="16" ry="10.5" fill="#9ba4ae" />
      <ellipse cx="42" cy="20" rx="6.5" ry="7.5" fill="#5e8f7c" />
      <ellipse cx="41" cy="23" rx="5" ry="4" fill="#8a6fa3" opacity="0.7" />
      <circle cx="46" cy="13.5" r="6" fill="#8e97a2" />
      <circle cx="48.2" cy="12.6" r="1.7" fill="#f08a2c" />
      <circle cx="48.5" cy="12.6" r="0.75" fill="#111" />
      <polygon points="51.5,13.5 57,15.2 51.5,16.6" fill="#3d3d3d" />
      <g className="pigeon__wing">
        <path d="M18 24 Q30 14 40 24 Q30 32 18 24 Z" fill="#7b8590" />
        <path d="M22 25 L36 25" stroke="#4b525b" strokeWidth="1.2" />
        <path d="M24 27.5 L34 27.5" stroke="#4b525b" strokeWidth="1.2" />
      </g>
    </svg>
  );
}

// Every now and then Gyula flies across the screen. Click him.
export default function FlyingGyula() {
  const [flight, setFlight] = useState(null);
  const [bubble, setBubble] = useState(null);

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    let timer;
    const schedule = (delay) => {
      timer = setTimeout(() => {
        setFlight({ id: Date.now(), top: 12 + Math.random() * 55, reverse: Math.random() < 0.35 });
        schedule(28000 + Math.random() * 30000);
      }, delay);
    };
    schedule(7000);
    return () => clearTimeout(timer);
  }, []);

  if (!flight) return null;
  return (
    <button
      key={flight.id}
      type="button"
      className={`gyula-flight ${flight.reverse ? 'gyula-flight--reverse' : ''}`}
      style={{ top: `${flight.top}vh` }}
      onClick={() => {
        playCoo();
        setBubble(COOS[Math.floor(Math.random() * COOS.length)]);
      }}
      onAnimationEnd={() => {
        setFlight(null);
        setBubble(null);
      }}
      aria-label="Gyula the pigeon"
      title="Gyula"
    >
      {bubble && <span className="gyula-bubble">{bubble}</span>}
      <Pigeon flying size={58} />
    </button>
  );
}

export function Monument() {
  const balls = [
    [60, 118, 17], [92, 120, 18], [124, 118, 16],
    [74, 90, 16], [106, 89, 17], [90, 62, 15], [118, 64, 12], [66, 64, 11], [92, 40, 12],
  ];
  return (
    <svg className="monument" viewBox="0 0 184 190" role="img" aria-label="The Bence Monument, a lumpy statue of tennis balls">
      <rect x="34" y="138" width="116" height="16" rx="3" fill="#b9ad98" />
      <rect x="44" y="154" width="96" height="30" rx="2" fill="#cfc4af" />
      <text x="92" y="174" textAnchor="middle" fontSize="11" fontFamily="'Bebas Neue', sans-serif" letterSpacing="1.5" fill="#5a5144">
        BENCE · 2026
      </text>
      {balls.map(([x, y, r], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={r} fill="#d4e157" stroke="#a9b83a" strokeWidth="1" />
          <path d={`M${x - r * 0.75} ${y - r * 0.55} Q${x} ${y} ${x - r * 0.75} ${y + r * 0.55}`} stroke="#fff" strokeWidth="1.6" fill="none" />
          <path d={`M${x + r * 0.75} ${y - r * 0.55} Q${x} ${y} ${x + r * 0.75} ${y + r * 0.55}`} stroke="#fff" strokeWidth="1.6" fill="none" />
        </g>
      ))}
      <g transform="translate(66 0)">
        <Pigeon size={52} />
      </g>
    </svg>
  );
}
