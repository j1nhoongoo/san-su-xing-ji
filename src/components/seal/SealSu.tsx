import { SU_SEAL_OFFSET_Y, SU_SEAL_PATH } from './suSealPath';

interface Props {
  /** bai：白文（朱底白字）；zhu：朱文（细朱边、朱字） */
  variant: 'bai' | 'zhu';
  className?: string;
}

const SEAL_RED = '#a8463a';
const PAPER = '#f6efe0';

/* 略带起伏的印边，模拟石印边缘的轻微残损；整体保持端正。 */
const EDGE = 'M3.2 2.6 L34 3.1 L52 2.4 L74 3.0 L97.1 2.7 L97.5 30 L96.9 55 L97.4 78 L97.0 97.3 L70 96.8 L48 97.5 L26 96.9 L2.8 97.2 L3.3 72 L2.6 46 L3.1 22 Z';

/**
 * 「蘇」字印章。字形为说文小篆（Wikimedia Commons，Public Domain）。
 * 纯装饰，读屏忽略。
 */
export default function SealSu({ variant, className }: Props) {
  const isBai = variant === 'bai';
  const glyphColor = isBai ? PAPER : SEAL_RED;
  const inset = isBai ? 12 : 14;
  const size = 100 - inset * 2;

  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 100 100" width="100%" height="100%" focusable="false" style={{ display: 'block' }}>
        {isBai ? (
          <path d={EDGE} fill={SEAL_RED} />
        ) : (
          <path d={EDGE} fill="none" stroke={SEAL_RED} strokeWidth="4.2" strokeLinejoin="round" />
        )}
        <g transform={`translate(${inset} ${inset}) scale(${size / 300}) translate(0 ${SU_SEAL_OFFSET_Y})`}>
          <path d={SU_SEAL_PATH} fill={glyphColor} />
        </g>
        {isBai ? (
          <g fill={PAPER} opacity=".55">
            <circle cx="8" cy="91" r="1.1" />
            <circle cx="93" cy="9" r=".8" />
            <circle cx="90.5" cy="88" r=".7" />
          </g>
        ) : (
          <g fill="#fbf6ea">
            <rect x="40" y="1" width="5" height="4" />
            <rect x="95.5" y="63" width="3.5" height="4" />
          </g>
        )}
      </svg>
    </span>
  );
}
