import { PAN_BOUNDS } from './sinicaCoverage';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { MutableRefObject, PointerEvent as ReactPointerEvent, RefObject } from 'react';
import { MAP_HEIGHT, MAP_WIDTH, clientToSvg, scaleFromViewBox } from '../utils/projection';

export interface ViewBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

const FULL: ViewBox = { x: 0, y: 0, w: MAP_WIDTH, h: MAP_HEIGHT };
// 可继续缩小查看原图外围；复位仍回到三苏行迹常用范围。
const MIN_SCALE = 0.4;
const MAX_SCALE = 9;
/** 判定为「拖动」而非「点击」的像素阈值 */
const DRAG_THRESHOLD_PX = 3;

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

/** 约束视野中心而非图幅边缘：官方覆盖范围内的边缘地点也可居中。 */
function clampViewBox(vb: ViewBox): ViewBox {
  return {
    ...vb,
    x: clamp(vb.x + vb.w / 2, PAN_BOUNDS.left, PAN_BOUNDS.right) - vb.w / 2,
    y: clamp(vb.y + vb.h / 2, PAN_BOUNDS.top, PAN_BOUNDS.bottom) - vb.h / 2,
  };
}

interface DragState {
  pointerId: number;
  lastClientX: number;
  lastClientY: number;
  moved: boolean;
  /** 是否已取得指针捕获（越过拖动阈值后才取得，见 onPointerMove） */
  captured: boolean;
}

export interface MapViewportApi {
  viewBox: ViewBox;
  visibleBounds: ViewBox;
  scale: number;
  /** 屏幕像素 / SVG 用户单位：标记与箭头据此反向缩放，保持屏幕尺寸恒定 */
  pxPerUnit: number;
  isDragging: boolean;
  zoomBy: (factor: number, anchorClientX?: number, anchorClientY?: number) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  restore: (view: ViewBox) => void;
  reset: () => void;
  focusOn: (x: number, y: number, targetScale?: number) => void;
  /** 缩放并平移到刚好容纳一组坐标的范围 */
  fitPoints: (points: Array<{ x: number; y: number }>, options?: { padding?: number; maxScale?: number }) => void;
  /** 平移视野中心到指定坐标，保持当前缩放不变 */
  centerOn: (x: number, y: number) => void;
  handlers: {
    onPointerDown: (e: ReactPointerEvent<SVGSVGElement>) => void;
    onPointerMove: (e: ReactPointerEvent<SVGSVGElement>) => void;
    onPointerUp: (e: ReactPointerEvent<SVGSVGElement>) => void;
    onPointerLeave: (e: ReactPointerEvent<SVGSVGElement>) => void;
  };
  /** 指针是否刚刚处于拖动状态，用于抑制拖动结束后的误触 click */
  draggedRef: MutableRefObject<boolean>;
}

/** 屏幕像素 → SVG 用户单位的换算比（由 CTM 得出，可正确处理 preserveAspectRatio 留白） */
function pxPerUserUnit(svg: SVGSVGElement): number {
  const ctm = svg.getScreenCTM();
  return ctm && ctm.a !== 0 ? Math.abs(ctm.a) : 1;
}

export function useMapViewport(svgRef: RefObject<SVGSVGElement>): MapViewportApi {
  const [viewBox, setViewBox] = useState<ViewBox>(FULL);
  const [isDragging, setDragging] = useState(false);
  const dragState = useRef<DragState | null>(null);
  const draggedRef = useRef(false);

  /** SVG 元素的实际渲染尺寸，随窗口/布局变化更新 */
  const [svgSize, setSvgSize] = useState({ w: MAP_WIDTH, h: MAP_HEIGHT });

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const sync = () => {
      const rect = svg.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) setSvgSize({ w: rect.width, h: rect.height });
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(svg);
    return () => observer.disconnect();
  }, [svgRef]);

  const scale = scaleFromViewBox(viewBox.w);

  /**
   * 屏幕像素 / SVG 用户单位（含 preserveAspectRatio 的适配折减）。
   * 标记与箭头要保持「屏幕尺寸恒定」，必须按这个真实比例反向缩放；
   * 只按视口 scale 反算会漏掉「SVG 缩放适配页面容器」这一层，导致标记被缩得极小。
   *
   * 根 SVG 用 preserveAspectRatio="xMidYMid meet"，完整展示视口、不裁掉边缘。
   * 因此真实缩放比例取两轴比值中的较小者，与 getScreenCTM 保持一致。
   */
  const pxPerUnit = Math.min(svgSize.w / viewBox.w, svgSize.h / viewBox.h);

  // xMidYMid meet 在宽屏或竖屏下露出的两侧也需要铺满底图。
  const visibleWidth = svgSize.w / pxPerUnit;
  const visibleHeight = svgSize.h / pxPerUnit;
  const visibleBounds = {
    x: viewBox.x + (viewBox.w - visibleWidth) / 2,
    y: viewBox.y + (viewBox.h - visibleHeight) / 2,
    w: visibleWidth,
    h: visibleHeight,
  };

  const zoomBy = useCallback(
    (factor: number, anchorClientX?: number, anchorClientY?: number) => {
      setViewBox((prev) => {
        const nextScale = clamp(scaleFromViewBox(prev.w) * factor, MIN_SCALE, MAX_SCALE);
        const w = MAP_WIDTH / nextScale;
        const h = MAP_HEIGHT / nextScale;

        let anchor = { x: prev.x + prev.w / 2, y: prev.y + prev.h / 2 };
        const svg = svgRef.current;
        if (svg && anchorClientX !== undefined && anchorClientY !== undefined) {
          const p = clientToSvg(svg, anchorClientX, anchorClientY);
          if (p) anchor = p;
        }

        const rx = (anchor.x - prev.x) / prev.w;
        const ry = (anchor.y - prev.y) / prev.h;
        return clampViewBox({ x: anchor.x - rx * w, y: anchor.y - ry * h, w, h });
      });
    },
    [svgRef],
  );

  const zoomIn = useCallback(() => zoomBy(1.5), [zoomBy]);
  const zoomOut = useCallback(() => zoomBy(1 / 1.5), [zoomBy]);
  const reset = useCallback(() => setViewBox(FULL), []);

  const focusOn = useCallback((x: number, y: number, targetScale = 2.6) => {
    const s = clamp(targetScale, MIN_SCALE, MAX_SCALE);
    const w = MAP_WIDTH / s;
    const h = MAP_HEIGHT / s;
    setViewBox(clampViewBox({ x: x - w / 2, y: y - h / 2, w, h }));
  }, []);

  const fitPoints = useCallback(
    (points: Array<{ x: number; y: number }>, options?: { padding?: number; maxScale?: number }) => {
      if (points.length === 0) return;
      const pad = options?.padding ?? 0.18;
      const maxScale = options?.maxScale ?? 2.6;
      const xs = points.map(point => point.x);
      const ys = points.map(point => point.y);
      const minX = Math.min(...xs);
      const maxX = Math.max(...xs);
      const minY = Math.min(...ys);
      const maxY = Math.max(...ys);
      const cx = (minX + maxX) / 2;
      const cy = (minY + maxY) / 2;
      const fitScale = Math.min(
        (MAP_WIDTH * (1 - 2 * pad)) / Math.max(maxX - minX, 1),
        (MAP_HEIGHT * (1 - 2 * pad)) / Math.max(maxY - minY, 1),
      );
      const s = clamp(fitScale, MIN_SCALE, maxScale);
      const w = MAP_WIDTH / s;
      const h = MAP_HEIGHT / s;
      setViewBox(clampViewBox({ x: cx - w / 2, y: cy - h / 2, w, h }));
    },
    [],
  );

  const centerOn = useCallback((x: number, y: number) => {
    setViewBox(prev => clampViewBox({ x: x - prev.w / 2, y: y - prev.h / 2, w: prev.w, h: prev.h }));
  }, []);

  const onPointerDown = useCallback(
    (e: ReactPointerEvent<SVGSVGElement>) => {
      if (e.button !== 0) return;
      if (!svgRef.current) return;
      dragState.current = {
        pointerId: e.pointerId,
        lastClientX: e.clientX,
        lastClientY: e.clientY,
        moved: false,
        captured: false,
      };
      draggedRef.current = false;
      setDragging(true);
      // 此处不调用 setPointerCapture：一旦在 pointerdown 时捕获，
      // Chrome 会把随后的 mouseup / click 改派到 SVG 本身，
      // 地点标记 <g> 的 onClick 便永远不会触发（点击地点无法打开面板）。
      // 捕获改到确实开始拖动之后再取得，见 onPointerMove。
    },
    [svgRef],
  );

  const onPointerMove = useCallback(
    (e: ReactPointerEvent<SVGSVGElement>) => {
      const state = dragState.current;
      const svg = svgRef.current;
      if (!state || !svg || state.pointerId !== e.pointerId) return;

      const dxClient = e.clientX - state.lastClientX;
      const dyClient = e.clientY - state.lastClientY;

      if (!state.moved && Math.hypot(dxClient, dyClient) < DRAG_THRESHOLD_PX) return;
      state.moved = true;
      draggedRef.current = true;

      // 确认为拖动后才取得指针捕获：既让指针移出面板仍能继续平移，
      // 又不会把「点击地点」的 click 改派到 SVG 上。
      if (!state.captured) {
        svg.setPointerCapture(e.pointerId);
        state.captured = true;
      }

      const k = pxPerUserUnit(svg);
      setViewBox((prev) =>
        clampViewBox({ ...prev, x: prev.x - dxClient / k, y: prev.y - dyClient / k }),
      );

      state.lastClientX = e.clientX;
      state.lastClientY = e.clientY;
    },
    [svgRef],
  );

  const endDrag = useCallback(
    (e: ReactPointerEvent<SVGSVGElement>) => {
      const svg = svgRef.current;
      if (svg && svg.hasPointerCapture(e.pointerId)) svg.releasePointerCapture(e.pointerId);
      dragState.current = null;
      setDragging(false);
    },
    [svgRef],
  );

  const handlers = useMemo(
    () => ({
      onPointerDown,
      onPointerMove,
      onPointerUp: endDrag,
      onPointerLeave: endDrag,
    }),
    [onPointerDown, onPointerMove, endDrag],
  );

  return {
    viewBox,
    visibleBounds,
    scale,
    pxPerUnit,
    isDragging,
    zoomBy,
    zoomIn,
    zoomOut,
    restore: setViewBox,
    reset,
    focusOn,
    fitPoints,
    centerOn,
    handlers,
    draggedRef,
  };
}
