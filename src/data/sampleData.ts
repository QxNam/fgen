/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { FamilyMember, ClanConfig, FamilyEvent } from '../types';

// Keep the existing storage version so this refactor does not reset data.
export const DEMO_DATA_VERSION = 'quach_huu_18_24_v2';

export const INITIAL_CLAN_CONFIG: ClanConfig = {
  clanName: "Quách Hữu",
  patriarchName: "Truyền thừa từ Cụ Quách Hữu Sừng",
  ancestorOrigin: "Từ Đường Dòng Họ Quách Hữu",
  hallOfFameTitle: "Gia Phả Dòng Họ Quách Hữu",
  memberDefaults: { lastName: "Quách", middleName: "Hữu", branch: "Dòng chính", initialGeneration: 18 },
  defaultEventLocation: "Từ Đường Dòng Họ Quách Hữu",
  historySummary: "Gia phả dòng họ Quách Hữu lưu giữ phả hệ từ Cụ Tổ Đời thứ 18 Quách Hữu Sừng và Cụ Bà Nguyễn Thị Kha truyền nối qua các thế hệ đến Đời thứ 24, giúp con cháu ghi nhớ cội nguồn, tôn ti trật tự và gắn kết tình thân dòng tộc."
};

export function restoreLegacyDemoDefaults(config: ClanConfig): ClanConfig {
  const keys = ['clanName', 'patriarchName', 'ancestorOrigin', 'hallOfFameTitle', 'historySummary'] as const;
  if (config.memberDefaults !== undefined || !keys.every(key => config[key] === INITIAL_CLAN_CONFIG[key])) return config;
  return {
    ...config,
    memberDefaults: { ...INITIAL_CLAN_CONFIG.memberDefaults },
    defaultEventLocation: config.defaultEventLocation ?? INITIAL_CLAN_CONFIG.defaultEventLocation,
  };
}

export const INITIAL_MEMBERS: FamilyMember[] = [
  // --- ĐỜI THỨ 18 ---
  {
    id: "g18_sung",
    lastName: "Quách",
    middleName: "Hữu",
    firstName: "Sừng",
    fullName: "Quách Hữu Sừng",
    gender: "Nam",
    generation: 18,
    branch: "Thượng Tổ (Đời 18)",
    isDeceased: true,
    templeName: "Cụ ông Đời thứ 18",
    realName: "Quách Hữu Sừng",
    fatherId: null,
    motherId: null,
    spouseId: "g18_kha"
  },
  {
    id: "g18_kha",
    lastName: "Nguyễn",
    middleName: "Thị",
    firstName: "Kha",
    fullName: "Nguyễn Thị Kha",
    gender: "Nữ",
    generation: 18,
    branch: "Thượng Tổ (Đời 18)",
    isDeceased: true,
    templeName: "Cụ bà Đời thứ 18",
    realName: "Nguyễn Thị Kha",
    fatherId: null,
    motherId: null,
    spouseId: "g18_sung"
  },

  // --- ĐỜI THỨ 19 ---
  {
    id: "g19_cat",
    lastName: "Quách",
    middleName: "Hữu",
    firstName: "Cát",
    fullName: "Quách Hữu Cát",
    gender: "Nam",
    generation: 19,
    branch: "Dòng chính (Đời 19)",
    isDeceased: true,
    realName: "Quách Hữu Cát",
    fatherId: "g18_sung",
    motherId: "g18_kha",
    spouseId: null
  },

  // --- ĐỜI THỨ 20 ---
  {
    id: "g20_chut",
    lastName: "Quách",
    middleName: "Hữu",
    firstName: "Chút",
    fullName: "Quách Hữu Chút",
    gender: "Nam",
    generation: 20,
    branch: "Dòng chính (Đời 20)",
    isDeceased: true,
    realName: "Quách Hữu Chút",
    fatherId: "g19_cat",
    motherId: null,
    spouseId: "g20_bich"
  },
  {
    id: "g20_bich",
    lastName: "Nguyễn",
    middleName: "Thị",
    firstName: "Bích",
    fullName: "Nguyễn Thị Bích",
    gender: "Nữ",
    generation: 20,
    branch: "Dòng chính (Đời 20)",
    isDeceased: true,
    realName: "Nguyễn Thị Bích",
    fatherId: null,
    motherId: null,
    spouseId: "g20_chut"
  },
  {
    id: "g20_doa",
    lastName: "Quách",
    middleName: "Thị",
    firstName: "Đóa",
    fullName: "Quách Thị Đóa",
    gender: "Nữ",
    generation: 20,
    branch: "Dòng chính (Đời 20)",
    isDeceased: true,
    realName: "Quách Thị Đóa",
    fatherId: "g19_cat",
    motherId: null,
    spouseId: null
  },
  {
    id: "g20_suong",
    lastName: "Quách",
    middleName: "Hữu",
    firstName: "Sương",
    fullName: "Quách Hữu Sương",
    gender: "Nam",
    generation: 20,
    branch: "Dòng chính (Đời 20)",
    isDeceased: true,
    realName: "Quách Hữu Sương",
    fatherId: "g19_cat",
    motherId: null,
    spouseId: null
  },
  {
    id: "g20_tu",
    lastName: "Quách",
    middleName: "Hữu",
    firstName: "Tứ",
    fullName: "Quách Hữu Tứ",
    gender: "Nam",
    generation: 20,
    branch: "Dòng chính (Đời 20)",
    isDeceased: true,
    realName: "Quách Hữu Tứ",
    fatherId: "g19_cat",
    motherId: null,
    spouseId: null
  },

  // --- ĐỜI THỨ 21 ---
  {
    id: "g21_luan",
    lastName: "Quách",
    middleName: "Hữu",
    firstName: "Luận",
    fullName: "Quách Hữu Luận",
    gender: "Nam",
    generation: 21,
    branch: "Dòng chính (Đời 21)",
    isDeceased: true,
    realName: "Quách Hữu Luận",
    fatherId: "g20_chut",
    motherId: "g20_bich",
    spouseId: "g21_hue"
  },
  {
    id: "g21_hue",
    lastName: "Nguyễn",
    middleName: "Thị",
    firstName: "Huệ",
    fullName: "Nguyễn Thị Huệ",
    gender: "Nữ",
    generation: 21,
    branch: "Dòng chính (Đời 21)",
    isDeceased: true,
    realName: "Nguyễn Thị Huệ",
    fatherId: null,
    motherId: null,
    spouseId: "g21_luan"
  },
  {
    id: "g21_choat",
    lastName: "Quách",
    middleName: "Thị",
    firstName: "Choát",
    fullName: "Quách Thị Choát",
    gender: "Nữ",
    generation: 21,
    branch: "Dòng chính (Đời 21)",
    isDeceased: true,
    realName: "Quách Thị Choát",
    fatherId: "g20_chut",
    motherId: "g20_bich",
    spouseId: null
  },
  {
    id: "g21_diec",
    lastName: "Quách",
    middleName: "Thị",
    firstName: "Diệc",
    fullName: "Quách Thị Diệc",
    gender: "Nữ",
    generation: 21,
    branch: "Dòng chính (Đời 21)",
    isDeceased: true,
    realName: "Quách Thị Diệc",
    fatherId: "g20_chut",
    motherId: "g20_bich",
    spouseId: null
  },
  {
    id: "g21_nong",
    lastName: "Quách",
    middleName: "Thị",
    firstName: "Nông",
    fullName: "Quách Thị Nông",
    gender: "Nữ",
    generation: 21,
    branch: "Dòng chính (Đời 21)",
    isDeceased: true,
    realName: "Quách Thị Nông",
    fatherId: "g20_chut",
    motherId: "g20_bich",
    spouseId: null
  },

  // --- ĐỜI THỨ 22 ---
  {
    id: "g22_ly",
    lastName: "Quách",
    middleName: "Hữu",
    firstName: "Lý",
    fullName: "Quách Hữu Lý",
    gender: "Nam",
    generation: 22,
    branch: "Nhánh ông Quách Hữu Lý",
    isDeceased: false,
    realName: "Quách Hữu Lý",
    fatherId: "g21_luan",
    motherId: "g21_hue",
    spouseId: "g22_pham_thanh"
  },
  {
    id: "g22_pham_thanh",
    lastName: "Phạm",
    middleName: "Thị",
    firstName: "Thành",
    fullName: "Phạm Thị Thành",
    gender: "Nữ",
    generation: 22,
    branch: "Nhánh ông Quách Hữu Lý",
    isDeceased: false,
    realName: "Phạm Thị Thành",
    fatherId: null,
    motherId: null,
    spouseId: "g22_ly"
  },
  {
    id: "g22_san",
    lastName: "Quách",
    middleName: "Hữu",
    firstName: "San",
    fullName: "Quách Hữu San",
    gender: "Nam",
    generation: 22,
    branch: "Nhánh ông Quách Hữu San",
    isDeceased: false,
    realName: "Quách Hữu San",
    fatherId: "g21_luan",
    motherId: "g21_hue",
    spouseId: "g22_tham"
  },
  {
    id: "g22_tham",
    lastName: "Nguyễn",
    middleName: "Thị",
    firstName: "Thắm",
    fullName: "Nguyễn Thị Thắm",
    gender: "Nữ",
    generation: 22,
    branch: "Nhánh ông Quách Hữu San",
    isDeceased: false,
    realName: "Nguyễn Thị Thắm",
    fatherId: null,
    motherId: null,
    spouseId: "g22_san"
  },
  {
    id: "g22_thanh",
    lastName: "Quách",
    middleName: "Hữu",
    firstName: "Thành",
    fullName: "Quách Hữu Thành",
    gender: "Nam",
    generation: 22,
    branch: "Nhánh ông Quách Hữu Thành",
    isDeceased: true,
    realName: "Quách Hữu Thành",
    fatherId: "g21_luan",
    motherId: "g21_hue",
    spouseId: "g22_yen"
  },
  {
    id: "g22_yen",
    lastName: "Phạm",
    middleName: "Thị",
    firstName: "Yến",
    fullName: "Phạm Thị Yến",
    gender: "Nữ",
    generation: 22,
    branch: "Nhánh ông Quách Hữu Thành",
    isDeceased: false,
    realName: "Phạm Thị Yến",
    fatherId: null,
    motherId: null,
    spouseId: "g22_thanh"
  },
  {
    id: "g22_kho",
    lastName: "Quách",
    middleName: "Hữu",
    firstName: "Kho",
    fullName: "Quách Hữu Kho",
    gender: "Nam",
    generation: 22,
    branch: "Nhánh ông Quách Hữu Kho",
    isDeceased: false,
    realName: "Quách Hữu Kho",
    fatherId: "g21_luan",
    motherId: "g21_hue",
    spouseId: "g22_que"
  },
  {
    id: "g22_que",
    lastName: "Nguyễn",
    middleName: "Thị",
    firstName: "Quế",
    fullName: "Nguyễn Thị Quế",
    gender: "Nữ",
    generation: 22,
    branch: "Nhánh ông Quách Hữu Kho",
    isDeceased: false,
    realName: "Nguyễn Thị Quế",
    fatherId: null,
    motherId: null,
    spouseId: "g22_kho"
  },
  {
    id: "g22_len",
    lastName: "Quách",
    middleName: "Thị",
    firstName: "Len",
    fullName: "Quách Thị Len",
    gender: "Nữ",
    generation: 22,
    branch: "Dòng chính (Đời 22)",
    isDeceased: true,
    realName: "Quách Thị Len",
    fatherId: "g21_luan",
    motherId: "g21_hue",
    spouseId: null
  },
  {
    id: "g22_khoe",
    lastName: "Quách",
    middleName: "Thị",
    firstName: "Khoe",
    fullName: "Quách Thị Khoe",
    gender: "Nữ",
    generation: 22,
    branch: "Dòng chính (Đời 22)",
    isDeceased: false,
    realName: "Quách Thị Khoe",
    fatherId: "g21_luan",
    motherId: "g21_hue",
    spouseId: null
  },
  {
    id: "g22_lan",
    lastName: "Quách",
    middleName: "Thị",
    firstName: "Lan",
    fullName: "Quách Thị Lan",
    gender: "Nữ",
    generation: 22,
    branch: "Dòng chính (Đời 22)",
    isDeceased: false,
    realName: "Quách Thị Lan",
    fatherId: "g21_luan",
    motherId: "g21_hue",
    spouseId: null
  },

  // --- ĐỜI THỨ 23 ---
  // 1. Con của ông Quách Hữu Lý
  {
    id: "g23_toan",
    lastName: "Quách",
    middleName: "Hữu",
    firstName: "Toàn",
    fullName: "Quách Hữu Toàn",
    gender: "Nam",
    generation: 23,
    branch: "Nhánh ông Quách Hữu Lý",
    isDeceased: false,
    realName: "Quách Hữu Toàn",
    fatherId: "g22_ly",
    motherId: "g22_pham_thanh",
    spouseId: "g23_mai"
  },
  {
    id: "g23_mai",
    lastName: "Bùi",
    middleName: "Thị",
    firstName: "Mai",
    fullName: "Bùi Thị Mai",
    gender: "Nữ",
    generation: 23,
    branch: "Nhánh ông Quách Hữu Lý",
    isDeceased: false,
    realName: "Bùi Thị Mai",
    fatherId: null,
    motherId: null,
    spouseId: "g23_toan"
  },
  {
    id: "g23_dat",
    lastName: "Quách",
    middleName: "Hữu",
    firstName: "Đạt",
    fullName: "Quách Hữu Đạt",
    gender: "Nam",
    generation: 23,
    branch: "Nhánh ông Quách Hữu Lý",
    isDeceased: false,
    realName: "Quách Hữu Đạt",
    fatherId: "g22_ly",
    motherId: "g22_pham_thanh",
    spouseId: null
  },
  {
    id: "g23_anh",
    lastName: "Quách",
    middleName: "Thị",
    firstName: "Anh",
    fullName: "Quách Thị Anh",
    gender: "Nữ",
    generation: 23,
    branch: "Nhánh ông Quách Hữu Lý",
    isDeceased: false,
    realName: "Quách Thị Anh",
    fatherId: "g22_ly",
    motherId: "g22_pham_thanh",
    spouseId: null
  },

  // 2. Con của ông Quách Hữu San
  {
    id: "g23_cuong",
    lastName: "Quách",
    middleName: "Hữu",
    firstName: "Cường",
    fullName: "Quách Hữu Cường",
    gender: "Nam",
    generation: 23,
    branch: "Nhánh ông Quách Hữu San",
    isDeceased: false,
    realName: "Quách Hữu Cường",
    fatherId: "g22_san",
    motherId: "g22_tham",
    spouseId: "g23_nguyen_lan"
  },
  {
    id: "g23_nguyen_lan",
    lastName: "Nguyễn",
    middleName: "Thị",
    firstName: "Lan",
    fullName: "Nguyễn Thị Lan",
    gender: "Nữ",
    generation: 23,
    branch: "Nhánh ông Quách Hữu San",
    isDeceased: false,
    realName: "Nguyễn Thị Lan",
    fatherId: null,
    motherId: null,
    spouseId: "g23_cuong"
  },
  {
    id: "g23_thuy",
    lastName: "Quách",
    middleName: "Thị",
    firstName: "Thủy",
    fullName: "Quách Thị Thủy",
    gender: "Nữ",
    generation: 23,
    branch: "Nhánh ông Quách Hữu San",
    isDeceased: false,
    realName: "Quách Thị Thủy",
    fatherId: "g22_san",
    motherId: "g22_tham",
    spouseId: null
  },

  // 3. Con của ông Quách Hữu Thành
  {
    id: "g23_tien",
    lastName: "Quách",
    middleName: "Hữu",
    firstName: "Tiến",
    fullName: "Quách Hữu Tiến",
    gender: "Nam",
    generation: 23,
    branch: "Nhánh ông Quách Hữu Thành",
    isDeceased: false,
    realName: "Quách Hữu Tiến",
    fatherId: "g22_thanh",
    motherId: "g22_yen",
    spouseId: null
  },
  {
    id: "g23_trung",
    lastName: "Quách",
    middleName: "Hữu",
    firstName: "Trung",
    fullName: "Quách Hữu Trung",
    gender: "Nam",
    generation: 23,
    branch: "Nhánh ông Quách Hữu Thành",
    isDeceased: false,
    realName: "Quách Hữu Trung",
    fatherId: "g22_thanh",
    motherId: "g22_yen",
    spouseId: null
  },

  // 4. Con của ông Quách Hữu Kho
  {
    id: "g23_duong",
    lastName: "Quách",
    middleName: "Thị",
    firstName: "Dương",
    fullName: "Quách Thị Dương",
    gender: "Nữ",
    generation: 23,
    branch: "Nhánh ông Quách Hữu Kho",
    isDeceased: false,
    realName: "Quách Thị Dương",
    fatherId: "g22_kho",
    motherId: "g22_que",
    spouseId: null
  },
  {
    id: "g23_nam",
    lastName: "Quách",
    middleName: "Hữu",
    firstName: "Nam",
    fullName: "Quách Hữu Nam",
    gender: "Nam",
    generation: 23,
    branch: "Nhánh ông Quách Hữu Kho",
    isDeceased: false,
    realName: "Quách Hữu Nam",
    fatherId: "g22_kho",
    motherId: "g22_que",
    spouseId: null
  },

  // --- ĐỜI THỨ 24 ---
  // 1. Con của ông Quách Hữu Toàn (con ông Lý)
  {
    id: "g24_an",
    lastName: "Quách",
    middleName: "Hữu",
    firstName: "An",
    fullName: "Quách Hữu An",
    gender: "Nam",
    generation: 24,
    branch: "Nhánh ông Quách Hữu Lý",
    isDeceased: false,
    realName: "Quách Hữu An",
    fatherId: "g23_toan",
    motherId: "g23_mai",
    spouseId: null
  },
  {
    id: "g24_minh_hieu",
    lastName: "Quách",
    middleName: "Hữu Minh",
    firstName: "Hiếu",
    fullName: "Quách Hữu Minh Hiếu",
    gender: "Nam",
    generation: 24,
    branch: "Nhánh ông Quách Hữu Lý",
    isDeceased: false,
    realName: "Quách Hữu Minh Hiếu",
    fatherId: "g23_toan",
    motherId: "g23_mai",
    spouseId: null
  },

  // 2. Con của ông Quách Hữu Cường (con ông San)
  {
    id: "g24_su",
    lastName: "Quách",
    middleName: "Thị",
    firstName: "Su",
    fullName: "Quách Thị Su",
    gender: "Nữ",
    generation: 24,
    branch: "Nhánh ông Quách Hữu San",
    isDeceased: false,
    realName: "Quách Thị Su",
    fatherId: "g23_cuong",
    motherId: "g23_nguyen_lan",
    spouseId: null
  }
];

export const INITIAL_EVENTS: FamilyEvent[] = [];
