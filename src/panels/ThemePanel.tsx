import { PLACE_MAP, WORK_MAP } from '../data';
import { STORY_ARCHIVE, type Story } from '../data/stories';
import type { ThemeRoute } from '../data/themes';

interface Props {
  route: ThemeRoute;
  index: number;
  story: Story;
  onSelectStop: (index: number) => void;
  onPrev: () => void;
  onNext: () => void;
  onFinish: () => void;
  onOpenWork: (id: string) => void;
}

export default function ThemePanel({
  route, index, story, onSelectStop, onPrev, onNext, onFinish, onOpenWork,
}: Props) {
  const last = index >= route.stops.length - 1;
  return (
    <aside className="panel panel--theme" aria-label="主题路线">
      <header className="panel__head">
        <div>
          <p className="panel__eyebrow">主题路线　{index + 1} / {route.stops.length}</p>
          <h2 className="panel__title">{route.title}</h2>
          <p className="panel__subtitle">{route.meta}</p>
        </div>
      </header>
      <div className="panel__body">
        <p className="theme-panel__intro">{route.intro}</p>

        <ol className="theme-station-list" aria-label="路线站点">
          {route.stops.map((stop, i) => {
            const item = STORY_ARCHIVE[stop.key];
            if (!item) return null;
            const places = stop.placeIds.map(id => PLACE_MAP[id]?.name).filter(Boolean).join(' · ');
            return (
              <li key={stop.key}>
                <button
                  type="button"
                  className={`theme-station-list__item${i === index ? ' is-current' : ''}`}
                  aria-current={i === index ? 'step' : undefined}
                  onClick={() => onSelectStop(i)}
                >
                  <span className="theme-station-list__num">{i + 1}</span>
                  <span className="theme-station-list__main">
                    <span className="theme-station-list__meta"><time>{item.date}</time>{places && ` · ${places}`}</span>
                    <strong>{item.title}</strong>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <article className="theme-station">
          <p className="theme-station__where"><time>{story.date}</time> · {story.where}</p>
          <h3>{story.title}</h3>
          {story.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
          <aside><strong>余响</strong>{story.impact}</aside>
          {story.note && <small>{story.note}</small>}
        </article>

        {story.works && story.works.length > 0 && (
          <section className="panel__section">
            <h3 className="panel__section-title">相关诗文</h3>
            <div className="theme-work-links">
              {story.works.map(id => {
                const work = WORK_MAP[id];
                if (!work) return null;
                return (
                  <button type="button" key={id} onClick={() => onOpenWork(id)}>
                    <strong>{work.title}</strong>
                    <small>{work.excerpt || work.text}</small>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        <section className="panel__section">
          <h3 className="panel__section-title">史料与参考</h3>
          <p className="panel__empty">正文根据以下文献整理，“余响”为策展小结。</p>
          <ul className="theme-sources">
            {story.sources.map(name => <li key={name}>{name}</li>)}
          </ul>
        </section>

        <nav className="theme-nav" aria-label="主题路线导航">
          <button type="button" className="theme-nav__prev" disabled={index === 0} onClick={onPrev}>
            ‹ 上一站
          </button>
          {last ? (
            <button type="button" className="theme-nav__next" onClick={onFinish}>走完这条线</button>
          ) : (
            <button type="button" className="theme-nav__next" onClick={onNext}>下一站　→</button>
          )}
        </nav>
      </div>
    </aside>
  );
}
