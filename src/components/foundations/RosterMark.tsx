/** Default school mark, drawn from one roster block. */
export function RosterMark() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-6 w-6 shrink-0 fill-current"
    >
      <path
        fillRule="evenodd"
        d="M0 0H24V24H0ZM4 4V20H20A16 16 0 0 1 4 4Z"
      />
    </svg>
  );
}
