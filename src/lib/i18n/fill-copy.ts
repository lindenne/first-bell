/**
 * Fills named gaps in a sentence, such as "{count} siswa". English also needs a
 * word that follows the number: "{count:student:students}".
 */
export function fillCopy(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(
    /\{(\w+)(?::([^:}]+):([^}]+))?\}/g,
    (gap, name: string, singular?: string, plural?: string) => {
      if (!(name in values)) {
        return gap;
      }

      const word = values[name] === 1 ? singular : plural;

      return word ? `${values[name]} ${word}` : String(values[name]);
    },
  );
}
