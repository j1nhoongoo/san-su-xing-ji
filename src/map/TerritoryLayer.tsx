import { TERRITORIES } from '../data/territories';
import { project, projectMultiArea } from '../utils/projection';

interface Props {
  /** 是否显示政治疆域面（填充 + 边界） */
  visible: boolean;
  /** 是否显示政权名 */
  showLabels: boolean;
  /** 当前缩放（1 = 全局视野）；政权名据此反向缩放，保持屏幕尺寸恒定 */
  scale: number;
}

/**
 * 政治疆域层（第二层）
 *
 * 只负责「面」：低饱和填充 + 疆界描边 + 政权名。
 * 数据来源与已知局限见 data/territories.ts 顶部说明。
 *
 * 图层位置：压在地理底图之上、纸纹与暗角之下、人物路线之下——
 * 保证三苏行迹永远是最上层，不会被疆域填充盖住。
 *
 * 本层 pointerEvents 关闭，不参与点击／悬停；地点与路线的交互不受影响。
 */
export default function TerritoryLayer({ visible, showLabels, scale }: Props) {
  if (!visible && !showLabels) return null;
  const s = Math.max(scale, 0.01);

  return (
    <g className="territory" pointerEvents="none" aria-hidden="true">
      {visible && (
        <g className="territory__areas">
          {TERRITORIES.map((t) => (
            <path
              key={t.id}
              className={`territory__area territory__area--${t.role} territory__area--${t.id}`}
              d={projectMultiArea(t.rings)}
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </g>
      )}

      {showLabels && (
        <g className="territory__labels">
          {TERRITORIES.map((t) => {
            const p = project(t.labelAt.lon, t.labelAt.lat);
            return (
              <text
                key={t.id}
                className={`territory__label territory__label--${t.role}`}
                transform={`translate(${p.x} ${p.y}) scale(${1 / s})`}
                textAnchor="middle"
                dy="0.34em"
              >
                {t.label}
              </text>
            );
          })}
        </g>
      )}
    </g>
  );
}