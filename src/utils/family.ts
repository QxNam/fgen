/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ChildRelationType, FamilyMember, MarriageStatus, SpouseRelation } from '../types';

export interface ResolvedSpouse {
  member: FamilyMember;
  relation: SpouseRelation;
}

/**
 * Chuẩn hóa danh sách quan hệ vợ/chồng của một thành viên (gộp cả `spouses`, `spouseId`, và liên kết ngược).
 */
export function getNormalizedSpouseRelations(
  member: FamilyMember,
  allMembers: FamilyMember[]
): SpouseRelation[] {
  const map = new Map<string, SpouseRelation>();

  if (member.spouses && member.spouses.length > 0) {
    member.spouses.forEach((rel, index) => {
      if (!rel.spouseId || rel.spouseId === member.id) return;
      if (!map.has(rel.spouseId)) {
        map.set(rel.spouseId, {
          spouseId: rel.spouseId,
          order: rel.order ?? index + 1,
          status: rel.status || 'current',
          label: rel.label?.trim() || undefined
        });
      }
    });
  }

  if (member.spouseId && member.spouseId !== member.id && !map.has(member.spouseId)) {
    map.set(member.spouseId, {
      spouseId: member.spouseId,
      order: map.size + 1,
      status: 'current'
    });
  }

  // Kiểm tra các liên kết ngược từ các thành viên khác trỏ về member.id
  allMembers.forEach(other => {
    if (other.id === member.id) return;
    const reverseRel = other.spouses?.find(s => s.spouseId === member.id);
    const hasReverse = Boolean(reverseRel) || other.spouseId === member.id;
    if (hasReverse && !map.has(other.id)) {
      map.set(other.id, {
        spouseId: other.id,
        order: map.size + 1,
        status: reverseRel?.status || 'current'
      });
    }
  });

  return Array.from(map.values()).sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
}

/**
 * Trả về danh sách đầy đủ các bạn đời đã được resolve thành FamilyMember.
 */
export function getResolvedSpouses(
  member: FamilyMember,
  allMembers: FamilyMember[]
): ResolvedSpouse[] {
  const memberById = new Map(allMembers.map(m => [m.id, m]));
  const relations = getNormalizedSpouseRelations(member, allMembers);
  const result: ResolvedSpouse[] = [];

  relations.forEach((relation, idx) => {
    const spMember = memberById.get(relation.spouseId);
    if (spMember) {
      result.push({
        member: spMember,
        relation: {
          ...relation,
          order: relation.order ?? idx + 1
        }
      });
    }
  });

  return result;
}

export function getChildTypeLabel(childType?: ChildRelationType): string {
  switch (childType) {
    case 'adopted':
      return 'Con nuôi';
    case 'step':
      return 'Con riêng';
    default:
      return 'Con ruột';
  }
}

export function getMarriageStatusLabel(status?: MarriageStatus): string {
  switch (status) {
    case 'divorced':
      return 'Đã ly hôn';
    case 'widowed':
      return 'Đã khuất / Góa';
    default:
      return 'Đang chung sống';
  }
}
