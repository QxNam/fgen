/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { FamilyMember } from '../types';
import { getZodiacSign } from '../utils/lunar';
import { isSafeImageUrl } from '../utils/image';
import {
  getChildTypeLabel,
  getMarriageStatusLabel,
  getResolvedSpouses,
  ResolvedSpouse
} from '../utils/family';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Scan,
  Focus,
  User,
  Heart,
  ChevronDown,
  ChevronRight,
  Plus,
  Edit3,
  Sparkles,
  Info,
  Eye,
  Printer,
  X,
  Image as ImageIcon
} from 'lucide-react';

function MemberNodeAvatar({
  src,
  alt,
  initials,
  badgeClassName
}: {
  src?: string;
  alt: string;
  initials: string;
  badgeClassName: string;
}) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (src && isSafeImageUrl(src) && !hasError) {
    return (
      <div className={`w-9 h-9 rounded-full overflow-hidden shrink-0 select-none border border-stone-200 dark:border-stone-700 ${badgeClassName}`}>
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs shrink-0 select-none ${badgeClassName}`}>
      {initials}
    </div>
  );
}

interface FamilyTreeCanvasProps {
  members: FamilyMember[];
  selectedMemberId: string | null;
  onSelectMember: (id: string) => void;
  onAddRelative: (member: FamilyMember, relation: 'child' | 'spouse') => void;
  onEditMember: (member: FamilyMember) => void;
  highlightedLineage: Set<string>;
  isPrintMode?: boolean;
  onTogglePrintMode?: () => void;
}

interface Connection {
  id: string;
  path: string;
  isHighlighted: boolean;
  isMarriage: boolean;
  isDashed?: boolean;
}

interface CardAnchor {
  x: number;
  y: number;
  w: number;
  h: number;
  centerX: number;
  centerY: number;
}

export default function FamilyTreeCanvas({
  members,
  selectedMemberId,
  onSelectMember,
  onAddRelative,
  onEditMember,
  highlightedLineage,
  isPrintMode = false,
  onTogglePrintMode
}: FamilyTreeCanvasProps) {
  const [scale, setScale] = useState<number>(0.8);
  const [isCompact, setIsCompact] = useState<boolean>(false);
  const [orientation, setOrientation] = useState<'vertical' | 'horizontal'>('vertical');
  const [position, setPosition] = useState<{ x: number; y: number }>({ x: 24, y: 24 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isAnimatingView, setIsAnimatingView] = useState<boolean>(false);
  const [connections, setConnections] = useState<Connection[]>([]);
  const [svgSize, setSvgSize] = useState<{ width: number; height: number }>({ width: 2400, height: 1400 });
  const [showLegend, setShowLegend] = useState<boolean>(false);
  const [printScale, setPrintScale] = useState<number>(1);

  const dragStart = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const canvasRef = useRef<HTMLDivElement>(null);
  const treeRef = useRef<HTMLDivElement>(null);
  const lastTouchDistance = useRef<number | null>(null);
  const hasInitializedView = useRef<boolean>(false);
  const scaleRef = useRef<number>(scale);
  scaleRef.current = scale;

  // Danh sách các đời và Thủy Tổ mặc định
  const availableGenerations = useMemo(
    () => Array.from(new Set(members.map(m => m.generation))).sort((a, b) => a - b),
    [members]
  );
  const minGeneration = availableGenerations[0] ?? 1;
  const [startGeneration, setStartGeneration] = useState<number>(minGeneration);
  const [selectedRootId, setSelectedRootId] = useState<string>('all');

  useEffect(() => {
    if (availableGenerations.length > 0 && !availableGenerations.includes(startGeneration)) {
      setStartGeneration(minGeneration);
      setSelectedRootId('all');
    }
  }, [availableGenerations, startGeneration, minGeneration]);

  const rootMember =
    members.find(m => m.generation === minGeneration && m.fatherId === null && m.gender === 'Nam') ||
    members.find(m => m.generation === minGeneration && m.fatherId === null) ||
    members.find(m => m.fatherId === null && m.motherId === null && m.gender === 'Nam') ||
    members[0];

  // Hàm phụ trợ cấu trúc phả hệ (hỗ trợ nhiều đời vợ/chồng, con riêng, con nuôi)
  const sortChildrenByBirth = useCallback((list: FamilyMember[]) => {
    return [...list].sort((a, b) => (a.birthDate || '').localeCompare(b.birthDate || ''));
  }, []);

  const getSpousesOf = useCallback(
    (member: FamilyMember): ResolvedSpouse[] => {
      return getResolvedSpouses(member, members);
    },
    [members]
  );

  const getSpouseOf = useCallback(
    (member: FamilyMember): FamilyMember | null => {
      return getSpousesOf(member)[0]?.member || null;
    },
    [getSpousesOf]
  );

  const getFamilyUnitChildren = useCallback(
    (member: FamilyMember, spouses: ResolvedSpouse[]): FamilyMember[] => {
      const seen = new Set<string>([member.id, ...spouses.map(s => s.member.id)]);
      const spouseIds = new Set(spouses.map(s => s.member.id));
      const result: FamilyMember[] = [];

      // 1. Con riêng hoặc con nuôi chỉ gắn với `member` (không gắn với các phối ngẫu đang hiển thị)
      const soloMemberChildren = sortChildrenByBirth(
        members.filter(m => {
          if (seen.has(m.id)) return false;
          const isChildOfMember = m.fatherId === member.id || m.motherId === member.id;
          if (!isChildOfMember) return false;
          const otherId = m.fatherId === member.id ? m.motherId : m.fatherId;
          return !otherId || !spouseIds.has(otherId);
        })
      );
      soloMemberChildren.forEach(c => {
        seen.add(c.id);
        result.push(c);
      });

      // 2. Con chung với từng đời vợ/chồng & con riêng của từng người vợ/chồng theo thứ tự
      spouses.forEach(({ member: sp }) => {
        const sharedChildren = sortChildrenByBirth(
          members.filter(m => {
            if (seen.has(m.id)) return false;
            return (
              (m.fatherId === member.id && m.motherId === sp.id) ||
              (m.motherId === member.id && m.fatherId === sp.id)
            );
          })
        );
        sharedChildren.forEach(c => {
          seen.add(c.id);
          result.push(c);
        });

        const spouseStepChildren = sortChildrenByBirth(
          members.filter(m => {
            if (seen.has(m.id)) return false;
            const isChildOfSp = m.fatherId === sp.id || m.motherId === sp.id;
            if (!isChildOfSp) return false;
            return m.fatherId !== member.id && m.motherId !== member.id;
          })
        );
        spouseStepChildren.forEach(c => {
          seen.add(c.id);
          result.push(c);
        });
      });

      return result;
    },
    [members, sortChildrenByBirth]
  );

  // Các đầu nhánh chính thuộc đời đang chọn (tránh trùng lặp các cặp vợ chồng cùng đời)
  const isPrimaryOverSpouse = useCallback((member: FamilyMember, spouse: FamilyMember): boolean => {
    const memberHasParents = Boolean(member.fatherId || member.motherId);
    const spouseHasParents = Boolean(spouse.fatherId || spouse.motherId);
    if (memberHasParents !== spouseHasParents) return memberHasParents;
    if (member.gender !== spouse.gender) return member.gender === 'Nam';
    return member.id < spouse.id;
  }, []);

  const primaryMembersAtGen = useMemo(() => {
    return members.filter(m => {
      if (m.generation !== startGeneration) return false;
      const spouses = getSpousesOf(m);
      for (const { member: sp } of spouses) {
        if (sp.generation === m.generation && !isPrimaryOverSpouse(m, sp)) {
          return false;
        }
      }
      return true;
    });
  }, [members, startGeneration, getSpousesOf, isPrimaryOverSpouse]);

  const displayedRoots = useMemo(() => {
    if (selectedRootId !== 'all') {
      const picked = primaryMembersAtGen.find(m => m.id === selectedRootId);
      if (picked) return [picked];
    }
    if (primaryMembersAtGen.length > 0) return primaryMembersAtGen;
    return rootMember ? [rootMember] : [];
  }, [primaryMembersAtGen, selectedRootId, rootMember]);

  const visibleMemberIds = useMemo(() => {
    const ids = new Set<string>();
    const visit = (m: FamilyMember) => {
      if (ids.has(m.id)) return;
      ids.add(m.id);
      const displayedSpouses = getSpousesOf(m).filter(s => !ids.has(s.member.id));
      displayedSpouses.forEach(s => ids.add(s.member.id));
      const children = getFamilyUnitChildren(m, displayedSpouses);
      children.forEach(visit);
    };
    displayedRoots.forEach(visit);
    return ids;
  }, [displayedRoots, getSpousesOf, getFamilyUnitChildren]);

  // Đo tọa độ chính xác trong không gian chưa scale của treeRef (bất biến với pan/zoom)
  const getCardAnchor = useCallback((memberId: string): CardAnchor | null => {
    const cardEl = document.getElementById(`member-node-${memberId}`);
    const treeEl = treeRef.current;
    if (!cardEl || !treeEl) return null;

    let x = 0;
    let y = 0;
    let curr: HTMLElement | null = cardEl;

    while (curr && curr !== treeEl) {
      x += curr.offsetLeft;
      y += curr.offsetTop;
      curr = curr.offsetParent as HTMLElement | null;
    }

    if (curr === treeEl) {
      const w = cardEl.offsetWidth;
      const h = cardEl.offsetHeight;
      return {
        x,
        y,
        w,
        h,
        centerX: x + w / 2,
        centerY: y + h / 2
      };
    }

    // Fallback nếu offsetParent không dẫn trực tiếp tới treeEl
    const cardRect = cardEl.getBoundingClientRect();
    const treeRect = treeEl.getBoundingClientRect();
    const fallbackScale = isPrintMode ? printScale : scale;
    const fx = (cardRect.left - treeRect.left) / fallbackScale;
    const fy = (cardRect.top - treeRect.top) / fallbackScale;
    const fw = cardRect.width / fallbackScale;
    const fh = cardRect.height / fallbackScale;

    return {
      x: fx,
      y: fy,
      w: fw,
      h: fh,
      centerX: fx + fw / 2,
      centerY: fy + fh / 2
    };
  }, [isPrintMode, printScale, scale]);

  // Tính toán các đường nối SVG theo đúng cây đang dựng (hỗ trợ nhiều đời vợ/chồng, con nuôi, con riêng)
  const calculateConnections = useCallback(() => {
    const treeEl = treeRef.current;
    if (!treeEl) return;

    const newConnections: Connection[] = [];
    const visited = new Set<string>();

    const walk = (member: FamilyMember) => {
      if (visited.has(member.id)) return;
      visited.add(member.id);

      const displayedSpouses = getSpousesOf(member).filter(s => !visited.has(s.member.id));
      displayedSpouses.forEach(s => visited.add(s.member.id));

      const children = getFamilyUnitChildren(member, displayedSpouses).filter(
        c => !visited.has(c.id)
      );

      const memberAnchor = getCardAnchor(member.id);
      if (!memberAnchor) return;

      const isMemberHighlighted = highlightedLineage.has(member.id);
      const spouseAnchors = displayedSpouses.map(s => ({
        resolved: s,
        anchor: getCardAnchor(s.member.id)
      }));

      // 1. Vẽ liên kết hôn nhân cho từng người phối ngẫu
      let firstBridge: {
        parentX: number;
        parentY: number;
        coupleBottomY: number;
        coupleRightX: number;
      } | null = null;

      spouseAnchors.forEach(({ resolved, anchor: spAnchor }, idx) => {
        if (!spAnchor) return;
        const isSpouseHighlighted = highlightedLineage.has(resolved.member.id);
        const isMarriageHighlighted = isMemberHighlighted || isSpouseHighlighted;
        const isDivorced = resolved.relation.status === 'divorced';

        if (idx === 0) {
          if (orientation === 'vertical') {
            const leftCard = memberAnchor.centerX <= spAnchor.centerX ? memberAnchor : spAnchor;
            const rightCard = memberAnchor.centerX <= spAnchor.centerX ? spAnchor : memberAnchor;
            const bridgeY = (leftCard.centerY + rightCard.centerY) / 2;

            newConnections.push({
              id: `marriage-${member.id}-${resolved.member.id}`,
              path: `M ${leftCard.x + leftCard.w} ${bridgeY} L ${rightCard.x} ${bridgeY}`,
              isHighlighted: isMarriageHighlighted,
              isMarriage: true,
              isDashed: isDivorced
            });

            firstBridge = {
              parentX: (leftCard.x + leftCard.w + rightCard.x) / 2,
              parentY: bridgeY,
              coupleBottomY: Math.max(leftCard.y + leftCard.h, rightCard.y + rightCard.h),
              coupleRightX: Math.max(leftCard.x + leftCard.w, rightCard.x + rightCard.w)
            };
          } else {
            const topCard = memberAnchor.centerY <= spAnchor.centerY ? memberAnchor : spAnchor;
            const bottomCard = memberAnchor.centerY <= spAnchor.centerY ? spAnchor : memberAnchor;
            const bridgeX = (topCard.centerX + bottomCard.centerX) / 2;

            newConnections.push({
              id: `marriage-${member.id}-${resolved.member.id}`,
              path: `M ${bridgeX} ${topCard.y + topCard.h} L ${bridgeX} ${bottomCard.y}`,
              isHighlighted: isMarriageHighlighted,
              isMarriage: true,
              isDashed: isDivorced
            });

            firstBridge = {
              parentX: bridgeX,
              parentY: (topCard.y + topCard.h + bottomCard.y) / 2,
              coupleBottomY: Math.max(topCard.y + topCard.h, bottomCard.y + bottomCard.h),
              coupleRightX: Math.max(topCard.x + topCard.w, bottomCard.x + bottomCard.w)
            };
          }
        } else {
          // Đời thứ 2 trở đi: vẽ đường vòng cung phía trên (cây dọc) hoặc bên trái (cây ngang) để không đè qua thẻ vợ/chồng 1
          if (orientation === 'vertical') {
            const arcY = Math.min(memberAnchor.y, spAnchor.y) - 8 - (idx - 1) * 8;
            newConnections.push({
              id: `marriage-${member.id}-${resolved.member.id}`,
              path: `M ${memberAnchor.centerX} ${memberAnchor.y} L ${memberAnchor.centerX} ${arcY} L ${spAnchor.centerX} ${arcY} L ${spAnchor.centerX} ${spAnchor.y}`,
              isHighlighted: isMarriageHighlighted,
              isMarriage: true,
              isDashed: isDivorced
            });
          } else {
            const arcX = Math.min(memberAnchor.x, spAnchor.x) - 8 - (idx - 1) * 8;
            newConnections.push({
              id: `marriage-${member.id}-${resolved.member.id}`,
              path: `M ${memberAnchor.x} ${memberAnchor.centerY} L ${arcX} ${memberAnchor.centerY} L ${arcX} ${spAnchor.centerY} L ${spAnchor.x} ${spAnchor.centerY}`,
              isHighlighted: isMarriageHighlighted,
              isMarriage: true,
              isDashed: isDivorced
            });
          }
        }
      });

      const rowBottomY = Math.max(
        memberAnchor.y + memberAnchor.h,
        ...spouseAnchors.map(s => (s.anchor ? s.anchor.y + s.anchor.h : 0))
      );
      const colRightX = Math.max(
        memberAnchor.x + memberAnchor.w,
        ...spouseAnchors.map(s => (s.anchor ? s.anchor.x + s.anchor.w : 0))
      );

      // 2. Vẽ liên kết tới các con (đúng nguồn cha/mẹ và nét đứt cho con nuôi/con riêng)
      children.forEach(child => {
        const childAnchor = getCardAnchor(child.id);
        if (!childAnchor) return;

        const secondarySpouseMatch = spouseAnchors.find(
          (s, idx) =>
            idx >= 1 &&
            s.anchor &&
            (child.fatherId === s.resolved.member.id || child.motherId === s.resolved.member.id)
        );
        const firstSpouseEntry = spouseAnchors[0];
        const hasFirstSpouseAsParent = Boolean(
          firstSpouseEntry?.anchor &&
            (child.fatherId === firstSpouseEntry.resolved.member.id ||
              child.motherId === firstSpouseEntry.resolved.member.id)
        );
        const hasMemberAsParent = child.fatherId === member.id || child.motherId === member.id;

        let startX = orientation === 'vertical' ? memberAnchor.centerX : memberAnchor.x + memberAnchor.w;
        let startY = orientation === 'vertical' ? memberAnchor.y + memberAnchor.h : memberAnchor.centerY;
        let useTrunkStep = false;
        let matchingParentHighlighted = isMemberHighlighted;

        if (secondarySpouseMatch?.anchor) {
          startX =
            orientation === 'vertical'
              ? secondarySpouseMatch.anchor.centerX
              : secondarySpouseMatch.anchor.x + secondarySpouseMatch.anchor.w;
          startY =
            orientation === 'vertical'
              ? secondarySpouseMatch.anchor.y + secondarySpouseMatch.anchor.h
              : secondarySpouseMatch.anchor.centerY;
          useTrunkStep = true;
          matchingParentHighlighted =
            (hasMemberAsParent && isMemberHighlighted) ||
            highlightedLineage.has(secondarySpouseMatch.resolved.member.id);
        } else if (hasFirstSpouseAsParent && hasMemberAsParent && firstBridge) {
          startX = firstBridge.parentX;
          startY = firstBridge.parentY;
          useTrunkStep = true;
          matchingParentHighlighted =
            isMemberHighlighted ||
            Boolean(firstSpouseEntry && highlightedLineage.has(firstSpouseEntry.resolved.member.id));
        } else if (hasFirstSpouseAsParent && !hasMemberAsParent && firstSpouseEntry?.anchor) {
          startX =
            orientation === 'vertical'
              ? firstSpouseEntry.anchor.centerX
              : firstSpouseEntry.anchor.x + firstSpouseEntry.anchor.w;
          startY =
            orientation === 'vertical'
              ? firstSpouseEntry.anchor.y + firstSpouseEntry.anchor.h
              : firstSpouseEntry.anchor.centerY;
          useTrunkStep = true;
          matchingParentHighlighted = highlightedLineage.has(firstSpouseEntry.resolved.member.id);
        }

        const isChildHighlighted = highlightedLineage.has(child.id);
        const isLineHighlighted = matchingParentHighlighted && isChildHighlighted;
        const isAdoptedOrStep = child.childType === 'adopted' || child.childType === 'step';

        let pathStr = '';
        if (orientation === 'vertical') {
          const childX = childAnchor.centerX;
          const childY = childAnchor.y;

          if (useTrunkStep) {
            const trunkY = rowBottomY + 14;
            const midY = trunkY + (childY - trunkY) * 0.55;
            pathStr = `M ${startX} ${startY} L ${startX} ${trunkY} C ${startX} ${midY}, ${childX} ${midY}, ${childX} ${childY}`;
          } else {
            const midY = startY + (childY - startY) * 0.55;
            pathStr = `M ${startX} ${startY} C ${startX} ${midY}, ${childX} ${midY}, ${childX} ${childY}`;
          }
        } else {
          const childX = childAnchor.x;
          const childY = childAnchor.centerY;

          if (useTrunkStep) {
            const trunkX = colRightX + 14;
            const midX = trunkX + (childX - trunkX) * 0.55;
            pathStr = `M ${startX} ${startY} L ${trunkX} ${startY} C ${midX} ${startY}, ${midX} ${childY}, ${childX} ${childY}`;
          } else {
            const midX = startX + (childX - startX) * 0.55;
            pathStr = `M ${startX} ${startY} C ${midX} ${startY}, ${midX} ${childY}, ${childX} ${childY}`;
          }
        }

        newConnections.push({
          id: `line-${member.id}-${child.id}`,
          path: pathStr,
          isHighlighted: isLineHighlighted,
          isMarriage: false,
          isDashed: isAdoptedOrStep
        });
      });

      children.forEach(walk);
    };

    displayedRoots.forEach(walk);

    setSvgSize({
      width: Math.max(treeEl.scrollWidth + 120, 400),
      height: Math.max(treeEl.scrollHeight + 120, 400)
    });
    setConnections(newConnections);
  }, [
    displayedRoots,
    orientation,
    highlightedLineage,
    getSpousesOf,
    getFamilyUnitChildren,
    getCardAnchor
  ]);

  // Đồng bộ kết nối SVG bằng ResizeObserver và requestAnimationFrame
  useEffect(() => {
    const treeEl = treeRef.current;
    if (!treeEl) return;

    const rafId = requestAnimationFrame(() => {
      calculateConnections();
    });
    const timer = setTimeout(() => {
      calculateConnections();
    }, 180);

    const observer = new ResizeObserver(() => {
      requestAnimationFrame(() => calculateConnections());
    });
    observer.observe(treeEl);

    window.addEventListener('resize', calculateConnections);
    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timer);
      observer.disconnect();
      window.removeEventListener('resize', calculateConnections);
    };
  }, [calculateConnections, isCompact, isPrintMode, orientation, selectedMemberId, startGeneration, selectedRootId]);

  // Đưa gốc tổ đang chọn vào vị trí thoáng ở đầu khung nhìn
  const focusRootTop = useCallback((targetScale = 0.85) => {
    const canvasEl = canvasRef.current;
    const treeEl = treeRef.current;
    if (!canvasEl || !treeEl) return;

    canvasEl.scrollTop = 0;
    canvasEl.scrollLeft = 0;

    const canvasWidth = canvasEl.clientWidth;
    const canvasHeight = canvasEl.clientHeight;
    let targetX = (canvasWidth - treeEl.scrollWidth * targetScale) / 2;
    let targetY = 24;

    const activeRoot = displayedRoots[0] || rootMember;
    if (activeRoot && displayedRoots.length <= 1) {
      const rootAnchor = getCardAnchor(activeRoot.id);
      const spouse = getSpouseOf(activeRoot);
      const spouseAnchor = spouse ? getCardAnchor(spouse.id) : null;

      if (rootAnchor) {
        const focusCenterX = spouseAnchor
          ? (rootAnchor.centerX + spouseAnchor.centerX) / 2
          : rootAnchor.centerX;
        const focusCenterY = spouseAnchor
          ? (rootAnchor.centerY + spouseAnchor.centerY) / 2
          : rootAnchor.centerY;

        if (orientation === 'vertical') {
          targetX = canvasWidth / 2 - focusCenterX * targetScale;
          targetY = 28 - rootAnchor.y * targetScale;
        } else {
          targetX = 28 - rootAnchor.x * targetScale;
          targetY = Math.max(24, canvasHeight / 2 - focusCenterY * targetScale);
        }
      }
    }

    setIsAnimatingView(true);
    setScale(targetScale);
    setPosition({ x: targetX, y: targetY });
    setTimeout(() => setIsAnimatingView(false), 380);
  }, [displayedRoots, rootMember, getCardAnchor, getSpouseOf, orientation]);

  // Thu gọn toàn bộ cây gia phả vào vừa khung màn hình (hiển thị trọn vẹn mọi thẻ)
  const fitToViewport = useCallback(() => {
    const canvasEl = canvasRef.current;
    const treeEl = treeRef.current;
    if (!canvasEl || !treeEl) return;

    canvasEl.scrollTop = 0;
    canvasEl.scrollLeft = 0;

    const canvasW = canvasEl.clientWidth;
    const canvasH = canvasEl.clientHeight;
    const treeW = Math.max(treeEl.scrollWidth, 1);
    const treeH = Math.max(treeEl.scrollHeight, 1);

    const padding = 24;
    const availW = Math.max(canvasW - padding * 2, 160);
    const availH = Math.max(canvasH - padding * 2, 160);

    const nextScale = Math.min(Math.max(Math.min(availW / treeW, availH / treeH), 0.18), 1.0);
    const nextX = (canvasW - treeW * nextScale) / 2;
    const nextY = padding + Math.max(0, (availH - treeH * nextScale) / 2);

    setIsAnimatingView(true);
    setScale(nextScale);
    setPosition({ x: nextX, y: nextY });
    setTimeout(() => setIsAnimatingView(false), 380);
  }, []);

  // Tự động phóng to vừa tầm nhìn và căn giữa vào các thẻ đối tượng đang xem
  const handleFocusView = useCallback(() => {
    const canvasEl = canvasRef.current;
    if (!canvasEl) return;

    canvasEl.scrollTop = 0;
    canvasEl.scrollLeft = 0;

    const canvasW = canvasEl.clientWidth;
    const canvasH = canvasEl.clientHeight;
    const minReadableScale = isCompact ? 0.95 : 0.88;
    const maxFocusScale = 1.05;

    const targetAnchors: CardAnchor[] = [];
    const isSelectedVisible = Boolean(selectedMemberId && visibleMemberIds.has(selectedMemberId));

    if (isSelectedVisible && selectedMemberId) {
      const mainAnchor = getCardAnchor(selectedMemberId);
      if (mainAnchor) targetAnchors.push(mainAnchor);
      const selectedMember = members.find(m => m.id === selectedMemberId);
      const spouse = selectedMember ? getSpouseOf(selectedMember) : null;
      if (spouse && visibleMemberIds.has(spouse.id)) {
        const spAnchor = getCardAnchor(spouse.id);
        if (spAnchor) targetAnchors.push(spAnchor);
      }
    } else {
      const primaryRoot = displayedRoots[0] || rootMember;
      if (displayedRoots.length > 1) {
        displayedRoots.forEach(r => {
          const a = getCardAnchor(r.id);
          if (a) targetAnchors.push(a);
          const sp = getSpouseOf(r);
          if (sp) {
            const spa = getCardAnchor(sp.id);
            if (spa) targetAnchors.push(spa);
          }
        });
      } else if (primaryRoot) {
        const ra = getCardAnchor(primaryRoot.id);
        if (ra) targetAnchors.push(ra);
        const spouses = getSpousesOf(primaryRoot);
        spouses.forEach(s => {
          const spa = getCardAnchor(s.member.id);
          if (spa) targetAnchors.push(spa);
        });
        const children = getFamilyUnitChildren(primaryRoot, spouses);
        children.slice(0, 3).forEach(child => {
          const ca = getCardAnchor(child.id);
          if (ca) targetAnchors.push(ca);
        });
      }
    }

    if (targetAnchors.length === 0) {
      focusRootTop(0.9);
      return;
    }

    const minX = Math.min(...targetAnchors.map(a => a.x));
    const minY = Math.min(...targetAnchors.map(a => a.y));
    const maxX = Math.max(...targetAnchors.map(a => a.x + a.w));
    const maxY = Math.max(...targetAnchors.map(a => a.y + a.h));

    const boxW = Math.max(maxX - minX, 1);
    const boxH = Math.max(maxY - minY, 1);

    const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 640;
    const reservedRight = isDesktop && isSelectedVisible ? Math.min(430, canvasW * 0.4) : 0;
    const availW = Math.max(canvasW - reservedRight - 64, 180);
    const availH = Math.max(canvasH - 64, 180);

    const fitBoxScale = Math.min(availW / boxW, availH / boxH);
    let nextScale = Math.min(Math.max(fitBoxScale, minReadableScale), maxFocusScale);

    // Nếu nhóm thẻ quá rộng ở mức đọc tối thiểu, ưu tiên zoom rõ vào thẻ đầu tiên/đang chọn
    let focusCenterX = (minX + maxX) / 2;
    let focusCenterY = (minY + maxY) / 2;
    if (fitBoxScale < minReadableScale) {
      nextScale = 0.92;
      const firstAnchor = targetAnchors[0];
      focusCenterX = firstAnchor.centerX;
      focusCenterY = firstAnchor.centerY;
    }

    const viewportCenterX = (canvasW - reservedRight) / 2;
    const viewportCenterY = canvasH / 2;

    setIsAnimatingView(true);
    setScale(nextScale);
    setPosition({
      x: viewportCenterX - focusCenterX * nextScale,
      y: viewportCenterY - focusCenterY * nextScale
    });
    setTimeout(() => setIsAnimatingView(false), 380);
  }, [
    isCompact,
    selectedMemberId,
    visibleMemberIds,
    members,
    displayedRoots,
    rootMember,
    getCardAnchor,
    getSpouseOf,
    getSpousesOf,
    getFamilyUnitChildren,
    focusRootTop
  ]);

  // Tự động co vừa trang A4 khi ở Chế độ in
  useEffect(() => {
    if (!isPrintMode) {
      setPrintScale(1);
      return;
    }
    const updatePrintScale = () => {
      const treeEl = treeRef.current;
      if (!treeEl) return;
      // Bề ngang hữu dụng A4 ngang (~1040px)
      const targetPrintWidth = 1020;
      const naturalWidth = treeEl.scrollWidth;
      if (naturalWidth > targetPrintWidth) {
        setPrintScale(Math.max(targetPrintWidth / naturalWidth, 0.32));
      } else {
        setPrintScale(1);
      }
    };
    const raf = requestAnimationFrame(updatePrintScale);
    const timer = setTimeout(updatePrintScale, 150);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, [isPrintMode, members, orientation, isCompact]);

  // Đưa thành viên được chọn vào vùng nhìn rõ ràng (tránh bị Drawer che trên desktop)
  const centerOnMember = useCallback((id: string) => {
    const canvasEl = canvasRef.current;
    const anchor = getCardAnchor(id);
    if (!canvasEl || !anchor) return;

    canvasEl.scrollTop = 0;
    canvasEl.scrollLeft = 0;

    const canvasW = canvasEl.clientWidth;
    const canvasH = canvasEl.clientHeight;
    const targetScale = Math.max(scaleRef.current, 0.85);

    const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 640;
    const visibleCenterX = isDesktop
      ? Math.max(160, (canvasW - Math.min(430, canvasW * 0.4)) / 2)
      : canvasW / 2;
    const visibleCenterY = canvasH * 0.45;

    setIsAnimatingView(true);
    setScale(targetScale);
    setPosition({
      x: visibleCenterX - anchor.centerX * targetScale,
      y: visibleCenterY - anchor.centerY * targetScale
    });
    setTimeout(() => setIsAnimatingView(false), 400);
  }, [getCardAnchor]);

  // Xử lý kéo thả chuột (Panning)
  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button') || (e.target as HTMLElement).closest('.member-card')) {
      return;
    }
    setIsDragging(true);
    dragStart.current = { x: e.clientX - position.x, y: e.clientY - position.y };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPosition({
      x: e.clientX - dragStart.current.x,
      y: e.clientY - dragStart.current.y
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Zoom mượt mà theo vị trí con trỏ chuột trên canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || isPrintMode) return;

    const handleWheelRaw = (e: WheelEvent) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const pointerX = e.clientX - rect.left;
      const pointerY = e.clientY - rect.top;
      const delta = e.deltaY < 0 ? 1.08 : 0.92;

      setScale(prevScale => {
        const nextScale = Math.min(Math.max(prevScale * delta, 0.18), 2.2);
        const ratio = nextScale / prevScale;
        setPosition(prevPos => ({
          x: pointerX - (pointerX - prevPos.x) * ratio,
          y: pointerY - (pointerY - prevPos.y) * ratio
        }));
        return nextScale;
      });
    };

    canvas.addEventListener('wheel', handleWheelRaw, { passive: false });
    return () => canvas.removeEventListener('wheel', handleWheelRaw);
  }, [isPrintMode]);

  const getTouchDistance = (touches: React.TouchList) => {
    if (touches.length < 2) return 0;
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.sqrt(dx * dx + dy * dy);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if ((e.target as HTMLElement).closest('button') || (e.target as HTMLElement).closest('.member-card')) {
      return;
    }
    if (e.touches.length === 1) {
      setIsDragging(true);
      const touch = e.touches[0];
      dragStart.current = { x: touch.clientX - position.x, y: touch.clientY - position.y };
      lastTouchDistance.current = null;
    } else if (e.touches.length === 2) {
      setIsDragging(false);
      lastTouchDistance.current = getTouchDistance(e.touches);
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 1 && isDragging) {
      const touch = e.touches[0];
      setPosition({
        x: touch.clientX - dragStart.current.x,
        y: touch.clientY - dragStart.current.y
      });
    } else if (e.touches.length === 2 && lastTouchDistance.current !== null) {
      const dist = getTouchDistance(e.touches);
      const delta = dist - lastTouchDistance.current;
      setScale(prev => Math.min(Math.max(prev * (1 + delta * 0.005), 0.2), 2.2));
      lastTouchDistance.current = dist;
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (e.touches.length < 2) {
      lastTouchDistance.current = null;
    }
    if (e.touches.length === 0) {
      setIsDragging(false);
    }
  };

  // Nút thu phóng nhanh (giữ tâm màn hình ổn định)
  const zoomAroundCenter = (nextScaleClamped: number) => {
    const canvasEl = canvasRef.current;
    if (!canvasEl) {
      setScale(nextScaleClamped);
      return;
    }
    const cx = canvasEl.clientWidth / 2;
    const cy = canvasEl.clientHeight / 2;
    const ratio = nextScaleClamped / scale;
    setPosition(prev => ({
      x: cx - (cx - prev.x) * ratio,
      y: cy - (cy - prev.y) * ratio
    }));
    setScale(nextScaleClamped);
  };

  const handleZoomIn = () => zoomAroundCenter(Math.min(scale + 0.14, 2.2));
  const handleZoomOut = () => zoomAroundCenter(Math.max(scale - 0.14, 0.18));
  const handleZoomReset = () => focusRootTop(0.85);

  // Tự động mở rộng gốc tổ nếu người dùng chọn/tìm một thành viên ở đời cao hơn hoặc nhánh khác
  useEffect(() => {
    if (!selectedMemberId || isPrintMode) return;
    if (!visibleMemberIds.has(selectedMemberId)) {
      setStartGeneration(minGeneration);
      setSelectedRootId('all');
      return;
    }
    const timer = setTimeout(() => {
      centerOnMember(selectedMemberId);
    }, 70);
    return () => clearTimeout(timer);
  }, [selectedMemberId, isPrintMode, visibleMemberIds, minGeneration, centerOnMember]);

  // Định vị vừa toàn bộ cây khi mở sơ đồ lần đầu để không thẻ nào bị cắt khuất
  useEffect(() => {
    if (isPrintMode || !rootMember) return;
    const timer = setTimeout(() => {
      if (!hasInitializedView.current) {
        hasInitializedView.current = true;
        fitToViewport();
      }
    }, 100);
    return () => clearTimeout(timer);
  }, [members, isPrintMode, rootMember, fitToViewport]);

  // Căn lại khung nhìn khi đổi hướng cây, chế độ rút gọn, hoặc bộ lọc gốc tổ
  const prevLayoutRef = useRef<{
    orientation: 'vertical' | 'horizontal';
    isCompact: boolean;
    startGeneration: number;
    selectedRootId: string;
  }>({
    orientation,
    isCompact,
    startGeneration,
    selectedRootId
  });
  useEffect(() => {
    if (
      prevLayoutRef.current.orientation === orientation &&
      prevLayoutRef.current.isCompact === isCompact &&
      prevLayoutRef.current.startGeneration === startGeneration &&
      prevLayoutRef.current.selectedRootId === selectedRootId
    ) {
      return;
    }
    const filterChanged =
      prevLayoutRef.current.startGeneration !== startGeneration ||
      prevLayoutRef.current.selectedRootId !== selectedRootId;
    prevLayoutRef.current = { orientation, isCompact, startGeneration, selectedRootId };
    if (isPrintMode || !hasInitializedView.current) return;

    const timer = setTimeout(() => {
      if (filterChanged && (!selectedMemberId || !visibleMemberIds.has(selectedMemberId))) {
        fitToViewport();
      } else if (selectedMemberId && visibleMemberIds.has(selectedMemberId)) {
        centerOnMember(selectedMemberId);
      } else {
        fitToViewport();
      }
    }, 90);
    return () => clearTimeout(timer);
  }, [
    orientation,
    isCompact,
    startGeneration,
    selectedRootId,
    isPrintMode,
    selectedMemberId,
    visibleMemberIds,
    centerOnMember,
    fitToViewport
  ]);

  // Hàm dựng chi tiết Thẻ Thành Viên
  const renderMemberNode = (member: FamilyMember, isHighlighted: boolean) => {
    const isSelected = selectedMemberId === member.id;
    const zodiac = member.birthDate ? getZodiacSign(new Date(member.birthDate).getFullYear()) : null;
    const birthYear = member.birthDate ? new Date(member.birthDate).getFullYear() : 'S.N';
    const deathYear = member.isDeceased
      ? member.deathDate
        ? new Date(member.deathDate).getFullYear()
        : 'Mất'
      : null;

    const initials = member.firstName ? member.firstName.slice(0, 2).toUpperCase() : '??';

    let themeBg = '';
    let themeBorder = '';
    let themeText = '';
    let themeBadge = '';

    if (isPrintMode) {
      themeBg = 'bg-white';
      themeBorder = 'border-stone-400';
      themeText = 'text-stone-900';
      themeBadge = 'bg-stone-100 text-stone-700 border border-stone-300';
    } else if (member.isDeceased) {
      themeBg = 'bg-stone-100 dark:bg-stone-900';
      themeBorder = 'border-stone-300 dark:border-stone-700 hover:border-stone-400 dark:hover:border-stone-600';
      themeText = 'text-stone-800 dark:text-stone-200';
      themeBadge = 'bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-300 border border-stone-300 dark:border-stone-700';
    } else if (member.gender === 'Nam') {
      themeBg = 'bg-white dark:bg-stone-900';
      themeBorder = 'border-emerald-200 dark:border-emerald-800 hover:border-emerald-500 dark:hover:border-emerald-500';
      themeText = 'text-stone-900 dark:text-stone-100';
      themeBadge = 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800';
    } else {
      themeBg = 'bg-white dark:bg-stone-900';
      themeBorder = 'border-amber-200 dark:border-amber-800 hover:border-amber-500 dark:hover:border-amber-500';
      themeText = 'text-stone-900 dark:text-stone-100';
      themeBadge = 'bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-200 dark:border-amber-800';
    }

    const selectionEffect = isPrintMode
      ? 'shadow-none'
      : isSelected
        ? 'z-40 ring-4 ring-emerald-500/25 dark:ring-amber-400/25 border-emerald-600 dark:border-amber-400 shadow-xl shadow-emerald-950/15 dark:shadow-black/50'
        : isHighlighted
          ? 'z-30 ring-2 ring-amber-500/30 border-amber-500 dark:border-amber-400 shadow-lg shadow-amber-950/10'
          : 'z-20 shadow-sm hover:shadow-md hover:-translate-y-0.5';

    if (isCompact) {
      return (
        <div
          id={`member-node-${member.id}`}
          onClick={() => !isPrintMode && onSelectMember(member.id)}
          className={`member-card w-[122px] sm:w-[136px] rounded-xl border px-2.5 py-2 relative shrink-0 text-center select-none min-h-[60px] flex flex-col justify-center transition-all duration-200 overflow-visible
            ${themeBg} ${themeBorder} ${themeText} ${!isPrintMode ? 'cursor-pointer' : ''} ${selectionEffect}
          `}
        >
          <div className="w-full min-w-0">
            <div className="flex items-center justify-center gap-1 text-[8px] font-bold text-stone-500 dark:text-stone-400 tracking-wider uppercase flex-wrap">
              <span>Đời {member.generation}</span>
              {member.isDeceased && <span title="Đã tạ thế">· 🪔</span>}
              {member.childType === 'adopted' && (
                <span className="text-sky-700 dark:text-sky-400" title={member.relationNote || 'Con nuôi'}>
                  · Nuôi
                </span>
              )}
              {member.childType === 'step' && (
                <span className="text-violet-700 dark:text-violet-400" title={member.relationNote || 'Con riêng'}>
                  · Riêng
                </span>
              )}
            </div>
            <h4
              className="font-serif font-bold text-[11px] sm:text-xs leading-snug break-words whitespace-normal mt-0.5 text-stone-900 dark:text-stone-100"
              title={member.fullName}
            >
              {member.fullName}
            </h4>
          </div>

          {!isPrintMode && isSelected && (
            <div className="flex items-center justify-center gap-1.5 mt-1.5 border-t border-stone-200 dark:border-stone-800 pt-1">
              <button
                onClick={e => {
                  e.stopPropagation();
                  onEditMember(member);
                }}
                className="p-1 rounded hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-600 dark:text-stone-300 transition-colors"
                title="Sửa thông tin"
              >
                <Edit3 size={10} />
              </button>
              <button
                onClick={e => {
                  e.stopPropagation();
                  onAddRelative(member, 'child');
                }}
                className="p-1 rounded hover:bg-emerald-50 dark:hover:bg-emerald-950 text-emerald-700 dark:text-emerald-400 transition-colors"
                title="Thêm con"
              >
                <Plus size={10} />
              </button>
            </div>
          )}
        </div>
      );
    }

    const totalMemberSpouses = getSpousesOf(member).length;

    return (
      <div
        id={`member-node-${member.id}`}
        onClick={() => !isPrintMode && onSelectMember(member.id)}
        className={`member-card w-[168px] sm:w-[188px] rounded-2xl border p-3 relative shrink-0 select-none transition-all duration-200 overflow-visible
          ${themeBg} ${themeBorder} ${themeText} ${!isPrintMode ? 'cursor-pointer' : ''} ${selectionEffect}
        `}
      >
        {/* Hàng thông tin đời & trạng thái trong luồng tự nhiên (không đè chữ) */}
        <div className="flex items-center justify-between gap-1.5 mb-2">
          <span className="text-[9px] font-bold text-stone-500 dark:text-stone-400 tracking-wider uppercase whitespace-nowrap">
            Đời thứ {member.generation}
          </span>
          <div className="flex items-center gap-1 shrink-0">
            {member.childType && member.childType !== 'biological' && (
              <span
                className={`text-[9px] px-1.5 py-0.5 rounded font-semibold whitespace-nowrap ${
                  member.childType === 'adopted'
                    ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800'
                    : 'bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 border border-violet-200/70 dark:border-violet-800'
                }`}
                title={member.relationNote || getChildTypeLabel(member.childType)}
              >
                {getChildTypeLabel(member.childType)}
              </span>
            )}
            {member.isDeceased && (
              <span className="text-[9px] font-semibold text-stone-600 dark:text-stone-400 whitespace-nowrap">
                🪔 Kỵ nhật
              </span>
            )}
          </div>
        </div>

        {/* Avatar & Tên đầy đủ */}
        <div className="flex gap-2.5 items-start">
          <MemberNodeAvatar
            src={member.avatar}
            alt={member.fullName}
            initials={initials}
            badgeClassName={themeBadge}
          />

          <div className="flex-1 min-w-0 flex flex-col text-left">
            <h4
              className="font-serif font-bold text-[12.5px] sm:text-[13.5px] break-words whitespace-normal leading-snug text-stone-900 dark:text-stone-100"
              title={member.fullName}
            >
              {member.fullName}
            </h4>

            {member.templeName && (
              <p
                className="text-[10px] text-amber-700 dark:text-amber-400 italic break-words whitespace-normal mt-0.5 leading-snug"
                title={member.templeName}
              >
                {member.templeName}
              </p>
            )}
          </div>
        </div>

        {/* Niên kỷ & Con giáp */}
        <div className="mt-3 pt-2 border-t border-stone-200/80 dark:border-stone-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 text-[10px] font-mono font-medium text-stone-500 dark:text-stone-400 tabular-nums">
            <span>{birthYear}</span>
            <span>-</span>
            <span className={member.isDeceased ? 'text-red-600 dark:text-red-400 font-semibold' : ''}>
              {member.isDeceased ? deathYear || 'Tạ thế' : 'Nay'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {totalMemberSpouses > 1 && (
              <span
                className="inline-flex items-center gap-0.5 text-[9px] font-semibold text-rose-700 dark:text-rose-400"
                title={`${totalMemberSpouses} đời ${member.gender === 'Nam' ? 'vợ' : 'chồng'}`}
              >
                <Heart size={9} className="fill-rose-500/30" />
                <span>{totalMemberSpouses}</span>
              </span>
            )}
            {member.photos && member.photos.length > 0 && (
              <span
                className="inline-flex items-center gap-0.5 text-[10px] font-mono text-stone-500 dark:text-stone-400"
                title={`${member.photos.length} hình ảnh tư liệu`}
              >
                <ImageIcon size={10} />
                <span>{member.photos.length}</span>
              </span>
            )}
            {zodiac && !member.isDeceased && (
              <span className="text-xs shrink-0 cursor-help" title={`Tuổi Giáp Tộc: ${zodiac.name}`}>
                {zodiac.icon}
              </span>
            )}
          </div>
        </div>

        {/* Chi nhánh */}
        <div
          className="text-[9px] font-semibold text-stone-500 dark:text-stone-400 mt-1 break-words whitespace-normal text-left leading-snug"
          title={member.branch}
        >
          {member.branch}
        </div>

        {/* Nút thao tác nhanh khi đang chọn */}
        {!isPrintMode && isSelected && (
          <div className="flex items-center justify-end gap-1.5 mt-2.5 pt-2 border-t border-stone-200/80 dark:border-stone-800">
            <button
              onClick={e => {
                e.stopPropagation();
                onEditMember(member);
              }}
              className="px-2 py-1 rounded-md bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 text-[10px] font-medium inline-flex items-center gap-1 transition-colors"
              title="Sửa thông tin"
            >
              <Edit3 size={10} />
              <span>Sửa</span>
            </button>

            <button
              onClick={e => {
                e.stopPropagation();
                onAddRelative(member, 'child');
              }}
              className="px-2 py-1 rounded-md bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950 dark:hover:bg-emerald-900 text-emerald-800 dark:text-emerald-300 text-[10px] font-medium inline-flex items-center gap-1 transition-colors"
              title="Thêm con"
            >
              <Plus size={10} />
              <span>Thêm con</span>
            </button>
          </div>
        )}
      </div>
    );
  };

  const renderMarriageHeart = (
    resolved: ResolvedSpouse,
    idx: number,
    totalSpouses: number,
    isAnyHighlightedInNode: boolean
  ) => {
    const isDivorced = resolved.relation.status === 'divorced';
    const badgeTitle = [
      resolved.relation.label || (totalSpouses > 1 ? `Đời ${idx + 1}` : 'Phu thê'),
      getMarriageStatusLabel(resolved.relation.status)
    ].join(' · ');

    return (
      <div className="flex flex-col items-center justify-center relative select-none z-10 shrink-0 gap-0.5">
        <div
          className={`relative w-6 h-6 rounded-full flex items-center justify-center border shadow-xs transition-colors ${
            isPrintMode
              ? 'bg-white border-rose-300 text-red-600'
              : isDivorced
                ? 'bg-stone-100 dark:bg-stone-800 border-stone-300 dark:border-stone-700 text-stone-500'
                : isAnyHighlightedInNode
                  ? 'bg-rose-100 dark:bg-rose-950 border-rose-400 text-red-600 ring-2 ring-rose-400/35 shadow-sm shadow-rose-500/30'
                  : 'bg-rose-50 dark:bg-rose-950/70 border-rose-200 dark:border-rose-800/80 text-red-500 shadow-sm shadow-rose-500/15'
          }`}
          title={badgeTitle}
        >
          <Heart
            size={isCompact ? 10 : 12}
            className={
              isPrintMode
                ? 'fill-red-500 text-red-600'
                : isDivorced
                  ? 'text-stone-400'
                  : 'fill-red-500 text-red-600 dark:fill-rose-500 dark:text-rose-400 animate-heart-sparkle'
            }
          />
          {!isPrintMode && !isDivorced && (
            <>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-1 -right-0.5 text-[8px] leading-none text-amber-400 animate-sparkle-twinkle"
              >
                ✦
              </span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-0.5 -left-1 text-[7px] leading-none text-rose-400 animate-sparkle-twinkle"
                style={{ animationDelay: '0.9s' }}
              >
                ✦
              </span>
            </>
          )}
        </div>
        {(totalSpouses > 1 || resolved.relation.label) && (
          <span className="text-[8px] font-bold px-1 rounded bg-white/90 dark:bg-stone-900/90 border border-rose-200/80 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 whitespace-nowrap leading-tight">
            {resolved.relation.label || `Đời ${idx + 1}`}
          </span>
        )}
      </div>
    );
  };

  // Đệ quy dựng cấu trúc phả hệ (hỗ trợ nhiều đời vợ/chồng, con nuôi, con riêng)
  const renderTreeRecursively = (
    member: FamilyMember,
    visitedRenderIds: Set<string>
  ): React.ReactNode => {
    if (visitedRenderIds.has(member.id)) return null;
    visitedRenderIds.add(member.id);

    const displayedSpouses = getSpousesOf(member).filter(s => !visitedRenderIds.has(s.member.id));
    displayedSpouses.forEach(s => visitedRenderIds.add(s.member.id));

    const children = getFamilyUnitChildren(member, displayedSpouses).filter(
      c => !visitedRenderIds.has(c.id)
    );

    const isMemberHighlighted = highlightedLineage.has(member.id);
    const hasMultiSpouses = displayedSpouses.length > 1;
    const multiSpouseTopPad = hasMultiSpouses ? `${14 + (displayedSpouses.length - 1) * 8}px` : undefined;

    if (orientation === 'vertical') {
      return (
        <div key={member.id} className="flex flex-col items-center relative shrink-0">
          {/* Cá nhân hoặc nhóm nhiều đời vợ/chồng */}
          <div
            className={`flex items-center ${isCompact ? 'gap-3 sm:gap-4' : 'gap-3 sm:gap-5'} relative`}
            style={multiSpouseTopPad ? { paddingTop: multiSpouseTopPad } : undefined}
          >
            {renderMemberNode(member, isMemberHighlighted)}

            {displayedSpouses.map((spEntry, idx) => {
              const isSpouseHighlighted = highlightedLineage.has(spEntry.member.id);
              const isPairHighlighted = isMemberHighlighted || isSpouseHighlighted;
              return (
                <React.Fragment key={spEntry.member.id}>
                  {renderMarriageHeart(spEntry, idx, displayedSpouses.length, isPairHighlighted)}
                  {renderMemberNode(spEntry.member, isSpouseHighlighted)}
                </React.Fragment>
              );
            })}
          </div>

          {/* Nhánh con xếp ngang bên dưới */}
          {children.length > 0 && (
            <div className={`flex ${isCompact ? 'gap-3 sm:gap-5 pt-9' : 'gap-4 sm:gap-6 pt-12'} justify-center relative`}>
              {children.map(child => renderTreeRecursively(child, visitedRenderIds))}
            </div>
          )}
        </div>
      );
    }

    // SƠ ĐỒ NGANG (Thế hệ từ trái sang phải, nhánh con xếp dọc)
    return (
      <div key={member.id} className="flex flex-row items-center relative shrink-0">
        <div
          className={`flex flex-col items-center ${isCompact ? 'gap-3' : 'gap-4'} relative`}
          style={multiSpouseTopPad ? { paddingLeft: multiSpouseTopPad } : undefined}
        >
          {renderMemberNode(member, isMemberHighlighted)}

          {displayedSpouses.map((spEntry, idx) => {
            const isSpouseHighlighted = highlightedLineage.has(spEntry.member.id);
            const isPairHighlighted = isMemberHighlighted || isSpouseHighlighted;
            return (
              <React.Fragment key={spEntry.member.id}>
                {renderMarriageHeart(spEntry, idx, displayedSpouses.length, isPairHighlighted)}
                {renderMemberNode(spEntry.member, isSpouseHighlighted)}
              </React.Fragment>
            );
          })}
        </div>

        {children.length > 0 && (
          <div className={`flex flex-col ${isCompact ? 'gap-4 pl-9' : 'gap-5 pl-12'} justify-center relative`}>
            {children.map(child => renderTreeRecursively(child, visitedRenderIds))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className={`relative w-full ${
        isPrintMode
          ? 'h-auto bg-white border-0 shadow-none overflow-visible'
          : 'flex-1 min-h-[420px] bg-[#faf8f5] dark:bg-stone-950 border border-stone-200 dark:border-stone-800 rounded-2xl overflow-hidden shadow-inner'
      } flex flex-col`}
    >
      {/* Thanh công cụ gắn cố định phía trên (không che phủ thẻ sơ đồ) */}
      {!isPrintMode && (
        <div className="shrink-0 bg-white/95 dark:bg-stone-900/95 border-b border-stone-200 dark:border-stone-800 px-3 py-2 flex flex-wrap gap-2 items-center justify-between z-30 relative">
          {/* Bộ lọc chọn gốc tổ từ đời X & nhánh gốc */}
          <div className="flex items-center flex-wrap gap-2 text-xs">
            <div className="flex items-center gap-1.5">
              <Sparkles size={14} className="text-amber-500 shrink-0" />
              <label
                htmlFor="root-gen-select"
                className="font-semibold text-emerald-800 dark:text-emerald-400 whitespace-nowrap"
              >
                Gốc từ đời:
              </label>
              <select
                id="root-gen-select"
                value={startGeneration}
                onChange={e => {
                  setStartGeneration(Number(e.target.value));
                  setSelectedRootId('all');
                }}
                className="bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-lg px-2 py-1 text-xs font-semibold text-stone-800 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 cursor-pointer"
              >
                {availableGenerations.map(gen => (
                  <option key={gen} value={gen}>
                    Đời {gen}{gen === minGeneration ? ' (Thủy tổ)' : ''}
                  </option>
                ))}
              </select>
            </div>

            {primaryMembersAtGen.length > 1 ? (
              <div className="flex items-center gap-1.5">
                <label
                  htmlFor="root-member-select"
                  className="text-stone-500 dark:text-stone-400 font-medium whitespace-nowrap"
                >
                  Nhánh:
                </label>
                <select
                  id="root-member-select"
                  value={selectedRootId}
                  onChange={e => setSelectedRootId(e.target.value)}
                  className="bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-lg px-2 py-1 text-xs font-medium text-stone-800 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 max-w-[190px] truncate cursor-pointer"
                >
                  <option value="all">Tất cả ({primaryMembersAtGen.length} nhánh)</option>
                  {primaryMembersAtGen.map(m => {
                    const sp = getSpouseOf(m);
                    return (
                      <option key={m.id} value={m.id}>
                        {m.fullName}{sp ? ` & ${sp.firstName}` : ''}
                      </option>
                    );
                  })}
                </select>
              </div>
            ) : (
              primaryMembersAtGen[0] && (
                <span className="text-stone-800 dark:text-stone-100 font-semibold font-serif whitespace-nowrap">
                  {primaryMembersAtGen[0].fullName}
                </span>
              )
            )}

            {(startGeneration !== minGeneration || selectedRootId !== 'all') && (
              <button
                onClick={() => {
                  setStartGeneration(minGeneration);
                  setSelectedRootId('all');
                }}
                className="px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-300 text-[11px] font-medium transition-colors whitespace-nowrap"
                title="Hiển thị lại toàn bộ từ Thủy tổ"
              >
                Về gốc
              </button>
            )}
          </div>

          {/* Bộ điều khiển thu phóng, bố cục & chú giải */}
          <div className="flex items-center flex-wrap gap-1">
            <button
              onClick={handleZoomOut}
              className="p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300 transition-colors"
              title="Thu nhỏ"
            >
              <ZoomOut size={14} />
            </button>

            <span className="text-[11px] font-mono text-stone-600 dark:text-stone-300 font-bold px-1 select-none tabular-nums">
              {Math.round(scale * 100)}%
            </span>

            <button
              onClick={handleZoomIn}
              className="p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300 transition-colors"
              title="Phóng to"
            >
              <ZoomIn size={14} />
            </button>

            <div className="h-4 w-px bg-stone-200 dark:bg-stone-700 mx-0.5" />

            <button
              onClick={handleFocusView}
              className="px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/70 dark:hover:bg-emerald-900/70 text-emerald-800 dark:text-emerald-300 transition-colors whitespace-nowrap"
              title="Tự động phóng to và căn vào các thẻ thành viên cho dễ nhìn"
            >
              <Focus size={13} />
              <span>Focus</span>
            </button>

            <button
              onClick={fitToViewport}
              className="px-2 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-200 transition-colors whitespace-nowrap"
              title="Thu gọn vừa toàn bộ sơ đồ"
            >
              <Scan size={13} className="text-emerald-700 dark:text-emerald-400" />
              <span>Toàn cảnh</span>
            </button>

            <button
              onClick={handleZoomReset}
              className="px-2 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-200 transition-colors whitespace-nowrap"
              title="Đưa về Thủy tổ"
            >
              <Maximize2 size={13} />
              <span className="hidden sm:inline">Gốc tổ</span>
            </button>

            <div className="h-4 w-px bg-stone-200 dark:bg-stone-700 mx-0.5" />

            <button
              onClick={() => setIsCompact(!isCompact)}
              className={`px-2 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1 transition-colors whitespace-nowrap ${
                isCompact
                  ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                  : 'hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-200'
              }`}
              title={isCompact ? 'Hiển thị đầy đủ thông tin' : 'Thu gọn thẻ thành viên'}
            >
              <Eye size={13} className={isCompact ? 'text-emerald-600 dark:text-emerald-400' : ''} />
              <span>{isCompact ? 'Đầy đủ' : 'Rút gọn'}</span>
            </button>

            <button
              onClick={() => setOrientation(orientation === 'vertical' ? 'horizontal' : 'vertical')}
              className="px-2 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-200 transition-colors whitespace-nowrap"
              title={orientation === 'vertical' ? 'Chuyển sang sơ đồ ngang' : 'Chuyển sang sơ đồ dọc'}
            >
              {orientation === 'vertical' ? (
                <>
                  <ChevronRight size={13} className="text-emerald-600 dark:text-emerald-400" />
                  <span>Cây ngang</span>
                </>
              ) : (
                <>
                  <ChevronDown size={13} className="text-amber-500 dark:text-amber-400" />
                  <span>Cây dọc</span>
                </>
              )}
            </button>

            <div className="relative">
              <button
                onClick={() => setShowLegend(!showLegend)}
                className={`px-2 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1 transition-colors whitespace-nowrap ${
                  showLegend
                    ? 'bg-stone-100 dark:bg-stone-800 text-stone-900 dark:text-stone-100'
                    : 'hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-200'
                }`}
                title="Xem chú giải màu sắc"
              >
                <Info size={13} className="text-emerald-700 dark:text-amber-400" />
                <span className="hidden md:inline">Chú giải</span>
              </button>

              {showLegend && (
                <div className="absolute right-0 top-full mt-2 w-72 bg-white dark:bg-stone-900 p-3 rounded-xl border border-stone-200 dark:border-stone-800 shadow-xl text-[11px] text-stone-600 dark:text-stone-300 flex flex-col gap-2 z-50">
                  <div className="flex items-center justify-between gap-4">
                    <span className="font-semibold text-stone-800 dark:text-stone-200">
                      Chú giải sơ đồ phả hệ
                    </span>
                    <button
                      onClick={() => setShowLegend(false)}
                      className="p-0.5 rounded hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
                    >
                      <X size={13} />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5 text-[10px]">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 inline-block shrink-0" />
                      <span>Nam (Ngọc lục bảo)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-sm bg-amber-500 inline-block shrink-0" />
                      <span>Nữ (Vàng đồng)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-sm bg-stone-400 inline-block shrink-0" />
                      <span>Đã tạ thế (🪔 Kỵ nhật)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-4 h-[2px] bg-stone-400 inline-block shrink-0" />
                      <span>Liên kết huyết thống</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-4 border-t-2 border-dashed border-stone-400 inline-block shrink-0" />
                      <span>Con nuôi / Con riêng / Hôn phối</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-4 h-[2.5px] bg-emerald-500 shadow-[0_0_6px_#10b981] inline-block shrink-0" />
                      <span>Nhánh trực hệ đang chọn</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {onTogglePrintMode && (
              <>
                <div className="h-4 w-px bg-stone-200 dark:bg-stone-700 mx-0.5" />
                <button
                  onClick={onTogglePrintMode}
                  className="px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 hover:bg-amber-50 dark:hover:bg-amber-950/60 text-amber-700 dark:text-amber-400 transition-colors whitespace-nowrap"
                  title="Bật Chế độ in A4"
                >
                  <Printer size={13} />
                  <span>Chế độ in</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Sân khấu kéo thả (Canvas Viewport - hoàn toàn thông thoáng không bị che) */}
      <div
        ref={canvasRef}
        onMouseDown={isPrintMode ? undefined : handleMouseDown}
        onMouseMove={isPrintMode ? undefined : handleMouseMove}
        onMouseUp={isPrintMode ? undefined : handleMouseUp}
        onMouseLeave={isPrintMode ? undefined : handleMouseUp}
        onTouchStart={isPrintMode ? undefined : handleTouchStart}
        onTouchMove={isPrintMode ? undefined : handleTouchMove}
        onTouchEnd={isPrintMode ? undefined : handleTouchEnd}
        className={`flex-1 min-h-0 ${
          isPrintMode
            ? 'overflow-visible bg-white py-6 px-4 flex justify-center'
            : 'overflow-hidden relative cursor-grab active:cursor-grabbing select-none'
        }`}
      >
        {/* Lưới nền */}
        {!isPrintMode && (
          <div className="absolute inset-0 bg-[radial-gradient(#d6d3d1_1px,transparent_1px)] dark:bg-[radial-gradient(#292524_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none" />
        )}

        {/* Container phả hệ */}
        <div
          ref={treeRef}
          className={
            isPrintMode
              ? 'relative origin-top p-6'
              : 'absolute origin-top-left p-8'
          }
          style={
            isPrintMode
              ? {
                  width: 'fit-content',
                  transform: printScale < 1 ? `scale(${printScale})` : undefined,
                  transformOrigin: 'top center'
                }
              : {
                  left: 0,
                  top: 0,
                  width: 'fit-content',
                  transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
                  transition: isAnimatingView ? 'transform 380ms cubic-bezier(0.16, 1, 0.3, 1)' : 'none'
                }
          }
        >
          {/* Lớp vẽ đường nối SVG (không dùng filter objectBoundingBox để tránh cắt mất đường thẳng) */}
          <svg
            width={svgSize.width}
            height={svgSize.height}
            className="absolute inset-0 pointer-events-none z-0 overflow-visible"
          >
            {/* 1. Liên kết thông thường */}
            {connections
              .filter(c => !c.isHighlighted)
              .map(conn => (
                <path
                  key={conn.id}
                  d={conn.path}
                  fill="none"
                  stroke={isPrintMode ? '#78716c' : 'currentColor'}
                  strokeWidth={conn.isMarriage ? '1.75' : '1.75'}
                  strokeDasharray={conn.isMarriage ? '4 4' : conn.isDashed ? '6 4' : undefined}
                  strokeLinecap="round"
                  className={
                    isPrintMode
                      ? ''
                      : 'text-stone-400/75 dark:text-stone-600 transition-colors duration-200'
                  }
                />
              ))}

            {/* 2. Liên kết huyết mạch được chiếu sáng (đa lớp phát sáng không bị clip trên đường thẳng) */}
            {connections
              .filter(c => c.isHighlighted)
              .map(conn => (
                <g key={conn.id}>
                  <path
                    d={conn.path}
                    fill="none"
                    stroke={conn.isMarriage ? 'rgba(245, 158, 11, 0.20)' : 'rgba(16, 185, 129, 0.20)'}
                    strokeWidth="10"
                    strokeDasharray={conn.isMarriage ? '4 4' : conn.isDashed ? '6 4' : undefined}
                    strokeLinecap="round"
                  />
                  <path
                    d={conn.path}
                    fill="none"
                    stroke={conn.isMarriage ? 'rgba(245, 158, 11, 0.42)' : 'rgba(16, 185, 129, 0.42)'}
                    strokeWidth="5"
                    strokeDasharray={conn.isMarriage ? '4 4' : conn.isDashed ? '6 4' : undefined}
                    strokeLinecap="round"
                  />
                  <path
                    d={conn.path}
                    fill="none"
                    stroke={conn.isMarriage ? '#f59e0b' : '#10b981'}
                    strokeWidth="2.5"
                    strokeDasharray={conn.isMarriage ? '4 4' : conn.isDashed ? '6 4' : undefined}
                    strokeLinecap="round"
                  />
                </g>
              ))}
          </svg>

          {/* Dựng đệ quy từ gốc tổ đang chọn */}
          {displayedRoots.length > 0 ? (
            (() => {
              const visitedRenderIds = new Set<string>();
              return (
                <div
                  className={
                    orientation === 'vertical'
                      ? 'flex flex-row items-start gap-8 sm:gap-12'
                      : 'flex flex-col items-start gap-8 sm:gap-12'
                  }
                >
                  {displayedRoots.map(root => renderTreeRecursively(root, visitedRenderIds))}
                </div>
              );
            })()
          ) : (
            <div className="flex flex-col items-center justify-center py-24 px-8 text-stone-500">
              <User size={48} className="text-stone-300 mb-3" />
              <p className="font-semibold text-lg text-emerald-800 dark:text-amber-400">
                Không tìm thấy Thủy tổ
              </p>
              <p className="text-xs">Hãy thiết lập một thành viên dòng nam làm đời gốc</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
