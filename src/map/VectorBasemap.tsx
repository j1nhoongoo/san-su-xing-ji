import {
  BASE_CIRCUITS,
  BASE_PREFECTURES,
  BASEMAP_LAKES,
  BASEMAP_LAND,
  BASEMAP_RIVERS,
} from '../data/basemap';
import { MAP_HEIGHT, MAP_WIDTH, project, projectArea, projectSmoothPath } from '../utils/projection';
import type { GeographyLayers } from './layers';

interface Props {
  layers: GeographyLayers;
  /** 当前缩放（1 = 全局视野）；底图文字据此反向缩放，保持屏幕尺寸恒定 */
  scale: number;
}

/** 河流线宽分级：按其在图幅内的长度区分干流与支流 */
function riverWidth(length: number): number {
  if (length >= 12) return 1.9;
  if (length >= 5) return 1.4;
  if (length >= 1.5) return 1.0;
  return 0.75;
}

/**
 * 北宋历史底图（矢量）
 *
 * 海陆轮廓与河流几何取自公开授权的现代地理数据（Natural Earth / OpenStreetMap），
 * 路名与州府名以各路治所、州治的今地定位；**本层不绘制任何政区边界，也没有政权名**。
 *
 * 周边政权（辽 / 西夏）的疆域与政权名已移交 TerritoryLayer 统一处理——
 * 原先 BASE_NEIGHBORS 那组「按现代位置推测」的文字坐标已删除，避免与真实疆域脱节。
 * 详见 data/basemap.ts 与 data/territories.ts 顶部说明。
 */
export default function VectorBasemap({ layers, scale }: Props) {
  const s = Math.max(scale, 0.01);

  const placeLabel = (id: string, name: string, lon: number, lat: number, cls: string) => {
    const p = project(lon, lat);
    return (
      <text key={id} className={cls} transform={`translate(${p.x} ${p.y}) scale(${1 / s})`}>
        {name}
      </text>
    );
  };

  return (
    <g className="basemap" pointerEvents="none" aria-hidden="true">
      {layers.base && (
        <>
          <rect className="basemap__sea" x={0} y={0} width={MAP_WIDTH} height={MAP_HEIGHT} />

          <g className="basemap__land">
            {BASEMAP_LAND.map((ring, i) => (
              <path key={`land-${i}`} d={projectArea(ring)} vectorEffect="non-scaling-stroke" />
            ))}
          </g>

          <g className="basemap__lakes">
            {BASEMAP_LAKES.map((ring, i) => (
              <path key={`lake-${i}`} d={projectArea(ring)} vectorEffect="non-scaling-stroke" />
            ))}
          </g>

          <g className="basemap__rivers">
            {BASEMAP_RIVERS.map((r, i) => (
              <path
                key={`river-${r.name}-${i}`}
                d={projectSmoothPath(r.coords)}
                strokeWidth={riverWidth(r.length)}
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </g>
        </>
      )}

      {layers.baseLabels && (
        <>
          <g className="basemap__circuits">
            {BASE_CIRCUITS.map((c) => placeLabel(c.id, c.name, c.lon, c.lat, 'basemap__circuit'))}
          </g>
          <g className="basemap__prefectures">
            {BASE_PREFECTURES.map((c) => placeLabel(c.id, c.name, c.lon, c.lat, 'basemap__prefecture'))}
          </g>
        </>
      )}
    </g>
  );
}