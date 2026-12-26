/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ChildRelationType,
  ClanConfig,
  FamilyMember,
  Gender,
  MarriageStatus,
  MemberPhoto,
  SpouseRelation
} from '../types';
import { formatMemberFullName, getMemberFormDefaults } from '../utils/clanDefaults';
import { compressImageFile, isSafeImageUrl } from '../utils/image';
import { getNormalizedSpouseRelations, getResolvedSpouses } from '../utils/family';
import {
  X,
  Calendar,
  User,
  AlignLeft,
  Compass,
  Award,
  Image as ImageIcon,
  Upload,
  Link as LinkIcon,
  Trash2,
  Star,
  Plus,
  ZoomIn,
  Heart,
  ArrowUp,
  ArrowDown
} from 'lucide-react';

interface MemberFormModalProps {
  config: ClanConfig;
  member: FamilyMember | null; // Nếu null là Thêm mới, khác null là Sửa thông tin
  allMembers: FamilyMember[];
  onClose: () => void;
  onSave: (updatedMembers: FamilyMember) => void;
  
  // Các cấu hình lập tức khi click nút phụ ở các thẻ có sẵn
  defaultParentId?: string | null;
  defaultRelationType?: 'child' | 'spouse' | null;
}

export default function MemberFormModal({
  config,
  member,
  allMembers,
  onClose,
  onSave,
  defaultParentId,
  defaultRelationType
}: MemberFormModalProps) {
  const defaults = getMemberFormDefaults(config, allMembers, defaultRelationType);
  // Biến giữ trạng thái form
  const [lastName, setLastName] = useState<string>(defaults.lastName);
  const [middleName, setMiddleName] = useState<string>(defaults.middleName);
  const [firstName, setFirstName] = useState<string>('');
  const [gender, setGender] = useState<Gender>('Nam');
  
  // Xác định đời thế hệ tự động nếu có Cha/Mẹ
  const [generation, setGeneration] = useState<number>(defaults.generation);
  const [branch, setBranch] = useState<string>(defaults.branch);

  const [birthDate, setBirthDate] = useState<string>('');
  const [birthDateLunar, setBirthDateLunar] = useState<string>('');
  
  const [isDeceased, setIsDeceased] = useState<boolean>(false);
  const [deathDate, setDeathDate] = useState<string>('');
  const [deathDateLunar, setDeathDateLunar] = useState<string>('');
  
  const [deathAnniversaryDay, setDeathAnniversaryDay] = useState<number>(1);
  const [deathAnniversaryMonth, setDeathAnniversaryMonth] = useState<number>(1);

  const [templeName, setTempleName] = useState<string>('');
  const [realName, setRealName] = useState<string>('');
  const [burialPlace, setBurialPlace] = useState<string>('');
  const [currentResidence, setCurrentResidence] = useState<string>('');
  const [biography, setBiography] = useState<string>('');

  const [fatherId, setFatherId] = useState<string>('');
  const [motherId, setMotherId] = useState<string>('');
  const [spouses, setSpouses] = useState<SpouseRelation[]>([]);
  const [childType, setChildType] = useState<ChildRelationType>('biological');
  const [relationNote, setRelationNote] = useState<string>('');

  // Trạng thái hình ảnh chân dung & thư viện ảnh
  const [avatar, setAvatar] = useState<string>('');
  const [avatarBroken, setAvatarBroken] = useState<boolean>(false);
  const [avatarUrlInput, setAvatarUrlInput] = useState<string>('');
  const [photos, setPhotos] = useState<MemberPhoto[]>([]);
  const [brokenPhotoIds, setBrokenPhotoIds] = useState<Record<string, boolean>>({});
  const [newPhotoUrl, setNewPhotoUrl] = useState<string>('');
  const [newPhotoCaption, setNewPhotoCaption] = useState<string>('');
  const [imageError, setImageError] = useState<string | null>(null);
  const [isProcessingImage, setIsProcessingImage] = useState<boolean>(false);
  const [previewPhoto, setPreviewPhoto] = useState<{ url: string; caption?: string } | null>(null);

  const avatarFileInputRef = useRef<HTMLInputElement>(null);
  const galleryFileInputRef = useRef<HTMLInputElement>(null);
  const imagesSectionRef = useRef<HTMLDivElement>(null);

  // Lọc lấy danh sách các đề xuất Cha/Mẹ/Vợ/Chồng từ đại gia cấu trúc
  const fatherCandidates = useMemo(() => {
    return allMembers.filter(m => m.gender === 'Nam' && m.id !== member?.id);
  }, [allMembers, member]);

  const motherCandidates = useMemo(() => {
    return allMembers.filter(m => m.gender === 'Nữ' && m.id !== member?.id);
  }, [allMembers, member]);

  const spouseCandidates = useMemo(() => {
    const targetGender = gender === 'Nam' ? 'Nữ' : 'Nam';
    const preferred = allMembers.filter(m => m.gender === targetGender && m.id !== member?.id);
    const others = allMembers.filter(m => m.gender !== targetGender && m.id !== member?.id);
    return { preferred, others };
  }, [allMembers, gender, member]);

  const shortcutParentRecord = useMemo(() => {
    if (!defaultParentId) return null;
    return allMembers.find(m => m.id === defaultParentId) || null;
  }, [defaultParentId, allMembers]);

  const shortcutParentExistingSpouseCount = useMemo(() => {
    if (!shortcutParentRecord) return 0;
    return getNormalizedSpouseRelations(shortcutParentRecord, allMembers).length;
  }, [shortcutParentRecord, allMembers]);

  // Đồng bộ hóa trạng thái form khi mở Modal sửa thông tin hoặc từ shortcut
  useEffect(() => {
    if (member) {
      // Đang biên tập thành viên hiện tại
      setLastName(member.lastName);
      setMiddleName(member.middleName);
      setFirstName(member.firstName);
      setGender(member.gender);
      setGeneration(member.generation);
      setBranch(member.branch || '');
      setBirthDate(member.birthDate || '');
      setBirthDateLunar(member.birthDateLunar || '');
      setIsDeceased(member.isDeceased);
      setDeathDate(member.deathDate || '');
      setDeathDateLunar(member.deathDateLunar || '');
      
      if (member.deathAnniversaryLunar) {
        setDeathAnniversaryDay(member.deathAnniversaryLunar.day);
        setDeathAnniversaryMonth(member.deathAnniversaryLunar.month);
      }
      
      setTempleName(member.templeName || '');
      setRealName(member.realName || '');
      setBurialPlace(member.burialPlace || '');
      setCurrentResidence(member.currentResidence || '');
      setBiography(member.biography || '');
      setFatherId(member.fatherId || '');
      setMotherId(member.motherId || '');
      setSpouses(getNormalizedSpouseRelations(member, allMembers));
      setChildType(member.childType || 'biological');
      setRelationNote(member.relationNote || '');
      setAvatar(member.avatar || '');
      setAvatarUrlInput(member.avatar && !member.avatar.startsWith('data:') ? member.avatar : '');
      setAvatarBroken(false);
      setPhotos(member.photos ? member.photos.map(p => ({ ...p })) : []);
      setBrokenPhotoIds({});
      setImageError(null);
    } else {
      // Thêm mới thành viên
      setLastName(defaults.lastName);
      setMiddleName(defaults.middleName);
      setFirstName('');
      setGender('Nam');
      setGeneration(defaults.generation);
      setBranch(defaults.branch);
      setBirthDate('');
      setBirthDateLunar('');
      setIsDeceased(false);
      setDeathDate('');
      setDeathDateLunar('');
      setDeathAnniversaryDay(1);
      setDeathAnniversaryMonth(1);
      setTempleName('');
      setRealName('');
      setBurialPlace('');
      setCurrentResidence('');
      setBiography('');
      setFatherId('');
      setMotherId('');
      setSpouses([]);
      setChildType('biological');
      setRelationNote('');
      setAvatar('');
      setAvatarUrlInput('');
      setAvatarBroken(false);
      setPhotos([]);
      setBrokenPhotoIds({});
      setImageError(null);

      // Xử lý nạp tự động qua SHORTCUT nhanh
      if (defaultParentId && defaultRelationType) {
        const parentRecord = allMembers.find(m => m.id === defaultParentId);
        if (parentRecord) {
          if (defaultRelationType === 'child') {
            const parentSpouses = getResolvedSpouses(parentRecord, allMembers);
            const preferredSpouse =
              [...parentSpouses].reverse().find(s => s.relation.status === 'current')?.member ||
              parentSpouses[0]?.member ||
              null;

            if (parentRecord.gender === 'Nam') {
              setFatherId(parentRecord.id);
              if (preferredSpouse) setMotherId(preferredSpouse.id);
            } else {
              setMotherId(parentRecord.id);
              if (preferredSpouse) setFatherId(preferredSpouse.id);
            }
            setGeneration(parentRecord.generation + 1);
            setBranch(parentRecord.branch);
          } else if (defaultRelationType === 'spouse') {
            setGender(parentRecord.gender === 'Nam' ? 'Nữ' : 'Nam');
            setSpouses([{ spouseId: parentRecord.id, order: 1, status: 'current' }]);
            setGeneration(parentRecord.generation);
            setBranch(parentRecord.branch);
          }
        }
      }
    }
  }, [member, defaultParentId, defaultRelationType, allMembers, config]);

  // Tự động suy luận thế hệ khi thay đổi Cha/Mẹ trên form thêm mới
  const handleFatherChange = (id: string) => {
    setFatherId(id);
    if (!member && id) {
      const f = allMembers.find(m => m.id === id);
      if (f) {
        setGeneration(f.generation + 1);
        setBranch(f.branch);
      }
    }
  };

  const handleMotherChange = (id: string) => {
    setMotherId(id);
    if (!member && id && !fatherId) {
      const m = allMembers.find(m => m.id === id);
      if (m) {
        setGeneration(m.generation + 1);
        setBranch(m.branch);
      }
    }
  };

  // Xử lý tải ảnh chân dung từ máy
  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setImageError(null);
    setIsProcessingImage(true);
    try {
      const compressed = await compressImageFile(file, { maxDimension: 420, quality: 0.82 });
      setAvatar(compressed);
      setAvatarBroken(false);
      setAvatarUrlInput('');
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Không thể xử lý ảnh chân dung.');
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleApplyAvatarUrl = () => {
    const trimmed = avatarUrlInput.trim();
    if (!trimmed) {
      setAvatar('');
      setAvatarBroken(false);
      setImageError(null);
      return;
    }
    if (!isSafeImageUrl(trimmed)) {
      setImageError('Đường dẫn ảnh không hợp lệ. Vui lòng dùng liên kết http(s) hoặc ảnh hợp lệ.');
      return;
    }
    setImageError(null);
    setAvatar(trimmed);
    setAvatarBroken(false);
  };

  // Xử lý tải nhiều ảnh vào thư viện tư liệu
  const handleGalleryFilesChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files: File[] = e.target.files ? Array.from<File>(e.target.files) : [];
    e.target.value = '';
    if (files.length === 0) return;

    setImageError(null);
    setIsProcessingImage(true);
    try {
      const added: MemberPhoto[] = [];
      for (const file of files) {
        const compressed = await compressImageFile(file, { maxDimension: 900, quality: 0.78 });
        const cleanTitle = file.name.replace(/\.[^/.]+$/, '').trim();
        added.push({
          id: `photo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          url: compressed,
          caption: cleanTitle || undefined,
          addedAt: new Date().toISOString()
        });
      }
      setPhotos(prev => [...prev, ...added]);
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Có lỗi khi đọc tệp hình ảnh.');
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleAddPhotoByUrl = () => {
    const trimmed = newPhotoUrl.trim();
    if (!trimmed) return;
    if (!isSafeImageUrl(trimmed)) {
      setImageError('Liên kết ảnh không hợp lệ. Vui lòng nhập URL bắt đầu bằng https:// hoặc http://.');
      return;
    }
    setImageError(null);
    setPhotos(prev => [
      ...prev,
      {
        id: `photo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        url: trimmed,
        caption: newPhotoCaption.trim() || undefined,
        addedAt: new Date().toISOString()
      }
    ]);
    setNewPhotoUrl('');
    setNewPhotoCaption('');
  };

  const handleUpdatePhotoCaption = (photoId: string, caption: string) => {
    setPhotos(prev => prev.map(p => (p.id === photoId ? { ...p, caption } : p)));
  };

  const handleRemovePhoto = (photoId: string) => {
    setPhotos(prev => prev.filter(p => p.id !== photoId));
  };

  const handleAddSpouseRow = () => {
    setSpouses(prev => [
      ...prev,
      {
        spouseId: '',
        order: prev.length + 1,
        status: 'current',
        label: ''
      }
    ]);
  };

  const handleUpdateSpouseRow = (index: number, patch: Partial<SpouseRelation>) => {
    setSpouses(prev => prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row)));
  };

  const handleMoveSpouseRow = (index: number, direction: -1 | 1) => {
    setSpouses(prev => {
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= prev.length) return prev;
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[targetIndex];
      copy[targetIndex] = temp;
      return copy.map((item, i) => ({ ...item, order: i + 1 }));
    });
  };

  const handleRemoveSpouseRow = (index: number) => {
    setSpouses(prev =>
      prev
        .filter((_, idx) => idx !== index)
        .map((item, i) => ({ ...item, order: i + 1 }))
    );
  };

  // Submit Lưu chỉnh sửa/Thêm mới
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim()) return;

    const computedFullName = formatMemberFullName(lastName, middleName, firstName);
    const sanitizedPhotos = photos
      .filter(p => isSafeImageUrl(p.url))
      .map(p => ({
        ...p,
        caption: p.caption?.trim() || undefined
      }));

    const cleanSpouses: SpouseRelation[] = spouses
      .filter(
        (rel, idx, arr) =>
          Boolean(rel.spouseId) &&
          rel.spouseId !== member?.id &&
          arr.findIndex(item => item.spouseId === rel.spouseId) === idx
      )
      .map((rel, idx) => ({
        spouseId: rel.spouseId,
        order: idx + 1,
        status: rel.status || 'current',
        label: rel.label?.trim() || undefined
      }));

    const updatedOrNewRecord: FamilyMember = {
      id: member?.id || `m_${Date.now()}`,
      lastName: lastName.trim(),
      middleName: middleName.trim(),
      firstName: firstName.trim(),
      fullName: computedFullName,
      gender,
      generation: Number(generation),
      branch: branch.trim(),
      
      birthDate: birthDate || undefined,
      birthDateLunar: birthDateLunar || undefined,
      
      isDeceased,
      deathDate: isDeceased ? (deathDate || undefined) : undefined,
      deathDateLunar: isDeceased ? (deathDateLunar || undefined) : undefined,
      deathAnniversaryLunar: isDeceased ? {
        day: Number(deathAnniversaryDay),
        month: Number(deathAnniversaryMonth)
      } : undefined,

      templeName: templeName.trim() || undefined,
      realName: realName.trim() || computedFullName,
      burialPlace: isDeceased ? (burialPlace.trim() || undefined) : undefined,
      currentResidence: !isDeceased ? (currentResidence.trim() || undefined) : undefined,
      biography: biography.trim() || undefined,

      avatar: avatar && isSafeImageUrl(avatar) ? avatar : undefined,
      photos: sanitizedPhotos.length > 0 ? sanitizedPhotos : undefined,
      
      fatherId: fatherId || null,
      motherId: motherId || null,
      spouseId: cleanSpouses[0]?.spouseId || null,
      spouses: cleanSpouses.length > 0 ? cleanSpouses : undefined,
      childType: childType !== 'biological' ? childType : undefined,
      relationNote: relationNote.trim() || undefined
    };

    onSave(updatedOrNewRecord);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      
      <div className="bg-white dark:bg-stone-900 rounded-3xl w-full max-w-3xl shadow-2xl relative overflow-hidden flex flex-col max-h-[92vh] border border-stone-200/70 dark:border-stone-800">
        
        {/* Modal Header */}
        <div className="p-5 border-b border-stone-100 dark:border-stone-800 bg-emerald-900/5 text-stone-800 dark:text-stone-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {avatar && !avatarBroken ? (
              <img
                src={avatar}
                alt={member?.fullName || 'Ảnh đại diện'}
                referrerPolicy="no-referrer"
                onError={() => setAvatarBroken(true)}
                className="w-10 h-10 rounded-xl object-cover border border-emerald-700/30 shrink-0 shadow-xs"
              />
            ) : (
              <span className="p-2 bg-emerald-800 rounded-xl text-white shrink-0">
                📖
              </span>
            )}
            <div className="text-left min-w-0">
              <h3 className="font-serif font-bold text-base sm:text-lg text-emerald-950 dark:text-emerald-300 truncate">
                {member ? `Hiệu Chỉnh Phả Thư: ${member.fullName}` : "Khai Sổ Ghi Danh Thành Viên Mới"}
              </h3>
              <p className="text-[10px] text-stone-500 dark:text-stone-400">
                Lưu trữ vĩnh viễn trong nhật trình của gia quy
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => imagesSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              className="px-2.5 py-1.5 rounded-lg border border-emerald-800/20 dark:border-emerald-700/40 bg-white/80 dark:bg-stone-800 hover:bg-emerald-50 dark:hover:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[11px] font-semibold flex items-center gap-1.5 transition-colors"
              title="Đi tới mục quản lý hình ảnh"
            >
              <ImageIcon size={13} />
              <span className="hidden sm:inline">Hình ảnh</span>
              <span className="font-mono text-[10px] opacity-80">({photos.length + (avatar ? 1 : 0)})</span>
            </button>
            
            <button 
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-500 hover:text-stone-800 dark:hover:text-stone-200 transition-colors"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <form onSubmit={handleFormSubmit} className="flex-1 overflow-y-auto p-5 sm:p-6 text-left space-y-6">
          
          {/* PHẦN 1: THÔNG TIN HÀNH CHÍNH (HỌ TÊN, GIỚI TÍNH, THẾ HỆ) */}
          <div className="space-y-4">
            <h4 className="font-serif font-bold text-sm text-emerald-800 dark:text-emerald-400 flex items-center gap-1.5 border-b border-stone-100 dark:border-stone-850 pb-1">
              <User size={15} />
              <span>Phần I: Thân thông tin hành chính</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              
              {/* Họ */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase">Họ tộc</label>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Họ (e.g. Nguyễn)"
                  required
                  className="w-full p-2 text-xs sm:text-sm rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950"
                />
              </div>

              {/* Tên đệm */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase">Tên đệm (Chữ lót)</label>
                <input
                  type="text"
                  value={middleName}
                  onChange={(e) => setMiddleName(e.target.value)}
                  placeholder="e.g. Huy, Thị"
                  className="w-full p-2 text-xs sm:text-sm rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950"
                />
              </div>

              {/* Tên chính */}
              <div className="space-y-1 sm:col-span-2">
                <label className="block text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase">Tên chính</label>
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Tên gọi (e.g. Thông)"
                  required
                  className="w-full p-2 text-xs sm:text-sm rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 font-bold"
                />
              </div>

              {/* Giới tính */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase">Hệ giới tính</label>
                <div className="flex gap-2">
                  <label className="flex-1 flex items-center justify-center p-2 rounded-lg border cursor-pointer border-stone-200 hover:bg-stone-50 dark:border-stone-800 dark:hover:bg-stone-800 text-xs font-semibold
                    bg-white dark:bg-stone-900
                    has-[:checked]:bg-blue-500/10 has-[:checked]:text-blue-700 has-[:checked]:border-blue-500
                  ">
                    <input
                      type="radio"
                      name="gender"
                      value="Nam"
                      checked={gender === 'Nam'}
                      onChange={() => setGender('Nam')}
                      className="sr-only"
                    />
                    <span>Nam</span>
                  </label>
                  
                  <label className="flex-1 flex items-center justify-center p-2 rounded-lg border cursor-pointer border-stone-200 hover:bg-stone-50 dark:border-stone-800 dark:hover:bg-stone-800 text-xs font-semibold
                    bg-white dark:bg-stone-900
                    has-[:checked]:bg-rose-500/10 has-[:checked]:text-rose-700 has-[:checked]:border-rose-500
                  ">
                    <input
                      type="radio"
                      name="gender"
                      value="Nữ"
                      checked={gender === 'Nữ'}
                      onChange={() => setGender('Nữ')}
                      className="sr-only"
                    />
                    <span>Nữ</span>
                  </label>
                </div>
              </div>

              {/* Thế hệ (Đời thứ) */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase">Thế hệ (Đời thứ)</label>
                <input
                  type="number"
                  min="1"
                  max="99"
                  value={generation}
                  onChange={(e) => setGeneration(parseInt(e.target.value, 10))}
                  required
                  className="w-full p-2 text-xs sm:text-sm rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 font-mono font-bold"
                />
              </div>

              {/* Chi / Cành */}
              <div className="space-y-1 sm:col-span-2">
                <label className="block text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase">Chi hệ biệt lập (Chi / Ngành)</label>
                <input
                  type="text"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  placeholder="Ví dụ: Ngành Trưởng, Chi thứ nhị..."
                  className="w-full p-2 text-xs sm:text-sm rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950"
                />
              </div>

            </div>
          </div>

          {/* PHẦN 2: THÁNH DANH TRUYỀN THỐNG YÊN NGHỈ KHÁT VỌNG */}
          <div className="space-y-4">
            <h4 className="font-serif font-bold text-sm text-emerald-800 dark:text-emerald-400 flex items-center gap-1.5 border-b border-stone-100 dark:border-stone-850 pb-1">
              <Award size={15} />
              <span>Phần II: Danh gọi tâm truyền & Vực yên nghỉ</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              {/* Thần thụy/Hiệu tự */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase">Thụy hiệu tâm linh (Tên Tự/Thụy)</label>
                <input
                  type="text"
                  value={templeName}
                  onChange={(e) => setTempleName(e.target.value)}
                  placeholder="Ví dụ: Tự Phúc An, Hiệu Diệu Hiền..."
                  className="w-full p-2 text-xs sm:text-sm rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 font-serif text-amber-800 dark:text-amber-400"
                />
              </div>

              {/* Tên húy xưa kia */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase">Tên húy (Tục danh quy thần)</label>
                <input
                  type="text"
                  value={realName}
                  onChange={(e) => setRealName(e.target.value)}
                  placeholder="Ghi Tên Húy phòng tránh trường kỳ kỵ..."
                  className="w-full p-2 text-xs sm:text-sm rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950"
                />
              </div>

            </div>
          </div>

          {/* PHẦN 3: SINH TRẠNG TRẦN GIAN (NGÀY SINH & TRẠNG THÁI MẤT) */}
          <div className="space-y-4">
            <h4 className="font-serif font-bold text-sm text-emerald-800 dark:text-emerald-400 flex items-center gap-1.5 border-b border-stone-100 dark:border-stone-850 pb-1">
              <Calendar size={15} />
              <span>Phần III: Thời gian lộ trình kỵ nhật phả hệ</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              {/* Ngày sinh dương lịch */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase">Ngày sinh (Dương lịch)</label>
                <input
                  type="text"
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  placeholder="Ví dụ: 1978-05-12 hoặc Khoảng 1920"
                  className="w-full p-2 text-xs sm:text-sm rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950"
                />
              </div>

              {/* Ngày sinh âm lịch */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase">Ngày sinh (Âm lịch xưa)</label>
                <input
                  type="text"
                  value={birthDateLunar}
                  onChange={(e) => setBirthDateLunar(e.target.value)}
                  placeholder="Ví dụ: Ngày 12 tháng Bảy năm Kỷ Mùi"
                  className="w-full p-2 text-xs sm:text-sm rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950"
                />
              </div>

              {/* Phân mảnh trạng thái còn sống hay đã khuất */}
              <div className="sm:col-span-2 pt-1">
                <label className="flex items-center gap-2.5 p-3 rounded-xl border border-stone-200/70 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 max-w-sm cursor-pointer hover:bg-stone-100 dark:hover:bg-stone-800">
                  <input
                    type="checkbox"
                    checked={isDeceased}
                    onChange={(e) => setIsDeceased(e.target.checked)}
                    className="w-4 h-4 rounded text-emerald-800 focus:ring-emerald-700 bg-white"
                  />
                  <div>
                    <span className="block text-xs font-bold text-stone-700 dark:text-stone-300">Thành viên này đã tạ thế?</span>
                    <span className="text-[10px] text-stone-400 dark:text-stone-400">Khai mở trường nhập mộ phần và Ngày Giỗ hằng năm</span>
                  </div>
                </label>
              </div>

              {/* Khối nhập thông tin trường đã khuất */}
              {isDeceased && (
                <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-red-500/[0.02] border border-red-500/10 dark:bg-stone-950/40 dark:border-red-950/20 animate-fade-in">
                  
                  {/* Ngày mất dương */}
                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase">Ngày mất (Dương lịch)</label>
                    <input
                      type="text"
                      value={deathDate}
                      onChange={(e) => setDeathDate(e.target.value)}
                      placeholder="Ví dụ: 2012-11-20"
                      className="w-full p-2 text-xs rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900"
                    />
                  </div>

                  {/* Ngày mất âm */}
                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase">Ngày mất (Lịch âm xưa)</label>
                    <input
                      type="text"
                      value={deathDateLunar}
                      onChange={(e) => setDeathDateLunar(e.target.value)}
                      placeholder="Ví dụ: Ngày 15 tháng Mười năm Nhâm Thìn"
                      className="w-full p-2 text-xs rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900"
                    />
                  </div>

                  {/* Chi tiết kỵ nhật định vị tháng - ngày âm để lọc */}
                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase">Ngày kỵ thường niên (Âm lịch)</label>
                    <input
                      type="number"
                      min="1"
                      max="30"
                      value={deathAnniversaryDay}
                      onChange={(e) => setDeathAnniversaryDay(parseInt(e.target.value, 10))}
                      placeholder="Ngày âm (1-30)"
                      className="w-full p-2 text-xs rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 font-mono"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase">Tháng kỵ thường niên (Tháng Âm)</label>
                    <input
                      type="number"
                      min="1"
                      max="12"
                      value={deathAnniversaryMonth}
                      onChange={(e) => setDeathAnniversaryMonth(parseInt(e.target.value, 10))}
                      placeholder="Tháng âm (1-12)"
                      className="w-full p-2 text-xs rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 font-mono"
                    />
                  </div>

                  {/* Mộ phần bia đá */}
                  <div className="sm:col-span-2 space-y-1">
                    <label className="block text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase">Địa hạt mộc phần (Mộ phần bảo lăng)</label>
                    <div className="relative">
                      <Compass className="absolute left-2.5 top-1/2 transform -translate-y-1/2 text-stone-400" size={13} />
                      <input
                        type="text"
                        value={burialPlace}
                        onChange={(e) => setBurialPlace(e.target.value)}
                        placeholder="Ví dụ: Nghĩa trang, địa chỉ mộ phần..."
                        className="w-full pl-8 pr-3 py-2 text-xs rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-stone-800"
                      />
                    </div>
                  </div>

                </div>
              )}

              {/* Thành vi còn sống -> Nơi cư trú */}
              {!isDeceased && (
                <div className="sm:col-span-2 space-y-1 animate-fade-in">
                  <label className="block text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase">Nơi nương náu hiện tại (Địa chỉ)</label>
                  <input
                    type="text"
                    value={currentResidence}
                    onChange={(e) => setCurrentResidence(e.target.value)}
                    placeholder="Địa chỉ cư ngụ để gửi truyền tin gia tộc..."
                    className="w-full p-2 text-xs sm:text-sm rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950"
                  />
                </div>
              )}

            </div>
          </div>

          {/* PHẦN 4: LIÊN KẾT PHẢ HỆ HUYẾT THỐNG */}
          <div className="space-y-5">
            <h4 className="font-serif font-bold text-sm text-emerald-800 dark:text-emerald-400 flex items-center gap-1.5 border-b border-stone-100 dark:border-stone-800 pb-1">
              <User size={15} />
              <span>Phần IV: Ghép phả liên kết gia đình</span>
            </h4>

            {/* Cha, Mẹ & Vai trò làm con */}
            <div className="p-4 rounded-2xl border border-stone-200/80 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-950/50 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {/* Cha thân sinh */}
                <div className="space-y-1 text-left">
                  <label className="block text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase">Phụ Thân (Bố)</label>
                  <select
                    value={fatherId}
                    onChange={(e) => handleFatherChange(e.target.value)}
                    className="w-full p-2 text-xs rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900"
                  >
                    <option value="">-- Thuộc Thượng Tổ / Chưa rõ --</option>
                    {fatherCandidates.map(f => (
                      <option key={f.id} value={f.id}>{f.fullName} (Đời {f.generation} - {f.branch})</option>
                    ))}
                  </select>
                </div>

                {/* Mẹ mẫu thân */}
                <div className="space-y-1 text-left">
                  <label className="block text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase">Mẫu Thân (Mẹ)</label>
                  <select
                    value={motherId}
                    onChange={(e) => handleMotherChange(e.target.value)}
                    className="w-full p-2 text-xs rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900"
                  >
                    <option value="">-- Thuộc Thượng Tổ / Chưa rõ --</option>
                    {motherCandidates.map(m => (
                      <option key={m.id} value={m.id}>{m.fullName} (Đời {m.generation})</option>
                    ))}
                  </select>
                </div>

                {/* Vai trò làm con (Con ruột / Con nuôi / Con riêng) */}
                <div className="space-y-1 text-left">
                  <label className="block text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase">Vai trò làm con</label>
                  <select
                    value={childType}
                    onChange={(e) => setChildType(e.target.value as ChildRelationType)}
                    className="w-full p-2 text-xs rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 font-semibold"
                  >
                    <option value="biological">Con ruột (Chính thống)</option>
                    <option value="adopted">Con nuôi (Nhận dưỡng)</option>
                    <option value="step">Con riêng (Ngoài / Tái hôn)</option>
                  </select>
                </div>
              </div>

              {!member && defaultRelationType === 'child' && shortcutParentExistingSpouseCount > 1 && (
                <p className="text-[11px] text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/40 rounded-lg px-2.5 py-1.5">
                  Lưu ý: {shortcutParentRecord?.fullName} có {shortcutParentExistingSpouseCount} đời phối ngẫu — hãy chọn đúng Cha/Mẹ hoặc đổi vai trò sang Con riêng nếu cần.
                </p>
              )}

              {(childType !== 'biological' || relationNote) && (
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase">
                    Ghi chú quan hệ (tùy chọn)
                  </label>
                  <input
                    type="text"
                    value={relationNote}
                    onChange={(e) => setRelationNote(e.target.value)}
                    placeholder={
                      childType === 'adopted'
                        ? 'Ví dụ: Con nuôi từ nhỏ, họ gốc...'
                        : 'Ví dụ: Con riêng của mẹ/cha với đời trước...'
                    }
                    className="w-full p-2 text-xs rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900"
                  />
                </div>
              )}
            </div>

            {/* Danh sách Bạn đời (Nhiều đời vợ / nhiều đời chồng) */}
            <div className="p-4 rounded-2xl border border-stone-200/80 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-950/50 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-stone-800 dark:text-stone-200 flex items-center gap-1.5">
                    <Heart size={13} className="text-rose-500 fill-rose-500/20" />
                    <span>Bạn đời / Phối ngẫu ({spouses.length})</span>
                  </p>
                  <p className="text-[10px] text-stone-500 dark:text-stone-400">
                    Có thể thêm nhiều đời vợ hoặc nhiều đời chồng theo thứ tự, liên kết ngược tự động đồng bộ.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleAddSpouseRow}
                  className="px-3 py-1.5 rounded-lg border border-rose-300/70 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-rose-700 dark:text-rose-300 text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                >
                  <Plus size={13} />
                  <span>Thêm đời {gender === 'Nam' ? 'vợ' : 'chồng'}</span>
                </button>
              </div>

              {!member && defaultRelationType === 'spouse' && shortcutParentExistingSpouseCount > 0 && (
                <p className="text-[11px] text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 rounded-lg px-2.5 py-1.5">
                  {shortcutParentRecord?.fullName} hiện đã có {shortcutParentExistingSpouseCount} phối ngẫu — thành viên mới này sẽ được thêm vào đời thứ {shortcutParentExistingSpouseCount + 1}.
                </p>
              )}

              {spouses.length > 0 ? (
                <div className="space-y-2.5">
                  {spouses.map((rel, idx) => {
                    const usedByOtherRows = new Set(
                      spouses
                        .filter((_, rowIdx) => rowIdx !== idx)
                        .map(r => r.spouseId)
                        .filter(Boolean)
                    );

                    return (
                      <div
                        key={`spouse-row-${idx}`}
                        className="p-3 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
                      >
                        <div className="sm:col-span-5 space-y-1">
                          <label className="block text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase">
                            Đời thứ {idx + 1}
                          </label>
                          <select
                            value={rel.spouseId}
                            onChange={(e) => handleUpdateSpouseRow(idx, { spouseId: e.target.value })}
                            className="w-full p-2 text-xs rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950"
                          >
                            <option value="">-- Chọn người phối ngẫu --</option>
                            {spouseCandidates.preferred.map(s => (
                              <option
                                key={s.id}
                                value={s.id}
                                disabled={usedByOtherRows.has(s.id)}
                              >
                                {s.fullName} (Đời {s.generation})
                              </option>
                            ))}
                            {spouseCandidates.others.length > 0 && (
                              <optgroup label="Thành viên khác">
                                {spouseCandidates.others.map(s => (
                                  <option
                                    key={s.id}
                                    value={s.id}
                                    disabled={usedByOtherRows.has(s.id)}
                                  >
                                    {s.fullName} ({s.gender} - Đời {s.generation})
                                  </option>
                                ))}
                              </optgroup>
                            )}
                          </select>
                        </div>

                        <div className="sm:col-span-3 space-y-1">
                          <label className="block text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase">
                            Tình trạng
                          </label>
                          <select
                            value={rel.status || 'current'}
                            onChange={(e) =>
                              handleUpdateSpouseRow(idx, { status: e.target.value as MarriageStatus })
                            }
                            className="w-full p-2 text-xs rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950"
                          >
                            <option value="current">Đang chung sống</option>
                            <option value="divorced">Đã ly hôn</option>
                            <option value="widowed">Đã khuất / Góa</option>
                          </select>
                        </div>

                        <div className="sm:col-span-3 space-y-1">
                          <label className="block text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase">
                            Danh xưng / Ghi chú
                          </label>
                          <input
                            type="text"
                            value={rel.label || ''}
                            onChange={(e) => handleUpdateSpouseRow(idx, { label: e.target.value })}
                            placeholder={gender === 'Nam' ? 'Vd: Vợ cả, Vợ hai...' : 'Vd: Chồng đầu, Tái hôn...'}
                            className="w-full p-2 text-xs rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950"
                          />
                        </div>

                        <div className="sm:col-span-1 flex items-center justify-end gap-0.5 pb-1">
                          {spouses.length > 1 && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleMoveSpouseRow(idx, -1)}
                                disabled={idx === 0}
                                className="p-1 rounded hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-400 hover:text-stone-700 disabled:opacity-30"
                                title="Đưa lên trước"
                              >
                                <ArrowUp size={12} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveSpouseRow(idx, 1)}
                                disabled={idx === spouses.length - 1}
                                className="p-1 rounded hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-400 hover:text-stone-700 disabled:opacity-30"
                                title="Đưa xuống sau"
                              >
                                <ArrowDown size={12} />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveSpouseRow(idx)}
                            className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-950/40 text-stone-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                            title="Gỡ liên kết phối ngẫu này"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-3 px-4 rounded-xl border border-dashed border-stone-300 dark:border-stone-700 text-center text-[11px] text-stone-400 dark:text-stone-500">
                  Chưa có thông tin phối ngẫu. Bấm <strong>+ Thêm đời {gender === 'Nam' ? 'vợ' : 'chồng'}</strong> để liên kết.
                </div>
              )}
            </div>
          </div>

          {/* PHẦN 5: TIỂU SỬ KỶ YẾU */}
          <div className="space-y-3">
            <h4 className="font-serif font-bold text-sm text-emerald-800 dark:text-emerald-400 flex items-center gap-1.5 border-b border-stone-100 dark:border-stone-850 pb-1">
              <AlignLeft size={14} />
              <span>Phần V: Kỷ ký tiểu sử & hành trạng công nghiệp</span>
            </h4>

            <div>
              <label className="block text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase mb-1">Quá trình công đức, học vấn hoặc hành trạng cuộc đời</label>
              <textarea
                value={biography}
                onChange={(e) => setBiography(e.target.value)}
                placeholder="Ví dụ: Thi đỗ cử nhân khoa Nho, tham gia công tác khai khẩn đắp đập, đóng góp thành lập học sinh khuyến học, là người mẫu mực hiền hậu đức cao vọng trọng dồi dào lòng thương trẻ..."
                rows={4}
                className="w-full p-3 text-xs sm:text-sm rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 font-serif leading-relaxed"
              ></textarea>
            </div>
          </div>

          {/* PHẦN 6: HÌNH ẢNH CHÂN DUNG & TƯ LIỆU KỶ NIỆM */}
          <div ref={imagesSectionRef} id="section-member-images" className="space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 dark:border-stone-800 pb-1">
              <h4 className="font-serif font-bold text-sm text-emerald-800 dark:text-emerald-400 flex items-center gap-1.5">
                <ImageIcon size={15} />
                <span>Phần VI: Chân dung & Hình ảnh tư liệu</span>
              </h4>
              <span className="text-[10px] text-stone-400 dark:text-stone-500">
                Tự động nén ảnh để lưu trữ gọn nhẹ
              </span>
            </div>

            {imageError && (
              <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-300 text-xs flex items-center justify-between gap-2">
                <span>{imageError}</span>
                <button
                  type="button"
                  onClick={() => setImageError(null)}
                  className="text-red-500 hover:text-red-700 dark:hover:text-red-200 p-0.5"
                >
                  <X size={14} />
                </button>
              </div>
            )}

            {/* 6A. Ảnh chân dung đại diện */}
            <div className="p-4 rounded-2xl border border-stone-200/80 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-950/50 space-y-3">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div className="w-24 h-24 rounded-2xl border-2 border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 overflow-hidden flex items-center justify-center shrink-0 relative group">
                  {avatar && !avatarBroken ? (
                    <>
                      <img
                        src={avatar}
                        alt={member?.fullName || 'Ảnh chân dung'}
                        referrerPolicy="no-referrer"
                        onError={() => setAvatarBroken(true)}
                        onClick={() => setPreviewPhoto({ url: avatar, caption: 'Ảnh chân dung đại diện' })}
                        className="w-full h-full object-cover cursor-zoom-in"
                      />
                      <button
                        type="button"
                        onClick={() => setPreviewPhoto({ url: avatar, caption: 'Ảnh chân dung đại diện' })}
                        className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white"
                        title="Xem ảnh lớn"
                      >
                        <ZoomIn size={18} />
                      </button>
                    </>
                  ) : (
                    <div className="flex flex-col items-center justify-center text-stone-400 dark:text-stone-500 p-2 text-center">
                      <User size={24} />
                      <span className="text-[9px] mt-1 font-medium">Chưa có ảnh</span>
                    </div>
                  )}
                </div>

                <div className="flex-1 w-full space-y-2.5">
                  <div>
                    <p className="text-xs font-bold text-stone-800 dark:text-stone-200">
                      Ảnh chân dung (Hiển thị trên sơ đồ & hồ sơ)
                    </p>
                    <p className="text-[10px] text-stone-500 dark:text-stone-400">
                      Tải ảnh từ thiết bị hoặc dán liên kết ảnh trực tuyến.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={avatarFileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={isProcessingImage}
                      onClick={() => avatarFileInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
                    >
                      <Upload size={13} />
                      <span>{isProcessingImage ? 'Đang xử lý...' : 'Tải ảnh từ máy'}</span>
                    </button>

                    {avatar && (
                      <button
                        type="button"
                        onClick={() => {
                          setAvatar('');
                          setAvatarUrlInput('');
                          setAvatarBroken(false);
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                      >
                        <Trash2 size={12} />
                        <span>Xóa ảnh</span>
                      </button>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <LinkIcon size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400" />
                      <input
                        type="url"
                        value={avatarUrlInput}
                        onChange={(e) => setAvatarUrlInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleApplyAvatarUrl();
                          }
                        }}
                        placeholder="Hoặc dán URL ảnh chân dung (https://...)"
                        className="w-full pl-7 pr-3 py-1.5 text-xs rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleApplyAvatarUrl}
                      className="px-3 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 hover:bg-stone-100 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 text-xs font-semibold transition-colors shrink-0"
                    >
                      Áp dụng
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* 6B. Thư viện hình ảnh kỷ niệm & tư liệu */}
            <div className="p-4 rounded-2xl border border-stone-200/80 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-950/50 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-stone-800 dark:text-stone-200">
                    Thư viện hình ảnh tư liệu ({photos.length})
                  </p>
                  <p className="text-[10px] text-stone-500 dark:text-stone-400">
                    Lưu giữ ảnh gia đình, kỷ vật, bằng sắc, hoặc nơi thờ tự của thành viên.
                  </p>
                </div>

                <div>
                  <input
                    ref={galleryFileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleGalleryFilesChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={isProcessingImage}
                    onClick={() => galleryFileInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-lg border border-emerald-700/30 dark:border-emerald-600/40 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
                  >
                    <Plus size={13} />
                    <span>Thêm ảnh từ máy</span>
                  </button>
                </div>
              </div>

              {/* Thêm ảnh bằng URL */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div className="sm:col-span-6 relative">
                  <LinkIcon size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400" />
                  <input
                    type="url"
                    value={newPhotoUrl}
                    onChange={(e) => setNewPhotoUrl(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddPhotoByUrl();
                      }
                    }}
                    placeholder="Dán liên kết ảnh (https://...)"
                    className="w-full pl-7 pr-3 py-1.5 text-xs rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900"
                  />
                </div>
                <div className="sm:col-span-4">
                  <input
                    type="text"
                    value={newPhotoCaption}
                    onChange={(e) => setNewPhotoCaption(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddPhotoByUrl();
                      }
                    }}
                    placeholder="Chú thích ảnh (tùy chọn)"
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddPhotoByUrl}
                  disabled={!newPhotoUrl.trim()}
                  className="sm:col-span-2 px-3 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-900 dark:bg-stone-700 dark:hover:bg-stone-600 text-white text-xs font-semibold disabled:opacity-40 transition-colors"
                >
                  + Thêm
                </button>
              </div>

              {/* Danh sách ảnh đã thêm */}
              {photos.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-1">
                  {photos.map((photo) => {
                    const isCurrentAvatar = avatar === photo.url;
                    const isBroken = Boolean(brokenPhotoIds[photo.id]);

                    return (
                      <div
                        key={photo.id}
                        className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 overflow-hidden flex flex-col shadow-xs"
                      >
                        <div className="relative aspect-[4/3] bg-stone-100 dark:bg-stone-950 overflow-hidden group">
                          {isBroken ? (
                            <div className="w-full h-full flex flex-col items-center justify-center text-stone-400 p-2 text-center">
                              <ImageIcon size={20} />
                              <span className="text-[10px] mt-1">Không tải được ảnh</span>
                            </div>
                          ) : (
                            <>
                              <img
                                src={photo.url}
                                alt={photo.caption || 'Hình ảnh thành viên'}
                                referrerPolicy="no-referrer"
                                onError={() => setBrokenPhotoIds(prev => ({ ...prev, [photo.id]: true }))}
                                onClick={() => setPreviewPhoto({ url: photo.url, caption: photo.caption })}
                                className="w-full h-full object-cover cursor-zoom-in transition-transform duration-200 group-hover:scale-105"
                              />
                              <button
                                type="button"
                                onClick={() => setPreviewPhoto({ url: photo.url, caption: photo.caption })}
                                className="absolute top-2 right-2 p-1 rounded-md bg-black/55 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                                title="Phóng to ảnh"
                              >
                                <ZoomIn size={13} />
                              </button>
                            </>
                          )}

                          {isCurrentAvatar && (
                            <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-emerald-800/90 text-white text-[9px] font-bold inline-flex items-center gap-0.5 shadow-xs">
                              <Star size={9} className="fill-amber-300 text-amber-300" />
                              <span>Đại diện</span>
                            </span>
                          )}
                        </div>

                        <div className="p-2 space-y-2 flex-1 flex flex-col justify-between">
                          <input
                            type="text"
                            value={photo.caption || ''}
                            onChange={(e) => handleUpdatePhotoCaption(photo.id, e.target.value)}
                            placeholder="Nhập chú thích ảnh..."
                            className="w-full px-2 py-1 text-[11px] rounded border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 text-stone-700 dark:text-stone-200"
                          />

                          <div className="flex items-center justify-between gap-1.5 pt-0.5">
                            {!isCurrentAvatar && !isBroken ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setAvatar(photo.url);
                                  setAvatarBroken(false);
                                }}
                                className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
                              >
                                <Star size={11} />
                                <span>Đặt đại diện</span>
                              </button>
                            ) : (
                              <span className="text-[10px] text-stone-400">
                                {isCurrentAvatar ? 'Đang làm ảnh đại diện' : ''}
                              </span>
                            )}

                            <button
                              type="button"
                              onClick={() => handleRemovePhoto(photo.id)}
                              className="p-1 rounded hover:bg-red-50 dark:hover:bg-red-950/40 text-stone-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                              title="Xóa ảnh này"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-6 px-4 rounded-xl border border-dashed border-stone-300 dark:border-stone-700 text-center text-xs text-stone-400 dark:text-stone-500">
                  Chưa có hình ảnh tư liệu nào. Bấm <strong>Thêm ảnh từ máy</strong> hoặc dán liên kết ảnh để lưu giữ kỷ niệm.
                </div>
              )}
            </div>
          </div>

        </form>

        {/* Modal Footer Controls */}
        <div className="p-4 border-t border-stone-100 dark:border-stone-800 bg-stone-50 dark:bg-stone-950/40 text-right flex gap-3 justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-stone-600 border border-stone-200 hover:bg-stone-100 dark:bg-stone-900 dark:border-stone-800 dark:text-stone-300 dark:hover:bg-stone-800 font-semibold text-xs transition-all"
          >
            Đóng bảng phả lục
          </button>
          
          <button
            type="button"
            onClick={handleFormSubmit}
            className="px-6 py-2 rounded-xl bg-emerald-800 text-white hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600 font-semibold text-xs shadow-md transition-all"
          >
            Ghi sổ phả hệ
          </button>
        </div>

      </div>

      {/* Xem ảnh phóng to ngay trong Modal */}
      {previewPhoto && (
        <div
          className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewPhoto(null)}
        >
          <div
            className="relative max-w-3xl max-h-[88vh] flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewPhoto(null)}
              className="absolute -top-10 right-0 p-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors"
              title="Đóng xem ảnh"
            >
              <X size={20} />
            </button>
            <img
              src={previewPhoto.url}
              alt={previewPhoto.caption || 'Xem ảnh phóng to'}
              referrerPolicy="no-referrer"
              className="max-h-[78vh] max-w-full rounded-xl object-contain shadow-2xl border border-white/10"
            />
            {previewPhoto.caption && (
              <p className="mt-3 text-xs sm:text-sm text-stone-200 font-serif text-center bg-black/50 px-4 py-1.5 rounded-lg">
                {previewPhoto.caption}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
