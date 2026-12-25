/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { FamilyMember } from '../types';
import { isSafeImageUrl } from '../utils/image';
import { getChildTypeLabel, getResolvedSpouses } from '../utils/family';
import { Search, UserPlus, Filter, RefreshCw, Eye, Sparkles, Image as ImageIcon } from 'lucide-react';

function ListMemberAvatar({ member }: { member: FamilyMember }) {
  const [hasError, setHasError] = useState(false);
  useEffect(() => {
    setHasError(false);
  }, [member.avatar]);

  const initials = member.firstName ? member.firstName.slice(0, 2).toUpperCase() : '??';

  if (member.avatar && isSafeImageUrl(member.avatar) && !hasError) {
    return (
      <img
        src={member.avatar}
        alt={member.fullName}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className="w-8 h-8 rounded-full object-cover border border-stone-200 dark:border-stone-700 shrink-0"
      />
    );
  }

  return (
    <span className={`w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0
      ${member.isDeceased
        ? 'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400'
        : member.gender === 'Nam'
          ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
          : 'bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
      }`}
    >
      {initials}
    </span>
  );
}

interface MemberListProps {
  members: FamilyMember[];
  onSelectMember: (id: string) => void;
  onEditMember: (member: FamilyMember) => void;
  onAddMemberClick: () => void;
  currentSelectedId: string | null;
}

export default function MemberList({
  members,
  onSelectMember,
  onEditMember,
  onAddMemberClick,
  currentSelectedId
}: MemberListProps) {
  const [search, setSearch] = useState<string>('');
  const [selectedBranch, setSelectedBranch] = useState<string>('all');
  const [selectedGen, setSelectedGen] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all'); // all, alive, deceased
  const [selectedGender, setSelectedGender] = useState<string>('all');

  // Lấy các Chi/Nhánh có trong dữ liệu làm bộ lọc
  const branches = useMemo(() => {
    const list = new Set<string>();
    members.forEach(m => {
      if (m.branch) list.add(m.branch);
    });
    return Array.from(list);
  }, [members]);

  // Lấy các đời thế hệ có trong hệ thống làm bộ lọc
  const generations = useMemo(() => {
    const list = new Set<number>();
    members.forEach(m => list.add(m.generation));
    return Array.from(list).sort((a, b) => a - b);
  }, [members]);

  // Bộ lọc dữ liệu thành viên
  const filteredMembers = useMemo(() => {
    return members.filter(m => {
      const matchSearch = 
        m.fullName.toLowerCase().includes(search.toLowerCase()) ||
        (m.templeName && m.templeName.toLowerCase().includes(search.toLowerCase())) ||
        (m.realName && m.realName.toLowerCase().includes(search.toLowerCase())) ||
        m.id.toLowerCase().includes(search.toLowerCase());
      
      const matchBranch = selectedBranch === 'all' || m.branch === selectedBranch;
      const matchGen = selectedGen === 'all' || m.generation === parseInt(selectedGen, 10);
      const matchGender = selectedGender === 'all' || m.gender === selectedGender;
      
      const matchStatus = selectedStatus === 'all' || 
        (selectedStatus === 'alive' && !m.isDeceased) || 
        (selectedStatus === 'deceased' && m.isDeceased);

      return matchSearch && matchBranch && matchGen && matchStatus && matchGender;
    });
  }, [members, search, selectedBranch, selectedGen, selectedStatus, selectedGender]);

  // Đặt lại toàn bộ filters
  const resetFilters = () => {
    setSearch('');
    setSelectedBranch('all');
    setSelectedGen('all');
    setSelectedStatus('all');
    setSelectedGender('all');
  };

  return (
    <div className="space-y-6">
      
      {/* Khối tìm kiếm & bộ lọc */}
      <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200/80 dark:border-stone-800/80 p-5 shadow-sm space-y-4">
        
        {/* Hàng công cụ tìm kiếm chính */}
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-stone-400" size={18} />
            <input
              type="text"
              placeholder="Tìm kiếm theo họ tên, tự danh, tên húy..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 dark:focus:border-emerald-500 test-slate-800 dark:text-stone-100 text-sm"
            />
          </div>
          
          <div className="flex gap-2">
            <button
              onClick={resetFilters}
              className="px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-800 hover:bg-stone-50 dark:hover:bg-stone-850 text-stone-500 hover:text-stone-800 dark:hover:text-stone-200 transition-all text-xs flex items-center gap-1.5 font-semibold"
              title="Đặt lại bộ lọc"
            >
              <RefreshCw size={14} />
              <span>Đặt lại</span>
            </button>
            
            <button
              onClick={onAddMemberClick}
              className="bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white px-4 py-2.5 rounded-xl transition-all text-xs font-semibold flex items-center gap-1.5 shrink-0 shadow-sm"
            >
              <UserPlus size={15} />
              <span>Khai phả mới</span>
            </button>
          </div>
        </div>

        {/* Khối các bộ lọc mở rộng */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 border-t border-stone-100 dark:border-stone-850">
          
          {/* Lọc Chi tộc */}
          <div className="flex flex-col gap-1 text-left">
            <label className="text-[10px] uppercase tracking-wider font-bold text-stone-400 dark:text-stone-500">
              Chi / Ngành tộc
            </label>
            <select
              value={selectedBranch}
              onChange={(e) => setSelectedBranch(e.target.value)}
              className="p-2 py-1.5 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-xs text-stone-700 dark:text-stone-300 focus:outline-none focus:ring-1 focus:ring-emerald-800"
            >
              <option value="all">Tất cả các chi</option>
              {branches.map(b => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>

          {/* Lọc đời thế hệ */}
          <div className="flex flex-col gap-1 text-left">
            <label className="text-[10px] uppercase tracking-wider font-bold text-stone-400 dark:text-stone-500">
              Đời thứ (Thế hệ)
            </label>
            <select
              value={selectedGen}
              onChange={(e) => setSelectedGen(e.target.value)}
              className="p-2 py-1.5 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-xs text-stone-700 dark:text-stone-300 focus:outline-none focus:ring-1 focus:ring-emerald-800"
            >
              <option value="all">Tất cả đời</option>
              {generations.map(g => (
                <option key={g} value={g}>Đời thứ {g}</option>
              ))}
            </select>
          </div>

          {/* Lọc Trạng thái sanh lão */}
          <div className="flex flex-col gap-1 text-left">
            <label className="text-[10px] uppercase tracking-wider font-bold text-stone-400 dark:text-stone-500">
              Sanh - Lão kỵ nhật
            </label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="p-2 py-1.5 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-xs text-stone-700 dark:text-stone-300 focus:outline-none focus:ring-1 focus:ring-emerald-800"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="alive">Còn sống (Hiện diện)</option>
              <option value="deceased">Đã quy tiên (Giỗ thờ)</option>
            </select>
          </div>

          {/* Lọc Giới tính */}
          <div className="flex flex-col gap-1 text-left">
            <label className="text-[10px] uppercase tracking-wider font-bold text-stone-400 dark:text-stone-500">
              Giới Hệ Nam Nữ
            </label>
            <select
              value={selectedGender}
              onChange={(e) => setSelectedGender(e.target.value)}
              className="p-2 py-1.5 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-xs text-stone-700 dark:text-stone-300 focus:outline-none focus:ring-1 focus:ring-emerald-800"
            >
              <option value="all">Mọi giới tính</option>
              <option value="Nam">Nam</option>
              <option value="Nữ">Nữ</option>
            </select>
          </div>

        </div>
      </div>

      {/* Grid sản phẩm danh sách thành viên */}
      <div className="bg-white dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800/80 rounded-2xl overflow-hidden shadow-sm">
        <div className="p-4 border-b border-stone-100 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 flex items-center justify-between">
          <p className="text-xs font-bold text-stone-500 dark:text-stone-400">
            KẾT QUẢ ĐỒNG BỘ: <span className="text-emerald-800 dark:text-emerald-400">{filteredMembers.length}</span> / {members.length} THÀNH VIÊN
          </p>
          <span className="text-[10px] bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-400 px-2 py-0.5 rounded font-mono">
            OK Database
          </span>
        </div>

        {filteredMembers.length === 0 ? (
          <div className="text-center py-16 px-6 space-y-3">
            <div className="text-4xl">📭</div>
            <h3 className="font-serif font-bold text-stone-800 dark:text-stone-200">Không tìm thấy thành viên phù hợp</h3>
            <p className="text-xs text-stone-400 max-w-sm mx-auto">
              Hãy thử thay đổi cụm từ tìm kiếm hoặc đặt lại các bộ lọc Chi nhánh, Đời thế hệ từ thanh công cụ.
            </p>
            <button
              onClick={resetFilters}
              className="mt-2 text-xs bg-stone-100 hover:bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-300 px-3 py-1.5 rounded-lg font-semibold transition-all"
            >
              Xem tất cả thành viên
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-stone-100 dark:border-stone-850 text-[10px] text-stone-400 dark:text-stone-500 uppercase tracking-wider font-bold">
                  <th className="py-3 px-4 font-bold select-none text-center w-14">Đời</th>
                  <th className="py-3 px-4 font-bold select-none">Họ & Tên</th>
                  <th className="py-3 px-4 font-bold select-none">Danh tự/Thần thụy</th>
                  <th className="py-3 px-4 font-bold select-none">Chi Hệ Nhánh</th>
                  <th className="py-3 px-4 font-bold select-none">Trạng thái sanh tử</th>
                  <th className="py-3 px-4 font-bold select-none text-right w-32">Tháo tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-850">
                {filteredMembers.map((m) => {
                  const birthYear = m.birthDate ? new Date(m.birthDate).getFullYear() : 'Chưa rõ';
                  const deathYear = m.isDeceased 
                    ? (m.deathDate ? new Date(m.deathDate).getFullYear() : 'Chưa rõ') 
                    : 'Nay';
                  
                  const isSelected = currentSelectedId === m.id;

                  return (
                    <tr 
                      key={m.id}
                      className={`hover:bg-amber-500/[0.02] dark:hover:bg-amber-400/[0.01] transition-colors cursor-pointer text-xs
                        ${isSelected ? 'bg-emerald-500/[0.04] dark:bg-emerald-500/[0.02]' : ''}
                      `}
                      onClick={() => onSelectMember(m.id)}
                    >
                      {/* Đời thế hệ */}
                      <td className="py-3.5 px-4 text-center">
                        <span className={`inline-block font-mono font-bold w-6 h-6 leading-6 text-[11px] rounded-lg text-center
                          ${m.isDeceased 
                            ? 'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400' 
                            : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400'
                          }
                        `}>
                          {m.generation}
                        </span>
                      </td>

                      {/* Họ tên & giới tính */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <ListMemberAvatar member={m} />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-sm font-semibold text-stone-800 dark:text-stone-100 hover:text-emerald-800 dark:hover:text-emerald-400 transition-colors">
                                {m.fullName}
                              </span>
                              <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold
                                ${m.gender === 'Nam' 
                                  ? 'bg-blue-50 text-blue-800 dark:bg-blue-950/40 dark:text-blue-400' 
                                  : 'bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-400'
                                }
                              `}>
                                {m.gender}
                              </span>
                              {m.childType && m.childType !== 'biological' && (
                                <span className={`text-[9px] px-1.5 py-0.5 rounded font-semibold ${
                                  m.childType === 'adopted'
                                    ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300'
                                    : 'bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300'
                                }`}>
                                  {getChildTypeLabel(m.childType)}
                                </span>
                              )}
                              {getResolvedSpouses(m, members).length > 1 && (
                                <span className="text-[9px] px-1.5 py-0.5 rounded font-semibold bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                                  {getResolvedSpouses(m, members).length} đời {m.gender === 'Nam' ? 'vợ' : 'chồng'}
                                </span>
                              )}
                              {m.photos && m.photos.length > 0 && (
                                <span
                                  className="inline-flex items-center gap-0.5 text-[10px] font-mono text-stone-500 dark:text-stone-400"
                                  title={`${m.photos.length} hình ảnh tư liệu`}
                                >
                                  <ImageIcon size={10} />
                                  <span>{m.photos.length}</span>
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-stone-400 dark:text-stone-500 font-mono mt-0.5">
                              Năm sinh: {birthYear} {m.isDeceased ? ` - Mất: ${deathYear}` : ''}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Tự danh */}
                      <td className="py-3.5 px-4 font-serif text-stone-600 dark:text-stone-400">
                        {m.templeName ? (
                          <span className="font-semibold text-amber-700 dark:text-amber-500">
                            {m.templeName}
                          </span>
                        ) : (
                          <span className="text-stone-300 dark:text-stone-700 italic">Phi thụy danh</span>
                        )}
                      </td>

                      {/* Chi Nhánh */}
                      <td className="py-3.5 px-4 text-stone-700 dark:text-stone-300 font-medium">
                        {m.branch || "Dòng thượng tổ"}
                      </td>

                      {/* Sanh Tử Trạng Thái */}
                      <td className="py-3.5 px-4">
                        {m.isDeceased ? (
                          <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-bold bg-stone-100 text-stone-600 border border-stone-200 dark:bg-stone-800 dark:text-stone-400 dark:border-stone-700">
                            🕯️ Đã tạ thế
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900/30">
                            🟢 Còn sống
                          </span>
                        )}
                      </td>

                      {/* Hành động */}
                      <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => onSelectMember(m.id)}
                            className="p-1.5 rounded-lg border border-stone-200 dark:border-stone-800 hover:bg-stone-50 dark:hover:bg-stone-800 text-stone-600 dark:text-stone-300 hover:text-emerald-800 dark:hover:text-emerald-400 transition-all flex items-center gap-1 text-[10px]"
                            title="Định vị trên sơ đồ"
                          >
                            <Eye size={12} />
                            <span>Bản đồ</span>
                          </button>
                          
                          <button
                            onClick={() => onEditMember(m)}
                            className="p-1.5 rounded-lg border border-stone-200 dark:border-stone-800 hover:bg-stone-50 dark:hover:bg-stone-800 text-stone-500 hover:text-stone-800 dark:hover:text-stone-100 transition-all text-[10px]"
                            title="Sửa thông tin"
                          >
                            Sửa
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}
