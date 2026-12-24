import { useMemo, useState } from 'react';
import modernLand from '../data/modernLand.json';
import type { GeoCoords } from '../types';
import { MAP_HEIGHT, MAP_MERCATOR, MAP_WIDTH, projectArea, projectMultiArea, projectMercator } from '../utils/projection';
import { SINICA_BOUNDS, LOCAL_BOUNDS, SINICA_TILE_URL, tileCoverage } from './sinicaCoverage';
import type { ViewBox } from './useMapViewport';
import { asset } from '../utils/asset';

/**
 * 北宋历史底图（栅格瓦片）
 *
 * 数据来源：中央研究院 中華文明之時空基礎架構（CCTS）WMTS 服务图层 ad1111
 * 「北宋歷史地圖(N. Song)」，**基准年 北宋政和元年（1111）**，底本为譚其驤
 * 《中國歷史地圖集》相应图幅的数字化成果。已按本项目图幅离线拼合缓存到
 * public/sinica/mosaic/；完整范围的外围瓦片按需从官方服务加载，需要网络。
 *
 * 该服务使用 GoogleMapsCompatible 瓦片矩阵（EPSG:3857），与本项目
 * utils/projection.ts 的 Web Mercator 归一化坐标是同一套坐标，因此按
 * projectMercator 直接换算即与地点、路线、箭头像素级对齐，无需人工配准。
 *
 * 说明：图中政区边界、路名、州府名均为中研院/譚图的原始成果，不是本项目绘制的；
 * 本项目只做几何摆放与视觉调和。
 */

/** 离线底图层级（拼合图 public/sinica/mosaic/<z>/<x>_<y>.png） */
const MIN_LEVEL = 6;
const MAX_LEVEL = 8;

/** CCTS 瓦片固定边长 */
const TILE_PX = 256;

/** 离线拼合图路径；使用 asset 拼接部署 base，兼容 GitHub Pages 子路径 */
const MOSAIC_URL = asset('/sinica/mosaic');
const SINICA_LOCAL_PREFIX = asset('/sinica/');
// 原图保留，沿海拼合块使用去掉岸线外侧套色的同尺寸副本。
const coastalTiles = new Set(['6/0_0','7/0_0','7/0_1','7/1_0','8/1_0','8/1_1','8/2_0','8/2_1']);

/** 每个拼合块覆盖的瓦片边长 */
const CHUNK_TILES = 10;

interface Props {
  viewBox: ViewBox;
  /** 屏幕像素 / SVG 用户单位，用于按显示精度选层 */
  pxPerUnit: number;
  visible: boolean;
}

interface TileRect {
  key: string;
  href: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * 选层：取「原生像素不低于屏幕所需像素」的最低层级。
 * 上限 2 倍 DPR 是刻意的——再往上换层只会徒增请求，肉眼已无差别。
 */
function pickLevel(pxPerUnit: number): number {
  const wanted = pxPerUnit * Math.min(window.devicePixelRatio || 1, 2);
  const origin = projectMercator(0, 0);
  for (let z = MIN_LEVEL; z <= MAX_LEVEL; z += 1) {
    const span = projectMercator(1 / 2 ** z, 0).x - origin.x;
    if (TILE_PX / span >= wanted) return z;
  }
  return MAX_LEVEL;
}

// 原图为索引色栅格。按 0.3R + 0.7G 区分水系、界线、文字与纸色，保留透明度。
const palette = [
  [0, '#36291e'], [88, '#50392a'], [122, '#89432d'], [129, '#775338'],
  [156, '#bda888'], [175, '#9c7855'], [204, '#819fa2'], [213, '#d9c5a5'],
  [239, '#f6e7ca'], [240, '#f6e7ca'], [255, '#fff8e8'],
] as const;

function inkTable(offset: number) {
  let upper = 1;
  return Array.from({ length: 256 }, (_, i) => {
    while (i > palette[upper][0]) upper++;
    const [lo, start] = palette[upper - 1];
    const [hi, end] = palette[upper];
    const a = parseInt(start.slice(offset, offset + 2), 16);
    const b = parseInt(end.slice(offset, offset + 2), 16);
    return ((a + (b - a) * (i - lo) / (hi - lo)) / 255).toFixed(4);
  }).join(' ');
}

const [red, green, blue] = [1, 3, 5].map(inkTable);

// Natural Earth 1:50m Land v5.1.2 (public domain), eastern hemisphere subset.
// https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_50m_land.geojson
// 仅在历史图留空处提供现代海陆底色，和 CCTS 使用同一投影。
const outerLand = projectMultiArea(modernLand as GeoCoords[]);

// 在北部湾和鸭绿江口之间撤去现代岸线。西侧控制点藏在原图陆地内，
// 东侧绕开朝鲜半岛、琉球等外围陆地。该覆盖区不描边，岸线取自上层历史瓦片。
const historicalCoast = projectArea([
  [108.1456, 21.5652], [108, 23], [112, 27], [115, 34], [115, 40],
  [120, 42], [124.3751, 39.9961], [124, 37], [123, 32], [123, 26],
  [122.1, 24.5], [122.1, 21], [111, 17.6], [108.7, 18.1], [108.1456, 21.5652],
]);

export default function SinicaBasemap({ viewBox, pxPerUnit, visible }: Props) {
  const { x, y, w, h } = viewBox;
  const [loadedMosaics, setLoadedMosaics] = useState<Set<string>>(() => new Set());
  const markLoaded = (key: string) => {
    setLoadedMosaics((previous) => previous.has(key) ? previous : new Set(previous).add(key));
  };

  const tiles = useMemo<TileRect[]>(() => {
    if (!visible) return [];

    const z = pickLevel(pxPerUnit);
    const { n, cMin, cMax, rMin, rMax } = tileCoverage(SINICA_BOUNDS, z);
    const local = tileCoverage(LOCAL_BOUNDS, z);

    const nxAt = (ux: number) =>
      MAP_MERCATOR.nxMin + (ux / MAP_WIDTH) * (MAP_MERCATOR.nxMax - MAP_MERCATOR.nxMin);
    const nyAt = (uy: number) =>
      MAP_MERCATOR.nyMin + (uy / MAP_HEIGHT) * (MAP_MERCATOR.nyMax - MAP_MERCATOR.nyMin);

    // 按需加载视野内瓦片：原有区域离线，外围使用官方同源图层。
    const c0 = Math.max(cMin, Math.floor(nxAt(x) * n));
    const c1 = Math.min(cMax, Math.floor(nxAt(x + w) * n));
    const r0 = Math.max(rMin, Math.floor(nyAt(y) * n));
    const r1 = Math.min(rMax, Math.floor(nyAt(y + h) * n));

    const out: TileRect[] = [];

    // 本地图幅：按块加载拼合图（每块 CHUNK_TILES×CHUNK_TILES 张瓦片）
    const lc0 = Math.max(c0, local.cMin);
    const lc1 = Math.min(c1, local.cMax);
    const lr0 = Math.max(r0, local.rMin);
    const lr1 = Math.min(r1, local.rMax);
    for (
      let ci = Math.floor((lc0 - local.cMin) / CHUNK_TILES);
      lc0 <= lc1 && ci <= Math.floor((lc1 - local.cMin) / CHUNK_TILES);
      ci += 1
    ) {
      const cs = local.cMin + ci * CHUNK_TILES;
      const ce = Math.min(cs + CHUNK_TILES - 1, local.cMax);
      for (
        let cj = Math.floor((lr0 - local.rMin) / CHUNK_TILES);
        lr0 <= lr1 && cj <= Math.floor((lr1 - local.rMin) / CHUNK_TILES);
        cj += 1
      ) {
        const rs = local.rMin + cj * CHUNK_TILES;
        const re = Math.min(rs + CHUNK_TILES - 1, local.rMax);
        const tl = projectMercator(cs / n, rs / n);
        const br = projectMercator((ce + 1) / n, (re + 1) / n);
        const key = `${z}/${ci}_${cj}`;
        out.push({
          key,
          href: coastalTiles.has(key) ? asset(`/sinica/fine-coast/${key}.png?v=3`) : `${MOSAIC_URL}/${key}.png`,
          x: tl.x,
          y: tl.y,
          w: br.x - tl.x,
          h: br.y - tl.y,
        });
      }
    }

    // 外围：官方同源瓦片按需加载
    for (let r = r0; r <= r1; r += 1) {
      for (let c = c0; c <= c1; c += 1) {
        if (c >= local.cMin && c <= local.cMax && r >= local.rMin && r <= local.rMax) {
          continue;
        }
        const tl = projectMercator(c / n, r / n);
        const br = projectMercator((c + 1) / n, (r + 1) / n);
        out.push({
          key: `${z}/${c}_${r}`,
          href: `${SINICA_TILE_URL}-${z}-${c}-${r}`,
          x: tl.x,
          y: tl.y,
          w: br.x - tl.x,
          h: br.y - tl.y,
        });
      }
    }
    return out;
  }, [visible, pxPerUnit, x, y, w, h]);

  if (!visible) return null;

  return (
    <g className="sinica-basemap" pointerEvents="none">
      <defs>
        <filter id="sinica-ink" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB"
          x={x} y={y} width={w} height={h}>
          <feColorMatrix values="0.3 0.7 0 0 0  0.3 0.7 0 0 0  0.3 0.7 0 0 0  0 0 0 1 0" />
          <feComponentTransfer result="ink">
            <feFuncR type="table" tableValues={red} />
            <feFuncG type="table" tableValues={green} />
            <feFuncB type="table" tableValues={blue} />
          </feComponentTransfer>
        </filter>
        {/* 历史瓦片到位后才用原图岸线替代现代岸线。 */}
        <clipPath id="sinica-ready">
          {tiles.filter((tile) => loadedMosaics.has(tile.key)).map((tile) => (
            <rect key={tile.key} x={tile.x} y={tile.y} width={tile.w} height={tile.h} />
          ))}
        </clipPath>
        <pattern id="sinica-ripples" patternUnits="userSpaceOnUse" width="88" height="40">
          <rect width="88" height="40" fill="#b4cdcb" />
          <path d="M5 10q7 -2 14 0t14 0 M44 26q6 -1.8 12 0t12 0 M53 30q6 -1.4 12 0"
            fill="none" stroke="#fff6de" strokeWidth=".48" opacity=".23" />
        </pattern>
        <pattern id="sinica-grain" width="740" height="740" patternUnits="userSpaceOnUse">
          <image id="sinica-fiber" href={asset('/art/common/paper-texture-heavy.jpg')}
            width="370" height="370" preserveAspectRatio="none" />
          <use href="#sinica-fiber" transform="translate(740 0) scale(-1 1)" />
          <use href="#sinica-fiber" transform="translate(0 740) scale(1 -1)" />
          <use href="#sinica-fiber" transform="translate(740 740) scale(-1 -1)" />
        </pattern>
      </defs>
      <rect x={x} y={y} width={w} height={h} fill="url(#sinica-ripples)" />
      <path d={outerLand} fill="#f6e7ca" fillRule="evenodd" />
      <path d={historicalCoast} clipPath="url(#sinica-ready)" fill="url(#sinica-ripples)" />
      <g filter="url(#sinica-ink)">
        {tiles.map((t) => (
          <image
            key={t.key}
            onLoad={t.href.startsWith(SINICA_LOCAL_PREFIX) ? () => markLoaded(t.key) : undefined}
            href={t.href}
            xlinkHref={t.href}
            x={t.x}
            y={t.y}
            width={t.w}
            height={t.h}
            preserveAspectRatio="none"
          />
        ))}
      </g>
      <rect x={x} y={y} width={w} height={h} fill="url(#sinica-grain)" opacity=".22" style={{ mixBlendMode: 'multiply' }} />
    </g>
  );
}
