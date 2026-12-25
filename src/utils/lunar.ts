/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

const CAN = ["Canh", "Tân", "Nhâm", "Quý", "Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ"];
const CHI = ["Thân", "Dậu", "Tuất", "Hợi", "Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi"];

/**
 * Lấy danh xưng Can Chi của một năm dương lịch bất kỳ.
 * Ví dụ: 1989 -> Kỷ Tỵ, 2026 -> Bính Ngọ
 */
export function getCanChiYear(year: number | string): string {
  const y = typeof year === 'string' ? parseInt(year, 10) : year;
  if (isNaN(y) || y < 1) return "";
  
  // Can tương ứng với chữ số cuối cùng của năm Dương lịch
  // 1950 -> Canh Dần: Canh = 1950 % 10 = 0.
  // 1951 -> Tân Mão: Tân = 1951 % 10 = 1.
  // Công thức chuẩn: Can = year % 10
  // Số cuối cùng: 0=Canh, 1=Tân, 2=Nhâm, 3=Quý, 4=Giáp, 5=Ất, 6=Bính, 7=Đinh, 8=Mậu, 9=Kỷ.
  const canIndex = y % 10;
  const canStr = CAN[canIndex];

  // Chi tương ứng với số dư của năm chia cho 12
  // Công thức chuẩn: Chi = year % 12
  // Dư: 0=Thân, 1=Dậu, 2=Tuất, 3=Hợi, 4=Tý, 5=Sửu, 6=Dần, 7=Mão, 8=Thìn, 9=Tỵ, 10=Ngọ, 11=Mùi.
  const chiIndex = y % 12;
  const chiStr = CHI[chiIndex];

  return `${canStr} ${chiStr}`;
}

/**
 * Trả về danh sách tên 12 con giáp tiếng Việt tương ứng
 */
export function getZodiacSign(year: number | string): { name: string; icon: string } {
  const y = typeof year === 'string' ? parseInt(year, 10) : year;
  if (isNaN(y) || y < 1) return { name: "Chưa rõ", icon: "🐉" };
  const canChi = getCanChiYear(y);
  const animal = canChi.split(" ")[1] || "";
  
  const animalIcons: Record<string, string> = {
    "Tý": "🐀", "Sửu": "🐃", "Dần": "🐅", "Mão": "🐈",
    "Thìn": "🐉", "Tỵ": "🐍", "Ngọ": "🐎", "Mùi": "🐐",
    "Thân": "🐒", "Dậu": "🐓", "Tuất": "🐕", "Hợi": "🐖"
  };

  return {
    name: animal,
    icon: animalIcons[animal] || "🧬"
  };
}

/**
 * Sắp xếp tháng âm lịch để hiện các ngày giỗ theo trình tự thời gian âm lịch trong năm
 */
export function compareLunarDates(
  a: { day: number; month: number },
  b: { day: number; month: number }
): number {
  if (a.month !== b.month) {
    return a.month - b.month;
  }
  return a.day - b.day;
}

/**
 * Chuyển ngày dạng số (ví dụ 13) thành chữ kiểu truyền thống (mùng Một, mười Hai...)
 */
export function formatLunarDayText(day: number): string {
  if (day <= 0 || day > 31) return String(day);
  if (day === 1) return "Mùng Một";
  if (day === 10) return "Mùng Mười";
  if (day < 10) {
    const arr = ["", "Một", "Hai", "Ba", "Tư", "Năm", "Sáu", "Bảy", "Tám", "Chín"];
    return "Mùng " + arr[day];
  }
  if (day === 20) return "Ngày Hai Mươi";
  if (day === 30) return "Ngày Ba Mươi";
  
  const chuc = Math.floor(day / 10);
  const donVi = day % 10;
  
  let chucStr = chuc === 1 ? "Mười" : (chuc === 2 ? "Hai Mươi" : "Ba Mươi");
  let donViStr = "";
  
  if (donVi === 1) donViStr = "Mốt";
  else if (donVi === 5) donViStr = "Lăm";
  else if (donVi > 0) {
    const arr = ["", "", "Hai", "Ba", "Tư", "", "Sáu", "Bảy", "Tám", "Chín"];
    donViStr = arr[donVi];
  }
  
  return chucStr + (donViStr ? " " + donViStr : "");
}
