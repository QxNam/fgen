/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ClanConfig, FamilyEvent, FamilyMember } from '../types';

export const MAX_LEGACY_JSON_BYTES = 25 * 1024 * 1024;
const MAX_MEMBERS = 10_000;
const MAX_EVENTS = 10_000;
const MAX_TEXT_LENGTH = 100_000;
const MAX_PHOTOS_PER_MEMBER = 200;

export type LegacyIssueCode =
  | 'malformed_json'
  | 'invalid_shape'
  | 'too_large'
  | 'duplicate_id'
  | 'dangling_reference'
  | 'self_reference'
  | 'invalid_year'
  | 'ancestor_cycle'
  | 'invalid_value';

export interface LegacyValidationIssue {
  code: LegacyIssueCode;
  path: string;
}

export interface LegacyDataset {
  config: ClanConfig;
  members: FamilyMember[];
  events: FamilyEvent[];
}

export interface LegacyStoredDataResult {
  data: LegacyDataset;
  writable: boolean;
  issues: LegacyValidationIssue[];
}

export type LegacyValidationResult =
  | { ok: true; data: LegacyDataset }
  | { ok: false; issues: LegacyValidationIssue[] };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isText = (value: unknown, optional = false): value is string | undefined =>
  (optional && value === undefined) ||
  (typeof value === 'string' && value.length <= MAX_TEXT_LENGTH);

function hasValidYear(value: string): boolean {
  const isoDate = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const yearText = isoDate?.[1] ?? /(?:^|\D)(\d{4})(?=\D|$)/.exec(value)?.[1];
  if (!yearText) return true;

  const year = Number(yearText);
  if (year < 1 || year > new Date().getFullYear() + 1) return false;
  if (!isoDate) return true;

  const month = Number(isoDate[2]);
  const day = Number(isoDate[3]);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
}

function validateConfig(value: unknown, issues: LegacyValidationIssue[]): value is ClanConfig {
  if (!isRecord(value)) {
    issues.push({ code: 'invalid_shape', path: 'config' });
    return false;
  }

  for (const key of ['clanName', 'patriarchName', 'ancestorOrigin', 'hallOfFameTitle', 'historySummary']) {
    if (!isText(value[key])) issues.push({ code: 'invalid_value', path: `config.${key}` });
  }

  if (value.defaultEventLocation !== undefined && !isText(value.defaultEventLocation)) {
    issues.push({ code: 'invalid_value', path: 'config.defaultEventLocation' });
  }

  if (value.memberDefaults !== undefined) {
    if (!isRecord(value.memberDefaults)) {
      issues.push({ code: 'invalid_shape', path: 'config.memberDefaults' });
    } else {
      for (const key of ['lastName', 'middleName', 'branch']) {
        if (!isText(value.memberDefaults[key], true)) {
          issues.push({ code: 'invalid_value', path: `config.memberDefaults.${key}` });
        }
      }
      const initialGeneration = value.memberDefaults.initialGeneration;
      if (initialGeneration !== undefined && (!Number.isInteger(initialGeneration) || Number(initialGeneration) < 1 || Number(initialGeneration) > 1000)) {
        issues.push({ code: 'invalid_value', path: 'config.memberDefaults.initialGeneration' });
      }
    }
  }
  return true;
}

function validateMember(value: unknown, index: number, issues: LegacyValidationIssue[]): value is FamilyMember {
  const path = `members[${index}]`;
  if (!isRecord(value)) {
    issues.push({ code: 'invalid_shape', path });
    return false;
  }

  for (const key of ['id', 'lastName', 'middleName', 'firstName', 'fullName', 'branch']) {
    if (!isText(value[key]) || (value[key] as string).trim().length === 0) {
      issues.push({ code: 'invalid_value', path: `${path}.${key}` });
    }
  }
  if (value.gender !== 'Nam' && value.gender !== 'Nữ') issues.push({ code: 'invalid_value', path: `${path}.gender` });
  if (!Number.isInteger(value.generation) || Number(value.generation) < 1 || Number(value.generation) > 1000) {
    issues.push({ code: 'invalid_value', path: `${path}.generation` });
  }
  if (typeof value.isDeceased !== 'boolean') issues.push({ code: 'invalid_value', path: `${path}.isDeceased` });

  for (const key of ['birthDate', 'birthDateLunar', 'deathDate', 'deathDateLunar', 'templeName', 'realName', 'burialPlace', 'currentResidence', 'biography', 'avatar', 'relationNote']) {
    if (!isText(value[key], true)) issues.push({ code: 'invalid_value', path: `${path}.${key}` });
  }
  for (const key of ['birthDate', 'deathDate']) {
    if (typeof value[key] === 'string' && !hasValidYear(value[key])) {
      issues.push({ code: 'invalid_year', path: `${path}.${key}` });
    }
  }

  for (const key of ['fatherId', 'motherId', 'spouseId']) {
    if (value[key] !== null && !isText(value[key])) issues.push({ code: 'invalid_value', path: `${path}.${key}` });
  }

  if (value.childType !== undefined && !['biological', 'adopted', 'step'].includes(String(value.childType))) {
    issues.push({ code: 'invalid_value', path: `${path}.childType` });
  }

  if (value.spouses !== undefined) {
    if (!Array.isArray(value.spouses)) {
      issues.push({ code: 'invalid_shape', path: `${path}.spouses` });
    } else {
      value.spouses.forEach((spouse, spouseIndex) => {
        const spousePath = `${path}.spouses[${spouseIndex}]`;
        if (!isRecord(spouse)) {
          issues.push({ code: 'invalid_shape', path: spousePath });
          return;
        }
        if (!isText(spouse.spouseId) || spouse.spouseId.trim().length === 0) issues.push({ code: 'invalid_value', path: `${spousePath}.spouseId` });
        if (spouse.order !== undefined && (!Number.isInteger(spouse.order) || Number(spouse.order) < 1)) issues.push({ code: 'invalid_value', path: `${spousePath}.order` });
        if (spouse.status !== undefined && !['current', 'divorced', 'widowed'].includes(String(spouse.status))) issues.push({ code: 'invalid_value', path: `${spousePath}.status` });
        if (spouse.label !== undefined && !isText(spouse.label)) issues.push({ code: 'invalid_value', path: `${spousePath}.label` });
      });
    }
  }

  if (value.deathAnniversaryLunar !== undefined) {
    const anniversary = value.deathAnniversaryLunar;
    if (!isRecord(anniversary)) {
      issues.push({ code: 'invalid_shape', path: `${path}.deathAnniversaryLunar` });
    } else {
      if (!Number.isInteger(anniversary.day) || Number(anniversary.day) < 1 || Number(anniversary.day) > 30) issues.push({ code: 'invalid_value', path: `${path}.deathAnniversaryLunar.day` });
      if (!Number.isInteger(anniversary.month) || Number(anniversary.month) < 1 || Number(anniversary.month) > 12) issues.push({ code: 'invalid_value', path: `${path}.deathAnniversaryLunar.month` });
      if (anniversary.isLeap !== undefined && typeof anniversary.isLeap !== 'boolean') issues.push({ code: 'invalid_value', path: `${path}.deathAnniversaryLunar.isLeap` });
    }
  }

  if (value.photos !== undefined) {
    if (!Array.isArray(value.photos) || value.photos.length > MAX_PHOTOS_PER_MEMBER) {
      issues.push({ code: Array.isArray(value.photos) && value.photos.length > MAX_PHOTOS_PER_MEMBER ? 'too_large' : 'invalid_shape', path: `${path}.photos` });
    } else {
      value.photos.forEach((photo, photoIndex) => {
        const photoPath = `${path}.photos[${photoIndex}]`;
        if (!isRecord(photo)) {
          issues.push({ code: 'invalid_shape', path: photoPath });
          return;
        }
        for (const key of ['id', 'url']) if (!isText(photo[key])) issues.push({ code: 'invalid_value', path: `${photoPath}.${key}` });
        if (photo.caption !== undefined && !isText(photo.caption)) issues.push({ code: 'invalid_value', path: `${photoPath}.caption` });
        if (photo.addedAt !== undefined && !isText(photo.addedAt)) issues.push({ code: 'invalid_value', path: `${photoPath}.addedAt` });
      });
    }
  }
  return true;
}

function validateEvent(value: unknown, index: number, issues: LegacyValidationIssue[]): value is FamilyEvent {
  const path = `events[${index}]`;
  if (!isRecord(value)) {
    issues.push({ code: 'invalid_shape', path });
    return false;
  }
  if (!isText(value.id) || value.id.trim().length === 0) issues.push({ code: 'invalid_value', path: `${path}.id` });
  if (!['death_anniversary', 'clan_meeting', 'renovation', 'other'].includes(String(value.type))) issues.push({ code: 'invalid_value', path: `${path}.type` });
  for (const key of ['title', 'dateSolar', 'dateLunarText', 'description']) {
    if (!isText(value[key])) issues.push({ code: 'invalid_value', path: `${path}.${key}` });
  }
  if (typeof value.dateSolar === 'string' && !hasValidYear(value.dateSolar)) issues.push({ code: 'invalid_year', path: `${path}.dateSolar` });
  if (!Number.isInteger(value.lunarMonth) || Number(value.lunarMonth) < 1 || Number(value.lunarMonth) > 12) issues.push({ code: 'invalid_value', path: `${path}.lunarMonth` });
  if (!Number.isInteger(value.lunarDay) || Number(value.lunarDay) < 1 || Number(value.lunarDay) > 30) issues.push({ code: 'invalid_value', path: `${path}.lunarDay` });
  if (value.memberId !== undefined && !isText(value.memberId)) issues.push({ code: 'invalid_value', path: `${path}.memberId` });
  if (value.location !== undefined && !isText(value.location)) issues.push({ code: 'invalid_value', path: `${path}.location` });
  return true;
}

export function validateLegacyDataset(value: unknown): LegacyValidationResult {
  if (!isRecord(value)) return { ok: false, issues: [{ code: 'invalid_shape', path: 'root' }] };

  const issues: LegacyValidationIssue[] = [];
  const configValid = validateConfig(value.config, issues);
  if (!Array.isArray(value.members)) issues.push({ code: 'invalid_shape', path: 'members' });
  else if (value.members.length > MAX_MEMBERS) issues.push({ code: 'too_large', path: 'members' });
  if (value.events !== undefined && !Array.isArray(value.events)) issues.push({ code: 'invalid_shape', path: 'events' });
  if (Array.isArray(value.events) && value.events.length > MAX_EVENTS) issues.push({ code: 'too_large', path: 'events' });

  const members = Array.isArray(value.members) ? value.members : [];
  const events = Array.isArray(value.events) ? value.events : [];
  members.forEach((member, index) => validateMember(member, index, issues));
  events.forEach((event, index) => validateEvent(event, index, issues));

  const memberIds = new Set<string>();
  members.forEach((member, index) => {
    if (!isRecord(member) || typeof member.id !== 'string') return;
    if (memberIds.has(member.id)) issues.push({ code: 'duplicate_id', path: `members[${index}].id` });
    memberIds.add(member.id);
  });

  // Parentage edges are directed from child to parent here. An iterative DFS
  // keeps malformed deep imports from exhausting the JavaScript call stack.
  const memberById = new Map<string, Record<string, unknown>>();
  const memberIndexById = new Map<string, number>();
  members.forEach((member, index) => {
    if (isRecord(member) && typeof member.id === 'string') { memberById.set(member.id, member); memberIndexById.set(member.id, index); }
  });
  const state = new Map<string, 0 | 1 | 2>();
  for (const startId of memberById.keys()) {
    if (state.get(startId) === 2) continue;
    const stack: Array<{ id: string; exit: boolean }> = [{ id: startId, exit: false }];
    while (stack.length) {
      const frame = stack.pop()!;
      if (frame.exit) { state.set(frame.id, 2); continue; }
      const currentState = state.get(frame.id) ?? 0;
      if (currentState === 1) {
        issues.push({ code: 'ancestor_cycle', path: `members[${memberIndexById.get(frame.id) ?? 0}].relations` });
        continue;
      }
      if (currentState === 2) continue;
      state.set(frame.id, 1);
      stack.push({ id: frame.id, exit: true });
      const member = memberById.get(frame.id)!;
      for (const parentId of [member.fatherId, member.motherId]) {
        if (typeof parentId === 'string' && memberById.has(parentId)) {
          if (state.get(parentId) === 1) issues.push({ code: 'ancestor_cycle', path: `members[${memberIndexById.get(frame.id) ?? 0}].relations` });
          else if (state.get(parentId) !== 2) stack.push({ id: parentId, exit: false });
        }
      }
    }
  }
  const eventIds = new Set<string>();
  events.forEach((event, index) => {
    if (!isRecord(event) || typeof event.id !== 'string') return;
    if (eventIds.has(event.id)) issues.push({ code: 'duplicate_id', path: `events[${index}].id` });
    eventIds.add(event.id);
  });

  members.forEach((member, index) => {
    if (!isRecord(member) || typeof member.id !== 'string') return;
    const refs = [member.fatherId, member.motherId, member.spouseId];
    if (Array.isArray(member.spouses)) refs.push(...member.spouses.filter(isRecord).map(spouse => spouse.spouseId));
    refs.forEach((ref, refIndex) => {
      if (ref === null || ref === undefined || ref === '') return;
      if (ref === member.id) issues.push({ code: 'self_reference', path: `members[${index}].relations[${refIndex}]` });
      else if (typeof ref === 'string' && !memberIds.has(ref)) issues.push({ code: 'dangling_reference', path: `members[${index}].relations[${refIndex}]` });
    });
  });

  events.forEach((event, index) => {
    if (isRecord(event) && typeof event.memberId === 'string' && event.memberId && !memberIds.has(event.memberId)) {
      issues.push({ code: 'dangling_reference', path: `events[${index}].memberId` });
    }
  });

  if (issues.length > 0 || !configValid || !Array.isArray(value.members)) return { ok: false, issues };
  return {
    ok: true,
    data: {
      config: value.config as unknown as ClanConfig,
      members: members as FamilyMember[],
      events: events as FamilyEvent[],
    },
  };
}

export function parseLegacyBackup(text: string): LegacyValidationResult {
  if (new TextEncoder().encode(text).byteLength > MAX_LEGACY_JSON_BYTES) {
    return { ok: false, issues: [{ code: 'too_large', path: 'root' }] };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, issues: [{ code: 'malformed_json', path: 'root' }] };
  }
  if (!isRecord(parsed)) return { ok: false, issues: [{ code: 'invalid_shape', path: 'root' }] };
  return validateLegacyDataset({ config: parsed.config, members: parsed.members, events: parsed.events ?? [] });
}

export function loadLegacyStoredData(
  getItem: (key: string) => string | null,
  expectedVersion: string,
  defaults: LegacyDataset,
): LegacyStoredDataResult {
  const version = getItem('giapha_data_version');
  const rawConfig = getItem('giapha_config');
  const rawMembers = getItem('giapha_members');
  const rawEvents = getItem('giapha_events');
  const hasSavedData = rawConfig !== null || rawMembers !== null || rawEvents !== null;
  if (version !== expectedVersion && hasSavedData) {
    return { data: defaults, writable: false, issues: [{ code: 'invalid_shape', path: 'storage.version' }] };
  }
  if (!hasSavedData) return { data: defaults, writable: true, issues: [] };

  const issues: LegacyValidationIssue[] = [];
  const parseStored = (raw: string | null, path: string): unknown => {
    if (raw === null) return undefined;
    if (new TextEncoder().encode(raw).byteLength > MAX_LEGACY_JSON_BYTES) {
      issues.push({ code: 'too_large', path });
      return undefined;
    }
    try {
      return JSON.parse(raw);
    } catch {
      issues.push({ code: 'malformed_json', path });
      return undefined;
    }
  };

  const storedConfig = parseStored(rawConfig, 'storage.config');
  const storedMembers = parseStored(rawMembers, 'storage.members');
  const storedEvents = parseStored(rawEvents, 'storage.events');
  if (issues.length > 0) return { data: defaults, writable: false, issues };

  const validation = validateLegacyDataset({
    config: rawConfig === null ? defaults.config : storedConfig,
    members: rawMembers === null ? defaults.members : storedMembers,
    events: rawEvents === null ? defaults.events : storedEvents,
  });
  if (validation.ok === false) return { data: defaults, writable: false, issues: validation.issues };
  return { data: validation.data, writable: true, issues: [] };
}

export function formatLegacyIssues(issues: LegacyValidationIssue[]): string {
  const shown = issues.slice(0, 3).map(issue => `${issue.code} (${issue.path})`);
  const more = issues.length > shown.length ? ` và ${issues.length - shown.length} lỗi khác` : '';
  return `Dữ liệu không hợp lệ: ${shown.join(', ')}${more}. File chưa được nạp.`;
}
