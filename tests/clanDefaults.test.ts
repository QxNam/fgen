import assert from 'node:assert/strict';
import { test } from 'node:test';
import { INITIAL_CLAN_CONFIG, INITIAL_MEMBERS, restoreLegacyDemoDefaults } from '../src/data/sampleData';
import { formatMemberFullName, getClanWatermark, getEventLocation, getMemberFormDefaults } from '../src/utils/clanDefaults';
import type { ClanConfig } from '../src/types';

function config(clanName: string, extra: Partial<ClanConfig> = {}): ClanConfig {
  return { clanName, patriarchName: '', ancestorOrigin: '', hallOfFameTitle: '', historySummary: '', ...extra };
}
const a = config('Synthetic A', {
  memberDefaults: { lastName: 'A surname', middleName: 'A middle', branch: 'A branch', initialGeneration: 3 },
  defaultEventLocation: 'A hall',
});
const b = config('Synthetic B', {
  memberDefaults: { lastName: 'B surname', middleName: 'B middle', branch: 'B branch', initialGeneration: 7 },
  defaultEventLocation: 'B hall',
});

test('separate clan configs supply their own explicit defaults, without mutating configs', () => {
  assert.deepEqual(getMemberFormDefaults(a, []), { lastName: 'A surname', middleName: 'A middle', branch: 'A branch', generation: 3 });
  assert.deepEqual(getMemberFormDefaults(b, []), { lastName: 'B surname', middleName: 'B middle', branch: 'B branch', generation: 7 });
  assert.equal(getEventLocation(a), 'A hall');
  assert.equal(getEventLocation(b), 'B hall');
  assert.equal(getClanWatermark(a), 'A SURNAME');
  assert.equal(getClanWatermark(b), 'B SURNAME');
  assert.deepEqual(getMemberFormDefaults(a, []), { lastName: 'A surname', middleName: 'A middle', branch: 'A branch', generation: 3 });
});

test('unconfigured names remain blank, with no inference from the display name', () => {
  const c = config('Unconfigured clan', { ancestorOrigin: 'Legacy origin' });
  assert.deepEqual(getMemberFormDefaults(c, []), { lastName: '', middleName: '', branch: '', generation: 1 });
  assert.equal(getEventLocation(c), 'Legacy origin');
  assert.equal(getClanWatermark(c), 'UNCONFIGURED CLAN');
});

test('spouse shortcut does not prefill clan surname or middle name', () => {
  assert.deepEqual(getMemberFormDefaults(a, [], 'spouse'), { lastName: '', middleName: '', branch: 'A branch', generation: 3 });
});

test('existing generations preserve current highest-generation add behavior; invalid fallback is one', () => {
  assert.equal(getMemberFormDefaults(a, [{ ...INITIAL_MEMBERS[0], generation: 9 }]).generation, 9);
  assert.equal(getMemberFormDefaults(config('C', { memberDefaults: { initialGeneration: 0 } }), []).generation, 1);
});

test('event location override wins; whitespace and explicit disabled default are handled', () => {
  assert.equal(getEventLocation(a, '  Override  '), 'Override');
  assert.equal(getEventLocation(a, '  '), 'A hall');
  assert.equal(getEventLocation(config('C', { ancestorOrigin: 'Old origin', defaultEventLocation: '' })), '');
  assert.equal(getEventLocation(config('C')), '');
});

test('fresh seed remains compatible: 38 members, current generation 24, original defaults', () => {
  assert.equal(INITIAL_MEMBERS.length, 38);
  assert.deepEqual(getMemberFormDefaults(INITIAL_CLAN_CONFIG, INITIAL_MEMBERS), { lastName: 'Quách', middleName: 'Hữu', branch: 'Dòng chính', generation: 24 });
  assert.equal(getMemberFormDefaults(INITIAL_CLAN_CONFIG, []).generation, 18);
  assert.equal(getEventLocation(INITIAL_CLAN_CONFIG), INITIAL_CLAN_CONFIG.ancestorOrigin);
});

test('legacy demo config gets only its known seed defaults; other or explicit configs remain untouched', () => {
  const { memberDefaults, defaultEventLocation, ...legacyDemo } = INITIAL_CLAN_CONFIG;
  assert.deepEqual(restoreLegacyDemoDefaults(legacyDemo), INITIAL_CLAN_CONFIG);
  const renamed = { ...legacyDemo, clanName: 'Different clan' };
  assert.equal(restoreLegacyDemoDefaults(renamed), renamed);
  assert.equal(restoreLegacyDemoDefaults(a), a);
  const explicit = { ...legacyDemo, memberDefaults: {}, defaultEventLocation: '' };
  assert.equal(restoreLegacyDemoDefaults(explicit), explicit);
});


test('optional surname and middle name produce a clean full name without invented text', () => {
  assert.equal(formatMemberFullName('', '', '  Synthetic name  '), 'Synthetic name');
  assert.equal(formatMemberFullName(' A ', ' ', ' Name '), 'A Name');
});
