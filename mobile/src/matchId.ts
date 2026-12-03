/** Same rule as functions/src/matchId.ts: the two uids sorted and joined with "_". */
export function matchIdFor(a: string, b: string): string {
  return [a, b].sort().join('_');
}

export function otherUserId(matchId: string, me: string): string {
  return matchId.split('_').find((id) => id !== me) ?? '';
}
