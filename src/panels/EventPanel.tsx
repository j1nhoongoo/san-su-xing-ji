import { useState } from 'react';
import type { HistoricalEvent, PersonId } from '../types';
import { EVENTS, PERSON_MAP, PLACE_MAP, SOURCE_MAP, WORK_MAP } from '../data';
import { eventJourneySegments } from '../playback/journeyPlayback';
import { dataStatusLabel, formatDate } from '../utils/date';
import VerificationNotes from './VerificationNotes';

interface Props { onOpenWork:(id:string)=>void; initialTab?: 'events' | 'works' | 'sources'; event: HistoricalEvent; activePersonId: PersonId | 'all'; selectedSegmentId?: string; onSelectJourney: (id: string) => void; onSelectEvent: (id: string) => void; focusedPlaceId?: string; onSelectPlace: (id: string) => void; onClose: () => void; }
export default function EventPanel({onOpenWork,initialTab,event,activePersonId,selectedSegmentId,onSelectJourney,onSelectEvent,focusedPlaceId,onSelectPlace,onClose}:Props) {
  const [tab,setTab]=useState<string>(initialTab ?? 'events');
  const segments = eventJourneySegments(event.id);
  const tabs=[['events','生平事件'],['works','相关作品'],['sources','史料来源']];
  const sequence = EVENTS.filter(item => activePersonId === 'all' || item.personIds.includes(activePersonId))
    .sort((a, b) => a.date.year - b.date.year);
  const index = sequence.findIndex(item => item.id === event.id);
  const prev = index > 0 ? sequence[index - 1] : undefined;
  const next = index >= 0 ? sequence[index + 1] : undefined;
  return <aside className="panel" aria-label="事件详情" key={event.id}>
    <header className="panel__head"><div><p className="panel__eyebrow">事件档案</p><h2 className="panel__title">{event.title}</h2><p className="panel__subtitle">{event.personIds.map(id=>PERSON_MAP[id].name).join(' · ')}<br/><span className="event-date-gap"> · </span>{formatDate(event.date)}{event.endDate ? ` — ${formatDate(event.endDate)}` : ''}</p><span className={`chip chip--status chip--${event.verification}`}>{dataStatusLabel(event.verification)}</span></div><button type="button" className="panel__close" onClick={onClose} aria-label="关闭面板">×</button></header>
    <div className="detail-tabs" role="tablist" aria-label="事件资料分类">{tabs.map(([id,label])=><button key={id} id={`event-tab-${id}`} type="button" role="tab" aria-selected={tab===id} aria-controls={`event-panel-${id}`} onClick={()=>setTab(id)}>{label}</button>)}</div>
    <nav className="read-nav" aria-label="继续阅读">
      <button type="button" className="read-nav__prev" disabled={!prev} onClick={() => prev && onSelectEvent(prev.id)} aria-label={prev ? `上一篇：${prev.title}` : '已是第一篇'}>
        <span aria-hidden="true">‹</span> 上一篇
      </button>
      <button type="button" className="read-nav__next" disabled={!next} onClick={() => next && onSelectEvent(next.id)}>
        <span className="read-nav__next-label">继续阅读<span aria-hidden="true"> →</span></span>
        <small>{next ? `${next.date.year} · ${next.title}` : '已读完本组事件'}</small>
      </button>
    </nav>
    <div className="panel__body">
      <div role="tabpanel" id="event-panel-events" aria-labelledby="event-tab-events" hidden={tab!=='events'}>
        {event.locationNote && <p className="panel__empty">{event.locationNote}</p>}
        <p className="panel__text">{event.course}</p>
        <p className="panel__text">{event.result}</p>
        {segments.length > 0 && <section className="panel__section event-journeys">
          <h3 className="panel__section-title">相关行程</h3>
          <p className="panel__empty">点选行程，地图和年份将切换到抵达时。{activePersonId !== 'all' && segments.some(s => s.personId !== activePersonId) && '选择他人的行程将切回三人同行。'}</p>
          <div className="event-links">{segments.map(segment => <button type="button" key={segment.id} aria-pressed={selectedSegmentId===segment.id} onClick={()=>onSelectJourney(segment.id)}><span>{PERSON_MAP[segment.personId].name} · {PLACE_MAP[segment.fromPlaceId].name} → {PLACE_MAP[segment.toPlaceId].name}</span><small>抵达于 {formatDate(segment.arrival)} · {dataStatusLabel(segment.verification)}</small><span className="event-journeys__reason">{segment.reason}</span></button>)}</div>
        </section>}
        {event.placeIds.length > 0 && <section className="panel__section">
          <h3 className="panel__section-title">关联地点</h3>
          <div className="chip-row">{event.placeIds.map(id => (
            <button key={id} type="button" className={`chip chip--place${id === focusedPlaceId ? ' is-current' : ''}`} onClick={() => onSelectPlace(id)}>{PLACE_MAP[id].name}</button>
          ))}</div>
        </section>}
      </div>
      <div role="tabpanel" id="event-panel-works" aria-labelledby="event-tab-works" hidden={tab!=='works'}>{event.workIds.length ? event.workIds.map(id=>WORK_MAP[id]).filter(Boolean).map(w=><section className="panel__section" key={w.id}><h3>{w.title}</h3><button className="btn-ghost" onClick={()=>onOpenWork(w.id)}>读作品与人生经历 →</button><p className="panel__subtitle">{PERSON_MAP[w.authorId].name} · {formatDate(w.date)} · {dataStatusLabel(w.verification)}</p><p className="work__text">{w.text||w.excerpt||'相关资料待补充'}</p>{w.placeNote&&<p>{w.placeNote}</p>}<VerificationNotes entityIds={[w.id]} /></section>):<p className="panel__empty">相关资料待补充</p>}</div>
      <div role="tabpanel" id="event-panel-sources" aria-labelledby="event-tab-sources" hidden={tab!=='sources'}><p className="panel__empty">{dataStatusLabel(event.verification)} · 以下资料供查考，事件与行程分别核验。</p><VerificationNotes entityIds={[event.id, ...segments.map(segment => segment.id)]} />{event.sourceIds.map(id=>SOURCE_MAP[id]).filter(Boolean).map(s=><section className="panel__section" key={s.id}><h3>{s.url ? <a href={s.url} target="_blank" rel="noreferrer">{s.title} ↗</a> : s.title}</h3><p>{s.author} · {s.kind}</p>{s.note&&<p className="panel__text">{s.note}</p>}</section>)}</div>
    </div>
  </aside>;
}
