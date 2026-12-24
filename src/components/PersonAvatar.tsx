import { useId } from 'react';
import type { PersonId } from '../types';
import { portraitOf } from '../data/portraits';

/**
 * 人物头像
 *
 * 两种来源：
 *  1. 有画像时（见 data/portraits.ts）：优先使用该人物的画像。
 *     **这些画像是 AI 生成的示意性肖像，不是三苏的历史画像**，
 *     只表达「此人是三苏之一」，不表达任何可考的容貌信息，不作史料引用。
 *  2. 无画像时：回落到统一的示意性剪影图标（圆形底托 + 宋式幞头人形），
 *     同样不表达任何容貌信息。
 *
 * 外圈取该人物的行迹识别色，使头像与地图上的路线颜色可相互对应。
 * 同一个组件同时用于 HTML（左栏、面板）与 SVG（地图标记）：
 * 地图中通过 x / y 属性把它嵌进父级 <svg>，即 SVG 的嵌套用法。
 */
interface Props {
  /** 取该人物的画像；缺省或该人物尚无画像时，回落到示意剪影 */
  personId?: PersonId;
  /** 圈色：取该人物的行迹识别色 */
  color: string;
  /** 直径（同时作为屏幕像素与 SVG 用户单位，视父级缩放而定） */
  size?: number;
  /** 仅在地图中使用：嵌套 SVG 的左上角位置 */
  x?: number;
  y?: number;
  className?: string;
}

export default function PersonAvatar({ personId, color, size = 34, x, y, className }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const clipId = `avatar-clip-${uid}`;
  const portrait = portraitOf(personId);

  return (
    <svg
      className={`avatar${className ? ` ${className}` : ''}`}
      viewBox="0 0 48 48"
      width={size}
      height={size}
      x={x}
      y={y}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <clipPath id={clipId}>
          <circle cx="24" cy="24" r="21.2" />
        </clipPath>
      </defs>

      {/* 底托：比底图略亮并压一道墨线，保证头像压在中研院浅米色底图上仍清晰可辨 */}
      <circle className="avatar__disc" cx="24" cy="24" r="22.6" />

      {portrait ? (
        /* 画像原图为方形半身像，此处只做圆形裁切；
           向下偏移 2.5 是把面部移到圆心附近，而不是让头顶居中。 */
        <image
          className="avatar__portrait"
          href={portrait}
          x={0}
          y={2.5}
          width={48}
          height={48}
          preserveAspectRatio="xMidYMid slice"
          clipPath={`url(#${clipId})`}
        />
      ) : (
        /* 无画像时的示意剪影：幞头 + 头 + 颈 + 肩，整体裁在圆内 */
        <g className="avatar__figure" clipPath={`url(#${clipId})`}>
          <ellipse cx="24" cy="21" rx="7.3" ry="8.1" />
          <rect x="20.9" y="26.4" width="6.2" height="5.4" rx="2.2" />
          <path d="M7.4 44.4C7.4 35.6 14.7 30.7 24 30.7s16.6 4.9 16.6 13.7z" />
          <path d="M16.3 18.4C16.3 11.5 19.7 7.5 24 7.5s7.7 4 7.7 10.9z" />
        </g>
      )}

      {/* 圈色压在画像之上，保证地图上的移动标记依然能按人物识别色区分 */}
      <circle className="avatar__ring" cx="24" cy="24" r="22.6" style={{ stroke: color }} />
      {!portrait && <circle className="avatar__hairline" cx="24" cy="24" r="19" />}
    </svg>
  );
}
