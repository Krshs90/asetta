/** "1 course", "4 courses": a count with its noun, for nouns that take an s. */
export const countOf = (count: number, noun: string): string =>
  `${count} ${noun}${count === 1 ? "" : "s"}`;
