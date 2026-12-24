import { JOURNEY_SEGMENTS } from '../data';
import type { GeographyLayers } from '../map/layers';
import type { RouteMode } from '../map/RouteLayer';

interface Props {
  year: number;
  allYears: boolean;
  layers: GeographyLayers;
  showRoutes: boolean;
  routeMode: RouteMode;
  onToggleLayer: (key: keyof GeographyLayers) => void;
  onToggleRoutes: () => void;
  onRouteModeChange: (mode: RouteMode) => void;
}



const ROUTE_MODES: { id: RouteMode; label: string; hint: string }[] = [
  { id: 'all', label: '全部行迹', hint: '实线表示已走路段，虚线表示后续行程。' },
  { id: 'stage', label: '当年行程', hint: '只看当年出发、途经或抵达的行程。' },
  { id: 'dynamic', label: '动态行迹', hint: '随时间显示已走和正在走的行程。' },
];

export default function Legend({
  year, allYears, layers,
  showRoutes,
  routeMode,
  onToggleLayer,
  onToggleRoutes,
  onRouteModeChange,
}: Props) {
  const hasTrip = JOURNEY_SEGMENTS.some(s => s.departure.year <= year && s.arrival.year >= Math.floor(year));
  return (
    <div className="legend">
      <div className="mode-switch" role="group" aria-label="路线显示模式">
        {ROUTE_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            className={`mode-switch__btn${routeMode === m.id ? ' is-active' : ''}`}
            aria-pressed={routeMode === m.id}
            disabled={!showRoutes}
            title={showRoutes ? allYears && m.id === 'all' ? '展示完整路线' : m.hint : '三苏行迹已关闭'}
            onClick={() => onRouteModeChange(m.id)}
          >
            {m.label}
          </button>
        ))}
      </div>

      <p className="legend__hint legend__hint--tight" aria-live="polite">
        {!showRoutes ? '路线已关闭。展开“地图图层”，勾选“三苏行迹”恢复。'
          : allYears ? '全时期展示完整路线。切换到当年或动态行迹将从 1056 年开始。'
          : routeMode === 'stage' && !hasTrip ? '当年没有已录行程。选“全部行迹”查看其他年份。'
          : ROUTE_MODES.find(m => m.id === routeMode)?.hint}
      </p>
      <details className="legend__details">
        <summary className="legend__summary">地图图层</summary>
        <label className="toggle">
          <input
            type="checkbox"
            checked={showRoutes}
            onChange={onToggleRoutes}
          />
          <span>三苏行迹</span>
        </label>
        <label className="toggle">
          <input
            type="checkbox"
            checked={layers.sinica}
            onChange={() => onToggleLayer('sinica')}
          />
          <span>北宋历史底图</span>
        </label>
        <label className="toggle">
          <input
            type="checkbox"
            checked={layers.labels}
            onChange={() => onToggleLayer('labels')}
          />
          <span>行迹地名（保留底图原字）</span>
        </label>
      </details>


    </div>
  );
}
