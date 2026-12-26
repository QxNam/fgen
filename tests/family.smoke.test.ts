import assert from 'node:assert/strict';
import { test } from 'node:test';
import { INITIAL_MEMBERS, INITIAL_EVENTS, INITIAL_CLAN_CONFIG } from '../src/data/sampleData';
import { getNormalizedSpouseRelations, getResolvedSpouses, getChildTypeLabel, getMarriageStatusLabel } from '../src/utils/family';
import type { FamilyMember } from '../src/types';

test('baseline fixture: 38 unique members across seven generations', () => {
  assert.equal(INITIAL_MEMBERS.length, 38);
  assert.equal(new Set(INITIAL_MEMBERS.map(member => member.id)).size, 38);
  assert.deepEqual([...new Set(INITIAL_MEMBERS.map(member => member.generation))].sort((a,b) => a-b), [18,19,20,21,22,23,24]);
  assert.ok(INITIAL_CLAN_CONFIG.clanName.trim());
  assert.equal(INITIAL_EVENTS.length, 0);
});

test('baseline fixture: parent and spouse links resolve without self-links', () => {
  const ids = new Set(INITIAL_MEMBERS.map(member => member.id));
  for (const member of INITIAL_MEMBERS) {
    const links = [member.fatherId, member.motherId, member.spouseId, ...(member.spouses ?? []).map(r => r.spouseId)];
    for (const id of links) {
      if (!id) continue;
      assert.ok(ids.has(id), 'A fixture relation must refer to an existing member');
      assert.notEqual(id, member.id, 'Self-relations are not allowed in the fixture');
    }
  }
});

test('legacy spouse ID resolves against the sample fixture', () => {
  const member = INITIAL_MEMBERS.find(m => m.id === 'g18_sung');
  assert.ok(member);
  const spouses = getResolvedSpouses(member, INITIAL_MEMBERS);
  assert.deepEqual(spouses.map(s => s.member.id), ['g18_kha']);
  assert.equal(spouses[0].relation.status, 'current');
});

function member(id: string, patch: Partial<FamilyMember> = {}): FamilyMember {
  return {
    id, fullName: id, lastName: '', middleName: '', firstName: id,
    gender: 'Nam', generation: 1, branch: 'fixture', isDeceased: false,
    fatherId: null, motherId: null, spouseId: null, ...patch,
  };
}

test('spouse normalization deduplicates legacy IDs, ignores self-links and handles reverse links', () => {
  const a = member('a', { spouseId: 'b', spouses: [
    { spouseId: 'a' },
    { spouseId: 'b', order: 1, status: 'divorced', label: '  Former  ' },
    { spouseId: 'b', order: 9 },
  ] });
  const b = member('b');
  const c = member('c', { spouses: [{ spouseId: 'a', status: 'widowed' }] });
  assert.deepEqual(getNormalizedSpouseRelations(a, [a,b,c]), [
    { spouseId: 'b', order: 1, status: 'divorced', label: 'Former' },
    { spouseId: 'c', order: 2, status: 'widowed' },
  ]);
});

test('unresolvable spouse is omitted from resolved results', () => {
  const a = member('a', { spouseId: 'missing' });
  assert.deepEqual(getResolvedSpouses(a, [a]), []);
});

test('domain labels remain Vietnamese and preserve defaults', () => {
  assert.deepEqual([getChildTypeLabel(), getChildTypeLabel('adopted'), getChildTypeLabel('step')], ['Con ruột', 'Con nuôi', 'Con riêng']);
  assert.deepEqual([getMarriageStatusLabel(), getMarriageStatusLabel('divorced'), getMarriageStatusLabel('widowed')], ['Đang chung sống', 'Đã ly hôn', 'Đã khuất / Góa']);
});
