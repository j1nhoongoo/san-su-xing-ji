import { useLayoutEffect, useMemo, useRef } from 'react';
import PersonAvatar from '../components/PersonAvatar';
import { PERSON_IDS, PERSON_MAP, PLACE_MAP, hasDied, getPersonPosition } from '../data';
import type { PersonId } from '../types';
import type { Point } from '../utils/projection';
import { createMarkerLayout } from './markerLayout';
import { routeColorVar } from '../utils/style';
import type { RouteVisual } from './RouteLayer';

/**
 * 人物位置标记：按统一时间游标，直接在已绘制的行迹曲线上取点。
 *
 * 播放、暂停和事件定位共用 getPersonPosition 返回的行程段与进度；本层不再
 * 另做坐标追随，避免跨曲线抄近路、跳过中间节点，或暂停后仍继续移动。
 * 曲线仅连接已有地点，行程内的推进比例是可视化示意，不代表真实月日或道路。
 *
 * 头像为 AI 生成的示意性肖像（见 data/portraits.ts），非历史画像；无画像时回落到示意剪影。
 */

/** 头像直径（屏幕像素，等于组内用户单位：标记组按 1/pxPerUnit 反向缩放） */
const AVATAR_SIZE = 30;
interface MarkerState {
  point: Point;
  /** 标签文字 */
  chip: string;
  rightmostX: number;
  visible: boolean;
  posthumous: boolean;
  trip?: string;
  segmentId?: string;
  progress: number;
}

interface Props {
  /** 各人物的线段视觉（含实际曲线），用于让头像落在真实绘制线上 */
  bounds: { x: number; w: number };
  visualsByPerson: Partial<Record<PersonId, RouteVisual>>;
  year: number;
  activePersonId: PersonId | 'all';
  pxPerUnit: number;
  /** 兼容调用方；移动由统一时间游标驱动，本层不单独播放动画。 */
  isPlaying?: boolean;
}

function clamp01(n: number): number {
  return n < 0 ? 0 : n > 1 ? 1 : n;
}

/**
 * 标签底色块的宽度（屏幕像素）。
 *
 * 每字宽度须与 .person-chip text 的 font-size 配套：字号调小时这里要同步调小，
 * 否则文字会缩在过大的框里。中文按字号取全宽、西文与数字取约半宽，
 * 末尾再留出两侧内边距 —— 宋体的中文字面略宽于字宽，留白要够，否则末字会压到边框。
 */
function chipWidth(text: string): number {
  let w = 0;
  for (const ch of text) {
    w += /[\u3000-\u9fff\uff00-\uffef]/.test(ch) ? 10 : 5.8;
  }
  return Math.ceil(w) + 17;
}

export default function PersonMarkers({
  visualsByPerson, bounds,
  year,
  activePersonId,
  pxPerUnit,
  isPlaying,
}: Props) {
  /** 每人当前年份的数据位置（已落到实际曲线上）与标签文字 */
  const markers = useMemo(() => {
    const out = {} as Record<PersonId, MarkerState>;
    for (const id of PERSON_IDS) {
      const person = PERSON_MAP[id];
      const pos = getPersonPosition(id, year);
      const place = PLACE_MAP[pos.placeId];
      const inTransit = pos.state === 'in-transit';
      const progress = clamp01(pos.progress);
      const from = pos.fromPlaceId ? PLACE_MAP[pos.fromPlaceId] : undefined;
      const to = pos.toPlaceId ? PLACE_MAP[pos.toPlaceId] : undefined;
      // 出发帧直接显示这一段行程，避免仅一帧的“行程起点”使标签先伸后缩。
      const location = inTransit && from && to ? `${from.name}→${to.name}` : place.name;

      /* 在途时定位到该段「实际绘制的那条曲线」上，而不是起终点直线插值，
         否则头像会与错位后的路线分离，看起来像飘在旁边。 */
      let point = pos.point;
      let rightmostX = point.x;
      if (inTransit && pos.segmentId) {
        const sv = visualsByPerson[id]?.segments.find((s) => s.id === pos.segmentId);
        if (sv) {
          point = sv.curve.pointAt(progress);
          // 以整条二次曲线的最右点判断空间，途中不随边缘距离反复切换长短标签。
          const x0 = sv.curve.pointAt(0).x, x1 = sv.curve.pointAt(1).x;
          const cx = 2 * sv.curve.pointAt(.5).x - (x0 + x1) / 2;
          rightmostX = Math.max(x0, x1);
          if (cx > rightmostX) {
            const t = (cx - x0) / (2 * cx - x0 - x1);
            rightmostX = sv.curve.pointAt(t).x;
          }
        }
      }

      /* 尚未出生者不绘制：数据里只有出生地，没有任何可确认的位置，
         出现在地图上即等于编造当前位置。 */
      const visible = year >= person.birth.year;
      const posthumous = hasDied(id, year);

      out[id] = {
        point, rightmostX,
        chip: `${person.name}·${location}`,
        visible,
        posthumous,
        trip: inTransit ? from?.id + "/" + to?.id : undefined,
        segmentId: pos.segmentId,
        progress,
      };
    }
    return out;
  }, [year, visualsByPerson]);

  const offsetFor = useMemo(() => createMarkerLayout(pxPerUnit), [pxPerUnit]);

  const groupRef = useRef<SVGGElement>(null);
  const previousYear = useRef(year);
  useLayoutEffect(() => {
    for (const id of PERSON_IDS) {
      const marker = markers[id];
      const crossed = marker.posthumous && !hasDied(id, previousYear.current);
      if (crossed || year < previousYear.current || !isPlaying) {
        const node = groupRef.current?.querySelector<SVGGElement>(`[data-person-id="${id}"]`);
        if (!node) continue;
        if (!marker.posthumous || crossed) node.getAnimations().forEach(animation => animation.cancel());
        if (crossed && isPlaying && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          const opacity = node.classList.contains('is-dimmed') ? .32 : 1;
          node.animate([{opacity}, {opacity:0}], {duration:1500, easing:'ease-out'});
        }
      }
    }
    previousYear.current = year;
  }, [markers, isPlaying, year]);

  const k = 1 / (pxPerUnit > 0 ? pxPerUnit : 1);

  return (
    <g className="map-person-markers" ref={groupRef}>
      <style>{`
        @media (prefers-reduced-motion: no-preference) {
          .person-chip.is-playing rect, .person-chip.is-playing .chip-window {
            transition: width 150ms ease-out;
          }
        }
      `}</style>
      {PERSON_IDS.map((id) => {
        const marker = markers[id];
        if (!marker.visible) return null;

        const person = PERSON_MAP[id];
        const p = marker.point;
        const labelOffset = offsetFor(id, marker.segmentId, marker.progress);
        const avatarOffset = labelOffset;
        const together = marker.trip && PERSON_IDS.some(other => other !== id &&
          !markers[other].posthumous && markers[other].trip === marker.trip);
        const right = (bounds.x + bounds.w - marker.rightmostX) * pxPerUnit;
        const label = together || chipWidth(marker.chip) + 18 > right
          ? person.name : marker.chip;
        const dimmed = activePersonId !== 'all' && activePersonId !== id;
        const w = chipWidth(label);
        return (
          <g
            key={id}
            aria-label={marker.chip}
            aria-hidden={marker.posthumous}
            data-person-id={id}
            data-segment-id={marker.segmentId}
            data-progress={marker.progress}
            className={`person-marker${dimmed ? ' is-dimmed' : ''}${
              marker.posthumous ? ' is-posthumous' : ''
            }`}
            style={routeColorVar(person.color)}
            transform={`translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) scale(${k.toFixed(4)})`}
          >
            {avatarOffset !== 0 && (
              <g aria-hidden="true">
                <line x1="0" y1="0" x2="0" y2={avatarOffset} stroke="var(--route-color)" strokeWidth="1" opacity=".65" />
                <circle r="2.2" fill="var(--route-color)" />
              </g>
            )}
            <g transform={`translate(0 ${avatarOffset})`}>
              <circle className="person-marker__halo" r={AVATAR_SIZE * 0.62} />
              <PersonAvatar
                personId={person.id}
                color={person.color}
                size={AVATAR_SIZE}
                x={-AVATAR_SIZE / 2}
                y={-AVATAR_SIZE / 2}
              />
            </g>

            <g className={isPlaying ? 'person-chip is-playing' : 'person-chip'} transform={`translate(17 ${labelOffset})`}>
              <rect x="0" y="-7.8" width={w} height="15.5" rx="2" />
              <svg className="chip-window" x="0" y="-8" width={w} height="16" overflow="hidden">
                <text x="6.5" y="11.8">{label}</text>
              </svg>
            </g>
          </g>
        );
      })}
    </g>
  );
}
