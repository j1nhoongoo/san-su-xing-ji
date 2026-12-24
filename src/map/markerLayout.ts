import { BIRTH_PLACE_BY_PERSON, PERSON_IDS, PERSON_MAP, PLACE_POINTS, SEGMENTS_BY_PERSON, SEGMENT_TIMING } from '../data';
import type { PersonId } from '../types';

const GAP = 34; // 30px portrait + 4px separation
type Stop = { key: string; place: string; arrival: number; departure: number; person: PersonId };
const previousStop = new Map<string, string>();

// A stop keeps its slot for its whole duration, even when another person
// starts moving or dies. Equal arrivals use the stable PERSON_IDS order.
const stops = PERSON_IDS.flatMap(person => {
  const segments = SEGMENTS_BY_PERSON[person];
  const visits: Stop[] = [{
    key: person, person, place: BIRTH_PLACE_BY_PERSON[person],
    arrival: PERSON_MAP[person].birth.year,
    departure: segments.length ? SEGMENT_TIMING[segments[0].id].start : PERSON_MAP[person].death.year,
  }];
  segments.forEach((segment, i) => {
    const next = segments[i + 1];
    previousStop.set(segment.id, visits[i].key);
    visits.push({
      key: segment.id, person, place: segment.toPlaceId,
      arrival: SEGMENT_TIMING[segment.id].end,
      departure: next ? SEGMENT_TIMING[next.id].start : PERSON_MAP[person].death.year,
    });
  });
  return visits;
}).sort((a,b) => a.arrival - b.arrival);

export function createMarkerLayout(pxPerUnit: number) {
  const slots = new Map<string, number>();
  const present: Stop[] = [];
  for (const stop of stops) {
    const point = PLACE_POINTS[stop.place];
    const blocked: [number, number][] = [];
    for (let i = present.length - 1; i >= 0; i--) {
      const other = present[i];
      if (other.departure <= stop.arrival) { present.splice(i, 1); continue; }
      if (other.person === stop.person) continue;
      const anchor = PLACE_POINTS[other.place];
      const dx = (anchor.x - point.x) * pxPerUnit;
      if (Math.abs(dx) >= GAP) continue;
      const y = (anchor.y - point.y) * pxPerUnit + slots.get(other.key)!;
      const clearance = Math.sqrt(GAP * GAP - dx * dx);
      blocked.push([y - clearance, y + clearance]);
    }
    // Nearest free vertical position. Only the arriving marker is adjusted.
    const options = [0, ...blocked.flat()].sort((a,b) => Math.abs(a) - Math.abs(b));
    const offset = options.find(y => blocked.every(([lo,hi]) => y <= lo || y >= hi)) ?? 0;
    slots.set(stop.key, offset);
    present.push(stop);
  }
  return (person: PersonId, segmentId: string | undefined, progress: number) => {
    if (!segmentId) return slots.get(person) ?? 0;
    const from = slots.get(previousStop.get(segmentId)!) ?? 0;
    const to = slots.get(segmentId) ?? 0;
    // No frame history or CSS lag. Seeking and playback use the same curve.
    const t = progress * progress * (3 - 2 * progress);
    return from + (to - from) * t;
  };
}
