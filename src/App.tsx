import StoryDialog from './components/StoryDialog';
import { STORY_ARCHIVE, storiesFor, type Story } from './data/stories';
import { THEME_MAP } from './data/themes';
import { useCatalogue } from './components/WorkCatalogue';
import WorkPanel from './panels/WorkPanel';
import { workGuide } from './data/workGuide';
import { useLayoutEffect, useEffect, useMemo, useRef, useState } from 'react';
import Navigation from './components/Navigation';
import { BIRTH_PLACE_BY_PERSON, EVENT_MAP, JOURNEY_SEGMENTS, PERSON_IDS, PERSON_MAP, PLACE_MAP, PLACE_POINTS, SEGMENT_TIMING, TIMELINE_END, TIMELINE_START, WORK_MAP } from './data';
import { advanceJourneyPlayback, eventPosition, nextJourneyStop, travelCaption } from './playback/journeyPlayback';
import HistoricalMap from './map/HistoricalMap';
import type { RouteMode } from './map/RouteLayer';
import { useMapViewport } from './map/useMapViewport';
import type { GeographyLayers } from './map/layers';
import PersonPanel from './panels/PersonPanel';
import PlacePanel from './panels/PlacePanel';
import EventPanel from './panels/EventPanel';
import LivePanel from './panels/LivePanel';
import ThemePanel from './panels/ThemePanel';
import Timeline from './timeline/Timeline';
import type { PersonId, Place } from './types';

/** 筛选控制地图，selection 是各详情入口共用的唯一选择状态。 */
type PanelTab = 'events' | 'works' | 'sources';
type Selection = {kind:'work'; workId:string; placeId?:string} | { kind: 'overview' } | { kind: 'person'; personId: PersonId } | { kind: 'place'; placeId: string; workId?: string } | { kind: 'event'; eventId: string; placeId?: string; segmentId?: string } | { kind: 'theme'; routeId: string; index: number };
// The event marker can point to arrival. Playback starts at departure instead.
const departureYear = EVENT_MAP['ev-chushu'].date.year;
export default function App({ active = true, request }: { active?: boolean; request: {id:string}|null }) {
  const catalogue = useCatalogue();
  const handled = useRef<typeof request>(null);
  useEffect(()=>{if(catalogue.open) setPlaying(false);},[catalogue.open]);
  const svgRef = useRef<SVGSVGElement>(null);
  const viewport = useMapViewport(svgRef);
  const [compact, setCompact] = useState(() => window.matchMedia('(max-width: 1100px)').matches);
  const [drawer, setDrawer] = useState<'details' | null>(null);
  const [activePersonId, setActivePersonId] = useState<PersonId | 'all'>('all');
  const [selection, setSelection] = useState<Selection>({kind: 'overview'});
  const [hoveredPlaceId, setHoveredPlaceId] = useState<string | null>(null);
  const [cursor, setYear] = useState<number | null>(null);
  const allYears = cursor === null;
  const year = cursor ?? departureYear;
  const routeYear = cursor ?? TIMELINE_END;
  const [isPlaying, setPlaying] = useState(false);
  const [showRoutes, setShowRoutes] = useState(true);
  const [routeMode, setRouteMode] = useState<RouteMode>('all');
  const [layers, setLayers] = useState<GeographyLayers>({sinica: true, labels: true, base: false, baseLabels: false, territory: false, territoryLabels: false});
  useEffect(() => {
    const query = window.matchMedia('(max-width: 1100px)');
    const sync = () => { setCompact(query.matches); setDrawer(null); };
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);
  const [guided, setGuided] = useState(true);
  const [reading, setReading] = useState<{story: Story; automatic: boolean} | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [shortcutHint, setShortcutHint] = useState(false);
  const stories = useMemo(() => storiesFor(activePersonId), [activePersonId]);
  const caption = useMemo(() => (isPlaying && !allYears ? travelCaption(year, activePersonId) : null), [isPlaying, allYears, year, activePersonId]);
  const endYear = activePersonId === 'all' ? TIMELINE_END : PERSON_MAP[activePersonId].death.year;
  const seen = useRef(new Set<Story>());
  const playPosition = useRef(year);
  useLayoutEffect(() => { playPosition.current = year; }, [year]);
  useEffect(() => {
    if (!active) { setPlaying(false); setReading(null); }
    if (!isPlaying) setHint(null);
  }, [active,isPlaying]);
  useEffect(() => {
    if (!hint) return;
    const timer = window.setTimeout(() => setHint(null), 3000);
    return () => window.clearTimeout(timer);
  }, [hint]);
  useEffect(() => {
    if (!isPlaying || !active) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const hints = ['ev-reform','ev-xuzhou','ev-west-lake','ev-shangshu','ev-shi-death']
      .filter(id => activePersonId === 'all' || EVENT_MAP[id].personIds.includes(activePersonId))
      .map(id => ({id, at:eventPosition(id,activePersonId).position}));
    let frame = 0, last = performance.now(), stopElapsed = 0;
    const tick = (now: number) => {
      frame = window.requestAnimationFrame(tick);
      if (now - last < 30) return;
      const elapsed = Math.min(64, now - last);
      last = now;
      stopElapsed += elapsed;
      if (reduced.matches && stopElapsed < 900) return;
      stopElapsed = 0;
      const from = playPosition.current;
      const to = Math.min(endYear, reduced.matches ? nextJourneyStop(from) : advanceJourneyPlayback(from, elapsed));
      const story = stories.find(item => from < item.at && item.at <= to && !seen.current.has(item));
      if (story && guided) {
        seen.current.add(story);
        setYear(story.at);
        setPlaying(false);
        setReading({story, automatic:true});
        window.cancelAnimationFrame(frame);
        return;
      }
      const tip = hints.find(item => from < item.at && item.at <= to);
      if (tip) setHint(tip.id);
      playPosition.current = to;
      setYear(to);
      if (to >= endYear) {
        setPlaying(false);
        window.cancelAnimationFrame(frame);
      }
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [isPlaying, active, activePersonId, endYear, guided, stories]);
  const detailsRef = useRef<HTMLDivElement>(null);
  // 切换标签时从新内容开头阅读。逐级返回仍使用独立保存的阅读位置。
  const onDetailClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!(event.target instanceof Element) || !event.target.closest('[role="tab"][aria-selected="false"]')) return;
    const panel = event.currentTarget.querySelector<HTMLElement>('.panel');
    const body = panel?.querySelector<HTMLElement>('.panel__body');
    if (!panel || !body) return;
    body.scrollTop = 0;
    if (panel.scrollTop > 0) {
      const header = panel.querySelector<HTMLElement>('.panel__head');
      panel.scrollTop = Math.min(panel.scrollTop, header?.offsetHeight ?? 0);
    }
  };
  const readPanel = () => {
    const root = detailsRef.current;
    return {
      scroll: root?.querySelector('.panel__body')?.scrollTop ?? 0,
      panelScroll: root?.querySelector('.panel')?.scrollTop ?? 0,
      outer: root?.scrollTop ?? 0,
      expanded: Array.from(root?.querySelectorAll('details') ?? [], el => el.open),
      fullWorks: Array.from(root?.querySelectorAll('.work__toggle[aria-expanded="true"]') ?? [],
        el => el.closest('details')?.dataset.workId),
    };
  };
  const hiddenReading = useRef<ReturnType<typeof readPanel> | null>(null);
  const capture = () => {
    const root = detailsRef.current;
    const tab = root?.querySelector('[role="tab"][aria-selected="true"]')?.id.split('-').pop() as PanelTab | undefined;
    const state = root?.hidden && hiddenReading.current ? hiddenReading.current : readPanel();
    return {selection, activePersonId, cursor, routeMode, view: viewport.viewBox, tab, ...state};
  };
  type Entry = ReturnType<typeof capture>;
  const [trail, setTrail] = useState<Entry[]>([]);
  const [restored, setRestored] = useState<Entry | null>(null);
  const previous = trail[trail.length - 1];
  const remember = () => {
    const entry = capture();
    setTrail(items => [...items.slice(-29), entry]);
    setRestored(null);
    hiddenReading.current = null;
  };
  const backToPerson = () => {
    setTrail([]); setRestored(null); hiddenReading.current = null;
    setSelection(activePersonId === 'all' ? {kind:'overview'} : {kind:'person',personId:activePersonId});
  };
  const goBack = () => {
    if (!previous) {
      setActivePersonId('all'); setSelection({kind:'overview'}); setRestored(null);
      return;
    }
    setPlaying(false);
    setTrail(items => items.slice(0,-1));
    setActivePersonId(previous.activePersonId);
    setYear(previous.cursor);
    setRouteMode(previous.routeMode);
    viewport.restore(previous.view);
    setSelection(previous.selection);
    setRestored(previous);
  };
  useLayoutEffect(() => {
    const root = detailsRef.current;
    if (!root || !restored) return;
    root.querySelectorAll('details').forEach((el,i) => {el.open = !!restored.expanded[i];});
    const body = root.querySelector('.panel__body');
    if (body) body.scrollTop = restored.scroll;
    const panel = root.querySelector('.panel');
    if (panel) panel.scrollTop = restored.panelScroll;
    root.scrollTop = restored.outer;
  }, [restored]);
  const dismiss = () => {
    if (drawer === 'details') hiddenReading.current = readPanel();
    setDrawer(null);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]') || !active || e.key !== 'Escape' || e.defaultPrevented || document.querySelector('.topbar [aria-expanded="true"]')) return;
      if (compact && drawer) dismiss();
      else if (!compact && selection.kind !== 'overview') goBack();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  const selectedPlaceId = selection.kind === 'work' || selection.kind === 'place' || selection.kind === 'event' ? selection.placeId ?? null : null;
  const selectedEventId = selection.kind === 'event' ? selection.eventId : null;
  const reachedPlaceIds = useMemo(() => {
    const ids = new Set<string>(PERSON_IDS.filter(pid => (activePersonId === 'all' || activePersonId === pid) && routeYear >= PERSON_MAP[pid].birth.year).map(pid => BIRTH_PLACE_BY_PERSON[pid]));
    for (const seg of JOURNEY_SEGMENTS) {
      if (activePersonId !== 'all' && seg.personId !== activePersonId) continue;
      const timing = SEGMENT_TIMING[seg.id];
      if (timing.start <= routeYear) ids.add(seg.fromPlaceId);
      if (timing.end <= routeYear) ids.add(seg.toPlaceId);
    }
    return ids;
  }, [routeYear, activePersonId]);
  const focusPlace = (id: string, scale = 2.6) => {
    const point = PLACE_POINTS[id];
    if (point) viewport.focusOn(point.x, point.y, Math.max(viewport.scale, scale));
  };
  const selectPlace = (id: string) => {
    if (!PLACE_MAP[id]) return;
    setPlaying(false);
    if (selectedPlaceId !== id || selection.kind !== 'place') remember();
    setSelection({kind:'place',placeId:id}); setDrawer('details'); focusPlace(id);
  };
  const selectPerson = (id: PersonId | 'all', fromDetails = false, keepPlaying = false) => {
    if (!keepPlaying) setPlaying(false);
    if (fromDetails) remember();
    else { setTrail([]); setRestored(null); hiddenReading.current = null; }
    setActivePersonId(id);
    setSelection(id === 'all' ? {kind:'overview'} : {kind:'person',personId:id});
    setDrawer(fromDetails ? 'details' : null);
  };
  const selectEvent = (id: string, segmentId?: string) => {
    const event = EVENT_MAP[id];
    if (!event) return;
    if (selectedEventId !== id) remember();
    const segment = JOURNEY_SEGMENTS.find(s => s.id === segmentId && s.eventId === id);
    const nextPerson = activePersonId === 'all' || !event.personIds.includes(activePersonId)
      || (segment && segment.personId !== activePersonId) ? 'all' : activePersonId;
    const {target, position, placeId} = eventPosition(id, nextPerson, segmentId);
    setPlaying(false); setYear(position);
    setActivePersonId(nextPerson);
    setSelection({kind:'event',eventId:id,placeId,segmentId:target?.id}); setDrawer('details');
    if (placeId) focusPlace(placeId);
  };
  const openWork = (id: string) => {
    const work = WORK_MAP[id];
    if (!work) return;
    const {place,year:workYear} = workGuide(work);
    if (selection.kind !== 'work') remember();
    else {
      const panel = detailsRef.current?.querySelector('.poem-panel');
      panel?.scrollTo({top:0});
      panel?.querySelector('.panel__body')?.scrollTo({top:0});
    }
    setRestored(null);
    setPlaying(false);
    setActivePersonId(work.authorId);
    setRouteMode('all');
    // Only align to an existing arrival in the work's year. This is a
    // timeline anchor, never an inferred month or day of composition.
    const arrival = place && workYear !== null && JOURNEY_SEGMENTS.find(s=>
      s.personId===work.authorId && s.toPlaceId===place.id && s.arrival.year===workYear);
    setYear(arrival ? SEGMENT_TIMING[arrival.id].end : workYear);
    setSelection({kind:'work', workId:id, placeId:place?.id});
    setDrawer('details');
    if (place) focusPlace(place.id); else viewport.reset();
  };
  useLayoutEffect(()=>{
    if (!active || !request || handled.current === request) return;
    handled.current = request;
    openWork(request.id);
  },[active,request]);
  const changeYear = (value: number) => {
    setPlaying(false); setYear(value);
    // 手动移动游标即离开显式事件/主题节点，恢复当前人物/总览。
    if ((selection.kind === 'work' || selection.kind === 'event' || selection.kind === 'theme') && Math.abs(value - year) > 1e-6) backToPerson();
  };
  const startYear = activePersonId === 'all' ? TIMELINE_START : PERSON_MAP[activePersonId].birth.year;
  const togglePlay = () => {
    if (isPlaying) { setPlaying(false); return; }
    if (allYears || year >= endYear) {
      seen.current.clear();
      setYear(departureYear);
      backToPerson();
      setDrawer(null);
      viewport.reset();
    } else {
      if (selection.kind === 'event' || selection.kind === 'work') backToPerson();
      else if (selection.kind === 'theme') exitTheme();
      if (year < startYear) setYear(startYear);
    }
    if (compact) setDrawer(null);
    setShowRoutes(true);
    setPlaying(true);
  };
  const openTheme = (routeId: string, index = 0) => {
    const route = THEME_MAP[routeId];
    const stop = route?.stops[index];
    const story = stop ? STORY_ARCHIVE[stop.key] : undefined;
    if (!route || !stop || !story) return;
    setPlaying(false);
    seen.current.clear();
    // 进入主题路线时记录进入前的页面，便于「返回上一页」；站内切换不重复记录。
    if (selection.kind !== 'theme') remember();
    setActivePersonId(route.audience);
    setSelection({kind: 'theme', routeId, index});
    setDrawer(compact ? 'details' : null);
    setRouteMode('all');
    setShowRoutes(true);
    setYear(story.at);
    const points = stop.placeIds.map(id => PLACE_POINTS[id]).filter(Boolean);
    if (points.length) viewport.fitPoints(points);
  };
  const stepTheme = (delta: number) => {
    if (selection.kind !== 'theme') return;
    openTheme(selection.routeId, selection.index + delta);
  };
  const selectThemeStop = (index: number) => {
    if (selection.kind !== 'theme') return;
    openTheme(selection.routeId, index);
  };
  const exitTheme = () => {
    setSelection({kind: 'overview'});
    setDrawer(null);
  };
  /** 回到最初的地图界面：三人总览、全时期、默认视野与默认路线显示。 */
  const goInitialView = () => {
    setPlaying(false);
    setReading(null);
    setTrail([]); setRestored(null); hiddenReading.current = null;
    setActivePersonId('all');
    setSelection({kind: 'overview'});
    setYear(null);
    setRouteMode('all');
    setShowRoutes(true);
    setDrawer(null);
    viewport.reset();
  };
  const themeView = selection.kind === 'theme' ? (() => {
    const route = THEME_MAP[selection.routeId];
    const stop = route?.stops[selection.index];
    const story = stop ? STORY_ARCHIVE[stop.key] : undefined;
    if (!route || !stop || !story) return null;
    const stops = route.stops.flatMap((item, index) => {
      const point = PLACE_POINTS[item.anchorPlaceId];
      const station = STORY_ARCHIVE[item.key];
      return point && station
        ? [{ index, x: point.x, y: point.y, title: station.title, current: index === selection.index }]
        : [];
    });
    return { route, stop, story, index: selection.index, stops };
  })() : null;
  const togglePlayRef = useRef<() => void>(() => {});
  togglePlayRef.current = togglePlay;
  useEffect(() => {
    if (!active) { setShortcutHint(false); return; }
    setShortcutHint(true);
    const timer = window.setTimeout(() => setShortcutHint(false), 6000);
    return () => window.clearTimeout(timer);
  }, [active]);
  useEffect(() => {
    if (!active) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== 'Space' && event.key !== ' ') return;
      if (event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return;
      // 弹窗、目录、抽屉或有表单/按钮聚焦时不抢空格键。
      if (document.querySelector('dialog[open]') || catalogue.open || reading || drawer) return;
      if (window.scrollY > 1) return;
      const el = event.target instanceof HTMLElement ? event.target : document.activeElement;
      if (el instanceof HTMLElement && el.closest('input, textarea, select, button, a, summary, [contenteditable="true"], [role="button"], [role="tab"], [role="slider"], [role="checkbox"], [role="option"]')) return;
      event.preventDefault();
      setShortcutHint(false);
      togglePlayRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, catalogue.open, reading, drawer]);
  const resetTimeline = () => {
    seen.current.clear();
    setPlaying(false);
    setYear(allYears ? startYear : null);
    setRouteMode('all');
    setShowRoutes(true);
    backToPerson();
    setDrawer(null);
    viewport.reset();
  };
  const closeDetails = compact ? dismiss : goBack;
  const parent = previous?.selection;
  const backLabel = parent?.kind === 'work' ? WORK_MAP[parent.workId].title
    : parent?.kind === 'place' ? PLACE_MAP[parent.placeId].name
    : parent?.kind === 'event' ? EVENT_MAP[parent.eventId].title
    : parent?.kind === 'person' ? PERSON_MAP[parent.personId].name + '详情' : '三苏总览';
  return (
    <div className={`app map-browser${drawer ? ` app--${drawer}-open` : ''}`}>
      <Navigation current="map">
        <div className="map-toolbar__group">
          <button type="button" aria-expanded={drawer === 'details'} aria-controls="map-details" onClick={() => { setPlaying(false); if (drawer === 'details') dismiss(); else setDrawer('details'); }}>{selection.kind === 'person' ? PERSON_MAP[selection.personId].name + '资料' : selection.kind === 'work' ? '诗文详情' : '行迹资料'}</button>
        </div>
      </Navigation>
      <main className="app__main">
        {compact && drawer && <button type="button" className="map-drawer-backdrop" aria-label="关闭地图面板" onClick={dismiss} />}
        <HistoricalMap allYears={allYears} onReadGuide={() => setPlaying(false)} svgRef={svgRef} viewport={viewport} layers={layers} showRoutes={showRoutes} activePersonId={activePersonId} year={routeYear} routeMode={routeMode} isPlaying={isPlaying} selectedPlaceId={selectedPlaceId} hoveredPlaceId={hoveredPlaceId} reachedPlaceIds={reachedPlaceIds} onHoverPlace={setHoveredPlaceId} onSelectPlace={selectPlace} onBackgroundClick={backToPerson} caption={caption} shortcutHint={active && shortcutHint && !reading} active={active} themeStops={themeView?.stops} themeKey={themeView ? `${themeView.route.id}:${themeView.index}` : null} onSelectThemeStop={selectThemeStop} />
        <div className="app__details" id="map-details" ref={detailsRef} onClickCapture={onDetailClick} onKeyDown={e => {
          if (!(e.target instanceof HTMLButtonElement) || e.target.role !== 'tab') return;
          const tabs = Array.from(e.target.parentElement!.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
          const i = tabs.indexOf(e.target);
          const next = ({ArrowLeft:i-1, ArrowRight:i+1, Home:0, End:tabs.length-1} as Record<string,number>)[e.key];
          if (next === undefined) return;
          e.preventDefault();
          const tab = tabs[(next + tabs.length) % tabs.length];
          tab.focus(); tab.click();
        }} hidden={compact && drawer !== 'details'}>
          <div className="map-drawer-head"><span>行迹资料</span><button type="button" onClick={dismiss} aria-label="收起资料面板">返回地图 ×</button></div>
          {selection.kind !== 'overview' && <div className="detail-back">
            <div className="detail-back__left">
              <button type="button" className="detail-back__prev" onClick={goBack} disabled={!previous}
                title={previous ? `返回${backLabel}` : '没有上一页'}>返回上一页</button>
              {selection.kind === 'work' && <button type="button" className="detail-back__catalogue" onClick={catalogue.show}>诗文总目</button>}
            </div>
            <button type="button" className="detail-back__home" onClick={goInitialView} title="回到三人总览、全时期与默认地图视野">回到初始界面</button>
          </div>}
          {selection.kind === 'work' ? <WorkPanel key={selection.workId} work={WORK_MAP[selection.workId]} onPlace={selectPlace} onEvent={selectEvent} compact={compact} onMap={dismiss} onPerson={()=>selectPerson(WORK_MAP[selection.workId].authorId,true)} />
          : selection.kind === 'place' ? <PlacePanel onOpenWork={openWork}  key={selection.placeId} place={PLACE_MAP[selection.placeId]} activePersonId={activePersonId} onClose={closeDetails} onFocusPlace={(p:Place) => { focusPlace(p.id,3); if (compact) dismiss(); }} onSelectPerson={id => selectPerson(id,true)} onSelectEvent={selectEvent} initialTab={restored?.tab} fullWorks={restored?.fullWorks} focusWork={!restored && selection.workId ? {id:selection.workId,seq:1}:null} />
          : selection.kind === 'event' ? <EventPanel onOpenWork={openWork} initialTab={restored?.tab} key={selection.eventId} event={EVENT_MAP[selection.eventId]} activePersonId={activePersonId} selectedSegmentId={selection.segmentId} onSelectJourney={segmentId => selectEvent(selection.eventId, segmentId)} onSelectEvent={selectEvent} focusedPlaceId={selection.placeId} onSelectPlace={selectPlace} onClose={closeDetails} />
          : selection.kind === 'person' ? <PersonPanel allYears={allYears} key={selection.personId} person={PERSON_MAP[selection.personId]} year={year} onClose={closeDetails} onSelectPlace={selectPlace} onOpenWork={openWork} onSelectEvent={selectEvent} />
          : selection.kind === 'theme' && themeView ? <ThemePanel route={themeView.route} index={themeView.index} story={themeView.story} onSelectStop={selectThemeStop} onPrev={() => stepTheme(-1)} onNext={() => stepTheme(1)} onFinish={exitTheme} onOpenWork={openWork} />
          : <LivePanel year={year} allYears={allYears} activePersonId={activePersonId} onSelectPerson={id => selectPerson(id, true, true)} onSelectEvent={selectEvent} onStartTheme={routeId => openTheme(routeId, 0)}
              layers={layers} showRoutes={showRoutes} routeMode={routeMode}
              onToggleLayer={key => setLayers(v => ({...v,[key]:!v[key]}))} onToggleRoutes={() => setShowRoutes(v => !v)}
              onRouteModeChange={mode => {
                if (allYears && mode !== 'all') changeYear(departureYear);
                setRouteMode(mode);
              }} />}
        </div>
      </main>
      {hint && isPlaying && <button className="story-hint" onClick={() => selectEvent(hint)}>
        {EVENT_MAP[hint].date.year}　{EVENT_MAP[hint].title}　›
      </button>}
      {active && reading && <StoryDialog story={reading.story} chapter={stories.indexOf(reading.story)+1}
        total={stories.length} automatic={reading.automatic}
        onClose={() => setReading(null)}
        onContinue={() => {setReading(null); setPlaying(true);}}
        onContinuous={() => {setReading(null); setGuided(false); setPlaying(true);}} />}
      <Timeline stories={stories} guided={guided} onMode={setGuided} onRead={story => {
        setPlaying(false);
        setReading({story,automatic:false});
      }} endYear={endYear} allYears={allYears} year={year} isPlaying={isPlaying} activePersonId={activePersonId} selectedEventId={selectedEventId} selectedSegmentId={selection.kind === 'event' ? selection.segmentId : undefined} onSelectEvent={selectEvent} onYearChange={changeYear} onTogglePlay={togglePlay} onReset={resetTimeline} />
    </div>
  );
}
