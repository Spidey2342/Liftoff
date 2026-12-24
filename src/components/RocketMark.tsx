/** The small rocket, pointing right by default. */
export default function RocketMark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="-20 0 104 40" className={className} aria-hidden>
      <g transform="rotate(90 20 20)">
        <path className="flame" d="M13 0 Q20 34 27 0Z" transform="translate(0 28)" fill="var(--accent)" />
        <path d="M11 8 L2 24 L12 22Z M29 8 L38 24 L28 22Z" fill="var(--accent)" />
        <path d="M20 -44 C32 -30 33 -6 28 27 H12 C7 -6 8 -30 20 -44Z" fill="#eef0f4" />
        <path d="M20 -44 C32 -30 33 -6 28 27 H22 C27 -6 27 -30 20 -44Z" fill="#aeb4c0" />
        <circle cx="20" cy="-14" r="6" fill="#0c0d10" stroke="var(--accent)" strokeWidth="2.5" />
      </g>
    </svg>
  );
}
