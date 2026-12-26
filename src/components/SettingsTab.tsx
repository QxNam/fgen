/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { ClanConfig, ClanMemberDefaults, FamilyMember, FamilyEvent } from '../types';
import { getEventLocation } from '../utils/clanDefaults';
import { formatLegacyIssues, MAX_LEGACY_JSON_BYTES, parseLegacyBackup } from '../utils/legacyValidation';
import { 
  Settings, 
  MapPin, 
  User, 
  BookOpen, 
  Award, 
  Download, 
  Upload, 
  RotateCcw, 
  HelpCircle,
  FileText,
  Check,
  Moon,
  Sun
} from 'lucide-react';

interface SettingsTabProps {
  config: ClanConfig;
  onUpdateConfig: (newConfig: ClanConfig) => void;
  members: FamilyMember[];
  onImportData: (members: FamilyMember[], events: FamilyEvent[], config: ClanConfig) => boolean;
  onResetToDefault: () => boolean;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  events: FamilyEvent[];
}

export default function SettingsTab({
  config,
  onUpdateConfig,
  members,
  onImportData,
  onResetToDefault,
  isDarkMode,
  onToggleDarkMode,
  events
}: SettingsTabProps) {
  const [pendingImport, setPendingImport] = useState<{ members: FamilyMember[]; events: FamilyEvent[]; config: ClanConfig } | null>(null);
  const [clanName, setClanName] = useState<string>(config.clanName);
  const [patriarch, setPatriarch] = useState<string>(config.patriarchName);
  const [origin, setOrigin] = useState<string>(config.ancestorOrigin);
  const [hallTitle, setHallTitle] = useState<string>(config.hallOfFameTitle);
  const [summary, setSummary] = useState<string>(config.historySummary);
  const [memberDefaults, setMemberDefaults] = useState<ClanMemberDefaults>(config.memberDefaults ?? {});
  const [eventLocation, setEventLocation] = useState<string>(getEventLocation(config));

  // Imports/reset update the active config; never carry draft defaults across configs.
  useEffect(() => {
    setClanName(config.clanName);
    setPatriarch(config.patriarchName);
    setOrigin(config.ancestorOrigin);
    setHallTitle(config.hallOfFameTitle);
    setSummary(config.historySummary);
    setMemberDefaults(config.memberDefaults ?? {});
    setEventLocation(getEventLocation(config));
  }, [config]);

  function changeClanName(value: string) {
    if (value.trim() !== clanName.trim()) {
      setMemberDefaults({});
      setEventLocation('');
    }
    setClanName(value);
  }

  
  const [successMsg, setSuccessMsg] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  // Submit sửa đổi thông tin gia tộc
  const handleSaveInfo = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateConfig({
      ...config,
      clanName,
      patriarchName: patriarch,
      ancestorOrigin: origin,
      hallOfFameTitle: hallTitle,
      historySummary: summary,
      memberDefaults: { ...memberDefaults },
      defaultEventLocation: eventLocation.trim()
    });
    triggerToast("Đã cập nhật thông tin Gia Tộc bản bộ!");
  };

  const triggerToast = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  // Xuất file dữ liệu JSON Gia Phả (Export backup)
  const handleExportJSON = () => {
    const backupObj = {
      version: "1.0",
      exportDate: new Date().toISOString(),
      config,
      members,
      events
    };
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupObj, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `gia_pha_dong_ho_${config.clanName.toLowerCase().replace(/\s+/g, '_')}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    triggerToast("Bản lưu gia hệ dạng JSON đã được xuất thành công về máy khách!");
  };

  // Nhập file dữ liệu JSON Gia Phả (Import backup)
  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPendingImport(null);
    setErrorMsg('');
    const fileReader = new FileReader();
    const files = e.target.files;
    if (!files || files.length === 0) return;
    if (files[0].size > MAX_LEGACY_JSON_BYTES) {
      setErrorMsg('File sao lưu vượt giới hạn kích thước. File chưa được nạp.');
      e.target.value = '';
      return;
    }

    fileReader.onload = (event) => {
      const result = parseLegacyBackup(String(event.target?.result ?? ''));
      if (result.ok === false) {
        setErrorMsg(formatLegacyIssues(result.issues));
        return;
      }
      const { members: importedMembers, events: importedEvents, config: importedConfig } = result.data;
      setPendingImport({ members: importedMembers, events: importedEvents, config: importedConfig });
      setErrorMsg('');
    };
    fileReader.onerror = () => setErrorMsg('Không thể đọc file sao lưu. File chưa được nạp.');
    fileReader.readAsText(files[0]);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-left">
      
      {/* Cột trái & giữa: Biên tập thông tin Gia Tộc và Từ Đường */}
      <div className="lg:col-span-2 space-y-6">
        
        {/* Form Tình trạng dòng họ */}
        <form onSubmit={handleSaveInfo} className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200/80 dark:border-stone-800/80 p-5 sm:p-6 shadow-sm space-y-5">
          
          <div className="flex items-center justify-between border-b border-stone-100 dark:border-stone-850 pb-3">
            <h3 className="font-serif font-bold text-base sm:text-lg text-emerald-950 dark:text-emerald-300 flex items-center gap-2">
              <Settings size={18} className="text-emerald-800 dark:text-emerald-500 animate-spin-slow" />
              <span>Cấu Hình Thông Tin Đại Gia Tộc</span>
            </h3>
            
            {successMsg && (
              <span className="text-[11px] bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 px-3 py-1 rounded-lg font-semibold flex items-center gap-1">
                <Check size={12} />
                {successMsg}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            {/* Tên dòng họ */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider">
                Dòng Tộc Danh Hiệu (Họ)
              </label>
              <div className="relative">
                <Award className="absolute left-3 top-1/2 transform -translate-y-1/2 text-stone-450" size={15} />
                <input
                  type="text"
                  value={clanName}
                  onChange={(e) => changeClanName(e.target.value)}
                  placeholder="Nhập tên dòng họ..."
                  required
                  className="w-full pl-10 pr-4 py-2 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 text-xs sm:text-sm"
                />
              </div>
            </div>

            {/* Trưởng tộc */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider">
                Tôn Trưởng / Trưởng Dòng Họ
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-stone-450" size={15} />
                <input
                  type="text"
                  value={patriarch}
                  onChange={(e) => setPatriarch(e.target.value)}
                  placeholder="Họ tên vị Trưởng tộc đương nhiệm..."
                  required
                  className="w-full pl-10 pr-4 py-2 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 text-xs sm:text-sm"
                />
              </div>
            </div>

            {/* Quê Quán */}
            <div className="sm:col-span-2 space-y-1">
              <label className="block text-xs font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider">
                Tổ Quán - Quê Gốc Thượng Tổ
              </label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-stone-450" size={15} />
                <input
                  type="text"
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  placeholder="Địa chỉ cội nguồn gốc tích dòng họ..."
                  required
                  className="w-full pl-10 pr-4 py-2 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 text-xs sm:text-sm"
                />
              </div>
            </div>

            {/* Phòng thờ Từ đường dập */}
            <div className="sm:col-span-2 space-y-1">
              <label className="block text-xs font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider">
                Công đức Bia ký / Tên nhà thờ Tổ đường
              </label>
              <input
                type="text"
                value={hallTitle}
                onChange={(e) => setHallTitle(e.target.value)}
                placeholder="Ví dụ: Tên từ đường, nhà thờ tổ..."
                className="w-full px-4 py-2 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 text-xs sm:text-sm"
              />
            </div>

            {/* Lược sử tóm tắt */}
            <div className="sm:col-span-2 space-y-1">
              <label className="block text-xs font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider">
                Gia tộc kỷ yếu (Lược sử dòng dõi)
              </label>
              <div className="relative">
                <textarea
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Viết lược văn giới thiệu ý nghĩa cội nguồn của dòng học hiếu nghĩa..."
                  rows={4}
                  className="w-full p-4 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 text-xs sm:text-sm font-serif leading-relaxed"
                />
              </div>
            </div>

          </div>

          <fieldset className="border-t border-stone-100 dark:border-stone-800 pt-4 space-y-3">
            <legend className="text-xs font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider">
              Mặc định khi khai phả và tạo sự kiện
            </legend>
            <p className="text-[11px] text-stone-500">Tùy chọn. Đổi tên dòng họ sẽ xóa các mặc định bên dưới để tránh dùng nhầm. Không tự điền họ/tên đệm cho phối ngẫu.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1 text-xs">
                <span>Họ mặc định</span>
                <input type="text" value={memberDefaults.lastName ?? ''} onChange={e => setMemberDefaults(d => ({ ...d, lastName: e.target.value }))} placeholder="Họ mặc định (tùy chọn)" className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950" />
              </label>
              <label className="space-y-1 text-xs">
                <span>Tên đệm mặc định</span>
                <input type="text" value={memberDefaults.middleName ?? ''} onChange={e => setMemberDefaults(d => ({ ...d, middleName: e.target.value }))} placeholder="Tên đệm mặc định (tùy chọn)" className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950" />
              </label>
              <label className="space-y-1 text-xs">
                <span>Chi/ngành mặc định</span>
                <input type="text" value={memberDefaults.branch ?? ''} onChange={e => setMemberDefaults(d => ({ ...d, branch: e.target.value }))} placeholder="Chi/ngành mặc định (tùy chọn)" className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950" />
              </label>
              <label className="space-y-1 text-xs">
                <span>Đời khởi đầu (khi chưa có thành viên)</span>
                <input type="number" min="1" max="99" step="1" value={memberDefaults.initialGeneration ?? ''} onChange={e => setMemberDefaults(d => ({ ...d, initialGeneration: e.target.value === '' ? undefined : Number(e.target.value) }))} placeholder="1" className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950" />
              </label>
              <label className="space-y-1 text-xs sm:col-span-2">
                <span>Địa điểm sự kiện mặc định</span>
                <input type="text" value={eventLocation} onChange={e => setEventLocation(e.target.value)} placeholder="Địa điểm mặc định (tùy chọn)" className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950" />
              </label>
            </div>
          </fieldset>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white font-semibold text-xs py-2.5 px-6 rounded-xl transition-all shadow-sm"
            >
              Ghi lưu thông tin gia tộc
            </button>
          </div>
        </form>

        {/* Giới thiệu nếp sống văn minh và sơ đồ dòng họ phát sinh hướng dẫn */}
        <div className="bg-amber-500/[0.03] dark:bg-stone-900/40 rounded-2xl border border-amber-900/10 dark:border-stone-800 p-5 space-y-2 text-xs text-stone-600 dark:text-stone-400">
          <h4 className="font-serif font-bold text-amber-800 dark:text-amber-400 flex items-center gap-1.5 leading-none">
            <FileText size={14} />
            <span>Khai sáng mục đích gia hệ phả ký Gia Phả Việt</span>
          </h4>
          <p className="font-serif leading-relaxed text-justify">
            Cây Gia Phả trực tuyến là hình thức số hóa di sản truyền thống, vừa hiện đại lại lưu truyền an lành lâu bền. Giúp con cháu xa xứ dâng nén nhang ảo, ghi cốt ngày giỗ chạp ông bà, đóng góp khuyến học, thấu sâu thế hệ các con đời sau nếp sống luân thường đạo lý hiếu nghĩa. Hãy lưu về file dự phòng JSON của bạn mỗi khi chỉnh sửa bổ sung thông tin để bảo lưu dữ liệu trọn đời.
          </p>
        </div>

      </div>

      {/* Cột phải: Sao lưu dữ liệu & Tùy chọn giao diện */}
      <div className="lg:col-span-1 space-y-6">
        
        {/* Tùy chọn giao diện Dark Mode */}
        <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200/80 dark:border-stone-800/80 p-5 shadow-sm space-y-4">
          <h4 className="font-serif font-bold text-sm text-stone-850 dark:text-stone-200 border-b border-stone-100 dark:border-stone-850 pb-2">
            Giao diện ứng dụng
          </h4>
          
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <span className="block text-xs font-semibold text-stone-700 dark:text-stone-300">Nhân thức Chủ đề (Theme)</span>
              <span className="text-[10px] text-stone-400 dark:text-stone-500">Chuyển đổi Sáng / Tối</span>
            </div>
            
            <button
              onClick={onToggleDarkMode}
              className="p-2 rounded-xl bg-stone-100 dark:bg-stone-850 text-stone-700 dark:text-amber-400 hover:scale-105 active:scale-95 transition-all shadow-sm"
              title="Chuyển chế độ chủ đề"
            >
              {isDarkMode ? (
                <div className="flex items-center gap-1.5 text-xs px-1 font-semibold">
                  <Sun size={15} />
                  <span>Sáng</span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-xs px-1 font-semibold">
                  <Moon size={15} />
                  <span>Tối</span>
                </div>
              )}
            </button>
          </div>
        </div>

        {/* Khối quản trị Sao lưu / Khôi phục */}
        <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200/80 dark:border-stone-800/80 p-5 shadow-sm space-y-4">
          <h4 className="font-serif font-bold text-sm text-stone-850 dark:text-stone-200 border-b border-stone-100 dark:border-stone-850 pb-2">
            Quản trị sao lưu dữ liệu
          </h4>

          {errorMsg && (
            <div className="p-3 bg-red-500/10 text-red-650 rounded-lg text-xs font-medium border border-red-500/15">
              {errorMsg}
            </div>
          )}

          <div className="space-y-3">
            
            {/* Xuất file JSON */}
            <div className="space-y-1">
              <p className="text-[10px] text-stone-400 dark:text-stone-500 font-bold uppercase tracking-wider">
                Xuất lưu trữ dự phòng
              </p>
              <button
                onClick={handleExportJSON}
                className="w-full bg-stone-100 hover:bg-stone-200 dark:bg-stone-850 dark:hover:bg-stone-800 text-stone-750 dark:text-stone-200 py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all border border-stone-200/50 dark:border-stone-700/50 shadow-xs"
              >
                <Download size={15} />
                <span>Xuất file sao lưu (JSON)</span>
              </button>
            </div>

            {/* Nhập file JSON */}
            <div className="space-y-1 pt-2">
              <p className="text-[10px] text-stone-400 dark:text-stone-500 font-bold uppercase tracking-wider">
                Tải lên bản phục hồi gia hệ
              </p>
              <label className="w-full bg-stone-100 hover:bg-stone-250 dark:bg-stone-850 dark:hover:bg-stone-800 text-stone-750 dark:text-stone-200 py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all border border-stone-200/50 dark:border-stone-700/50 cursor-pointer shadow-xs">
                <Upload size={15} />
                <span>Nạp file sao lưu từ máy</span>
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImportJSON}
                  className="hidden"
                />
              </label>
              {pendingImport && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/30 p-3 text-xs space-y-2">
                  <p className="font-bold">Xem trước bản sao lưu</p>
                  <p>{pendingImport.members.length} thành viên · {pendingImport.events.length} sự kiện · cấu hình “{pendingImport.config.clanName}”. Khi xác nhận, dữ liệu hiện tại sẽ được thay thế.</p>
                  <div className="flex gap-2">
                    <button onClick={() => {
                      if (onImportData(pendingImport.members, pendingImport.events, pendingImport.config)) {
                        triggerToast('Phục hồi cơ sở dữ liệu phả lục thành công!');
                        setPendingImport(null);
                        setErrorMsg('');
                      } else setErrorMsg('Không thể lưu bản nhập. Dữ liệu hiện tại vẫn được giữ nguyên.');
                    }} className="px-3 py-1.5 rounded-lg bg-amber-700 text-white font-bold">Xác nhận nạp</button>
                    <button onClick={() => setPendingImport(null)} className="px-3 py-1.5 rounded-lg border border-stone-300">Hủy</button>
                  </div>
                </div>
              )}
            </div>

            {/* Hoàn trả về mặc định */}
            <div className="space-y-1 pt-3 border-t border-stone-100 dark:border-stone-850">
              <p className="text-[10px] text-red-500/70 dark:text-red-400/70 font-bold uppercase tracking-wider">
                Khôi phục định mức ban đầu
              </p>
              <button
                onClick={() => {
                  if (window.confirm("Chú ý: Hành động này sẽ xoá toàn bộ dữ liệu gia phả hiện tại và nạp lại bộ dữ liệu mẫu ban đầu (demo), không phải cấu hình của gia tộc hiện tại. Bạn chắc chắn muốn khôi phục?")) {
                    if (onResetToDefault()) triggerToast("Đã khôi phục bộ dữ liệu mẫu ban đầu!");
                  }
                }}
                className="w-full bg-red-500/10 hover:bg-red-500/20 text-red-700 dark:text-red-400 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all border border-red-500/10"
              >
                <RotateCcw size={14} />
                <span>Xóa sạch & Đặt lại mặc định</span>
              </button>
            </div>

          </div>
        </div>

        {/* Thông tin nhà phát triển và app version */}
        <div className="text-center text-[10px] text-stone-400 dark:text-stone-550 space-y-1">
          <p className="font-bold">Ứng dụng số hóa gia phả: Gia Phả Việt™</p>
          <p>Phiên bản: 1.2.0 (Ổn định Offline và LocalStorage)</p>
          <p>© 2026 Gia Phả Việt. Phát triển bằng sự tri ân.</p>
        </div>

      </div>

    </div>
  );
}
