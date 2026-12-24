import type { PersonId, Place, Work } from '../types';
import { EVENTS, EVENT_MAP } from './events';
import { JOURNEYS, JOURNEY_SEGMENTS } from './journeys';
import { PEOPLE, PERSON_MAP } from './people';
import { PLACES, PLACE_MAP } from './places';
import { SOURCES, SOURCE_MAP } from './sources';
import { WORKS, WORK_MAP } from './works';
import { project, projectLonLat, type Point } from '../utils/projection';

export {
  EVENTS,
  EVENT_MAP,
  JOURNEYS,
  JOURNEY_SEGMENTS,
  PEOPLE,
  PERSON_MAP,
  PLACES,
  PLACE_MAP,
  SOURCES,
  SOURCE_MAP,
  WORKS,
  WORK_MAP,
};

export const PERSON_IDS: PersonId[] = ['su-xun', 'su-shi', 'su-zhe'];

/* ------------------------------------------------------------------ */
/* 时间轴边界                                                          */
/* ------------------------------------------------------------------ */

/** 叙事起点：苏洵生年 */
export const TIMELINE_START = 1009;
/** 叙事终点：苏辙卒年 */
export const TIMELINE_END = 1112;

/** 卒年作为展示边界，不推定具体月日。 */
export function hasDied(id: PersonId, year: number) {
  return year >= PERSON_MAP[id].death.year;
}

/** 时间轴刻度（十年） */
export const TIMELINE_TICKS: number[] = (() => {
  const out: number[] = [];
  for (let y = 1010; y <= 1110; y += 10) out.push(y);
  return out;
})();

/* ------------------------------------------------------------------ */
/* 派生索引                                                            */
/* ------------------------------------------------------------------ */

/** 按人物分组、并按出发年份升序排列的线段 */
export const SEGMENTS_BY_PERSON: Record<PersonId, typeof JOURNEY_SEGMENTS> = {
  'su-xun': [],
  'su-shi': [],
  'su-zhe': [],
};

for (const seg of JOURNEY_SEGMENTS) {
  SEGMENTS_BY_PERSON[seg.personId].push(seg);
}
for (const id of PERSON_IDS) {
  SEGMENTS_BY_PERSON[id].sort(
    (a, b) => a.departure.year - b.departure.year || a.arrival.year - b.arrival.year,
  );
}

/**
 * 行程段的推进时序（**仅为可视化，不代表真实月日**）
 *
 * 行程数据只有「年」精度，同一人同一年内的多段行程本来分不出先后。为了让
 * 「嘉祐四年先自眉山到江陵、再由江陵北上开封」这类年内衔接能一步一步呈现，
 * 这里按录入顺序把同年出发的一组行程在该年内依次排开：
 *
 * 每段都分配非零的移动时间。同年多段按录入顺序划分展示区间，
 * 每个区间前 76% 用于行进，后 24% 在终点停留；跨年段保留到达年的边界。
 * 单段同年行程也会走完整条线，不再在年初瞬间抵达。
 *
 * 这套时序只用于时间轴推进、头像定位与路线显隐，**不得**据此称某段行程发生在
 * 某月某日。真实先后仍待编年史料核验。
 */
export interface SegmentTiming {
  /** 起点（含）：年，可为小数 */
  start: number;
  /** 终点（不含）：年，可为小数 */
  end: number;
  /** 终点停留的展示区间末端，同样不代表历史月日 */
  holdEnd: number;
}

export const SEGMENT_TIMING: Record<string, SegmentTiming> = (() => {
  const out: Record<string, SegmentTiming> = {};
  for (const id of PERSON_IDS) {
    const segments = SEGMENTS_BY_PERSON[id];
    let i = 0;
    while (i < segments.length) {
      const year = segments[i].departure.year;
      let j = i;
      while (j < segments.length && segments[j].departure.year === year) j += 1;
      const group = segments.slice(i, j);
      group.forEach((seg, k) => {
        const start = year + k / group.length;
        const slotEnd = year + (k + 1) / group.length;
        const crossYear = seg.arrival.year > year;
        out[seg.id] = {
          start,
          end: crossYear ? seg.arrival.year : start + (slotEnd - start) * .76,
          holdEnd: crossYear ? seg.arrival.year : slotEnd,
        };
      });
      i = j;
    }
  }
  return out;
})();

/** 每个人物的出身地（用于时间轴早于首段行程时的定位） */
export const BIRTH_PLACE_BY_PERSON: Record<PersonId, string> = {
  'su-xun': 'meishan',
  'su-shi': 'meishan',
  'su-zhe': 'meishan',
};

/** 地点 → 关联人物（去重） */
export const PLACES_BY_PERSON: Record<PersonId, Place[]> = {
  'su-xun': [],
  'su-shi': [],
  'su-zhe': [],
};
for (const place of PLACES) {
  for (const pid of place.relatedPersonIds) {
    PLACES_BY_PERSON[pid].push(place);
  }
}

/** 人物 → 本人作品（按年份升序），供人物档案的作品列表使用 */
export const WORKS_BY_PERSON: Record<PersonId, Work[]> = {
  'su-xun': [],
  'su-shi': [],
  'su-zhe': [],
};
for (const work of WORKS) {
  WORKS_BY_PERSON[work.authorId].push(work);
}
for (const id of PERSON_IDS) {
  WORKS_BY_PERSON[id].sort((a, b) => a.date.year - b.date.year);
}

/* ------------------------------------------------------------------ */
/* 时间轴核心逻辑                                                       */
/* ------------------------------------------------------------------ */

export interface PersonPosition {
  personId: PersonId;
  point: Point;
  /** in-transit=在途；settled=在治所/居所；pre=尚未启程 */
  state: 'pre' | 'in-transit' | 'settled';
  placeId: string;
  /** 在途时用于说明「自某地至某地」 */
  fromPlaceId?: string;
  toPlaceId?: string;
  /** 当前所在行程段 id：在途时用于让标记跟随该段实际绘制的曲线 */
  segmentId?: string;
  progress: number;
}

/**
 * 计算某人物在给定年份所处的位置。
 *
 * 年份可为小数：同一人同一年内的多段行程按 SEGMENT_TIMING 依次推进，
 * 故「先眉山→江陵、再江陵→开封」在时间轴上是一步步走完的，而不是同年一齐出现。
 */
export function getPersonPosition(personId: PersonId, year: number): PersonPosition {
  const birthPlaceId = BIRTH_PLACE_BY_PERSON[personId];
  const birthPlace = PLACE_MAP[birthPlaceId];
  const segments = SEGMENTS_BY_PERSON[personId];

  const traveled = segments.filter((s) => SEGMENT_TIMING[s.id].start <= year);
  if (traveled.length === 0) {
    return {
      personId,
      point: projectLonLat(birthPlace.coordinates),
      state: 'pre',
      placeId: birthPlaceId,
      progress: 0,
    };
  }

  const current = traveled[traveled.length - 1];
  const timing = SEGMENT_TIMING[current.id];
  const from = PLACE_MAP[current.fromPlaceId];
  const to = PLACE_MAP[current.toPlaceId];

  if (timing.end > year && timing.end > timing.start) {
    const span = timing.end - timing.start;
    const progress = Math.min(1, Math.max(0, (year - timing.start) / span));
    const a = projectLonLat(from.coordinates);
    const b = projectLonLat(to.coordinates);
    return {
      personId,
      point: { x: a.x + (b.x - a.x) * progress, y: a.y + (b.y - a.y) * progress },
      state: 'in-transit',
      placeId: current.toPlaceId,
      fromPlaceId: current.fromPlaceId,
      toPlaceId: current.toPlaceId,
      segmentId: current.id,
      progress,
    };
  }

  return {
    personId,
    point: projectLonLat(to.coordinates),
    state: 'settled',
    placeId: current.toPlaceId,
    segmentId: current.id,
    progress: 1,
  };
}

/** 某年份已经走过的线段 id 集合 */
export function getTraveledSegmentIds(year: number): Set<string> {
  const ids = new Set<string>();
  for (const seg of JOURNEY_SEGMENTS) {
    if (seg.departure.year <= year) ids.add(seg.id);
  }
  return ids;
}

/** 把地点坐标转换为投影点（缓存版） */
export const PLACE_POINTS: Record<string, Point> = PLACES.reduce<Record<string, Point>>(
  (acc, p) => {
    acc[p.id] = project(p.coordinates.lon, p.coordinates.lat);
    return acc;
  },
  {},
);

/** 数据说明：本阶段所有实体的核验状态统计，用于界面上的「数据说明」 */
export const DATA_STATUS_SUMMARY = (() => {
  const buckets = { verified: 0, 'needs-verification': 0, placeholder: 0 };
  const all = [...PLACES, ...JOURNEYS, ...EVENTS, ...WORKS, ...PEOPLE];
  for (const item of all) buckets[item.verification] += 1;
  return { ...buckets, total: all.length };
})();
