/**
 * 图层可见性（UI 状态，与数据分离）
 *
 * 当前生效：
 *   sinica  —— 北宋历史底图（中研院 CCTS「北宋歷史地圖」ad1111 栅格瓦片，政和元年 1111）
 *   labels  —— 本项目的地点名称标注
 *   行迹由 showRoutes 控制（见 App.tsx）
 *
 * 已停用（保留键以免已下线组件类型报错，界面上不再暴露，也不再渲染）：
 *   base / baseLabels        —— 旧自绘矢量底图（共 181KB 现代海陆与河道几何），
 *                               因「自绘地图缺乏说服力」已被中研院底图取代
 *   territory / territoryLabels —— 旧自绘政治疆域层（基准 1050 年），
 *                               因中研院 ad1111 原图自带北宋疆域与路/州界，
 *                               为避免两套政区边界并存与年代混用而撤下
 */
export interface GeographyLayers {
  /** 北宋历史底图：中研院「北宋歷史地圖」ad1111 离线栅格瓦片（基准年 1111） */
  sinica: boolean;
  /** 本项目的地点名称标注 */
  labels: boolean;

  /** @deprecated 已停用，不再渲染 */
  base: boolean;
  /** @deprecated 已停用，不再渲染 */
  baseLabels: boolean;
  /** @deprecated 已停用，不再渲染 */
  territory: boolean;
  /** @deprecated 已停用，不再渲染 */
  territoryLabels: boolean;
}
