/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { ClanConfig, FamilyEvent, FamilyMember } from '../types';
import { getEventLocation } from '../utils/clanDefaults';
import { formatLunarDayText } from '../utils/lunar';
import { Calendar, MapPin, User, Clock, AlertTriangle, MessageSquare, Plus, Trash2 } from 'lucide-react';

interface EventsListProps {
  config: ClanConfig;
  events: FamilyEvent[];
  members: FamilyMember[];
  onSelectMember: (id: string) => void;
  onAddEvent: (newEvent: FamilyEvent) => void;
  onDeleteEvent: (id: string) => void;
}

export default function EventsList({
  config,
  events,
  members,
  onSelectMember,
  onAddEvent,
  onDeleteEvent
}: EventsListProps) {
  const [filterType, setFilterType] = useState<string>('all');
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  
  // Trạng thái cho Form Thêm sự kiện nhanh
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [newTitle, setNewTitle] = useState<string>('');
  const [newType, setNewType] = useState<'death_anniversary' | 'clan_meeting' | 'renovation' | 'other'>('clan_meeting');
  const [newLunarDay, setNewLunarDay] = useState<number>(1);
  const [newLunarMonth, setNewLunarMonth] = useState<number>(1);
  const [newSolarDate, setNewSolarDate] = useState<string>('Hàng năm');
  const [newLocation, setNewLocation] = useState<string>('');
  const [newDesc, setNewDesc] = useState<string>('');
  const [newMemberId, setNewMemberId] = useState<string>('');

  // Lọc lấy danh sách người đã khuất cho liên kết giỗ chạp
  const deceasedMembers = useMemo(() => {
    return members.filter(m => m.isDeceased);
  }, [members]);

  // Sắp xếp các sự kiện theo tháng âm lịch, ngày âm lịch
  const sortedAndFilteredEvents = useMemo(() => {
    return events
      .filter(ev => {
        const matchType = filterType === 'all' || ev.type === filterType;
        const matchMonth = selectedMonth === 'all' || ev.lunarMonth === parseInt(selectedMonth, 10);
        return matchType && matchMonth;
      })
      .sort((a, b) => {
        if (a.lunarMonth !== b.lunarMonth) {
          return a.lunarMonth - b.lunarMonth;
        }
        return a.lunarDay - b.lunarDay;
      });
  }, [events, filterType, selectedMonth]);

  // Submit sự kiện mới
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle) return;

    let computedTitle = newTitle;
    let computedMemberId = newMemberId || undefined;

    // Nếu là ngày giỗ và có chọn thành viên, gán tiêu đề tự động và ghim ID thành viên
    if (newType === 'death_anniversary' && newMemberId) {
      const selectedMember = members.find(m => m.id === newMemberId);
      if (selectedMember) {
        computedTitle = `Ngày giỗ Cụ: ${selectedMember.fullName}`;
        computedMemberId = selectedMember.id;
      }
    }

    const createdEvent: FamilyEvent = {
      id: `custom_ev_${Date.now()}`,
      type: newType,
      title: computedTitle,
      dateSolar: newSolarDate || "Hàng năm",
      dateLunarText: `Ngày ${formatLunarDayText(newLunarDay)} tháng ${newLunarMonth} Âm lịch`,
      lunarMonth: newLunarMonth,
      lunarDay: newLunarDay,
      description: newDesc,
      location: getEventLocation(config, newLocation),
      memberId: computedMemberId
    };

    onAddEvent(createdEvent);
    
    // Đặt lại dữ liệu
    setNewTitle('');
    setNewType('clan_meeting');
    setNewLocation('');
    setNewDesc('');
    setNewMemberId('');
    setShowAddForm(false);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      {/* Cột trái: Quản lý & Lọc & Thêm sự kiện */}
      <div className="lg:col-span-1 space-y-6">
        
        {/* Hộp Thông tin Lịch Giỗ Tổ */}
        <div className="bg-emerald-950 text-emerald-100 rounded-2xl border border-emerald-900 p-5 shadow-md relative overflow-hidden">
          <div className="absolute right-[-20px] bottom-[-20px] text-emerald-900 text-9xl font-serif select-none pointer-events-none opacity-20">
            Giỗ
          </div>
          <h3 className="font-serif font-bold text-lg text-amber-400 flex items-center gap-2">
            <span>🏮 Bản sắc Ngày Giỗ (Kỵ nhật)</span>
          </h3>
          <p className="text-xs text-emerald-200/90 leading-relaxed mt-2 text-justify">
            Trong văn hóa truyền thống Việt Nam, ngày giỗ (kỵ nhật) của tổ tiên luôn được tính theo <strong>Âm lịch</strong>. Đây là dịp đại gia đình tề tựu, thắp hương kính cáo vong linh tiên tổ về sự trưởng thành của con cháu, đồng thời họp quỹ khuyến học, khơi dậy đạo hiếu nghĩa uống nước nhớ nguồn.
          </p>
          <div className="mt-4 pt-3 border-t border-emerald-900 text-[10px] text-emerald-300 flex items-center gap-1">
            <Clock size={12} className="text-amber-400" />
            <span>Mặc định lọc theo trình tự các Tháng Âm lịch trong năm</span>
          </div>
        </div>

        {/* Khối Bộ lọc */}
        <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200/80 dark:border-stone-800/80 p-5 shadow-sm space-y-4">
          <h4 className="font-serif font-bold text-sm text-stone-800 dark:text-stone-200 border-b border-stone-100 dark:border-stone-800 pb-2">
            Bộ lọc sự kiện
          </h4>
          
          <div className="space-y-3">
            <div className="flex flex-col gap-1 text-left">
              <label className="text-[10px] uppercase font-bold text-stone-400 dark:text-stone-500">Phân loại</label>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="p-2 py-1.5 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-xs text-stone-700 dark:text-stone-300 focus:outline-none"
              >
                <option value="all">Tất cả thể loại</option>
                <option value="death_anniversary">Ngày giỗ (Kỵ nhật)</option>
                <option value="clan_meeting">Hội họp tế dòng tộc (Tộc họp)</option>
                <option value="renovation">Trùng tu lăng tẩm từ đường</option>
                <option value="other">Việc tộc sự khác</option>
              </select>
            </div>

            <div className="flex flex-col gap-1 text-left">
              <label className="text-[10px] uppercase font-bold text-stone-400 dark:text-stone-500">Tháng Âm Lịch</label>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="p-2 py-1.5 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-xs text-stone-700 dark:text-stone-300 focus:outline-none"
              >
                <option value="all">Tất cả 12 tháng</option>
                {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                  <option key={m} value={m}>Tháng {m}</option>
                ))}
              </select>
            </div>
          </div>

          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="w-full mt-2 bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white py-2 rounded-xl transition-all text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm"
          >
            <Plus size={14} />
            <span>Thêm sự kiện / lễ tế mới</span>
          </button>
        </div>

        {/* Form thêm sự kiện nhanh */}
        {showAddForm && (
          <form onSubmit={handleSubmit} className="bg-stone-50 dark:bg-stone-950/60 rounded-2xl border border-stone-200 dark:border-stone-800 p-5 shadow-sm text-left space-y-3 animate-fade-in">
            <h4 className="font-serif font-bold text-sm text-emerald-950 dark:text-emerald-300">
              Ghi danh việc tộc sự mới
            </h4>
            
            {/* Phân loại loại sự kiện */}
            <div>
              <label className="block text-[10px] text-stone-500 font-bold uppercase mb-1">Loại công việc</label>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as any)}
                className="w-full p-2 text-xs rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-stone-800 dark:text-stone-200"
              >
                <option value="clan_meeting">Tết họp / Đại hội tộc</option>
                <option value="death_anniversary">Ngày giỗ (Kỵ nhật cụ tổ)</option>
                <option value="renovation">Sửa từ đường cổ</option>
                <option value="other">Việc dòng họ khác</option>
              </select>
            </div>

            {/* Nếu là ngày giỗ -> chọn thành viên đã mất */}
            {newType === 'death_anniversary' ? (
              <div>
                <label className="block text-[10px] text-stone-500 font-bold uppercase mb-1">Cụ khang anh đã tạ thế</label>
                <select
                  value={newMemberId}
                  onChange={(e) => setNewMemberId(e.target.value)}
                  required
                  className="w-full p-2 text-xs rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-stone-800 dark:text-stone-200"
                >
                  <option value="">-- Chọn thành viên quy tiên --</option>
                  {deceasedMembers.map(m => (
                    <option key={m.id} value={m.id}>{m.fullName} ({m.branch})</option>
                  ))}
                </select>
                <p className="text-[9px] text-amber-700/80 mt-1">Hệ thống tự liên kết danh nhân và sinh tử niên phả</p>
              </div>
            ) : (
              <div>
                <label className="block text-[10px] text-stone-500 font-bold uppercase mb-1">Tiêu đề sự kiện</label>
                <input
                  type="text"
                  placeholder="Ví dụ: Lễ dâng hương sửa sang cổng từ đường"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  required
                  className="w-full p-2 text-xs rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900"
                />
              </div>
            )}

            {/* Ngày tổ chức Âm lịch */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] text-stone-500 font-bold uppercase mb-1">Ngày Âm lịch (1-30)</label>
                <input
                  type="number"
                  min="1"
                  max="30"
                  value={newLunarDay}
                  onChange={(e) => setNewLunarDay(parseInt(e.target.value, 10))}
                  required
                  className="w-full p-2 text-xs rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900"
                />
              </div>
              <div>
                <label className="block text-[10px] text-stone-500 font-bold uppercase mb-1">Tháng Âm (1-12)</label>
                <input
                  type="number"
                  min="1"
                  max="12"
                  value={newLunarMonth}
                  onChange={(e) => setNewLunarMonth(parseInt(e.target.value, 10))}
                  required
                  className="w-full p-2 text-xs rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900"
                />
              </div>
            </div>

            {/* Dương lịch kèm năm nay */}
            <div>
              <label className="block text-[10px] text-stone-500 font-bold uppercase mb-1">Sơ ước ngày Dương lịch</label>
              <input
                type="text"
                placeholder="Ví dụ: Khoảng đầu Tháng 4 Dương lịch"
                value={newSolarDate}
                onChange={(e) => setNewSolarDate(e.target.value)}
                className="w-full p-2 text-xs rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900"
              />
            </div>

            {/* Nơi diễn ra */}
            <div>
              <label className="block text-[10px] text-stone-500 font-bold uppercase mb-1">Nơi tổ chức</label>
              <input
                type="text"
                placeholder={getEventLocation(config) || "Nhập nơi tổ chức (tùy chọn)"}
                value={newLocation}
                onChange={(e) => setNewLocation(e.target.value)}
                className="w-full p-2 text-xs rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900"
              />
            </div>

            {/* Nội dung chi tiết */}
            <div>
              <label className="block text-[10px] text-stone-500 font-bold uppercase mb-1">Nội dung công việc</label>
              <textarea
                placeholder="Ghi chú đóng góp tài trợ, phân chia lễ lạt..."
                rows={2}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                className="w-full p-2 text-xs rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900"
              ></textarea>
            </div>

            <div className="flex gap-2 pt-1 font-semibold">
              <button
                type="submit"
                className="flex-1 bg-emerald-800 hover:bg-emerald-900 text-white text-xs py-2 rounded-lg"
              >
                Ghi sổ tộc ký
              </button>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="bg-stone-200 dark:bg-stone-850 hover:bg-stone-300 text-stone-700 dark:text-stone-300 text-xs py-2 px-3 rounded-lg"
              >
                Hủy
              </button>
            </div>
          </form>
        )}

      </div>

      {/* Cột phải: Dòng thời gian lịch giỗ chạp (Timeline) */}
      <div className="lg:col-span-2 space-y-4 text-left">
        
        {/* Tiêu đề danh sách dập */}
        <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-700 pb-3">
          <h3 className="font-serif font-bold text-lg text-stone-800 dark:text-stone-100 flex items-center gap-2">
            <span>Sổ Chi Tiết Sự Kiện & Ngày Giỗ Trong Năm</span>
          </h3>
          <span className="text-xs text-stone-400 font-mono">
            SẮP XẾP CHUẨN KỲ KHÓI HƯƠNG ({sortedAndFilteredEvents.length} Sự kiện)
          </span>
        </div>

        {sortedAndFilteredEvents.length === 0 ? (
          <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 text-center py-20 px-6 space-y-3">
            <p className="text-3xl">🗓️</p>
            <h4 className="font-serif font-bold text-stone-800 dark:text-stone-205">Không có sự kiện nào được lọc</h4>
            <p className="text-xs text-stone-400 max-w-sm mx-auto">
              Không tìm thấy ngày kỵ nhật hoặc hội họp tộc thổ nào thỏa mãn tháng âm lịch được chọn.
            </p>
            <button
              onClick={() => {
                setFilterType('all');
                setSelectedMonth('all');
              }}
              className="text-xs text-emerald-850 hover:underline font-bold"
            >
              Xem lại toàn thể sổ kỵ giỗ
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {sortedAndFilteredEvents.map((ev, index) => {
              // Tìm mối liên kết với thành viên nếu có
              const linkMember = ev.memberId ? members.find(m => m.id === ev.memberId) : null;
              
              let badgeColor = "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900";
              let typeText = "Nhà Thờ Tổ Họp";
              
              if (ev.type === 'death_anniversary') {
                badgeColor = "bg-red-50 text-red-800 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900";
                typeText = "Ngày giỗ kỵ cốt";
              } else if (ev.type === 'renovation') {
                badgeColor = "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-450 dark:border-amber-900";
                typeText = "Trùng tu di sản";
              } else if (ev.type === 'other') {
                badgeColor = "bg-stone-100 text-stone-700 border-stone-200 dark:bg-stone-850 dark:text-stone-400 dark:border-stone-800";
                typeText = "Việc tộc phả khác";
              }

              return (
                <div 
                  key={ev.id}
                  className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200/80 dark:border-stone-800/80 shadow-xs hover:shadow-md transition-all p-5 flex flex-col md:flex-row gap-4 relative overflow-hidden group"
                >
                  {/* Trụ biểu ngày tháng biểu mẫu (Lunar badge) */}
                  <div className="md:w-32 shrink-0 flex md:flex-col items-center justify-center p-3 text-center rounded-xl bg-amber-500/[0.04] border border-amber-500/10 dark:bg-stone-950 dark:border-stone-800">
                    <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400 tracking-wide uppercase font-serif">
                      Tháng {ev.lunarMonth} Âm
                    </span>
                    <span className="text-2xl md:text-3xl font-serif font-black text-emerald-950 dark:text-amber-500 md:my-1 px-2 md:px-0">
                      {ev.lunarDay}
                    </span>
                    <span className="text-[9px] text-stone-400 dark:text-stone-500">
                      ({formatLunarDayText(ev.lunarDay)})
                    </span>
                  </div>

                  {/* Chi tiết nội dung */}
                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold border ${badgeColor}`}>
                        {typeText}
                      </span>
                      <span className="text-[10px] text-stone-400 font-mono flex items-center gap-1">
                        <Clock size={11} />
                        Dương lịch sơ ước: {ev.dateSolar}
                      </span>
                    </div>

                    <h4 className="font-serif font-bold text-sm sm:text-base text-stone-850 dark:text-stone-100 flex items-center gap-1">
                      {ev.title}
                    </h4>

                    <p className="text-stone-600 dark:text-stone-400 text-xs leading-relaxed">
                      {ev.description}
                    </p>

                    {/* Meta locations & links */}
                    <div className="flex flex-wrap gap-x-4 gap-y-2 pt-2 text-[11px] text-stone-500 dark:text-stone-400 border-t border-stone-50 dark:border-stone-850">
                      {ev.location && (
                        <div className="flex items-center gap-1">
                          <MapPin size={12} className="text-stone-400 shrink-0" />
                          <span>{ev.location}</span>
                        </div>
                      )}

                      {linkMember && (
                        <div className="flex items-center gap-1">
                          <User size={12} className="text-red-500 shrink-0" />
                          <span className="text-stone-400">Xem kỵ thần:</span>
                          <button
                            onClick={() => onSelectMember(linkMember.id)}
                            className="font-bold text-emerald-800 hover:underline dark:text-emerald-400 text-left"
                          >
                            {linkMember.fullName} ({linkMember.templeName || "Đời " + linkMember.generation})
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Nút xóa sự kiện tự tạo */}
                  {ev.id.startsWith('custom_') && (
                    <button
                      onClick={() => onDeleteEvent(ev.id)}
                      className="absolute top-4 right-4 p-1.5 rounded-md hover:bg-red-50 text-stone-300 hover:text-red-650 dark:hover:bg-red-950/20 transition-all opacity-0 group-hover:opacity-100"
                      title="Xóa công việc tự tạo"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
}
