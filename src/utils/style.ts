import type { CSSProperties } from 'react';

/**
 * 把 CSS 自定义属性（--x）安全地转成 React 的 style 对象。
 * React.CSSProperties 的类型定义不允许任意键，因此需要一次显式断言。
 */
export function cssVars(vars: Record<string, string>): CSSProperties {
  return vars as CSSProperties;
}

/** 人物识别色 —— 供路线、图例、时间轴统一使用 */
export function routeColorVar(color: string): CSSProperties {
  return cssVars({ '--route-color': color });
}

/** 地点识别色 */
export function placeColorVar(color: string): CSSProperties {
  return cssVars({ '--place-color': color });
}