/** Default school mark, drawn from one roster block. */
export function RosterMark() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-6 w-6 shrink-0"
    >
      <rect width="24" height="24" fill="#0f1524" />
      <path d="M4 4V20H20A16 16 0 0 1 4 4Z" fill="#fbfcfd" />
      <rect
        x="0.5"
        y="0.5"
        width="23"
        height="23"
        fill="none"
        stroke="rgba(255, 255, 255, 0.28)"
        strokeWidth="1"
      />
    </svg>
  );
}
