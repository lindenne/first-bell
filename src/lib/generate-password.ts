const PASSWORD_LENGTH = 8;
// Leaves out characters that look alike on a printed list, such as 0 and o.
const PASSWORD_CHARACTERS = "abcdefghjkmnpqrstuvwxyz23456789";

/** Runs in the browser and on the server. */
export function generatePassword(): string {
  const randomNumbers = crypto.getRandomValues(new Uint32Array(PASSWORD_LENGTH));

  return Array.from(
    randomNumbers,
    (randomNumber) =>
      PASSWORD_CHARACTERS[randomNumber % PASSWORD_CHARACTERS.length],
  ).join("");
}
