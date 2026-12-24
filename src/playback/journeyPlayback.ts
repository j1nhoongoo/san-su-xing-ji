import {
  EVENT_MAP, JOURNEY_SEGMENTS, PERSON_MAP, PLACE_MAP, SEGMENT_TIMING,
  TIMELINE_END, TIMELINE_START, hasDied, getPersonPosition,
} from '../data';
import type { PersonId } from '../types';

/** 展示时长，不是历史旅行耗时。三人共用同一游标，人物筛选不改变时间流速。 */
const TRAVEL_MS = 1800;
const STOP_MS = 650;
/** 无行程、无事件的空白年份快进：每年最多 0.25 秒，整段空白最多 1.5 秒。 */
const IDLE_MS_PER_YEAR = 250;
const IDLE_SPAN_CAP_MS = 1500;
const boundaries = [...new Set([
  ...Array.from({length: TIMELINE_END - TIMELINE_START + 1}, (_, i) => TIMELINE_START + i),
  ...Object.values(SEGMENT_TIMING).flatMap(t => [t.start, t.end, t.holdEnd]),
])].filter(t => t >= TIMELINE_START && t <= TIMELINE_END).sort((a, b) => a - b);

const rawWindows = boundaries.slice(0, -1).map((start, i) => {
  const end = boundaries[i + 1];
  const sample = (start + end) / 2;
  let kind: 'idle' | 'travel' | 'stop' = 'idle';
  let rate = 1 / (sample < 1050 ? 340 : 700);
  for (const timing of Object.values(SEGMENT_TIMING)) {
    if (sample >= timing.start && sample < timing.end) {
      rate = Math.min(rate, (timing.end - timing.start) / TRAVEL_MS);
      kind = 'travel';
    } else if (sample >= timing.end && sample < timing.holdEnd) {
      rate = Math.min(rate, (timing.holdEnd - timing.end) / STOP_MS);
      if (kind !== 'travel') kind = 'stop';
    }
  }
  return {start, end, kind, rate};
});

/** 把相邻的空白窗口并成一段，按整段封顶时长计算流速，避免漫长的平淡年份拖时间。 */
const windows: {start: number; end: number; rate: number}[] = [];
for (let i = 0; i < rawWindows.length;) {
  if (rawWindows[i].kind !== 'idle') {
    const {start, end, rate} = rawWindows[i];
    windows.push({start, end, rate});
    i += 1;
    continue;
  }
  let j = i;
  while (j < rawWindows.length && rawWindows[j].kind === 'idle') j += 1;
  const start = rawWindows[i].start;
  const end = rawWindows[j - 1].end;
  const rate = Math.min(1 / IDLE_MS_PER_YEAR, (end - start) / IDLE_SPAN_CAP_MS);
  for (let k = i; k < j; k += 1) windows.push({start: rawWindows[k].start, end: rawWindows[k].end, rate});
  i = j;
}

/** 每帧至多走到下一个边界，确保中间到访点至少被明确呈现一次。 */
export function advanceJourneyPlayback(position: number, elapsedMs: number): number {
  const interval = windows.find(w => position < w.end - 1e-9);
  if (!interval) return TIMELINE_END;
  return Math.min(interval.end, position + Math.max(0, elapsedMs) * interval.rate);
}

/** 减少动态效果时只切换到停留节点，不连续移动头像。 */
export function nextJourneyStop(position: number): number {
  const stops = Object.values(SEGMENT_TIMING).map(t => t.end).filter(t => t > position + 1e-9);
  return Math.min(Math.floor(position) + 1, ...stops, TIMELINE_END);
}

export function eventJourneySegments(eventId: string, personId: PersonId | 'all' = 'all') {
  return JOURNEY_SEGMENTS.filter(s => s.eventId === eventId && (personId === 'all' || s.personId === personId))
    .sort((a, b) => SEGMENT_TIMING[a.id].end - SEGMENT_TIMING[b.id].end);
}

/** 只利用已有 eventId 关联，不从事件标题或 placeIds 猜人物行程。 */
export function eventJourneyTarget(eventId: string, personId: PersonId | 'all', segmentId?: string) {
  const event = EVENT_MAP[eventId];
  if (!event) return undefined;
  const segments = eventJourneySegments(eventId, personId);
  if (segmentId) return segments.find(s => s.id === segmentId);
  if (event.openingPlace) return undefined;
  // 只定位起始年内、当前人物亲历的节点，不能跳到下一年的抵达地。
  const arrivals = segments.filter(s => s.arrival.year === event.date.year);
  if (eventId === 'ev-wutai') return arrivals.find(s => s.toPlaceId === 'huzhou');
  const focus = event.personIds.find(id => arrivals.some(s => s.personId === id));
  return arrivals.filter(s => s.personId === focus).slice(-1)[0];
}

/** 地图跳转和时间轴标记共用年内展示位置，避免整数年份与到站时刻错位。 */
export function eventPosition(eventId: string, personId: PersonId | 'all', segmentId?: string) {
  const target = eventJourneyTarget(eventId, personId, segmentId);
  const event = EVENT_MAP[eventId];
  const position = target ? SEGMENT_TIMING[target.id].end : event.date.year;
  const departure = eventJourneySegments(eventId, personId).find(s => s.departure.year === event.date.year);
  const placeId = target?.toPlaceId ?? event.openingPlace ?? departure?.fromPlaceId ?? event.placeIds[0];
  return {target, position, placeId};
}

export interface TravelCaption {
  year: string;
  title: string;
  detail: string;
}

/** 播放时的行进字幕：只取现有行程 reason 与事件标题，不新增或推测史实。 */
export function travelCaption(position: number, personId: PersonId | 'all'): TravelCaption | null {
  const active = JOURNEY_SEGMENTS.filter(seg => {
    if (personId !== 'all' && seg.personId !== personId) return false;
    const timing = SEGMENT_TIMING[seg.id];
    return position >= timing.start && position < timing.holdEnd;
  });
  if (!active.length) return null;
  const primary = active.find(seg => position < SEGMENT_TIMING[seg.id].end) ?? active[0];
  const event = primary.eventId ? EVENT_MAP[primary.eventId] : undefined;
  const from = PLACE_MAP[primary.fromPlaceId]?.name ?? '';
  const to = PLACE_MAP[primary.toPlaceId]?.name ?? '';
  // 交代“谁在做这件事”：同一事件/同段路线上的在途人物，三人则合称“三苏”。
  const group = active.filter(seg => primary.eventId
    ? seg.eventId === primary.eventId
    : seg.fromPlaceId === primary.fromPlaceId && seg.toPlaceId === primary.toPlaceId);
  const actors = [...new Set(group.map(seg => PERSON_MAP[seg.personId]?.name))].filter(Boolean) as string[];
  const who = actors.length >= 3 ? '三苏' : actors.join('、');
  const rawTitle = event?.title ?? `${from} → ${to}`;
  const alreadyNamed = who === '三苏' ? rawTitle.includes('三苏') : actors.every(name => rawTitle.includes(name));
  return {
    year: `${Math.floor(position)} 年`,
    title: who && !alreadyNamed ? `${who}：${rawTitle}` : rawTitle,
    detail: primary.reason?.trim() ?? '',
  };
}

export function journeyPositionLabel(personId: PersonId, position: number): string {
  const person = PERSON_MAP[personId];
  if (position < person.birth.year) return `${person.name}：尚未出生`;
  const p = getPersonPosition(personId, position);
  if (hasDied(personId, position)) return `${person.name} · ${person.death.year} 年卒`;
  if (p.state === 'in-transit') {
    if (p.progress === 0) return `${person.name}：${PLACE_MAP[p.fromPlaceId!].name} · 行程起点`;
    return `${PERSON_MAP[personId].name}：${PLACE_MAP[p.fromPlaceId!].name} → ${PLACE_MAP[p.toPlaceId!].name} · 途中`;
  }
  return `${PERSON_MAP[personId].name}：${PLACE_MAP[p.placeId].name} · ${p.state === 'pre' ? '尚未启程' : '停留'}`;
}
