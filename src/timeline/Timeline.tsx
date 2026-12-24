import type { Story } from '../data/stories';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  EVENTS, JOURNEY_SEGMENTS, PLACE_MAP,
  PEOPLE,
  SEGMENTS_BY_PERSON,
  SEGMENT_TIMING,
  TIMELINE_END,
  TIMELINE_START,
  TIMELINE_TICKS,
  PERSON_IDS,
  PERSON_MAP,
  getPersonPosition, hasDied,
} from '../data';
import { eventPosition, journeyPositionLabel } from '../playback/journeyPlayback';
import type { PersonId } from '../types';
import { routeColorVar } from '../utils/style';

interface Props {
  guided: boolean;
  onMode: (guided: boolean) => void;
  stories: Story[];
  onRead: (story: Story) => void;
  endYear: number;
  year: number;
  allYears: boolean;
  selectedSegmentId?: string;
  selectedEventId: string | null;
  onSelectEvent: (id: string) => void;
  isPlaying: boolean;
  activePersonId: PersonId | 'all';
  onYearChange: (year: number) => void;
  onTogglePlay: () => void;
  onReset: () => void;
}

const SPAN = TIMELINE_END - TIMELINE_START;

function pct(year: number): number {
  return ((year - TIMELINE_START) / SPAN) * 100;
}

export default function Timeline({
  year, allYears, guided, onMode, stories, onRead, endYear,
  selectedEventId, selectedSegmentId,
  onSelectEvent,
  isPlaying,
  activePersonId,
  onYearChange,
  onTogglePlay,
  onReset,
}: Props) {
  const [storyList, setStoryList] = useState(false);
  const [eventsOpen, setEventsOpen] = useState(false);
  const eventsRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const visibleEvents = useMemo(
    () => EVENTS.filter(e => activePersonId === 'all' || e.personIds.includes(activePersonId))
      .sort((a, b) => a.date.year - b.date.year),
    [activePersonId],
  );

  // 密集年份优先保留选中事件和卒年。所有记录都可由同一个重要事件菜单进入。
  const marks = useMemo(() => {
    const points = visibleEvents.map(event => ({
      event, position: eventPosition(event.id, activePersonId).position,
    }));
    const rank = (item: typeof points[number]) => item.event.id === selectedEventId ? 0
      : item.event.personIds.some(id => PERSON_MAP[id].death.year === item.event.date.year) ? 1 : 2;
    const keep: typeof points = [];
    for (const point of points.sort((a,b) => rank(a) - rank(b))) {
      if (keep.every(other => Math.abs(other.position - point.position) >= 1.3)) keep.push(point);
    }
    return keep.sort((a,b) => a.position - b.position);
  }, [visibleEvents, activePersonId, selectedEventId]);

  const onMark = marks.some(mark => Math.abs(mark.position - year) < 1e-6);

  useEffect(() => {
    if (!eventsOpen) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !eventsRef.current?.contains(event.target)) {
        setEventsOpen(false);
      }
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [eventsOpen]);

  useEffect(() => setEventsOpen(false), [activePersonId, isPlaying]);

  const stop = JOURNEY_SEGMENTS.find(s => s.id === selectedSegmentId && s.eventId === selectedEventId);
  const selected = visibleEvents.find(e => e.id === selectedEventId);
  const stopLabel = stop && selected && (stop.arrival.year !== selected.date.year ||
    Math.abs(eventPosition(selected.id, activePersonId).position - year) > 1e-6)
    ? PERSON_MAP[stop.personId].name + '抵达' + PLACE_MAP[stop.toPlaceId].name : null;
  /** 当前年份正在发生（或已进入）的历史事件，用作叙事提示 */
  const activeEvents = useMemo(
    () =>
      visibleEvents.filter(
        (e) => selectedEventId ? e.id === selectedEventId : e.date.year === Math.floor(year),
      ).map((e) => e.title),
    [visibleEvents, selectedEventId, year],
  );
  const ended = year >= endYear;
  const memorial = PEOPLE.find(p => p.death.year === Math.floor(year)
    && (activePersonId === 'all' || activePersonId === p.id));
  const traveling = PERSON_IDS.filter(id => year >= PERSON_MAP[id].birth.year && !hasDied(id, year) && getPersonPosition(id, year).state === 'in-transit');
  const sharedTrip = traveling.length === PERSON_IDS.length && traveling.every(id => {
    const position = getPersonPosition(id, year);
    const first = getPersonPosition(traveling[0], year);
    return position.fromPlaceId === first.fromPlaceId && position.toPlaceId === first.toPlaceId;
  });
  const journeyLabel = activePersonId !== 'all'
    ? journeyPositionLabel(activePersonId, year)
    : sharedTrip ? journeyPositionLabel(traveling[0], year).replace(PERSON_MAP[traveling[0]].name, '三苏同行')
    : traveling.length ? traveling.map(id => journeyPositionLabel(id, year)).join('；') : '当前无在途行程';

  return (
    <section className="timeline" aria-label="时间轴">
      <div className="timeline__head">
        <div className="play-tools">
        <button
          type="button"
          className="timeline__play"
          onClick={onTogglePlay}
          aria-pressed={isPlaying}
          title={isPlaying ? '暂停行迹（空格）' : '播放行迹（空格）'}
          aria-label={allYears ? '播放时间轴，从1056年三苏出蜀开始' : isPlaying ? '暂停时间轴' : ended ? '重新播放时间轴' : '播放时间轴'}
        >
          {isPlaying ? '暂停' : ended ? '重播' : '播放'}
        </button>
        <label className="story-mode">
          <span aria-hidden="true">{guided ? '导览' : '连续'} ▾</span>
          <select aria-label="播放方式" value={guided ? 'guide' : 'continuous'}
            onChange={e=>onMode(e.target.value === 'guide')}>
            <option value="guide">行迹导览 · 故事处暂停</option>
            <option value="continuous">连续播放 · 不中断</option>
          </select>
        </label>
        </div>
        <div
          className="timeline__event-picker"
          ref={eventsRef}
          onBlur={event => {
            if (!event.currentTarget.contains(event.relatedTarget)) setEventsOpen(false);
          }}
          onKeyDown={event => {
            if (event.key === 'Escape' && eventsOpen) {
              event.stopPropagation();
              setEventsOpen(false);
              triggerRef.current?.focus();
            }
          }}
        >
          <button
            type="button"
            className="timeline__events-toggle"
            ref={triggerRef}
            aria-expanded={eventsOpen}
            aria-controls="timeline-important-events"
            onClick={() => {setStoryList(false); setEventsOpen(open => !open);}}
          >
            重要事件<span className="timeline__events-arrow" aria-hidden="true">▾</span>
          </button>
          <div
            className="timeline__events"
            id="timeline-important-events"
            role="region"
            aria-label="重要事件列表"
            hidden={!eventsOpen}
          >
            <div className="story-tabs">
              <button aria-pressed={!storyList} onClick={()=>setStoryList(false)}>事件年表</button>
              <button aria-pressed={storyList} onClick={()=>setStoryList(true)}>导览故事 · {stories.length}</button>
            </div>
            {storyList ? stories.map(story => (
              <button type="button" key={story.title} onClick={()=>{
                setEventsOpen(false);
                triggerRef.current?.focus();
                onRead(story);
              }}>
                <span aria-hidden="true">◆</span><time>{story.date.slice(0,4)}</time><span>{story.title}</span>
              </button>
            )) : <>
            <p className="event-scope">{activePersonId === 'all' ? '三人合计' : PERSON_MAP[activePersonId].name + '相关'} · {visibleEvents.length} 件{activePersonId !== 'all' && '（选“三人同行”看全部）'}</p>
            {visibleEvents.map(event => (
              <button
                type="button"
                key={event.id}
                aria-pressed={selectedEventId === event.id}
                onClick={() => {
                  onSelectEvent(event.id);
                  setEventsOpen(false);
                  triggerRef.current?.focus();
                }}
              >
                <span aria-hidden="true">◆</span>
                <time>{event.date.year}</time>
                <span className="timeline__event-title">{event.title}</span>
              </button>
            ))}</>}
          </div>
        </div>
        <div className="timeline__year">
          {/* 年份是阅读刻度，实际播放与拖动均保留连续行程进度。 */}
          <span className="timeline__year-value">{allYears ? '全时期' : Math.floor(year)}</span>
          {!allYears && <span className="timeline__year-unit">年</span>}
        </div>
        <div className="timeline__era">
          {allYears ? '播放从 1056 年三苏出蜀开始' : stopLabel ?? (selectedEventId ? activeEvents[0] : ended ? '行迹终卷' : memorial ? memorial.name + '卒' : activeEvents.length ? '本年 · ' + activeEvents.join(' · ') : '')}
        </div>
        <button type="button" className="timeline__reset" onClick={onReset}>
          {!allYears ? '全时期' : activePersonId === 'all' ? '从1009年' : '从生年'}
        </button>
      </div>
      <div className="timeline__journey-status"><span>{allYears ? '点选年份或事件，查看当时的人物位置' : ended ? (activePersonId === 'all' ? '苏辙卒 · 三苏行迹至此终卷' : PERSON_MAP[activePersonId].name + '行迹已结束') : journeyLabel}</span><small>行程示意 · 不代表真实月日或道路</small></div>
      <div className="timeline__grid">
        <div className="timeline__label-col" aria-hidden="true">
          <div className="timeline__label-spacer" />
          {PEOPLE.map((p) => (
            <div
              key={p.id}
              className={`timeline__person-label${!allYears && hasDied(p.id, year) ? ' is-deceased' : ''}${activePersonId === p.id ? ' is-active' : ''}`}
              style={routeColorVar(p.color)}
            >
              {p.name}{!allYears && hasDied(p.id, year) && <small className="death-note"><span>已</span>卒</small>}
            </div>
          ))}
        </div>

        <div className="timeline__area">
          <div className="timeline__axis">
            {TIMELINE_TICKS.map((t) => (
              <span key={t} className="timeline__tick" style={{ left: `${pct(t)}%` }}>
                <i />
                <em>{t}</em>
              </span>
            ))}
            {marks.map(({event: e, position}, i) => {
              // 两个相邻年份共用的空间有限，把点击范围分别伸向左右。
              const nearNext = marks[i+1]?.position - position < 2 && position !== TIMELINE_START;
              const nearPrev = position - marks[i-1]?.position < 2;
              return (
                <button type="button" key={e.id}
                  className="timeline__event-mark"
                  data-side={position === TIMELINE_END || nearNext ? 'left' : nearPrev ? 'right' : undefined}
                  style={{left: pct(position) + '%'}}
                  aria-label={e.date.year + '年 · ' + e.title}
                  aria-pressed={selectedEventId === e.id && Math.abs(position - year) < 1e-6}
                  title={e.date.year + '年 · ' + e.title}
                  onClick={() => onSelectEvent(e.id)}
                ><i aria-hidden="true" /></button>
              );
            })}
          </div>

          <div className="timeline__bars">
            {PEOPLE.map((person) => {
              const left = pct(person.birth.year);
              const width = pct(person.death.year) - left;
              const segments = SEGMENTS_BY_PERSON[person.id];
              return (
                <div
                  key={person.id}
                  className={`timeline__track${!allYears && hasDied(person.id, year) ? ' is-deceased' : ''}${activePersonId === person.id ? ' is-active' : ''}${
                    activePersonId !== 'all' && activePersonId !== person.id ? ' is-dimmed' : ''
                  }`}
                  style={routeColorVar(person.color)}
                >
                  <div
                    className="timeline__life"
                    style={{ left: `${left}%`, width: `${width}%` }}
                  />
                  {segments.map((seg) => (
                    <span
                      key={seg.id}
                      className={`timeline__dot${
                        allYears || SEGMENT_TIMING[seg.id].end <= year ? ' is-passed' : ''
                      }`}
                      style={{ left: `${pct(SEGMENT_TIMING[seg.id].end)}%` }}
                      title={`${seg.arrival.year}年抵达 · ${seg.reason}`}
                    />
                  ))}
                </div>
              );
            })}
          </div>

          {!allYears && <div className="timeline__playhead" style={{ left: `${pct(year)}%` }}>
            {!onMark && <i />}
          </div>}

          <input
            className="timeline__range"
            type="range"
            min={TIMELINE_START}
            max={TIMELINE_END}
            step={.001}
            value={year}
            onClick={e => { if (allYears) onYearChange(e.currentTarget.valueAsNumber); }}
            onChange={(e) => onYearChange(Number(e.target.value))}
            onKeyDown={event => {
              const delta = event.key === 'ArrowRight' || event.key === 'ArrowUp' ? .05 : event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -.05 : event.key === 'PageUp' ? 1 : event.key === 'PageDown' ? -1 : 0;
              if (delta) { event.preventDefault(); onYearChange(Math.max(TIMELINE_START, Math.min(TIMELINE_END, year + delta))); }
            }}
            aria-label="年份"
            aria-valuetext={allYears ? '全时期，调整以选择年份' : `${Math.floor(year)}年，${journeyLabel}，年内行程进度为示意`}
          />
        </div>
      </div>
    </section>
  );
}
