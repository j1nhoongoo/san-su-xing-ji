import PersonAvatar from '../components/PersonAvatar';
import Legend from './Legend';
import type { GeographyLayers } from '../map/layers';
import type { RouteMode } from '../map/RouteLayer';
import {
  BIRTH_PLACE_BY_PERSON, EVENTS, PEOPLE, PLACE_MAP, SEGMENTS_BY_PERSON,
  getPersonPosition, hasDied,
} from '../data';
import { THEMES } from '../data/themes';
import type { Person, PersonId } from '../types';
import { routeColorVar } from '../utils/style';

interface Props {
  year: number;
  allYears: boolean;
  activePersonId: PersonId | 'all';
  onSelectPerson: (id: PersonId | 'all') => void;
  onSelectEvent: (id: string) => void;
  onStartTheme: (routeId: string) => void;
  layers: GeographyLayers;
  showRoutes: boolean;
  routeMode: RouteMode;
  onToggleLayer: (key: keyof GeographyLayers) => void;
  onToggleRoutes: () => void;
  onRouteModeChange: (mode: RouteMode) => void;
}

const QUICK_EVENTS = ['ev-chushu', 'ev-wutai', 'ev-huangzhou'];

/** 该人物在指定年份（或全时期）最近发生的一件已有记录的事件。 */
function latestEvent(personId: PersonId, year: number, allYears: boolean) {
  return EVENTS.filter(event => event.personIds.includes(personId)
    && (allYears || event.date.year <= Math.floor(year)))
    .sort((a, b) => b.date.year - a.date.year)[0];
}

function statusFor(person: Person, year: number): string {
  if (year < person.birth.year) return `尚未出生 · ${person.birth.year} 年生`;
  if (hasDied(person.id, year)) return `${person.death.year} 年卒`;
  const position = getPersonPosition(person.id, year);
  if (position.state === 'in-transit') {
    return `${PLACE_MAP[position.fromPlaceId!].name} → ${PLACE_MAP[position.toPlaceId!].name} · 途中`;
  }
  if (position.state === 'pre') return `${PLACE_MAP[BIRTH_PLACE_BY_PERSON[person.id]].name} · 尚未启程`;
  return `${PLACE_MAP[position.placeId].name} · 停留`;
}

export default function LivePanel({
  year, allYears, activePersonId, onSelectPerson, onSelectEvent, onStartTheme,
  layers, showRoutes, routeMode, onToggleLayer, onToggleRoutes, onRouteModeChange,
}: Props) {
  return (
    <aside className="panel panel--live" aria-label="三苏行迹">
      <header className="panel__head">
        <div>
          <p className="panel__eyebrow">三苏行迹</p>
          <h2 className="panel__title">三人总览</h2>
          <p className="panel__subtitle">{allYears ? '全时期 · 点播放跟随人物移动' : `${Math.floor(year)} 年 · 随行迹同步`}</p>
        </div>
        {activePersonId !== 'all' && (
          <button type="button" className="roster__all" onClick={() => onSelectPerson('all')}>三人同行</button>
        )}
      </header>
      <div className="panel__body">
        <ul className="roster">
          {PEOPLE.map(person => {
            const event = latestEvent(person.id, year, allYears);
            const status = allYears
              ? `${PLACE_MAP[BIRTH_PLACE_BY_PERSON[person.id]].name}启程 · 一生 ${SEGMENTS_BY_PERSON[person.id].length} 段行迹`
              : statusFor(person, year);
            const inactive = !allYears && (year < person.birth.year || hasDied(person.id, year));
            return (
              <li key={person.id}>
                <button
                  type="button"
                  className={`roster__card${inactive ? ' is-inactive' : ''}${activePersonId === person.id ? ' is-active' : ''}`}
                  style={routeColorVar(person.color)}
                  onClick={() => onSelectPerson(person.id)}
                  aria-label={`查看${person.name}详情`}
                >
                  <span className="roster__avatar">
                    <PersonAvatar personId={person.id} color={person.color} size={44} />
                  </span>
                  <span className="roster__main">
                    <span className="roster__name">
                      {person.name}
                      {!allYears && hasDied(person.id, year) && <small>已故</small>}
                      {!allYears && year < person.birth.year && <small>未出生</small>}
                    </span>
                    <span className="roster__place">{status}</span>
                    {event && (
                      <span className="roster__event">
                        <time>{event.date.year}</time>{event.title}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <section className="panel__section panel__section--themes">
          <h3 className="panel__section-title">主题路线</h3>
          <div className="theme-list">
            {THEMES.map(theme => (
              <button
                type="button"
                key={theme.id}
                className="theme-card"
                onClick={() => onStartTheme(theme.id)}
                aria-label={`开始主题路线：${theme.title}`}
              >
                <span className="theme-card__meta">{theme.meta}</span>
                <strong className="theme-card__title">{theme.title}</strong>
                <span className="theme-card__intro">{theme.intro}</span>
                <span className="theme-card__go">{theme.stops.length} 站 · 沿这条线走 <span aria-hidden="true">→</span></span>
              </button>
            ))}
          </div>
        </section>
        <section className="panel__section">
          <h3 className="panel__section-title">从这里读起</h3>
          <div className="explore-events">
            {QUICK_EVENTS.map(id => (
              <button type="button" key={id} onClick={() => onSelectEvent(id)}>
                <time>{EVENTS.find(event => event.id === id)?.date.year}</time>
                {EVENTS.find(event => event.id === id)?.title}
                <span aria-hidden="true">→</span>
              </button>
            ))}
          </div>
        </section>
        <section className="panel__section panel__section--legend" id="map-layers">
          <h3 className="panel__section-title">行迹显示</h3>
          <Legend allYears={allYears} year={year} layers={layers} showRoutes={showRoutes} routeMode={routeMode}
            onToggleLayer={onToggleLayer} onToggleRoutes={onToggleRoutes} onRouteModeChange={onRouteModeChange} />
        </section>
      </div>
    </aside>
  );
}
