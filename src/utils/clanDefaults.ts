import type { ClanConfig, FamilyMember } from '../types';

const cleanText = (value: unknown): string => typeof value === 'string' ? value.trim() : '';
const validGeneration = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 99;

/** Explicit clan defaults only: a clan's display name is not a person's surname. */
export function getMemberFormDefaults(
  config: ClanConfig,
  members: FamilyMember[],
  relation?: 'child' | 'spouse' | null,
) {
  const configured = config.memberDefaults;
  const existing = members.map(member => member.generation).filter(validGeneration);
  const initial = configured?.initialGeneration;
  return {
    lastName: relation === 'spouse' ? '' : cleanText(configured?.lastName),
    middleName: relation === 'spouse' ? '' : cleanText(configured?.middleName),
    branch: cleanText(configured?.branch),
    generation: existing.length ? Math.max(...existing) : validGeneration(initial) ? initial : 1,
  };
}

/** A supplied location wins; explicit empty default disables the legacy origin fallback. */
export function getEventLocation(config: ClanConfig, supplied?: string): string {
  return cleanText(supplied) || cleanText(config.defaultEventLocation ?? config.ancestorOrigin);
}

export function getClanWatermark(config: ClanConfig): string {
  return (cleanText(config.memberDefaults?.lastName) || cleanText(config.clanName)).toLocaleUpperCase('vi-VN');
}

/** Optional name fields must not produce leading or repeated whitespace. */
export function formatMemberFullName(lastName: string, middleName: string, firstName: string): string {
  return [lastName, middleName, firstName].map(cleanText).filter(Boolean).join(' ').replace(/\s+/g, ' ');
}
