/** Synthetic-only tenant domain fixtures and structural invariants. */
import { Account, Branch, Clan, Membership, Parentage, Person, Union } from '../types';

export interface TenantFixture {
  clans: Clan[]; branches: Branch[]; accounts: Account[]; memberships: Membership[];
  people: Person[]; parentages: Parentage[]; unions: Union[];
}

export const TENANT_FIXTURES: TenantFixture = {
  clans: [
    { id: 'clan-alpha', name: 'Synthetic Clan Alpha', slug: 'synthetic-alpha', settings: {} },
    { id: 'clan-beta', name: 'Synthetic Clan Beta', slug: 'synthetic-beta', settings: {} },
  ],
  branches: [
    { id: 'branch-alpha-1', clanId: 'clan-alpha', name: 'Synthetic branch A' },
    { id: 'branch-beta-1', clanId: 'clan-beta', name: 'Synthetic branch B' },
  ],
  accounts: [{ id: 'account-shared', authSubject: 'synthetic-auth-subject' }],
  memberships: [
    { id: 'membership-alpha', accountId: 'account-shared', clanId: 'clan-alpha', role: 'viewer' },
    { id: 'membership-beta', accountId: 'account-shared', clanId: 'clan-beta', role: 'admin' },
  ],
  people: [
    { id: 'person-alpha-root', clanId: 'clan-alpha', branchId: 'branch-alpha-1', displayName: 'Synthetic Person A', generationNo: 1 },
    { id: 'person-alpha-child', clanId: 'clan-alpha', branchId: 'branch-alpha-1', displayName: 'Synthetic Person A2', generationNo: 2 },
    { id: 'person-alpha-partner', clanId: 'clan-alpha', branchId: 'branch-alpha-1', displayName: 'Synthetic Person A3', generationNo: 1 },
    { id: 'person-beta-root', clanId: 'clan-beta', branchId: 'branch-beta-1', displayName: 'Synthetic Person B', generationNo: 1 },
  ],
  parentages: [{ id: 'parentage-alpha', clanId: 'clan-alpha', parentId: 'person-alpha-root', childId: 'person-alpha-child', kind: 'biological' }],
  unions: [{ id: 'union-alpha', clanId: 'clan-alpha', status: 'unknown', partnerIds: ['person-alpha-root', 'person-alpha-partner'] }],
};

export function hasValidTenantReferences(fixture: TenantFixture): boolean {
  const clans = new Set(fixture.clans.map(item => item.id));
  const accounts = new Set(fixture.accounts.map(item => item.id));
  const people = new Map(fixture.people.map(item => [item.id, item]));
  const branches = new Map(fixture.branches.map(item => [item.id, item]));
  if (fixture.branches.some(branch => !clans.has(branch.clanId))) return false;
  if (fixture.memberships.some(m => !accounts.has(m.accountId) || !clans.has(m.clanId) || (m.linkedPersonId && people.get(m.linkedPersonId)?.clanId !== m.clanId))) return false;
  if (fixture.people.some(p => !clans.has(p.clanId) || (p.branchId && branches.get(p.branchId)?.clanId !== p.clanId))) return false;
  if (fixture.parentages.some(edge => people.get(edge.parentId)?.clanId !== edge.clanId || people.get(edge.childId)?.clanId !== edge.clanId || edge.parentId === edge.childId)) return false;
  if (fixture.unions.some(union => union.partnerIds.length !== 2 || union.partnerIds[0] === union.partnerIds[1] || union.partnerIds.some(id => people.get(id)?.clanId !== union.clanId))) return false;
  return true;
}
