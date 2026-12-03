/** A match between two users always has the same id, whichever of them liked first. */
export function matchIdFor(a: string, b: string): string {
  return [a, b].sort().join('_');
}
