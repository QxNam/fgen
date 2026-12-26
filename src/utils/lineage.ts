/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { FamilyMember } from '../types';

export function getLineageIds(selectedId: string | null, members: FamilyMember[]): Set<string> {
  const result = new Set<string>();
  if (!selectedId) return result;
  const byId = new Map(members.map(member => [member.id, member]));
  const parents = new Set<string>();
  const descendants = new Set<string>();
  const childrenByParent = new Map<string, string[]>();
  for (const member of members) {
    for (const parentId of [member.fatherId, member.motherId]) {
      if (!parentId) continue;
      const children = childrenByParent.get(parentId) ?? [];
      children.push(member.id);
      childrenByParent.set(parentId, children);
    }
  }

  const pendingParents = [selectedId];
  while (pendingParents.length) {
    const id = pendingParents.pop()!;
    if (parents.has(id)) continue;
    parents.add(id);
    const member = byId.get(id);
    if (member) for (const parentId of [member.fatherId, member.motherId]) if (parentId) pendingParents.push(parentId);
  }

  const pendingChildren = [selectedId];
  while (pendingChildren.length) {
    const id = pendingChildren.pop()!;
    if (descendants.has(id)) continue;
    descendants.add(id);
    for (const childId of childrenByParent.get(id) ?? []) pendingChildren.push(childId);
  }
  for (const id of parents) result.add(id);
  for (const id of descendants) result.add(id);
  return result;
}
