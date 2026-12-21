/** The word a student types to confirm deleting their account. */
export const DELETE_CONFIRMATION = "delete";

/** Case and surrounding spaces don't count: phones capitalize and add a space after a word. */
export const isDeleteConfirmed = (typed: string): boolean =>
  typed.trim().toLowerCase() === DELETE_CONFIRMATION;
