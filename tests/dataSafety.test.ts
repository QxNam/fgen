import assert from 'node:assert/strict';
import test from 'node:test';
import { FamilyMember } from '../src/types';
import { hasValidTenantReferences, TENANT_FIXTURES } from '../src/domain/tenantFixtures';
import { getLineageIds } from '../src/utils/lineage';
import { KeyValueStorage, LocalRepository, LOCAL_REPOSITORY_KEYS } from '../src/utils/localRepository';
import { validateLegacyDataset } from '../src/utils/legacyValidation';

const config = { clanName: 'Synthetic', patriarchName: 'Synthetic', ancestorOrigin: 'Synthetic', hallOfFameTitle: 'Synthetic', historySummary: 'Synthetic' };
const member = (id: string, fatherId: string | null = null, motherId: string | null = null): FamilyMember => ({ id, lastName: 'Synthetic', middleName: 'Fixture', firstName: id, fullName: `Synthetic Fixture ${id}`, gender: 'Nam', generation: 1, branch: 'Synthetic', isDeceased: false, fatherId, motherId, spouseId: null });
const events = [];

class MemoryStorage implements KeyValueStorage {
  values = new Map<string, string>();
  failNextWrite = false;
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) {
    if (this.failNextWrite) { this.failNextWrite = false; throw new Error('quota'); }
    this.values.set(key, value);
  }
}

test('rejects ancestor cycles while accepting multiple parents and spouse-independent graph links', () => {
  const invalid = validateLegacyDataset({ config, members: [member('private-id', 'b'), member('b', 'private-id')], events });
  assert.equal(invalid.ok, false);
  if (!invalid.ok) {
    assert.ok(invalid.issues.some(issue => issue.code === 'ancestor_cycle'));
    assert.equal(JSON.stringify(invalid.issues).includes('private-id'), false);
  }
  assert.equal(validateLegacyDataset({ config, members: [member('a'), member('b', 'a', 'c'), member('c')], events }).ok, true);
});

test('iterative lineage traversal terminates on corrupt cycles and explores both directions independently', () => {
  const data = [member('root'), member('child', 'root'), member('grandchild', 'child'), member('cycle', 'grandchild')];
  data[0].fatherId = 'cycle';
  assert.deepEqual(getLineageIds('child', data), new Set(['child', 'root', 'cycle', 'grandchild']));
  const long = Array.from({ length: 15000 }, (_, index) => member(`n${index}`, index ? `n${index - 1}` : null));
  assert.equal(getLineageIds('n14999', long).size, long.length);
});

test('saves versioned snapshots, falls back to backup and retains primary on quota failure', () => {
  const storage = new MemoryStorage();
  const repository = new LocalRepository(storage, 'legacy-v1');
  const first = { config, members: [member('a')], events };
  const second = { config: { ...config, clanName: 'Synthetic B' }, members: [member('a'), member('b', 'a')], events };
  assert.equal(repository.save(first), true);
  assert.equal(repository.save(second), true);
  const backupBeforeDuplicateSave = storage.getItem(LOCAL_REPOSITORY_KEYS.backup);
  assert.equal(repository.save(second), true);
  assert.equal(storage.getItem(LOCAL_REPOSITORY_KEYS.backup), backupBeforeDuplicateSave);
  const secondRaw = storage.getItem(LOCAL_REPOSITORY_KEYS.primary);
  storage.values.set(LOCAL_REPOSITORY_KEYS.primary, '{bad');
  const recovered = repository.load(first);
  assert.equal(recovered.recoveredFromBackup, true);
  assert.equal(recovered.data.config.clanName, 'Synthetic');
  storage.values.set(LOCAL_REPOSITORY_KEYS.primary, secondRaw!);
  storage.failNextWrite = true;
  assert.equal(repository.save(first), false);
  assert.equal(storage.getItem(LOCAL_REPOSITORY_KEYS.primary), secondRaw);
});

test('tenant fixtures keep every reference within its clan and support multi-clan dual roles', () => {
  assert.equal(hasValidTenantReferences(TENANT_FIXTURES), true);
  assert.deepEqual(TENANT_FIXTURES.memberships.map(membership => membership.role), ['viewer', 'admin']);
  assert.equal(new Set(TENANT_FIXTURES.memberships.map(membership => membership.clanId)).size, 2);
});
