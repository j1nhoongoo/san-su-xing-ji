import { useMemo } from 'react';
import { PLACES, PERSON_MAP } from '../data';
import type { PersonId, Place } from '../types';
import { projectLonLat } from '../utils/projection';
import { placeColorVar } from '../utils/style';
import type { ViewBox } from './useMapViewport';

interface Props {
  activePersonId: PersonId | 'all';
  selectedPlaceId: string | null;
  hoveredPlaceId: string | null;
  /** 截至当前年份已经到达过的地点 */
  reachedPlaceIds: Set<string>;
  /** 当前被人物头像占住的地点：其标注由头像旁的小标签代劳，不再重复绘制 */
  occupiedPlaceIds: Set<string>;
  scale: number;
  /** 当前视口与换算比：用于在屏幕坐标下做标注避让 */
  viewBox: ViewBox;
  pxPerUnit: number;
  showLabels: boolean;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
}

function markerRadius(place: Place): number {
  switch (place.type) {
    case 'capital':
      return 5.4;
    case 'prefecture':
      return 3.9;
    default:
      return 3;
  }
}

/** 标签文字（去掉今注括注，只留宋代政区名） */
function labelText(place: Place): string {
  return place.songName.replace(/（.*?）/g, '');
}

/** 标签底片宽度估算（中西文分宽），用于避让计算 */
function labelWidth(text: string): number {
  let w = 0;
  for (const ch of text) {
    w += /[\u3000-\u9fff\uff00-\uffef]/.test(ch) ? 15 : 8;
  }
  return Math.ceil(w);
}

interface Box {
  l: number;
  r: number;
  t: number;
  b: number;
}

function overlaps(a: Box, b: Box, pad: number): boolean {
  return a.l - pad < b.r && a.r + pad > b.l && a.t - pad < b.b && a.b + pad > b.t;
}

export default function PlaceLayer({
  activePersonId,
  selectedPlaceId,
  hoveredPlaceId,
  reachedPlaceIds,
  occupiedPlaceIds,
  scale,
  viewBox,
  pxPerUnit,
  showLabels,
  onHover,
  onSelect,
}: Props) {
  const s = Math.max(pxPerUnit, 0.01);

  /**
   * 标注避让：地图不应被地名塞满。
   *
   * 规则 —— 只有「选中 / 悬停」以及「截至当前年份已抵达、且与当前聚焦人物相关」
   * 的地点才参与标注；再按优先级（选中 > 悬停 > 都城 > 府州 > 县镇）贪心筛选，
   * 已在屏幕坐标下重叠的标注直接舍去，只保留不遮挡的那一份。
   * 被舍去的标注在悬停 / 选中时仍会出现，故不损失可发现性。
   *
   * 例外 —— 已被人物头像压住的地点不再重复标注：头像旁的小标签已写明
   * 「姓名·地名」，再叠一遍只会把地图糊住。悬停时仍给出标注作为反馈。
   */
  const labelOffsets = useMemo(() => {
    const accepted: Box[] = [];
    const keep = new Map<string, number>();
    const markers = PLACES.map(place => {
      const point = projectLonLat(place.coordinates);
      const x = (point.x - viewBox.x) * pxPerUnit;
      const y = (point.y - viewBox.y) * pxPerUnit;
      return {id:place.id, l:x-10, r:x+10, t:y-10, b:y+10};
    });

    const candidates = PLACES.map((place) => {
      const p = projectLonLat(place.coordinates);
      const isSelected = selectedPlaceId === place.id;
      const isHovered = hoveredPlaceId === place.id;
      const related = activePersonId === 'all' || place.relatedPersonIds.includes(activePersonId);
      const occupied = occupiedPlaceIds.has(place.id);
      const wanted =
        isHovered ||
        (showLabels && reachedPlaceIds.has(place.id) && related && !occupied) ||
        (isSelected && !occupied);
      const priority = isSelected
        ? 0
        : isHovered
          ? 1
          : place.type === 'capital'
            ? 2
            : place.type === 'prefecture'
              ? 3
              : 4;
      return { place, p, wanted, priority };
    })
      .filter((c) => c.wanted)
      .sort((a, b) => a.priority - b.priority);

    for (const c of candidates) {
      const r = markerRadius(c.place);
      const sx = (c.p.x - viewBox.x) * pxPerUnit;
      const sy = (c.p.y - viewBox.y) * pxPerUnit;
      const w = labelWidth(labelText(c.place));
      // 地名本身也可点击，优先向右排，遇到其他点位时改排到左边。
      for (const dx of [r + 6, -r - 6 - w]) {
        const box = {l:sx + dx, r:sx + dx + w, t:sy - 9, b:sy + 12};
        if (accepted.some(a => overlaps(a, box, 3))) continue;
        if (markers.some(m => m.id !== c.place.id && overlaps(m, box, 2))) continue;
        accepted.push(box);
        keep.set(c.place.id, dx);
        break;
      }
    }
    return keep;
  }, [activePersonId, reachedPlaceIds, occupiedPlaceIds, selectedPlaceId, hoveredPlaceId, showLabels, viewBox, pxPerUnit]);

  return (
    <g className="map-places">
      {PLACES.map((place) => {
        const p = projectLonLat(place.coordinates);
        const r = markerRadius(place);

        const relatedToActive =
          activePersonId === 'all' || place.relatedPersonIds.includes(activePersonId);
        const reached = reachedPlaceIds.has(place.id);
        const isSelected = selectedPlaceId === place.id;
        const isHovered = hoveredPlaceId === place.id;

        const stateClass = [
          'place',
          place.type === 'capital' ? 'is-capital' : '',
          relatedToActive ? 'is-related' : 'is-unrelated',
          reached ? 'is-reached' : 'is-unreached',
          isSelected ? 'is-selected' : '',
          isHovered ? 'is-hovered' : '',
        ]
          .filter(Boolean)
          .join(' ');

        // 关联人物的识别色：多人相关时取首位（苏轼优先，用于叙事重心）
        const colorOwner =
          activePersonId !== 'all' && place.relatedPersonIds.includes(activePersonId)
            ? PERSON_MAP[activePersonId]
            : PERSON_MAP[place.relatedPersonIds[0]];

        return (
          <g
            key={place.id}
            className={stateClass}
            transform={`translate(${p.x} ${p.y}) scale(${1 / s})`}
            style={placeColorVar(colorOwner.color)}
            onMouseEnter={() => onHover(place.id)}
            onMouseLeave={() => onHover(null)}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(place.id);
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelect(place.id);
              }
            }}
            aria-label={`${place.name}，${place.modernName}`}
          >
            {/* 命中区域 */}
            <circle className="place__hit" r={12} />

            {/* 选中光环 */}
            {isSelected && <circle className="place__halo" r={r * 3.2} />}

            <circle className="place__ring" r={r * 1.85} />
            <circle className="place__dot" r={r} />

            {labelOffsets.has(place.id) && (
              <text className="place__label" x={labelOffsets.get(place.id)} y={r + 3.2}>
                {labelText(place)}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}
