/**
 * 投影工具
 *
 * 说明：渲染空间统一为「Web Mercator 归一化坐标」再线性映射到 SVG 用户坐标系。
 * 底图矢量几何（现代海陆、河道）与本项目地点均以现代经纬度定位，经同一投影换算，
 * 若改用等距圆柱投影，y 方向会随纬度非线性拉伸，底图与地点、路线、箭头
 * 在高纬度会错开数十像素，故必须统一为 Web Mercator。
 * 现代经纬度仅作技术定位参考，不代表宋代实际坐标。
 */

import type { GeoCoords, LonLat } from '../types';

/**
 * 地图覆盖范围（东亚 / 宋代主要疆域及周边）
 *
 * 图幅比例须接近地图面板（约 1.53:1）才能铺满、不留白带。
 * 纬度下限受本项目最南地点儋州（19.52°N）约束，不可再压缩，
 * 故横向扩至 41° 经度以获得该比例；已核对覆盖本项目全部地点：
 * 经度 103.85–120.76、纬度 19.52–38.52（眉山～登州、儋州～定州）。
 */
export const MAP_BOUNDS = {
  lonMin: 91.8,
  lonMax: 132.8,
  latMin: 18.5,
  latMax: 41.5,
} as const;

/** Web Mercator 归一化 X（0..1，全球范围），与经度线性相关 */
function mercatorX(lon: number): number {
  return (lon + 180) / 360;
}

/** Web Mercator 归一化 Y（0..1，北 0 南 1） */
function mercatorY(lat: number): number {
  const rad = (lat * Math.PI) / 180;
  return (1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2;
}

const WX_MIN = mercatorX(MAP_BOUNDS.lonMin);
const WX_MAX = mercatorX(MAP_BOUNDS.lonMax);
const WY_MIN = mercatorY(MAP_BOUNDS.latMax);
const WY_MAX = mercatorY(MAP_BOUNDS.latMin);
const WX_SPAN = WX_MAX - WX_MIN;
const WY_SPAN = WY_MAX - WY_MIN;

export const MAP_WIDTH = 900;
/** Mercator 为等角投影，全球范围近似正方形，故按经纬跨度比取高以保持比例 */
export const MAP_HEIGHT = Math.round((MAP_WIDTH * WY_SPAN) / WX_SPAN);

export interface Point {
  x: number;
  y: number;
}

export function project(lon: number, lat: number): Point {
  const x = ((mercatorX(lon) - WX_MIN) / WX_SPAN) * MAP_WIDTH;
  const y = ((mercatorY(lat) - WY_MIN) / WY_SPAN) * MAP_HEIGHT;
  return { x, y };
}

/**
 * 归一化 Web Mercator（0..1，全球）→ 本项目 SVG 用户坐标。
 *
 * 栅格底图瓦片按 {@link MAP_BOUNDS} 外接的 2 的幂次网格切分，其网格本身就是
 * 归一化 Web Mercator（GoogleMapsCompatible / EPSG:3857），与本项目同一套坐标，
 * 因此按此函数换算即可与地点、路线像素级对齐，无需任何人工配准。
 */
export function projectMercator(nx: number, ny: number): Point {
  return {
    x: ((nx - WX_MIN) / WX_SPAN) * MAP_WIDTH,
    y: ((ny - WY_MIN) / WY_SPAN) * MAP_HEIGHT,
  };
}

/** 图幅在归一化 Web Mercator 中的范围（栅格底图据此换算瓦片编号，勿与 MAP_BOUNDS 脱节） */
export const MAP_MERCATOR = {
  nxMin: WX_MIN,
  nxMax: WX_MAX,
  nyMin: WY_MIN,
  nyMax: WY_MAX,
} as const;

export function projectLonLat(p: LonLat): Point {
  return project(p.lon, p.lat);
}

function fmt(n: number): string {
  return n.toFixed(2);
}

/** 折线 → SVG path */
export function projectPath(coords: GeoCoords): string {
  return coords
    .map(([lon, lat], i) => {
      const p = project(lon, lat);
      return `${i === 0 ? 'M' : 'L'}${fmt(p.x)},${fmt(p.y)}`;
    })
    .join(' ');
}

/** 折线 → 闭合 SVG path */
export function projectArea(coords: GeoCoords): string {
  if (coords.length === 0) return '';
  return `${projectPath(coords)} Z`;
}

/**
 * 多个环 → 单条 SVG path（每个环一条闭合子路径）。
 * 用于政治疆域：一个政权可能由多段不相连的边界组成，
 * 传入同一 path 才能被 fill 正确合并，避免逐环分别填充时出现叠色接缝。
 */
export function projectMultiArea(rings: GeoCoords[]): string {
  return rings
    .filter((ring) => ring.length >= 3)
    .map((ring) => `${projectPath(ring)} Z`)
    .join(' ');
}

/** 折线 → 平滑曲线 path（Catmull-Rom 转三次贝塞尔），用于河流等自然线条 */
export function projectSmoothPath(coords: GeoCoords, tension = 1): string {
  if (coords.length < 3) return projectPath(coords);
  const pts = coords.map(([lon, lat]) => project(lon, lat));
  let d = `M${fmt(pts[0].x)},${fmt(pts[0].y)}`;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1.x + ((p2.x - p0.x) / 6) * tension;
    const c1y = p1.y + ((p2.y - p0.y) / 6) * tension;
    const c2x = p2.x - ((p3.x - p1.x) / 6) * tension;
    const c2y = p2.y - ((p3.y - p1.y) / 6) * tension;
    d += ` C${fmt(c1x)},${fmt(c1y)} ${fmt(c2x)},${fmt(c2y)} ${fmt(p2.x)},${fmt(p2.y)}`;
  }
  return d;
}

/** 在投影后的折线上按固定间距采样，用于山形符号等重复元素 */
export function sampleProjectedPath(coords: GeoCoords, spacing: number): Point[] {
  const pts = coords.map(([lon, lat]) => project(lon, lat));
  if (pts.length < 2) return pts;
  const out: Point[] = [];
  let carry = 0;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const a = pts[i];
    const b = pts[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len === 0) continue;
    let t = carry;
    while (t <= len) {
      out.push({ x: a.x + (dx * t) / len, y: a.y + (dy * t) / len });
      t += spacing;
    }
    carry = t - len;
  }
  return out;
}

/** 由可视视口反推当前缩放比例（1 = 全局视野） */
export function scaleFromViewBox(width: number): number {
  return MAP_WIDTH / width;
}

/** 把屏幕坐标换算为 SVG 用户坐标（自动处理 preserveAspectRatio 留白） */
export function clientToSvg(svg: SVGSVGElement, clientX: number, clientY: number): Point | null {
  const ctm = svg.getScreenCTM();
  if (!ctm) return null;
  const pt = svg.createSVGPoint();
  pt.x = clientX;
  pt.y = clientY;
  const mapped = pt.matrixTransform(ctm.inverse());
  return { x: mapped.x, y: mapped.y };
}

/** 两点间线性插值（用于时间轴上的「在途」位置） */
export function lerpPoint(a: Point, b: Point, t: number): Point {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}