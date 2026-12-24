import {
  PERSON_IDS,
  PERSON_MAP,
  PLACE_MAP,
  SEGMENTS_BY_PERSON,
  SEGMENT_TIMING,
} from '../data';
import type { JourneySegment, PersonId } from '../types';
import { projectLonLat, type Point } from '../utils/projection';
import { routeColorVar } from '../utils/style';

/**
 * 路线显示模式
 * - all     ：全部行迹。三位人物的所有段都绘制，未发生的段以虚线淡显。
 * - stage   ：当年行程。包含跨越当前年份的行程。
 * - dynamic ：动态行迹。只绘制已走过的段与当前段，未发生的段不绘制。
 */
export type RouteMode = 'all' | 'stage' | 'dynamic';

interface Props {
  activePersonId: PersonId | 'all';
  year: number;
  /** 屏幕像素 / SVG 用户单位：箭头与人物标记据此反向缩放，保持屏幕尺寸恒定 */
  pxPerUnit: number;
  /** 当前聚焦地点（选中优先，其次 hover），其相邻线段会被强调 */
  focusPlaceId: string | null;
  mode: RouteMode;
  visible?: boolean;
  /** 预先算好的线段视觉。由 HistoricalMap 统一构建，
   *  以便路线层与人物标记层共用同一批曲线，并各自决定绘制层级。 */
  visuals: RouteVisual[];
}

/** 同一对地点之间往返的错位量（屏幕像素） */
const LANE_GAP_PX = 7;
/** 错位车道上限，避免偏移过大而失真 */
const MAX_LANE = 3;
/** 不同人物在同一段路上的箭头沿线错开比例，避免箭头重叠在同一点 */
const PERSON_ARROW_SHIFT = 0.07;
/** 箭头落点（线段上的参数位置） */
const ARROW_T = 0.5;

type SegmentStatus = 'past' | 'current' | 'future';

export interface Curve {
  /** 绘制用 path */
  d: string;
  /** 从起点至参数 t 的精确子曲线，与 pointAt(t) 共用终点 */
  pathTo: (t: number) => string;
  /** 曲线上的点，t ∈ [0,1] */
  pointAt: (t: number) => Point;
  /** 曲线切线方向（度），箭头据此旋转 */
  angleAt: (t: number) => number;
}

export interface SegmentVisual {
  id: string;
  segment: JourneySegment;
  curve: Curve;
  status: SegmentStatus;
  arrow: { id: string; x: number; y: number; angle: number; status: SegmentStatus };
}

export interface RouteVisual {
  personId: PersonId;
  segments: SegmentVisual[];
}

function pairKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

/**
 * 为「同一对地点之间」的多次行程分配错位车道（单位：屏幕像素，恒为正号）。
 *
 * 规则：
 *  - 只有一段的，不偏移，保持直线，避免制造无谓的曲线；
 *  - 有往返的，去程与返程各自向「自己行进方向的左侧」拱起：
 *    两条路线的法向量方向相反，因此会自然分列直线两侧，箭头方向各自正确；
 *  - 同方向重复多次的，按时间顺序依次向外错开，保留各次行程的先后。
 *
 * 注意：
 *  1. 错位**只用于视觉区分**，不代表真实历史道路的形状或位置。
 *  2. 每段的起点、终点、方向均取自数据中明确的 fromPlaceId / toPlaceId，不作推测。
 *     但「同一年内多段行程的先后」目前只能依据数据录入顺序（SEGMENTS_BY_PERSON 的排序），
 *     并无编年史料支撑；此处沿用该顺序，不额外猜测，待后续核验时再修正。
 */
function computeLanes(segments: JourneySegment[]): Map<string, number> {
  const groups = new Map<string, JourneySegment[]>();
  for (const seg of segments) {
    const key = pairKey(seg.fromPlaceId, seg.toPlaceId);
    const list = groups.get(key);
    if (list) list.push(seg);
    else groups.set(key, [seg]);
  }

  const lanes = new Map<string, number>();
  for (const list of groups.values()) {
    if (list.length === 1) {
      lanes.set(list[0].id, 0);
      continue;
    }
    // 按「有向」的起终点分别计数：方向不同则法向量相反，天然落到直线两侧
    const used = new Map<string, number>();
    for (const seg of list) {
      const dir = `${seg.fromPlaceId}>${seg.toPlaceId}`;
      const index = used.get(dir) ?? 0;
      used.set(dir, index + 1);
      lanes.set(seg.id, Math.min(index + 1, MAX_LANE) * LANE_GAP_PX);
    }
  }
  return lanes;
}

/**
 * 生成一段路程的绘制曲线。
 * 偏移为 0 时是直线；否则用二次贝塞尔向一侧微微拱起，拱起量即车道偏移量。
 */
function buildCurve(a: Point, b: Point, offsetPx: number, pxPerUnit: number): Curve {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const straightAngle = (Math.atan2(dy, dx) * 180) / Math.PI;

  if (offsetPx === 0 || pxPerUnit <= 0) {
    return {
      d: `M${a.x.toFixed(2)},${a.y.toFixed(2)} L${b.x.toFixed(2)},${b.y.toFixed(2)}`,
      pathTo: (t) => {
        const progress = Math.min(1, Math.max(0, t));
        const x = a.x + dx * progress;
        const y = a.y + dy * progress;
        return `M${a.x.toFixed(2)},${a.y.toFixed(2)} L${x.toFixed(2)},${y.toFixed(2)}`;
      },
      pointAt: (t) => ({ x: a.x + dx * t, y: a.y + dy * t }),
      angleAt: () => straightAngle,
    };
  }

  const len = Math.hypot(dx, dy) || 1;
  // 行进方向的左侧法向量
  const nx = -dy / len;
  const ny = dx / len;
  // 二次贝塞尔在 t=0.5 处的拱起量是控制点偏移的一半，故控制点取两倍
  const control = (offsetPx * 2) / pxPerUnit;
  const cx = (a.x + b.x) / 2 + nx * control;
  const cy = (a.y + b.y) / 2 + ny * control;

  return {
    d: `M${a.x.toFixed(2)},${a.y.toFixed(2)} Q${cx.toFixed(2)},${cy.toFixed(2)} ${b.x.toFixed(
      2,
    )},${b.y.toFixed(2)}`,
    pathTo: (t) => {
      const progress = Math.min(1, Math.max(0, t));
      const u = 1 - progress;
      // de Casteljau：首段控制点是起点与原控制点的插值，终点即原曲线上的 t。
      const controlX = a.x + (cx - a.x) * progress;
      const controlY = a.y + (cy - a.y) * progress;
      const x = u * u * a.x + 2 * u * progress * cx + progress * progress * b.x;
      const y = u * u * a.y + 2 * u * progress * cy + progress * progress * b.y;
      return `M${a.x.toFixed(2)},${a.y.toFixed(2)} Q${controlX.toFixed(2)},${controlY.toFixed(2)} ${x.toFixed(2)},${y.toFixed(2)}`;
    },
    pointAt: (t) => {
      const u = 1 - t;
      return {
        x: u * u * a.x + 2 * u * t * cx + t * t * b.x,
        y: u * u * a.y + 2 * u * t * cy + t * t * b.y,
      };
    },
    angleAt: (t) => {
      const tx = 2 * (1 - t) * (cx - a.x) + 2 * t * (b.x - cx);
      const ty = 2 * (1 - t) * (cy - a.y) + 2 * t * (b.y - cy);
      return (Math.atan2(ty, tx) * 180) / Math.PI;
    },
  };
}

/**
 * 线段状态：按 SEGMENT_TIMING 判定，年内多段行程因此会依次由「未来」转为「当前」，
 * 后一段在前一段走完之前不会以实线出现。
 */
function segmentStatus(seg: JourneySegment, year: number): SegmentStatus {
  const timing = SEGMENT_TIMING[seg.id];
  if (timing.start === timing.end ? timing.end < year : timing.end <= year) return 'past';
  if (timing.start > year) return 'future';
  return 'current';
}

/** 当前段已经走过的参数比例，与人物位置使用同一套推进时序。 */
function segmentProgress(seg: JourneySegment, year: number): number {
  const timing = SEGMENT_TIMING[seg.id];
  if (timing.end <= timing.start) return year >= timing.end ? 1 : 0;
  return Math.min(1, Math.max(0, (year - timing.start) / (timing.end - timing.start)));
}

function buildRouteVisual(
  personId: PersonId,
  year: number,
  pxPerUnit: number,
  personIndex: number,
): RouteVisual {
  const segments = SEGMENTS_BY_PERSON[personId];
  const lanes = computeLanes(segments);
  const arrowT = ARROW_T + PERSON_ARROW_SHIFT * (personIndex - 1);

  const visual: SegmentVisual[] = segments.map((seg) => {
    const a = projectLonLat(PLACE_MAP[seg.fromPlaceId].coordinates);
    const b = projectLonLat(PLACE_MAP[seg.toPlaceId].coordinates);
    const curve = buildCurve(a, b, lanes.get(seg.id) ?? 0, pxPerUnit);
    const status = segmentStatus(seg, year);
    const p = curve.pointAt(arrowT);
    return {
      id: seg.id,
      segment: seg,
      curve,
      status,
      arrow: {
        id: `ar-${seg.id}`,
        x: p.x,
        y: p.y,
        angle: curve.angleAt(arrowT),
        status,
      },
    };
  });

  return { personId, segments: visual };
}

/** 为三位人物构建线段视觉（曲线 + 状态 + 箭头） */
export function buildRouteVisuals(year: number, pxPerUnit: number): RouteVisual[] {
  return PERSON_IDS.map((id, i) => buildRouteVisual(id, year, pxPerUnit, i));
}

export default function RouteLayer({
  activePersonId,
  year,
  pxPerUnit,
  focusPlaceId,
  mode,
  visible = true,
  visuals,
}: Props) {
  const inScope = (segment: JourneySegment) => mode !== 'stage' ||
    (segment.departure.year <= Math.floor(year) && segment.arrival.year >= Math.floor(year));

  if (!visible) return null;

  return (
    <g className="map-routes">
      {visuals.map((visual) => {
        const person = PERSON_MAP[visual.personId];
        const dimmed = activePersonId !== 'all' && activePersonId !== visual.personId;
        const segments = visual.segments.filter(sv => inScope(sv.segment) && !(mode === 'dynamic' && sv.status === 'future'));
        const emphasized = activePersonId === visual.personId;

        return (
          <g
            key={visual.personId}
            className={`route route--${visual.personId}${dimmed ? ' is-dimmed' : ''}${
              emphasized ? ' is-emphasized' : ''
            }`}
            style={routeColorVar(person.color)}
          >
            {segments.map((sv) => {

              const touchesFocus =
                focusPlaceId != null &&
                (sv.segment.fromPlaceId === focusPlaceId ||
                  sv.segment.toPlaceId === focusPlaceId);
              const focusClass = touchesFocus ? ' is-focus' : '';
              if (sv.status === 'current') {
                const progress = segmentProgress(sv.segment, year);
                return (
                  <g key={sv.id}>
                    <path
                      className={`route__planned route__remaining${focusClass}`}
                      d={sv.curve.d}
                      vectorEffect="non-scaling-stroke"
                    />
                    <path
                      className={`route__traveled is-current${focusClass}`}
                      d={sv.curve.pathTo(progress)}
                      data-segment-id={sv.id}
                      data-progress={progress}
                      vectorEffect="non-scaling-stroke"
                    />
                  </g>
                );
              }
              const segClass = `${sv.status === 'future' ? 'route__planned' : 'route__traveled'}${focusClass}`;
              return (
                <path key={sv.id} className={segClass} d={sv.curve.d} vectorEffect="non-scaling-stroke" />
              );
            })}
            {segments.map((sv) => {
              const current = sv.status === 'current';
              const progress = current ? segmentProgress(sv.segment, year) : null;
              const point = progress === null ? sv.arrow : sv.curve.pointAt(progress);
              const angle = progress === null ? sv.arrow.angle : sv.curve.angleAt(progress);
              const arrowClass = `route__arrow ${current ? 'is-current' : sv.status === 'future' ? 'is-future' : 'is-passed'}`;
              return (
                <path
                  key={sv.arrow.id}
                  className={arrowClass}
                  d="M-4.2,-3.1 L4.6,0 L-4.2,3.1 Z"
                  transform={`translate(${point.x.toFixed(2)} ${point.y.toFixed(
                    2,
                  )}) rotate(${angle.toFixed(1)}) scale(${(1 / pxPerUnit).toFixed(4)})`}
                />
              );
            })}
          </g>
        );
      })}
    </g>
  );
}