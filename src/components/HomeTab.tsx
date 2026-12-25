import React, { useMemo } from 'react';
import { FamilyMember, FamilyEvent, ClanConfig } from '../types';
import { motion } from 'motion/react';
import { 
  GitBranch, 
  Users, 
  Calendar, 
  Settings, 
  Sparkles, 
  Award, 
  Heart, 
  MapPin, 
  BookOpen, 
  UserCheck, 
  ArrowRight,
  TrendingUp,
  ShieldAlert,
  Compass
} from 'lucide-react';

interface HomeTabProps {
  config: ClanConfig;
  members: FamilyMember[];
  events: FamilyEvent[];
  onNavigate: (tab: 'tree' | 'list' | 'events' | 'settings') => void;
  onSelectMember: (id: string) => void;
  onOpenAddModal: () => void;
}

export default function HomeTab({ 
  config, 
  members, 
  events, 
  onNavigate, 
  onSelectMember,
  onOpenAddModal 
}: HomeTabProps) {

  // Tính toán số liệu thống kê
  const stats = useMemo(() => {
    const total = members.length;
    const living = members.filter(m => !m.isDeceased).length;
    const deceased = members.filter(m => m.isDeceased).length;
    
    const males = members.filter(m => m.gender === 'Nam').length;
    const females = members.filter(m => m.gender === 'Nữ').length;
    
    // Tìm số đời thực tế và khoảng đời (ví dụ: Đời 18 - 24)
    const uniqueGenerations = new Set(members.map(m => m.generation)).size;
    const minGen = members.length > 0 ? Math.min(...members.map(m => m.generation)) : 0;
    const maxGen = members.length > 0 ? Math.max(...members.map(m => m.generation)) : 0;
    
    // Danh sách các chi nhánh
    const branches = Array.from(new Set(members.map(m => m.branch).filter(Boolean)));
    
    // Thành viên cao tuổi nhất còn sống (hoặc thế hệ thứ cao nhất còn sống)
    const oldestLiving = members
      .filter(m => !m.isDeceased && m.birthDate)
      .sort((a, b) => {
        const yearA = parseInt(a.birthDate?.slice(0, 4) || '9999');
        const yearB = parseInt(b.birthDate?.slice(0, 4) || '9999');
        return yearA - yearB;
      })[0];

    return {
      total,
      living,
      deceased,
      males,
      females,
      generations: uniqueGenerations,
      minGen,
      maxGen,
      branchCount: branches.length,
      oldestLiving
    };
  }, [members]);

  // Sắp xếp các sự kiện / ngày giỗ theo trình tự tháng âm lịch để hiện các ngày giỗ gần cận
  const upcomingEvents = useMemo(() => {
    // Sắp xếp sự kiện theo tháng âm lịch tăng dần, sau đó là ngày âm lịch
    return [...events].sort((a, b) => {
      if (a.lunarMonth !== b.lunarMonth) {
        return a.lunarMonth - b.lunarMonth;
      }
      return a.lunarDay - b.lunarDay;
    }).slice(0, 3); // Lấy tối đa 3 sự kiện
  }, [events]);

  // Các câu răn dạy gia quy cổ xưa
  const traditionalSayings = [
    {
      title: "Mộc hữu bản, thủy hữu nguyên",
      content: "Cây có gốc mới nở ngành xanh lá, nước có nguồn mới bể cả sông sâu. Người có tổ tông mới có cháu con hiền hậu.",
      author: "Gia huấn cổ"
    },
    {
      title: "Hiếu nghĩa vi tiên",
      content: "Đạo làm người lấy chữ hiếu, chữ nghĩa làm đầu. Phụng dưỡng cha mẹ khi sinh thời, hương khói phụng thờ khi tiên tổ đã khuất bóng.",
      author: "Tộc quy truyền ngôn"
    },
    {
      title: "Khuyến học khuyến tài",
      content: "Đời trước siêng gieo hạt thiện lành, đời sau hăng say học hỏi nghiên cứu khoa học cứu người, giữ vững cốt cách dòng họ hiếu học.",
      author: "Quách Hữu tông huấn"
    }
  ];

  const cardVariants = {
    hidden: { opacity: 0, y: 15 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.4 } }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  return (
    <motion.div 
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      className="space-y-8 pb-10"
    >
      {/* 1. HERO BANNER TRANG TRỌNG GIA TỘC */}
      <motion.div 
        variants={cardVariants}
        className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-900 via-emerald-950 to-stone-900 text-white p-6 sm:p-8 border border-emerald-800 shadow-xl"
      >
        <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl -ml-40 -mb-40 pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-4 max-w-2xl text-left">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-semibold tracking-wide">
              <Sparkles size={13} className="animate-pulse" />
              <span>Từ Đường Tông Bản</span>
            </div>
            
            <h1 className="font-serif font-black text-2xl sm:text-3xl lg:text-4xl text-amber-100 tracking-tight leading-tight">
              Kính Chào Quý Con Cháu Tộc {config.clanName}
            </h1>
            
            <p className="text-sm sm:text-base text-stone-200 font-serif leading-relaxed italic">
              "{config.historySummary}"
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-y-2 gap-x-4 text-xs text-stone-300 font-medium">
              <span className="flex items-center gap-1">
                <MapPin size={14} className="text-amber-500" />
                <span>Khởi tổ tự: <strong>{config.ancestorOrigin.split(',')[0]}</strong></span>
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-700 hidden sm:inline" />
              <span className="flex items-center gap-1">
                <Award size={14} className="text-amber-500" />
                <span>Trưởng tộc đương nhiệm: <strong>{config.patriarchName}</strong></span>
              </span>
            </div>
          </div>

          <div className="flex flex-row md:flex-col gap-3 justify-start items-center shrink-0">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-amber-500/10 border-2 border-amber-500/30 flex items-center justify-center text-amber-400 text-2xl sm:text-3xl shadow-lg">
              𓇚
            </div>
            <div className="text-left md:text-center">
              <span className="block text-[10px] text-stone-400 font-bold uppercase tracking-widest">GIA ĐƯỜNG</span>
              <span className="text-xs font-serif text-amber-200">{config.hallOfFameTitle.replace('Từ Đường Dòng Họ ', '')}</span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* 2. BẢNG VÀNG THỐNG KÊ TỘC MÔN (GRID) */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-widest text-stone-400 dark:text-stone-500 text-left">
          Khảo Lục Thống Kê Phả Hệ
        </h3>
        
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Tổng nhân khẩu */}
          <motion.div 
            variants={cardVariants}
            className="bg-white dark:bg-stone-900 p-4 rounded-xl border border-stone-200/60 dark:border-stone-800/80 shadow-xs flex items-center gap-4 text-left"
          >
            <div className="p-3 rounded-lg bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-400">
              <Users size={20} />
            </div>
            <div>
              <span className="text-[10px] font-bold text-stone-400 dark:text-stone-500 block uppercase">Tổng nhân khẩu</span>
              <span className="text-2xl font-black font-serif text-emerald-950 dark:text-emerald-400">{stats.total}</span>
              <span className="text-[9px] text-stone-400 block font-medium">thành viên phả hệ</span>
            </div>
          </motion.div>

          {/* Thế hệ phả lục */}
          <motion.div 
            variants={cardVariants}
            className="bg-white dark:bg-stone-900 p-4 rounded-xl border border-stone-200/60 dark:border-stone-800/80 shadow-xs flex items-center gap-4 text-left"
          >
            <div className="p-3 rounded-lg bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400">
              <GitBranch size={20} />
            </div>
            <div>
              <span className="text-[10px] font-bold text-stone-400 dark:text-stone-500 block uppercase">Thế hệ dòng họ</span>
              <span className="text-2xl font-black font-serif text-amber-800 dark:text-amber-400">{stats.generations}</span>
              <span className="text-[9px] text-stone-400 block font-medium">
                {stats.minGen > 0 ? `từ đời ${stats.minGen} đến đời ${stats.maxGen}` : 'đời kết nối liên tục'}
              </span>
            </div>
          </motion.div>

          {/* Âm trạch phượng hoàng */}
          <motion.div 
            variants={cardVariants}
            className="bg-white dark:bg-stone-900 p-4 rounded-xl border border-stone-200/60 dark:border-stone-800/80 shadow-xs flex items-center gap-4 text-left"
          >
            <div className="p-3 rounded-lg bg-stone-105 dark:bg-stone-800/50 text-stone-600 dark:text-stone-400">
              <Award size={20} />
            </div>
            <div>
              <span className="text-[10px] font-bold text-stone-400 dark:text-stone-500 block uppercase">Hành trạng (Đã khuất)</span>
              <span className="text-2xl font-black font-serif text-stone-800 dark:text-stone-300">{stats.deceased}</span>
              <span className="text-[9px] text-stone-400 block font-medium">tiên tổ tổ quán hương hỏa</span>
            </div>
          </motion.div>

          {/* Hậu duệ hưng thịnh */}
          <motion.div 
            variants={cardVariants}
            className="bg-white dark:bg-stone-900 p-4 rounded-xl border border-stone-200/60 dark:border-stone-800/80 shadow-xs flex items-center gap-4 text-left"
          >
            <div className="p-3 rounded-lg bg-blue-100 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400">
              <UserCheck size={20} />
            </div>
            <div>
              <span className="text-[10px] font-bold text-stone-400 dark:text-stone-500 block uppercase">Hậu duệ (Còn sống)</span>
              <span className="text-2xl font-black font-serif text-blue-900 dark:text-blue-400">{stats.living}</span>
              <span className="text-[9px] text-stone-400 block font-medium">con cháu muôn phương</span>
            </div>
          </motion.div>

        </div>
      </div>

      {/* 3. GRID 2 CỘT: SỰ KIỆN SẮP TỚI & GIA PHONG TRUYỀN NỐI */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* CỘT TRÁI (7 PHẦN): SỰ KIỆN & NGÀY GIỖ CHẠP CẬN KỀ */}
        <motion.div 
          variants={cardVariants}
          className="lg:col-span-7 bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200/60 dark:border-stone-800/80 shadow-sm flex flex-col justify-between"
        >
          <div className="space-y-4 text-left">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar size={18} className="text-amber-500" />
                <h4 className="font-serif font-black text-stone-900 dark:text-stone-100 text-base">
                  Sự Kiện & Ngày Giỗ Trọng Đại Sắp Tới
                </h4>
              </div>
              <button 
                onClick={() => onNavigate('events')}
                className="text-xs text-emerald-800 dark:text-emerald-400 hover:underline flex items-center gap-1 font-bold"
              >
                <span>Xem tất cả</span>
                <ArrowRight size={12} />
              </button>
            </div>

            {upcomingEvents.length === 0 ? (
              <div className="py-8 text-center text-stone-400 text-xs">
                Chưa lập sự kiện chạp tế hay ngày giỗ nào.
              </div>
            ) : (
              <div className="space-y-3.5">
                {upcomingEvents.map((ev, idx) => {
                  // Tìm thành viên liên quan nếu có
                  const relatedMember = members.find(m => m.id === ev.memberId);
                  
                  return (
                    <div 
                      key={ev.id}
                      className="group p-3.5 rounded-xl bg-stone-50 dark:bg-stone-950 border border-stone-100 dark:border-stone-850 hover:border-emerald-700/20 dark:hover:border-amber-500/20 transition-all flex items-start gap-3.5"
                    >
                      <div className="flex flex-col items-center justify-center w-12 h-12 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-300 font-mono text-center shrink-0 border border-emerald-900/10">
                        <span className="text-[9px] uppercase font-bold text-emerald-800 dark:text-emerald-400">Tháng</span>
                        <span className="text-base font-black leading-none">{ev.lunarMonth}</span>
                      </div>
                      
                      <div className="flex-1 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <h5 className="font-serif font-extrabold text-stone-850 dark:text-stone-200 text-xs sm:text-sm group-hover:text-emerald-900 dark:group-hover:text-amber-300 transition-colors">
                            {ev.title}
                          </h5>
                          <span className="text-[9px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-800 dark:text-amber-400 font-bold border border-amber-500/20 shrink-0">
                            Mùng {ev.lunarDay} Âm lịch
                          </span>
                        </div>
                        
                        <p className="text-[11px] text-stone-500 leading-relaxed">
                          {ev.description}
                        </p>

                        <div className="pt-1.5 flex flex-wrap gap-x-3 gap-y-1 items-center text-[10px] text-stone-400 font-medium">
                          {ev.location && (
                            <span className="flex items-center gap-1">
                              <MapPin size={11} className="text-stone-400 dark:text-stone-500" />
                              <span>{ev.location}</span>
                            </span>
                          )}
                          {relatedMember && (
                            <button
                              onClick={() => onSelectMember(relatedMember.id)}
                              className="text-emerald-800 dark:text-emerald-400 hover:underline font-bold inline-flex items-center gap-0.5"
                            >
                              <Heart size={10} />
                              <span>Bái vọng: {relatedMember.fullName}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-4 mt-4 border-t border-stone-100 dark:border-stone-850 flex flex-col sm:flex-row items-center justify-between gap-3 text-left">
            <p className="text-[10px] text-stone-400 font-medium leading-relaxed">
              * Ngày tổ chức có thể thay đổi tùy thuộc vào thống nhất của Tộc trưởng đương thời và trưởng các chi họ.
            </p>
            <button 
              onClick={() => onNavigate('events')}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-500/[0.06] hover:bg-emerald-500/[0.1] text-emerald-800 dark:text-emerald-400 text-xs font-semibold shrink-0"
            >
              + Thiết Lập Chạp Tổ
            </button>
          </div>
        </motion.div>

        {/* CỘT PHẢI (5 PHẦN): GIA PHONG / GIA HUẤN TIÊN TỔ */}
        <motion.div 
          variants={cardVariants}
          className="lg:col-span-5 bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200/60 dark:border-stone-800/80 shadow-sm flex flex-col justify-between"
        >
          <div className="space-y-4 text-left">
            <div className="flex items-center gap-2">
              <BookOpen size={18} className="text-amber-500" />
              <h4 className="font-serif font-black text-stone-900 dark:text-stone-100 text-base">
                Gia Phong & Tổ Huấn Tông Tộc
              </h4>
            </div>

            <div className="space-y-4">
              {traditionalSayings.map((s, idx) => (
                <div 
                  key={idx} 
                  className="p-3.5 rounded-xl bg-amber-500/[0.02] dark:bg-amber-400/[0.01] border border-amber-500/10 dark:border-amber-500/5 space-y-1.5"
                >
                  <h5 className="font-serif font-black text-amber-900 dark:text-amber-300 text-xs">
                    {idx + 1}. {s.title}
                  </h5>
                  <p className="text-[11px] text-stone-600 dark:text-stone-400 leading-relaxed font-serif italic">
                    "{s.content}"
                  </p>
                  <span className="block text-[9px] text-stone-400 font-bold uppercase tracking-wider text-right">
                    — {s.author}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-stone-100 dark:border-stone-850">
            <div className="flex items-center gap-2 text-stone-500 text-[11px] font-semibold text-left">
              <Compass size={12} className="text-amber-500 shrink-0" />
              <span>Cẩm nang gia quy: Truyền thụ tinh hoa, khắc ghi sử sách.</span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* 4. PHÍM TẮT ĐIỀU HƯỚNG NHANH (BENTO-STYLE QUICK SHORTCUTS) */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-widest text-stone-400 dark:text-stone-500 text-left">
          Đường dẫn Tốc hành Hệ phả
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          
          <button
            onClick={() => onNavigate('tree')}
            className="p-4 rounded-xl bg-white dark:bg-stone-900 border border-stone-200/60 dark:border-stone-800/80 shadow-xs hover:border-emerald-700/20 dark:hover:border-amber-500/20 hover:shadow-md transition-all text-left space-y-2 group"
          >
            <div className="p-2.5 rounded-lg bg-emerald-500/10 text-emerald-800 dark:text-emerald-400 w-10 h-10 flex items-center justify-center">
              <GitBranch size={16} />
            </div>
            <div>
              <h5 className="font-bold text-xs text-stone-800 dark:text-stone-200 group-hover:text-emerald-800 dark:group-hover:text-emerald-400">
                Bản đồ Gia Phả
              </h5>
              <p className="text-[10px] text-stone-400">Truy khảo sơ đồ chi nhánh tương tác.</p>
            </div>
          </button>

          <button
            onClick={() => onNavigate('list')}
            className="p-4 rounded-xl bg-white dark:bg-stone-900 border border-stone-200/60 dark:border-stone-800/80 shadow-xs hover:border-emerald-700/20 dark:hover:border-amber-500/20 hover:shadow-md transition-all text-left space-y-2 group"
          >
            <div className="p-2.5 rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-400 w-10 h-10 flex items-center justify-center">
              <Users size={16} />
            </div>
            <div>
              <h5 className="font-bold text-xs text-stone-800 dark:text-stone-200 group-hover:text-amber-700 dark:group-hover:text-amber-400">
                Thành Viên Tộc
              </h5>
              <p className="text-[10px] text-stone-400">Tra cứu danh sách nhân khẩu toàn diện.</p>
            </div>
          </button>

          <button
            onClick={onOpenAddModal}
            className="p-4 rounded-xl bg-white dark:bg-stone-900 border border-stone-200/60 dark:border-stone-800/80 shadow-xs hover:border-emerald-700/20 dark:hover:border-amber-500/20 hover:shadow-md transition-all text-left space-y-2 group"
          >
            <div className="p-2.5 rounded-lg bg-blue-500/10 text-blue-800 dark:text-blue-400 w-10 h-10 flex items-center justify-center">
              <Sparkles size={16} />
            </div>
            <div>
              <h5 className="font-bold text-xs text-stone-800 dark:text-stone-200 group-hover:text-blue-800 dark:group-hover:text-blue-400">
                Khai Phả Mới
              </h5>
              <p className="text-[10px] text-stone-400">Thêm người con, người cháu vào sơ đồ.</p>
            </div>
          </button>

          <button
            onClick={() => onNavigate('settings')}
            className="p-4 rounded-xl bg-white dark:bg-stone-900 border border-stone-200/60 dark:border-stone-800/80 shadow-xs hover:border-emerald-700/20 dark:hover:border-amber-500/20 hover:shadow-md transition-all text-left space-y-2 group"
          >
            <div className="p-2.5 rounded-lg bg-purple-500/10 text-purple-800 dark:text-purple-400 w-10 h-10 flex items-center justify-center">
              <Settings size={16} />
            </div>
            <div>
              <h5 className="font-bold text-xs text-stone-800 dark:text-stone-200 group-hover:text-purple-800 dark:group-hover:text-purple-400">
                Đường dẫn Cài đặt
              </h5>
              <p className="text-[10px] text-stone-400">Cấu hình sử ký gia tộc, sao lưu.</p>
            </div>
          </button>

        </div>
      </div>

    </motion.div>
  );
}
