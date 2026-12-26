/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { FamilyMember, FamilyEvent, ClanConfig, SpouseRelation } from './types';
import { INITIAL_MEMBERS, INITIAL_EVENTS, INITIAL_CLAN_CONFIG, DEMO_DATA_VERSION, restoreLegacyDemoDefaults } from './data/sampleData';
import { formatLegacyIssues, validateLegacyDataset } from './utils/legacyValidation';
import { LocalRepository } from './utils/localRepository';
import { getLineageIds } from './utils/lineage';
import FamilyTreeCanvas from './components/FamilyTreeCanvas';
import MemberDrawer from './components/MemberDrawer';
import MemberList from './components/MemberList';
import EventsList from './components/EventsList';
import SettingsTab from './components/SettingsTab';
import MemberFormModal from './components/MemberFormModal';
import HomeTab from './components/HomeTab';

import { 
  GitBranch, 
  Users, 
  Calendar, 
  Settings, 
  Menu, 
  X, 
  Sun, 
  Moon, 
  Search, 
  Sparkles,
  MapPin,
  Home,
  Printer,
  PanelLeftClose,
  PanelLeftOpen
} from 'lucide-react';

export default function App() {
  // Navigation tabs: 'home' | 'tree' | 'list' | 'events' | 'settings'
  const [activeTab, setActiveTab] = useState<'home' | 'tree' | 'list' | 'events' | 'settings'>('home');
  
  const DATA_VERSION = DEMO_DATA_VERSION;
  const [repository] = useState(() => new LocalRepository(localStorage, DATA_VERSION));
  const [initialLegacyState] = useState(() => repository.load(
    { config: INITIAL_CLAN_CONFIG, members: INITIAL_MEMBERS, events: INITIAL_EVENTS },
  ));

  // Toàn bộ trạng thái dữ liệu (Đọc từ LocalStorage nếu cùng phiên bản dữ liệu, không thì lấy mặc định mới)
  const [config, setConfig] = useState<ClanConfig>(() => restoreLegacyDemoDefaults(initialLegacyState.data.config));
  const [members, setMembers] = useState<FamilyMember[]>(() => initialLegacyState.data.members);
  const [events, setEvents] = useState<FamilyEvent[]>(() => initialLegacyState.data.events);
  const [storageWritable, setStorageWritable] = useState(initialLegacyState.writable);

  // Hỗ trợ chế độ màu Tối/Sáng (Dark Mode)
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('giapha_darkmode');
    return saved === 'true';
  });

  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [isPrintMode, setIsPrintMode] = useState<boolean>(false);
  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [editingMember, setEditingMember] = useState<FamilyMember | null>(null);
  
  // shortcut shortcuts
  const [shortcutParentId, setShortcutParentId] = useState<string | null>(null);
  const [shortcutRelationType, setShortcutRelationType] = useState<'child' | 'spouse' | null>(null);

  // Responsive mobile menu & desktop sidebar state (collapse + resize)
  const DEFAULT_SIDEBAR_WIDTH = 264;
  const MIN_SIDEBAR_WIDTH = 216;
  const MAX_SIDEBAR_WIDTH = 420;
  const COLLAPSED_SIDEBAR_WIDTH = 72;

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    return localStorage.getItem('giapha_sidebar_collapsed') === 'true';
  });
  const [sidebarWidth, setSidebarWidth] = useState<number>(() => {
    const saved = Number(localStorage.getItem('giapha_sidebar_width'));
    if (!Number.isFinite(saved) || saved < MIN_SIDEBAR_WIDTH) return DEFAULT_SIDEBAR_WIDTH;
    return Math.min(MAX_SIDEBAR_WIDTH, saved);
  });
  const [isResizingSidebar, setIsResizingSidebar] = useState<boolean>(false);
  const resizeStateRef = useRef<{ startX: number; startWidth: number; startedCollapsed: boolean } | null>(null);
  const [storageWarning, setStorageWarning] = useState<string | null>(() =>
    initialLegacyState.writable
      ? null
      : 'Dữ liệu gia phả đã lưu không qua kiểm tra. Chưa có dữ liệu nào bị ghi đè; hãy nạp bản sao lưu hợp lệ hoặc xác nhận khôi phục dữ liệu mẫu.',
  );

  useEffect(() => {
    localStorage.setItem('giapha_sidebar_collapsed', String(isSidebarCollapsed));
  }, [isSidebarCollapsed]);

  useEffect(() => {
    localStorage.setItem('giapha_sidebar_width', String(sidebarWidth));
  }, [sidebarWidth]);

  useEffect(() => {
    if (!isResizingSidebar) return;

    const prevCursor = document.body.style.cursor;
    const prevUserSelect = document.body.style.userSelect;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    const handlePointerMove = (e: PointerEvent) => {
      const drag = resizeStateRef.current;
      if (!drag) return;
      const rawWidth = drag.startWidth + (e.clientX - drag.startX);

      if (rawWidth < 140) {
        setIsSidebarCollapsed(true);
        return;
      }

      setIsSidebarCollapsed(false);

      const clamped = Math.max(MIN_SIDEBAR_WIDTH, Math.min(MAX_SIDEBAR_WIDTH, Math.round(rawWidth)));
      setSidebarWidth(clamped);
    };

    const stopResize = () => {
      resizeStateRef.current = null;
      setIsResizingSidebar(false);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', stopResize);
    window.addEventListener('pointercancel', stopResize);

    return () => {
      document.body.style.cursor = prevCursor;
      document.body.style.userSelect = prevUserSelect;
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', stopResize);
      window.removeEventListener('pointercancel', stopResize);
    };
  }, [isResizingSidebar]);

  const handleSidebarResizeStart = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    resizeStateRef.current = {
      startX: e.clientX,
      startWidth: isSidebarCollapsed ? COLLAPSED_SIDEBAR_WIDTH : sidebarWidth,
      startedCollapsed: isSidebarCollapsed
    };
    setIsResizingSidebar(true);
  };

  // Lưu trạng thái vào localStorage mỗi khi có sửa đổi
  useEffect(() => {
    if (!storageWritable) return;
    if (repository.save({ config, members, events })) {
      setStorageWarning(null);
    } else {
      setStorageWarning('Không thể lưu bản dữ liệu mới. Bản lưu trước vẫn được giữ để khôi phục.');
    }
  }, [config, members, events, storageWritable, repository, DATA_VERSION]);

  useEffect(() => {
    localStorage.setItem('giapha_darkmode', String(isDarkMode));
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // Luồng tìm kiếm nhanh từ Header chính của app
  const [headerSearchQuery, setHeaderSearchQuery] = useState<string>('');
  const [showSearchDropdown, setShowSearchDropdown] = useState<boolean>(false);

  const matchedSearchMembers = useMemo(() => {
    if (!headerSearchQuery.trim()) return [];
    return members.filter(m => 
      m.fullName.toLowerCase().includes(headerSearchQuery.toLowerCase()) ||
      (m.templeName && m.templeName.toLowerCase().includes(headerSearchQuery.toLowerCase()))
    ).slice(0, 5); // Tối đa 5 kết quả thả xuống nhanh
  }, [headerSearchQuery, members]);

  // Thuật toán đệ quy Trực Hệ: Tìm Ancestors (Tổ tiên) & Descendants (Hậu duệ) để tô màu Lineage
  const highlightedLineage = useMemo(() => getLineageIds(selectedMemberId, members), [selectedMemberId, members]);

  // Quản lý thành viên hiện đại: Xem chi tiết thành viên
  const activeSelectedMember = useMemo(() => {
    if (!selectedMemberId) return null;
    return members.find(m => m.id === selectedMemberId) || null;
  }, [selectedMemberId, members]);

  // Xử lý thêm/sửa thành viên (Lưu trữ và đồng bộ liên kết nhiều đời vợ/chồng hai chiều)
  const handleSaveMember = (memberToSave: FamilyMember) => {
    const rawSpouses: SpouseRelation[] =
      memberToSave.spouses && memberToSave.spouses.length > 0
        ? memberToSave.spouses
        : memberToSave.spouseId
          ? [{ spouseId: memberToSave.spouseId, order: 1, status: 'current' }]
          : [];

    const normalizedSpouses: SpouseRelation[] = rawSpouses
      .filter(
        (rel, idx, arr) =>
          Boolean(rel.spouseId) &&
          rel.spouseId !== memberToSave.id &&
          arr.findIndex(item => item.spouseId === rel.spouseId) === idx
      )
      .map((rel, idx) => ({
        spouseId: rel.spouseId,
        order: idx + 1,
        status: rel.status || 'current',
        label: rel.label?.trim() || undefined
      }));

    const normalizedMember: FamilyMember = {
      ...memberToSave,
      spouses: normalizedSpouses.length > 0 ? normalizedSpouses : undefined,
      spouseId: normalizedSpouses[0]?.spouseId || null
    };

    const isEditing = members.some(m => m.id === normalizedMember.id);
    let updatedList = isEditing
      ? members.map(m => (m.id === normalizedMember.id ? normalizedMember : m))
      : [...members, normalizedMember];

    // Đồng bộ 2 chiều cho toàn bộ danh sách vợ/chồng (thêm mới hoặc gỡ bỏ liên kết cũ)
    const spouseMap = new Map(normalizedSpouses.map(s => [s.spouseId, s]));

    updatedList = updatedList.map(m => {
      if (m.id === normalizedMember.id) return m;

      const existingSpouses: SpouseRelation[] =
        m.spouses && m.spouses.length > 0
          ? m.spouses.map((s, idx) => ({
              spouseId: s.spouseId,
              order: s.order ?? idx + 1,
              status: s.status || 'current',
              label: s.label?.trim() || undefined
            }))
          : m.spouseId
            ? [{ spouseId: m.spouseId, order: 1, status: 'current' }]
            : [];

      const matchedRel = spouseMap.get(m.id);

      if (matchedRel) {
        const alreadyIdx = existingSpouses.findIndex(s => s.spouseId === normalizedMember.id);
        let nextSpouses: SpouseRelation[];
        if (alreadyIdx >= 0) {
          nextSpouses = existingSpouses.map((s, idx) =>
            idx === alreadyIdx
              ? {
                  ...s,
                  status: matchedRel.status || s.status || 'current'
                }
              : s
          );
        } else {
          nextSpouses = [
            ...existingSpouses,
            {
              spouseId: normalizedMember.id,
              order: existingSpouses.length + 1,
              status: matchedRel.status || 'current'
            }
          ];
        }
        return {
          ...m,
          spouses: nextSpouses,
          spouseId: nextSpouses[0]?.spouseId || null
        };
      }

      // Nếu không còn nằm trong danh sách phối ngẫu của normalizedMember, gỡ liên kết ngược
      const hadLink = existingSpouses.some(s => s.spouseId === normalizedMember.id);
      if (hadLink) {
        const nextSpouses = existingSpouses
          .filter(s => s.spouseId !== normalizedMember.id)
          .map((s, idx) => ({ ...s, order: idx + 1 }));
        return {
          ...m,
          spouses: nextSpouses.length > 0 ? nextSpouses : undefined,
          spouseId: nextSpouses[0]?.spouseId || null
        };
      }

      return m;
    });

    setMembers(updatedList);
    setSelectedMemberId(normalizedMember.id); // Chọn ngay sau khi lưu
    
    // Đặt lại các shortcuts
    setEditingMember(null);
    setShortcutParentId(null);
    setShortcutRelationType(null);
  };

  // Nút Thêm mới từ Shortcut (ví dụ: + Thêm con, + Thêm vợ/chồng trên Drawer)
  const handleAddRelativeShortcut = (parent: FamilyMember, relation: 'child' | 'spouse') => {
    setShortcutParentId(parent.id);
    setShortcutRelationType(relation);
    setEditingMember(null);
    setIsFormOpen(true);
  };

  // Mở màn hình biên tập thành viên
  const handleEditMemberClick = (memberToEdit: FamilyMember) => {
    setEditingMember(memberToEdit);
    setShortcutParentId(null);
    setShortcutRelationType(null);
    setIsFormOpen(true);
  };

  // Xử lý Sự kiện tộc sự hằng năm
  const handleAddEvent = (newEvent: FamilyEvent) => {
    setEvents(prev => [...prev, newEvent]);
  };

  const handleDeleteEvent = (eventId: string) => {
    setEvents(prev => prev.filter(ev => ev.id !== eventId));
  };

  // Quản trị cài đặt nhập/xuất backup
  const handleImportData = (newMembers: FamilyMember[], newEvents: FamilyEvent[], newConfig: ClanConfig): boolean => {
    const validation = validateLegacyDataset({ members: newMembers, events: newEvents, config: newConfig });
    if (validation.ok === false) {
      setStorageWarning(formatLegacyIssues(validation.issues));
      return false;
    }
    const committed = { members: newMembers, events: newEvents, config: restoreLegacyDemoDefaults(newConfig) };
    if (!repository.save(committed)) {
      setStorageWarning('Không thể lưu bản nhập. Dữ liệu hiện tại vẫn được giữ nguyên.');
      return false;
    }
    setMembers(newMembers);
    setEvents(newEvents);
    setConfig(committed.config);
    setStorageWritable(true);
    setStorageWarning(null);
    if (newMembers.length > 0) {
      setSelectedMemberId(newMembers[0].id);
    }
    return true;
  };

  const handleResetToDefault = (): boolean => {
    const defaults = { members: INITIAL_MEMBERS, events: INITIAL_EVENTS, config: INITIAL_CLAN_CONFIG };
    if (!repository.save(defaults)) {
      setStorageWarning('Không thể lưu dữ liệu mẫu. Dữ liệu hiện tại vẫn được giữ nguyên.');
      return false;
    }
    setMembers(INITIAL_MEMBERS);
    setEvents(INITIAL_EVENTS);
    setConfig(INITIAL_CLAN_CONFIG);
    setStorageWritable(true);
    setStorageWarning(null);
    setSelectedMemberId(INITIAL_MEMBERS[0].id);
    setActiveTab('tree');
    return true;
  };

  // Tìm nhanh và bay đến vị trí trên sơ đồ
  const handleQuickSearchNavigate = (id: string) => {
    setSelectedMemberId(id);
    setActiveTab('tree');
    setHeaderSearchQuery('');
    setShowSearchDropdown(false);
  };

  const activeTabMeta = useMemo(() => {
    switch (activeTab) {
      case 'home':
        return {
          title: 'Trang Chủ Tộc Môn',
          subtitle: `Tổng quan dòng họ ${config.clanName}`
        };
      case 'tree':
        return {
          title: 'Bản Đồ Cây Gia Phả',
          subtitle: `${members.length} thành viên đang hiển thị`
        };
      case 'list':
        return {
          title: 'Danh Sách Thành Viên',
          subtitle: `${members.length} hồ sơ phả hệ`
        };
      case 'events':
        return {
          title: 'Sự Kiện & Ngày Giỗ',
          subtitle: `${events.length} sự kiện tộc sự`
        };
      case 'settings':
        return {
          title: 'Thiết Lập Gia Tộc',
          subtitle: 'Thông tin gốc tích & sao lưu dữ liệu'
        };
    }
  }, [activeTab, config.clanName, members.length, events.length]);

  const navItems: Array<{
    id: 'home' | 'tree' | 'list' | 'events' | 'settings';
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    { id: 'home', label: 'Trang Chủ Tộc Môn', icon: <Home size={16} className="shrink-0" /> },
    { id: 'tree', label: 'Bản Đồ Cây Gia Phả', icon: <GitBranch size={16} className="shrink-0" /> },
    { id: 'list', label: 'Danh Sách Thành Viên', icon: <Users size={16} className="shrink-0" /> },
    {
      id: 'events',
      label: 'Sự Kiện & Ngày Giỗ',
      icon: <Calendar size={16} className="shrink-0" />,
      badge: events.length > 0 ? events.length : undefined
    },
    { id: 'settings', label: 'Thiết Lập Gia Tộc', icon: <Settings size={16} className="shrink-0" /> }
  ];

  return (
    <div
      className={`${
        isPrintMode
          ? 'min-h-screen bg-white p-0 overflow-visible'
          : activeTab === 'tree'
            ? 'h-screen overflow-hidden'
            : 'min-h-screen md:h-screen md:overflow-hidden'
      } text-stone-800 dark:text-stone-100 bg-emerald-950/5 dark:bg-stone-950 flex flex-col font-sans transition-colors duration-300`}
    >
      
      {/* THANH ĐIỀU KHIỂN CHẾ ĐỘ IN */}
      {isPrintMode && (
        <div className="fixed top-0 left-0 right-0 h-16 bg-white dark:bg-stone-900 border-b border-stone-200 dark:border-stone-800 shadow-md z-50 px-4 sm:px-6 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-500 flex items-center justify-center text-white font-black">
              <Printer size={16} />
            </div>
            <div>
              <h2 className="font-bold text-xs sm:text-sm text-stone-800 dark:text-stone-100">
                Chế độ xem trước Bản in (Khổ giấy A4)
              </h2>
              <p className="text-[10px] text-stone-500">
                Đề xuất in khổ Ngang (Landscape) hoặc sử dụng tính năng in của trình duyệt để có sơ đồ tối ưu nhất.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all"
            >
              <Printer size={13} />
              <span>In Ngay</span>
            </button>
            <button
              onClick={() => setIsPrintMode(false)}
              className="bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
            >
              Thoát
            </button>
          </div>
        </div>
      )}

      {isPrintMode && (
        <div className="h-16 print:hidden block" />
      )}

      {/* WORKSPACE CHÍNH: SIDEBAR TRÁI + MAIN HEADER & NỘI DUNG PHẢI */}
      <div
        className={`flex-1 flex flex-col md:flex-row relative ${
          isPrintMode ? 'p-0 w-full bg-white block overflow-visible' : 'min-h-0 md:overflow-hidden'
        }`}
      >
        
        {/* THANH SIDEBAR ĐỊNH HƯỚNG BÊN TRÁI - DESKTOP */}
        {!isPrintMode && (
          <aside
            style={{ width: isSidebarCollapsed ? COLLAPSED_SIDEBAR_WIDTH : sidebarWidth }}
            className={`hidden md:flex flex-col relative shrink-0 bg-white dark:bg-stone-900 border-r border-stone-200/80 dark:border-stone-800/80 select-none z-30 ${
              isResizingSidebar ? '' : 'transition-[width] duration-200 ease-out'
            }`}
          >
            {/* SIDEBAR HEADER */}
            <div
              id="sidebar-header"
              className={`h-16 border-b border-stone-200/80 dark:border-stone-800/80 flex items-center shrink-0 bg-white/95 dark:bg-stone-900/95 ${
                isSidebarCollapsed ? 'justify-center px-2' : 'justify-between gap-2 px-3.5'
              }`}
            >
              {!isSidebarCollapsed && (
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <div className="w-9 h-9 rounded-xl bg-emerald-800 dark:bg-emerald-600 flex items-center justify-center text-white font-serif font-black text-base tracking-wide border-2 border-amber-500/40 shadow-sm shrink-0">
                    𓇚
                  </div>
                  <div className="text-left min-w-0 flex-1">
                    <h1 className="font-serif font-extrabold text-sm text-emerald-950 dark:text-amber-400 tracking-tight leading-tight truncate">
                      Gia Phả Tộc {config.clanName}
                    </h1>
                    <p className="text-[10px] text-stone-400 dark:text-stone-500 font-mono tracking-wider uppercase truncate">
                      Tộc trưởng: {config.patriarchName}
                    </p>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setIsSidebarCollapsed(prev => !prev)}
                title={isSidebarCollapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
                aria-label={isSidebarCollapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
                className="p-2 rounded-xl text-stone-500 hover:text-emerald-800 dark:text-stone-400 dark:hover:text-amber-400 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors shrink-0"
              >
                {isSidebarCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={17} />}
              </button>
            </div>

            {/* SIDEBAR BODY */}
            <div className={`flex-1 overflow-y-auto overflow-x-hidden flex flex-col justify-between ${isSidebarCollapsed ? 'p-2.5' : 'p-4'}`}>
              <div className={isSidebarCollapsed ? 'space-y-3' : 'space-y-5'}>
                {/* Huy hiệu thu gọn khi sidebar collapse */}
                {isSidebarCollapsed && (
                  <button
                    type="button"
                    onClick={() => setIsSidebarCollapsed(false)}
                    title={`Gia Phả Tộc ${config.clanName} — Bấm để mở rộng`}
                    className="w-10 h-10 mx-auto rounded-xl bg-emerald-800 dark:bg-emerald-600 flex items-center justify-center text-white font-serif font-black text-base border-2 border-amber-500/40 shadow-sm hover:opacity-90 transition-opacity"
                  >
                    𓇚
                  </button>
                )}

                {/* Lược sử tóm lược của dòng họ (chỉ hiện khi mở rộng) */}
                {!isSidebarCollapsed && (
                  <div className="p-3.5 rounded-xl bg-emerald-900/5 dark:bg-emerald-950/20 border border-emerald-900/10 dark:border-emerald-800/20 text-left">
                    <div className="flex items-center gap-1.5 font-serif font-black text-emerald-950 dark:text-emerald-300 text-xs mb-1">
                      <Sparkles size={12} className="text-amber-500 shrink-0" />
                      <span className="truncate">Từ Đường {config.clanName} tộc</span>
                    </div>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400 font-serif leading-relaxed line-clamp-4">
                      {config.historySummary}
                    </p>
                    <button
                      onClick={() => setActiveTab('settings')}
                      className="mt-1.5 text-[10px] text-emerald-800 dark:text-emerald-400 font-bold hover:underline block text-left"
                    >
                      Xem chi tiết lược sử dòng họ &rarr;
                    </button>
                  </div>
                )}

                {/* Menu điều hướng */}
                <nav className="space-y-1 text-left">
                  {!isSidebarCollapsed && (
                    <span className="block text-[10px] text-stone-400 dark:text-stone-500 font-bold uppercase tracking-wider px-3 mb-2">
                      Trình Quản Hệ Phả
                    </span>
                  )}

                  {navItems.map(item => {
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(item.id);
                          setIsMobileMenuOpen(false);
                        }}
                        title={isSidebarCollapsed ? item.label : undefined}
                        aria-label={item.label}
                        className={`relative flex items-center rounded-xl text-xs font-semibold transition-all ${
                          isSidebarCollapsed
                            ? 'w-11 h-11 mx-auto justify-center'
                            : 'w-full gap-3 px-3 py-2.5'
                        } ${
                          isActive
                            ? 'bg-emerald-800 text-white shadow-sm dark:bg-emerald-700'
                            : 'text-stone-600 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800'
                        }`}
                      >
                        {item.icon}
                        {!isSidebarCollapsed && (
                          <span className="truncate">{item.label}</span>
                        )}
                        {item.badge !== undefined && (
                          <span
                            className={
                              isSidebarCollapsed
                                ? 'absolute -top-1 -right-1 min-w-[16px] h-4 px-1 bg-amber-500 text-stone-900 text-[9px] font-bold rounded-full flex items-center justify-center font-mono'
                                : 'ml-auto bg-amber-500 text-stone-900 text-[9px] font-bold min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center font-mono shrink-0'
                            }
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              </div>
            </div>

            {/* Gốc cội quán */}
            <div
              className={`border-t border-stone-100 dark:border-stone-800 text-[10px] text-stone-400 dark:text-stone-500 shrink-0 ${
                isSidebarCollapsed ? 'p-3 flex justify-center' : 'px-4 py-3 text-left space-y-1'
              }`}
              title={isSidebarCollapsed ? `Gốc tích Tổ Quán: ${config.ancestorOrigin}` : undefined}
            >
              {isSidebarCollapsed ? (
                <MapPin size={15} className="text-stone-400 dark:text-stone-500" />
              ) : (
                <>
                  <div className="flex items-center gap-1 font-bold text-stone-500 dark:text-stone-400">
                    <MapPin size={11} className="shrink-0" />
                    <span className="truncate">Gốc tích Tổ Quán:</span>
                  </div>
                  <p className="line-clamp-2 italic">{config.ancestorOrigin}</p>
                </>
              )}
            </div>

            {/* THANH KÉO GIÃN ĐỘ RỘNG SIDEBAR */}
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Kéo để thay đổi độ rộng sidebar"
              onPointerDown={handleSidebarResizeStart}
              onDoubleClick={() => {
                setIsSidebarCollapsed(false);
                setSidebarWidth(DEFAULT_SIDEBAR_WIDTH);
              }}
              title="Kéo để chỉnh độ rộng thanh bên (nháy đúp để đặt lại mặc định)"
              className="hidden md:flex items-center justify-center absolute top-0 -right-1 bottom-0 w-2.5 cursor-col-resize z-40 group"
            >
              <div
                className={`w-[2px] h-full transition-colors ${
                  isResizingSidebar
                    ? 'bg-emerald-600 dark:bg-amber-400'
                    : 'bg-transparent group-hover:bg-emerald-600/50 dark:group-hover:bg-amber-400/50'
                }`}
              />
            </div>
          </aside>
        )}

        {/* SIDEBAR ĐỊNH HƯỚNG CHO MOBILE (Slide Over) */}
        {isMobileMenuOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex">
            <div className="fixed inset-0 bg-stone-900/60 backdrop-blur-xs" onClick={() => setIsMobileMenuOpen(false)} />
            
            <div className="relative flex flex-col w-64 max-w-xs bg-white dark:bg-stone-900 p-4 space-y-6 md:hidden">
              <div className="flex items-center justify-between border-b pb-3 border-stone-100 dark:border-stone-800">
                <span className="font-serif font-black text-sm text-emerald-950 dark:text-emerald-400">Từ Đường {config.clanName}</span>
                <button onClick={() => setIsMobileMenuOpen(false)} className="p-1 rounded-lg">
                  <X size={18} />
                </button>
              </div>

              <nav className="space-y-1 text-left flex-1">
                <button
                  onClick={() => { setActiveTab('home'); setIsMobileMenuOpen(false); }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all
                    ${activeTab === 'home' ? 'bg-emerald-800 text-white' : 'text-stone-600 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800'}
                  `}
                >
                  <Home size={16} />
                  <span>Trang Chủ</span>
                </button>

                <button
                  onClick={() => { setActiveTab('tree'); setIsMobileMenuOpen(false); }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all
                    ${activeTab === 'tree' ? 'bg-emerald-800 text-white' : 'text-stone-600 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800'}
                  `}
                >
                  <GitBranch size={16} />
                  <span>Cây Gia Phả</span>
                </button>
                
                <button
                  onClick={() => { setActiveTab('list'); setIsMobileMenuOpen(false); }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all
                    ${activeTab === 'list' ? 'bg-emerald-800 text-white' : 'text-stone-600 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800'}
                  `}
                >
                  <Users size={16} />
                  <span>Danh Sách Thành Viên</span>
                </button>

                <button
                  onClick={() => { setActiveTab('events'); setIsMobileMenuOpen(false); }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all
                    ${activeTab === 'events' ? 'bg-emerald-800 text-white' : 'text-stone-600 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800'}
                  `}
                >
                  <Calendar size={16} />
                  <span>Sự Kiện & Ngày Giỗ ({events.length})</span>
                </button>

                <button
                  onClick={() => { setActiveTab('settings'); setIsMobileMenuOpen(false); }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all
                    ${activeTab === 'settings' ? 'bg-emerald-800 text-white' : 'text-stone-600 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800'}
                  `}
                >
                  <Settings size={16} />
                  <span>Thiết Lập Gia Tộc</span>
                </button>
              </nav>

              <button
                onClick={() => {
                  setEditingMember(null);
                  setShortcutParentId(null);
                  setShortcutRelationType(null);
                  setIsFormOpen(true);
                  setIsMobileMenuOpen(false);
                }}
                className="w-full bg-emerald-800 text-white px-3 py-2.5 rounded-xl text-xs font-bold"
              >
                + Khai Phả Mới
              </button>
            </div>
          </div>
        )}

        {/* CỘT PHẢI: MAIN HEADER + KHAY NỘI DUNG CHÍNH */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          {/* MAIN HEADER */}
          {!isPrintMode && (
            <header
              id="main-header"
              className="h-16 sticky top-0 z-30 bg-white/95 dark:bg-stone-900/95 backdrop-blur-md border-b border-stone-200/80 dark:border-stone-800/80 px-4 sm:px-6 flex items-center justify-between gap-3 shrink-0"
            >
              {/* Trái: Mobile brand + menu button / Desktop ngữ cảnh trang hiện tại */}
              <div className="flex items-center gap-3 min-w-0">
                <button
                  onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                  className="p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-600 dark:text-stone-300 md:hidden shrink-0"
                  aria-label="Mở menu điều hướng"
                >
                  <Menu size={20} />
                </button>

                {/* Thương hiệu trên Mobile */}
                <div className="flex items-center gap-2 md:hidden min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-emerald-800 dark:bg-emerald-600 flex items-center justify-center text-white font-serif font-black text-base tracking-wide border-2 border-amber-500/40 shadow-sm shrink-0">
                    𓇚
                  </div>
                  <div className="text-left min-w-0">
                    <h1 className="font-serif font-extrabold text-sm sm:text-base text-emerald-950 dark:text-amber-400 tracking-tight leading-tight truncate">
                      Gia Phả Tộc {config.clanName}
                    </h1>
                    <p className="text-[10px] text-stone-400 dark:text-stone-500 font-mono tracking-wider uppercase truncate">
                      {activeTabMeta.title}
                    </p>
                  </div>
                </div>

                {/* Ngữ cảnh khu vực đang xem trên Desktop */}
                <div className="hidden md:block text-left min-w-0">
                  <h2 className="font-serif font-extrabold text-sm lg:text-base text-emerald-950 dark:text-stone-100 tracking-tight leading-tight truncate">
                    {activeTabMeta.title}
                  </h2>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                    {activeTabMeta.subtitle}
                  </p>
                </div>
              </div>

              {/* Phải: Tìm kiếm nhanh + Theme + Khai Phả Mới */}
              <div className="flex items-center gap-2.5 shrink-0">
                {/* Thanh tìm kiếm nhanh */}
                <div className="hidden md:block relative w-64 lg:w-80">
                  <div className="relative">
                    <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                    <input
                      type="text"
                      placeholder="Tra nhanh thành viên thụy tự..."
                      value={headerSearchQuery}
                      onChange={(e) => {
                        setHeaderSearchQuery(e.target.value);
                        setShowSearchDropdown(true);
                      }}
                      onFocus={() => setShowSearchDropdown(true)}
                      className="w-full pl-9 pr-8 py-1.5 rounded-full border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 text-xs text-stone-800 dark:text-stone-200"
                    />
                    {headerSearchQuery && (
                      <button
                        onClick={() => setHeaderSearchQuery('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 text-xs"
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  {showSearchDropdown && matchedSearchMembers.length > 0 && (
                    <div className="absolute top-11 left-0 right-0 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl shadow-xl z-50 text-left overflow-hidden">
                      <div className="p-2 border-b border-stone-100 dark:border-stone-800 text-[10px] font-bold text-stone-400 uppercase tracking-wider">
                        Tìm thấy {matchedSearchMembers.length} thành viên
                      </div>
                      <ul className="divide-y divide-stone-50 dark:divide-stone-800">
                        {matchedSearchMembers.map(m => (
                          <li key={m.id}>
                            <button
                              onClick={() => handleQuickSearchNavigate(m.id)}
                              className="w-full p-2.5 hover:bg-emerald-500/[0.04] dark:hover:bg-amber-400/[0.02] text-xs flex items-center justify-between text-stone-800 dark:text-stone-200"
                            >
                              <div>
                                <span className="font-semibold block">{m.fullName}</span>
                                {m.templeName && <span className="text-[10px] text-amber-700 italic block">{m.templeName}</span>}
                              </div>
                              <span className="text-[9px] bg-stone-100 dark:bg-stone-800 text-stone-500 px-1.5 py-0.5 rounded">
                                Đời thứ {m.generation}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {showSearchDropdown && headerSearchQuery && (
                    <div className="fixed inset-0 z-40" onClick={() => setShowSearchDropdown(false)} />
                  )}
                </div>

                {/* Quick theme toggle */}
                <button
                  onClick={() => setIsDarkMode(!isDarkMode)}
                  className="p-2 rounded-xl border border-stone-200 dark:border-stone-800 hover:bg-stone-50 dark:hover:bg-stone-800 text-stone-600 dark:text-amber-400 transition-colors shrink-0"
                  title="Đổi giao diện"
                >
                  {isDarkMode ? <Sun size={15} /> : <Moon size={15} />}
                </button>

                <button
                  onClick={() => {
                    setEditingMember(null);
                    setShortcutParentId(null);
                    setShortcutRelationType(null);
                    setIsFormOpen(true);
                  }}
                  className="hidden sm:flex bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white px-3.5 py-2 rounded-xl transition-all text-xs font-semibold items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0"
                >
                  <span>Khai Phả Mới</span>
                </button>
              </div>
            </header>
          )}

          {/* WORKSPACE KHU VỰC CHỨA KHAY NỘI DUNG CHÍNH */}
          <main className={`flex-1 ${isPrintMode ? 'p-0 overflow-visible' : activeTab === 'tree' ? 'p-3 sm:p-4 pb-20 md:pb-4 flex flex-col min-h-0 overflow-hidden' : 'p-4 sm:p-6 overflow-y-auto pb-24 md:pb-6'} relative text-left`}>
          
          {activeTab === 'home' && (
            <HomeTab
              config={config}
              members={members}
              events={events}
              onNavigate={(tab) => setActiveTab(tab)}
              onSelectMember={(id) => handleQuickSearchNavigate(id)}
              onOpenAddModal={() => {
                setEditingMember(null);
                setShortcutParentId(null);
                setShortcutRelationType(null);
                setIsFormOpen(true);
              }}
            />
          )}
          
          {activeTab === 'tree' && (
            <div className={isPrintMode ? "p-0 space-y-0" : "flex-1 flex flex-col min-h-0 space-y-2.5"}>
              {!isPrintMode && (
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 select-none">
                  <div>
                    <h2 className="text-lg sm:text-xl font-serif font-black text-emerald-950 dark:text-emerald-300">
                      Sơ Đồ Phả Hệ Tương Tác
                    </h2>
                    <p className="text-[11px] text-stone-500">
                      Sử dụng chuột trái hoặc ngón tay để kéo, thả, thu nhỏ, phóng to bản đồ phả lục gia đình
                    </p>
                  </div>
                  
                  {selectedMemberId && (
                    <button
                      onClick={() => setSelectedMemberId(null)}
                      className="text-[10px] bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-400 px-2.5 py-1 rounded inline-flex items-center gap-1.5 font-bold border border-amber-500/20"
                    >
                      ✕ Hủy chọn lọc dòng trực hệ
                    </button>
                  )}
                </div>
              )}

              {/* SÂN KHẤU CÂY PHẢ HỆ CHÍNH */}
              <FamilyTreeCanvas
                members={members}
                selectedMemberId={selectedMemberId}
                onSelectMember={(id) => setSelectedMemberId(id)}
                onAddRelative={handleAddRelativeShortcut}
                onEditMember={handleEditMemberClick}
                highlightedLineage={highlightedLineage}
                isPrintMode={isPrintMode}
                onTogglePrintMode={() => setIsPrintMode(!isPrintMode)}
              />
            </div>
          )}

          {activeTab === 'list' && (
            <MemberList
              members={members}
              onSelectMember={(id) => setSelectedMemberId(id)}
              onEditMember={handleEditMemberClick}
              onAddMemberClick={() => {
                setEditingMember(null);
                setShortcutParentId(null);
                setShortcutRelationType(null);
                setIsFormOpen(true);
              }}
              currentSelectedId={selectedMemberId}
            />
          )}

          {activeTab === 'events' && (
            <EventsList
              config={config}
              events={events}
              members={members}
              onSelectMember={(id) => setSelectedMemberId(id)}
              onAddEvent={handleAddEvent}
              onDeleteEvent={handleDeleteEvent}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsTab
              config={config}
              onUpdateConfig={(newConfig) => {
                const validation = validateLegacyDataset({ config: newConfig, members, events });
                if (validation.ok === false) {
                  setStorageWarning(formatLegacyIssues(validation.issues));
                  return;
                }
                if (!repository.save({ config: newConfig, members, events })) {
                  setStorageWarning('Không thể lưu cấu hình mới. Cấu hình hiện tại vẫn được giữ nguyên.');
                  return;
                }
                setConfig(newConfig);
              }}
              members={members}
              events={events}
              onImportData={handleImportData}
              onResetToDefault={handleResetToDefault}
              isDarkMode={isDarkMode}
              onToggleDarkMode={() => setIsDarkMode(!isDarkMode)}
            />
          )}
          </main>
        </div>

        {/* KHAY TRƯỢT CHI TIẾT THÀNH VIÊN (DRAWER CHẠY TRÊN BÌNH DIỆN PHƯƠNG TÂY HOẶC MOBILE DIỆN) */}
        {selectedMemberId && activeSelectedMember && (
          <MemberDrawer
            config={config}
            member={activeSelectedMember}
            allMembers={members}
            onClose={() => setSelectedMemberId(null)}
            onSelectMember={(id) => setSelectedMemberId(id)}
            onAddRelative={handleAddRelativeShortcut}
            onEditMember={handleEditMemberClick}
          />
        )}

        {storageWarning && (
          <div className="fixed bottom-16 md:bottom-4 left-4 right-4 md:left-auto md:right-6 md:max-w-md z-50 bg-amber-50 dark:bg-amber-950/90 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 px-4 py-3 rounded-xl shadow-lg text-xs flex items-start justify-between gap-3">
            <span>{storageWarning}</span>
            <button
              type="button"
              onClick={() => setStorageWarning(null)}
              className="text-amber-700 dark:text-amber-300 font-bold hover:opacity-75 shrink-0"
            >
              ✕
            </button>
          </div>
        )}

      </div>

      {/* THANH ĐIỀU HƯỚNG CHO MOBILE CỰC ĐẸP (BOTTOM NAV BAR) */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-stone-900/95 backdrop-blur-md border-t border-stone-200 dark:border-stone-800 flex justify-around p-2 md:hidden">
        <button
          onClick={() => setActiveTab('home')}
          className={`flex flex-col items-center p-1.5 text-[10px] font-bold ${activeTab === 'home' ? 'text-emerald-700 dark:text-emerald-400' : 'text-stone-400'}`}
        >
          <Home size={16} />
          <span>Trang chủ</span>
        </button>

        <button
          onClick={() => setActiveTab('tree')}
          className={`flex flex-col items-center p-1.5 text-[10px] font-bold ${activeTab === 'tree' ? 'text-emerald-700 dark:text-emerald-400' : 'text-stone-400'}`}
        >
          <GitBranch size={16} />
          <span>Sơ đồ</span>
        </button>

        <button
          onClick={() => setActiveTab('list')}
          className={`flex flex-col items-center p-1.5 text-[10px] font-bold ${activeTab === 'list' ? 'text-emerald-700 dark:text-emerald-400' : 'text-stone-400'}`}
        >
          <Users size={16} />
          <span>Thành viên</span>
        </button>

        <button
          onClick={() => setActiveTab('events')}
          className={`flex flex-col items-center p-1.5 text-[10px] font-bold ${activeTab === 'events' ? 'text-emerald-700 dark:text-emerald-400' : 'text-stone-400'}`}
        >
          <Calendar size={16} />
          <span>Ngày giỗ</span>
        </button>

        <button
          onClick={() => setActiveTab('settings')}
          className={`flex flex-col items-center p-1.5 text-[10px] font-bold ${activeTab === 'settings' ? 'text-emerald-700 dark:text-emerald-400' : 'text-stone-400'}`}
        >
          <Settings size={16} />
          <span>Thiết lập</span>
        </button>
      </nav>

      {/* MODAL BIỂU MẪU NHẬP LIỆU GIA CƯ (ADD OR EDIT DIALOG) */}
      {isFormOpen && (
        <MemberFormModal
          config={config}
          member={editingMember}
          allMembers={members}
          onClose={() => {
            setIsFormOpen(false);
            setEditingMember(null);
            setShortcutParentId(null);
            setShortcutRelationType(null);
          }}
          onSave={handleSaveMember}
          defaultParentId={shortcutParentId}
          defaultRelationType={shortcutRelationType}
        />
      )}

    </div>
  );
}
