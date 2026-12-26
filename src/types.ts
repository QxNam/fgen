/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Gender = 'Nam' | 'Nữ';

export interface MemberPhoto {
  id: string;
  url: string;
  caption?: string;
  addedAt?: string;
}

export type MarriageStatus = 'current' | 'divorced' | 'widowed';

export interface SpouseRelation {
  spouseId: string;
  order?: number;         // Thứ tự đời vợ/chồng (1, 2, 3...)
  status?: MarriageStatus;
  label?: string;         // Danh xưng/ghi chú (e.g., "Vợ cả", "Vợ hai", "Tái hôn")
}

export type ChildRelationType = 'biological' | 'adopted' | 'step';

export interface FamilyMember {
  id: string;
  lastName: string;       // họ (e.g., "Nguyễn")
  middleName: string;     // tên đệm (e.g., "Văn")
  firstName: string;      // tên (e.g., "Hùng")
  fullName: string;       // họ tên đầy đủ
  gender: Gender;
  generation: number;     // thế hệ (đời thứ nhất = 1)
  branch: string;         // Chi / Nhánh (e.g., "Ngành Trưởng", "Chi Thứ")
  
  // Thông tin ngày sinh
  birthDate?: string;       // Dương lịch (e.g., "1945-12-25" hoặc "Khoảng 1945")
  birthDateLunar?: string;  // Âm lịch (e.g., "Ngày 21 tháng Mười một năm Ất Dậu")
  
  // Thông tin tạ thế
  isDeceased: boolean;
  deathDate?: string;       // Dương lịch (e.g., "2018-09-05")
  deathDateLunar?: string;  // Âm lịch (e.g., "Ngày 26 tháng Bảy năm Mậu Tuất")
  deathAnniversaryLunar?: { // Ngày giỗ hàng năm (để lọc hiển thị timeline)
    day: number;            // Ngày âm lịch (1-30)
    month: number;          // Tháng âm lịch (1-12)
    isLeap?: boolean;       // Tháng nhuận
  };
  
  // Danh xưng truyền thống
  templeName?: string;     // Tên tự, Tên thụy, Tự hiệu (e.g., "Tự Phúc An", "Hiệu Quý Đường")
  realName?: string;       // Tên húy, Tên tục xưa (e.g., "Nguyễn Văn Tèo")
  
  // Thông tin nơi yên nghỉ & hành trạng
  burialPlace?: string;    // Mộ phần
  currentResidence?: string; // Nơi ở hiện tại (nếu còn sống)
  biography?: string;      // Tiểu sử, hành trạng, công đức xã hội/dòng họ
  
  // Hình ảnh chân dung & tư liệu kỷ niệm
  avatar?: string;         // Ảnh đại diện / chân dung
  photos?: MemberPhoto[];  // Bộ sưu tập hình ảnh của thành viên

  // Quan hệ gia đình
  fatherId: string | null;
  motherId: string | null;
  spouseId: string | null; // Giữ tương thích ngược (trỏ tới vợ/chồng đầu tiên)
  spouses?: SpouseRelation[]; // Hỗ trợ nhiều đời vợ / nhiều đời chồng
  childType?: ChildRelationType; // 'biological' (mặc định) | 'adopted' (con nuôi) | 'step' (con riêng)
  relationNote?: string;   // Ghi chú thêm (vd: "Con riêng của mẹ", "Con nuôi từ nhỏ")
}

export interface ClanMemberDefaults {
  lastName?: string;
  middleName?: string;
  branch?: string;
  initialGeneration?: number; // Used when no existing member generation is available
}

export interface ClanConfig {
  clanName: string;       // Tên dòng họ (e.g. "Nguyễn Huy")
  patriarchName: string;  // Tôn trưởng / Trưởng tộc đương nhiệm
  ancestorOrigin: string; // Quê quán Tổ quán
  hallOfFameTitle: string; // Tên từ đường/Phòng truyền thống
  historySummary: string; // Lược sử dòng họ
  memberDefaults?: ClanMemberDefaults; // Optional: legacy configs remain valid
  defaultEventLocation?: string; // Explicit empty string disables location default
}

export interface FamilyEvent {
  id: string;
  type: 'death_anniversary' | 'clan_meeting' | 'renovation' | 'other';
  title: string;
  dateSolar: string;       // Ngày dương lịch diễn ra (nếu có cố định năm nay)
  dateLunarText: string;   // Ngày âm lịch diễn ra (e.g. "Ngày 14 tháng Ba")
  lunarMonth: number;      // Dùng để sắp xếp
  lunarDay: number;        // Dùng để sắp xếp
  description: string;
  memberId?: string;       // Nếu là ngày giỗ của một thành viên cụ thể
  location?: string;
}

// Canonical tenant domain. The current demo UI still uses FamilyMember as its
// legacy view model; mapping to these records is explicit and does not infer
// an account from a person's name.
export type TenantRole = 'admin' | 'viewer';
export type ParentageKind = 'biological' | 'adopted' | 'step' | 'unknown';
export type GenealogicalDatePrecision = 'unknown' | 'year' | 'month' | 'day' | 'approximate';

export interface Clan { id: string; name: string; slug: string; settings: Record<string, unknown>; }
export interface Branch { id: string; clanId: string; name: string; }
export interface Account { id: string; authSubject: string; displayName?: string; }
export interface Membership { id: string; accountId: string; clanId: string; role: TenantRole; linkedPersonId?: string; }
export interface Person { id: string; clanId: string; branchId?: string; displayName: string; generationNo?: number; }
export interface Parentage { id: string; clanId: string; parentId: string; childId: string; kind: ParentageKind; }
export interface Union { id: string; clanId: string; status: 'current' | 'ended' | 'unknown'; partnerIds: [string, string]; }
export interface GenealogicalDate { precision: GenealogicalDatePrecision; year?: number; month?: number; day?: number; calendar?: 'solar' | 'lunar'; approximate?: boolean; }
