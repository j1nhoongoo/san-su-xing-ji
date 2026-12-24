import { useEffect, useMemo, useRef, useState } from 'react';
import PersonAvatar from '../components/PersonAvatar';
import VerificationNotes from './VerificationNotes';
import { EVENT_MAP, JOURNEY_SEGMENTS, PLACE_MAP, PERSON_MAP, PERSON_IDS, SOURCE_MAP, WORK_MAP } from '../data';
import type { PersonId, Place, WorkType } from '../types';
import { dataStatusLabel, formatDate } from '../utils/date';
import { routeColorVar } from '../utils/style';

const WORK_TYPE_LABEL: Record<WorkType, string> = {
  shi: '诗',
  ci: '词',
  wen: '文',
  fu: '赋',
  other: '作品',
};

/**
 * 长原文的分段预览：截取前 maxSentences 句作折叠态，其余留待展开。
 *
 * 只在「原文够长」且「截断后确有可折叠的余文」时才返回结果；
 * 短文（各诗词、《记承天寺夜游》一类）整篇直出，不必多一个按钮。
 *
 * 断句以「。？！」为准，遇引号（「」/“”/‘’）内则不断，避免把引文拦腰截断。
 */
function splitHead(text: string, maxSentences = 3): { head: string; rest: string } | null {
  if (text.length < 200) return null;

  let quoteDepth = 0;
  let sentences = 0;
  let cut = -1;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '「' || ch === '“' || ch === '‘') {
      quoteDepth += 1;
    } else if (ch === '」' || ch === '”' || ch === '’') {
      quoteDepth = Math.max(0, quoteDepth - 1);
    } else if (quoteDepth === 0 && (ch === '。' || ch === '？' || ch === '！')) {
      sentences += 1;
      if (sentences === maxSentences) {
        cut = i + 1;
        break;
      }
    }
  }
  if (cut < 0) return null;

  // 句末紧跟的收尾引号一并留在预览内，免得预览末尾悬一个开引号
  while (cut < text.length && (text[cut] === '」' || text[cut] === '”' || text[cut] === '’')) {
    cut += 1;
  }

  const head = text.slice(0, cut);
  const rest = text.slice(cut).replace(/^\n+/, '');
  return rest.trim().length >= 40 ? { head, rest } : null;
}

/** 原文：长文默认只露前 3 句，点「展开」平滑放出余文，按钮随之切为「收起」 */
function WorkText({ text, initiallyOpen = false }: { text: string; initiallyOpen?: boolean }) {
  const [open, setOpen] = useState(initiallyOpen);
  const split = splitHead(text);

  if (!split) return <p className="work__text">{text}</p>;

  return (
    <>
      <p className="work__text">
        {split.head}
        <span className={`work__more${open ? ' is-open' : ''}`}>
          <span className="work__more-inner">{split.rest}</span>
        </span>
      </p>
      <button
        type="button"
        className="work__toggle"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        {open ? '收起全文' : '展开全文'}
      </button>
    </>
  );
}

interface Props {
  onOpenWork: (id:string)=>void;
  fullWorks?: (string | undefined)[];
  initialTab?: 'events' | 'works' | 'sources';
  place: Place;
  activePersonId: PersonId | 'all';
  onSelectEvent: (eventId: string) => void;
  onClose: () => void;
  onFocusPlace: (place: Place) => void;
  onSelectPerson: (personId: Place['relatedPersonIds'][number]) => void;
  /**
   * 自人物档案点选的作品：本面板打开后自动展开它并滚到跟前。
   * seq 逐次递增，使「收起后再点同一篇」同样能触发。
   */
  focusWork?: { id: string; seq: number } | null;
}

export default function PlacePanel({ onOpenWork,
  place,
  activePersonId,
  onSelectEvent,
  onClose,
  onFocusPlace,
  onSelectPerson,
  initialTab, fullWorks, focusWork,
}: Props) {
  const [tab, setTab] = useState<'events' | 'works' | 'sources'>(initialTab ?? (focusWork ? 'works' : 'events'));
  const bodyRef = useRef<HTMLDivElement>(null);
  const events = Object.values(EVENT_MAP).filter(e => e.placeIds.includes(place.id) && (activePersonId === 'all' || e.personIds.includes(activePersonId)));
  const works = place.workIds.map((id) => WORK_MAP[id]).filter(w => w && (activePersonId === 'all' || w.authorId === activePersonId));
  const stages = place.stageLabels;

  /* 点选作品跳转而来：展开目标作品并滚到它跟前。
     这里直接改 DOM 上 <details> 的 open，不接管其状态 —— 之后仍由用户自行开合。 */
  useEffect(() => {
    if (!focusWork) return;
    setTab('works');
    const el = bodyRef.current?.querySelector<HTMLDetailsElement>(
      `details[data-work-id="${focusWork.id}"]`,
    );
    if (!el) return;
    el.open = true;
    el.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [focusWork?.id]);

  /**
   * 三苏抵达该地的时间。
   *
   * 完全由已有行程数据推导：取所有「终点为此地」的行程段，按人物归并其抵达年份。
   * 保留已有日期精度与核验状态，不补月日，不把任命改写为抵达。
   * 此处展示三人全部已录到访，不随地图当前人物或年份隐藏。
   */
  const arrivals = useMemo(() => JOURNEY_SEGMENTS
    .filter(seg => seg.toPlaceId === place.id)
    .sort((a,b) => a.arrival.year - b.arrival.year || (a.arrival.month ?? 0) - (b.arrival.month ?? 0) || (a.arrival.day ?? 0) - (b.arrival.day ?? 0)), [place.id]);

  return (
    <aside className="panel panel--placard" aria-label="地点信息">
      <header className="panel__head panel__head--placard">
        <div className="panel__head-top">
          <p className="panel__eyebrow">地点档案</p>
          <button type="button" className="panel__close" onClick={onClose} aria-label="关闭面板">
            ✕
          </button>
        </div>
        <h2 className="panel__title">{place.name}</h2>
        <p className="panel__subtitle">
          {place.adminRegion}{place.songName !== place.name && !place.adminRegion.endsWith(place.songName) && <> · 宋称「{place.songName}」</>}
          <span className={`placard-stamp placard-stamp--${place.verification}`}>
            {dataStatusLabel(place.verification)}
          </span>
        </p>
      </header>

      <div className="detail-tabs" role="tablist" aria-label="地点资料分类">
        {(['events', 'works', 'sources'] as const).map((id, i) => <button type="button" key={id} id={`place-tab-${id}`} role="tab" aria-selected={tab === id} aria-controls={`place-panel-${id}`} onClick={() => setTab(id)}>{['地点概览', works.length ? '作品 · ' + works.length : '相关作品', '史料来源'][i]}</button>)}
      </div>
      <div className="panel__body" ref={bodyRef}>
        <div role="tabpanel" id={`place-panel-${tab}`} aria-labelledby={`place-tab-${tab}`}>
        <div hidden={tab !== 'events'}>
        <section className="panel__section place-introduction">
          <p className="panel__lead">{place.relationSummary}</p>
          <p className="panel__text">{place.description}</p>
          <p className="panel__subtitle">今地：{place.modernName.replace(/^今/, '')}</p>
          <button type="button" className="placard-locate" onClick={() => onFocusPlace(place)}>
            <span className="placard-locate__mark" aria-hidden="true">◎</span>在图上定位
          </button>
        </section>
        <section className="panel__section place-visits">
          <h3 className="panel__section-title">到访记录</h3>
          <p className="panel__empty">列出三人历年抵达记录，不限当前年份或所选人物。</p>
          <div className="place-visits__groups">
            {PERSON_IDS.map(pid => {
              const person = PERSON_MAP[pid];
              const visits = arrivals.filter(a => a.personId === pid);
              return (
                <details key={`${place.id}-${pid}`} className="place-visits__person" style={routeColorVar(person.color)}>
                  <summary>
                    <span className="place-visits__caret" aria-hidden="true">▸</span>
                    <PersonAvatar personId={pid} color={person.color} size={28} />
                    <span className="place-visits__name">{person.name}</span>
                    <span className="place-visits__count">{visits.length ? `${visits.length}条记录` : '暂无记录'}</span>
                  </summary>
                  <div className="place-visits__body">
                    {visits.length ? (
                      <ol className="place-visits__list">
                        {visits.map(a => (
                          <li key={a.id}>
                            <p className="place-visits__date">{formatDate(a.arrival)}</p>
                            <p className="panel__text">自{PLACE_MAP[a.fromPlaceId]?.name}到访</p>
                            <p className="panel__text">{a.reason}</p>
                            <p className="panel__empty">{dataStatusLabel(a.verification)}</p>
                          </li>
                        ))}
                      </ol>
                    ) : <p className="panel__empty">现有行程中暂无抵达此地的记录，不代表未曾到访。</p>}
                    <button type="button" className="btn-ghost" onClick={() => onSelectPerson(pid)}>查看{person.name}人物详情</button>
                  </div>
                </details>
              );
            })}
          </div>
          <p className="placard-meta__note">按已录日期先后排列；文献月日保留宋历标注。处分、任命与抵达分别核对。</p>
        </section>
        </div>
        <div hidden={tab !== 'works'}>
        <section className="panel__section">
          <h3 className="panel__section-title">相关作品</h3>
          <p className="panel__empty">{activePersonId === 'all' ? '三人' : PERSON_MAP[activePersonId].name}历年作品 · 关联此地不一定写于此地。点篇名展开。</p>
          {works.length === 0 ? (
            <p className="panel__empty">{activePersonId === 'all' ? '暂未收录相关资料。' : '当前人物暂无相关记录，可选“三人同行”查看其他人物。'}</p>
          ) : (
            <ul className="works">
              {works.map((w) => (
                <li key={w.id}>
                  <details className="work" data-work-id={w.id}>
                    <summary>
                      <span className="work__caret" aria-hidden="true">▸</span>
                      <span className="work__title">{w.title}</span>
                      <span className="work__date">{PERSON_MAP[w.authorId].name} · {WORK_TYPE_LABEL[w.type]} · {formatDate(w.date)}</span>
                      {w.placeNote && <span className="work__place-note">{w.placeNote}</span>}
                      {w.excerpt && <span className="work__abstract" style={routeColorVar(PERSON_MAP[w.authorId].color)}>{w.excerpt}</span>}
                    </summary>
                    <div className="work__body">
                      <button className="btn-ghost" onClick={()=>onOpenWork(w.id)}>读作品与人生经历 →</button>
                      <p className="work__label">原文</p>
                      {w.text ? (
                        <WorkText text={w.text} initiallyOpen={fullWorks?.includes(w.id)} />
                      ) : (
                        <p className="work__text work__text--pending">原文待补。</p>
                      )}


                      {w.review ? (
                        <>
                          <p className="work__review">
                            {w.review.attribution ? `「${w.review.text}」` : w.review.text}
                          </p>
                          <p className="work__review-src">
                            —— {w.review.attribution ?? '项目解读'}
                          </p>
                        </>
                      ) : (
                        null
                      )}

                      <div className="work__chips">
                        {w.emotions.map((e) => (
                          <span key={`e-${e}`} className="chip chip--soft">
                            {e}
                          </span>
                        ))}
                        {w.themes.map((t) => (
                          <span key={`t-${t}`} className="chip chip--soft chip--theme">
                            {t}
                          </span>
                        ))}
                      </div>

                      <p className="works__meta">{dataStatusLabel(w.verification)}</p>
                      <VerificationNotes entityIds={[w.id]} />
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel__section panel__section--split">
          <div>
            <h3 className="panel__section-title">情绪解读</h3>
            <div className="chip-row">
              {place.emotions.map((e) => (
                <span key={e} className="chip chip--soft">
                  {e}
                </span>
              ))}
            </div>
          </div>
          <div>
            <h3 className="panel__section-title">主题</h3>
            <div className="chip-row">
              {place.themes.map((t) => (
                <span key={t} className="chip chip--soft">
                  {t}
                </span>
              ))}
            </div>
          </div>
        </section>

        </div>
        <div hidden={tab !== 'events'}>
        <section className="panel__section">
          <h3 className="panel__section-title">人生阶段</h3>
          <ul className="list-plain">
            {stages.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </section>

        <section className="panel__section">
          <h3 className="panel__section-title">历史事件</h3>
          <p className="panel__empty">{activePersonId === 'all' ? '三人' : PERSON_MAP[activePersonId].name}相关 · 包含历年记录。事件涉及此地，不代表所有人都曾到场。</p>
          {events.length === 0 ? (
            <p className="panel__empty">{activePersonId === 'all' ? '暂未收录相关资料。' : '当前人物暂无相关记录，可选“三人同行”查看其他人物。'}</p>
          ) : (
            events.map((event) => (
              <details key={event.id} className="event">
                <summary>
                  <span className="event__title">{event.title}</span>
                  <span className="event__date">{formatDate(event.date)}</span>
                </summary>
                <p className="panel__subtitle">{event.personIds.map(id => PERSON_MAP[id].name).join(' · ')} · {dataStatusLabel(event.verification)}</p>
                <button type="button" className="btn-ghost" onClick={() => onSelectEvent(event.id)}>查看事件并定位</button>
                <dl className="event__body">
                  {event.background && <><dt>背景</dt><dd>{event.background}</dd></>}
                  {event.cause && <><dt>起因</dt><dd>{event.cause}</dd></>}
                  <dt>经过</dt>
                  <dd>{event.course}</dd>
                  <dt>结果</dt>
                  <dd>{event.result}</dd>
                  {event.significance && <><dt>意义</dt><dd>{event.significance}</dd></>}
                </dl>
              </details>
            ))
          )}
        </section>

        </div>
        <div hidden={tab !== 'sources'}>
        <p className="panel__empty">核验状态：{dataStatusLabel(place.verification)}。书目不是逐条核验的证明，未提供的卷页不作补写。</p>
        <VerificationNotes entityIds={[place.id]} />
        <section className="panel__section">
          <h3 className="panel__section-title">史料来源</h3>
          <p className="panel__empty">S 原始文献与正史 · A 学术研究 · B 机构及地方文史等资料 · C 查考线索。等级说明来源类型，不表示整条史事已核验。</p>
          <ul className="sources">
            {[...new Set([...place.sourceIds, ...events.flatMap(e => e.sourceIds), ...works.flatMap(w => w.sourceIds)])].map((sid) => {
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
        </div>
      </div>
    </aside>
  );
}
