import PlaceFinder from './PlaceFinder';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { RefObject } from 'react';
import type { PersonId } from '../types';
import { PERSON_IDS, PERSON_MAP, hasDied, getPersonPosition } from '../data';
import type { GeographyLayers } from './layers';
import SinicaBasemap from './SinicaBasemap';
import PlaceLayer from './PlaceLayer';
import RouteLayer, { buildRouteVisuals, type RouteMode, type RouteVisual } from './RouteLayer';
import PersonMarkers from './PersonMarkers';
import type { MapViewportApi } from './useMapViewport';
import type { TravelCaption } from '../playback/journeyPlayback';

interface Props {
  onReadGuide: () => void;
  svgRef: RefObject<SVGSVGElement>;
  viewport: MapViewportApi;
  layers: GeographyLayers;
  showRoutes: boolean;
  activePersonId: PersonId | 'all';
  year: number;
  allYears: boolean;
  /** 路线显示模式：全部行迹 / 当前阶段 / 动态行迹 */
  routeMode: RouteMode;
  /** 时间轴是否正在播放：透传给人物头像，决定其移动速度 */
  isPlaying: boolean;
  selectedPlaceId: string | null;
  hoveredPlaceId: string | null;
  reachedPlaceIds: Set<string>;
  onHoverPlace: (id: string | null) => void;
  onSelectPlace: (id: string) => void;
  onBackgroundClick: () => void;
  /** 播放时浮在图幅下缘的行进字幕（非阻断） */
  caption?: TravelCaption | null;
  /** 进入地图页时短暂显示的空格快捷键提示 */
  shortcutHint?: boolean;
  /** 地图页当前是否可见：从首页/关于页切回时复位地图视角 */
  active?: boolean;
  /** 当前主题路线的编号站点 */
  themeStops?: Array<{ index: number; x: number; y: number; title: string; current: boolean }>;
  themeKey?: string | null;
  onSelectThemeStop?: (index: number) => void;
}

export default function HistoricalMap({
  svgRef, onReadGuide,
  viewport,
  layers,
  showRoutes,
  activePersonId,
  year, allYears,
  routeMode,
  isPlaying,
  selectedPlaceId,
  hoveredPlaceId,
  reachedPlaceIds,
  onHoverPlace,
  onSelectPlace,
  onBackgroundClick,
  caption,
  shortcutHint,
  active = true,
  themeStops,
  themeKey,
  onSelectThemeStop,
}: Props) {
  const guide = useRef<HTMLDialogElement>(null);
  const { viewBox, visibleBounds, scale, pxPerUnit, isDragging, handlers, zoomIn, zoomOut, reset, centerOn, draggedRef } = viewport;
  const [follow, setFollow] = useState(false);
  /* 每次从首页/关于页进入地图，都把缩放与平移复位到全图，并退出跟随。 */
  const wasActive = useRef(active);
  useEffect(() => {
    if (active && !wasActive.current) {
      setFollow(false);
      reset();
    }
    wasActive.current = active;
  }, [active, reset]);
  /* 进入或切换主题站点时退出人物跟随，避免覆盖主题视野。 */
  useEffect(() => {
    if (themeKey) setFollow(false);
  }, [themeKey]);

  /**
   * 滚轮缩放需要在原生监听器中 passive:false 才能 preventDefault，
   * React 的合成 onWheel 在部分浏览器为 passive。
   */
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onNativeWheel = (e: WheelEvent) => {
      e.preventDefault();
      viewport.zoomBy(Math.exp(-e.deltaY * 0.0016), e.clientX, e.clientY);
    };
    svg.addEventListener('wheel', onNativeWheel, { passive: false });
    return () => svg.removeEventListener('wheel', onNativeWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [svgRef, viewport.zoomBy]);

  const focusPlaceId = hoveredPlaceId ?? selectedPlaceId;

  /* 线段视觉由本层统一构建，路线层与人物标记层共用同一批曲线：
     人物头像因此必然落在实际绘制的那条线上，不会与路线分离。 */
  const routeVisuals = useMemo(
    () => buildRouteVisuals(year, pxPerUnit),
    [year, pxPerUnit],
  );
  const visualsByPerson = useMemo(() => {
    const map: Partial<Record<PersonId, RouteVisual>> = {};
    for (const v of routeVisuals) map[v.personId] = v;
    return map;
  }, [routeVisuals]);

  /* 跟随人物：只在选中单个人物、具体年份、且该人物此刻在地图上时可用。
     只平移、不改变缩放；手动拖动地图会退出跟随。 */
  const followId = activePersonId === 'all' ? undefined : activePersonId;
  const followPerson = followId ? PERSON_MAP[followId] : undefined;
  const canFollow = !allYears && !!followId && !!followPerson
    && year >= followPerson.birth.year && !hasDied(followId, year);
  const followTarget = useMemo(() => {
    if (!canFollow || !followId) return null;

    const pos = getPersonPosition(followId, year);
    let point = pos.point;
    if (pos.state === 'in-transit' && pos.segmentId) {
      const curve = visualsByPerson[followId]?.segments.find(s => s.id === pos.segmentId)?.curve;
      if (curve) point = curve.pointAt(Math.max(0, Math.min(1, pos.progress)));
    }
    return point;
  }, [canFollow, followId, year, visualsByPerson]);
  useEffect(() => {
    if (activePersonId === 'all' || allYears) setFollow(false);
  }, [activePersonId, allYears]);
  /* 镜头与人物使用同一个年份游标：每推进一次就把人物精确钉在中心，
     不做额外缓动，避免镜头追赶造成人物在中心来回漂移。 */
  useEffect(() => {
    if (!follow || !followTarget || scale <= 1.05 || isDragging) return;
    centerOn(followTarget.x, followTarget.y);
  }, [follow, followTarget, scale, isDragging, centerOn]);

  /* 只抑制人物实际所在端点的重复地名；在途目的地仍需显示。
     行程进度恰为零时头像在出发地，不能把目的地当作已到达。 */
  const occupiedPlaceIds = useMemo(() => {
    const ids = new Set<string>();
    if (!showRoutes || allYears) return ids;
    for (const id of PERSON_IDS) {
      const person = PERSON_MAP[id];
      if (year < person.birth.year || hasDied(id, year)) continue;
      const pos = getPersonPosition(id, year);
      if (pos.state !== 'in-transit') ids.add(pos.placeId);
      else if (pos.progress <= 0 && pos.fromPlaceId) ids.add(pos.fromPlaceId);
      else if (pos.progress >= 1 && pos.toPlaceId) ids.add(pos.toPlaceId);
    }
    return ids;
  }, [year, showRoutes, allYears]);

  return (
    <div className="map-stage">
      <svg
        ref={svgRef}
        className={`map-svg${isDragging ? ' is-dragging' : ''}`}
        viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`}
        preserveAspectRatio="xMidYMid meet"
        role="application"
        aria-label="宋代历史地图：三苏行迹"
        onPointerDown={handlers.onPointerDown}
        onPointerMove={handlers.onPointerMove}
        onPointerUp={(e) => { if (draggedRef.current) setFollow(false); handlers.onPointerUp(e); }}
        onPointerLeave={(e) => { if (draggedRef.current) setFollow(false); handlers.onPointerLeave(e); }}
        onPointerCancel={(e) => { if (draggedRef.current) setFollow(false); handlers.onPointerUp(e); }}
        onClick={() => {
          if (viewport.draggedRef.current) return;
          onBackgroundClick();
        }}
      >
        {/* 宣纸底（底图瓦片尚未加载时露出的底色，并用于图幅外的越界区） */}
        <rect className="map-paper" x={visibleBounds.x} y={visibleBounds.y} width={visibleBounds.w} height={visibleBounds.h} />

        {/* 北宋历史底图：中研院 CCTS「北宋歷史地圖」(ad1111, 政和元年 1111)
            的离线栅格瓦片。政区边界与路/州/府军名均为中研院与譚其驤《中國歷史
            地圖集》的原始成果，本项目按原图定位并调整配色。因该服务用 EPSG:3857 瓦片矩阵，
            与本项目投影同源，故与地点、路线天然像素级对齐。 */}
        <SinicaBasemap viewBox={visibleBounds} pxPerUnit={pxPerUnit} visible={layers.sinica} />

        <RouteLayer
          activePersonId={activePersonId}
          year={year}
          pxPerUnit={pxPerUnit}
          focusPlaceId={focusPlaceId}
          mode={routeMode}
          visible={showRoutes}
          visuals={routeVisuals}
        />
        <PlaceLayer
          activePersonId={activePersonId}
          selectedPlaceId={selectedPlaceId}
          hoveredPlaceId={hoveredPlaceId}
          reachedPlaceIds={reachedPlaceIds}
          occupiedPlaceIds={occupiedPlaceIds}
          scale={scale}
          viewBox={viewBox}
          pxPerUnit={pxPerUnit}
          showLabels={layers.labels}
          onHover={onHoverPlace}
          onSelect={onSelectPlace}
        />

        {/* 人物标记最后绘制：移动中的头像是本轮的核心交互，
            必须压在地点圆点与地名之上，否则会被地名标签盖住而看不见。
            头像旁的小标签已同时给出姓名与当前地名，不会因此丢失地名信息。 */}
        {showRoutes && !allYears && (
          <PersonMarkers
            bounds={visibleBounds}
            visualsByPerson={visualsByPerson}
            year={year}
            activePersonId={activePersonId}
            pxPerUnit={pxPerUnit}
            isPlaying={isPlaying}
          />
        )}

        {themeStops && themeStops.length > 0 && (
          <g className="theme-stops" aria-label="主题路线站点">
            {themeStops.map(stop => {
              const same = themeStops.filter(item => item.x === stop.x && item.y === stop.y);
              const pos = same.findIndex(item => item.index === stop.index);
              const extra = same.length > 1 ? (pos - (same.length - 1) / 2) * 26 : 0;
              // 编号站点移到锚点左下角，给人物头像和姓名牌让位；同一地点多个站点横向错开。
              const mx = stop.x + (extra - 24) / pxPerUnit;
              const my = stop.y + 22 / pxPerUnit;
              const r = (stop.current ? 13 : 10) / pxPerUnit;
              return (
                <g key={stop.index} className={`theme-stop-wrap${stop.current ? ' is-current' : ''}`}>
                  <line
                    className="theme-stop__leader"
                    x1={stop.x}
                    y1={stop.y}
                    x2={mx}
                    y2={my}
                    vectorEffect="non-scaling-stroke"
                  />
                  <g
                    className={`theme-stop${stop.current ? ' is-current' : ''}`}
                    transform={`translate(${mx} ${my})`}
                    role="button"
                    tabIndex={0}
                    aria-label={`第 ${stop.index + 1} 站：${stop.title}`}
                    onClick={event => {
                      event.stopPropagation();
                      if (!viewport.draggedRef.current) onSelectThemeStop?.(stop.index);
                    }}
                    onKeyDown={event => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        onSelectThemeStop?.(stop.index);
                      }
                    }}
                  >
                    <circle className="theme-stop__ring" vectorEffect="non-scaling-stroke" r={r + 2.5 / pxPerUnit} />
                    <circle className="theme-stop__dot" vectorEffect="non-scaling-stroke" r={r} />
                    <text className="theme-stop__num" textAnchor="middle" dominantBaseline="central" fontSize={(stop.current ? 12 : 10.5) / pxPerUnit}>
                      {stop.index + 1}
                    </text>
                  </g>
                </g>
              );
            })}
          </g>
        )}

        {/* 图幅不再在 SVG 内部画边框：
            根 SVG 用 slice 铺满面板后，图幅边界即面板边界，
            边框改由 .map-stage 的 CSS 边框承担，天然与地图（可见范围）完全同大。 */}
      </svg>

      {/* 图幅下缘的淡墨云雾收边（CSS 素材），只压画框底部，不拦截交互 */}
      <div className="map-edge-ink" aria-hidden="true" />

      {/* 图幅四角的细角饰：收住画面，不遮挡地图内容 */}
      <div className="map-frame" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </div>

      {shortcutHint && (
        <div className="shortcut-hint" role="status">按 <kbd>空格</kbd> 开始 / 暂停行迹</div>
      )}

      {caption && (
        <div className="map-caption">
          <span className="map-caption__year">{caption.year}</span>
          <span className="map-caption__title">{caption.title}</span>
          {caption.detail && <span className="map-caption__detail">{caption.detail}</span>}
        </div>
      )}

      <div className="map-reading-tools">
      <button type="button" className="map-inscription" aria-haspopup="dialog" aria-label="读图说明"
        onClick={() => { onReadGuide(); guide.current?.showModal(); }}>
        <span className="map-inscription__title">读图说明</span>
        <span className="map-inscription__note">{layers.sinica ? '1111 年底图 · 行迹示意' : '行迹示意'}</span>
      </button>
      <PlaceFinder pause={onReadGuide} select={onSelectPlace} />
      </div>
      <dialog ref={guide} className="map-guide" aria-labelledby="guide-title"
        onClick={e => { if (e.target === e.currentTarget) guide.current?.close(); }}>
        <div>
          <header><h2 id="guide-title">读图说明</h2>
            <button type="button" onClick={() => guide.current?.close()}>返回地图 ×</button>
          </header>
          <dl>
            <dt>怎样看三苏出蜀？</dt>
            <dd>“全时期”展示完整路线，不标注某一刻的人物位置。点播放，从 1056 年眉山出发。选“从1009年”可从苏洵出生看起。选定年份后，只显示当时在世的人物头像。</dd>
            <dt>黑点和彩色点是什么意思？</dt>
            <dd>两个墨色大点是北宋东京开封府和南京应天府（今河南商丘）。彩点表示关联地点，灰褐、朱红、灰绿分别对应苏洵、苏轼、苏辙。多人关联时只取一种颜色，点开可查三人的历年记录。</dd>
            <dt>路线和头像有多准确？</dt>
            <dd>全时期用实线展示一生行迹。选定年份后，实线表示已走路段，虚线表示后续行程。曲线连接已录地点，往返线错开以便辨认。头像停在最近记录地，不能据此推定一直住在那里。点色较浅表示尚无抵达记录或与所选人物无关。</dd>
            <dt>怎样看同一年里的多次移动？</dt>
            <dd>拖动时间轴，或选“重要事件”再点相关行程。轨道圆点表示抵达，菱形标出部分事件，完整列表随人物筛选。年内间距只表示先后，不能换算成真实月日或路程。</dd>
            <dt>地图为什么不随年份改变？</dt>
            <dd>底图固定为中央研究院 CCTS 北宋历史地图（1111 年），底本为谭其骧《中国历史地图集》。图外海陆参考现代 Natural Earth 数据。缩放时地名会避让，关闭行迹地名仍保留底图原字。</dd>
            <dt>如何查证？</dt>
            <dd>打开地点或事件的“史料来源”。“待核验”表示细节仍需核对。地点关联作品可能涉及描写地、任职地或途经地，具体关系见篇名旁的说明。</dd>
          </dl>
        </div>
      </dialog>

      {/* 指北方位：放在 HTML 覆盖层而非 SVG 内部。
          图幅用 slice 裁切时，画在 SVG 里的指北针会被裁掉，移出后始终停靠面板右下角。 */}
      <div className="map-compass" aria-hidden="true">
        <svg viewBox="0 0 40 40" width="40" height="40">
          <circle cx="20" cy="20" r="13" />
          <path d="M20 9 L23 22.5 L20 20 L17 22.5 Z" />
          <text x="20" y="7" textAnchor="middle">
            北
          </text>
        </svg>
      </div>

      {/* 缩放控件 */}
      <div className="map-controls">
        <button type="button" onClick={zoomIn} aria-label="放大" title="放大">
          ＋
        </button>
        <button type="button" onClick={zoomOut} aria-label="缩小" title="缩小">
          －
        </button>
        <button
          type="button"
          className={follow ? 'is-active' : undefined}
          aria-pressed={follow}
          disabled={!canFollow}
          onClick={() => setFollow(v => !v)}
          aria-label={follow ? '停止跟随人物' : '跟随人物'}
          title={canFollow
            ? follow ? '停止跟随人物' : '地图跟随人物平移（保持当前缩放）'
            : '选择单个人物并进入具体年份后可用'}
        >
          跟随
        </button>
        <button type="button" onClick={() => { setFollow(false); reset(); }} aria-label="复位视野" title="复位视野">
          复位
        </button>
        <div className="map-controls__scale">{scale.toFixed(1)}×</div>
      </div>
    </div>
  );
}
