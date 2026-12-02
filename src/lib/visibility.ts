import type { Overview } from './api';

// Darf ich die Wunschliste dieser Person sehen? (Die Datenbank erzwingt dasselbe, das hier steuert nur die Anzeige.)
export function canSeeWishes(ov: Overview, memberId: string): boolean {
  return memberId === ov.me.id || ov.family.wish_visibility === 'all' || ov.receiver?.id === memberId;
}
