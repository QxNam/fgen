/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { ClanConfig, FamilyMember } from '../types';
import { getClanWatermark } from '../utils/clanDefaults';
import { getZodiacSign, formatLunarDayText, getCanChiYear } from '../utils/lunar';
import { isSafeImageUrl } from '../utils/image';
import { getChildTypeLabel, getMarriageStatusLabel, getResolvedSpouses } from '../utils/family';
import { 
  X, 
  MapPin, 
  Calendar, 
  Heart, 
  User, 
  ArrowRight, 
  Award,
  BookOpen,
  Plus,
  Compass,
  CornerDownRight,
  Image as ImageIcon,
  Edit3,
  ChevronLeft,
  ChevronRight,
  ZoomIn
} from 'lucide-react';

interface MemberDrawerProps {
  config: ClanConfig;
  member: FamilyMember | null;
  allMembers: FamilyMember[];
  onClose: () => void;
  onSelectMember: (id: string) => void;
  onAddRelative: (member: FamilyMember, relation: 'child' | 'spouse') => void;
  onEditMember?: (member: FamilyMember) => void;
}

export default function MemberDrawer({
  config,
  member,
  allMembers,
  onClose,
  onSelectMember,
  onAddRelative,
  onEditMember
}: MemberDrawerProps) {
  const [avatarError, setAvatarError] = useState(false);
  const [brokenPhotoIds, setBrokenPhotoIds] = useState<Record<string, boolean>>({});
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    setAvatarError(false);
    setBrokenPhotoIds({});
    setLightboxIndex(null);
  }, [member?.id, member?.avatar, member?.photos]);

  const validPhotos = useMemo(() => {
    if (!member?.photos) return [];
    return member.photos.filter(p => isSafeImageUrl(p.url));
  }, [member?.photos]);

  const lightboxItems = useMemo(() => {
    if (!member) return [];
    const items: { url: string; caption?: string }[] = [];
    if (member.avatar && isSafeImageUrl(member.avatar) && !avatarError) {
      items.push({ url: member.avatar, caption: `Chân dung: ${member.fullName}` });
    }
    validPhotos.forEach(p => {
      if (!brokenPhotoIds[p.id] && p.url !== member.avatar) {
        items.push({ url: p.url, caption: p.caption });
      }
    });
    return items;
  }, [member, avatarError, validPhotos, brokenPhotoIds]);

  if (!member) return null;

  // Tìm các người liên quan trong gia phả
  const father = member.fatherId ? allMembers.find(m => m.id === member.fatherId) : null;
  const mother = member.motherId ? allMembers.find(m => m.id === member.motherId) : null;
  
  // Danh sách bạn đời (hỗ trợ nhiều đời vợ / nhiều đời chồng)
  const resolvedSpouses = getResolvedSpouses(member, allMembers);

  // Danh sách con cái
  const children = allMembers
    .filter(m => m.fatherId === member.id || m.motherId === member.id)
    .sort((a, b) => (a.birthDate || '').localeCompare(b.birthDate || ''));

  // Động vật bản mệnh (12 con giáp)
  const birthYear = member.birthDate ? new Date(member.birthDate).getFullYear() : null;
  const zodiac = birthYear ? getZodiacSign(birthYear) : null;
  const canChiYear = birthYear ? getCanChiYear(birthYear) : null;

  const deathYear = member.deathDate ? new Date(member.deathDate).getFullYear() : null;
  const canChiDeathYear = deathYear ? getCanChiYear(deathYear) : null;

  return (
    <div className="fixed inset-0 sm:inset-auto sm:right-6 sm:top-[88px] sm:bottom-6 w-full sm:w-[420px] bg-white dark:bg-stone-900 border-t sm:border border-stone-200 dark:border-stone-800 shadow-2xl z-50 flex flex-col rounded-t-3xl sm:rounded-2xl overflow-hidden transition-all duration-300 animate-slide-in h-[85vh] sm:h-auto mt-auto sm:mt-0">
      
      {/* Drawer Header */}
      <div className="p-5 border-b border-stone-100 dark:border-stone-800 bg-emerald-900/5 text-stone-800 dark:text-stone-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="p-1.5 bg-emerald-800 dark:bg-emerald-600 rounded-lg text-white font-serif text-sm font-bold shadow-sm">
            Đại {member.generation}
          </span>
          <div>
            <h3 className="font-serif font-bold text-base sm:text-lg text-emerald-950 dark:text-emerald-300 tracking-tight">
              Lược Sử Thành Viên
            </h3>
            <p className="text-[10px] text-stone-500 font-mono tracking-wide">
              MÃ ĐỊNH DANH: {member.id}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-1.5">
          {onEditMember && (
            <button
              onClick={() => onEditMember(member)}
              className="px-2.5 py-1.5 rounded-lg border border-emerald-800/20 dark:border-emerald-700/40 bg-white/80 dark:bg-stone-800 hover:bg-emerald-50 dark:hover:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center gap-1 transition-colors"
              title="Hiệu chỉnh phả thư & hình ảnh"
            >
              <Edit3 size={13} />
              <span>Hiệu chỉnh</span>
            </button>
          )}
          <button 
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-500 hover:text-stone-800 dark:hover:text-stone-200 transition-colors"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Drawer Body - Scrollable */}
      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        
        {/* Banner chính & Avatar ký hiệu / ảnh chân dung */}
        <div className="flex items-start gap-4 pb-4 border-b border-stone-100 dark:border-stone-800">
          {member.avatar && isSafeImageUrl(member.avatar) && !avatarError ? (
            <button
              type="button"
              onClick={() => {
                const idx = lightboxItems.findIndex(item => item.url === member.avatar);
                setLightboxIndex(idx >= 0 ? idx : 0);
              }}
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl relative overflow-hidden border-2 border-emerald-300 dark:border-emerald-800 shrink-0 group shadow-sm cursor-zoom-in"
              title="Xem ảnh chân dung lớn"
            >
              <img
                src={member.avatar}
                alt={member.fullName}
                referrerPolicy="no-referrer"
                onError={() => setAvatarError(true)}
                className="w-full h-full object-cover"
              />
              <span className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                <ZoomIn size={16} />
              </span>
            </button>
          ) : (
            <div className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl flex flex-col items-center justify-center font-serif relative overflow-hidden bg-gradient-to-br border-2 shrink-0
              ${member.isDeceased 
                ? 'from-stone-100 to-stone-200 border-stone-300 dark:from-stone-950 dark:to-stone-900 dark:border-stone-700' 
                : member.gender === 'Nam'
                  ? 'from-emerald-50 to-emerald-100 dark:from-emerald-950 dark:to-emerald-900/40 border-emerald-300 dark:border-emerald-800'
                  : 'from-amber-50 to-amber-100 dark:from-amber-950 dark:to-amber-900/40 border-amber-300 dark:border-amber-800'
              }
            `}>
              {member.isDeceased ? (
                <span className="text-2xl text-stone-500 dark:text-stone-600">🕯️</span>
              ) : (
                <span className="text-3xl">{member.gender === 'Nam' ? '🫅' : '👸'}</span>
              )}
              <span className="text-[9px] font-sans font-bold uppercase tracking-wider text-stone-400 mt-1 dark:text-stone-500">
                {member.gender}
              </span>
            </div>
          )}

          <div className="flex-1 space-y-1.5">
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-stone-900 dark:text-stone-100 leading-tight">
              {member.fullName}
            </h2>
            
            {/* Tên danh phong cổ truyền */}
            {(member.templeName || member.realName) && (
              <div className="space-y-0.5">
                {member.templeName && (
                  <p className="text-xs text-amber-700 dark:text-amber-400 font-serif flex items-center gap-1">
                    <Award size={12} />
                    <span>Thần thụy/Tự hiệu: <strong>{member.templeName}</strong></span>
                  </p>
                )}
                {member.realName && member.realName !== member.fullName && (
                  <p className="text-[11px] text-stone-500 dark:text-stone-400">
                     Tên húy quy tiên: <code className="bg-stone-50 dark:bg-stone-950 px-1 py-0.2 rounded font-mono">{member.realName}</code>
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-1.5 pt-1">
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium border
                ${member.isDeceased 
                  ? 'bg-stone-100 text-stone-600 border-stone-200 dark:bg-stone-800 dark:text-stone-400 dark:border-stone-700' 
                  : 'bg-emerald-50 text-emerald-800 border-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-900'
                }
              `}>
                {member.branch}
              </span>
              {member.childType && member.childType !== 'biological' && (
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${
                  member.childType === 'adopted'
                    ? 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800'
                    : 'bg-violet-50 text-violet-800 border-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800'
                }`}>
                  {getChildTypeLabel(member.childType)}
                </span>
              )}
              {!member.isDeceased && zodiac && (
                <span className="text-[10px] bg-amber-50 text-amber-800 border-amber-100 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900 px-2 py-0.5 rounded-full font-medium border">
                  Tuổi {zodiac.name} ({canChiYear})
                </span>
              )}
            </div>
            {member.relationNote && (
              <p className="text-[11px] text-stone-500 dark:text-stone-400 italic pt-0.5">
                {member.relationNote}
              </p>
            )}
          </div>
        </div>

        {/* Thông tin sinh tạ (Thời gian biểu) */}
        <div className="p-4 rounded-xl bg-stone-50 dark:bg-stone-950/50 border border-stone-100 dark:border-stone-800 space-y-3.5">
          <div className="flex items-start gap-3">
            <Calendar size={16} className="text-emerald-700 dark:text-emerald-500 mt-0.5 shrink-0" />
            <div className="text-xs space-y-1">
              <p className="font-semibold text-stone-500 dark:text-stone-400 uppercase tracking-widest text-[9px]">
                Thông tin ngày sinh
              </p>
              <p className="font-semibold text-stone-800 dark:text-stone-100 text-[13px]">
                {member.birthDate ? `Dương lịch: ${member.birthDate}` : "Dương lịch: Chưa rõ"}
              </p>
              {member.birthDateLunar && (
                <p className="text-stone-500 dark:text-stone-400 font-serif text-[12px]">
                  Âm lịch: {member.birthDateLunar} {canChiYear && `(${canChiYear})`}
                </p>
              )}
            </div>
          </div>

          <div className="h-[1px] bg-stone-200/50 dark:bg-stone-800" />

          {member.isDeceased ? (
            <div className="flex items-start gap-3">
              <Calendar size={16} className="text-red-600 dark:text-red-400 mt-0.5 shrink-0" />
              <div className="text-xs space-y-1">
                <p className="font-semibold text-red-600 dark:text-red-400 uppercase tracking-widest text-[9px]">
                  Thông tin tạ thế (Đã mất)
                </p>
                <p className="font-semibold text-stone-800 dark:text-stone-100 text-[13px]">
                  Dương lịch: {member.deathDate || "Khoảng ngày tổ khảo tạ thế"}
                </p>
                {member.deathDateLunar && (
                  <p className="text-stone-500 dark:text-stone-400 font-serif text-[12px]">
                    Âm lịch: {member.deathDateLunar} {canChiDeathYear && `(${canChiDeathYear})`}
                  </p>
                )}
                {member.deathAnniversaryLunar && (
                  <div className="mt-1 bg-red-500/10 dark:bg-red-500/5 px-2.5 py-1 rounded inline-flex items-center gap-1.5 text-xs text-red-700 dark:text-red-400 font-semibold border border-red-500/20">
                    🏮 Ngày kỵ nhật giỗ thờ: Ngày {formatLunarDayText(member.deathAnniversaryLunar.day)} tháng {member.deathAnniversaryLunar.month} Âm lịch
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-3">
              <MapPin size={16} className="text-emerald-700 dark:text-emerald-500 mt-0.5 shrink-0" />
              <div className="text-xs space-y-1">
                <p className="font-semibold text-stone-500 dark:text-stone-400 uppercase tracking-widest text-[9px]">
                  Nơi cư ngụ hiện thời
                </p>
                <p className="font-medium text-stone-800 dark:text-stone-100 text-[13px]">
                  {member.currentResidence || "Yên ổn tại tư thất dòng tộc"}
                </p>
              </div>
            </div>
          )}

          {member.isDeceased && member.burialPlace && (
            <>
              <div className="h-[1px] bg-stone-200 dark:bg-stone-800" />
              <div className="flex items-start gap-3">
                <Compass size={16} className="text-amber-700 dark:text-amber-500 mt-0.5 shrink-0" />
                <div className="text-xs space-y-1">
                  <p className="font-semibold text-stone-500 dark:text-stone-400 uppercase tracking-widest text-[9px]">
                    Nơi an nghỉ (Mộ phần bảo tháp)
                  </p>
                  <p className="font-serif text-stone-700 dark:text-stone-300 italic text-[12px]">
                    {member.burialPlace}
                  </p>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Tiểu sử hành trạng (Biography) */}
        {member.biography && (
          <div className="space-y-2">
            <h4 className="font-serif font-bold text-sm text-stone-800 dark:text-stone-200 flex items-center gap-1.5 border-b border-stone-100 dark:border-stone-800 pb-1">
              <BookOpen size={14} className="text-emerald-800 dark:text-emerald-400" />
              <span>Tiểu Sử & Đóng Góp</span>
            </h4>
            
            {/* Giả lập thẻ Parchment cổ điển tinh tế */}
            <div className="p-4 bg-amber-50/45 dark:bg-stone-950/25 rounded-md border border-amber-900/10 dark:border-stone-800 relative">
              <div className="absolute top-1 right-2 opacity-5 font-serif text-3xl font-bold">{getClanWatermark(config)}</div>
              <p className="text-stone-700 dark:text-stone-300 text-xs font-serif leading-relaxed text-justify whitespace-pre-wrap">
                {member.biography}
              </p>
            </div>
          </div>
        )}

        {/* Thư viện hình ảnh tư liệu */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between border-b border-stone-100 dark:border-stone-800 pb-1">
            <h4 className="font-serif font-bold text-sm text-stone-800 dark:text-stone-200 flex items-center gap-1.5">
              <ImageIcon size={14} className="text-emerald-800 dark:text-emerald-400" />
              <span>Thư Viện Hình Ảnh ({validPhotos.length})</span>
            </h4>
            {onEditMember && (
              <button
                type="button"
                onClick={() => onEditMember(member)}
                className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-0.5"
              >
                <Plus size={11} />
                <span>Thêm / Sửa ảnh</span>
              </button>
            )}
          </div>

          {validPhotos.length > 0 ? (
            <div className="grid grid-cols-2 gap-2.5">
              {validPhotos.map(photo => {
                const isBroken = Boolean(brokenPhotoIds[photo.id]);
                const lbIdx = lightboxItems.findIndex(item => item.url === photo.url);

                return (
                  <div
                    key={photo.id}
                    className="rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950/60 overflow-hidden flex flex-col"
                  >
                    <div className="aspect-[4/3] bg-stone-100 dark:bg-stone-900 relative overflow-hidden group">
                      {isBroken ? (
                        <div className="w-full h-full flex flex-col items-center justify-center text-stone-400 text-[10px]">
                          <ImageIcon size={18} />
                          <span className="mt-1">Lỗi tải ảnh</span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => lbIdx >= 0 && setLightboxIndex(lbIdx)}
                          className="w-full h-full block cursor-zoom-in"
                        >
                          <img
                            src={photo.url}
                            alt={photo.caption || member.fullName}
                            referrerPolicy="no-referrer"
                            onError={() => setBrokenPhotoIds(prev => ({ ...prev, [photo.id]: true }))}
                            className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                          />
                        </button>
                      )}
                    </div>
                    {photo.caption && (
                      <p className="px-2 py-1.5 text-[11px] text-stone-600 dark:text-stone-300 leading-snug line-clamp-2">
                        {photo.caption}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-3 rounded-xl border border-dashed border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-950/30 text-center space-y-1.5">
              <p className="text-[11px] text-stone-400 dark:text-stone-500">
                Chưa có hình ảnh tư liệu nào cho thành viên này.
              </p>
              {onEditMember && (
                <button
                  type="button"
                  onClick={() => onEditMember(member)}
                  className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
                >
                  <Plus size={11} />
                  <span>Cập nhật hình ảnh trong Hiệu Chỉnh Phả Thư</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Quan hệ trực hệ gia đình */}
        <div className="space-y-4">
          <h4 className="font-serif font-bold text-sm text-stone-800 dark:text-stone-200 flex items-center gap-1.5 border-b border-stone-100 dark:border-stone-800 pb-1">
            <User size={14} className="text-emerald-800 dark:text-emerald-400" />
            <span>Phả Hệ Huyết Mạch (Trực hệ)</span>
          </h4>

          <div className="space-y-2.5 text-xs">
            {/* Phụ thân */}
            <div className="flex items-center justify-between p-2 rounded-lg hover:bg-stone-50 dark:hover:bg-stone-800">
              <span className="text-stone-500">Phụ thân (Cha):</span>
              {father ? (
                <button 
                  onClick={() => onSelectMember(father.id)}
                  className="font-semibold text-emerald-800 hover:text-emerald-600 dark:text-emerald-400 dark:hover:text-emerald-300 flex items-center gap-1"
                >
                  {father.fullName}
                  <ArrowRight size={12} />
                </button>
              ) : (
                <span className="text-stone-400 italic">Thủy tổ hoặc chưa cập nhật</span>
              )}
            </div>

            {/* Mẫu thân */}
            <div className="flex items-center justify-between p-2 rounded-lg hover:bg-stone-50 dark:hover:bg-stone-800">
              <span className="text-stone-500">Mẫu thân (Mẹ):</span>
              {mother ? (
                <button 
                  onClick={() => onSelectMember(mother.id)}
                  className="font-semibold text-emerald-800 hover:text-emerald-600 dark:text-emerald-400 dark:hover:text-emerald-300 flex items-center gap-1"
                >
                  {mother.fullName}
                  <ArrowRight size={12} />
                </button>
              ) : (
                <span className="text-stone-400 italic">Thủy tổ hoặc chưa cập nhật</span>
              )}
            </div>

            {/* Bạn đời (Hỗ trợ nhiều đời vợ / nhiều đời chồng) */}
            <div className="p-2 rounded-lg bg-stone-50/50 dark:bg-stone-950/20 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-stone-500 font-medium">
                  Bạn đời ({member.gender === 'Nam' ? 'Vợ' : 'Chồng'}) {resolvedSpouses.length > 0 ? `(${resolvedSpouses.length})` : ''}:
                </span>
                <button 
                  onClick={() => onAddRelative(member, 'spouse')}
                  className="text-[10px] text-rose-700 hover:text-rose-600 dark:text-rose-400 dark:hover:text-rose-300 font-bold flex items-center gap-0.5"
                  title="Thêm đời vợ/chồng mới"
                >
                  <Plus size={10} />
                  <span>Thêm đời {member.gender === 'Nam' ? 'vợ' : 'chồng'}</span>
                </button>
              </div>

              {resolvedSpouses.length > 0 ? (
                <div className="space-y-1.5 pl-2 border-l border-rose-500/20">
                  {resolvedSpouses.map(({ member: sp, relation }, idx) => (
                    <button
                      key={sp.id}
                      onClick={() => onSelectMember(sp.id)}
                      className="w-full text-left p-1.5 rounded-md hover:bg-stone-100 dark:hover:bg-stone-800 flex items-center justify-between gap-2 group"
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <Heart
                          size={10}
                          className={`shrink-0 ${
                            relation.status === 'divorced'
                              ? 'text-stone-400'
                              : 'fill-rose-500/30 text-rose-600 dark:text-rose-400'
                          }`}
                        />
                        <span className="font-semibold text-amber-800 dark:text-amber-400 group-hover:underline truncate">
                          {sp.fullName}
                        </span>
                        {(resolvedSpouses.length > 1 || relation.label) && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 font-semibold shrink-0">
                            {relation.label || `Đời ${idx + 1}`}
                          </span>
                        )}
                      </span>
                      <span className="flex items-center gap-1 shrink-0 text-[9px] text-stone-400">
                        {relation.status && relation.status !== 'current' && (
                          <span>{getMarriageStatusLabel(relation.status)}</span>
                        )}
                        <ArrowRight size={11} className="text-amber-600 dark:text-amber-400" />
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-[10px] text-stone-400 italic pl-2">
                  Chưa cập nhật thông tin phối ngẫu.
                </p>
              )}
            </div>

            {/* Thứ hệ con cái */}
            <div className="p-2 rounded-lg bg-stone-50/50 dark:bg-stone-950/20">
              <div className="flex items-center justify-between mb-2">
                <span className="text-stone-500 font-medium">Danh sách con ({children.length}):</span>
                <button 
                  onClick={() => onAddRelative(member, 'child')}
                  className="text-[10px] text-emerald-800 hover:text-emerald-600 dark:text-emerald-400 dark:hover:text-emerald-300 font-bold flex items-center gap-0.5"
                >
                  <Plus size={10} />
                  <span>Khai nhánh con</span>
                </button>
              </div>

              {children.length > 0 ? (
                <div className="space-y-1.5 pl-2 border-l border-emerald-800/10 dark:border-emerald-500/10">
                  {children.map(child => {
                    const otherParentId = child.fatherId === member.id ? child.motherId : child.fatherId;
                    const otherParent = otherParentId ? allMembers.find(m => m.id === otherParentId) : null;
                    return (
                      <button
                        key={child.id}
                        onClick={() => onSelectMember(child.id)}
                        className="w-full text-left p-1 rounded hover:bg-stone-100 dark:hover:bg-stone-800 flex items-center justify-between gap-2 text-stone-700 dark:text-stone-300 hover:text-emerald-800 dark:hover:text-emerald-400 group"
                      >
                        <span className="flex items-center gap-1 min-w-0">
                          <CornerDownRight size={11} className="text-stone-400 shrink-0" />
                          <span className="truncate">{child.fullName}</span>
                          {child.childType && child.childType !== 'biological' && (
                            <span className={`text-[9px] px-1 py-0.5 rounded font-semibold shrink-0 ${
                              child.childType === 'adopted'
                                ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                                : 'bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300'
                            }`}>
                              {getChildTypeLabel(child.childType)}
                            </span>
                          )}
                          {resolvedSpouses.length > 1 && otherParent && (
                            <span className="text-[9px] text-stone-400 truncate shrink-0">
                              ({otherParent.firstName})
                            </span>
                          )}
                        </span>
                        <span className="text-[9px] font-mono bg-stone-100 dark:bg-stone-800 text-stone-500 px-1 rounded transition-colors group-hover:bg-emerald-100 dark:group-hover:bg-emerald-950 shrink-0">
                          {child.birthDate ? new Date(child.birthDate).getFullYear() : 'S.N'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[10px] text-stone-400 italic pl-2.5">
                  Chưa có thông tin con hệ nạp phả.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
      
      {/* Drawer Footer Actions */}
      <div className="p-4 border-t border-stone-100 dark:border-stone-800 bg-stone-50 dark:bg-stone-950/40 text-center text-xs flex gap-2">
        <button 
          onClick={() => onAddRelative(member, 'child')}
          className="flex-1 bg-emerald-800 hover:bg-emerald-900 text-white dark:bg-emerald-700 dark:hover:bg-emerald-600 px-4 py-2 rounded-xl transition-all font-semibold flex items-center justify-center gap-1 shadow-sm"
        >
          <Plus size={14} />
          <span>Thêm thế hệ con</span>
        </button>
        <button 
          onClick={() => onAddRelative(member, 'spouse')}
          className="bg-white hover:bg-stone-100 text-stone-700 border border-stone-200 dark:bg-stone-900 dark:text-stone-200 dark:border-stone-800 dark:hover:bg-stone-800 px-4 py-2 rounded-xl transition-all font-semibold flex items-center justify-center gap-1 shadow-xs"
        >
          <span>Thêm Vợ/Chồng</span>
        </button>
      </div>

      {/* Lightbox xem ảnh phóng to */}
      {lightboxIndex !== null && lightboxItems[lightboxIndex] && (
        <div
          className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="relative max-w-3xl max-h-[88vh] flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              className="absolute -top-10 right-0 p-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors"
              title="Đóng"
            >
              <X size={20} />
            </button>

            <div className="relative flex items-center justify-center">
              {lightboxItems.length > 1 && (
                <button
                  type="button"
                  onClick={() => setLightboxIndex((lightboxIndex - 1 + lightboxItems.length) % lightboxItems.length)}
                  className="mr-2 sm:mr-4 p-2 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors"
                  title="Ảnh trước"
                >
                  <ChevronLeft size={20} />
                </button>
              )}

              <img
                src={lightboxItems[lightboxIndex].url}
                alt={lightboxItems[lightboxIndex].caption || member.fullName}
                referrerPolicy="no-referrer"
                className="max-h-[75vh] max-w-[82vw] sm:max-w-[680px] rounded-xl object-contain shadow-2xl border border-white/10"
              />

              {lightboxItems.length > 1 && (
                <button
                  type="button"
                  onClick={() => setLightboxIndex((lightboxIndex + 1) % lightboxItems.length)}
                  className="ml-2 sm:ml-4 p-2 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors"
                  title="Ảnh tiếp theo"
                >
                  <ChevronRight size={20} />
                </button>
              )}
            </div>

            {(lightboxItems[lightboxIndex].caption || lightboxItems.length > 1) && (
              <div className="mt-3 text-center space-y-1">
                {lightboxItems[lightboxIndex].caption && (
                  <p className="text-xs sm:text-sm text-stone-200 font-serif bg-black/50 px-4 py-1.5 rounded-lg">
                    {lightboxItems[lightboxIndex].caption}
                  </p>
                )}
                {lightboxItems.length > 1 && (
                  <p className="text-[11px] text-stone-400 font-mono">
                    {lightboxIndex + 1} / {lightboxItems.length}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
