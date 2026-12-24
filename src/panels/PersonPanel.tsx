import PersonAvatar from '../components/PersonAvatar';
import {
  BIRTH_PLACE_BY_PERSON,
  PLACE_MAP,
  SEGMENTS_BY_PERSON,
  SEGMENT_TIMING,
  SOURCE_MAP,
  EVENTS,
  WORKS_BY_PERSON,
  getPersonPosition, hasDied,
} from '../data';
import type { Person } from '../types';
import { dataStatusLabel, formatDate, rangeLabel } from '../utils/date';

interface Props {
  person: Person;
  year: number;
  allYears: boolean;
  onClose: () => void;
  onSelectPlace: (placeId: string) => void;
  /** 跳至某篇作品的创作地，并在该地点的「相关作品」中展开它 */
  onOpenWork: (workId: string) => void;
  onSelectEvent: (eventId: string) => void;
}

export default function PersonPanel({ person, year, allYears, onClose, onSelectPlace, onOpenWork, onSelectEvent }: Props) {
  const unborn = year < person.birth.year;
  const deceased = hasDied(person.id, year);
  const position = getPersonPosition(person.id, year);
  const ownWorks = WORKS_BY_PERSON[person.id];
  const currentPlace = PLACE_MAP[position.placeId];
  const traveled = SEGMENTS_BY_PERSON[person.id].filter(
    (s) => SEGMENT_TIMING[s.id].end <= year,
  ).length;
  const total = SEGMENTS_BY_PERSON[person.id].length;
  const activeStage = allYears ? undefined : person.lifeStages.find(
    (s) => s.start.year <= Math.floor(year) && s.end.year >= Math.floor(year),
  );
  const currentEvent = EVENTS.filter(
    (event) => event.personIds.includes(person.id)
      && (allYears || event.date.year <= Math.floor(year)),
  ).sort((a, b) => b.date.year - a.date.year)[0];

  return (
    <aside className="panel" aria-label="人物信息">
      <header className="panel__head">
        <div className="panel__head-main">
          <PersonAvatar
            personId={person.id}
            color={person.color}
            size={42}
            className="panel__avatar"
          />
          <div>
            <p className="panel__eyebrow">人物档案</p>
            <h2 className="panel__title">
              {person.name}
              <em className="panel__title-em">
                {person.courtesyName ? `字${person.courtesyName}` : ''}
                {person.pseudonym ? ` · 号${person.pseudonym}` : ''}
              </em>
            </h2>
            <p className="panel__subtitle">
              {formatDate(person.birth)} — {formatDate(person.death)}
            </p>
          </div>
        </div>
        <button type="button" className="panel__close" onClick={onClose} aria-label="关闭面板">
          ✕
        </button>
      </header>

      <div className="panel__body">
        {currentEvent && (
          <button
            type="button"
            className="person-current-event"
            style={{ borderColor: person.color }}
            onClick={() => onSelectEvent(currentEvent.id)}
            aria-label={`查看事件：${currentEvent.title}`}
          >
            <span className="person-current-event__label">{allYears ? '最晚事件' : '当前事件'}</span>
            <time>{currentEvent.date.year}</time>
            <span className="person-current-event__title">{currentEvent.title}</span>
            <span className="person-current-event__more" aria-hidden="true">▾</span>
          </button>
        )}
        <p className="panel__lead" style={{ borderColor: person.color }}>
          {person.tagline}
        </p>
        <p className="panel__text">{person.introduction}</p>

        {!allYears && <section className="panel__section">
          <h3 className="panel__section-title">
            {deceased ? '行迹回顾' : '当前年份所处'}（{Math.floor(year)}）
          </h3>
          {unborn ? <p className="panel__text">{person.name}尚未出生，生于{person.birth.year}年。下方可预览一生经历。</p> : <>
          <ul className="facts">
            <li>
              <span>{deceased ? '最后记录' : '位置'}</span>
              <strong>
                {position.state === 'pre'
                  ? `${PLACE_MAP[BIRTH_PLACE_BY_PERSON[person.id]].name}（尚未启程）`
                  : position.state === 'in-transit'
                    ? position.progress === 0 ? PLACE_MAP[position.fromPlaceId!].name + '（行程起点）' : `${PLACE_MAP[position.fromPlaceId!].name} → ${currentPlace.name} 途中`
                    : currentPlace.name}
              </strong>
            </li>
            <li>
              <span>人生阶段</span>
              <strong>{deceased ? person.death.year + ' 年卒' : activeStage ? activeStage.name : '—'}</strong>
            </li>
            <li>
              <span>已抵达</span>
              <strong>
                {traveled} / {total} 段
              </strong>
            </li>
          </ul>
          <button type="button" className="btn-ghost" onClick={() => onSelectPlace(position.placeId)}>
            {deceased ? '查看最后记录地点' : position.state === 'in-transit' ? '查看目的地' : '查看所在地点'}
          </button></>}
        </section>}

        <section className="panel__section">
          <h3 className="panel__section-title">人生阶段</h3>
          <ol className="stages">
            {person.lifeStages.map((stage) => {
              const isActive = activeStage?.id === stage.id;
              return (
                <li key={stage.id}>
                  <details className={`stage${isActive ? ' is-active' : ''}`} open={isActive}>
                    <summary className="stage__head">
                      <span className="stage__name">{stage.name}</span>
                      <span className="stage__period">{rangeLabel(stage.start, stage.end)}</span>
                    </summary>
                    <p className="stage__summary">{stage.summary}</p>
                    <div className="chip-row">
                      {stage.emotions.map((e) => (
                        <span key={e} className="chip chip--soft">
                          {e}
                        </span>
                      ))}
                    </div>
                    {stage.placeIds.length > 0 && (
                      <div className="chip-row">
                        {stage.placeIds.map((pid) => (
                          <button
                            key={pid}
                            type="button"
                            className="chip chip--place"
                            onClick={() => onSelectPlace(pid)}
                          >
                            {PLACE_MAP[pid]?.name ?? pid}
                          </button>
                        ))}
                      </div>
                    )}
                    <span className={`chip chip--status chip--${stage.verification}`}>
                      {dataStatusLabel(stage.verification)}
                    </span>
                  </details>
                </li>
              );
            })}
          </ol>
        </section>

        <section className="panel__section">
          <h3 className="panel__section-title">相关事件</h3>
          <div className="event-links">
            {EVENTS.filter(e => e.personIds.includes(person.id)).map(e => (
              <button key={e.id} type="button" onClick={() => onSelectEvent(e.id)}>
                <span>{e.title}</span><small>{formatDate(e.date)} · {dataStatusLabel(e.verification)}</small>
              </button>
            ))}
          </div>
        </section>

        <section className="panel__section">
          <h3 className="panel__section-title">收录作品</h3>
          {ownWorks.length === 0 ? (
            <p className="panel__empty">尚未录入{person.name}名下的作品。</p>
          ) : (
            <>
              <p className="work-jumps__hint">
                点篇名阅读，展开后可查看作者当时的经历。
              </p>
              <ul className="work-jumps">
                {ownWorks.map((work) => {
                  const place = work.placeId ? PLACE_MAP[work.placeId] : null;
                  return (
                    <li key={work.id}>
                      <details className="reader-work" data-work-id={work.id}>
                        <summary>
                          {work.title}
                          <small>{formatDate(work.date)} · {dataStatusLabel(work.verification)}</small>
                          <small>{work.placeNote ?? (place ? '关联地 · ' + place.name : '创作地待考')}</small>
                        </summary>
                        <p className="work__text">{work.text || (work.excerpt ? '摘录 · ' + work.excerpt : '原文待补充')}</p>
                        <button type="button" className="btn-ghost" onClick={() => onOpenWork(work.id)}>读作品与人生经历 →</button>
                      </details>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </section>

        <section className="panel__section">
          <h3 className="panel__section-title">史料来源</h3>
          <p className="panel__empty">S 原始文献与正史 · A 学术研究 · B 机构及地方文史等资料 · C 查考线索。等级说明来源类型，不表示整条史事已核验。</p>
          <ul className="sources">
            {person.sourceIds.map((sid) => {
              const source = SOURCE_MAP[sid];
              if (!source) return null;
              return (
                <li key={sid} className={`source source--${source.grade}`}>
                  <span className="source__grade">{source.grade}</span>
                  <div>
                    {source.url ? <a className="source__title" href={source.url} target="_blank" rel="noreferrer">{source.title} ↗</a> : <span className="source__title">{source.title}</span>}
                    <span className="source__kind">
                      {source.author ? `${source.author} · ` : ''}
                      {source.kind}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </aside>
  );
}
