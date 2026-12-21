export const MIN_PASSWORD_LENGTH = 8;

/**
 * The one rule a new password meets: its length, in characters as a person counts them (an emoji
 * is one). Current NIST guidance asks for length and nothing else: rules about kinds of character
 * make passwords harder to remember, not harder to guess.
 */
export const isLongEnough = (password: string): boolean =>
  [...password].length >= MIN_PASSWORD_LENGTH;
