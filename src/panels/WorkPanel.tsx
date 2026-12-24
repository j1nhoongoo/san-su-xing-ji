import { useRef } from 'react';
import type { Work } from '../types';
import { SOURCE_MAP } from '../data';
import { genres, workGuide } from '../data/workGuide';
import { dataStatusLabel, formatDate } from '../utils/date';
import VerificationNotes from './VerificationNotes';

interface Props {
  work: Work;
  onPlace: (id:string)=>void;
  onEvent: (id:string)=>void;
  onPerson: ()=>void;
  onMap: ()=>void;
  compact:boolean;
}
export default function WorkPanel({work, onPlace, onEvent, onPerson, onMap, compact}:Props) {
  const original = useRef<HTMLHeadingElement>(null);
  const {person,stage,place,extra,events,relation,year} = workGuide(work);
  return <aside className="panel poem-panel" aria-label="诗文详情">
    <div className="panel__body">
      <header>
        <p className="poem-byline"><button onClick={onPerson}>{person.name}{work.id==='w-bianjianlun'?'（传）':''} ›</button> · {genres[work.type]} · {dataStatusLabel(work.verification)}
          <button type="button" onClick={()=>{original.current?.scrollIntoView({block:'start'}); original.current?.focus({preventScroll:true});}}>读原文 ↓</button>
        </p>
        <h2 className="panel__title">{work.title}</h2>
        <p className="panel__subtitle">{formatDate(work.date)}</p>
        {year===null && <p className="panel__empty">时间轴保留全时期。</p>}
      </header>
      <section className="panel__section">
        {place && <div className="poem-place">{relation} <button onClick={()=>onPlace(place.id)}>{place.name} ›</button>
          {compact && <button onClick={onMap}>查看地图</button>}</div>}
        {extra.note && <p className="panel__text">{extra.note}</p>}
        {work.placeNote && <p className="panel__text">{work.placeNote}</p>}
        {extra.noPin && <p className="panel__empty">图中暂无此处点位，不标注创作地。</p>}
        {!place && !extra.noPin && <p className="panel__empty">地图不作定位。</p>}
        {stage && <><h3 className="panel__section-title">人生阶段 · {stage.name}</h3>
          <p className="panel__text">{stage.summary}</p></>}
        {events.length>0 && <><h3 className="panel__section-title">相关经历</h3>
          <div className="explore-events">{events.map(e=><button key={e.id} onClick={()=>onEvent(e.id)}>
            <time>{e.date.year}</time>{e.title}<span aria-hidden="true">→</span>
          </button>)}</div></>}
      </section>
      <section className="panel__section">
        <h3 className="panel__section-title" ref={original} tabIndex={-1}>作品原文</h3>
        <p className="work__text">{work.text || work.excerpt || '相关资料待补充'}</p>
      </section>
      {work.review && <section className="panel__section">
        <h3 className="panel__section-title">{work.review.attribution?'作品评语':'项目解读'}</h3>
        <p className="panel__text">{work.review.text}</p>
        {work.review.attribution && <p className="panel__subtitle">—— {work.review.attribution}</p>}
      </section>}
      <section className="panel__section">
        <h3 className="panel__section-title">史料来源与参考</h3>
        <p className="panel__empty">原文及系年尚待逐篇校勘，下列书目供查考。</p>
        <VerificationNotes entityIds={[work.id]} />
        {work.sourceIds.map(id=>SOURCE_MAP[id]).filter(Boolean).map(s=>
          <p className="panel__text" key={s.id}>{s.url?<a target="_blank" rel="noreferrer" href={s.url}>{s.title} ↗</a>:s.title} · {s.author}</p>)}
        {extra.reading && <a href={extra.reading[1]} target="_blank" rel="noreferrer">{extra.reading[0]} ↗</a>}
      </section>
    </div>
  </aside>;
}
