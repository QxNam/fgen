import assert from 'node:assert/strict';
import test from 'node:test';
import { ClanConfig, FamilyEvent, FamilyMember } from '../src/types';
import { INITIAL_CLAN_CONFIG, INITIAL_EVENTS, INITIAL_MEMBERS } from '../src/data/sampleData';
import {
  formatLegacyIssues,
  loadLegacyStoredData,
  parseLegacyBackup,
  validateLegacyDataset,
} from '../src/utils/legacyValidation';

const config: ClanConfig = {
  clanName: 'Synthetic clan',
  patriarchName: 'Synthetic elder',
  ancestorOrigin: 'Synthetic origin',
  hallOfFameTitle: 'Synthetic hall',
  historySummary: 'Synthetic summary',
};

const members: FamilyMember[] = [
  {
    id: 'root', lastName: 'Nguyen', middleName: 'Van', firstName: 'An', fullName: 'Nguyen Van An',
    gender: 'Nam', generation: 1, branch: 'Main', isDeceased: true, fatherId: null, motherId: null, spouseId: null,
    birthDate: 'Khoảng 1945', deathDate: '2018-09-05',
  },
  {
    id: 'child', lastName: 'Nguyen', middleName: 'Van', firstName: 'Binh', fullName: 'Nguyen Van Binh',
    gender: 'Nam', generation: 2, branch: 'Main', isDeceased: false, fatherId: 'root', motherId: null, spouseId: null,
  },
];

const events: FamilyEvent[] = [{
  id: 'event-1', type: 'death_anniversary', title: 'Synthetic event', dateSolar: '2026-05-01',
  dateLunarText: 'Ngày 14 tháng Ba', lunarMonth: 3, lunarDay: 14, description: 'Synthetic description', memberId: 'root',
}];

function dataset(overrides: Partial<{ config: unknown; members: unknown; events: unknown }> = {}) {
  return { config, members, events, ...overrides };
}

test('accepts valid legacy data and backups with omitted events', () => {
  assert.equal(validateLegacyDataset(dataset()).ok, true);
  const parsed = parseLegacyBackup(JSON.stringify({ config, members }));
  assert.equal(parsed.ok, true);
  if (parsed.ok) assert.deepEqual(parsed.data.events, []);
});

test('accepts the existing 38-member demo fixture without changing its shape', () => {
  const result = validateLegacyDataset({ config: INITIAL_CLAN_CONFIG, members: INITIAL_MEMBERS, events: INITIAL_EVENTS });
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.data.members.length, 38);
    assert.deepEqual(result.data.members, INITIAL_MEMBERS);
    assert.deepEqual(result.data.events, INITIAL_EVENTS);
  }
});

test('rejects malformed and oversized JSON without exposing file contents', () => {
  const malformed = parseLegacyBackup('{"privateName":"Synthetic Secret"');
  assert.equal(malformed.ok, false);
  if (!malformed.ok) {
    assert.equal(malformed.issues[0].code, 'malformed_json');
    assert.equal(formatLegacyIssues(malformed.issues).includes('Synthetic Secret'), false);
  }
  const oversized = parseLegacyBackup(' '.repeat(25 * 1024 * 1024 + 1));
  assert.equal(oversized.ok, false);
  if (!oversized.ok) assert.equal(oversized.issues[0].code, 'too_large');
});

test('rejects invalid member, config and event shapes', () => {
  const invalid = validateLegacyDataset(dataset({
    config: { ...config, clanName: 42 },
    members: [{ ...members[0], gender: 'unknown' }],
    events: [{ ...events[0], lunarMonth: 13 }],
  }));
  assert.equal(invalid.ok, false);
  if (!invalid.ok) {
    assert.ok(invalid.issues.some(issue => issue.path === 'config.clanName'));
    assert.ok(invalid.issues.some(issue => issue.path === 'members[0].gender'));
    assert.ok(invalid.issues.some(issue => issue.path === 'events[0].lunarMonth'));
  }
});

test('rejects duplicate IDs, dangling references and self-edges', () => {
  const invalid = validateLegacyDataset(dataset({
    members: [
      ...members,
      { ...members[1], id: 'root', fatherId: 'missing' },
      { ...members[1], id: 'self', fatherId: 'self' },
    ],
    events: [{ ...events[0], memberId: 'missing' }],
  }));
  assert.equal(invalid.ok, false);
  if (!invalid.ok) {
    assert.ok(invalid.issues.some(issue => issue.code === 'duplicate_id'));
    assert.ok(invalid.issues.some(issue => issue.code === 'dangling_reference'));
    assert.ok(invalid.issues.some(issue => issue.code === 'self_reference'));
  }
});

test('rejects invalid years and dates', () => {
  const invalid = validateLegacyDataset(dataset({
    members: [{ ...members[0], birthDate: '0000-02-30' }],
    events: [{ ...events[0], dateSolar: '2099-02-29' }],
  }));
  assert.equal(invalid.ok, false);
  if (!invalid.ok) assert.ok(invalid.issues.filter(issue => issue.code === 'invalid_year').length >= 2);
});

test('keeps malformed persisted records untouched until data is explicitly recovered', () => {
  const records = new Map<string, string>([
    ['giapha_data_version', 'demo-v1'],
    ['giapha_members', '{invalid-json'],
  ]);
  const loaded = loadLegacyStoredData(key => records.get(key) ?? null, 'demo-v1', { config, members, events });
  assert.equal(loaded.writable, false);
  assert.deepEqual(loaded.data, { config, members, events });
  assert.equal(records.get('giapha_members'), '{invalid-json');
});
