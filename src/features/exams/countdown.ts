function padTime(value: number): string {
  return String(value).padStart(2, "0");
}

/** Time left as 09:05, or 1:09:05 once it is an hour or more. */
export function formatCountdown(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(remainingMs / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const minutesAndSeconds = `${padTime(minutes)}:${padTime(totalSeconds % 60)}`;

  return hours > 0 ? `${hours}:${minutesAndSeconds}` : minutesAndSeconds;
}
